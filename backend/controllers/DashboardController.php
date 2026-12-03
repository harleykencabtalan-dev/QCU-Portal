<?php

declare(strict_types=1);

final class DashboardController
{
    public static function studentDashboard(PDO $pdo): void
    {
        $user = Auth::requireUser($pdo);

        $reservations = ReservationService::fetchReservations($pdo, ['user_id' => $user['id']]);
        $activeBookings = array_values(array_filter(
            $reservations,
            static fn ($r) => in_array($r['status'], ['PENDING', 'APPROVED'], true)
        ));

        $annStmt = $pdo->prepare(
            "SELECT DISTINCT a.*, u.name AS publisher_name
             FROM announcements a
             INNER JOIN users u ON u.id = a.published_by
             LEFT JOIN announcement_target_colleges atc ON atc.announcement_id = a.id
             WHERE a.audience_scope = 'ALL'
                OR (:is_leader = 1 AND a.audience_scope = 'STUDENT_LEADERS')
                OR (a.audience_scope = 'COLLEGES' AND atc.college_id = :cid)
             ORDER BY a.is_pinned DESC, a.created_at DESC
             LIMIT 5"
        );
        $annStmt->execute([
            ':is_leader' => $user['is_student_leader'] ? 1 : 0,
            ':cid' => $user['college_id'] ?? 0,
        ]);
        $announcements = array_map(static function (array $row): array {
            $row['id'] = (int) $row['id'];
            $row['is_pinned'] = (bool) $row['is_pinned'];
            $row['published_by'] = (int) $row['published_by'];
            return $row;
        }, $annStmt->fetchAll());

        $evStmt = $pdo->prepare(
            "SELECT ce.*,
                    COALESCE(f.name, ce.custom_location) AS location,
                    COALESCE(o.name, ce.custom_organizer) AS organizer,
                    (SELECT COUNT(*) FROM event_rsvps er WHERE er.event_id = ce.id) AS rsvp_count,
                    EXISTS(SELECT 1 FROM event_rsvps er2 WHERE er2.event_id = ce.id AND er2.user_id = :uid) AS is_rsvped
             FROM campus_events ce
             LEFT JOIN facilities f ON f.id = ce.facility_id
             LEFT JOIN organizations o ON o.id = ce.organization_id
             ORDER BY ce.event_date ASC, ce.start_time ASC
             LIMIT 5"
        );
        $evStmt->execute([':uid' => $user['id']]);
        $events = array_map(static function (array $row): array {
            $row['id'] = (int) $row['id'];
            $row['rsvp_count'] = (int) $row['rsvp_count'];
            $row['is_rsvped'] = (bool) $row['is_rsvped'];
            $row['start_time'] = substr((string) $row['start_time'], 0, 5);
            $row['end_time'] = substr((string) $row['end_time'], 0, 5);
            return $row;
        }, $evStmt->fetchAll());

        $tktStmt = $pdo->prepare(
            'SELECT t.*, tc.type, tc.name AS category
             FROM helpdesk_tickets t
             INNER JOIN ticket_categories tc ON tc.id = t.category_id
             WHERE t.user_id = :uid
             ORDER BY t.updated_at DESC
             LIMIT 5'
        );
        $tktStmt->execute([':uid' => $user['id']]);
        $tickets = $tktStmt->fetchAll();

        $rsvpCountStmt = $pdo->prepare('SELECT COUNT(*) FROM event_rsvps WHERE user_id = :uid');
        $rsvpCountStmt->execute([':uid' => $user['id']]);

        Response::json([
            'digital_id' => $user,
            'kpis' => [
                'active_bookings' => count($activeBookings),
                'approved_bookings' => count(array_filter($activeBookings, static fn ($r) => $r['status'] === 'APPROVED')),
                'pending_bookings' => count(array_filter($activeBookings, static fn ($r) => $r['status'] === 'PENDING')),
                'my_rsvps' => (int) $rsvpCountStmt->fetchColumn(),
                'open_tickets' => count(array_filter($tickets, static fn ($t) => !in_array($t['status'], ['RESOLVED', 'REJECTED'], true))),
            ],
            'upcoming_reservations' => array_slice($reservations, 0, 5),
            'pinned_announcements' => $announcements,
            'upcoming_events' => $events,
            'recent_tickets' => $tickets,
        ]);
    }

