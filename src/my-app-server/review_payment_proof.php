<?php
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';
require_method('POST');
$actor = require_operator();
$body = json_body();

$proofId = (int)($body['proof_id'] ?? 0);
$status = strtolower(trim((string)($body['status'] ?? '')));
$note = trim((string)($body['review_note'] ?? ''));

if ($proofId <= 0 || !in_array($status, ['verified', 'rejected'], true)) {
    api_error(400, 'A proof and a verified/rejected decision are required.', 'INVALID_REVIEW');
}
if (strlen($note) > 500) {
    api_error(400, 'The review note is too long.', 'NOTE_TOO_LONG');
}

try {
    $pdo = db();
    $scope = $pdo->prepare('SELECT proof_id, user_id, requirement_id FROM payment_proofs WHERE proof_id = ? AND club_id = ?');
    $scope->execute([$proofId, $actor['club_id']]);
    $proof = $scope->fetch(PDO::FETCH_ASSOC);
    if (!$proof) {
        api_error(404, 'Receipt was not found in this club.', 'PROOF_NOT_FOUND');
    }

    $stmt = $pdo->prepare(
        'UPDATE payment_proofs
            SET status = ?, reviewed_by = ?, reviewed_at = NOW(), review_note = ?
          WHERE proof_id = ? AND club_id = ?'
    );
    $stmt->execute([$status, $actor['user_id'], $note !== '' ? $note : null, $proofId, $actor['club_id']]);

    audit_event($pdo, $actor, 'payment_proof_' . $status, 'payment_proof', $proofId, (int)$proof['user_id'], [
        'status' => $status,
        'review_note' => $note !== '' ? $note : null,
    ]);

    require_once __DIR__ . '/push.php';
    $titleStmt = $pdo->prepare('SELECT title FROM requirements WHERE requirement_id = ?');
    $titleStmt->execute([(int)$proof['requirement_id']]);
    $feeTitle = (string)($titleStmt->fetchColumn() ?: 'your fee');
    $message = 'Your receipt for ' . $feeTitle . ' was ' . $status . '.';
    if ($note !== '') $message .= ' Note: ' . $note;
    notify_users(
        $pdo,
        (int)$actor['club_id'],
        [(int)$proof['user_id']],
        'payment_proof_' . $status,
        $status === 'verified' ? 'Receipt verified' : 'Receipt rejected',
        $message,
        '/fee/' . (int)$proof['requirement_id'],
        (int)$actor['user_id']
    );

    echo json_encode(['success' => true, 'proof_id' => $proofId, 'status' => $status]);
} catch (PDOException $e) {
    error_log('IMSCCA payment proof review failure: ' . $e->getMessage());
    api_error(500, 'The receipt could not be reviewed.', 'SERVER_ERROR');
}
