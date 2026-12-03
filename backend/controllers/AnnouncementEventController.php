<?php

declare(strict_types=1);

final class AnnouncementEventController
{
    private static function hydrateAnnouncements(PDO $pdo, array $rows): array
    {
        if (empty($rows)) {
            return [];
        }
        $ids = array_map(static fn (array $r): int => (int) $r['id'], $rows);
        $placeholders = implode(',', array_fill(0, count($ids), '?'));

        $colStmt = $pdo->prepare(
            "SELECT atc.announcement_id, c.id AS college_id, c.name AS college_name
             FROM announcement_target_colleges atc
             INNER JOIN colleges c ON c.id = atc.college_id
             WHERE atc.announcement_id IN ({$placeholders})
             ORDER BY c.name ASC"
        );
        $colStmt->execute($ids);
        $collegesByAnn = [];
        foreach ($colStmt->fetchAll() as $c) {
            $collegesByAnn[(int) $c['announcement_id']][] = [
                'id' => (int) $c['college_id'],
                'name' => $c['college_name'],
            ];
        }

        $result = [];
        foreach ($rows as $row) {
            $aid = (int) $row['id'];
            $cols = $collegesByAnn[$aid] ?? [];
            $result[] = [
                'id' => $aid,
                'title' => $row['title'],
                'body' => $row['body'],
                'category' => $row['category'],
                'audience_scope' => $row['audience_scope'],
                'target_college_ids' => array_map(static fn (array $c): int => $c['id'], $cols),
                'target_colleges' => array_map(static fn (array $c): string => $c['name'], $cols),
                'is_pinned' => (bool) $row['is_pinned'],
                'published_by' => (int) $row['published_by'],
                'publisher_name' => $row['publisher_name'] ?? null,
                'created_at' => $row['created_at'],
                'updated_at' => $row['updated_at'],
            ];
        }
        return $result;
    }

    public static function listAnnouncements(PDO $pdo): void
    {
        $user = Auth::currentUser($pdo);
        if ($user === null || $user['role'] === 'ADMIN') {
            $stmt = $pdo->query(
                'SELECT a.*, u.name AS publisher_name
                 FROM announcements a
                 INNER JOIN users u ON u.id = a.published_by
                 ORDER BY a.is_pinned DESC, a.created_at DESC'
            );
        } else {
            $stmt = $pdo->prepare(
                "SELECT DISTINCT a.*, u.name AS publisher_name
                 FROM announcements a
                 INNER JOIN users u ON u.id = a.published_by
                 LEFT JOIN announcement_target_colleges atc ON atc.announcement_id = a.id
                 WHERE a.audience_scope = 'ALL'
                    OR (:is_leader = 1 AND a.audience_scope = 'STUDENT_LEADERS')
                    OR (a.audience_scope = 'COLLEGES' AND atc.college_id = :cid)
                 ORDER BY a.is_pinned DESC, a.created_at DESC"
            );
            $stmt->execute([
                ':is_leader' => $user['is_student_leader'] ? 1 : 0,
                ':cid' => $user['college_id'] ?? 0,
            ]);
        }

        Response::json(['announcements' => self::hydrateAnnouncements($pdo, $stmt->fetchAll())]);
    }

    public static function createAnnouncement(PDO $pdo): void
    {
        $admin = Auth::requireAdmin($pdo);
        $body = Response::getJsonBody();

        $title = trim((string) ($body['title'] ?? ''));
        $content = trim((string) ($body['body'] ?? ''));
        $category = strtoupper(trim((string) ($body['category'] ?? 'ADVISORY')));
        $scope = strtoupper(trim((string) ($body['audience_scope'] ?? ($body['target_audience'] ?? 'ALL'))));
        $collegeIds = is_array($body['target_college_ids'] ?? null)
            ? array_values(array_unique(array_filter(array_map('intval', $body['target_college_ids']), static fn (int $x): bool => $x > 0)))
            : [];
        $isPinned = !empty($body['is_pinned']) ? 1 : 0;

        if ($title === '' || $content === '') {
            Response::error('title and body are required.', 422);
        }
        if (!in_array($category, ['ADVISORY', 'ACADEMIC', 'ORG', 'URGENT'], true)) {
            Response::error('Invalid category. Expected ADVISORY, ACADEMIC, ORG, or URGENT.', 422);
        }
        if (!in_array($scope, ['ALL', 'STUDENT_LEADERS', 'COLLEGES'], true)) {
            Response::error('Invalid audience_scope. Expected ALL, STUDENT_LEADERS, or COLLEGES.', 422);
        }
        if ($scope === 'COLLEGES' && empty($collegeIds)) {
            Response::error('target_college_ids is required when audience_scope is COLLEGES.', 422);
        }

        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare(
                'INSERT INTO announcements (title, body, category, audience_scope, is_pinned, published_by)
                 VALUES (:t, :b, :c, :s, :p, :uid)'
            );
            $stmt->execute([
                ':t' => $title,
                ':b' => $content,
                ':c' => $category,
                ':s' => $scope,
                ':p' => $isPinned,
                ':uid' => $admin['id'],
            ]);

            $newId = (int) $pdo->lastInsertId();
            if ($scope === 'COLLEGES') {
                $link = $pdo->prepare('INSERT IGNORE INTO announcement_target_colleges (announcement_id, college_id) VALUES (:aid, :cid)');
                foreach ($collegeIds as $cid) {
                    $link->execute([':aid' => $newId, ':cid' => $cid]);
                }
            }
            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }

