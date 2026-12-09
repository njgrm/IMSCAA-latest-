<?php
declare(strict_types=1);
/**
 * Seeds a complete, demo-ready IMSCCA dataset for the mobile app.
 *
 *   C:\xampp\php\php.exe scripts\seed-demo.php
 *
 * Pass --keep to refuse to run when users already exist. By default the script
 * clears operational tables and recreates the demo accounts below.
 *
 * Demo sign-ins (School ID / Password):
 *   ADV-0001  / Admin123!     adviser
 *   PRES-0001 / Officer123!   president
 *   OFF-0001  / Officer123!   officer
 *   2024-0001 / Member123!    member
 */

$host = getenv('IMSCCA_DB_HOST') ?: '127.0.0.1';
$name = getenv('IMSCCA_DB_NAME') ?: 'db_imscca';
$user = getenv('IMSCCA_DB_USER') ?: 'root';
$pass = getenv('IMSCCA_DB_PASSWORD') ?: '';

if (in_array('--keep', $argv, true)) {
    // Guard mode used by installers that do not want to overwrite real data.
}

$pdo = new PDO("mysql:host={$host};dbname={$name};charset=utf8mb4", $user, $pass, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES => false,
]);

function hasUsers(PDO $pdo): bool
{
    try {
        return (int)$pdo->query('SELECT COUNT(*) FROM users')->fetchColumn() > 0;
    } catch (Throwable $e) {
        return false;
    }
}

if (in_array('--keep', $argv, true) && hasUsers($pdo)) {
    fwrite(STDERR, "Users already exist. Re-run without --keep to reseed the demo data.\n");
    exit(1);
}

$pdo->exec('SET FOREIGN_KEY_CHECKS = 0');
$tables = [
    'attendance_status_history', 'attendance_records', 'attendance_time_slots',
    'event_registrations', 'requirement_registrations', 'payment_proofs',
    'mobile_api_tokens', 'transaction_payments', 'transactions', 'requirements',
    'user_qr_codes', 'invite_links', 'approval_requests', 'deletion_requests',
    'audit_log', 'member_import_rows', 'member_import_batches',
    'automatic_absence_processing', 'login_attempts', 'attendance',
    'users', 'club',
];
foreach ($tables as $table) {
    try {
        $pdo->exec("DELETE FROM `{$table}`");
        $pdo->exec("ALTER TABLE `{$table}` AUTO_INCREMENT = 1");
    } catch (Throwable $e) {
        // Older installations may not have every optional table.
    }
}
$pdo->exec('SET FOREIGN_KEY_CHECKS = 1');

// Apply the mobile migration if this is an older copy of the database.
$migration = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'db_imscca' . DIRECTORY_SEPARATOR . 'migrations' . DIRECTORY_SEPARATOR . '2026-12-08_mobile_app.sql';
if (is_file($migration)) {
    $sql = (string)file_get_contents($migration);
    $sql = preg_replace('/^\s*--.*$/m', '', $sql) ?? $sql;
    foreach (array_filter(array_map('trim', explode(';', $sql))) as $statement) {
        try { $pdo->exec($statement); } catch (Throwable $e) { /* idempotent */ }
    }
}

function q(PDO $pdo, string $sql, array $params = []): PDOStatement
{
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    return $stmt;
}

$now = new DateTimeImmutable('now');
function at(string $modifier, string $time = '00:00:00'): string
{
    $date = (new DateTimeImmutable('now'))->modify($modifier)->format('Y-m-d');
    return $date . ' ' . $time;
}

q(
    $pdo,
    'INSERT INTO club (club_name, description, category, date_added) VALUES (?, ?, ?, NOW())',
    ['IMSCCA', 'Student organization operations system for membership, fees, events, and attendance.', 'academic']
);
$clubId = (int)$pdo->lastInsertId();

