# QCU-Portal REST API Documentation (4NF MySQL 8.0 + PHP 8.2)

Pure **PHP 8.2** REST API backed by a **strict 4NF MySQL 8.0** database (`qcu_portal`, **23 normalized tables** — zero JSON columns, zero transitive/multi-valued dependencies).

---

## Quick Start

1. **Import 4NF Database in MySQL Workbench 8.0**
   - Connect to your local MySQL Server 8.0 (`localhost:3306`).
   - Run [`database/schema.sql`](database/schema.sql) and [`database/seed.sql`](database/seed.sql).
   - *(Optional)* Click **`Database → Reverse Engineer...`** in Workbench to view the 23-table 4NF EER diagram.
2. **Configure Database Credentials**
   - Edit `backend/.env` and set `DB_PASS` to your MySQL `root` password:
     ```env
     DB_HOST=127.0.0.1
     DB_PORT=3306
     DB_NAME=qcu_portal
     DB_USER=root
     DB_PASS=your_mysql_root_password
     ```
3. **Start the PHP API Server**
   ```powershell
   C:\xampp\php\php.exe -S 127.0.0.1:8000 -t C:\QCU-Portal\backend\public C:\QCU-Portal\backend\public\router.php
   ```
4. **Verify Health**
   - `GET http://127.0.0.1:8000/api/health` → `{ "status": "ok", "database": "connected" }`

---

## Authentication Header (`X-User-Id`)

Pass `X-User-Id: <id>` on protected requests (or `?user_id=<id>` during quick browser tests).

### Pre-Seeded Demo Accounts
| ID | Name | Role | Student Leader | Notes |
| :---: | :--- | :--- | :---: | :--- |
| `1` | Juan Miguel Dela Cruz (`23-0142`) | `STUDENT` | No | Library Collab Room only |
| `2` | Maria Clara Santos (`23-0108`) | `STUDENT` | Yes (`Supreme Student Council`) | All 3 facilities |
| `3` | Carlo Mendoza (`22-0419`) | `STUDENT` | Yes (`QCU Falcons Basketball Club`) | Competing Gym request |
| `5` | Engr. Carlo Reyes | `ADMIN` | — | Full Admin POV |

---

## Endpoints Reference

### Auth & Health
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | API & MySQL connectivity check |
| `GET` | `/api/auth/demo-accounts` | Public | List seeded Student & Admin accounts (hydrated with `organizations[]`) |
| `POST` | `/api/auth/login` | Public | Body: `{ "identifier": "maria.santos@qcu.edu.ph" }` |
| `POST` | `/api/auth/demo-switch` | Public | Body: `{ "user_id": 2 }` |
| `GET` | `/api/auth/me` | Any User | Current user profile + `digital_id_qr_payload` |

### Module 1: Unified Dashboard & Admin Student Directory
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/dashboard/student` | Student/Admin | Digital ID, KPIs, bookings, pinned announcements, events, tickets |
| `GET` | `/api/dashboard/admin` | Admin | Admin KPIs, conflict-annotated pending queue, audit logs |
| `GET` | `/api/admin/students` | Admin | List all student accounts with verified org memberships |
| `PATCH` | `/api/admin/students/:id/leader-badge` | Admin | Toggle verified leader status in `user_organizations` (`{ "is_student_leader": true, "organization_name": "..." }`) |
| `GET` | `/api/admin/audit-logs` | Admin | Latest 50 audit trail entries |
| `POST` | `/api/admin/reset-demo` | Admin | Reset all 23 4NF tables to initial hackathon seed data |

### Module 2: Facility Reservation System
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/facilities` | Optional | List all 3 facilities (hydrated from `facility_amenities` & `facility_equipment`) |
| `GET` | `/api/facilities/:id` | Public | Single facility details & rules |
| `POST` | `/api/facilities` | Admin | Create facility + sync `amenities[]` and `available_equipment[]` |
| `PUT` | `/api/facilities/:id` | Admin | Update rules & sync normalized amenities/equipment |
| `GET` | `/api/facilities/:id/availability?date=YYYY-MM-DD` | Public | Hourly slots (`AVAILABLE`, `BOOKED`, `BUFFER`, `BLACKOUT`, `PENDING`) |
| `GET` | `/api/blackouts` | Public | List blackout blocks with `is_campus_wide`, `facility_ids[]`, `facility_names[]` |
| `POST` | `/api/blackouts` | Admin | Create blackout (`{ "is_campus_wide": false, "facility_ids": [2], "block_date": "...", "start_time": "...", "end_time": "...", "reason": "..." }`) |
| `DELETE` | `/api/blackouts/:id` | Admin | Delete blackout |
| `GET` | `/api/reservations` | Any User | Student sees own; Admin sees all (hydrated with `co_attendees[]`, `requested_equipment[]`, `attachments[]`, `has_conflict`, `conflicting_reservation_ids`) |
| `GET` | `/api/reservations/:id` | Owner/Admin | Reservation detail + `qr_pass_payload` when approved |
| `POST` | `/api/reservations` | Any User | Submit `PENDING` reservation; accepts `attachments: [{ "file_name": "...", "file_url": "..." }]` (or `attachment_name`/`attachment_url`) |
| `PATCH` | `/api/reservations/:id/cancel` | Owner/Admin | Cancel own `PENDING`/`APPROVED` reservation |
| `PATCH` | `/api/reservations/:id/review` | Admin | Body: `{ "decision": "APPROVE" \| "REJECT" \| "FORCE_CANCEL", "admin_remarks": "..." }`. `APPROVE` auto-rejects competing overlapping `PENDING` requests and optionally publishes to `campus_events`. |

### Module 3: Campus Announcements & Events
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/announcements` | Optional | Audience-filtered (`ALL`, `STUDENT_LEADERS`, `COLLEGES`) announcements |
| `POST` | `/api/announcements` | Admin | Publish announcement (`audience_scope`: `ALL` \| `STUDENT_LEADERS` \| `COLLEGES`, `target_college_ids`: `int[]`) |
| `PATCH` | `/api/announcements/:id` | Admin | Update announcement / target colleges / pin |
| `DELETE` | `/api/announcements/:id` | Admin | Delete announcement |
| `GET` | `/api/events` | Optional | List campus events with resolved `location`, `organizer`, `rsvp_count`, `is_rsvped` |
| `POST` | `/api/events` | Admin | Create campus event (via `facility_id` or `location`, `organization_id` or `organizer`) |
| `POST` | `/api/events/:id/rsvp` | Any User | Toggle RSVP for current user |

### Module 4: Student Requests & Campus Helpdesk
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/ticket-categories` | Public | List normalized `ticket_categories` (`id`, `type`, `name`) |
| `GET` | `/api/tickets` | Any User | Student sees own tickets; Admin sees all |
| `POST` | `/api/tickets` | Any User | Submit ticket with `category_id` (or `type` + `category` string) |
| `PATCH` | `/api/tickets/:id/status` | Admin | Body: `{ "status": "IN_REVIEW" \| "READY" \| "RESOLVED" \| "REJECTED", "admin_notes": "..." }` |

---

## Error Responses

All errors return JSON:
```json
{
  "error": true,
  "message": "Only Verified Student Leaders can request University Gymnasium."
}
```
Common status codes: `400` Bad Request · `401` Unauthorized · `403` Forbidden · `404` Not Found · `409` Conflict (Blackout / Approved Overlap) · `422` Validation Error · `503` Database Unreachable.