    public static function adminDashboard(PDO $pdo): void
    {
        Auth::requireAdmin($pdo);

        $facilitiesById = [];
        foreach (ReservationService::fetchFacilities($pdo) as $f) {
            $facilitiesById[$f['id']] = $f;
        }

        $pending = ReservationService::fetchReservations($pdo, ['status' => 'PENDING']);
        $pendingWithConflicts = ReservationService::annotateConflicts($pending, $facilitiesById);
        $conflictCount = count(array_filter($pendingWithConflicts, static fn ($r) => $r['has_conflict']));

        $approvedCount = (int) $pdo->query("SELECT COUNT(*) FROM reservations WHERE status = 'APPROVED'")->fetchColumn();
        $openTickets = (int) $pdo->query("SELECT COUNT(*) FROM helpdesk_tickets WHERE status NOT IN ('RESOLVED', 'REJECTED')")->fetchColumn();
        $leaderCount = (int) $pdo->query('SELECT COUNT(DISTINCT user_id) FROM user_organizations WHERE is_verified_leader = 1')->fetchColumn();

        $auditStmt = $pdo->query(
            'SELECT al.*, u.name AS actor_name FROM audit_logs al INNER JOIN users u ON u.id = al.actor_user_id ORDER BY al.created_at DESC, al.id DESC LIMIT 10'
        );

        Response::json([
            'kpis' => [
                'pending_approvals' => count($pendingWithConflicts),
                'pending_with_conflicts' => $conflictCount,
                'approved_bookings' => $approvedCount,
                'open_tickets' => $openTickets,
                'verified_student_leaders' => $leaderCount,
            ],
            'pending_queue' => $pendingWithConflicts,
            'recent_audit_logs' => $auditStmt->fetchAll(),
        ]);
    }

    public static function listStudents(PDO $pdo): void
    {
        Auth::requireAdmin($pdo);
        $stmt = $pdo->query(
            "SELECT u.*, c.name AS college_name
             FROM users u
             LEFT JOIN colleges c ON c.id = u.college_id
             WHERE u.role = 'STUDENT'
             ORDER BY u.name ASC"
        );
        $students = Auth::hydrateUsers($pdo, $stmt->fetchAll());
        usort($students, static fn (array $a, array $b): int => ($b['is_student_leader'] <=> $a['is_student_leader']) ?: strcmp($a['name'], $b['name']));
        Response::json(['students' => $students]);
    }

    public static function toggleLeaderBadge(PDO $pdo, array $params): void
    {
        $admin = Auth::requireAdmin($pdo);
        $studentId = (int) ($params['id'] ?? 0);
        $body = Response::getJsonBody();

        $student = Auth::fetchUserById($pdo, $studentId);
        if (!$student || $student['role'] !== 'STUDENT') {
            Response::error('Student account not found.', 404);
        }

        $enable = array_key_exists('is_student_leader', $body)
            ? (bool) $body['is_student_leader']
            : !$student['is_student_leader'];

        $orgName = trim((string) ($body['organization_name'] ?? ($student['organization_name'] ?? '')));

        $pdo->beginTransaction();
        try {
            if ($enable) {
                $targetOrg = $orgName !== '' ? $orgName : 'Accredited Student Organization';
                $pdo->prepare('INSERT IGNORE INTO organizations (name) VALUES (:name)')->execute([':name' => $targetOrg]);
                $orgIdStmt = $pdo->prepare('SELECT id FROM organizations WHERE name = :name LIMIT 1');
                $orgIdStmt->execute([':name' => $targetOrg]);
                $orgId = (int) $orgIdStmt->fetchColumn();

                $pdo->prepare(
                    'INSERT INTO user_organizations (user_id, organization_id, is_verified_leader)
                     VALUES (:uid, :oid, 1)
                     ON DUPLICATE KEY UPDATE is_verified_leader = 1'
                )->execute([':uid' => $studentId, ':oid' => $orgId]);
            } else {
                $pdo->prepare('UPDATE user_organizations SET is_verified_leader = 0 WHERE user_id = :uid')
                    ->execute([':uid' => $studentId]);
                $targetOrg = $student['organization_name'] ?? 'None';
            }

            $pdo->prepare(
                "INSERT INTO audit_logs (actor_user_id, action, target_type, target_id, details) VALUES (:aid, 'BADGE_TOGGLE', 'USER', :tid, :det)"
            )->execute([
                ':aid' => $admin['id'],
                ':tid' => (string) $studentId,
                ':det' => sprintf(
                    '%s Student Leader badge for %s (%s).',
                    $enable ? 'Enabled' : 'Revoked',
                    $student['name'],
                    $targetOrg
                ),
            ]);

            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }

        Response::json([
            'message' => 'Student Leader badge updated.',
            'student' => Auth::fetchUserById($pdo, $studentId),
        ]);
    }

    public static function auditLogs(PDO $pdo): void
    {
        Auth::requireAdmin($pdo);
        $stmt = $pdo->query(
            'SELECT al.*, u.name AS actor_name FROM audit_logs al INNER JOIN users u ON u.id = al.actor_user_id ORDER BY al.created_at DESC, al.id DESC LIMIT 50'
        );
        Response::json(['audit_logs' => $stmt->fetchAll()]);
    }

    public static function resetDemo(PDO $pdo): void
    {
        $admin = Auth::requireAdmin($pdo);
        DemoSeeder::reset($pdo, $admin['id']);
        Response::json([
            'message' => 'Demo database successfully reset to initial 4NF hackathon seed state.',
        ]);
    }
}
