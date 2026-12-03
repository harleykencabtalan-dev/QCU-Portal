<?php

declare(strict_types=1);

/**
 * Lightweight hackathon RBAC resolver using X-User-Id header (or user_id query param),
 * hydrated from the 4NF users, colleges, organizations, and user_organizations tables.
 */
final class Auth
{
    public static function computeInitials(string $name): string
    {
        $parts = preg_split('/\s+/', trim($name)) ?: [];
        if (count($parts) === 0 || $parts[0] === '') {
            return 'U';
        }
        if (count($parts) === 1) {
            return strtoupper(substr($parts[0], 0, 2));
        }
        return strtoupper(substr($parts[0], 0, 1) . substr($parts[count($parts) - 1], 0, 1));
    }

    public static function hydrateUsers(PDO $pdo, array $rows): array
    {
        if (empty($rows)) {
            return [];
        }

        $userIds = array_map(static fn (array $r): int => (int) $r['id'], $rows);
        $placeholders = implode(',', array_fill(0, count($userIds), '?'));

        $orgStmt = $pdo->prepare(
            "SELECT uo.user_id, uo.organization_id, o.name AS organization_name, uo.is_verified_leader, uo.assigned_at
             FROM user_organizations uo
             INNER JOIN organizations o ON o.id = uo.organization_id
             WHERE uo.user_id IN ({$placeholders})
             ORDER BY uo.is_verified_leader DESC, o.name ASC"
        );
        $orgStmt->execute($userIds);

        $orgsByUser = [];
        foreach ($orgStmt->fetchAll() as $org) {
            $uid = (int) $org['user_id'];
            $orgsByUser[$uid][] = [
                'id' => (int) $org['organization_id'],
                'name' => $org['organization_name'],
                'is_verified_leader' => (bool) $org['is_verified_leader'],
                'assigned_at' => $org['assigned_at'],
            ];
        }

        $result = [];
        foreach ($rows as $row) {
            $uid = (int) $row['id'];
            $orgs = $orgsByUser[$uid] ?? [];
            $leaderOrgs = array_values(array_filter($orgs, static fn (array $o): bool => $o['is_verified_leader']));
            $isLeader = count($leaderOrgs) > 0;
            $primaryOrg = $isLeader ? $leaderOrgs[0]['name'] : ($orgs[0]['name'] ?? null);

            $result[] = [
                'id' => $uid,
                'student_number' => $row['student_number'],
                'name' => $row['name'],
                'email' => $row['email'],
                'role' => $row['role'],
                'college_id' => $row['college_id'] !== null ? (int) $row['college_id'] : null,
                'college' => $row['college_name'] ?? null,
                'year_level' => $row['year_level'],
                'is_student_leader' => $isLeader,
                'organization_name' => $primaryOrg,
                'organizations' => $orgs,
                'avatar_initials' => self::computeInitials((string) $row['name']),
                'digital_id_qr_payload' => sprintf(
                    'QCU-PORTAL|ID:%d|NO:%s|ROLE:%s|LEADER:%s',
                    $uid,
                    $row['student_number'] ?? 'ADMIN',
                    $row['role'],
                    $isLeader ? '1' : '0'
                ),
                'created_at' => $row['created_at'],
                'updated_at' => $row['updated_at'],
            ];
        }

        return $result;
    }

    public static function fetchUserById(PDO $pdo, int $id): ?array
    {
        $stmt = $pdo->prepare(
            'SELECT u.*, c.name AS college_name
             FROM users u
             LEFT JOIN colleges c ON c.id = u.college_id
             WHERE u.id = :id LIMIT 1'
        );
        $stmt->execute([':id' => $id]);
        $row = $stmt->fetch();
        if (!$row) {
            return null;
        }
        return self::hydrateUsers($pdo, [$row])[0];
    }

    public static function fetchUserByIdentifier(PDO $pdo, string $identifier): ?array
    {
        $stmt = $pdo->prepare(
            'SELECT u.*, c.name AS college_name
             FROM users u
             LEFT JOIN colleges c ON c.id = u.college_id
             WHERE u.email = :id1 OR u.student_number = :id2 LIMIT 1'
        );
        $stmt->execute([':id1' => $identifier, ':id2' => $identifier]);
        $row = $stmt->fetch();
        if (!$row) {
            return null;
        }
        return self::hydrateUsers($pdo, [$row])[0];
    }

    public static function currentUser(PDO $pdo): ?array
    {
        $rawId = $_SERVER['HTTP_X_USER_ID'] ?? ($_GET['user_id'] ?? null);
        if ($rawId === null || trim((string) $rawId) === '') {
            return null;
        }

        $userId = filter_var($rawId, FILTER_VALIDATE_INT);
        if ($userId === false || $userId <= 0) {
            Response::error('Invalid X-User-Id header.', 400);
        }

        $user = self::fetchUserById($pdo, $userId);
        if ($user === null) {
            Response::error('Authenticated user not found.', 401);
        }

        return $user;
    }

    public static function requireUser(PDO $pdo): array
    {
        $user = self::currentUser($pdo);
        if ($user === null) {
            Response::error('Authentication required. Provide X-User-Id header or sign in via /api/auth/demo-switch.', 401);
        }
        return $user;
    }

    public static function requireAdmin(PDO $pdo): array
    {
        $user = self::requireUser($pdo);
        if ($user['role'] !== 'ADMIN') {
            Response::error('Admin privileges required for this action.', 403);
        }
        return $user;
    }
}
