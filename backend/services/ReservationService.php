<?php

declare(strict_types=1);

/**
 * Encapsulates Facility Reservation rules, availability slots, conflict detection,
 * and transactional approval/auto-rejection workflows on the 4NF schema.
 */
final class ReservationService
{
    public static function fetchFacilities(PDO $pdo, ?int $singleId = null): array
    {
        $sql = 'SELECT f.*, fc.code AS category_code, fc.label AS category_label
                FROM facilities f
                INNER JOIN facility_categories fc ON fc.id = f.category_id';
        $params = [];
        if ($singleId !== null) {
            $sql .= ' WHERE f.id = :id LIMIT 1';
            $params[':id'] = $singleId;
        } else {
            $sql .= ' ORDER BY f.id ASC';
        }

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $rows = $stmt->fetchAll();
        if (empty($rows)) {
            return [];
        }

        $facIds = array_map(static fn (array $r): int => (int) $r['id'], $rows);
        $placeholders = implode(',', array_fill(0, count($facIds), '?'));

        $amenStmt = $pdo->prepare(
            "SELECT fa.facility_id, a.name
             FROM facility_amenities fa
             INNER JOIN amenities a ON a.id = fa.amenity_id
             WHERE fa.facility_id IN ({$placeholders})
             ORDER BY a.id ASC"
        );
        $amenStmt->execute($facIds);
        $amenitiesByFac = [];
        foreach ($amenStmt->fetchAll() as $a) {
            $amenitiesByFac[(int) $a['facility_id']][] = $a['name'];
        }

        $eqStmt = $pdo->prepare(
            "SELECT fe.facility_id, e.name
             FROM facility_equipment fe
             INNER JOIN equipment e ON e.id = fe.equipment_id
             WHERE fe.facility_id IN ({$placeholders})
             ORDER BY e.id ASC"
        );
        $eqStmt->execute($facIds);
        $equipmentByFac = [];
        foreach ($eqStmt->fetchAll() as $e) {
            $equipmentByFac[(int) $e['facility_id']][] = $e['name'];
        }

        $facilities = [];
        foreach ($rows as $row) {
            $fid = (int) $row['id'];
            $facilities[] = [
                'id' => $fid,
                'name' => $row['name'],
                'category_id' => (int) $row['category_id'],
                'category' => $row['category_code'],
                'category_label' => $row['category_label'],
                'location' => $row['location'],
                'description' => $row['description'],
                'min_capacity' => (int) $row['min_capacity'],
                'max_capacity' => (int) $row['max_capacity'],
                'require_student_leader' => (bool) $row['require_student_leader'],
                'require_attachment' => (bool) $row['require_attachment'],
                'operating_start' => substr((string) $row['operating_start'], 0, 5),
                'operating_end' => substr((string) $row['operating_end'], 0, 5),
                'min_duration_minutes' => (int) $row['min_duration_minutes'],
                'max_duration_minutes' => (int) $row['max_duration_minutes'],
                'cleanup_buffer_minutes' => (int) $row['cleanup_buffer_minutes'],
                'min_lead_time_hours' => (int) $row['min_lead_time_hours'],
                'max_active_bookings_per_student' => (int) $row['max_active_bookings_per_student'],
                'amenities' => $amenitiesByFac[$fid] ?? [],
                'available_equipment' => $equipmentByFac[$fid] ?? [],
                'is_active' => (bool) $row['is_active'],
                'created_at' => $row['created_at'],
                'updated_at' => $row['updated_at'],
            ];
        }

        return $facilities;
    }

    public static function syncFacilityAmenities(PDO $pdo, int $facilityId, array $amenityNames): void
    {
        $pdo->prepare('DELETE FROM facility_amenities WHERE facility_id = :fid')->execute([':fid' => $facilityId]);
        $insAmen = $pdo->prepare('INSERT IGNORE INTO amenities (name) VALUES (:name)');
        $getAmen = $pdo->prepare('SELECT id FROM amenities WHERE name = :name LIMIT 1');
        $linkAmen = $pdo->prepare('INSERT IGNORE INTO facility_amenities (facility_id, amenity_id) VALUES (:fid, :aid)');

        foreach ($amenityNames as $raw) {
            $name = trim((string) $raw);
            if ($name === '') {
                continue;
            }
            $insAmen->execute([':name' => $name]);
            $getAmen->execute([':name' => $name]);
            $aid = (int) $getAmen->fetchColumn();
            if ($aid > 0) {
                $linkAmen->execute([':fid' => $facilityId, ':aid' => $aid]);
            }
        }
    }

