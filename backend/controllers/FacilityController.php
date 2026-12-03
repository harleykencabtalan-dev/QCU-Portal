<?php

declare(strict_types=1);

final class FacilityController
{
    public static function index(PDO $pdo): void
    {
        $user = Auth::currentUser($pdo);
        $facilities = ReservationService::fetchFacilities($pdo);
        foreach ($facilities as &$fac) {
            $fac['can_current_user_book'] = $user === null
                ? !$fac['require_student_leader']
                : ($user['role'] === 'ADMIN' || !$fac['require_student_leader'] || $user['is_student_leader']);
        }
        unset($fac);

        Response::json(['facilities' => $facilities]);
    }

    public static function show(PDO $pdo, array $params): void
    {
        $id = (int) ($params['id'] ?? 0);
        $facilities = ReservationService::fetchFacilities($pdo, $id);
        if (empty($facilities)) {
            Response::error('Facility not found.', 404);
        }
        Response::json(['facility' => $facilities[0]]);
    }

    public static function create(PDO $pdo): void
    {
        $admin = Auth::requireAdmin($pdo);
        $body = Response::getJsonBody();

        $name = trim((string) ($body['name'] ?? ''));
        $categoryCode = strtoupper(trim((string) ($body['category'] ?? '')));
        $location = trim((string) ($body['location'] ?? ''));
        $description = trim((string) ($body['description'] ?? ''));
        $maxCap = (int) ($body['max_capacity'] ?? 0);

        if ($name === '' || $categoryCode === '' || $location === '' || $maxCap <= 0) {
            Response::error('name, category (COLLAB_ROOM|GYMNASIUM|AUDITORIUM), location, and max_capacity > 0 are required.', 422);
        }

        $catStmt = $pdo->prepare('SELECT id FROM facility_categories WHERE code = :code LIMIT 1');
        $catStmt->execute([':code' => $categoryCode]);
        $catId = (int) $catStmt->fetchColumn();
        if ($catId <= 0) {
            Response::error('Invalid category. Expected COLLAB_ROOM, GYMNASIUM, or AUDITORIUM.', 422);
        }

        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare(
                "INSERT INTO facilities
                 (name, category_id, location, description, min_capacity, max_capacity, require_student_leader, require_attachment, operating_start, operating_end, min_duration_minutes, max_duration_minutes, cleanup_buffer_minutes, min_lead_time_hours, max_active_bookings_per_student, is_active)
                 VALUES
                 (:name, :cid, :loc, :desc, :minc, :maxc, :rsl, :ratt, :ops, :ope, :mind, :maxd, :buf, :lead, :maxb, :act)"
            );
            $stmt->execute([
                ':name' => $name,
                ':cid' => $catId,
                ':loc' => $location,
                ':desc' => $description !== '' ? $description : $name,
                ':minc' => max(1, (int) ($body['min_capacity'] ?? 1)),
                ':maxc' => $maxCap,
                ':rsl' => !empty($body['require_student_leader']) ? 1 : 0,
                ':ratt' => !empty($body['require_attachment']) ? 1 : 0,
                ':ops' => ReservationService::normalizeTimeSql((string) ($body['operating_start'] ?? '07:00')),
                ':ope' => ReservationService::normalizeTimeSql((string) ($body['operating_end'] ?? '20:00')),
                ':mind' => max(15, (int) ($body['min_duration_minutes'] ?? 30)),
                ':maxd' => max(30, (int) ($body['max_duration_minutes'] ?? 120)),
                ':buf' => max(0, (int) ($body['cleanup_buffer_minutes'] ?? 15)),
                ':lead' => max(0, (int) ($body['min_lead_time_hours'] ?? 1)),
                ':maxb' => max(1, (int) ($body['max_active_bookings_per_student'] ?? 2)),
                ':act' => array_key_exists('is_active', $body) ? (!empty($body['is_active']) ? 1 : 0) : 1,
            ]);

            $newId = (int) $pdo->lastInsertId();
            if (is_array($body['amenities'] ?? null)) {
                ReservationService::syncFacilityAmenities($pdo, $newId, $body['amenities']);
            }
            if (is_array($body['available_equipment'] ?? null)) {
                ReservationService::syncFacilityEquipment($pdo, $newId, $body['available_equipment']);
            }

            $pdo->prepare(
                "INSERT INTO audit_logs (actor_user_id, action, target_type, target_id, details) VALUES (:aid, 'CONFIG_UPDATE', 'FACILITY', :tid, :det)"
            )->execute([':aid' => $admin['id'], ':tid' => (string) $newId, ':det' => "Created facility {$name}."]);

            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }

        self::show($pdo, ['id' => $newId]);
    }

    public static function update(PDO $pdo, array $params): void
    {
        $admin = Auth::requireAdmin($pdo);
        $id = (int) ($params['id'] ?? 0);
        $body = Response::getJsonBody();

        $curStmt = $pdo->prepare('SELECT * FROM facilities WHERE id = :id LIMIT 1');
        $curStmt->execute([':id' => $id]);
        $cur = $curStmt->fetch();
        if (!$cur) {
            Response::error('Facility not found.', 404);
        }

        $pdo->beginTransaction();
        try {
            $upd = $pdo->prepare(
                "UPDATE facilities SET
                    name = :name,
                    location = :loc,
                    description = :desc,
                    min_capacity = :minc,
                    max_capacity = :maxc,
                    require_student_leader = :rsl,
                    require_attachment = :ratt,
                    operating_start = :ops,
                    operating_end = :ope,
                    min_duration_minutes = :mind,
                    max_duration_minutes = :maxd,
                    cleanup_buffer_minutes = :buf,
                    min_lead_time_hours = :lead,
                    max_active_bookings_per_student = :maxb,
                    is_active = :act
                 WHERE id = :id"
            );

            $upd->execute([
                ':name' => trim((string) ($body['name'] ?? $cur['name'])),
                ':loc' => trim((string) ($body['location'] ?? $cur['location'])),
                ':desc' => trim((string) ($body['description'] ?? $cur['description'])),
                ':minc' => (int) ($body['min_capacity'] ?? $cur['min_capacity']),
                ':maxc' => (int) ($body['max_capacity'] ?? $cur['max_capacity']),
                ':rsl' => array_key_exists('require_student_leader', $body) ? (!empty($body['require_student_leader']) ? 1 : 0) : (int) $cur['require_student_leader'],
                ':ratt' => array_key_exists('require_attachment', $body) ? (!empty($body['require_attachment']) ? 1 : 0) : (int) $cur['require_attachment'],
                ':ops' => array_key_exists('operating_start', $body) ? ReservationService::normalizeTimeSql((string) $body['operating_start']) : $cur['operating_start'],
                ':ope' => array_key_exists('operating_end', $body) ? ReservationService::normalizeTimeSql((string) $body['operating_end']) : $cur['operating_end'],
                ':mind' => (int) ($body['min_duration_minutes'] ?? $cur['min_duration_minutes']),
                ':maxd' => (int) ($body['max_duration_minutes'] ?? $cur['max_duration_minutes']),
                ':buf' => (int) ($body['cleanup_buffer_minutes'] ?? $cur['cleanup_buffer_minutes']),
                ':lead' => (int) ($body['min_lead_time_hours'] ?? $cur['min_lead_time_hours']),
                ':maxb' => (int) ($body['max_active_bookings_per_student'] ?? $cur['max_active_bookings_per_student']),
                ':act' => array_key_exists('is_active', $body) ? (!empty($body['is_active']) ? 1 : 0) : (int) $cur['is_active'],
                ':id' => $id,
            ]);

            if (array_key_exists('amenities', $body) && is_array($body['amenities'])) {
                ReservationService::syncFacilityAmenities($pdo, $id, $body['amenities']);
            }
            if (array_key_exists('available_equipment', $body) && is_array($body['available_equipment'])) {
                ReservationService::syncFacilityEquipment($pdo, $id, $body['available_equipment']);
            }

            $pdo->prepare(
                "INSERT INTO audit_logs (actor_user_id, action, target_type, target_id, details) VALUES (:aid, 'CONFIG_UPDATE', 'FACILITY', :tid, :det)"
            )->execute([':aid' => $admin['id'], ':tid' => (string) $id, ':det' => "Updated rules for facility #{$id} ({$cur['name']})."]);

            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }

        self::show($pdo, ['id' => $id]);
    }

    public static function availability(PDO $pdo, array $params): void
    {
        $id = (int) ($params['id'] ?? 0);
        $date = trim((string) ($_GET['date'] ?? date('Y-m-d')));
        $parsed = DateTimeImmutable::createFromFormat('Y-m-d', $date);
        if (!$parsed || $parsed->format('Y-m-d') !== $date) {
            Response::error('Invalid date query parameter. Expected YYYY-MM-DD.', 422);
        }
        Response::json(ReservationService::getAvailability($pdo, $id, $date));
    }

    public static function listBlackouts(PDO $pdo): void
    {
        $rows = $pdo->query('SELECT * FROM blackout_blocks ORDER BY block_date ASC, start_time ASC')->fetchAll();
        if (empty($rows)) {
            Response::json(['blackouts' => []]);
        }

        $ids = array_map(static fn (array $r): int => (int) $r['id'], $rows);
        $placeholders = implode(',', array_fill(0, count($ids), '?'));
        $bfStmt = $pdo->prepare(
            "SELECT bf.blackout_id, bf.facility_id, f.name AS facility_name
             FROM blackout_facilities bf
             INNER JOIN facilities f ON f.id = bf.facility_id
             WHERE bf.blackout_id IN ({$placeholders})
             ORDER BY f.name ASC"
        );
        $bfStmt->execute($ids);
        $facsByBlackout = [];
        foreach ($bfStmt->fetchAll() as $bf) {
            $facsByBlackout[(int) $bf['blackout_id']][] = [
                'id' => (int) $bf['facility_id'],
                'name' => $bf['facility_name'],
            ];
        }

        $blackouts = [];
        foreach ($rows as $row) {
            $bid = (int) $row['id'];
            $facs = $facsByBlackout[$bid] ?? [];
            $isWide = (bool) $row['is_campus_wide'];
            $blackouts[] = [
                'id' => $bid,
                'is_campus_wide' => $isWide,
                'facility_ids' => array_map(static fn (array $f): int => $f['id'], $facs),
                'facility_names' => array_map(static fn (array $f): string => $f['name'], $facs),
                'facility_name' => $isWide ? 'All Facilities (Campus-Wide)' : implode(', ', array_map(static fn (array $f): string => $f['name'], $facs)),
                'block_date' => $row['block_date'],
                'start_time' => substr((string) $row['start_time'], 0, 5),
                'end_time' => substr((string) $row['end_time'], 0, 5),
                'reason' => $row['reason'],
                'created_by' => $row['created_by'] !== null ? (int) $row['created_by'] : null,
                'created_at' => $row['created_at'],
            ];
        }

        Response::json(['blackouts' => $blackouts]);
    }

    public static function createBlackout(PDO $pdo): void
    {
        $admin = Auth::requireAdmin($pdo);
        $body = Response::getJsonBody();

        $facilityIds = [];
        if (is_array($body['facility_ids'] ?? null)) {
            $facilityIds = array_values(array_unique(array_filter(array_map('intval', $body['facility_ids']), static fn (int $x): bool => $x > 0)));
        } elseif (!empty($body['facility_id'])) {
            $facilityIds = [(int) $body['facility_id']];
        }
        $isCampusWide = !empty($body['is_campus_wide']) || empty($facilityIds);

        $date = trim((string) ($body['block_date'] ?? ''));
        $start = trim((string) ($body['start_time'] ?? ''));
        $end = trim((string) ($body['end_time'] ?? ''));
        $reason = trim((string) ($body['reason'] ?? ''));

        if ($date === '' || $start === '' || $end === '' || $reason === '') {
            Response::error('block_date, start_time, end_time, and reason are required.', 422);
        }

        if (ReservationService::timeToMinutes($end) <= ReservationService::timeToMinutes($start)) {
            Response::error('end_time must be after start_time.', 422);
        }

        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare(
                'INSERT INTO blackout_blocks (is_campus_wide, block_date, start_time, end_time, reason, created_by)
                 VALUES (:wide, :d, :st, :et, :rsn, :aid)'
            );
            $stmt->execute([
                ':wide' => $isCampusWide ? 1 : 0,
                ':d' => $date,
                ':st' => ReservationService::normalizeTimeSql($start),
                ':et' => ReservationService::normalizeTimeSql($end),
                ':rsn' => $reason,
                ':aid' => $admin['id'],
            ]);

            $newId = (int) $pdo->lastInsertId();
            if (!$isCampusWide) {
                $link = $pdo->prepare('INSERT IGNORE INTO blackout_facilities (blackout_id, facility_id) VALUES (:bid, :fid)');
                foreach ($facilityIds as $fid) {
                    $link->execute([':bid' => $newId, ':fid' => $fid]);
                }
            }

            $pdo->prepare(
                "INSERT INTO audit_logs (actor_user_id, action, target_type, target_id, details) VALUES (:aid, 'BLACKOUT_CREATE', 'BLACKOUT', :tid, :det)"
            )->execute([':aid' => $admin['id'], ':tid' => (string) $newId, ':det' => "Added blackout on {$date} ({$start}-{$end}): {$reason}"]);

            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }

        Response::json([
            'blackout' => [
                'id' => $newId,
                'is_campus_wide' => $isCampusWide,
                'facility_ids' => $isCampusWide ? [] : $facilityIds,
                'block_date' => $date,
                'start_time' => substr(ReservationService::normalizeTimeSql($start), 0, 5),
                'end_time' => substr(ReservationService::normalizeTimeSql($end), 0, 5),
                'reason' => $reason,
            ],
        ], 201);
    }

    public static function deleteBlackout(PDO $pdo, array $params): void
    {
        $admin = Auth::requireAdmin($pdo);
        $id = (int) ($params['id'] ?? 0);

        $del = $pdo->prepare('DELETE FROM blackout_blocks WHERE id = :id');
        $del->execute([':id' => $id]);
        if ($del->rowCount() === 0) {
            Response::error('Blackout block not found.', 404);
        }

        $pdo->prepare(
            "INSERT INTO audit_logs (actor_user_id, action, target_type, target_id, details) VALUES (:aid, 'BLACKOUT_DELETE', 'BLACKOUT', :tid, :det)"
        )->execute([':aid' => $admin['id'], ':tid' => (string) $id, ':det' => "Removed blackout block #{$id}."]);

        Response::json(['message' => 'Blackout block deleted.']);
    }
}