$accounts = [
    ['ADV-0001', 'Maria', 'S', 'Santos', 'adviser@imscca.test', 'adviser', 'Admin123!', 'BS Information Technology', 'Faculty', 'Office'],
    ['PRES-0001', 'Juan', 'D', 'Dela Cruz', 'president@imscca.test', 'president', 'Officer123!', 'BS Computer Science', '4', 'A'],
    ['OFF-0001', 'Ana', 'R', 'Reyes', 'officer@imscca.test', 'officer', 'Officer123!', 'BS Information Systems', '3', 'B'],
    ['2024-0001', 'Miguel', 'T', 'Torres', 'miguel.torres@imscca.test', 'member', 'Member123!', 'BS Information Technology', '3', 'A'],
    ['2024-0002', 'Sofia', 'G', 'Garcia', 'sofia.garcia@imscca.test', 'member', 'Member123!', 'BS Computer Science', '2', 'B'],
    ['2024-0003', 'Liam', 'M', 'Mendoza', 'liam.mendoza@imscca.test', 'member', 'Member123!', 'BS Information Systems', '4', 'A'],
    ['2024-0004', 'Isabella', 'C', 'Cruz', 'isabella.cruz@imscca.test', 'member', 'Member123!', 'BS Information Technology', '1', 'C'],
    ['2024-0005', 'Noah', 'V', 'Villanueva', 'noah.villanueva@imscca.test', 'member', 'Member123!', 'BS Computer Science', '3', 'A'],
    ['2024-0006', 'Emma', 'B', 'Bautista', 'emma.bautista@imscca.test', 'member', 'Member123!', 'BS Information Systems', '2', 'A'],
];

$userIds = [];
foreach ($accounts as [$schoolId, $fname, $mname, $lname, $email, $role, $plain, $course, $year, $section]) {
    $base = strtolower($fname . '.' . $lname);
    $username = $base;
    while ((int)q($pdo, 'SELECT COUNT(*) FROM users WHERE username = ?', [$username])->fetchColumn() > 0) {
        $username = $base . random_int(10, 99);
    }
    q(
        $pdo,
        'INSERT INTO users (username, password, email, role, club_id, school_id, user_fname, user_mname, user_lname, user_course, user_year, user_section)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [$username, password_hash($plain, PASSWORD_BCRYPT), $email, $role, $clubId, $schoolId, $fname, $mname, $lname, $course, $year, $section]
    );
    $userId = (int)$pdo->lastInsertId();
    $userIds[$schoolId] = $userId;

    q($pdo, 'INSERT INTO user_qr_codes (user_id, qr_code_data, club_id, is_active) VALUES (?, ?, ?, 1)', [
        $userId,
        'CLUB' . $clubId . '_USER' . $userId . '_' . bin2hex(random_bytes(8)),
        $clubId,
    ]);
}

$adviserId = $userIds['ADV-0001'];
$presidentId = $userIds['PRES-0001'];
q($pdo, 'UPDATE club SET club_adviser_id = ?, president_id = ? WHERE club_id = ?', [$adviserId, $presidentId, $clubId]);

function addRequirement(PDO $pdo, int $clubId, string $title, string $description, string $start, string $end, string $location, string $type, string $status, float $amount = 0): int
{
    q(
        $pdo,
        'INSERT INTO requirements (title, description, start_datetime, end_datetime, location, requirement_type, status, club_id, amount_due)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [$title, $description, $start, $end, $location, $type, $status, $clubId, $amount]
    );
    return (int)$pdo->lastInsertId();
}

$assemblyId = addRequirement(
    $pdo, $clubId,
    'General Assembly 2026',
    'Opening assembly for the second semester. Attendance is required for all members. Bring your student ID and IMSCCA QR code.',
    at('today', '00:00:00'), at('today', '23:59:59'), 'University Auditorium', 'event', 'ongoing'
);
$leadershipId = addRequirement(
    $pdo, $clubId,
    'Leadership Summit',
    'A whole-day workshop on student leadership, project planning, and team facilitation.',
    at('+7 days', '08:00:00'), at('+7 days', '16:00:00'), 'Function Hall B', 'event', 'scheduled'
);
$sportsId = addRequirement(
    $pdo, $clubId,
    'Sports Fest',
    'Inter-course sports festival. Members may join volleyball, basketball, or badminton.',
    at('+21 days', '07:00:00'), at('+21 days', '17:00:00'), 'University Gymnasium', 'event', 'scheduled'
);
$outreachId = addRequirement(
    $pdo, $clubId,
    'Community Outreach',
    'Outreach activity at Barangay San Isidro. Volunteers distributed school supplies.',
    at('-14 days', '08:00:00'), at('-14 days', '15:00:00'), 'Barangay San Isidro', 'event', 'completed'
);
$cleanupId = addRequirement(
    $pdo, $clubId,
    'Campus Clean-Up Drive',
    'Join the environment committee in cleaning the north campus grounds.',
    at('+3 days', '06:30:00'), at('+3 days', '10:00:00'), 'North Campus Grounds', 'activity', 'scheduled'
);
$membershipFeeId = addRequirement(
    $pdo, $clubId,
    'Membership Fee 2026',
    'Annual organization membership fee. Covers ID, insurance, and organization projects.',
    at('-30 days', '00:00:00'), at('+15 days', '23:59:59'), 'Treasurer Office', 'fee', 'ongoing', 250.00
);
$shirtFeeId = addRequirement(
    $pdo, $clubId,
    'Organization Shirt',
    'Official IMSCCA shirt. Upload your receipt after paying at the treasurer office.',
    at('-5 days', '00:00:00'), at('+30 days', '23:59:59'), 'Treasurer Office', 'fee', 'ongoing', 450.00
);

