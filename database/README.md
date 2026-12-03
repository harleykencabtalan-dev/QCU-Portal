# QCU-Portal Database Setup (Strict 4NF — MySQL Workbench 8.0)

The `qcu_portal` database consists of **23 normalized InnoDB tables** adhering to **1NF, 2NF, 3NF, BCNF, and 4NF**.

## 4NF Normalization Breakdown

| Normal Form | Problem Eliminated | How Resolved in `schema.sql` |
| :--- | :--- | :--- |
| **1NF** | Repeating/JSON arrays inside columns | Replaced all JSON columns (`amenities`, `available_equipment`, `co_attendees`, `requested_equipment`) with atomic rows. |
| **2NF** | Partial dependencies on composite keys | All junction tables (`user_organizations`, `facility_amenities`, `facility_equipment`, `reservation_co_attendees`, `reservation_equipment`, `blackout_facilities`, `announcement_target_colleges`, `event_rsvps`) depend on their full composite PK. |
| **3NF / BCNF** | Transitive & derived dependencies | Extracted `colleges` from `users`; removed derived `avatar_initials`; extracted `facility_categories` from `facilities`; extracted `ticket_categories` (`category → type`) from `helpdesk_tickets`; linked `campus_events` to `facilities` & `organizations`. |
| **4NF** | Independent Multi-Valued Dependencies (MVDs) | Separated `facility_amenities` & `facility_equipment`; separated `reservation_co_attendees`, `reservation_equipment`, and `reservation_attachments`; separated `user_organizations`, `blackout_facilities`, and `announcement_target_colleges`. |

---

## 1. Import Schema & Demo Seed Data in MySQL Workbench

1. Open **MySQL Workbench 8.0** and connect to your local **MySQL Server 8.0** instance (`localhost:3306`, user `root`).
2. Open **`database/schema.sql`** (`File → Open SQL Script...`) and click **Execute** (lightning bolt icon).
3. Open **`database/seed.sql`** and click **Execute**.

## 2. Generate Visual 4NF ERD in MySQL Workbench

1. In MySQL Workbench top menu, click **`Database → Reverse Engineer...`**.
2. Select your `localhost:3306` connection and click **Next**.
3. Check **`qcu_portal`** and click **Next → Execute**.
4. Workbench will render the full **23-table 4NF Entity-Relationship Diagram** with all foreign keys cleanly connected.

## 3. Connect the PHP Backend

Set your MySQL root password in `backend/.env`:

```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=qcu_portal
DB_USER=root
DB_PASS=your_mysql_root_password
```
