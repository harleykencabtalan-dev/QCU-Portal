<?php

declare(strict_types=1);

final class HelpdeskController
{
    public static function listCategories(PDO $pdo): void
    {
        $rows = $pdo->query('SELECT id, type, name FROM ticket_categories ORDER BY type ASC, name ASC')->fetchAll();
        $categories = array_map(static function (array $row): array {
            $row['id'] = (int) $row['id'];
            return $row;
        }, $rows);
        Response::json(['categories' => $categories]);
    }

    public static function index(PDO $pdo): void
    {
        $user = Auth::requireUser($pdo);
        $baseSelect = 'SELECT t.*, tc.type, tc.name AS category, u.name AS requester_name, u.student_number AS requester_student_number
                       FROM helpdesk_tickets t
                       INNER JOIN ticket_categories tc ON tc.id = t.category_id
                       INNER JOIN users u ON u.id = t.user_id';

        if ($user['role'] === 'ADMIN') {
            $stmt = $pdo->query("{$baseSelect} ORDER BY t.updated_at DESC, t.id DESC");
        } else {
            $stmt = $pdo->prepare("{$baseSelect} WHERE t.user_id = :uid ORDER BY t.updated_at DESC, t.id DESC");
            $stmt->execute([':uid' => $user['id']]);
        }

        $tickets = array_map(static function (array $row): array {
            $row['id'] = (int) $row['id'];
            $row['user_id'] = (int) $row['user_id'];
            $row['category_id'] = (int) $row['category_id'];
            return $row;
        }, $stmt->fetchAll());

        Response::json(['tickets' => $tickets]);
    }

    public static function create(PDO $pdo): void
    {
        $user = Auth::requireUser($pdo);
        $body = Response::getJsonBody();

        $categoryId = (int) ($body['category_id'] ?? 0);
        $type = strtoupper(trim((string) ($body['type'] ?? '')));
        $categoryName = trim((string) ($body['category'] ?? ''));
        $subject = trim((string) ($body['subject'] ?? ''));
        $description = trim((string) ($body['description'] ?? ''));

        if ($subject === '' || $description === '') {
            Response::error('subject and description are required.', 422);
        }

        if ($categoryId > 0) {
            $catCheck = $pdo->prepare('SELECT id FROM ticket_categories WHERE id = :id LIMIT 1');
            $catCheck->execute([':id' => $categoryId]);
            if (!$catCheck->fetchColumn()) {
                Response::error('ticket_category not found.', 404);
            }
        } else {
            if (!in_array($type, ['DOCUMENT_REQUEST', 'FACILITY_ISSUE', 'GENERAL_CONCERN'], true) || $categoryName === '') {
                Response::error('Provide either category_id or valid type (DOCUMENT_REQUEST|FACILITY_ISSUE|GENERAL_CONCERN) + category.', 422);
            }
            $findCat = $pdo->prepare('SELECT id FROM ticket_categories WHERE name = :name LIMIT 1');
            $findCat->execute([':name' => $categoryName]);
            $foundId = (int) $findCat->fetchColumn();
            if ($foundId > 0) {
                $categoryId = $foundId;
            } else {
                $insCat = $pdo->prepare('INSERT INTO ticket_categories (type, name) VALUES (:type, :name)');
                $insCat->execute([':type' => $type, ':name' => $categoryName]);
                $categoryId = (int) $pdo->lastInsertId();
            }
        }

        $code = sprintf('TKT-%04d', random_int(1100, 9999));
        $stmt = $pdo->prepare(
            "INSERT INTO helpdesk_tickets (ticket_code, user_id, category_id, subject, description, status)
             VALUES (:code, :uid, :cid, :subj, :desc, 'SUBMITTED')"
        );
        $stmt->execute([
            ':code' => $code,
            ':uid' => $user['id'],
            ':cid' => $categoryId,
            ':subj' => $subject,
            ':desc' => $description,
        ]);

        $newId = (int) $pdo->lastInsertId();
        $fetch = $pdo->prepare(
            'SELECT t.*, tc.type, tc.name AS category
             FROM helpdesk_tickets t
             INNER JOIN ticket_categories tc ON tc.id = t.category_id
             WHERE t.id = :id LIMIT 1'
        );
        $fetch->execute([':id' => $newId]);
        $row = $fetch->fetch();
        $row['id'] = (int) $row['id'];
        $row['user_id'] = (int) $row['user_id'];
        $row['category_id'] = (int) $row['category_id'];

        Response::json(['ticket' => $row], 201);
    }

    public static function updateStatus(PDO $pdo, array $params): void
    {
        $admin = Auth::requireAdmin($pdo);
        $id = (int) ($params['id'] ?? 0);
        $body = Response::getJsonBody();

        $status = strtoupper(trim((string) ($body['status'] ?? '')));
        $notes = isset($body['admin_notes']) ? trim((string) $body['admin_notes']) : null;

        if (!in_array($status, ['SUBMITTED', 'IN_REVIEW', 'READY', 'RESOLVED', 'REJECTED'], true)) {
            Response::error('Invalid status. Expected SUBMITTED, IN_REVIEW, READY, RESOLVED, or REJECTED.', 422);
        }

        $curStmt = $pdo->prepare('SELECT * FROM helpdesk_tickets WHERE id = :id LIMIT 1');
        $curStmt->execute([':id' => $id]);
        $cur = $curStmt->fetch();
        if (!$cur) {
            Response::error('Helpdesk ticket not found.', 404);
        }

        $pdo->prepare('UPDATE helpdesk_tickets SET status = :st, admin_notes = :notes WHERE id = :id')
            ->execute([
                ':st' => $status,
                ':notes' => $notes !== null ? $notes : $cur['admin_notes'],
                ':id' => $id,
            ]);

        $pdo->prepare(
            "INSERT INTO audit_logs (actor_user_id, action, target_type, target_id, details) VALUES (:aid, 'TICKET_UPDATE', 'TICKET', :tid, :det)"
        )->execute([
            ':aid' => $admin['id'],
            ':tid' => (string) $id,
            ':det' => "Updated {$cur['ticket_code']} status to {$status}.",
        ]);

        $fetch = $pdo->prepare(
            'SELECT t.*, tc.type, tc.name AS category
             FROM helpdesk_tickets t
             INNER JOIN ticket_categories tc ON tc.id = t.category_id
             WHERE t.id = :id LIMIT 1'
        );
        $fetch->execute([':id' => $id]);
        Response::json(['ticket' => $fetch->fetch()]);
    }
}
