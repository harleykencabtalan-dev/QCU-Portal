# QCian Portal

A centralized university **Student & Admin Portal** built with **Vanilla HTML/CSS/JavaScript**, a **Pure PHP 8.2 REST API**, and a **strict 4NF MySQL 8.0** database (23 normalized InnoDB tables).

---

## Modules & POVs

- **Student POV:**
  - **Dashboard:** Class Schedule (Mon–Sat), Interactive Campus Calendar, Campus Advisories, and quick actions.
  - **Facility Reservation:** Library Collaborative Room A, University Gymnasium, and Main Auditorium (with Student Leader gating, capacity/duration/buffer rules, and My Reservations status/QR pass).
  - **Announcements & Events:** Official campus advisories and 1-click Event RSVPs.
  - **Grades:** Semester switcher, GWA summary, and horizontally scrollable grades table.
  - **Digital Student ID (Center Dock Button):** Portrait Front & Back QCU Student ID card.
- **Admin POV:**
  - **Overview:** Portal KPIs, Audit Trail, and 1-click **Reset Demo Data**.
  - **Pending Approval Queue & Facility Configurator:** Approve, **Send Feedback** (for missing requirements while keeping status Pending), or Reject requests; configure live facility rules and blackout blocks.
  - **Advisories:** Publish, pin/unpin, and delete campus announcements.
  - **Students:** Student Directory with 1-click **Student Leader Badge** verification.

---

## How to Run on Another PC

### 1. Prerequisites
- **XAMPP** (for PHP 8.2+ with `pdo_mysql` enabled) — or standalone **PHP 8.2+**
- **MySQL Server 8.0** & **MySQL Workbench 8.0** *(optional — the app runs in **Demo Mode** even without MySQL)*
- **Git**

### 2. Clone the Repository
```powershell
git clone https://github.com/harleykencabtalan-dev/QCU-Portal.git
cd QCU-Portal
```

### 3. Option A — Quick Run in Demo Mode (Zero Database Setup)
Start the built-in PHP server from the project root:
```powershell
C:\xampp\php\php.exe -S 127.0.0.1:8000 -t backend\public backend\public\router.php
```
*(If `php` is already in your system PATH, you can run `php -S 127.0.0.1:8000 -t backend\public backend\public\router.php`.)*

Open **`http://127.0.0.1:8000`** in your browser. The portal automatically detects that MySQL isn't configured yet and runs in **Demo Mode**.

### 4. Option B — Run with Live MySQL 8.0 (MySQL Workbench)
1. Open **MySQL Workbench 8.0** and connect to your local MySQL Server 8.0 (`localhost:3306`).
2. Execute [`database/schema.sql`](database/schema.sql) to create the `qcu_portal` schema (23 4NF tables).
3. Execute [`database/seed.sql`](database/seed.sql) to load the demo accounts, facilities, reservations, blackouts, announcements, and events.
4. Copy `backend/.env.example` to `backend/.env` and enter your MySQL `root` password:
   ```env
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_NAME=qcu_portal
   DB_USER=root
   DB_PASS=your_mysql_root_password
   APP_ENV=development
   ```
5. Start the PHP server (Step 3) and refresh `http://127.0.0.1:8000` — the top-bar badge will switch to **Live MySQL**.

---

## View on Mobile

- **In PC Browser:** Press `F12` → `Ctrl + Shift + M` → select a mobile device preset.
- **On Your Phone (Same Wi-Fi):**
  1. Start the server bound to `0.0.0.0`:
     ```powershell
     C:\xampp\php\php.exe -S 0.0.0.0:8000 -t backend\public backend\public\router.php
     ```
  2. Run `ipconfig` to find your PC's Wi-Fi **IPv4 Address** (e.g., `192.168.1.25`).
  3. Open `http://<YOUR_IPV4>:8000` on your phone's browser.

---

## Demo Accounts (1-Click POV Switcher)

| Role | Name | Access |
| :--- | :--- | :--- |
| **Regular Student** | Juan Miguel Dela Cruz (`23-0142`) | Library Collaborative Room A only |
| **Verified Student Leader** | Maria Clara Santos (`23-0108`) | All 3 facilities (Collab Room, Gym, Auditorium) |
| **Admin POV** | Engr. Carlo Reyes | Approvals, Feedback, Facility Rules, Advisories, Student Verification |

---

## Project Structure

- `database/` — 4NF MySQL 8.0 [`schema.sql`](database/schema.sql), [`seed.sql`](database/seed.sql), and [`README.md`](database/README.md)
- `backend/` — Pure PHP 8.2 REST API (`config/`, `core/`, `services/`, `controllers/`, `public/`) — see [`API_DOCS.md`](API_DOCS.md)
- `frontend/` — Responsive frosted-glass SPA (`index.html`, `css/styles.css`, `js/`, `QCU LOGO/`)