        $fetch = $pdo->prepare('SELECT a.*, u.name AS publisher_name FROM announcements a INNER JOIN users u ON u.id = a.published_by WHERE a.id = :id LIMIT 1');
        $fetch->execute([':id' => $newId]);
        Response::json(['announcement' => self::hydrateAnnouncements($pdo, [$fetch->fetch()])[0]], 201);
    }

    public static function updateAnnouncement(PDO $pdo, array $params): void
    {
        Auth::requireAdmin($pdo);
        $id = (int) ($params['id'] ?? 0);
        $body = Response::getJsonBody();

        $curStmt = $pdo->prepare('SELECT * FROM announcements WHERE id = :id LIMIT 1');
        $curStmt->execute([':id' => $id]);
        $cur = $curStmt->fetch();
        if (!$cur) {
            Response::error('Announcement not found.', 404);
        }

        $scope = strtoupper(trim((string) ($body['audience_scope'] ?? $cur['audience_scope'])));
        if (!in_array($scope, ['ALL', 'STUDENT_LEADERS', 'COLLEGES'], true)) {
            Response::error('Invalid audience_scope.', 422);
        }

        $pdo->beginTransaction();
        try {
            $pdo->prepare(
                'UPDATE announcements SET title = :t, body = :b, category = :c, audience_scope = :s, is_pinned = :p WHERE id = :id'
            )->execute([
                ':t' => trim((string) ($body['title'] ?? $cur['title'])),
                ':b' => trim((string) ($body['body'] ?? $cur['body'])),
                ':c' => strtoupper(trim((string) ($body['category'] ?? $cur['category']))),
                ':s' => $scope,
                ':p' => array_key_exists('is_pinned', $body) ? (!empty($body['is_pinned']) ? 1 : 0) : (int) $cur['is_pinned'],
                ':id' => $id,
            ]);

            if ($scope !== 'COLLEGES') {
                $pdo->prepare('DELETE FROM announcement_target_colleges WHERE announcement_id = :aid')->execute([':aid' => $id]);
            } elseif (is_array($body['target_college_ids'] ?? null)) {
                $pdo->prepare('DELETE FROM announcement_target_colleges WHERE announcement_id = :aid')->execute([':aid' => $id]);
                $link = $pdo->prepare('INSERT IGNORE INTO announcement_target_colleges (announcement_id, college_id) VALUES (:aid, :cid)');
                foreach ($body['target_college_ids'] as $cid) {
                    if ((int) $cid > 0) {
                        $link->execute([':aid' => $id, ':cid' => (int) $cid]);
                    }
                }
            }
            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }

        $fetch = $pdo->prepare('SELECT a.*, u.name AS publisher_name FROM announcements a INNER JOIN users u ON u.id = a.published_by WHERE a.id = :id LIMIT 1');
        $fetch->execute([':id' => $id]);
        Response::json(['announcement' => self::hydrateAnnouncements($pdo, [$fetch->fetch()])[0]]);
    }

    public static function deleteAnnouncement(PDO $pdo, array $params): void
    {
        Auth::requireAdmin($pdo);
        $id = (int) ($params['id'] ?? 0);
        $del = $pdo->prepare('DELETE FROM announcements WHERE id = :id');
        $del->execute([':id' => $id]);
        if ($del->rowCount() === 0) {
            Response::error('Announcement not found.', 404);
        }
        Response::json(['message' => 'Announcement deleted.']);
    }

    public static function listEvents(PDO $pdo): void
    {
        $user = Auth::currentUser($pdo);
        $uid = $user ? $user['id'] : 0;

        $stmt = $pdo->prepare(
            "SELECT ce.*,
                    COALESCE(f.name, ce.custom_location) AS location,
                    COALESCE(o.name, ce.custom_organizer) AS organizer,
                    (SELECT COUNT(*) FROM event_rsvps er WHERE er.event_id = ce.id) AS rsvp_count,
                    EXISTS(SELECT 1 FROM event_rsvps er2 WHERE er2.event_id = ce.id AND er2.user_id = :uid) AS is_rsvped
             FROM campus_events ce
             LEFT JOIN facilities f ON f.id = ce.facility_id
             LEFT JOIN organizations o ON o.id = ce.organization_id
             ORDER BY ce.event_date ASC, ce.start_time ASC"
        );
        $stmt->execute([':uid' => $uid]);

        $events = array_map(static function (array $row): array {
            $row['id'] = (int) $row['id'];
            $row['facility_id'] = $row['facility_id'] !== null ? (int) $row['facility_id'] : null;
            $row['organization_id'] = $row['organization_id'] !== null ? (int) $row['organization_id'] : null;
            $row['rsvp_count'] = (int) $row['rsvp_count'];
            $row['is_rsvped'] = (bool) $row['is_rsvped'];
            $row['linked_reservation_id'] = $row['linked_reservation_id'] !== null ? (int) $row['linked_reservation_id'] : null;
            $row['start_time'] = substr((string) $row['start_time'], 0, 5);
            $row['end_time'] = substr((string) $row['end_time'], 0, 5);
            return $row;
        }, $stmt->fetchAll());

        Response::json(['events' => $events]);
    }

    public static function createEvent(PDO $pdo): void
    {
        Auth::requireAdmin($pdo);
        $body = Response::getJsonBody();

        $title = trim((string) ($body['title'] ?? ''));
        $desc = trim((string) ($body['description'] ?? ''));
        $date = trim((string) ($body['event_date'] ?? ''));
        $start = trim((string) ($body['start_time'] ?? ''));
        $end = trim((string) ($body['end_time'] ?? ''));
        $facilityId = !empty($body['facility_id']) ? (int) $body['facility_id'] : null;
        $customLoc = trim((string) ($body['custom_location'] ?? ($body['location'] ?? '')));
        $orgId = !empty($body['organization_id']) ? (int) $body['organization_id'] : null;
        $customOrg = trim((string) ($body['custom_organizer'] ?? ($body['organizer'] ?? 'QCU Administration')));

        if ($title === '' || $date === '' || $start === '' || $end === '' || ($facilityId === null && $customLoc === '')) {
            Response::error('title, event_date, start_time, end_time, and either facility_id or location are required.', 422);
        }

        $stmt = $pdo->prepare(
            'INSERT INTO campus_events
             (title, description, event_date, start_time, end_time, facility_id, custom_location, organization_id, custom_organizer)
             VALUES (:t, :d, :ed, :st, :et, :fid, :cloc, :oid, :corg)'
        );
        $stmt->execute([
            ':t' => $title,
            ':d' => $desc !== '' ? $desc : $title,
            ':ed' => $date,
            ':st' => ReservationService::normalizeTimeSql($start),
            ':et' => ReservationService::normalizeTimeSql($end),
            ':fid' => $facilityId,
            ':cloc' => $facilityId === null ? $customLoc : null,
            ':oid' => $orgId,
            ':corg' => $orgId === null ? $customOrg : null,
        ]);

        $newId = (int) $pdo->lastInsertId();
        $fetch = $pdo->prepare(
            'SELECT ce.*, COALESCE(f.name, ce.custom_location) AS location, COALESCE(o.name, ce.custom_organizer) AS organizer
             FROM campus_events ce
             LEFT JOIN facilities f ON f.id = ce.facility_id
             LEFT JOIN organizations o ON o.id = ce.organization_id
             WHERE ce.id = :id LIMIT 1'
        );
        $fetch->execute([':id' => $newId]);
        Response::json(['event' => $fetch->fetch()], 201);
    }

    public static function toggleRsvp(PDO $pdo, array $params): void
    {
        $user = Auth::requireUser($pdo);
        $eventId = (int) ($params['id'] ?? 0);

        $evStmt = $pdo->prepare('SELECT id FROM campus_events WHERE id = :id LIMIT 1');
        $evStmt->execute([':id' => $eventId]);
        if (!$evStmt->fetch()) {
            Response::error('Campus event not found.', 404);
        }

        $check = $pdo->prepare('SELECT 1 FROM event_rsvps WHERE event_id = :eid AND user_id = :uid LIMIT 1');
        $check->execute([':eid' => $eventId, ':uid' => $user['id']]);
        if ($check->fetch()) {
            $pdo->prepare('DELETE FROM event_rsvps WHERE event_id = :eid AND user_id = :uid')
                ->execute([':eid' => $eventId, ':uid' => $user['id']]);
            $going = false;
        } else {
            $pdo->prepare('INSERT INTO event_rsvps (event_id, user_id) VALUES (:eid, :uid)')
                ->execute([':eid' => $eventId, ':uid' => $user['id']]);
            $going = true;
        }

        $cntStmt = $pdo->prepare('SELECT COUNT(*) FROM event_rsvps WHERE event_id = :eid');
        $cntStmt->execute([':eid' => $eventId]);

        Response::json([
            'event_id' => $eventId,
            'is_rsvped' => $going,
            'rsvp_count' => (int) $cntStmt->fetchColumn(),
        ]);
    }
}
