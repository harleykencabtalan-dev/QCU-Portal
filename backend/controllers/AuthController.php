<?php

declare(strict_types=1);

final class AuthController
{
    public static function health(): void
    {
        try {
            $pdo = Database::getConnection();
            $pdo->query('SELECT 1');
            Response::json([
                'status' => 'ok',
                'service' => 'QCU-Portal PHP API (4NF)',
                'database' => 'connected',
                'timestamp' => gmdate('c'),
            ]);
        } catch (Throwable $e) {
            Response::json([
                'status' => 'degraded',
                'service' => 'QCU-Portal PHP API (4NF)',
                'database' => 'disconnected',
                'message' => $e->getMessage(),
                'timestamp' => gmdate('c'),
            ], 503);
        }
    }

    public static function demoAccounts(PDO $pdo): void
    {
        $stmt = $pdo->query(
            'SELECT u.*, c.name AS college_name
             FROM users u
             LEFT JOIN colleges c ON c.id = u.college_id
             ORDER BY FIELD(u.id, 1, 2, 5, 3, 4), u.id ASC'
        );
        $users = Auth::hydrateUsers($pdo, $stmt->fetchAll());
        Response::json(['accounts' => $users]);
    }

    public static function login(PDO $pdo): void
    {
        $body = Response::getJsonBody();
        $identifier = trim((string) ($body['identifier'] ?? ($body['email'] ?? '')));
        if ($identifier === '') {
            Response::error('identifier (email or student_number) is required.', 422);
        }

        $user = Auth::fetchUserByIdentifier($pdo, $identifier);
        if (!$user) {
            Response::error('No account found matching that email or student number.', 401);
        }

        Response::json([
            'message' => 'Signed in successfully.',
            'user' => $user,
            'auth_header' => ['X-User-Id' => (string) $user['id']],
        ]);
    }

    public static function demoSwitch(PDO $pdo): void
    {
        $body = Response::getJsonBody();
        $userId = (int) ($body['user_id'] ?? 0);
        if ($userId <= 0) {
            Response::error('user_id is required for demo-switch.', 422);
        }

        $user = Auth::fetchUserById($pdo, $userId);
        if (!$user) {
            Response::error('Demo user not found.', 404);
        }

        Response::json([
            'message' => "Switched demo POV to {$user['name']} ({$user['role']}).",
            'user' => $user,
            'auth_header' => ['X-User-Id' => (string) $user['id']],
        ]);
    }

    public static function me(PDO $pdo): void
    {
        $user = Auth::requireUser($pdo);
        Response::json(['user' => $user]);
    }
}
