<?php

declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../core/Response.php';
require_once __DIR__ . '/../core/Auth.php';
require_once __DIR__ . '/../core/Router.php';
require_once __DIR__ . '/../services/ReservationService.php';
require_once __DIR__ . '/../services/DemoSeeder.php';
require_once __DIR__ . '/../controllers/AuthController.php';
require_once __DIR__ . '/../controllers/DashboardController.php';
require_once __DIR__ . '/../controllers/FacilityController.php';
require_once __DIR__ . '/../controllers/ReservationController.php';
require_once __DIR__ . '/../controllers/AnnouncementEventController.php';
require_once __DIR__ . '/../controllers/HelpdeskController.php';

Response::cors();

set_exception_handler(static function (Throwable $e): void {
    $code = ($e->getCode() >= 400 && $e->getCode() <= 599) ? (int) $e->getCode() : 500;
    Response::error($e->getMessage(), $code);
});

$uriPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$apiPos = strpos($uriPath, '/api');
if ($apiPos !== false) {
    $uriPath = substr($uriPath, $apiPos);
}

$router = new Router();

// Health (does not throw if DB isn't configured yet; returns structured status)
$router->get('/api/health', static function (): void {
    AuthController::health();
});

// Lazy DB resolver for all database-backed routes
$db = static fn (): PDO => Database::getConnection();

// Auth & Demo Role Switcher
$router->get('/api/auth/demo-accounts', static fn () => AuthController::demoAccounts($db()));
$router->post('/api/auth/login', static fn () => AuthController::login($db()));
$router->post('/api/auth/demo-switch', static fn () => AuthController::demoSwitch($db()));
$router->get('/api/auth/me', static fn () => AuthController::me($db()));

// Module 1: Dashboards & Admin Student Directory
$router->get('/api/dashboard/student', static fn () => DashboardController::studentDashboard($db()));
$router->get('/api/dashboard/admin', static fn () => DashboardController::adminDashboard($db()));
$router->get('/api/admin/students', static fn () => DashboardController::listStudents($db()));
$router->patch('/api/admin/students/:id/leader-badge', static fn (array $p) => DashboardController::toggleLeaderBadge($db(), $p));
$router->get('/api/admin/audit-logs', static fn () => DashboardController::auditLogs($db()));
$router->post('/api/admin/reset-demo', static fn () => DashboardController::resetDemo($db()));

// Module 2: Facilities, Blackouts & Reservations
$router->get('/api/facilities', static fn () => FacilityController::index($db()));
$router->get('/api/facilities/:id', static fn (array $p) => FacilityController::show($db(), $p));
$router->post('/api/facilities', static fn () => FacilityController::create($db()));
$router->put('/api/facilities/:id', static fn (array $p) => FacilityController::update($db(), $p));
$router->get('/api/facilities/:id/availability', static fn (array $p) => FacilityController::availability($db(), $p));

$router->get('/api/blackouts', static fn () => FacilityController::listBlackouts($db()));
$router->post('/api/blackouts', static fn () => FacilityController::createBlackout($db()));
$router->delete('/api/blackouts/:id', static fn (array $p) => FacilityController::deleteBlackout($db(), $p));

$router->get('/api/reservations', static fn () => ReservationController::index($db()));
$router->get('/api/reservations/:id', static fn (array $p) => ReservationController::show($db(), $p));
$router->post('/api/reservations', static fn () => ReservationController::create($db()));
$router->patch('/api/reservations/:id/cancel', static fn (array $p) => ReservationController::cancel($db(), $p));
$router->patch('/api/reservations/:id/review', static fn (array $p) => ReservationController::review($db(), $p));

// Module 3: Announcements & Campus Events
$router->get('/api/announcements', static fn () => AnnouncementEventController::listAnnouncements($db()));
$router->post('/api/announcements', static fn () => AnnouncementEventController::createAnnouncement($db()));
$router->patch('/api/announcements/:id', static fn (array $p) => AnnouncementEventController::updateAnnouncement($db(), $p));
$router->delete('/api/announcements/:id', static fn (array $p) => AnnouncementEventController::deleteAnnouncement($db(), $p));

$router->get('/api/events', static fn () => AnnouncementEventController::listEvents($db()));
$router->post('/api/events', static fn () => AnnouncementEventController::createEvent($db()));
$router->post('/api/events/:id/rsvp', static fn (array $p) => AnnouncementEventController::toggleRsvp($db(), $p));

// Module 4: Student Requests & Helpdesk
$router->get('/api/ticket-categories', static fn () => HelpdeskController::listCategories($db()));
$router->get('/api/tickets', static fn () => HelpdeskController::index($db()));
$router->post('/api/tickets', static fn () => HelpdeskController::create($db()));
$router->patch('/api/tickets/:id/status', static fn (array $p) => HelpdeskController::updateStatus($db(), $p));

$router->dispatch($_SERVER['REQUEST_METHOD'] ?? 'GET', $uriPath);
