<?php
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';
require_method('GET');
$actor = current_actor();

$transactionId = (int)($_GET['transaction_id'] ?? 0);
$status = strtolower(trim((string)($_GET['status'] ?? '')));
$where = ['p.club_id = :club'];
$params = [':club' => $actor['club_id']];

if ($actor['role'] === 'member') {
    $where[] = 'p.user_id = :self';
    $params[':self'] = $actor['user_id'];
}
if ($transactionId > 0) {
    $where[] = 'p.transaction_id = :transaction';
    $params[':transaction'] = $transactionId;
}
if (in_array($status, ['pending', 'verified', 'rejected'], true)) {
    $where[] = 'p.status = :status';
    $params[':status'] = $status;
}

try {
    $pdo = db();
    $sql = 'SELECT p.proof_id, p.transaction_id, p.requirement_id, p.user_id,
                   p.file_path, p.mime_type, p.note, p.status, p.review_note,
                   p.created_at, p.reviewed_at,
                   u.user_fname, u.user_lname, u.school_id,
                   r.title AS requirement_title,
                   t.amount_due, t.amount_paid, t.payment_status,
                   rv.user_fname AS reviewer_fname, rv.user_lname AS reviewer_lname
              FROM payment_proofs p
              JOIN users u ON u.user_id = p.user_id
              JOIN requirements r ON r.requirement_id = p.requirement_id
              JOIN transactions t ON t.transaction_id = p.transaction_id
              LEFT JOIN users rv ON rv.user_id = p.reviewed_by
             WHERE ' . implode(' AND ', $where) . '
             ORDER BY p.created_at DESC, p.proof_id DESC
             LIMIT 200';
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

    foreach ($rows as &$row) {
        $row['proof_id'] = (int)$row['proof_id'];
        $row['transaction_id'] = (int)$row['transaction_id'];
        $row['requirement_id'] = (int)$row['requirement_id'];
        $row['user_id'] = (int)$row['user_id'];
        $row['amount_due'] = (float)$row['amount_due'];
        $row['amount_paid'] = (float)$row['amount_paid'];
        $row['url'] = $row['file_path'];
    }

    echo json_encode($rows);
} catch (PDOException $e) {
    error_log('IMSCCA payment proof list failure: ' . $e->getMessage());
    api_error(500, 'The receipts could not be loaded.', 'SERVER_ERROR');
}