    public static function syncFacilityEquipment(PDO $pdo, int $facilityId, array $equipmentNames): void
    {
        $pdo->prepare('DELETE FROM facility_equipment WHERE facility_id = :fid')->execute([':fid' => $facilityId]);
        $insEq = $pdo->prepare('INSERT IGNORE INTO equipment (name) VALUES (:name)');
        $getEq = $pdo->prepare('SELECT id FROM equipment WHERE name = :name LIMIT 1');
        $linkEq = $pdo->prepare('INSERT IGNORE INTO facility_equipment (facility_id, equipment_id) VALUES (:fid, :eid)');

        foreach ($equipmentNames as $raw) {
            $name = trim((string) $raw);
            if ($name === '') {
                continue;
            }
            $insEq->execute([':name' => $name]);
            $getEq->execute([':name' => $name]);
            $eid = (int) $getEq->fetchColumn();
            if ($eid > 0) {
                $linkEq->execute([':fid' => $facilityId, ':eid' => $eid]);
            }
        }
    }

    public static function hydrateReservations(PDO $pdo, array $rows): array
    {
        if (empty($rows)) {
            return [];
        }

        $resIds = array_map(static fn (array $r): int => (int) $r['id'], $rows);
        $placeholders = implode(',', array_fill(0, count($resIds), '?'));

        $coStmt = $pdo->prepare(
            "SELECT reservation_id, student_number FROM reservation_co_attendees WHERE reservation_id IN ({$placeholders}) ORDER BY student_number ASC"
        );
        $coStmt->execute($resIds);
        $coByRes = [];
        foreach ($coStmt->fetchAll() as $c) {
            $coByRes[(int) $c['reservation_id']][] = $c['student_number'];
        }

        $eqStmt = $pdo->prepare(
            "SELECT re.reservation_id, e.name
             FROM reservation_equipment re
             INNER JOIN equipment e ON e.id = re.equipment_id
             WHERE re.reservation_id IN ({$placeholders})
             ORDER BY e.name ASC"
        );
        $eqStmt->execute($resIds);
        $eqByRes = [];
        foreach ($eqStmt->fetchAll() as $e) {
            $eqByRes[(int) $e['reservation_id']][] = $e['name'];
        }

        $attStmt = $pdo->prepare(
            "SELECT id, reservation_id, file_name, file_url, uploaded_at
             FROM reservation_attachments
             WHERE reservation_id IN ({$placeholders})
             ORDER BY id ASC"
        );
        $attStmt->execute($resIds);
        $attByRes = [];
        foreach ($attStmt->fetchAll() as $a) {
            $attByRes[(int) $a['reservation_id']][] = [
                'id' => (int) $a['id'],
                'file_name' => $a['file_name'],
                'file_url' => $a['file_url'],
                'uploaded_at' => $a['uploaded_at'],
            ];
        }

        $userIds = array_values(array_unique(array_map(static fn (array $r): int => (int) $r['user_id'], $rows)));
        $uPlaceholders = implode(',', array_fill(0, count($userIds), '?'));
        $uoStmt = $pdo->prepare(
            "SELECT uo.user_id, o.name AS organization_name, uo.is_verified_leader
             FROM user_organizations uo
             INNER JOIN organizations o ON o.id = uo.organization_id
             WHERE uo.user_id IN ({$uPlaceholders})
             ORDER BY uo.is_verified_leader DESC, o.name ASC"
        );
        $uoStmt->execute($userIds);
        $leaderInfoByUser = [];
        foreach ($uoStmt->fetchAll() as $uo) {
            $uid = (int) $uo['user_id'];
            if (!isset($leaderInfoByUser[$uid])) {
                $leaderInfoByUser[$uid] = ['is_leader' => false, 'org' => $uo['organization_name']];
            }
            if ((int) $uo['is_verified_leader'] === 1) {
                $leaderInfoByUser[$uid]['is_leader'] = true;
                $leaderInfoByUser[$uid]['org'] = $uo['organization_name'];
            }
        }

        $result = [];
        foreach ($rows as $row) {
            $rid = (int) $row['id'];
            $uid = (int) $row['user_id'];
            $atts = $attByRes[$rid] ?? [];
            $firstAtt = $atts[0] ?? null;

            $item = [
                'id' => $rid,
                'reference_code' => $row['reference_code'],
                'facility_id' => (int) $row['facility_id'],
                'user_id' => $uid,
                'reservation_date' => $row['reservation_date'],
                'start_time' => substr((string) $row['start_time'], 0, 5),
                'end_time' => substr((string) $row['end_time'], 0, 5),
                'title' => $row['title'],
                'purpose' => $row['purpose'],
                'expected_headcount' => (int) $row['expected_headcount'],
                'co_attendees' => $coByRes[$rid] ?? [],
                'requested_equipment' => $eqByRes[$rid] ?? [],
                'attachments' => $atts,
                'attachment_name' => $firstAtt['file_name'] ?? null,
                'attachment_url' => $firstAtt['file_url'] ?? null,
                'publish_as_event' => (bool) $row['publish_as_event'],
                'status' => $row['status'],
                'admin_remarks' => $row['admin_remarks'],
                'reviewed_by' => $row['reviewed_by'] !== null ? (int) $row['reviewed_by'] : null,
                'reviewed_at' => $row['reviewed_at'],
                'created_at' => $row['created_at'],
                'updated_at' => $row['updated_at'],
                'qr_pass_payload' => $row['status'] === 'APPROVED'
                    ? sprintf('QCU-PASS|%s|FAC:%d|USER:%d|%s', $row['reference_code'], $row['facility_id'], $uid, $row['reservation_date'])
                    : null,
            ];

            if (isset($row['facility_name'])) {
                $item['facility_name'] = $row['facility_name'];
                $item['facility_category'] = $row['facility_category'] ?? null;
                $item['facility_location'] = $row['facility_location'] ?? null;
            }
            if (isset($row['requester_name'])) {
                $item['requester_name'] = $row['requester_name'];
                $item['requester_student_number'] = $row['requester_student_number'] ?? null;
                $item['requester_is_student_leader'] = $leaderInfoByUser[$uid]['is_leader'] ?? false;
                $item['requester_organization'] = $leaderInfoByUser[$uid]['org'] ?? null;
            }

            $result[] = $item;
        }

        return $result;
    }

