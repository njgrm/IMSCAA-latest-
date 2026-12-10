<?php
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';
require_method('POST');
$actor = current_actor();
$body = json_body();

$notificationId = (int)($body['notification_id'] ?? 0);

try {
    $pdo = db();
    if ($notificationId > 0) {
        $stmt = $pdo->prepare(
            'UPDATE app_notifications SET is_read = 1
              WHERE notification_id = ? AND user_id = ? AND club_id = ?'
        );
        $stmt->execute([$notificationId, $actor['user_id'], $actor['club_id']]);
    } else {
        $stmt = $pdo->prepare(
            'UPDATE app_notifications SET is_read = 1
              WHERE user_id = ? AND club_id = ? AND is_read = 0'
        );
        $stmt->execute([$actor['user_id'], $actor['club_id']]);
    }
    echo json_encode(['success' => true, 'updated' => $stmt->rowCount()]);
} catch (PDOException $e) {
    error_log('IMSCCA notification read failure: ' . $e->getMessage());
    api_error(500, 'The notifications could not be updated.', 'SERVER_ERROR');
}
