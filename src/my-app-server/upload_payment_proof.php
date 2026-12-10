<?php
declare(strict_types=1);
// Members upload a photo of their payment receipt. The image is stored on disk
// and a review record is created for the officers' payment screen.

require_once __DIR__ . '/bootstrap.php';
require_method('POST');
$actor = current_actor();
$body = json_body();

$transactionId = (int)($body['transaction_id'] ?? 0);
$note = trim((string)($body['note'] ?? ''));
$payload = (string)($body['image_base64'] ?? '');

if ($transactionId <= 0) {
    api_error(400, 'A transaction is required.', 'INVALID_TRANSACTION');
}
if ($payload === '') {
    api_error(400, 'A receipt image is required.', 'IMAGE_REQUIRED');
}
if (strlen($note) > 500) {
    api_error(400, 'The note is too long.', 'NOTE_TOO_LONG');
}

// Accept raw base64 or a data URI. 3 MB of bytes is generous for a receipt.
if (preg_match('/^data:(image\/(?:jpeg|png|webp));base64,(.*)$/s', $payload, $matches)) {
    $declaredMime = $matches[1];
    $payload = $matches[2];
} else {
    $declaredMime = '';
}
$payload = preg_replace('/\s+/', '', $payload) ?? '';
$binary = base64_decode($payload, true);
if ($binary === false || $binary === '') {
    api_error(400, 'The image could not be decoded.', 'INVALID_IMAGE');
}
if (strlen($binary) > 3 * 1024 * 1024) {
    api_error(413, 'The receipt image must be 3 MB or smaller.', 'IMAGE_TOO_LARGE');
}

$info = @getimagesizefromstring($binary);
$allowed = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
$mime = is_array($info) ? (string)($info['mime'] ?? '') : '';
if (!isset($allowed[$mime])) {
    api_error(400, 'Only JPEG, PNG, or WebP images are accepted.', 'UNSUPPORTED_IMAGE');
}
if ($declaredMime !== '' && $declaredMime !== $mime) {
    api_error(400, 'The image type does not match its contents.', 'IMAGE_TYPE_MISMATCH');
}

try {
    $pdo = db();
    $stmt = $pdo->prepare(
        'SELECT t.transaction_id, t.user_id, t.requirement_id
           FROM transactions t
           JOIN requirements r ON r.requirement_id = t.requirement_id
          WHERE t.transaction_id = ? AND r.club_id = ? AND t.is_voided = 0
          LIMIT 1'
    );
    $stmt->execute([$transactionId, $actor['club_id']]);
    $transaction = $stmt->fetch(PDO::FETCH_ASSOC);
    if (!$transaction) {
        api_error(404, 'Transaction was not found in this club.', 'TRANSACTION_NOT_FOUND');
    }
    if ($actor['role'] === 'member' && (int)$transaction['user_id'] !== (int)$actor['user_id']) {
        api_error(403, 'You can only upload proof for your own fee.', 'FORBIDDEN');
    }

    $relativeDir = 'uploads/proofs/' . date('Ym');
    $absoluteDir = __DIR__ . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $relativeDir);
    if (!is_dir($absoluteDir) && !@mkdir($absoluteDir, 0775, true) && !is_dir($absoluteDir)) {
        api_error(500, 'The upload directory is not writable.', 'UPLOAD_DIR_UNAVAILABLE');
    }

    $filename = bin2hex(random_bytes(16)) . '.' . $allowed[$mime];
    $relativePath = $relativeDir . '/' . $filename;
    $absolutePath = $absoluteDir . DIRECTORY_SEPARATOR . $filename;
    if (@file_put_contents($absolutePath, $binary) === false) {
        api_error(500, 'The receipt could not be saved.', 'UPLOAD_FAILED');
    }

    $insert = $pdo->prepare(
        'INSERT INTO payment_proofs
            (club_id, user_id, transaction_id, requirement_id, file_path, mime_type, note)
         VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    $insert->execute([
        $actor['club_id'],
        (int)$transaction['user_id'],
        $transactionId,
        (int)$transaction['requirement_id'],
        $relativePath,
        $mime,
        $note !== '' ? $note : null,
    ]);
    $proofId = (int)$pdo->lastInsertId();

    audit_event($pdo, $actor, 'payment_proof_uploaded', 'payment_proof', $proofId, (int)$transaction['user_id'], [
        'transaction_id' => $transactionId,
        'path' => $relativePath,
    ]);

    require_once __DIR__ . '/push.php';
    $titleStmt = $pdo->prepare('SELECT title FROM requirements WHERE requirement_id = ?');
    $titleStmt->execute([(int)$transaction['requirement_id']]);
    $feeTitle = (string)($titleStmt->fetchColumn() ?: 'a fee');
    notify_operators(
        $pdo,
        (int)$actor['club_id'],
        'payment_proof_uploaded',
        'Payment proof uploaded',
        user_display_name($pdo, (int)$actor['user_id']) . ' uploaded a receipt for ' . $feeTitle . '.',
        '/transaction/' . $transactionId,
        (int)$actor['user_id']
    );

    echo json_encode([
        'success' => true,
        'proof_id' => $proofId,
        'path' => $relativePath,
        'mime_type' => $mime,
        'status' => 'pending',
    ]);
} catch (PDOException $e) {
    error_log('IMSCCA payment proof upload failure: ' . $e->getMessage());
    api_error(500, 'The receipt could not be uploaded.', 'SERVER_ERROR');
}