    public static function timeToMinutes(string $time): int
    {
        $parts = explode(':', trim($time));
        if (count($parts) < 2) {
            Response::error("Invalid time format '{$time}'. Expected HH:MM.", 422);
        }
        $hours = (int) $parts[0];
        $mins = (int) $parts[1];
        if ($hours < 0 || $hours > 23 || $mins < 0 || $mins > 59) {
            Response::error("Invalid time value '{$time}'.", 422);
        }
        return $hours * 60 + $mins;
    }

    public static function normalizeTimeSql(string $time): string
    {
        $mins = self::timeToMinutes($time);
        return sprintf('%02d:%02d:00', intdiv($mins, 60), $mins % 60);
    }

    public static function minutesToHhMm(int $minutes): string
    {
        return sprintf('%02d:%02d', intdiv($minutes, 60), $minutes % 60);
    }

    public static function intervalsOverlap(int $startA, int $endA, int $startB, int $endB, int $buffer = 0): bool
    {
        return $startA < ($endB + $buffer) && $startB < ($endA + $buffer);
    }

    public static function annotateConflicts(array $reservations, array $facilitiesById): array
    {
        $pending = array_values(array_filter($reservations, static fn ($r) => $r['status'] === 'PENDING'));

        foreach ($reservations as &$res) {
            $conflicts = [];
            if ($res['status'] === 'PENDING') {
                $fac = $facilitiesById[$res['facility_id']] ?? null;
                $buffer = $fac ? (int) $fac['cleanup_buffer_minutes'] : 0;
                $sA = self::timeToMinutes($res['start_time']);
                $eA = self::timeToMinutes($res['end_time']);

                foreach ($pending as $other) {
                    if ($other['id'] === $res['id']) {
                        continue;
                    }
                    if ($other['facility_id'] !== $res['facility_id'] || $other['reservation_date'] !== $res['reservation_date']) {
                        continue;
                    }
                    $sB = self::timeToMinutes($other['start_time']);
                    $eB = self::timeToMinutes($other['end_time']);
                    if (self::intervalsOverlap($sA, $eA, $sB, $eB, $buffer)) {
                        $conflicts[] = $other['id'];
                    }
                }
            }
            $res['has_conflict'] = count($conflicts) > 0;
            $res['conflicting_reservation_ids'] = $conflicts;
        }
        unset($res);

        return $reservations;
    }

