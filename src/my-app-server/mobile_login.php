<?php
declare(strict_types=1);
// Token-based sign-in for the React Native client. The web app keeps using the
// PHP session cookie; this endpoint issues a long-lived bearer token so the
// mobile app does not depend on platform cookie behaviour.

require_once __DIR__ . '/bootstrap.php';
require_method('POST');

$body = json_body();
$schoolId = trim((string)($body['school_id'] ?? ''));
$password = (string)($body['password'] ?? '');

if ($schoolId === '' || $password === '') {
    api_error(400, 'School ID and password are required.', 'INVALID_CREDENTIALS');
}

try {
    $pdo = db();
    $remoteIp = client_ip();
    $throttled = false;

    // Same throttle window as login.php, shared through login_attempts.
    try {
        $pdo->prepare('DELETE FROM login_attempts WHERE attempted_at < (NOW() - INTERVAL 1 DAY)')->execute();
        $failures = $pdo->prepare('SELECT COUNT(*) FROM login_attempts WHERE school_id = ? AND ip_address = ? AND attempted_at > (NOW() - INTERVAL 15 MINUTE)');
        $failures->execute([$schoolId, $remoteIp]);
        if ((int)$failures->fetchColumn() >= 8) $throttled = true;
        $ipFailures = $pdo->prepare('SELECT COUNT(*) FROM login_attempts WHERE ip_address = ? AND attempted_at > (NOW() - INTERVAL 15 MINUTE)');
        $ipFailures->execute([$remoteIp]);
        if ((int)$ipFailures->fetchColumn() >= 40) $throttled = true;
    } catch (PDOException $e) {
        error_log('IMSCCA mobile login throttle unavailable: ' . $e->getMessage());
    }

    if ($throttled) {
        header('Retry-After: 900');
        api_error(429, 'Too many failed sign-in attempts. Please wait 15 minutes and try again.', 'LOGIN_THROTTLED');
    }

    $stmt = $pdo->prepare(
        'SELECT user_id, password, role, club_id, school_id, user_fname, user_mname, user_lname,
                user_course, user_year, user_section, email, avatar
           FROM users WHERE school_id = ? ORDER BY user_id ASC LIMIT 1'
    );
    $stmt->execute([$schoolId]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$user || !password_verify($password, (string)$user['password'])) {
        try {
            $pdo->prepare('INSERT INTO login_attempts (ip_address, school_id) VALUES (?, ?)')->execute([$remoteIp, $schoolId]);
        } catch (PDOException $e) {
            error_log('IMSCCA mobile login attempt record failed: ' . $e->getMessage());
        }
        api_error(401, 'Wrong School ID or Password.', 'INVALID_CREDENTIALS');
    }

    $token = bin2hex(random_bytes(32));
    $expiresAt = (new DateTimeImmutable('+30 days'))->format('Y-m-d H:i:s');
    $insert = $pdo->prepare(
        'INSERT INTO mobile_api_tokens (club_id, user_id, token_hash, expires_at) VALUES (?, ?, ?, ?)'
    );
    $insert->execute([
        (int)$user['club_id'],
        (int)$user['user_id'],
        hash('sha256', $token),
        $expiresAt,
    ]);

    try {
        $pdo->prepare('DELETE FROM login_attempts WHERE school_id = ?')->execute([$schoolId]);
    } catch (PDOException $e) {
        error_log('IMSCCA mobile login throttle reset failed: ' . $e->getMessage());
    }

    $club = $pdo->prepare('SELECT club_name FROM club WHERE club_id = ? LIMIT 1');
    $club->execute([(int)$user['club_id']]);
    $clubName = (string)($club->fetchColumn() ?: 'IMSCCA');

    // Keep the browser session usable too; harmless for the mobile client.
    session_regenerate_id(true);
    $_SESSION['user_id'] = (int)$user['user_id'];
    $_SESSION['club_id'] = (int)$user['club_id'];
    $_SESSION['role'] = (string)$user['role'];

    audit_event($pdo, [
        'user_id' => (int)$user['user_id'],
        'club_id' => (int)$user['club_id'],
        'role' => strtolower((string)$user['role']),
    ], 'mobile_login', 'session', null, (int)$user['user_id'], ['client' => 'react-native']);

    echo json_encode([
        'success' => true,
        'token' => $token,
        'expires_at' => $expiresAt,
        'user' => [
            'user_id' => (int)$user['user_id'],
            'school_id' => $user['school_id'],
            'user_fname' => $user['user_fname'],
            'user_mname' => $user['user_mname'],
            'user_lname' => $user['user_lname'],
            'email' => $user['email'],
            'role' => strtolower((string)$user['role']),
            'club_id' => (int)$user['club_id'],
            'club_name' => $clubName,
            'course' => $user['user_course'],
            'year' => $user['user_year'],
            'section' => $user['user_section'],
            'avatar' => $user['avatar'],
        ],
    ]);
} catch (PDOException $e) {
    error_log('IMSCCA mobile login failure: ' . $e->getMessage());
    api_error(500, 'The sign-in could not be completed.', 'SERVER_ERROR');
}
