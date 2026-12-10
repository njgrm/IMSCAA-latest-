<?php
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';
require_method('POST');
$actor = current_actor();
$body = json_body();

$token = trim((string)($body['expo_token'] ?? ''));
$platform = strtolower(trim((string)($body['platform'] ?? 'android')));

if (!preg_match('/^Expo(?:nent)?PushToken\[[A-Za-z0-9_-]{8,}\]$/', $token)) {
    api_error(400, 'A valid Expo push token is required.', 'INVALID_PUSH_TOKEN');
}
if (!in_array($platform, ['android', 'ios', 'web'], true)) {
    $platform = 'android';
}

try {
    $pdo = db();
    $stmt = $pdo->prepare(
        'INSERT INTO push_tokens (club_id, user_id, expo_token, platform)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE user_id = VALUES(user_id), club_id = VALUES(club_id),
                                 platform = VALUES(platform), updated_at = NOW()'
    );
    $stmt->execute([$actor['club_id'], $actor['user_id'], $token, $platform]);
    echo json_encode(['success' => true]);
} catch (PDOException $e) {
    error_log('IMSCCA push token registration failure: ' . $e->getMessage());
    api_error(500, 'The device could not be registered for notifications.', 'SERVER_ERROR');
}
