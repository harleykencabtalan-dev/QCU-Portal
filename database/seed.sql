-- ============================================================================
-- QCU-Portal Demo Seed Data (Strict 4NF — MySQL 8.0 / MySQL Workbench)
-- Idempotent: safely truncates all 23 tables and re-populates demo records
-- ============================================================================

USE `qcu_portal`;

SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE `audit_logs`;
TRUNCATE TABLE `helpdesk_tickets`;
TRUNCATE TABLE `ticket_categories`;
TRUNCATE TABLE `event_rsvps`;
TRUNCATE TABLE `campus_events`;
TRUNCATE TABLE `announcement_target_colleges`;
TRUNCATE TABLE `announcements`;
TRUNCATE TABLE `blackout_facilities`;
TRUNCATE TABLE `blackout_blocks`;
TRUNCATE TABLE `reservation_attachments`;
TRUNCATE TABLE `reservation_equipment`;
TRUNCATE TABLE `reservation_co_attendees`;
TRUNCATE TABLE `reservations`;
TRUNCATE TABLE `facility_equipment`;
TRUNCATE TABLE `equipment`;
TRUNCATE TABLE `facility_amenities`;
TRUNCATE TABLE `amenities`;
TRUNCATE TABLE `facilities`;
TRUNCATE TABLE `facility_categories`;
TRUNCATE TABLE `user_organizations`;
TRUNCATE TABLE `users`;
TRUNCATE TABLE `organizations`;
TRUNCATE TABLE `colleges`;
SET FOREIGN_KEY_CHECKS = 1;

-- 1. Colleges
INSERT INTO `colleges` (`id`, `name`) VALUES
  (1, 'College of Computer Studies'),
  (2, 'College of Business and Accountancy'),
  (3, 'College of Engineering'),
  (4, 'Office of Student Affairs & Campus Facilities');

-- 2. Organizations
INSERT INTO `organizations` (`id`, `name`) VALUES
  (1, 'Supreme Student Council'),
  (2, 'QCU Falcons Basketball Club'),
  (3, 'QCU Administration');

-- 3. Users
INSERT INTO `users` (`id`, `student_number`, `name`, `email`, `role`, `college_id`, `year_level`) VALUES
  (1, '23-0142', 'Juan Miguel Dela Cruz', 'juan.delacruz@qcu.edu.ph', 'STUDENT', 1, '2nd Year'),
  (2, '23-0108', 'Maria Clara Santos', 'maria.santos@qcu.edu.ph', 'STUDENT', 1, '3rd Year'),
  (3, '22-0419', 'Carlo Mendoza', 'carlo.mendoza@qcu.edu.ph', 'STUDENT', 2, '4th Year'),
  (4, '24-0087', 'Angela Villanueva', 'angela.villanueva@qcu.edu.ph', 'STUDENT', 3, '1st Year'),
  (5, NULL, 'Engr. Carlo Reyes', 'admin.facilities@qcu.edu.ph', 'ADMIN', 4, NULL);

-- 4. User-Organization Memberships & Verified Student Leader Badges
INSERT INTO `user_organizations` (`user_id`, `organization_id`, `is_verified_leader`) VALUES
  (2, 1, 1),
  (3, 2, 1),
  (5, 3, 0);

-- 5. Facility Categories
INSERT INTO `facility_categories` (`id`, `code`, `label`) VALUES
  (1, 'COLLAB_ROOM', 'Library Collaborative Room'),
  (2, 'GYMNASIUM', 'University Gymnasium'),
  (3, 'AUDITORIUM', 'Main Auditorium');

-- 6. Facilities
INSERT INTO `facilities`
  (`id`, `name`, `category_id`, `location`, `description`, `min_capacity`, `max_capacity`, `require_student_leader`, `require_attachment`, `operating_start`, `operating_end`, `min_duration_minutes`, `max_duration_minutes`, `cleanup_buffer_minutes`, `min_lead_time_hours`, `max_active_bookings_per_student`, `is_active`)
VALUES
  (1, 'Library Collaborative Room A', 1, '2F Main Library · East Wing', 'Sound-insulated collaborative study pod equipped with smart display and glass whiteboard for group thesis and project sessions.', 3, 10, 0, 0, '07:00:00', '20:00:00', 30, 120, 15, 1, 3, 1),
  (2, 'University Gymnasium', 2, 'Sports Complex · Ground Floor', 'Full-size covered university court with bleacher seating, stage rigging, and PA acoustics for assemblies, sports fests, and tournaments.', 50, 800, 1, 1, '07:00:00', '20:00:00', 60, 360, 30, 48, 2, 1),
  (3, 'Main Auditorium', 3, 'Administration Building · 3rd Floor', 'Tiered theater-style auditorium with stage lighting, acoustic baffling, and dual projection for seminars, hackathons, and cultural shows.', 40, 450, 1, 1, '07:00:00', '20:00:00', 60, 300, 30, 72, 2, 1);

