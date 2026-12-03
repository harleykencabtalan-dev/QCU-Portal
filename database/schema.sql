-- ============================================================================
-- QCU-Portal Database Schema (Strict 4NF — MySQL 8.0 / MySQL Workbench)
-- 23 Normalized Tables: Zero JSON arrays, zero transitive or multi-valued deps
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `qcu_portal`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `qcu_portal`;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `audit_logs`;
DROP TABLE IF EXISTS `helpdesk_tickets`;
DROP TABLE IF EXISTS `ticket_categories`;
DROP TABLE IF EXISTS `event_rsvps`;
DROP TABLE IF EXISTS `campus_events`;
DROP TABLE IF EXISTS `announcement_target_colleges`;
DROP TABLE IF EXISTS `announcements`;
DROP TABLE IF EXISTS `blackout_facilities`;
DROP TABLE IF EXISTS `blackout_blocks`;
DROP TABLE IF EXISTS `reservation_attachments`;
DROP TABLE IF EXISTS `reservation_equipment`;
DROP TABLE IF EXISTS `reservation_co_attendees`;
DROP TABLE IF EXISTS `reservations`;
DROP TABLE IF EXISTS `facility_equipment`;
DROP TABLE IF EXISTS `equipment`;
DROP TABLE IF EXISTS `facility_amenities`;
DROP TABLE IF EXISTS `amenities`;
DROP TABLE IF EXISTS `facilities`;
DROP TABLE IF EXISTS `facility_categories`;
DROP TABLE IF EXISTS `user_organizations`;
DROP TABLE IF EXISTS `users`;
DROP TABLE IF EXISTS `organizations`;
DROP TABLE IF EXISTS `colleges`;

SET FOREIGN_KEY_CHECKS = 1;

-- ----------------------------------------------------------------------------
-- 1. Colleges / Academic Units (3NF lookup — eliminates college repetition)
-- ----------------------------------------------------------------------------
CREATE TABLE `colleges` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(120) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_colleges_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. Organizations (3NF lookup — eliminates organization_name repetition)
-- ----------------------------------------------------------------------------
CREATE TABLE `organizations` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(120) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_organizations_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. Users (avatar_initials removed — derived from name)
-- ----------------------------------------------------------------------------
CREATE TABLE `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `student_number` VARCHAR(32) NULL,
  `name` VARCHAR(120) NOT NULL,
  `email` VARCHAR(160) NOT NULL,
  `role` ENUM('STUDENT', 'ADMIN') NOT NULL DEFAULT 'STUDENT',
  `college_id` INT UNSIGNED NULL,
  `year_level` VARCHAR(32) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_users_email` (`email`),
  UNIQUE KEY `uk_users_student_number` (`student_number`),
  KEY `idx_users_college` (`college_id`),
  CONSTRAINT `fk_users_college` FOREIGN KEY (`college_id`) REFERENCES `colleges` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. User-Organization Memberships & Leader Verification (4NF junction)
-- ----------------------------------------------------------------------------
CREATE TABLE `user_organizations` (
  `user_id` INT UNSIGNED NOT NULL,
  `organization_id` INT UNSIGNED NOT NULL,
  `is_verified_leader` TINYINT(1) NOT NULL DEFAULT 0,
  `assigned_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`, `organization_id`),
  KEY `idx_user_org_leader` (`is_verified_leader`),
  CONSTRAINT `fk_uo_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_uo_org` FOREIGN KEY (`organization_id`) REFERENCES `organizations` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. Facility Categories (3NF lookup)
-- ----------------------------------------------------------------------------
CREATE TABLE `facility_categories` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `code` ENUM('COLLAB_ROOM', 'GYMNASIUM', 'AUDITORIUM') NOT NULL,
  `label` VARCHAR(80) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_fac_cat_code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 6. Facilities
-- ----------------------------------------------------------------------------
CREATE TABLE `facilities` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(120) NOT NULL,
  `category_id` INT UNSIGNED NOT NULL,
  `location` VARCHAR(160) NOT NULL,
  `description` TEXT NOT NULL,
  `min_capacity` INT UNSIGNED NOT NULL DEFAULT 1,
  `max_capacity` INT UNSIGNED NOT NULL,
  `require_student_leader` TINYINT(1) NOT NULL DEFAULT 0,
  `require_attachment` TINYINT(1) NOT NULL DEFAULT 0,
  `operating_start` TIME NOT NULL DEFAULT '07:00:00',
  `operating_end` TIME NOT NULL DEFAULT '20:00:00',
  `min_duration_minutes` INT UNSIGNED NOT NULL DEFAULT 30,
  `max_duration_minutes` INT UNSIGNED NOT NULL DEFAULT 120,
  `cleanup_buffer_minutes` INT UNSIGNED NOT NULL DEFAULT 15,
  `min_lead_time_hours` INT UNSIGNED NOT NULL DEFAULT 1,
  `max_active_bookings_per_student` INT UNSIGNED NOT NULL DEFAULT 3,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_fac_category` (`category_id`),
  CONSTRAINT `fk_fac_category` FOREIGN KEY (`category_id`) REFERENCES `facility_categories` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 7. Amenities & 8. Facility Amenities (4NF — eliminates MVD on amenities)
-- ----------------------------------------------------------------------------
CREATE TABLE `amenities` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_amenities_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `facility_amenities` (
  `facility_id` INT UNSIGNED NOT NULL,
  `amenity_id` INT UNSIGNED NOT NULL,
  PRIMARY KEY (`facility_id`, `amenity_id`),
  CONSTRAINT `fk_fa_facility` FOREIGN KEY (`facility_id`) REFERENCES `facilities` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_fa_amenity` FOREIGN KEY (`amenity_id`) REFERENCES `amenities` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 9. Equipment & 10. Facility Equipment (4NF — eliminates MVD on equipment)