    public static function validateAndCreate(PDO $pdo, array $user, array $input): array
    {
        $facilityId = (int) ($input['facility_id'] ?? 0);
        $date = trim((string) ($input['reservation_date'] ?? ''));
        $startRaw = trim((string) ($input['start_time'] ?? ''));
        $endRaw = trim((string) ($input['end_time'] ?? ''));
        $title = trim((string) ($input['title'] ?? ''));
        $purpose = trim((string) ($input['purpose'] ?? ''));
        $headcount = (int) ($input['expected_headcount'] ?? 0);
        $coAttendees = is_array($input['co_attendees'] ?? null) ? array_values($input['co_attendees']) : [];
        $requestedEquipment = is_array($input['requested_equipment'] ?? null) ? array_values($input['requested_equipment']) : [];
        $publishAsEvent = !empty($input['publish_as_event']) ? 1 : 0;

        $attachments = [];
        if (is_array($input['attachments'] ?? null)) {
            foreach ($input['attachments'] as $att) {
                if (is_array($att) && !empty(trim((string) ($att['file_name'] ?? '')))) {
                    $attachments[] = [
                        'file_name' => trim((string) $att['file_name']),
                        'file_url' => isset($att['file_url']) && trim((string) $att['file_url']) !== '' ? trim((string) $att['file_url']) : null,
                    ];
                }
            }
        }
        $singleAttName = isset($input['attachment_name']) ? trim((string) $input['attachment_name']) : '';
        $singleAttUrl = isset($input['attachment_url']) ? trim((string) $input['attachment_url']) : '';
        if (empty($attachments) && ($singleAttName !== '' || $singleAttUrl !== '')) {
            $attachments[] = [
                'file_name' => $singleAttName !== '' ? $singleAttName : basename($singleAttUrl),
                'file_url' => $singleAttUrl !== '' ? $singleAttUrl : null,
            ];
        }

        if ($facilityId <= 0 || $date === '' || $startRaw === '' || $endRaw === '' || $title === '' || $purpose === '') {
            Response::error('facility_id, reservation_date, start_time, end_time, title, and purpose are required.', 422);
        }

        $parsedDate = DateTimeImmutable::createFromFormat('Y-m-d', $date);
        if (!$parsedDate || $parsedDate->format('Y-m-d') !== $date) {
            Response::error('Invalid reservation_date. Expected YYYY-MM-DD.', 422);
        }

        $facilities = self::fetchFacilities($pdo, $facilityId);
        if (empty($facilities)) {
            Response::error('Facility not found.', 404);
        }
        $facility = $facilities[0];

        if (!$facility['is_active']) {
            Response::error("{$facility['name']} is currently disabled by Admin.", 422);
        }

        if ($facility['require_student_leader'] && $user['role'] !== 'ADMIN' && !$user['is_student_leader']) {
            Response::error("Only Verified Student Leaders can request {$facility['name']}.", 403);
        }

        if ($facility['require_attachment'] && empty($attachments)) {
            Response::error("{$facility['name']} requires at least one adviser endorsement attachment.", 422);
        }

        if ($headcount < $facility['min_capacity'] || $headcount > $facility['max_capacity']) {
            Response::error(
                "Expected headcount must be between {$facility['min_capacity']} and {$facility['max_capacity']} for {$facility['name']}.",
                422
            );
        }

        $startMin = self::timeToMinutes($startRaw);
        $endMin = self::timeToMinutes($endRaw);
        if ($endMin <= $startMin) {
            Response::error('end_time must be after start_time.', 422);
        }

        $opStart = self::timeToMinutes($facility['operating_start']);
        $opEnd = self::timeToMinutes($facility['operating_end']);
        if ($startMin < $opStart || $endMin > $opEnd) {
            Response::error(
                "Requested time must fall within operating hours ({$facility['operating_start']} - {$facility['operating_end']}).",
                422
            );
        }

        $duration = $endMin - $startMin;
        if ($duration < $facility['min_duration_minutes'] || $duration > $facility['max_duration_minutes']) {
            Response::error(
                "Duration must be between {$facility['min_duration_minutes']} and {$facility['max_duration_minutes']} minutes.",
                422
            );
        }

        if ($user['role'] !== 'ADMIN' && $facility['min_lead_time_hours'] > 0) {
            $slotDt = new DateTimeImmutable("{$date} " . self::minutesToHhMm($startMin));
            $nowDt = new DateTimeImmutable('now');
            $hoursDiff = ($slotDt->getTimestamp() - $nowDt->getTimestamp()) / 3600;
            if ($hoursDiff < $facility['min_lead_time_hours']) {
                Response::error(
                    "{$facility['name']} requires at least {$facility['min_lead_time_hours']} hours advance booking lead time.",
                    422
                );
            }
        }

        if ($user['role'] !== 'ADMIN') {
            $capStmt = $pdo->prepare(
                "SELECT COUNT(*) FROM reservations WHERE facility_id = :fid AND user_id = :uid AND status IN ('PENDING', 'APPROVED')"
            );
            $capStmt->execute([':fid' => $facilityId, ':uid' => $user['id']]);
            if ((int) $capStmt->fetchColumn() >= $facility['max_active_bookings_per_student']) {
                Response::error(
                    "Active booking limit ({$facility['max_active_bookings_per_student']}) reached for {$facility['name']}.",
                    422
                );
            }
        }

        // Check Blackout Blocks via 4NF blackout_blocks + blackout_facilities
        $blkStmt = $pdo->prepare(
            'SELECT DISTINCT b.*
             FROM blackout_blocks b
             LEFT JOIN blackout_facilities bf ON bf.blackout_id = b.id
             WHERE b.block_date = :d AND (b.is_campus_wide = 1 OR bf.facility_id = :fid)'
        );
        $blkStmt->execute([':d' => $date, ':fid' => $facilityId]);
        foreach ($blkStmt->fetchAll() as $blk) {
            $bStart = self::timeToMinutes($blk['start_time']);
            $bEnd = self::timeToMinutes($blk['end_time']);
            if (self::intervalsOverlap($startMin, $endMin, $bStart, $bEnd, 0)) {
                Response::error("Requested slot overlaps a maintenance/blackout block: {$blk['reason']}.", 409);
            }
        }

        // Check Approved Reservation Overlap (with cleanup buffer)
        $appStmt = $pdo->prepare(
            "SELECT * FROM reservations WHERE facility_id = :fid AND reservation_date = :d AND status = 'APPROVED'"
        );
        $appStmt->execute([':fid' => $facilityId, ':d' => $date]);
        foreach ($appStmt->fetchAll() as $app) {
            $aStart = self::timeToMinutes($app['start_time']);
            $aEnd = self::timeToMinutes($app['end_time']);
            if (self::intervalsOverlap($startMin, $endMin, $aStart, $aEnd, $facility['cleanup_buffer_minutes'])) {
                Response::error(
                    "Slot conflicts with approved reservation {$app['reference_code']} (including {$facility['cleanup_buffer_minutes']}-min cleanup buffer).",
                    409
                );
            }
        }

        $refCode = sprintf('RES-%s-%04d', date('Y'), random_int(1000, 9999));

        $pdo->beginTransaction();
        try {
            $ins = $pdo->prepare(
                "INSERT INTO reservations
                 (reference_code, facility_id, user_id, reservation_date, start_time, end_time, title, purpose, expected_headcount, publish_as_event, status)
                 VALUES
                 (:ref, :fid, :uid, :rdate, :stime, :etime, :title, :purpose, :headcount, :pub, 'PENDING')"
            );
            $ins->execute([
                ':ref' => $refCode,
                ':fid' => $facilityId,
                ':uid' => $user['id'],
                ':rdate' => $date,
                ':stime' => self::normalizeTimeSql($startRaw),
                ':etime' => self::normalizeTimeSql($endRaw),
                ':title' => $title,
                ':purpose' => $purpose,
                ':headcount' => $headcount,
                ':pub' => $publishAsEvent,
            ]);

            $newId = (int) $pdo->lastInsertId();

            // 4NF Child Table 1: Co-attendees
            if (!empty($coAttendees)) {
                $coIns = $pdo->prepare('INSERT IGNORE INTO reservation_co_attendees (reservation_id, student_number) VALUES (:rid, :sno)');
                foreach ($coAttendees as $sno) {
                    $trimmedSno = trim((string) $sno);
                    if ($trimmedSno !== '') {
                        $coIns->execute([':rid' => $newId, ':sno' => $trimmedSno]);
                    }
                }
            }

            // 4NF Child Table 2: Requested Equipment
            if (!empty($requestedEquipment)) {
                $insEq = $pdo->prepare('INSERT IGNORE INTO equipment (name) VALUES (:name)');
                $getEq = $pdo->prepare('SELECT id FROM equipment WHERE name = :name LIMIT 1');
                $linkEq = $pdo->prepare('INSERT IGNORE INTO reservation_equipment (reservation_id, equipment_id) VALUES (:rid, :eid)');
                foreach ($requestedEquipment as $eqName) {
                    $trimmedEq = trim((string) $eqName);
                    if ($trimmedEq === '') {
                        continue;
                    }
                    $insEq->execute([':name' => $trimmedEq]);
                    $getEq->execute([':name' => $trimmedEq]);
                    $eid = (int) $getEq->fetchColumn();
                    if ($eid > 0) {
                        $linkEq->execute([':rid' => $newId, ':eid' => $eid]);
                    }
                }
            }

            // 4NF Child Table 3: Attachments
            if (!empty($attachments)) {
                $attIns = $pdo->prepare(
                    'INSERT INTO reservation_attachments (reservation_id, file_name, file_url) VALUES (:rid, :fname, :furl)'
                );
                foreach ($attachments as $att) {
                    $attIns->execute([
                        ':rid' => $newId,
                        ':fname' => $att['file_name'],
                        ':furl' => $att['file_url'],
                    ]);
                }
            }

            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }

        $sameDayPending = self::fetchReservations($pdo, ['facility_id' => $facilityId, 'date' => $date, 'status' => 'PENDING']);
        $annotated = self::annotateConflicts($sameDayPending, [$facilityId => $facility]);
        foreach ($annotated as $item) {
            if ($item['id'] === $newId) {
                return $item;
            }
        }
        return self::fetchReservationById($pdo, $newId);
    }

