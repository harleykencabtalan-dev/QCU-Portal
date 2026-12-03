<?php

declare(strict_types=1);

final class ReservationController
{
    public static function index(PDO $pdo): void
    {
        $user = Auth::requireUser($pdo);
        $filters = [];

        if ($user['role'] !== 'ADMIN') {
            $filters['user_id'] = $user['id'];
        } elseif (!empty($_GET['user_id'])) {
            $filters['user_id'] = (int) $_GET['user_id'];
        }

        if (!empty($_GET['facility_id'])) {
            $filters['facility_id'] = (int) $_GET['facility_id'];
        }
        if (!empty($_GET['status'])) {
            $filters['status'] = (string) $_GET['status'];
        }
        if (!empty($_GET['date'])) {
            $filters['date'] = (string) $_GET['date'];
        }

        $reservations = ReservationService::fetchReservations($pdo, $filters);

        $facilitiesById = [];
        foreach (ReservationService::fetchFacilities($pdo) as $f) {
            $facilitiesById[$f['id']] = $f;
        }

        $annotated = ReservationService::annotateConflicts($reservations, $facilitiesById);
        Response::json(['reservations' => $annotated]);
    }

    public static function show(PDO $pdo, array $params): void
    {
        $user = Auth::requireUser($pdo);
        $id = (int) ($params['id'] ?? 0);
        $res = ReservationService::fetchReservationById($pdo, $id);
        if (!$res) {
            Response::error('Reservation not found.', 404);
        }
        if ($user['role'] !== 'ADMIN' && $res['user_id'] !== $user['id']) {
            Response::error('Access denied.', 403);
        }
        Response::json(['reservation' => $res]);
    }

    public static function create(PDO $pdo): void
    {
        $user = Auth::requireUser($pdo);
        $body = Response::getJsonBody();
        $created = ReservationService::validateAndCreate($pdo, $user, $body);
        Response::json([
            'message' => 'Facility reservation request submitted (PENDING Admin approval).',
            'reservation' => $created,
        ], 201);
    }

    public static function cancel(PDO $pdo, array $params): void
    {
        $user = Auth::requireUser($pdo);
        $id = (int) ($params['id'] ?? 0);
        $res = ReservationService::fetchReservationById($pdo, $id);

        if (!$res) {
            Response::error('Reservation not found.', 404);
        }
        if ($user['role'] !== 'ADMIN' && $res['user_id'] !== $user['id']) {
            Response::error('You can only cancel your own reservations.', 403);
        }
        if (!in_array($res['status'], ['PENDING', 'APPROVED'], true)) {
            Response::error("Cannot cancel a reservation with status {$res['status']}.", 422);
        }

        $pdo->prepare("UPDATE reservations SET status = 'CANCELLED', admin_remarks = :rem WHERE id = :id")
            ->execute([
                ':rem' => $user['role'] === 'ADMIN' ? 'Cancelled by Admin.' : 'Cancelled by requester.',
                ':id' => $id,
            ]);

        Response::json([
            'message' => 'Reservation cancelled.',
            'reservation' => ReservationService::fetchReservationById($pdo, $id),
        ]);
    }

    public static function review(PDO $pdo, array $params): void
    {
        $admin = Auth::requireAdmin($pdo);
        $id = (int) ($params['id'] ?? 0);
        $body = Response::getJsonBody();

        $decision = (string) ($body['decision'] ?? '');
        $remarks = isset($body['admin_remarks']) ? (string) $body['admin_remarks'] : null;

        $result = ReservationService::reviewReservation($pdo, $id, $admin, $decision, $remarks);
        Response::json([
            'message' => "Reservation {$decision} processed successfully.",
            ...$result,
        ]);
    }
}
