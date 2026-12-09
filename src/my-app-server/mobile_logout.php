<?php
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';
require_method('POST');
$actor = current_actor();

try {
    $pdo = db();
    $token = mobile_bearer_token();
    if ($token !== null) {
        $pdo->prepare('UPDATE mobile_api_tokens SET revoked_at = NOW() WHERE token_hash = ? AND user_id = ?')
            ->execute([hash('sha256', $token), $actor['user_id']]);
    }
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], $params['secure'], $params['httponly']);
    }
    session_destroy();
    echo json_encode(['success' => true]);
} catch (Throwable $e) {
    error_log('IMSCCA mobile logout failure: ' . $e->getMessage());
    api_error(500, 'Unable to log out.', 'LOGOUT_FAILED');
}
