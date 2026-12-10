<?php
declare(strict_types=1);

/**
 * Notification delivery for the mobile app.
 *
 * Every alert is written to `app_notifications` (the in-app feed) and, when the
 * member has registered an Expo push token, also queued with Expo's push
 * service. Delivery is strictly best-effort: a notification must never make the
 * business action that triggered it fail.
 */

function imscca_trim(string $value, int $length): string
{
    $trimmed = function_exists('mb_substr') ? mb_substr($value, 0, $length) : substr($value, 0, $length);
    return $trimmed === false ? '' : $trimmed;
}

function notify_users(
    PDO $pdo,
    int $clubId,
    array $userIds,
    string $kind,
    string $title,
    string $body,
    ?string $link = null,
    int $excludeUserId = 0
): int {
    try {
        $ids = [];
        foreach ($userIds as $value) {
            $id = (int)$value;
            if ($id > 0 && $id !== $excludeUserId) $ids[$id] = $id;
        }
        if (!$ids) return 0;

        $placeholders = implode(',', array_fill(0, count($ids), '?'));
        $scope = $pdo->prepare("SELECT user_id FROM users WHERE club_id = ? AND user_id IN ($placeholders)");
        $scope->execute(array_merge([$clubId], array_values($ids)));
        $valid = array_map('intval', $scope->fetchAll(PDO::FETCH_COLUMN));
        if (!$valid) return 0;

        $title = imscca_trim($title, 150);
        $body = imscca_trim($body, 480);
        $link = $link !== null ? imscca_trim($link, 191) : null;

        $insert = $pdo->prepare(
            'INSERT INTO app_notifications (club_id, user_id, kind, title, body, link)
             VALUES (?, ?, ?, ?, ?, ?)'
        );
        foreach ($valid as $userId) {
            $insert->execute([$clubId, $userId, imscca_trim($kind, 40), $title, $body, $link]);
        }

        send_expo_push($pdo, $valid, $title, $body, $link);
        return count($valid);
    } catch (Throwable $error) {
        error_log('IMSCCA notification failure: ' . $error->getMessage());
        return 0;
    }
}

function send_expo_push(PDO $pdo, array $userIds, string $title, string $body, ?string $link): void
{
    if (!$userIds || !function_exists('curl_init')) return;
    try {
        $placeholders = implode(',', array_fill(0, count($userIds), '?'));
        $stmt = $pdo->prepare("SELECT DISTINCT expo_token FROM push_tokens WHERE user_id IN ($placeholders)");
        $stmt->execute(array_values($userIds));
        $tokens = array_values(array_filter($stmt->fetchAll(PDO::FETCH_COLUMN)));
        if (!$tokens) return;

        foreach (array_chunk($tokens, 90) as $chunk) {
            $messages = [];
            foreach ($chunk as $token) {
                $messages[] = [
                    'to' => $token,
                    'title' => $title,
                    'body' => $body,
                    'sound' => 'default',
                    'priority' => 'high',
                    'data' => ['link' => $link],
                ];
            }
            $handle = curl_init('https://exp.host/--/api/v2/push/send');
            if ($handle === false) continue;
            curl_setopt_array($handle, [
                CURLOPT_POST => true,
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_HTTPHEADER => ['Accept: application/json', 'Content-Type: application/json'],
                CURLOPT_POSTFIELDS => json_encode($messages),
                CURLOPT_CONNECTTIMEOUT => 2,
                CURLOPT_TIMEOUT => 3,
            ]);
            @curl_exec($handle);
            curl_close($handle);
        }
    } catch (Throwable $error) {
        error_log('IMSCCA push delivery failure: ' . $error->getMessage());
    }
}

function notify_members(PDO $pdo, int $clubId, string $kind, string $title, string $body, ?string $link = null, int $excludeUserId = 0): int
{
    try {
        $stmt = $pdo->prepare("SELECT user_id FROM users WHERE club_id = ? AND LOWER(role) = 'member'");
        $stmt->execute([$clubId]);
        return notify_users($pdo, $clubId, $stmt->fetchAll(PDO::FETCH_COLUMN), $kind, $title, $body, $link, $excludeUserId);
    } catch (Throwable $error) {
        error_log('IMSCCA member notification failure: ' . $error->getMessage());
        return 0;
    }
}

function notify_operators(PDO $pdo, int $clubId, string $kind, string $title, string $body, ?string $link = null, int $excludeUserId = 0): int
{
    try {
        $stmt = $pdo->prepare("SELECT user_id FROM users WHERE club_id = ? AND LOWER(role) IN ('adviser', 'president', 'officer')");
        $stmt->execute([$clubId]);
        return notify_users($pdo, $clubId, $stmt->fetchAll(PDO::FETCH_COLUMN), $kind, $title, $body, $link, $excludeUserId);
    } catch (Throwable $error) {
        error_log('IMSCCA operator notification failure: ' . $error->getMessage());
        return 0;
    }
}

function user_display_name(PDO $pdo, int $userId): string
{
    try {
        $stmt = $pdo->prepare('SELECT user_fname, user_lname FROM users WHERE user_id = ?');
        $stmt->execute([$userId]);
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        if (!$row) return 'A member';
        return trim(((string)$row['user_fname']) . ' ' . ((string)$row['user_lname'])) ?: 'A member';
    } catch (Throwable $error) {
        return 'A member';
    }
}

function notify_new_requirement(
    PDO $pdo,
    int $clubId,
    int $requirementId,
    string $type,
    string $title,
    string $start,
    string $end,
    string $location,
    float $amountDue,
    int $excludeUserId
): void {
    $type = strtolower($type);
    $when = strtotime($start) ?: time();
    $dateText = date('M j, Y g:i A', $when);

    if ($type === 'fee') {
        $body = sprintf(
            '%s — %s due %s.',
            $title,
            '₱' . number_format($amountDue, 2),
            date('M j, Y', strtotime($end) ?: $when)
        );
        $link = '/fee/' . $requirementId;
        $kind = 'fee_created';
    } else {
        $label = $type === 'activity' ? 'Activity' : 'Event';
        $body = $label . ' "' . $title . '" on ' . $dateText . ($location !== '' ? ' at ' . $location : '') . '.';
        $link = '/event/' . $requirementId;
        $kind = $type === 'activity' ? 'activity_created' : 'event_created';
    }

    notify_members($pdo, $clubId, $kind, 'New ' . ($type === 'fee' ? 'fee' : $type) . ': ' . $title, $body, $link, $excludeUserId);
}