-- 7. Amenities & 8. Facility Amenities
INSERT INTO `amenities` (`id`, `name`) VALUES
  (1, 'Air-Conditioned'),
  (2, 'High-Speed Campus Wi-Fi'),
  (3, 'Power Outlets'),
  (4, 'Glass Whiteboard'),
  (5, 'Covered Hardwood Court'),
  (6, 'Bleacher Seating (800)'),
  (7, 'Locker Rooms'),
  (8, 'Emergency Exits'),
  (9, '450 Padded Theater Seats'),
  (10, 'Stage Lighting Rig'),
  (11, 'Acoustic Soundproofing'),
  (12, 'Backstage Green Room');

INSERT INTO `facility_amenities` (`facility_id`, `amenity_id`) VALUES
  (1, 1), (1, 2), (1, 3), (1, 4),
  (2, 5), (2, 6), (2, 7), (2, 8),
  (3, 9), (3, 10), (3, 11), (3, 12);

-- 9. Equipment & 10. Facility Equipment
INSERT INTO `equipment` (`id`, `name`) VALUES
  (1, 'HDMI Adapter'),
  (2, 'Whiteboard Markers'),
  (3, '4K Smart TV Screen'),
  (4, 'Sound System'),
  (5, '200 Monobloc Chairs'),
  (6, 'LED Scoreboard'),
  (7, 'Podium'),
  (8, '2 Wireless Mics'),
  (9, '4K Dual Laser Projector'),
  (10, 'Stage Podium'),
  (11, '4 Wireless Mics'),
  (12, 'Livestream Capture Deck');

INSERT INTO `facility_equipment` (`facility_id`, `equipment_id`) VALUES
  (1, 1), (1, 2), (1, 3),
  (2, 4), (2, 5), (2, 6), (2, 7), (2, 8),
  (3, 9), (3, 10), (3, 11), (3, 12);

-- 11. Reservations (Includes intentional competing PENDING conflict pair)
INSERT INTO `reservations`
  (`id`, `reference_code`, `facility_id`, `user_id`, `reservation_date`, `start_time`, `end_time`, `title`, `purpose`, `expected_headcount`, `publish_as_event`, `status`, `admin_remarks`, `reviewed_by`, `reviewed_at`)
VALUES
  (1, 'RES-2026-0040', 2, 3, '2026-12-10', '09:00:00', '12:00:00', 'PE Dept. & Falcons Varsity Tryouts', 'Official varsity basketball screening and scrimmage for incoming semester.', 120, 0, 'APPROVED', 'Approved. Ensure rubber-sole court shoes only.', 5, '2026-12-01 10:15:00'),
  (2, 'RES-2026-0041', 2, 2, '2026-12-10', '13:00:00', '16:00:00', 'SSC 2nd Semester General Assembly', 'University-wide student council assembly, budget transparency report, and org fair.', 250, 1, 'PENDING', NULL, NULL, NULL),
  (3, 'RES-2026-0042', 2, 3, '2026-12-10', '13:00:00', '16:00:00', 'Inter-College Basketball Exhibition', 'Friendly exhibition match between CCS and CBA student teams.', 180, 0, 'PENDING', NULL, NULL, NULL),
  (4, 'RES-2026-0045', 1, 1, '2026-12-09', '10:00:00', '12:00:00', 'Capstone Sprint Planning & ERD Review', 'Group study and architecture review for IT Capstone 2.', 5, 0, 'PENDING', NULL, NULL, NULL),
  (5, 'RES-2026-0032', 3, 2, '2026-11-28', '09:00:00', '12:00:00', 'QCU Leadership & Governance Seminar', 'Leadership training workshop for accredited student organization officers.', 220, 1, 'COMPLETED', 'Event concluded cleanly.', 5, '2026-11-22 14:30:00');

-- 12. Reservation Co-Attendees
INSERT INTO `reservation_co_attendees` (`reservation_id`, `student_number`) VALUES
  (4, '23-0142'), (4, '23-0199'), (4, '23-0211'), (4, '23-0254'), (4, '23-0301');

-- 13. Reservation Requested Equipment
INSERT INTO `reservation_equipment` (`reservation_id`, `equipment_id`) VALUES
  (1, 6),
  (2, 4), (2, 5), (2, 7), (2, 8),
  (3, 6), (3, 4),
  (4, 1), (4, 2),
  (5, 9), (5, 10), (5, 11);

-- 14. Reservation Attachments
INSERT INTO `reservation_attachments` (`id`, `reservation_id`, `file_name`, `file_url`) VALUES
  (1, 1, 'Varsity_Tryouts_Endorsement.pdf', 'https://qcu.edu.ph/docs/varsity-tryouts.pdf'),
  (2, 2, 'SSC_GenAssembly_Endorsement.pdf', 'https://qcu.edu.ph/docs/ssc-gen-assembly.pdf'),
  (3, 3, 'Falcons_Exhibition_Endorsement.pdf', 'https://qcu.edu.ph/docs/falcons-exhibition.pdf'),
  (4, 5, 'Leadership_Seminar_Endorsement.pdf', 'https://qcu.edu.ph/docs/leadership-seminar.pdf');