-- ----------------------------------------------------------------------------
CREATE TABLE `equipment` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_equipment_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `facility_equipment` (
  `facility_id` INT UNSIGNED NOT NULL,
  `equipment_id` INT UNSIGNED NOT NULL,
  PRIMARY KEY (`facility_id`, `equipment_id`),
  CONSTRAINT `fk_fe_facility` FOREIGN KEY (`facility_id`) REFERENCES `facilities` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_fe_equipment` FOREIGN KEY (`equipment_id`) REFERENCES `equipment` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 11. Reservations
-- ----------------------------------------------------------------------------
CREATE TABLE `reservations` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `reference_code` VARCHAR(32) NOT NULL,
  `facility_id` INT UNSIGNED NOT NULL,
  `user_id` INT UNSIGNED NOT NULL,
  `reservation_date` DATE NOT NULL,
  `start_time` TIME NOT NULL,
  `end_time` TIME NOT NULL,
  `title` VARCHAR(180) NOT NULL,
  `purpose` TEXT NOT NULL,
  `expected_headcount` INT UNSIGNED NOT NULL,
  `publish_as_event` TINYINT(1) NOT NULL DEFAULT 0,
  `status` ENUM('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'COMPLETED') NOT NULL DEFAULT 'PENDING',
  `admin_remarks` TEXT NULL,
  `reviewed_by` INT UNSIGNED NULL,
  `reviewed_at` DATETIME NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_reservations_ref` (`reference_code`),
  KEY `idx_res_fac_date_status` (`facility_id`, `reservation_date`, `status`),
  KEY `idx_res_user` (`user_id`),
  CONSTRAINT `fk_res_facility` FOREIGN KEY (`facility_id`) REFERENCES `facilities` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_res_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_res_reviewer` FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 12. Reservation Co-Attendees (4NF — independent MVD from equipment/attachments)
-- ----------------------------------------------------------------------------
CREATE TABLE `reservation_co_attendees` (
  `reservation_id` INT UNSIGNED NOT NULL,
  `student_number` VARCHAR(32) NOT NULL,
  PRIMARY KEY (`reservation_id`, `student_number`),
  CONSTRAINT `fk_rca_reservation` FOREIGN KEY (`reservation_id`) REFERENCES `reservations` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 13. Reservation Requested Equipment (4NF — independent MVD)
-- ----------------------------------------------------------------------------
CREATE TABLE `reservation_equipment` (
  `reservation_id` INT UNSIGNED NOT NULL,
  `equipment_id` INT UNSIGNED NOT NULL,
  PRIMARY KEY (`reservation_id`, `equipment_id`),
  CONSTRAINT `fk_re_reservation` FOREIGN KEY (`reservation_id`) REFERENCES `reservations` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_re_equipment` FOREIGN KEY (`equipment_id`) REFERENCES `equipment` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 14. Reservation Attachments (4NF — independent MVD)
-- ----------------------------------------------------------------------------
CREATE TABLE `reservation_attachments` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `reservation_id` INT UNSIGNED NOT NULL,
  `file_name` VARCHAR(255) NOT NULL,
  `file_url` VARCHAR(500) NULL,
  `uploaded_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_ra_reservation` (`reservation_id`),
  CONSTRAINT `fk_ra_reservation` FOREIGN KEY (`reservation_id`) REFERENCES `reservations` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 15. Blackout Blocks & 16. Blackout Facilities (4NF — no nullable facility FK)
-- ----------------------------------------------------------------------------
CREATE TABLE `blackout_blocks` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `is_campus_wide` TINYINT(1) NOT NULL DEFAULT 0,
  `block_date` DATE NOT NULL,
  `start_time` TIME NOT NULL,
  `end_time` TIME NOT NULL,
  `reason` VARCHAR(255) NOT NULL,
  `created_by` INT UNSIGNED NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_blackout_date` (`block_date`, `is_campus_wide`),
  CONSTRAINT `fk_blackout_creator` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `blackout_facilities` (
  `blackout_id` INT UNSIGNED NOT NULL,
  `facility_id` INT UNSIGNED NOT NULL,
  PRIMARY KEY (`blackout_id`, `facility_id`),
  CONSTRAINT `fk_bf_blackout` FOREIGN KEY (`blackout_id`) REFERENCES `blackout_blocks` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_bf_facility` FOREIGN KEY (`facility_id`) REFERENCES `facilities` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 17. Announcements & 18. Announcement Target Colleges (4NF)
-- ----------------------------------------------------------------------------
CREATE TABLE `announcements` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `title` VARCHAR(180) NOT NULL,
  `body` TEXT NOT NULL,
  `category` ENUM('ADVISORY', 'ACADEMIC', 'ORG', 'URGENT') NOT NULL DEFAULT 'ADVISORY',
  `audience_scope` ENUM('ALL', 'STUDENT_LEADERS', 'COLLEGES') NOT NULL DEFAULT 'ALL',
  `is_pinned` TINYINT(1) NOT NULL DEFAULT 0,
  `published_by` INT UNSIGNED NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_ann_pinned_created` (`is_pinned`, `created_at`),
  CONSTRAINT `fk_ann_publisher` FOREIGN KEY (`published_by`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `announcement_target_colleges` (
  `announcement_id` INT UNSIGNED NOT NULL,
  `college_id` INT UNSIGNED NOT NULL,
  PRIMARY KEY (`announcement_id`, `college_id`),
  CONSTRAINT `fk_atc_announcement` FOREIGN KEY (`announcement_id`) REFERENCES `announcements` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_atc_college` FOREIGN KEY (`college_id`) REFERENCES `colleges` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 19. Campus Events (3NF — references Facility & Organization when applicable)
-- ----------------------------------------------------------------------------
CREATE TABLE `campus_events` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `title` VARCHAR(180) NOT NULL,
  `description` TEXT NOT NULL,
  `event_date` DATE NOT NULL,
  `start_time` TIME NOT NULL,
  `end_time` TIME NOT NULL,
  `facility_id` INT UNSIGNED NULL,
  `custom_location` VARCHAR(160) NULL,
  `organization_id` INT UNSIGNED NULL,
  `custom_organizer` VARCHAR(120) NULL,
  `linked_reservation_id` INT UNSIGNED NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_event_linked_res` (`linked_reservation_id`),
  CONSTRAINT `fk_event_facility` FOREIGN KEY (`facility_id`) REFERENCES `facilities` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_event_org` FOREIGN KEY (`organization_id`) REFERENCES `organizations` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_event_reservation` FOREIGN KEY (`linked_reservation_id`) REFERENCES `reservations` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 20. Event RSVPs (4NF)
-- ----------------------------------------------------------------------------
CREATE TABLE `event_rsvps` (
  `event_id` INT UNSIGNED NOT NULL,
  `user_id` INT UNSIGNED NOT NULL,
  `rsvped_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`event_id`, `user_id`),
  CONSTRAINT `fk_rsvp_event` FOREIGN KEY (`event_id`) REFERENCES `campus_events` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_rsvp_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 21. Ticket Categories & 22. Helpdesk Tickets (3NF — removes category->type)