    public static function fetchReservations(PDO $pdo, array $filters = []): array
    {
        $sql = "SELECT r.*,
                       f.name AS facility_name, fc.code AS facility_category, f.location AS facility_location,
                       u.name AS requester_name, u.student_number AS requester_student_number
                FROM reservations r
                INNER JOIN facilities f ON f.id = r.facility_id
                INNER JOIN facility_categories fc ON fc.id = f.category_id
                INNER JOIN users u ON u.id = r.user_id
                WHERE 1=1";
        $params = [];

        if (!empty($filters['user_id'])) {
            $sql .= ' AND r.user_id = :uid';
            $params[':uid'] = (int) $filters['user_id'];
        }
        if (!empty($filters['facility_id'])) {
            $sql .= ' AND r.facility_id = :fid';
            $params[':fid'] = (int) $filters['facility_id'];
        }
        if (!empty($filters['status'])) {
            $sql .= ' AND r.status = :status';
            $params[':status'] = strtoupper((string) $filters['status']);
        }
        if (!empty($filters['date'])) {
            $sql .= ' AND r.reservation_date = :rdate';
            $params[':rdate'] = $filters['date'];
        }

        $sql .= ' ORDER BY r.reservation_date ASC, r.start_time ASC, r.id DESC';
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        return self::hydrateReservations($pdo, $stmt->fetchAll());
    }

