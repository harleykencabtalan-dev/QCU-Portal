<?php

declare(strict_types=1);

$path = rawurldecode(parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/');

// Route all /api/* requests to the Pure PHP 8.2 REST backend
if (str_starts_with($path, '/api')) {
    require __DIR__ . '/index.php';
    return true;
}

// Serve static files from C:\QCU-Portal\frontend with proper MIME types
$frontendRoot = realpath(__DIR__ . '/../../frontend');
if ($frontendRoot !== false) {
    $relative = $path === '/' ? '/index.html' : $path;
    $candidate = realpath($frontendRoot . DIRECTORY_SEPARATOR . ltrim(str_replace('/', DIRECTORY_SEPARATOR, $relative), DIRECTORY_SEPARATOR));

    if ($candidate !== false && str_starts_with($candidate, $frontendRoot) && is_file($candidate)) {
        $ext = strtolower(pathinfo($candidate, PATHINFO_EXTENSION));
        $mimeTypes = [
            'html' => 'text/html; charset=utf-8',
            'css'  => 'text/css; charset=utf-8',
            'js'   => 'application/javascript; charset=utf-8',
            'json' => 'application/json; charset=utf-8',
            'svg'  => 'image/svg+xml',
            'jpg'  => 'image/jpeg',
            'jpeg' => 'image/jpeg',
            'png'  => 'image/png',
            'ico'  => 'image/x-icon',
        ];
        if (isset($mimeTypes[$ext])) {
            header('Content-Type: ' . $mimeTypes[$ext]);
        }
        readfile($candidate);
        return true;
    }

    // SPA fallback to frontend/index.html
    $indexFile = $frontendRoot . DIRECTORY_SEPARATOR . 'index.html';
    if (is_file($indexFile)) {
        header('Content-Type: text/html; charset=utf-8');
        readfile($indexFile);
        return true;
    }
}

require __DIR__ . '/index.php';