-- ----------------------------------------------------------------------------
CREATE TABLE `ticket_categories` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `type` ENUM('DOCUMENT_REQUEST', 'FACILITY_ISSUE', 'GENERAL_CONCERN') NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_ticket_cat_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `helpdesk_tickets` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `ticket_code` VARCHAR(32) NOT NULL,
  `user_id` INT UNSIGNED NOT NULL,
  `category_id` INT UNSIGNED NOT NULL,
  `subject` VARCHAR(180) NOT NULL,
  `description` TEXT NOT NULL,
  `status` ENUM('SUBMITTED', 'IN_REVIEW', 'READY', 'RESOLVED', 'REJECTED') NOT NULL DEFAULT 'SUBMITTED',
  `admin_notes` TEXT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_ticket_code` (`ticket_code`),
  KEY `idx_ticket_user_status` (`user_id`, `status`),
  KEY `idx_ticket_category` (`category_id`),
  CONSTRAINT `fk_ticket_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ticket_category` FOREIGN KEY (`category_id`) REFERENCES `ticket_categories` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 23. Audit Logs
-- ----------------------------------------------------------------------------
CREATE TABLE `audit_logs` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `actor_user_id` INT UNSIGNED NOT NULL,
  `action` ENUM(
    'APPROVE',
    'REJECT',
    'AUTO_REJECT',
    'FORCE_CANCEL',
    'CONFIG_UPDATE',
    'BADGE_TOGGLE',
    'BLACKOUT_CREATE',
    'BLACKOUT_DELETE',
    'TICKET_UPDATE',
    'DEMO_RESET'
  ) NOT NULL,
  `target_type` VARCHAR(64) NOT NULL,
  `target_id` VARCHAR(64) NOT NULL,
  `details` TEXT NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_audit_created` (`created_at`),
  CONSTRAINT `fk_audit_actor` FOREIGN KEY (`actor_user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