-- 15. Blackout Blocks & 16. Blackout Facilities
INSERT INTO `blackout_blocks` (`id`, `is_campus_wide`, `block_date`, `start_time`, `end_time`, `reason`, `created_by`) VALUES
  (1, 0, '2026-12-12', '18:00:00', '20:00:00', 'Gymnasium Hardwood Floor Refinishing & Maintenance', 5),
  (2, 1, '2026-12-25', '07:00:00', '20:00:00', 'University Holiday Closure (Christmas Day)', 5);

INSERT INTO `blackout_facilities` (`blackout_id`, `facility_id`) VALUES
  (1, 2);

-- 17. Announcements & 18. Target Colleges
INSERT INTO `announcements` (`id`, `title`, `body`, `category`, `audience_scope`, `is_pinned`, `published_by`) VALUES
  (1, 'Extended Library Collaborative Room Hours for Finals', 'Library Collaborative Rooms A & B will remain open until 9:00 PM during Finals Week (Dec 7–15). Bring your Digital Student ID QR code for check-in.', 'URGENT', 'ALL', 1, 5),
  (2, 'Gymnasium Floor Refinishing Blackout (Dec 12)', 'Please note that the University Gymnasium is unavailable on Dec 12 from 6:00 PM to 8:00 PM for scheduled court maintenance.', 'ADVISORY', 'ALL', 1, 5),
  (3, 'Updated Endorsement Guidelines for Student Organizations', 'All Gymnasium and Main Auditorium reservation requests must attach a signed Adviser/OSA endorsement reference at least 48 hours prior to the event.', 'ORG', 'STUDENT_LEADERS', 0, 5);

-- 19. Campus Events & 20. Event RSVPs
INSERT INTO `campus_events`
  (`id`, `title`, `description`, `event_date`, `start_time`, `end_time`, `facility_id`, `custom_location`, `organization_id`, `custom_organizer`, `linked_reservation_id`)
VALUES
  (1, 'QCU Leadership & Governance Seminar', 'Leadership training workshop for accredited student organization officers.', '2026-11-28', '09:00:00', '12:00:00', 3, NULL, 1, NULL, 5),
  (2, 'CCS Hackathon & Tech Summit 2026', '24-hour university innovation sprint, UI/UX showcase, and industry talks.', '2026-12-14', '09:00:00', '18:00:00', 3, NULL, NULL, 'College of Computer Studies', NULL);

INSERT INTO `event_rsvps` (`event_id`, `user_id`) VALUES
  (1, 1), (1, 2), (2, 1), (2, 2), (2, 3);

-- 21. Ticket Categories & 22. Helpdesk Tickets
INSERT INTO `ticket_categories` (`id`, `type`, `name`) VALUES
  (1, 'DOCUMENT_REQUEST', 'Good Moral Certificate'),
  (2, 'DOCUMENT_REQUEST', 'COR / Registration Form'),
  (3, 'FACILITY_ISSUE', 'Audio/Visual Equipment'),
  (4, 'GENERAL_CONCERN', 'Portal / Account Inquiry');

INSERT INTO `helpdesk_tickets` (`id`, `ticket_code`, `user_id`, `category_id`, `subject`, `description`, `status`, `admin_notes`) VALUES
  (1, 'TKT-1024', 2, 1, 'Certificate of Good Moral Character (Scholarship)', 'Requesting 1 signed copy for CHED scholarship renewal.', 'READY', 'Signed and ready for pickup at OSA Window 2. Bring your Digital Student ID.'),
  (2, 'TKT-1029', 2, 3, 'Library Collab Room A — HDMI Adapter Loose', 'The wall-mounted HDMI cable intermittently drops signal when connected to laptops.', 'IN_REVIEW', 'IT Maintenance scheduled inspection for Dec 05 at 8:00 AM.'),
  (3, 'TKT-1031', 1, 2, 'Certified True Copy of COR (1st Sem)', 'Need stamped COR for part-time internship requirement.', 'SUBMITTED', NULL);

-- 23. Audit Logs
INSERT INTO `audit_logs` (`id`, `actor_user_id`, `action`, `target_type`, `target_id`, `details`) VALUES
  (1, 5, 'APPROVE', 'RESERVATION', '1', 'Approved RES-2026-0040 (PE Dept. & Falcons Varsity Tryouts) for University Gymnasium on 2026-12-10.'),
  (2, 5, 'BLACKOUT_CREATE', 'BLACKOUT', '1', 'Created maintenance blackout on University Gymnasium (2026-12-12 18:00–20:00).');
