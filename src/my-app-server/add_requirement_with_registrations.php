<?php
require_once __DIR__ . '/bootstrap.php'; require_method('POST'); $actor=require_operator();
// add_requirement_with_registrations.php
ini_set('display_errors', 1);
error_reporting(E_ALL);
require_once __DIR__ . '/cors.php';
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: POST, GET, OPTIONS, PUT, DELETE");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");
header("Content-Type: application/json");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

if (session_status() !== PHP_SESSION_ACTIVE) session_start();

// Check authentication
if (empty($_SESSION['user_id']) || empty($_SESSION['club_id'])) {
    http_response_code(401);
    echo json_encode(['error' => 'Not authenticated']);
    exit;
}

// Only allow POST requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed. Only POST requests are accepted.']);
    exit;
}

$userId = (int)$_SESSION['user_id'];
$clubId = (int)$_SESSION['club_id'];

// Check if user has permission
$userRole = strtolower($_SESSION['role'] ?? '');
if (!in_array($userRole, ['adviser', 'president', 'officer'])) {
    http_response_code(403);
    echo json_encode(['error' => 'You do not have permission to create requirements']);
    exit;
}

try {
    $pdo = db();

    $input = json_decode(file_get_contents('php://input'), true);

    if ($input === null) {
        http_response_code(400);
        echo json_encode(['error' => 'Invalid JSON input']);
        exit;
    }

    $title = trim($input['title'] ?? '');
    $description = trim($input['description'] ?? '');
    $startDatetime = $input['start_datetime'] ?? '';
    $endDatetime = $input['end_datetime'] ?? '';
    $location = trim($input['location'] ?? '');
    $requirementType = $input['requirement_type'] ?? '';
    $status = $input['status'] ?? 'scheduled';
    $reqPicture = $input['req_picture'] ?? '';
    $amountDue = (float)($input['amount_due'] ?? 0);
    $selectedUsers = $input['selected_users'] ?? [];

    if (!$title) {
        http_response_code(400);
        echo json_encode(['error' => 'Title is required']);
        exit;
    }

    if (!$description) {
        http_response_code(400);
        echo json_encode(['error' => 'Description is required']);
        exit;
    }

    if (!$startDatetime) {
        http_response_code(400);
        echo json_encode(['error' => 'Start date is required']);
        exit;
    }

    if (!$endDatetime) {
        http_response_code(400);
        echo json_encode(['error' => 'End date is required']);
        exit;
    }

    if (!in_array($requirementType, ['event', 'activity', 'fee'])) {
        http_response_code(400);
        echo json_encode(['error' => 'Invalid requirement type']);
        exit;
    }

    if (!in_array($status, ['scheduled', 'ongoing', 'canceled', 'completed'])) {
        http_response_code(400);
        echo json_encode(['error' => 'Invalid status']);
        exit;
    }

    if ($requirementType === 'fee' && $amountDue <= 0) {
        api_error(400, 'Amount due must be positive for fee requirements.', 'INVALID_AMOUNT_DUE');
    }

    // The form only offers date inputs, so a one-day requirement legitimately
    // has the same start and end date. Only a strictly earlier end is rejected.
    if (strtotime($endDatetime) < strtotime($startDatetime)) {
        api_error(400, 'End date cannot be before start date.', 'INVALID_DATE_RANGE');
    }

    if (in_array($requirementType, ['event', 'activity']) && empty($selectedUsers)) {
        http_response_code(400);
        echo json_encode(['error' => 'Please select at least one user for this event/activity']);
        exit;
    }

    $pdo->beginTransaction();

    try {
        $stmt = $pdo->prepare("
            INSERT INTO requirements (
                title, description, start_datetime, end_datetime, location,
                requirement_type, status, club_id, amount_due, req_picture
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");

        $stmt->execute([
            $title, $description, $startDatetime, $endDatetime, $location,
            $requirementType, $status, $clubId, $amountDue, $reqPicture
        ]);

        $requirementId = $pdo->lastInsertId();
        $registeredCount = 0;

        // If this is an event, activity, or fee with selected users, record the assignees.
        // For a fee those assignees become the set of payers that must all settle.
        if (in_array($requirementType, ['event', 'activity', 'fee']) && !empty($selectedUsers)) {
            $stmt = $pdo->prepare("
                SELECT user_id, role FROM users
                WHERE user_id IN (" . implode(',', array_fill(0, count($selectedUsers), '?')) . ")
                AND club_id = ?
            ");
            $params = array_merge($selectedUsers, [$clubId]);
            $stmt->execute($params);
            $validUsers = $stmt->fetchAll();

            // Filter out advisers
            $eligibleUsers = array_filter($validUsers, function($user) {
                return strtolower($user['role']) !== 'adviser';
            });

            if (!empty($eligibleUsers)) {
                $insertStmt = $pdo->prepare("
                    INSERT INTO event_registrations (user_id, requirement_id, registered_by, registered_at)
                    VALUES (?, ?, ?, NOW())
                ");

                foreach ($eligibleUsers as $user) {
                    try {
                        $insertStmt->execute([$user['user_id'], $requirementId, $userId]);
                        $registeredCount++;
                    } catch (PDOException $e) {
                        // Skip if already registered (duplicate key error)
                        if ($e->getCode() !== '23000') {
                            throw $e;
                        }
                    }
                }
            }
        }

        // A fee's assignees are its payers. Create the unpaid obligation for
        // every payer now; otherwise the fee exists only as an assignment and
        // never reaches the member's dashboard, Fees page, or receipt upload.
        if ($requirementType === 'fee' && !empty($eligibleUsers)) {
            $txStmt = $pdo->prepare("
                INSERT INTO transactions
                    (user_id, requirement_id, amount_due, amount_paid, payment_status,
                     payment_method, fee_description, due_date, verified_by, date_added)
                VALUES (?, ?, ?, 0, 'unpaid', NULL, ?, ?, ?, NOW())
                ON DUPLICATE KEY UPDATE transaction_id = LAST_INSERT_ID(transaction_id)
            ");
            foreach ($eligibleUsers as $user) {
                $txStmt->execute([
                    $user['user_id'],
                    $requirementId,
                    $amountDue,
                    $title,
                    $endDatetime,
                    $userId,
                ]);
            }
        }

        // Commit transaction
        $pdo->commit();

        require_once __DIR__ . '/push.php';
        $assigned = array_map(static fn(array $user): int => (int)$user['user_id'], $eligibleUsers ?? []);
        if ($assigned) {
            $when = strtotime($startDatetime) ?: time();
            $dateText = date('M j, Y g:i A', $when);
            $label = $requirementType === 'fee' ? 'Fee' : ($requirementType === 'activity' ? 'Activity' : 'Event');
            $body = $label . ' "' . $title . '" is assigned to you';
            if ($requirementType === 'fee') {
                $body .= ' — ₱' . number_format((float)$amountDue, 2) . ' due ' . date('M j, Y', strtotime($endDatetime) ?: $when);
            } else {
                $body .= ' on ' . $dateText . ($location !== '' ? ' at ' . $location : '');
            }
            $body .= '.';
            $link = $requirementType === 'fee' ? '/fee/' . $requirementId : '/event/' . $requirementId;
            notify_users(
                $pdo,
                (int)$clubId,
                $assigned,
                'requirement_assigned',
                'New ' . strtolower($label) . ': ' . $title,
                $body,
                $link,
                (int)$userId
            );
        }

        $message = 'Requirement created successfully';
        if (in_array($requirementType, ['event', 'activity'])) {
            $message .= " with {$registeredCount} user registrations";
            if ($registeredCount < count($selectedUsers)) {
                $message .= " (advisers excluded from registration)";
            }
        } elseif ($requirementType === 'fee' && $registeredCount > 0) {
            $message .= " with {$registeredCount} payer obligations";
        }

        echo json_encode([
            'success' => true,
            'requirement_id' => $requirementId,
            'message' => $message,
            'registered_users' => $registeredCount,
            'selected_users' => count($selectedUsers)
        ]);

    } catch (Exception $e) {
        $pdo->rollBack();
        throw $e;
    }

} catch (PDOException $e) {
    error_log("Database error in add_requirement_with_registrations.php: " . $e->getMessage());
    http_response_code(500);
    error_log('IMSCCA request failure: ' . $e->getMessage());
    api_error(500, 'The request could not be completed.', 'SERVER_ERROR');
} catch (Exception $e) {
    error_log("Error in add_requirement_with_registrations.php: " . $e->getMessage());
    http_response_code(500);
    error_log('IMSCCA request failure: ' . $e->getMessage());
    api_error(500, 'The request could not be completed.', 'SERVER_ERROR');
}
?>
