<?php

declare(strict_types=1);

/**
 * Loads environment variables from backend/.env and manages the shared PDO MySQL connection.
 */
final class Database
{
    private static ?PDO $connection = null;
    private static array $env = [];

    public static function loadEnv(): array
    {
        if (!empty(self::$env)) {
            return self::$env;
        }

        $defaults = [
            'DB_HOST' => '127.0.0.1',
            'DB_PORT' => '3306',
            'DB_NAME' => 'qcu_portal',
            'DB_USER' => 'root',
            'DB_PASS' => '',
            'APP_ENV' => 'development',
        ];

        $envPath = dirname(__DIR__) . DIRECTORY_SEPARATOR . '.env';
        if (is_file($envPath)) {
            $lines = file($envPath, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
            if ($lines !== false) {
                foreach ($lines as $line) {
                    $trimmed = trim($line);
                    if ($trimmed === '' || str_starts_with($trimmed, '#')) {
                        continue;
                    }
                    $parts = explode('=', $trimmed, 2);
                    if (count($parts) === 2) {
                        $key = trim($parts[0]);
                        $val = trim($parts[1]);
                        $val = trim($val, "\"'");
                        $defaults[$key] = $val;
                    }
                }
            }
        }

        self::$env = $defaults;
        return self::$env;
    }

    public static function getConnection(): PDO
    {
        if (self::$connection !== null) {
            return self::$connection;
        }

        $env = self::loadEnv();
        $dsn = sprintf(
            'mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4',
            $env['DB_HOST'],
            $env['DB_PORT'],
            $env['DB_NAME']
        );

        try {
            self::$connection = new PDO($dsn, $env['DB_USER'], $env['DB_PASS'], [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ]);
        } catch (PDOException $e) {
            throw new RuntimeException(
                'Database connection failed. Check backend/.env credentials and verify MySQL Server 8.0 is running with qcu_portal imported.',
                503,
                $e
            );
        }

        return self::$connection;
    }
}