    public static function fetchReservationById(PDO $pdo, int $id): ?array
    {
        $stmt = $pdo->prepare(
            "SELECT r.*,
                    f.name AS facility_name, fc.code AS facility_category, f.location AS facility_location,
                    u.name AS requester_name, u.student_number AS requester_student_number
             FROM reservations r
             INNER JOIN facilities f ON f.id = r.facility_id
             INNER JOIN facility_categories fc ON fc.id = f.category_id
             INNER JOIN users u ON u.id = r.user_id
             WHERE r.id = :id LIMIT 1"
        );
        $stmt->execute([':id' => $id]);
        $row = $stmt->fetch();
        return $row ? self::hydrateReservations($pdo, [$row])[0] : null;
    }

    public static function reviewReservation(PDO $pdo, int $reservationId, array $admin, string $decision, ?string $remarks): array
    {
        $decision = strtoupper(trim($decision));
        if (!in_array($decision, ['APPROVE', 'REJECT', 'FORCE_CANCEL', 'FEEDBACK'], true)) {
            Response::error('decision must be APPROVE, REJECT, FORCE_CANCEL, or FEEDBACK.', 422);
        }

        $remarks = $remarks !== null ? trim($remarks) : null;
        if (in_array($decision, ['REJECT', 'FEEDBACK'], true) && ($remarks === null || $remarks === '')) {
            Response::error('admin_remarks is required when rejecting or sending feedback.', 422);
        }

        $pdo->beginTransaction();
        try {
            $lockStmt = $pdo->prepare('SELECT * FROM reservations WHERE id = :id FOR UPDATE');
            $lockStmt->execute([':id' => $reservationId]);
            $res = $lockStmt->fetch();
            if (!$res) {
                $pdo->rollBack();
                Response::error('Reservation not found.', 404);
            }

            $facStmt = $pdo->prepare('SELECT * FROM facilities WHERE id = :id LIMIT 1');
            $facStmt->execute([':id' => $res['facility_id']]);
            $fac = $facStmt->fetch();
            $buffer = $fac ? (int) $fac['cleanup_buffer_minutes'] : 0;

            $autoRejectedIds = [];
            $publishedEvent = null;

            if ($decision === 'APPROVE') {
                if ($res['status'] !== 'PENDING') {
                    $pdo->rollBack();
                    Response::error("Only PENDING reservations can be approved (current status: {$res['status']}).", 422);
                }

                $sA = self::timeToMinutes($res['start_time']);
                $eA = self::timeToMinutes($res['end_time']);

                $appStmt = $pdo->prepare(
                    "SELECT * FROM reservations WHERE facility_id = :fid AND reservation_date = :d AND status = 'APPROVED' AND id != :id FOR UPDATE"
                );
                $appStmt->execute([':fid' => $res['facility_id'], ':d' => $res['reservation_date'], ':id' => $reservationId]);
                foreach ($appStmt->fetchAll() as $app) {
                    if (self::intervalsOverlap($sA, $eA, self::timeToMinutes($app['start_time']), self::timeToMinutes($app['end_time']), $buffer)) {
                        $pdo->rollBack();
                        Response::error("Cannot approve: conflicts with already approved reservation {$app['reference_code']}.", 409);
                    }
                }

                $upd = $pdo->prepare(
                    "UPDATE reservations SET status = 'APPROVED', admin_remarks = :rem, reviewed_by = :aid, reviewed_at = NOW() WHERE id = :id"
                );
                $upd->execute([
                    ':rem' => $remarks !== '' ? $remarks : 'Approved by Admin.',
                    ':aid' => $admin['id'],
                    ':id' => $reservationId,
                ]);

                $pendStmt = $pdo->prepare(
                    "SELECT * FROM reservations WHERE facility_id = :fid AND reservation_date = :d AND status = 'PENDING' AND id != :id FOR UPDATE"
                );
                $pendStmt->execute([':fid' => $res['facility_id'], ':d' => $res['reservation_date'], ':id' => $reservationId]);

                $autoRejectReason = "Automatically rejected: slot approved for another reservation ({$res['reference_code']}).";
                $rejStmt = $pdo->prepare(
                    "UPDATE reservations SET status = 'REJECTED', admin_remarks = :rem, reviewed_by = :aid, reviewed_at = NOW() WHERE id = :id"
                );
                $auditStmt = $pdo->prepare(
                    "INSERT INTO audit_logs (actor_user_id, action, target_type, target_id, details) VALUES (:aid, :act, 'RESERVATION', :tid, :det)"
                );

                foreach ($pendStmt->fetchAll() as $other) {
                    if (self::intervalsOverlap($sA, $eA, self::timeToMinutes($other['start_time']), self::timeToMinutes($other['end_time']), $buffer)) {
                        $rejStmt->execute([':rem' => $autoRejectReason, ':aid' => $admin['id'], ':id' => $other['id']]);
                        $autoRejectedIds[] = (int) $other['id'];
                        $auditStmt->execute([
                            ':aid' => $admin['id'],
                            ':act' => 'AUTO_REJECT',
                            ':tid' => (string) $other['id'],
                            ':det' => "Auto-rejected {$other['reference_code']} due to approval of {$res['reference_code']}.",
                        ]);
                    }
                }

                $auditStmt->execute([
                    ':aid' => $admin['id'],
                    ':act' => 'APPROVE',
                    ':tid' => (string) $reservationId,
                    ':det' => "Approved {$res['reference_code']} ({$res['title']}). Auto-rejected " . count($autoRejectedIds) . " competing request(s).",
                ]);

                // Optional auto-publish to 4NF Campus Events Board
                if ((int) $res['publish_as_event'] === 1) {
                    $orgStmt = $pdo->prepare(
                        'SELECT uo.organization_id
                         FROM user_organizations uo
                         WHERE uo.user_id = :uid
                         ORDER BY uo.is_verified_leader DESC
                         LIMIT 1'
                    );
                    $orgStmt->execute([':uid' => $res['user_id']]);
                    $orgId = $orgStmt->fetchColumn();

                    $customOrg = null;
                    if (!$orgId) {
                        $uStmt = $pdo->prepare('SELECT name FROM users WHERE id = :uid LIMIT 1');
                        $uStmt->execute([':uid' => $res['user_id']]);
                        $customOrg = $uStmt->fetchColumn() ?: 'Student Organization';
                    }

                    $evStmt = $pdo->prepare(
                        "INSERT INTO campus_events
                         (title, description, event_date, start_time, end_time, facility_id, organization_id, custom_organizer, linked_reservation_id)
                         VALUES (:t, :d, :ed, :st, :et, :fid, :oid, :corg, :rid)"
                    );
                    $evStmt->execute([
                        ':t' => $res['title'],
                        ':d' => $res['purpose'],
                        ':ed' => $res['reservation_date'],
                        ':st' => $res['start_time'],
                        ':et' => $res['end_time'],
                        ':fid' => (int) $res['facility_id'],
                        ':oid' => $orgId ? (int) $orgId : null,
                        ':corg' => $customOrg,
                        ':rid' => $reservationId,
                    ]);
                    $publishedEvent = [
                        'id' => (int) $pdo->lastInsertId(),
                        'title' => $res['title'],
                        'event_date' => $res['reservation_date'],
                        'location' => $fac['name'] ?? 'Campus Facility',
                    ];
                }
            } elseif ($decision === 'REJECT') {
                if ($res['status'] !== 'PENDING') {
                    $pdo->rollBack();
                    Response::error("Only PENDING reservations can be rejected (current status: {$res['status']}).", 422);
                }
                $pdo->prepare(
                    "UPDATE reservations SET status = 'REJECTED', admin_remarks = :rem, reviewed_by = :aid, reviewed_at = NOW() WHERE id = :id"
                )->execute([':rem' => $remarks, ':aid' => $admin['id'], ':id' => $reservationId]);

                $pdo->prepare(
                    "INSERT INTO audit_logs (actor_user_id, action, target_type, target_id, details) VALUES (:aid, 'REJECT', 'RESERVATION', :tid, :det)"
                )->execute([
                    ':aid' => $admin['id'],
                    ':tid' => (string) $reservationId,
                    ':det' => "Rejected {$res['reference_code']}: {$remarks}",
                ]);
            } elseif ($decision === 'FEEDBACK') {
                $pdo->prepare(
                    "UPDATE reservations SET admin_remarks = :rem, reviewed_by = :aid, reviewed_at = NOW() WHERE id = :id"
                )->execute([':rem' => $remarks, ':aid' => $admin['id'], ':id' => $reservationId]);

                $pdo->prepare(
                    "INSERT INTO audit_logs (actor_user_id, action, target_type, target_id, details) VALUES (:aid, 'TICKET_UPDATE', 'RESERVATION', :tid, :det)"
                )->execute([
                    ':aid' => $admin['id'],
                    ':tid' => (string) $reservationId,
                    ':det' => "Sent feedback on {$res['reference_code']}: {$remarks}",
                ]);
            } else {
                $pdo->prepare(
                    "UPDATE reservations SET status = 'CANCELLED', admin_remarks = :rem, reviewed_by = :aid, reviewed_at = NOW() WHERE id = :id"
                )->execute([
                    ':rem' => $remarks !== '' ? $remarks : 'Force-cancelled by Admin.',
                    ':aid' => $admin['id'],
                    ':id' => $reservationId,
                ]);
                $pdo->prepare(
                    "INSERT INTO audit_logs (actor_user_id, action, target_type, target_id, details) VALUES (:aid, 'FORCE_CANCEL', 'RESERVATION', :tid, :det)"
                )->execute([
                    ':aid' => $admin['id'],
                    ':tid' => (string) $reservationId,
                    ':det' => "Force-cancelled {$res['reference_code']}.",
                ]);
            }

            $pdo->commit();

            return [
                'reservation' => self::fetchReservationById($pdo, $reservationId),
                'auto_rejected_ids' => $autoRejectedIds,
                'published_event' => $publishedEvent,
            ];
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public static function getAvailability(PDO $pdo, int $facilityId, string $date): array
    {
        $facilities = self::fetchFacilities($pdo, $facilityId);
        if (empty($facilities)) {
            Response::error('Facility not found.', 404);
        }
        $facility = $facilities[0];

        $resList = self::fetchReservations($pdo, ['facility_id' => $facilityId, 'date' => $date]);
        $approved = array_values(array_filter($resList, static fn ($r) => $r['status'] === 'APPROVED'));
        $pending = array_values(array_filter($resList, static fn ($r) => $r['status'] === 'PENDING'));

        $blkStmt = $pdo->prepare(
            'SELECT DISTINCT b.*
             FROM blackout_blocks b
             LEFT JOIN blackout_facilities bf ON bf.blackout_id = b.id
             WHERE b.block_date = :d AND (b.is_campus_wide = 1 OR bf.facility_id = :fid)
             ORDER BY b.start_time ASC'
        );
        $blkStmt->execute([':d' => $date, ':fid' => $facilityId]);
        $blackouts = $blkStmt->fetchAll();

        $opStart = self::timeToMinutes($facility['operating_start']);
        $opEnd = self::timeToMinutes($facility['operating_end']);
        $buffer = $facility['cleanup_buffer_minutes'];

        $slots = [];
        for ($t = $opStart; $t + 60 <= $opEnd; $t += 60) {
            $slotEnd = $t + 60;
            $status = 'AVAILABLE';
            $reason = null;
            $pendingCount = 0;

            foreach ($blackouts as $blk) {
                if (self::intervalsOverlap($t, $slotEnd, self::timeToMinutes($blk['start_time']), self::timeToMinutes($blk['end_time']), 0)) {
                    $status = 'BLACKOUT';
                    $reason = $blk['reason'];
                    break;
                }
            }

            if ($status === 'AVAILABLE') {
                foreach ($approved as $app) {
                    $aS = self::timeToMinutes($app['start_time']);
                    $aE = self::timeToMinutes($app['end_time']);
                    if (self::intervalsOverlap($t, $slotEnd, $aS, $aE, 0)) {
                        $status = 'BOOKED';
                        $reason = "{$app['reference_code']} · {$app['title']}";
                        break;
                    }
                    if ($buffer > 0 && self::intervalsOverlap($t, $slotEnd, $aS, $aE, $buffer)) {
                        $status = 'BUFFER';
                        $reason = "{$buffer}-min cleanup buffer after {$app['reference_code']}";
                    }
                }
            }

            if ($status === 'AVAILABLE') {
                foreach ($pending as $p) {
                    if (self::intervalsOverlap($t, $slotEnd, self::timeToMinutes($p['start_time']), self::timeToMinutes($p['end_time']), 0)) {
                        $pendingCount++;
                    }
                }
                if ($pendingCount > 0) {
                    $status = 'PENDING';
                    $reason = "{$pendingCount} competing pending request(s)";
                }
            }

            $slots[] = [
                'start_time' => self::minutesToHhMm($t),
                'end_time' => self::minutesToHhMm($slotEnd),
                'status' => $status,
                'pending_count' => $pendingCount,
                'reason' => $reason,
            ];
        }

        return [
            'facility' => $facility,
            'date' => $date,
            'slots' => $slots,
            'approved_reservations' => $approved,
            'pending_reservations' => $pending,
            'blackouts' => $blackouts,
        ];
    }
}