$memberIds = [];
foreach (['2024-0001', '2024-0002', '2024-0003', '2024-0004', '2024-0005', '2024-0006'] as $schoolId) {
    $memberIds[] = $userIds[$schoolId];
}

// Event registrations: everyone for the assembly, four for the summit.
foreach ($memberIds as $userId) {
    q($pdo, 'INSERT INTO event_registrations (requirement_id, user_id, status, registered_by) VALUES (?, ?, ?, ?)', [$assemblyId, $userId, 'registered', $presidentId]);
}
foreach (array_slice($memberIds, 0, 4) as $userId) {
    q($pdo, 'INSERT INTO event_registrations (requirement_id, user_id, status, registered_by) VALUES (?, ?, ?, ?)', [$leadershipId, $userId, 'registered', $presidentId]);
}
foreach (array_slice($memberIds, 1, 3) as $userId) {
    q($pdo, 'INSERT INTO event_registrations (requirement_id, user_id, status, registered_by) VALUES (?, ?, ?, ?)', [$outreachId, $userId, 'registered', $presidentId]);
}

q($pdo, 'INSERT INTO attendance_time_slots (requirement_id, slot_name, start_time, end_time, date, is_active, created_by) VALUES (?, ?, ?, ?, CURDATE(), 1, ?)', [$assemblyId, 'Morning Check-in', '08:00:00', '10:00:00', $presidentId]);
$morningSlot = (int)$pdo->lastInsertId();
q($pdo, 'INSERT INTO attendance_time_slots (requirement_id, slot_name, start_time, end_time, date, is_active, created_by) VALUES (?, ?, ?, ?, CURDATE(), 1, ?)', [$assemblyId, 'Afternoon Check-in', '13:00:00', '15:00:00', $presidentId]);
$afternoonSlot = (int)$pdo->lastInsertId();

function addTransaction(PDO $pdo, int $userId, int $requirementId, float $due, float $paid, string $description, string $dueDate, int $verifiedBy, ?string $method = null): int
{
    $status = $paid <= 0 ? 'unpaid' : ($paid < $due ? 'partial' : 'paid');
    q(
        $pdo,
        'INSERT INTO transactions (user_id, requirement_id, amount_due, amount_paid, payment_status, payment_method, due_date, verified_by, fee_description, date_added)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())',
        [$userId, $requirementId, $due, $paid, $status, $paid > 0 ? ($method ?: 'cash') : null, $dueDate, $verifiedBy, $description]
    );
    $txId = (int)$pdo->lastInsertId();

    if ($paid > 0) {
        q($pdo, 'INSERT INTO transaction_payments (transaction_id, amount, payment_method, reference_number, note, recorded_by, payment_date) VALUES (?, ?, ?, ?, ?, ?, NOW())', [
            $txId, $paid, $method ?: 'cash', 'DEMO-' . $txId, 'Seeded demo payment', $verifiedBy,
        ]);
    }
    return $txId;
}

