<?php
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';
require_method('GET');
$actor = current_actor();

$limit = (int)($_GET['limit'] ?? 30);
if ($limit < 1 || $limit > 100) $limit = 30;

try {
    $pdo = db();
    $stmt = $pdo->prepare(
        'SELECT notification_id, kind, title, body, link, is_read, created_at
           FROM app_notifications
          WHERE user_id = ? AND club_id = ?
          ORDER BY notification_id DESC
          LIMIT ' . $limit
    );
    $stmt->execute([$actor['user_id'], $actor['club_id']]);
    $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

    foreach ($rows as &$row) {
        $row['notification_id'] = (int)$row['notification_id'];
        $row['is_read'] = (bool)$row['is_read'];
    }
    unset($row);

    $unread = $pdo->prepare('SELECT COUNT(*) FROM app_notifications WHERE user_id = ? AND club_id = ? AND is_read = 0');
    $unread->execute([$actor['user_id'], $actor['club_id']]);

    echo json_encode([
        'notifications' => $rows,
        'unread' => (int)$unread->fetchColumn(),
    ]);
} catch (PDOException $e) {
    error_log('IMSCCA notification list failure: ' . $e->getMessage());
    api_error(500, 'The notifications could not be loaded.', 'SERVER_ERROR');
}
