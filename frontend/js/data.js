/**
 * Frontend Class Schedule, Student Grades, QCU ID Profile Extensions,
 * and Offline Demo Fallback Dataset mirroring the 4NF MySQL seed state.
 */
window.QcuData = (() => {
  const CLASS_SCHEDULE = {
    Mon: [
      { code: "IT 301", title: "Information Assurance & Security", start: "08:00", end: "10:00", room: "CCS Lab 302", instructor: "Prof. D. Mendoza", units: 3 },
      { code: "IT 305", title: "Web Systems & Technologies 2", start: "13:00", end: "16:00", room: "CCS Lab 204", instructor: "Prof. R. Bautista", units: 3 }
    ],
    Tue: [
      { code: "IT 302", title: "Quantitative Methods & Modeling", start: "09:00", end: "12:00", room: "Academic Bldg 405", instructor: "Dr. M. Alcantara", units: 3 },
      { code: "GE 108", title: "Ethics in Computing", start: "14:00", end: "15:30", room: "Academic Bldg 210", instructor: "Prof. L. Navarro", units: 3 }
    ],
    Wed: [
      { code: "IT 303", title: "Systems Integration & Architecture", start: "08:00", end: "11:00", room: "CCS Lab 301", instructor: "Engr. K. Villanueva", units: 3 },
      { code: "IT 306", title: "Capstone Project 1 (Consultation)", start: "13:30", end: "15:30", room: "Library Collab Room A", instructor: "Prof. R. Bautista", units: 3 }
    ],
    Thu: [
      { code: "IT 301", title: "Information Assurance (Lab)", start: "10:00", end: "12:00", room: "NetSec Lab 1", instructor: "Prof. D. Mendoza", units: 3 },
      { code: "PE 4", title: "Team Sports & Wellness", start: "15:00", end: "17:00", room: "University Gymnasium", instructor: "Coach J. Soriano", units: 2 }
    ],
    Fri: [
      { code: "IT 304", title: "Database Administration (MySQL 8)", start: "08:30", end: "11:30", room: "CCS Lab 202", instructor: "Engr. C. Reyes", units: 3 }
    ],
    Sat: [
      { code: "NSTP / ORG", title: "SSC Student Leadership Forum", start: "09:00", end: "12:00", room: "Main Auditorium", instructor: "OSA / SSC Advisers", units: 0 }
    ]
  };

  const STUDENT_GRADES = [
    {
      semester: "1st Semester · AY 2026–2027 (Current)",
      gwa: "1.42",
      standing: "Dean's List · Regular",
      subjects: [
        { code: "IT 301", title: "Information Assurance & Security", units: 3, midterm: "1.50", final: "1.25", grade: "1.25", remarks: "Passed" },
        { code: "IT 302", title: "Quantitative Methods & Modeling", units: 3, midterm: "1.75", final: "1.50", grade: "1.50", remarks: "Passed" },
        { code: "IT 303", title: "Systems Integration & Architecture", units: 3, midterm: "1.50", final: "1.50", grade: "1.50", remarks: "Passed" },
        { code: "IT 304", title: "Database Administration (MySQL 8)", units: 3, midterm: "1.25", final: "1.25", grade: "1.25", remarks: "Passed" },
        { code: "IT 305", title: "Web Systems & Technologies 2", units: 3, midterm: "1.50", final: "1.25", grade: "1.25", remarks: "Passed" },
        { code: "GE 108", title: "Ethics in Computing", units: 3, midterm: "1.75", final: "1.75", grade: "1.75", remarks: "Passed" }
      ]
    },
    {
      semester: "2nd Semester · AY 2025–2026",
      gwa: "1.54",
      standing: "Academic Achiever",
      subjects: [
        { code: "IT 204", title: "Object-Oriented Programming", units: 3, midterm: "1.50", final: "1.25", grade: "1.25", remarks: "Passed" },
        { code: "IT 205", title: "Human-Computer Interaction", units: 3, midterm: "1.50", final: "1.50", grade: "1.50", remarks: "Passed" },
        { code: "IT 206", title: "Data Structures & Algorithms", units: 3, midterm: "1.75", final: "1.75", grade: "1.75", remarks: "Passed" },
        { code: "IT 207", title: "Platform Technologies", units: 3, midterm: "1.75", final: "1.50", grade: "1.50", remarks: "Passed" },
        { code: "GE 105", title: "Purposive Communication", units: 3, midterm: "1.75", final: "1.75", grade: "1.75", remarks: "Passed" }
      ]
    }
  ];

  // Extended physical QCU ID metadata keyed by student_number
  const ID_CARD_EXTRAS = {
    "23-0142": {
      lastName: "DELA CRUZ",
      firstMiddle: "Juan Miguel R.",
      program: "BSCS",
      birthDate: "March 18, 2005",
      address: "42 Quirino Hwy, Brgy. San Bartolome, Quezon City",
      emergencyName: "Elena R. Dela Cruz",
      emergencyPhone: "0917-542-8810",
      validUntil: "August 2028"
    },
    "23-0108": {
      lastName: "SANTOS",
      firstMiddle: "Maria Clara D.",
      program: "BSIT",
      birthDate: "July 24, 2005",
      address: "87 Kalayaan Ave., Brgy. Central, Quezon City",
      emergencyName: "Roberto D. Santos",
      emergencyPhone: "0918-634-2190",
      validUntil: "August 2029"
    },
    "22-0419": {
      lastName: "MENDOZA",
      firstMiddle: "Carlo A.",
      program: "BSA",
      birthDate: "November 02, 2004",
      address: "19 Commonwealth Ave., Brgy. Batasan Hills, Quezon City",
      emergencyName: "Marites A. Mendoza",
      emergencyPhone: "0920-411-7732",
      validUntil: "August 2027"
    },
    "24-0087": {
      lastName: "VILLANUEVA",
      firstMiddle: "Angela T.",
      program: "BSECE",
      birthDate: "January 11, 2006",
      address: "105 Regalado Hwy, Brgy. Fairview, Quezon City",
      emergencyName: "Tomas T. Villanueva",
      emergencyPhone: "0919-882-4501",
      validUntil: "August 2029"
    }
  };

  function createDemoState() {
    return {
      users: [
        {
          id: 1,
          student_number: "23-0142",
          name: "Juan Miguel Dela Cruz",
          email: "juan.delacruz@qcu.edu.ph",
          role: "STUDENT",
          college: "College of Computer Studies",
          year_level: "2nd Year",
          is_student_leader: false,
          organization_name: null,
          avatar_initials: "JD",
          digital_id_qr_payload: "QCU-PORTAL|ID:1|NO:23-0142|ROLE:STUDENT|LEADER:0"
        },
        {
          id: 2,
          student_number: "23-0108",
          name: "Maria Clara Santos",
          email: "maria.santos@qcu.edu.ph",
          role: "STUDENT",
          college: "College of Computer Studies",
          year_level: "3rd Year",
          is_student_leader: true,
          organization_name: "Supreme Student Council",
          avatar_initials: "MS",
          digital_id_qr_payload: "QCU-PORTAL|ID:2|NO:23-0108|ROLE:STUDENT|LEADER:1"
        },
        {
          id: 3,
          student_number: "22-0419",
          name: "Carlo Mendoza",
          email: "carlo.mendoza@qcu.edu.ph",
          role: "STUDENT",
          college: "College of Business and Accountancy",
          year_level: "4th Year",
          is_student_leader: true,
          organization_name: "QCU Falcons Basketball Club",
          avatar_initials: "CM",
          digital_id_qr_payload: "QCU-PORTAL|ID:3|NO:22-0419|ROLE:STUDENT|LEADER:1"
        },
        {
          id: 4,
          student_number: "24-0087",
          name: "Angela Villanueva",
          email: "angela.villanueva@qcu.edu.ph",
          role: "STUDENT",
          college: "College of Engineering",
          year_level: "1st Year",
          is_student_leader: false,
          organization_name: null,
          avatar_initials: "AV",
          digital_id_qr_payload: "QCU-PORTAL|ID:4|NO:24-0087|ROLE:STUDENT|LEADER:0"
        },
        {
          id: 5,
          student_number: null,
          name: "Engr. Carlo Reyes",
          email: "admin.facilities@qcu.edu.ph",
          role: "ADMIN",
          college: "Office of Student Affairs & Campus Facilities",
          year_level: null,
          is_student_leader: false,
          organization_name: "QCU Administration",
          avatar_initials: "CR",
          digital_id_qr_payload: "QCU-PORTAL|ID:5|NO:ADMIN|ROLE:ADMIN|LEADER:0"
        }
      ],
      facilities: [
        {
          id: 1,
          name: "Library Collaborative Room A",
          category: "COLLAB_ROOM",
          location: "Library Building · 2nd Floor",
          description: "A little space for your next big idea. Study, collaborate, and create together.",
          min_capacity: 3,
          max_capacity: 12,
          require_student_leader: false,
          require_attachment: false,
          operating_start: "07:00",
          operating_end: "20:00",
          min_duration_minutes: 30,
          max_duration_minutes: 120,
          cleanup_buffer_minutes: 15,
          min_lead_time_hours: 1,
          max_active_bookings_per_student: 3,
          amenities: ["Air-Conditioned", "High-Speed Campus Wi-Fi", "Power Outlets", "Glass Whiteboard"],
          available_equipment: ["HDMI Adapter", "Whiteboard Markers", "4K Smart TV Screen"],
          is_active: true
        },
        {
          id: 2,
          name: "University Gymnasium",
          category: "GYMNASIUM",
          location: "Sports Complex · Main Campus",
          description: "Bring your community together for sports, organization activities, and campus-wide events.",
          min_capacity: 50,
          max_capacity: 500,
          require_student_leader: true,
          require_attachment: true,
          operating_start: "07:00",
          operating_end: "20:00",
          min_duration_minutes: 60,
          max_duration_minutes: 240,
          cleanup_buffer_minutes: 30,
          min_lead_time_hours: 48,
          max_active_bookings_per_student: 2,
          amenities: ["Covered Hardwood Court", "Bleacher Seating", "Locker Rooms", "Emergency Exits"],
          available_equipment: ["Sound System", "200 Monobloc Chairs", "LED Scoreboard", "Podium", "2 Wireless Mics"],
          is_active: true
        },
        {
          id: 3,
          name: "Main Auditorium",
          category: "AUDITORIUM",
          location: "Academic Building · Ground Floor",
          description: "Set the stage for inspiring talks, performances, and unforgettable university moments.",
          min_capacity: 40,
          max_capacity: 300,
          require_student_leader: true,
          require_attachment: true,
          operating_start: "07:00",
          operating_end: "20:00",
          min_duration_minutes: 60,
          max_duration_minutes: 240,
          cleanup_buffer_minutes: 30,
          min_lead_time_hours: 72,
          max_active_bookings_per_student: 2,
          amenities: ["Padded Theater Seats", "Stage Lighting Rig", "Acoustic Soundproofing", "Backstage Green Room"],
          available_equipment: ["4K Dual Laser Projector", "Stage Podium", "4 Wireless Mics", "Livestream Capture Deck"],
          is_active: true
        }
      ],
      reservations: [
        {
          id: 1,
          reference_code: "RES-2026-0040",
          facility_id: 2,
          facility_name: "University Gymnasium",
          user_id: 3,
          requester_name: "Carlo Mendoza",
          requester_is_student_leader: true,
          requester_organization: "QCU Falcons Basketball Club",
          reservation_date: "2026-12-10",
          start_time: "09:00",
          end_time: "12:00",
          title: "PE Dept. & Falcons Varsity Tryouts",
          purpose: "Official varsity basketball screening and scrimmage for incoming semester.",
          expected_headcount: 120,
          co_attendees: [],
          requested_equipment: ["LED Scoreboard"],
          attachment_name: "Varsity_Tryouts_Endorsement.pdf",
          publish_as_event: false,
          status: "APPROVED",
          admin_remarks: "Approved. Ensure rubber-sole court shoes only.",
          qr_pass_payload: "QCU-PASS|RES-2026-0040|FAC:2|USER:3|2026-12-10"
        },
        {
          id: 2,
          reference_code: "RES-2026-0041",
          facility_id: 2,
          facility_name: "University Gymnasium",
          user_id: 2,
          requester_name: "Maria Clara Santos",
          requester_is_student_leader: true,
          requester_organization: "Supreme Student Council",
          reservation_date: "2026-12-10",
          start_time: "13:00",
          end_time: "16:00",
          title: "SSC 2nd Semester General Assembly",
          purpose: "University-wide student council assembly, budget transparency report, and org fair.",
          expected_headcount: 250,
          co_attendees: [],
          requested_equipment: ["Sound System", "200 Monobloc Chairs", "Podium", "2 Wireless Mics"],
          attachment_name: "SSC_GenAssembly_Endorsement.pdf",
          publish_as_event: true,
          status: "PENDING",
          admin_remarks: null,
          qr_pass_payload: null
        },
        {
          id: 3,
          reference_code: "RES-2026-0042",
          facility_id: 2,
          facility_name: "University Gymnasium",
          user_id: 3,
          requester_name: "Carlo Mendoza",
          requester_is_student_leader: true,
          requester_organization: "QCU Falcons Basketball Club",
          reservation_date: "2026-12-10",
          start_time: "13:00",
          end_time: "16:00",
          title: "Inter-College Basketball Exhibition",
          purpose: "Friendly exhibition match between CCS and CBA student teams.",
          expected_headcount: 180,
          co_attendees: [],
          requested_equipment: ["LED Scoreboard", "Sound System"],
          attachment_name: "Falcons_Exhibition_Endorsement.pdf",
          publish_as_event: false,
          status: "PENDING",
          admin_remarks: null,
          qr_pass_payload: null
        },
        {
          id: 4,
          reference_code: "RES-2026-0045",
          facility_id: 1,
          facility_name: "Library Collaborative Room A",
          user_id: 1,
          requester_name: "Juan Miguel Dela Cruz",
          requester_is_student_leader: false,
          requester_organization: null,
          reservation_date: "2026-12-09",
          start_time: "10:00",
          end_time: "12:00",
          title: "Capstone Sprint Planning & ERD Review",
          purpose: "Group study and architecture review for IT Capstone 2.",
          expected_headcount: 5,
          co_attendees: ["23-0142", "23-0199", "23-0211", "23-0254", "23-0301"],
          requested_equipment: ["HDMI Adapter", "Whiteboard Markers"],
          attachment_name: null,
          publish_as_event: false,
          status: "PENDING",
          admin_remarks: null,
          qr_pass_payload: null
        },
        {
          id: 5,
          reference_code: "RES-2026-0032",
          facility_id: 3,
          facility_name: "Main Auditorium",
          user_id: 2,
          requester_name: "Maria Clara Santos",
          requester_is_student_leader: true,
          requester_organization: "Supreme Student Council",
          reservation_date: "2026-11-28",
          start_time: "09:00",
          end_time: "12:00",
          title: "QCU Leadership & Governance Seminar",
          purpose: "Leadership training workshop for accredited student organization officers.",
          expected_headcount: 220,
          co_attendees: [],
          requested_equipment: ["4K Dual Laser Projector", "Stage Podium", "4 Wireless Mics"],
          attachment_name: "Leadership_Seminar_Endorsement.pdf",
          publish_as_event: true,
          status: "COMPLETED",
          admin_remarks: "Event concluded cleanly.",
          qr_pass_payload: null
        }
      ],
      blackouts: [
        {
          id: 1,
          is_campus_wide: false,
          facility_ids: [2],
          facility_name: "University Gymnasium",
          block_date: "2026-12-12",
          start_time: "18:00",
          end_time: "20:00",
          reason: "Gymnasium Hardwood Floor Refinishing & Maintenance"
        },
        {
          id: 2,
          is_campus_wide: true,
          facility_ids: [],
          facility_name: "All Facilities (Campus-Wide)",
          block_date: "2026-12-25",
          start_time: "07:00",
          end_time: "20:00",
          reason: "University Holiday Closure (Christmas Day)"
        }
      ],
      announcements: [
        {
          id: 1,
          title: "Extended Library Collaborative Room Hours for Finals",
          body: "Library Collaborative Rooms A & B will remain open until 9:00 PM during Finals Week (Dec 7–15). Tap your center Digital ID icon for check-in.",
          category: "URGENT",
          audience_scope: "ALL",
          is_pinned: true,
          publisher_name: "Engr. Carlo Reyes",
          created_at: "2026-12-03 08:00:00"
        },
        {
          id: 2,
          title: "Gymnasium Floor Refinishing Blackout (Dec 12)",
          body: "University Gymnasium is unavailable on Dec 12 from 6:00 PM to 8:00 PM for scheduled court maintenance.",
          category: "ADVISORY",
          audience_scope: "ALL",
          is_pinned: true,
          publisher_name: "Engr. Carlo Reyes",
          created_at: "2026-12-02 14:20:00"
        },
        {
          id: 3,
          title: "Updated Endorsement Guidelines for Student Organizations",
          body: "All Gymnasium and Main Auditorium reservation requests must attach a signed Adviser/OSA endorsement reference at least 48 hours prior.",
          category: "ORG",
          audience_scope: "STUDENT_LEADERS",
          is_pinned: false,
          publisher_name: "Engr. Carlo Reyes",
          created_at: "2026-12-01 09:30:00"
        }
      ],
      events: [
        {
          id: 1,
          title: "QCU Leadership & Governance Seminar",
          description: "Leadership training workshop for accredited student organization officers.",
          event_date: "2026-11-28",
          start_time: "09:00",
          end_time: "12:00",
          location: "Main Auditorium",
          organizer: "Supreme Student Council",
          rsvp_user_ids: [1, 2]
        },
        {
          id: 2,
          title: "CCS Hackathon & Tech Summit 2026",
          description: "24-hour university innovation sprint, UI/UX showcase, and industry talks.",
          event_date: "2026-12-14",
          start_time: "09:00",
          end_time: "18:00",
          location: "Main Auditorium",
          organizer: "College of Computer Studies",
          rsvp_user_ids: [1, 2, 3]
        }
      ],
      audit_logs: [
        { id: 1, actor_name: "Engr. Carlo Reyes", action: "APPROVE", details: "Approved RES-2026-0040 (PE Dept. & Falcons Varsity Tryouts) for University Gymnasium on 2026-12-10.", created_at: "2026-12-01 10:15:00" },
        { id: 2, actor_name: "Engr. Carlo Reyes", action: "BLACKOUT_CREATE", details: "Created maintenance blackout on University Gymnasium (2026-12-12 18:00–20:00).", created_at: "2026-12-01 11:00:00" }
      ]
    };
  }

  return { CLASS_SCHEDULE, STUDENT_GRADES, ID_CARD_EXTRAS, createDemoState };
})();