$feeStates = [
    // userId, membership paid, shirt paid
    [$memberIds[0], 250.0, 0.0],
    [$memberIds[1], 100.0, 0.0],
    [$memberIds[2], 0.0, 200.0],
    [$memberIds[3], 250.0, 450.0],
    [$memberIds[4], 150.0, 0.0],
    [$memberIds[5], 0.0, 0.0],
];
$membershipTxIds = [];
$shirtTxIds = [];
foreach ($feeStates as [$userId, $membershipPaid, $shirtPaid]) {
    $membershipTxIds[$userId] = addTransaction($pdo, $userId, $membershipFeeId, 250.00, $membershipPaid, 'Annual membership fee', at('+15 days', '23:59:59'), $adviserId, $membershipPaid > 0 ? 'gcash' : null);
    if ($shirtPaid > 0 || in_array($userId, [$memberIds[0], $memberIds[1], $memberIds[2], $memberIds[3]], true)) {
        $shirtTxIds[$userId] = addTransaction($pdo, $userId, $shirtFeeId, 450.00, $shirtPaid, 'Organization shirt', at('+30 days', '23:59:59'), $adviserId, $shirtPaid > 0 ? 'cash' : null);
    }
}

$attendanceRows = [
    [$memberIds[0], $assemblyId, $morningSlot, 'present', 'Checked in on time'],
    [$memberIds[1], $assemblyId, $morningSlot, 'late', 'Arrived 15 minutes late'],
    [$memberIds[2], $assemblyId, null, 'absent', 'No check-in recorded'],
    [$memberIds[3], $assemblyId, $morningSlot, 'present', null],
    [$memberIds[4], $assemblyId, null, 'excused', 'Excused with adviser approval'],
    [$memberIds[5], $assemblyId, $morningSlot, 'present', null],
    [$memberIds[0], $outreachId, null, 'present', null],
    [$memberIds[1], $outreachId, null, 'present', null],
    [$memberIds[3], $outreachId, null, 'late', 'Arrived after the orientation'],
];
foreach ($attendanceRows as [$userId, $requirementId, $slotId, $status, $notes]) {
    q(
        $pdo,
        'INSERT INTO attendance_records (user_id, requirement_id, slot_id, verified_by, club_id, scan_datetime, attendance_status, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [$userId, $requirementId, $slotId, $presidentId, $clubId, at('today', '09:15:00'), $status, $notes]
    );
}

// A pending officer request makes the Approvals screen non-empty.
q(
    $pdo,
    "INSERT INTO approval_requests (type, approval_type, target_id, club_id, requested_by, status, reason, request_type)
     VALUES ('transaction', 'delete', ?, ?, ?, 'pending', 'Duplicate fee entry created during enrollment.', 'deletion')",
    [$membershipTxIds[$memberIds[5]], $clubId, $presidentId]
);

// Sample unused invite for the member-onboarding flow.
q(
    $pdo,
    "INSERT INTO invite_links (token, role, allowed_signups, used_count, expiry, club_id, created_by, target_school_id, target_email)
     VALUES (?, 'member', 1, 0, ?, ?, ?, '2026-0007', 'new.member@imscca.test')",
    ['demo-invite-' . bin2hex(random_bytes(8)), at('+7 days', '23:59:59'), $clubId, $adviserId]
);

$audit = [
    [$adviserId, null, 'club_registered', 'club', $clubId, ['club' => 'IMSCCA'], '-30 days'],
    [$presidentId, $memberIds[0], 'payment_recorded', 'transaction', $membershipTxIds[$memberIds[0]], ['amount' => 250, 'payment_method' => 'gcash'], '-2 days'],
    [$presidentId, $memberIds[1], 'payment_recorded', 'transaction', $membershipTxIds[$memberIds[1]], ['amount' => 100, 'payment_method' => 'gcash'], '-1 day'],
    [$presidentId, null, 'attendance_recorded', 'attendance', 1, ['event' => 'General Assembly 2026'], 'today'],
];
foreach ($audit as [$actorId, $subjectId, $action, $entityType, $entityId, $metadata, $modifier]) {
    q(
        $pdo,
        'INSERT INTO audit_log (club_id, actor_user_id, subject_user_id, action, entity_type, entity_id, metadata, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [$clubId, $actorId, $subjectId, $action, $entityType, $entityId, json_encode($metadata), at($modifier, '10:00:00')]
    );
}

echo "IMSCCA demo data seeded.\n";
echo "Club: IMSCCA (#{$clubId})\n";
echo "Accounts:\n";
echo "  ADV-0001  / Admin123!    (adviser)\n";
echo "  PRES-0001 / Officer123!  (president)\n";
echo "  OFF-0001  / Officer123!  (officer)\n";
echo "  2024-0001 / Member123!   (member)\n";
echo "  2024-0002..0006 / Member123!\n";
