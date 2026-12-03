/**
 * QCU-Portal SPA Controller (Student & Admin POVs)
 * Frosted glass editorial UI, zero fictional images, bottom glass dock with center Digital ID.
 */
(() => {
  const api = window.QcuApi;
  const qr = window.QcuQr;
  const { CLASS_SCHEDULE, STUDENT_GRADES, ID_CARD_EXTRAS } = window.QcuData;

  const ICONS = {
    home: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none"><path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    building: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none"><path d="M3 21h18M5 21V7l7-4 7 4v14M9 9h2m2 0h2M9 13h2m2 0h2M9 17h6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    idCard: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="18" height="14" rx="3" stroke="currentColor" stroke-width="2"/><circle cx="9" cy="11" r="2" stroke="currentColor" stroke-width="1.8"/><path d="M6.5 15.5c.6-1.4 1.5-2 2.5-2s1.9.6 2.5 2M14.5 10h4M14.5 13.5h3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    megaphone: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none"><path d="M3 11v2a2 2 0 0 0 2 2h2l4 5V4L7 9H5a2 2 0 0 0-2 2Zm14-4a5 5 0 0 1 0 10" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    award: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="8.5" r="5" stroke="currentColor" stroke-width="2"/><path d="M8.5 13.2L7 21l5-2.5L17 21l-1.5-7.8" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    shield: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none"><path d="M12 2L4 6v6c0 5.2 3.4 9.8 8 11 4.6-1.2 8-5.8 8-11V6l-8-4Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    users: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none"><circle cx="9" cy="8" r="3.5" stroke="currentColor" stroke-width="2"/><path d="M2.5 19.5c.6-3 3.2-4.5 6.5-4.5s5.9 1.5 6.5 4.5M16 7.5a3 3 0 0 1 0 6M21.5 19.5c-.4-2.2-1.8-3.6-4-4.2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    switchIcon: '<svg width="23" height="23" viewBox="0 0 24 24" fill="none"><path d="M16 3l4 4-4 4M20 7H8a4 4 0 0 0-4 4M8 21l-4-4 4-4M4 17h12a4 4 0 0 0 4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    arrowRight: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    arrowUpRight: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M7 17L17 7M9 7h8v8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    alert: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 3L2 20h20L12 3Zm0 7v4m0 3h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    lock: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none"><rect x="4" y="11" width="16" height="10" rx="2" stroke="currentColor" stroke-width="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4" stroke="currentColor" stroke-width="2"/></svg>',
    pin: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10Z" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="11" r="2" stroke="currentColor" stroke-width="2"/></svg>',
    clock: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2"/><path d="M12 7v5l3 2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    calendar: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="18" height="16" rx="2" stroke="currentColor" stroke-width="2"/><path d="M16 3v4M8 3v4M3 10h18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    book: '<svg width="42" height="42" viewBox="0 0 24 24" fill="none"><path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H12v16H4.5A2.5 2.5 0 0 0 2 21V5.5ZM22 5.5A2.5 2.5 0 0 0 19.5 3H12v16h7.5a2.5 2.5 0 0 1 2.5 2V5.5Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
    dumbbell: '<svg width="42" height="42" viewBox="0 0 24 24" fill="none"><path d="M6.5 6.5l11 11M21 21l-1-1M3 3l1 1M18 22l4-4M2 6l4-4M3 10l7-7M14 21l7-7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    stage: '<svg width="42" height="42" viewBox="0 0 24 24" fill="none"><path d="M4 4c3 3 5 4 8 4s5-1 8-4M4 4v8c2 0 4-1 5-3M20 4v8c-2 0-4-1-5-3M6 19v-2a2 2 0 0 1 4 0v2M14 19v-2a2 2 0 0 1 4 0v2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };

  const state = {
    user: null,
    accounts: [],
    activeTab: "dashboard",
    scheduleDay: "Mon",
    calYear: 2026,
    calMonth: 11,
    calSelectedDate: "2026-12-10",
    gradeSemIdx: 0,
    selectedFacilityId: 1,
    facilitySubTab: "all", // "all" | "mine"
    bookingDate: "2026-12-10",
    selectedStart: "09:00",
    selectedEnd: "10:00",
    idCardSide: "front", // "front" | "back" | "qr"
    adminConfigFacilityId: 2,
    facilities: [],
    availability: null,
    reservations: [],
    blackouts: [],
    announcements: [],
    events: [],
    students: [],
    auditLogs: [],
  };

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function toast(msg, type = "success") {
    const box = document.getElementById("toast-container");
    const el = document.createElement("div");
    el.className = `toast ${type}`;
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => el.remove(), 4200);
  }

  function openModal(title, html) {
    const overlay = document.getElementById("modal-overlay");
    document.getElementById("modal-body").innerHTML = `
      ${title ? `<h2 id="modal-title" class="section-title" style="margin-bottom:14px;">${esc(title)}</h2>` : `<h2 id="modal-title" class="hidden">Modal</h2>`}
      ${html}
    `;
    overlay.classList.remove("hidden");
    document.body.classList.add("modal-open");
    document.getElementById("modal-dialog").scrollTop = 0;
  }

  function closeModal() {
    document.getElementById("modal-overlay").classList.add("hidden");
    document.body.classList.remove("modal-open");
  }

  function statusBadge(status) {
    const map = {
      APPROVED: ["badge-green", "Approved"],
      PENDING: ["badge-yellow", "Pending"],
      REJECTED: ["badge-red", "Rejected"],
      CANCELLED: ["badge-frost", "Cancelled"],
      COMPLETED: ["badge-blue", "Completed"],
      URGENT: ["badge-red", "Urgent"],
      ADVISORY: ["badge-blue", "Advisory"],
      ORG: ["badge-yellow", "Org"],
      ACADEMIC: ["badge-blue", "Academic"],
    };
    const [cls, lbl] = map[status] || ["badge-frost", status];
    return `<span class="badge ${cls}">${esc(lbl)}</span>`;
  }

  function formatHourLabel(hhmm) {
    const [h, m] = String(hhmm).split(":").map(Number);
    const suffix = h >= 12 ? "PM" : "AM";
    const h12 = h % 12 || 12;
    return `${h12}:${String(m || 0).padStart(2, "0")} ${suffix}`;
  }

  async function refreshData() {
    const [accounts, user, facilities, reservations, blackouts, announcements, events] = await Promise.all([
      api.getDemoAccounts(),
      api.getCurrentUser(),
      api.getFacilities(),
      api.getReservations(),
      api.getBlackouts(),
      api.getAnnouncements(),
      api.getEvents(),
    ]);

    state.accounts = accounts;
    state.user = user;
    state.facilities = facilities;
    state.reservations = reservations;
    state.blackouts = blackouts;
    state.announcements = announcements;
    state.events = events;

    if (!state.facilities.some((f) => f.id === state.selectedFacilityId) && state.facilities.length) {
      state.selectedFacilityId = state.facilities[0].id;
    }
    state.availability = await api.getAvailability(state.selectedFacilityId, state.bookingDate);

    if (user.role === "ADMIN") {
      const [students, logs] = await Promise.all([api.getStudents(), api.getAuditLogs()]);
      state.students = students;
      state.auditLogs = logs;
      if (!["admin-overview", "admin-approvals", "admin-announcements", "admin-students"].includes(state.activeTab)) {
        state.activeTab = "admin-overview";
      }
    } else if (!["dashboard", "facilities", "announcements", "grades"].includes(state.activeTab)) {
      state.activeTab = "dashboard";
    }
  }

  // =========================================================================
  // Physical-Inspired QCU Student ID Modal (Front / Back / QR Pass)
  // =========================================================================
  function getQcuIdDetails(u) {
    const stuNo = u.student_number || "23-0108";
    const extra = ID_CARD_EXTRAS[stuNo];
    if (extra) return { stuNo, ...extra };
    const parts = String(u.name || "Student").trim().split(/\s+/);
    const last = parts.length > 1 ? parts[parts.length - 1].toUpperCase() : parts[0].toUpperCase();
    const first = parts.length > 1 ? parts.slice(0, -1).join(" ") : "";
    return {
      stuNo,
      lastName: last,
      firstMiddle: first,
      program: "BSIT",
      birthDate: "July 24, 2005",
      address: "673 Quirino Hwy, Novaliches, Quezon City",
      emergencyName: "Parent / Guardian",
      emergencyPhone: "0917-000-0000",
      validUntil: "August 2029",
    };
  }

  function showDigitalIdModal() {
    const u = state.user;
    if (!u) return;
    const d = getQcuIdDetails(u);

    const qcuSealImg = `<img src="/QCU%20LOGO/images.jpg" alt="QCU Seal" class="qcu-id-seal-img" />`;
    const qcSealSvg = `<svg width="28" height="28" viewBox="0 0 32 32" fill="none"><polygon points="16,3 29,27 3,27" stroke="#3b6fc4" stroke-width="1.8" fill="#eff6ff"/><path d="M16 12v10M13 22h6" stroke="#1d4ed8" stroke-width="1.8" stroke-linecap="round"/></svg>`;
    const portraitSvg = `<svg width="70" height="70" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="8.5" r="4" fill="#64748b"/><path d="M4.5 20.5c1-4 3.8-6 7.5-6s6.5 2 7.5 6" fill="#64748b"/></svg>`;
    const sigSvg = `<svg width="78" height="28" viewBox="0 0 90 32" fill="none"><path d="M12 24C18 10 28 6 24 22c-2 8 10-14 18-12 6 1-6 14 2 14 7 0 18-10 30-10" stroke="#0f172a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

    const frontHtml = `
      <div class="qcu-id-card">
        <div class="qcu-id-watermark">
          <svg width="110" height="160" viewBox="0 0 60 90" fill="#1e3a8a"><rect x="26" y="10" width="8" height="72"/><rect x="14" y="25" width="6" height="57"/><rect x="40" y="25" width="6" height="57"/></svg>
        </div>
        <div class="qcu-id-front-head">
          <div class="qcu-id-head-left">
            <div class="qcu-id-seals">${qcuSealImg}${qcSealSvg}</div>
            <div>
              <div class="qcu-id-uni-title">QUEZON CITY UNIVERSITY</div>
              <div class="qcu-id-uni-addr">673 Quirino Highway, San Bartolome, Novaliches, Quezon City</div>
            </div>
          </div>
          ${u.is_student_leader ? `<span class="badge badge-yellow">Leader</span>` : ""}
        </div>
        <div class="qcu-id-front-body">
          <div class="qcu-id-photo-col">
            <div class="qcu-id-photo-box" aria-label="Student Portrait Placeholder">
              ${portraitSvg}
              <span style="font-size:11px;font-weight:800;margin-top:2px;color:#334155;">${esc(u.avatar_initials)}</span>
            </div>
            <div class="qcu-id-studno">${esc(d.stuNo)}</div>
          </div>
          <div class="qcu-id-info-col">
            <div class="qcu-id-sig">${sigSvg}</div>
            <div class="qcu-id-fullname">
              ${esc(d.lastName)},
              <small>${esc(d.firstMiddle)}</small>
            </div>
            <div style="font-size:11.5px;color:#475569;margin-top:6px;">${esc(u.college || "Quezon City University")}</div>
            ${u.year_level ? `<div style="font-size:11px;color:#64748b;margin-top:2px;">${esc(u.year_level)}${u.organization_name ? " · " + esc(u.organization_name) : ""}</div>` : ""}
          </div>
        </div>
        <div class="qcu-id-program-band">${esc(d.program)}</div>
      </div>
    `;

    const backHtml = `
      <div class="qcu-id-card">
        <div class="qcu-id-back-body">
          <div>
            <div><span class="qcu-id-back-label">Date of Birth:</span> ${esc(d.birthDate)}</div>
            <div style="margin-top:2px;"><span class="qcu-id-back-label">Address:</span> ${esc(d.address)}</div>
            <div style="margin-top:6px;font-weight:800;">IN CASE OF EMERGENCY, PLEASE NOTIFY</div>
            <div><span class="qcu-id-back-label">Name:</span> ${esc(d.emergencyName)}</div>
            <div><span class="qcu-id-back-label">Phone No.:</span> ${esc(d.emergencyPhone)}</div>

            <div class="qcu-id-important">
              <h4>IMPORTANT</h4>
              <ul>
                <li>The ID holder is a bona fide QCU student.</li>
                <li>This ID is non-transferable and invalid if altered.</li>
                <li>Wear conspicuously at all times inside campus.</li>
                <li>If lost, return to OSAS Division (Tel: 8806-3165).</li>
              </ul>
            </div>
          </div>

          <div class="qcu-id-back-right">
            <div class="qcu-id-signatory">
              <div style="font-weight:800;font-size:10.5px;">MERLY P. DELA CRUZ</div>
              <div style="font-size:9px;color:#475569;">Director, Student Affairs and Services Division</div>
            </div>

            <div class="qcu-id-back-footer">
              <div class="qcu-ched-stamp">QCU · CHED UNIFAST</div>
              <div style="text-align:center;">
                <div style="font-size:9px;font-weight:700;margin-bottom:3px;">Valid Until: ${esc(d.validUntil)}</div>
                ${qr.renderBarcodeSvg(d.stuNo, 148, 30)}
                <div style="font-size:10px;font-weight:700;letter-spacing:0.08em;margin-top:2px;">${esc(d.stuNo)}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    const activeView = state.idCardSide === "back" ? backHtml : frontHtml;

    openModal(
      null,
      `
      <div class="id-tabs-bar">
        <button type="button" class="day-pill ${state.idCardSide !== "back" ? "active" : ""}" data-id-side="front">Front ID</button>
        <button type="button" class="day-pill ${state.idCardSide === "back" ? "active" : ""}" data-id-side="back">Back ID</button>
      </div>
      ${activeView}
      `
    );

    document.querySelectorAll("[data-id-side]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.idCardSide = btn.dataset.idSide;
        showDigitalIdModal();
      });
    });
  }

  function showReservationQrModal(resId) {
    const r = state.reservations.find((x) => x.id === Number(resId));
    if (!r) return;
    openModal(
      "Approved Facility Booking Pass",
      `
      <div class="digital-id-card">
        <div class="id-card-top">
          <span class="id-uni">QCU FACILITY ENTRY PASS</span>
          <span class="badge badge-yellow">${esc(r.reference_code)}</span>
        </div>
        <div class="id-body">
          <div>
            <div style="font-size:18px;font-weight:800;">${esc(r.facility_name)}</div>
            <div style="font-size:13px;opacity:0.9;margin-top:4px;">${esc(r.title)}</div>
            <div style="font-size:12px;opacity:0.82;margin-top:6px;">${esc(r.reservation_date)} · ${esc(r.start_time)} – ${esc(r.end_time)}</div>
            <div style="font-size:12px;opacity:0.82;margin-top:4px;">Expected Headcount: ${r.expected_headcount} pax</div>
          </div>
          <div class="id-qr-wrap">
            ${qr.renderQrSvg(r.qr_pass_payload || r.reference_code, 128)}
          </div>
        </div>
      </div>
      `
    );
  }

  // =========================================================================
  // Reference-Matched Reserve Modal (2nd Uploaded Screenshot)
  // =========================================================================
  async function openReserveModal(facilityId) {
    const fac = state.facilities.find((f) => f.id === Number(facilityId));
    if (!fac) return;
    const maxHours = Math.round(fac.max_duration_minutes / 60);
    const avail = await api.getAvailability(fac.id, state.bookingDate);
    const eqChecks = (fac.available_equipment || [])
      .map(
        (eq) => `<label class="chip-check"><input type="checkbox" name="equipment" value="${esc(eq)}" /> ${esc(eq)}</label>`
      )
      .join("");

    const quickSlots = (avail.slots || [])
      .filter((s) => !["BOOKED", "BUFFER", "BLACKOUT"].includes(s.status))
      .slice(0, 6)
      .map(
        (s) => `
        <button type="button" class="day-pill ${s.status === "PENDING" ? "" : ""}" data-pick-slot="${s.start_time}|${s.end_time}" style="${s.status === "PENDING" ? "border-color:rgba(245,158,11,0.5);" : ""}">
          ${esc(formatHourLabel(s.start_time))}
        </button>`
      )
      .join("");

    openModal(
      null,
      `
      <div class="hero-eyebrow" style="margin-bottom:4px;">A SPACE FOR YOUR NEXT BIG IDEA</div>
      <h2 id="modal-title" class="section-title" style="font-size:24px;margin-bottom:6px;">Reserve ${esc(fac.name)}</h2>
      <p class="row-sub" style="margin:0 0 18px;">
        All bookings are subject to admin approval. Max ${maxHours} hours · Up to ${fac.max_capacity} attendees.
      </p>

      <form id="modal-reserve-form" class="form-stack">
        <div class="field">
          <label for="m-title">What are you planning?</label>
          <input id="m-title" class="input-frost" required placeholder="e.g. Capstone project discussion" />
        </div>

        <div class="field-row">
          <div class="field">
            <label for="m-date">Date</label>
            <input id="m-date" type="date" class="input-frost" value="${esc(state.bookingDate)}" required />
          </div>
          <div class="field">
            <label for="m-headcount">Expected attendees</label>
            <input id="m-headcount" type="number" class="input-frost" min="${fac.min_capacity}" max="${fac.max_capacity}" value="${fac.min_capacity}" required />
          </div>
        </div>

        <div class="field-row">
          <div class="field">
            <label for="m-start">Start time</label>
            <input id="m-start" type="time" class="input-frost" value="${esc(state.selectedStart)}" required />
          </div>
          <div class="field">
            <label for="m-end">End time</label>
            <input id="m-end" type="time" class="input-frost" value="${esc(state.selectedEnd)}" required />
          </div>
        </div>

        ${
          quickSlots
            ? `<div class="field">
                 <label>Open time slots (${esc(state.bookingDate)})</label>
                 <div class="day-pills" style="margin-bottom:0;">${quickSlots}</div>
               </div>`
            : ""
        }

        <div class="field">
          <label for="m-purpose">Purpose</label>
          <textarea id="m-purpose" class="textarea-frost" required placeholder="Tell us a little about your activity..."></textarea>
        </div>

        ${
          fac.require_attachment
            ? `<div class="field">
                 <label for="m-attachment">Adviser endorsement reference (Required)</label>
                 <input id="m-attachment" class="input-frost" value="Adviser_Endorsement_2026.pdf" required />
               </div>
               <div class="field">
                 <label>Equipment add-ons</label>
                 <div class="chip-group">${eqChecks}</div>
               </div>
               <label class="chip-check" style="width:fit-content;">
                 <input type="checkbox" id="m-pub-event" /> Auto-publish to Campus Events Board on approval
               </label>`
            : `<div class="field">
                 <label for="m-co">Co-attendees (student numbers)</label>
                 <input id="m-co" class="input-frost" placeholder="23-0143, 23-0144..." />
               </div>`
        }

        <div class="info-note-frost">
          ${ICONS.alert}
          <span>Pending requests may overlap. The slot is only secured after approval.</span>
        </div>

        <button type="submit" class="btn-pill btn-hero fac-reserve-btn">
          Submit reservation ${ICONS.arrowRight}
        </button>
      </form>
      `
    );

    document.querySelectorAll("[data-pick-slot]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [s, e] = btn.dataset.pickSlot.split("|");
        document.getElementById("m-start").value = s;
        document.getElementById("m-end").value = e;
        state.selectedStart = s;
        state.selectedEnd = e;
      });
    });

    document.getElementById("modal-reserve-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const equipment = [...document.querySelectorAll('#modal-reserve-form input[name="equipment"]:checked')].map((el) => el.value);
        const coRaw = document.getElementById("m-co")?.value || "";
        const coAttendees = coRaw
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);

        const created = await api.createReservation({
          facility_id: fac.id,
          reservation_date: document.getElementById("m-date").value,
          start_time: document.getElementById("m-start").value,
          end_time: document.getElementById("m-end").value,
          title: document.getElementById("m-title").value.trim(),
          purpose: document.getElementById("m-purpose").value.trim(),
          expected_headcount: Number(document.getElementById("m-headcount").value),
          co_attendees: coAttendees,
          requested_equipment: equipment,
          attachment_name: document.getElementById("m-attachment")?.value.trim() || null,
          publish_as_event: Boolean(document.getElementById("m-pub-event")?.checked),
        });

        state.bookingDate = document.getElementById("m-date").value;
        closeModal();
        await refreshData();
        state.facilitySubTab = "mine";
        render();
        toast(
          created.has_conflict
            ? `Submitted (${created.reference_code}) — competing pending slot flagged for Admin.`
            : `Reservation ${created.reference_code} submitted for Admin approval.`
        );
      } catch (err) {
        toast(err.message, "error");
      }
    });
  }

  function showPovSwitcherModal() {
    const regularStudent = state.accounts.find((a) => a.role === "STUDENT" && !a.is_student_leader);
    const leaderStudent = state.accounts.find((a) => a.role === "STUDENT" && a.is_student_leader);
    const adminAccount = state.accounts.find((a) => a.role === "ADMIN");
    const demoAccounts = [regularStudent, leaderStudent, adminAccount].filter(Boolean);

    const rows = demoAccounts
      .map((a) => {
        const isCurrent = a.id === state.user.id;
        const badge =
          a.role === "ADMIN"
            ? `<span class="badge badge-red">Admin POV</span>`
            : a.is_student_leader
            ? `<span class="badge badge-yellow">Student Leader</span>`
            : `<span class="badge badge-blue">Regular Student</span>`;

        return `
        <div class="hairline-row">
          <div class="row-main">
            <div class="row-title">${esc(a.name)} ${a.student_number ? `(${esc(a.student_number)})` : ""}</div>
            <div class="row-sub">${esc(a.organization_name || a.college || "Student")}</div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            ${badge}
            <button type="button" class="btn-pill btn-sm ${isCurrent ? "btn-hero" : "btn-frost"}" data-switch-user="${a.id}">
              ${isCurrent ? "Active" : "Switch"}
            </button>
          </div>
        </div>`;
      })
      .join("");

    openModal(
      "Switch Portal POV (Hackathon Demo)",
      `
      <p class="row-sub" style="margin-top:0;margin-bottom:12px;">
        Test Regular Student vs. Verified Student Leader facility gating, or switch to Portal Admin.
      </p>
      <div class="hairline-list">${rows}</div>
      <div style="margin-top:18px;display:flex;justify-content:flex-end;">
        <button type="button" class="btn-pill btn-danger-soft btn-sm" id="modal-reset-demo">↻ Reset Demo Data</button>
      </div>
      `
    );

    document.querySelectorAll("[data-switch-user]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        try {
          await api.demoSwitch(Number(btn.dataset.switchUser));
          closeModal();
          await refreshData();
          render();
          toast(`Switched to ${state.user.name} (${state.user.role})`);
        } catch (err) {
          toast(err.message, "error");
        }
      });
    });

    const resetBtn = document.getElementById("modal-reset-demo");
    if (resetBtn) {
      resetBtn.addEventListener("click", async () => {
        try {
          if (state.user.role !== "ADMIN") {
            await api.demoSwitch(5);
          }
          await api.resetDemo();
          closeModal();
          await refreshData();
          render();
          toast("Demo data restored cleanly.");
        } catch (err) {
          toast(err.message, "error");
        }
      });
    }
  }

  function showRejectModal(resId) {
    openModal(
      "Reject Facility Reservation",
      `
      <form id="reject-form" class="form-stack">
        <div class="field">
          <label for="reject-reason">Mandatory Rejection Reason</label>
          <textarea id="reject-reason" class="textarea-frost" required placeholder="e.g., Overlapping university event or missing adviser signature"></textarea>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:10px;">
          <button type="button" class="btn-pill btn-frost" id="cancel-reject">Cancel</button>
          <button type="submit" class="btn-pill btn-danger-soft">Confirm Reject</button>
        </div>
      </form>
      `
    );
    document.getElementById("cancel-reject").addEventListener("click", closeModal);
    document.getElementById("reject-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const reason = document.getElementById("reject-reason").value.trim();
        await api.reviewReservation(resId, "REJECT", reason);
        closeModal();
        await refreshData();
        render();
        toast("Reservation rejected.");
      } catch (err) {
        toast(err.message, "error");
      }
    });
  }

  function showFeedbackModal(resId) {
    const r = state.reservations.find((x) => x.id === Number(resId));
    openModal(
      "Send Feedback / Missing Requirement",
      `
      <p class="row-sub" style="margin-top:0;margin-bottom:12px;">
        Notify the student about a missing requirement or needed update while keeping the request <strong>Pending</strong>.
      </p>
      <form id="feedback-form" class="form-stack">
        <div class="field">
          <label for="feedback-msg">Feedback for ${esc(r?.requester_name || "Student")}</label>
          <textarea id="feedback-msg" class="textarea-frost" required placeholder="e.g., Missing signed Adviser Endorsement PDF. Please submit before approval.">${esc(r?.admin_remarks || "")}</textarea>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:10px;">
          <button type="button" class="btn-pill btn-frost" id="cancel-feedback">Cancel</button>
          <button type="submit" class="btn-pill btn-hero">Send Feedback</button>
        </div>
      </form>
      `
    );
    document.getElementById("cancel-feedback").addEventListener("click", closeModal);
    document.getElementById("feedback-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const msg = document.getElementById("feedback-msg").value.trim();
        await api.reviewReservation(resId, "FEEDBACK", msg);
        closeModal();
        await refreshData();
        render();
        toast("Feedback sent to student.");
      } catch (err) {
        toast(err.message, "error");
      }
    });
  }

  // =========================================================================
  // Calendar Helpers
  // =========================================================================
  function getCalendarEventsForDate(isoDate) {
    const items = [];
    for (const r of state.reservations) {
      if (r.reservation_date === isoDate && r.status !== "REJECTED" && r.status !== "CANCELLED") {
        items.push({ kind: r.status === "APPROVED" ? "blue" : "yellow", title: `${r.facility_name} (${r.status})`, time: `${r.start_time}–${r.end_time}`, sub: r.title });
      }
    }
    for (const ev of state.events) {
      if (ev.event_date === isoDate) {
        items.push({ kind: "blue", title: ev.title, time: `${ev.start_time}–${ev.end_time}`, sub: ev.location });
      }
    }
    for (const blk of state.blackouts) {
      if (blk.block_date === isoDate) {
        items.push({ kind: "red", title: `Blackout: ${blk.facility_name}`, time: `${blk.start_time}–${blk.end_time}`, sub: blk.reason });
      }
    }
    return items;
  }

  // =========================================================================
  // Topbar & Floating Bottom Dock
  // =========================================================================
  function renderChrome() {
    const u = state.user;
    const isAdmin = u.role === "ADMIN";
    document.getElementById("pov-subtitle").textContent = isAdmin ? "Admin Control POV" : "Student Portal POV";

    const modeBadge =
      api.getMode() === "live"
        ? `<span class="badge badge-green hide-mobile">Live MySQL</span>`
        : `<span class="badge badge-yellow hide-mobile">Demo Mode</span>`;

    const roleBadge = isAdmin
      ? `<span class="badge badge-red">Admin</span>`
      : u.is_student_leader
      ? `<span class="badge badge-yellow">Leader</span>`
      : `<span class="badge badge-blue">Student</span>`;

    document.getElementById("topbar-actions").innerHTML = `
      ${modeBadge}
      ${roleBadge}
      <button type="button" class="btn-pill btn-frost btn-sm" id="topbar-switch-btn">
        ${esc(u.name.split(" ")[0])} ▾
      </button>
    `;
    document.getElementById("topbar-switch-btn").addEventListener("click", showPovSwitcherModal);

    const dock = document.getElementById("bottom-dock");
    if (isAdmin) {
      dock.innerHTML = `
        <button type="button" class="dock-btn ${state.activeTab === "admin-overview" ? "active" : ""}" data-tab="admin-overview">
          ${ICONS.home}<span>Overview</span>
        </button>
        <button type="button" class="dock-btn ${state.activeTab === "admin-approvals" ? "active" : ""}" data-tab="admin-approvals">
          ${ICONS.shield}<span>Approvals</span>
        </button>
        <button type="button" class="dock-center-btn" id="dock-center-action" aria-label="Switch POV">
          ${ICONS.switchIcon}
          <span class="dock-center-label">POV</span>
        </button>
        <button type="button" class="dock-btn ${state.activeTab === "admin-announcements" ? "active" : ""}" data-tab="admin-announcements">
          ${ICONS.megaphone}<span>Advisories</span>
        </button>
        <button type="button" class="dock-btn ${state.activeTab === "admin-students" ? "active" : ""}" data-tab="admin-students">
          ${ICONS.users}<span>Students</span>
        </button>
      `;
    } else {
      dock.innerHTML = `
        <button type="button" class="dock-btn ${state.activeTab === "dashboard" ? "active" : ""}" data-tab="dashboard">
          ${ICONS.home}<span>Dashboard</span>
        </button>
        <button type="button" class="dock-btn ${state.activeTab === "facilities" ? "active" : ""}" data-tab="facilities">
          ${ICONS.building}<span>Facilities</span>
        </button>
        <button type="button" class="dock-center-btn" id="dock-center-action" aria-label="Open Digital Student ID">
          ${ICONS.idCard}
          <span class="dock-center-label">ID</span>
        </button>
        <button type="button" class="dock-btn ${state.activeTab === "announcements" ? "active" : ""}" data-tab="announcements">
          ${ICONS.megaphone}<span>Events</span>
        </button>
        <button type="button" class="dock-btn ${state.activeTab === "grades" ? "active" : ""}" data-tab="grades">
          ${ICONS.award}<span>Grades</span>
        </button>
      `;
    }

    dock.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeTab = btn.dataset.tab;
        render();
      });
    });

    document.getElementById("dock-center-action").addEventListener("click", () => {
      if (isAdmin) {
        showPovSwitcherModal();
      } else {
        state.idCardSide = "front";
        showDigitalIdModal();
      }
    });
  }

  // =========================================================================
  // Student Views
  // =========================================================================
  function renderStudentDashboard(root) {
    const u = state.user;
    const activeBookings = state.reservations.filter((r) => ["PENDING", "APPROVED"].includes(r.status)).length;
    const classesToday = (CLASS_SCHEDULE[state.scheduleDay] || []).length;
    const curGrades = STUDENT_GRADES[0];

    const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const dayPillsHtml = days
      .map((d) => `<button type="button" class="day-pill ${state.scheduleDay === d ? "active" : ""}" data-sched-day="${d}">${d}</button>`)
      .join("");

    const schedList = (CLASS_SCHEDULE[state.scheduleDay] || [])
      .map(
        (c) => `
      <div class="hairline-row">
        <div class="sched-row-inner">
          <span class="schedule-time">${esc(c.start)} – ${esc(c.end)}</span>
          <div class="row-main">
            <span class="row-title">${esc(c.code)} · ${esc(c.title)}</span>
            <span class="row-sub">${esc(c.room)} · ${esc(c.instructor)}</span>
          </div>
        </div>
        <span class="badge badge-blue">${c.units ? `${c.units}u` : "Org"}</span>
      </div>`
      )
      .join("");

    const year = state.calYear;
    const month = state.calMonth;
    const firstDow = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const monthLabel = new Date(year, month, 1).toLocaleString("en-US", { month: "long", year: "numeric" });

    let calCells = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => `<div class="cal-dow">${d}</div>`).join("");
    for (let i = 0; i < firstDow; i++) {
      calCells += `<div class="cal-day empty"></div>`;
    }
    for (let day = 1; day <= totalDays; day++) {
      const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      const evs = getCalendarEventsForDate(iso);
      const dots = [...new Set(evs.map((e) => e.kind))]
        .slice(0, 3)
        .map((k) => `<span class="cal-dot ${k}"></span>`)
        .join("");
      calCells += `
        <button type="button" class="cal-day ${state.calSelectedDate === iso ? "selected" : ""}" data-cal-date="${iso}">
          <span>${day}</span>
          <span class="cal-dots">${dots}</span>
        </button>`;
    }

    const selectedDayItems = getCalendarEventsForDate(state.calSelectedDate);
    const calDetailHtml = selectedDayItems.length
      ? selectedDayItems
          .map(
            (i) => `
        <div class="hairline-row" style="padding:10px 2px;">
          <div class="row-main">
            <span class="row-title">${esc(i.title)}</span>
            <span class="row-sub">${esc(i.time)} · ${esc(i.sub)}</span>
          </div>
          <span class="cal-dot ${i.kind}" style="width:9px;height:9px;"></span>
        </div>`
          )
          .join("")
      : `<p class="row-sub" style="margin:6px 0 0;">No bookings or campus events scheduled on ${esc(state.calSelectedDate)}.</p>`;

    const pinnedHtml = state.announcements
      .slice(0, 3)
      .map(
        (a) => `
      <div class="hairline-row">
        <div class="row-main">
          <span class="row-title">${esc(a.title)}</span>
          <span class="row-sub">${esc(a.body)}</span>
        </div>
        ${statusBadge(a.category)}
      </div>`
      )
      .join("");

    root.innerHTML = `
      <section class="hero-stage">
        <div class="hero-content">
          <div>
            <div class="hero-eyebrow">${esc(u.college || "Quezon City University")}${u.is_student_leader ? " · Verified Student Leader" : ""}</div>
            <h1 class="hero-title">${esc(u.name.split(" ")[0])} <span class="light-phrase">&amp; Campus Hub</span></h1>
            <p class="hero-subtitle">Your centralized class schedule, campus calendar, facility reservations, and academic standing in one frosted workspace.</p>
            <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:18px;">
              <button type="button" class="btn-pill btn-hero" id="hero-book-btn">
                Reserve a Facility <span class="btn-arrow">${ICONS.arrowRight}</span>
              </button>
              <button type="button" class="btn-pill btn-frost" id="hero-id-btn">Show Digital ID</button>
            </div>
          </div>
          <div class="stat-strip">
            <div class="stat-inline">
              <span class="stat-num is-blue">${String(activeBookings).padStart(2, "0")}</span>
              <span class="stat-lbl">Active Bookings</span>
            </div>
            <div class="stat-inline">
              <span class="stat-num is-yellow">${String(classesToday).padStart(2, "0")}</span>
              <span class="stat-lbl">${esc(state.scheduleDay)} Classes</span>
            </div>
            <div class="stat-inline">
              <span class="stat-num">${esc(curGrades.gwa)}</span>
              <span class="stat-lbl">Current GWA</span>
            </div>
          </div>
        </div>
      </section>

      <section class="grid-2">
        <div class="glass-panel">
          <div class="section-head">
            <h2 class="section-title">Class Schedule</h2>
            <span class="section-meta">1st Sem · AY 2026–2027</span>
          </div>
          <div class="day-pills">${dayPillsHtml}</div>
          <div class="hairline-list">${schedList || '<p class="row-sub">No classes scheduled.</p>'}</div>
        </div>

        <div class="glass-panel frost-bright">
          <div class="section-head">
            <h2 class="section-title">Campus Calendar</h2>
            <div style="display:flex;align-items:center;gap:8px;">
              <button type="button" class="btn-pill btn-frost btn-sm" id="cal-prev">&lsaquo;</button>
              <span class="section-meta">${esc(monthLabel)}</span>
              <button type="button" class="btn-pill btn-frost btn-sm" id="cal-next">&rsaquo;</button>
            </div>
          </div>
          <div class="calendar-grid">${calCells}</div>
          <div class="cal-day-detail">
            <span class="section-meta">Schedule for ${esc(state.calSelectedDate)}</span>
            <div class="hairline-list">${calDetailHtml}</div>
          </div>
        </div>
      </section>

      <section class="glass-panel" style="margin-top:22px;">
        <div class="section-head">
          <h2 class="section-title">Campus Advisories &amp; Updates</h2>
          <button type="button" class="btn-pill btn-frost btn-sm" id="dash-see-events">View All Events</button>
        </div>
        <div class="hairline-list">${pinnedHtml}</div>
      </section>
    `;

    document.getElementById("hero-book-btn").addEventListener("click", () => {
      state.activeTab = "facilities";
      render();
    });
    document.getElementById("hero-id-btn").addEventListener("click", () => {
      state.idCardSide = "front";
      showDigitalIdModal();
    });
    document.getElementById("dash-see-events").addEventListener("click", () => {
      state.activeTab = "announcements";
      render();
    });

    root.querySelectorAll("[data-sched-day]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.scheduleDay = btn.dataset.schedDay;
        render();
      });
    });

    root.querySelectorAll("[data-cal-date]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.calSelectedDate = btn.dataset.calDate;
        render();
      });
    });

    document.getElementById("cal-prev").addEventListener("click", () => {
      state.calMonth--;
      if (state.calMonth < 0) {
        state.calMonth = 11;
        state.calYear--;
      }
      render();
    });
    document.getElementById("cal-next").addEventListener("click", () => {
      state.calMonth++;
      if (state.calMonth > 11) {
        state.calMonth = 0;
        state.calYear++;
      }
      render();
    });
  }

  // Reference-Matched 3-Column Facility Reservation Catalog
  function renderStudentFacilities(root) {
    const u = state.user;

    const cardsHtml = state.facilities
      .map((f) => {
        const isLocked = f.require_student_leader && !u.is_student_leader && u.role !== "ADMIN";
        const tone = f.category === "GYMNASIUM" ? "tone-yellow" : f.category === "AUDITORIUM" ? "tone-red" : "tone-blue";
        const artIcon = f.category === "GYMNASIUM" ? ICONS.dumbbell : f.category === "AUDITORIUM" ? ICONS.stage : ICONS.book;
        const maxHrs = Math.round(f.max_duration_minutes / 60);

        return `
        <article class="fac-col">
          <div class="fac-banner ${tone}">
            <span class="fac-avail-pill">${f.is_active ? "Available to reserve" : "Temporarily closed"}</span>
            ${artIcon}
          </div>

          <h2 class="fac-col-title">
            <span>${esc(f.name)}</span>
            ${f.require_student_leader ? `<span style="color:var(--blue-ink-muted);">${ICONS.shield}</span>` : ""}
          </h2>
          <div class="fac-col-loc">${ICONS.pin} <span>${esc(f.location)}</span></div>
          <p class="fac-col-desc">${esc(f.description)}</p>

          <div class="fac-specs">
            <div class="fac-spec-row">${ICONS.users} <span>Up to ${f.max_capacity} people</span></div>
            <div class="fac-spec-row">${ICONS.clock} <span>${maxHrs} hours maximum</span></div>
            <div class="fac-spec-row">${ICONS.calendar} <span>${formatHourLabel(f.operating_start)} – ${formatHourLabel(f.operating_end)}</span></div>
            ${
              f.require_student_leader
                ? `<div class="fac-spec-row" style="color:var(--accent-yellow-ink);">${ICONS.shield} <span>Verified student leaders only</span></div>`
                : ""
            }
          </div>

          ${
            isLocked
              ? `<button type="button" class="btn-pill fac-locked-btn" data-locked-fac="${f.id}">
                   ${ICONS.lock} Student leader access required
                 </button>`
              : `<button type="button" class="btn-pill btn-hero fac-reserve-btn" data-open-reserve="${f.id}">
                   Reserve this space ${ICONS.arrowUpRight}
                 </button>`
          }
        </article>`;
      })
      .join("");

    const myResHtml = state.reservations
      .map(
        (r) => `
      <div class="hairline-row">
        <div class="row-main" style="flex:1;">
          <span class="row-title">${esc(r.facility_name)} · ${esc(r.reference_code)}</span>
          <span class="row-sub">${esc(r.title)} · ${esc(r.reservation_date)} (${esc(r.start_time)}–${esc(r.end_time)})</span>
          ${
            r.admin_remarks
              ? `<div class="feedback-callout"><strong>Admin Feedback:</strong> ${esc(r.admin_remarks)}</div>`
              : ""
          }
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          ${statusBadge(r.status)}
          ${r.status === "PENDING" && r.admin_remarks ? `<span class="badge badge-yellow">💬 Needs Action</span>` : ""}
          ${r.status === "APPROVED" ? `<button type="button" class="btn-pill btn-hero btn-sm" data-qr-pass="${r.id}">QR Pass</button>` : ""}
          ${["PENDING", "APPROVED"].includes(r.status) ? `<button type="button" class="btn-pill btn-danger-soft btn-sm" data-cancel-res="${r.id}">Cancel</button>` : ""}
        </div>
      </div>`
      )
      .join("");

    root.innerHTML = `
      <section class="glass-panel" style="padding:30px 32px;">
        <div class="fac-catalog-header">
          <div>
            <div class="hero-eyebrow" style="margin-bottom:6px;">QCU CAMPUS SERVICES</div>
            <h1 class="hero-title" style="font-size:clamp(26px,3vw,36px);">Find your space. Make things happen.</h1>
            <p class="hero-subtitle">Spaces for collaboration, connection, and everything in between.</p>
          </div>
          <div class="section-meta" style="display:flex;align-items:center;gap:6px;">
            ${ICONS.calendar} <span>${esc(state.bookingDate)}</span>
          </div>
        </div>

        <div class="fac-subnav">
          <div class="fac-subnav-tabs">
            <button type="button" class="fac-subtab ${state.facilitySubTab === "all" ? "active" : ""}" data-fac-sub="all">All facilities</button>
            <button type="button" class="fac-subtab ${state.facilitySubTab === "mine" ? "active" : ""}" data-fac-sub="mine">My reservations (${state.reservations.length})</button>
          </div>
          <div class="section-meta" style="display:flex;align-items:center;gap:6px;padding-bottom:8px;">
            ${ICONS.shield} <span>Every reservation is reviewed with care</span>
          </div>
        </div>

        ${
          state.facilitySubTab === "mine"
            ? `<div class="hairline-list">${myResHtml || '<p class="row-sub">No reservations submitted yet.</p>'}</div>`
            : `<div class="fac-grid-3">${cardsHtml}</div>`
        }
      </section>
    `;

    root.querySelectorAll("[data-fac-sub]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.facilitySubTab = btn.dataset.facSub;
        render();
      });
    });

    root.querySelectorAll("[data-open-reserve]").forEach((btn) => {
      btn.addEventListener("click", () => openReserveModal(btn.dataset.openReserve));
    });

    root.querySelectorAll("[data-locked-fac]").forEach((btn) => {
      btn.addEventListener("click", () => {
        toast("Switch to Verified Student Leader (Maria Santos) via POV Switcher to reserve this facility.", "error");
      });
    });

    root.querySelectorAll("[data-qr-pass]").forEach((btn) => {
      btn.addEventListener("click", () => showReservationQrModal(btn.dataset.qrPass));
    });

    root.querySelectorAll("[data-cancel-res]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        try {
          await api.cancelReservation(btn.dataset.cancelRes);
          await refreshData();
          render();
          toast("Reservation cancelled.");
        } catch (err) {
          toast(err.message, "error");
        }
      });
    });
  }

  function renderStudentAnnouncements(root) {
    const annHtml = state.announcements
      .map(
        (a) => `
      <div class="hairline-row">
        <div class="row-main">
          <span class="row-title">${a.is_pinned ? "📌 " : ""}${esc(a.title)}</span>
          <span class="row-sub">${esc(a.body)}</span>
          <span class="section-meta">${esc(a.publisher_name || "Admin")} · ${esc(a.created_at || "")}</span>
        </div>
        ${statusBadge(a.category)}
      </div>`
      )
      .join("");

    const evHtml = state.events
      .map(
        (ev) => `
      <div class="hairline-row">
        <div class="row-main">
          <span class="row-title">${esc(ev.title)}</span>
          <span class="row-sub">${esc(ev.event_date)} · ${esc(ev.start_time)}–${esc(ev.end_time)} · ${esc(ev.location)}</span>
          <span class="section-meta">Organizer: ${esc(ev.organizer)} · ${ev.rsvp_count} Going</span>
        </div>
        <button type="button" class="btn-pill btn-sm ${ev.is_rsvped ? "btn-hero" : "btn-frost"}" data-rsvp="${ev.id}">
          ${ev.is_rsvped ? "✓ Going" : "RSVP"}
        </button>
      </div>`
      )
      .join("");

    root.innerHTML = `
      <section class="hero-stage" style="padding:22px 28px;">
        <div class="hero-content">
          <div>
            <div class="hero-eyebrow">Official University Feed</div>
            <h1 class="hero-title">Announcements <span class="light-phrase">&amp; Events</span></h1>
          </div>
        </div>
      </section>
      <section class="grid-equal">
        <div class="glass-panel">
          <div class="section-head"><h2 class="section-title">Campus Advisories</h2></div>
          <div class="hairline-list">${annHtml}</div>
        </div>
        <div class="glass-panel frost-bright">
          <div class="section-head"><h2 class="section-title">Upcoming Campus Events</h2></div>
          <div class="hairline-list">${evHtml}</div>
        </div>
      </section>
    `;

    root.querySelectorAll("[data-rsvp]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        try {
          await api.toggleRsvp(btn.dataset.rsvp);
          await refreshData();
          render();
        } catch (err) {
          toast(err.message, "error");
        }
      });
    });
  }

  function renderStudentGrades(root) {
    const sem = STUDENT_GRADES[state.gradeSemIdx] || STUDENT_GRADES[0];
    const semBtns = STUDENT_GRADES.map(
      (s, i) => `<button type="button" class="day-pill ${i === state.gradeSemIdx ? "active" : ""}" data-sem-idx="${i}">${esc(s.semester)}</button>`
    ).join("");

    const rowsHtml = sem.subjects
      .map(
        (sub) => `
      <tr>
        <td><strong>${esc(sub.code)}</strong></td>
        <td>${esc(sub.title)}</td>
        <td>${sub.units}</td>
        <td>${esc(sub.midterm)}</td>
        <td>${esc(sub.final)}</td>
        <td><strong style="color:var(--blue-hero);">${esc(sub.grade)}</strong></td>
        <td><span class="badge badge-green">${esc(sub.remarks)}</span></td>
      </tr>`
      )
      .join("");

    root.innerHTML = `
      <section class="hero-stage">
        <div class="hero-content">
          <div>
            <div class="hero-eyebrow">Academic Standing · ${esc(state.user.student_number || "23-0108")}</div>
            <h1 class="hero-title">Academic <span class="light-phrase">Grades</span></h1>
            <p class="hero-subtitle">${esc(sem.semester)} · ${esc(sem.standing)}</p>
          </div>
          <div class="stat-strip">
            <div class="stat-inline">
              <span class="stat-num is-blue">${esc(sem.gwa)}</span>
              <span class="stat-lbl">Semester GWA</span>
            </div>
            <div class="stat-inline">
              <span class="stat-num is-yellow">18</span>
              <span class="stat-lbl">Total Units</span>
            </div>
          </div>
        </div>
      </section>

      <section class="glass-panel">
        <div class="day-pills">${semBtns}</div>
        <div class="mobile-swipe-hint">← Swipe sideways to view all columns →</div>
        <div class="table-scroll">
          <table class="grades-table">
            <thead>
              <tr>
                <th>Code</th><th>Subject</th><th>Units</th><th>Midterm</th><th>Finals</th><th>Final</th><th>Status</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </section>
    `;

    root.querySelectorAll("[data-sem-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.gradeSemIdx = Number(btn.dataset.semIdx);
        render();
      });
    });
  }

  // =========================================================================
  // Admin Views
  // =========================================================================
  function renderAdminOverview(root) {
    const pending = state.reservations.filter((r) => r.status === "PENDING");
    const conflicts = pending.filter((r) => r.has_conflict).length;
    const approved = state.reservations.filter((r) => r.status === "APPROVED").length;
    const leaders = state.students.filter((s) => s.is_student_leader).length;

    const logsHtml = state.auditLogs
      .slice(0, 8)
      .map(
        (l) => `
      <div class="hairline-row">
        <div class="row-main">
          <span class="row-title">${esc(l.action)} · ${esc(l.actor_name || "Admin")}</span>
          <span class="row-sub">${esc(l.details)}</span>
        </div>
        <span class="section-meta">${esc(l.created_at || "")}</span>
      </div>`
      )
      .join("");

    root.innerHTML = `
      <section class="hero-stage">
        <div class="hero-content">
          <div>
            <div class="hero-eyebrow">Campus Operations · Admin POV</div>
            <h1 class="hero-title">Portal <span class="light-phrase">Control Center</span></h1>
            <p class="hero-subtitle">Review facility requests, resolve competing slots, configure room rules, and verify Student Leaders.</p>
            <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:18px;">
              <button type="button" class="btn-pill btn-hero" id="admin-go-approvals">
                Open Approval Queue (${pending.length}) <span class="btn-arrow">${ICONS.arrowRight}</span>
              </button>
              <button type="button" class="btn-pill btn-danger-soft" id="admin-reset-btn">↻ Reset Demo Data</button>
            </div>
          </div>
          <div class="stat-strip">
            <div class="stat-inline">
              <span class="stat-num is-red">${String(conflicts).padStart(2, "0")}</span>
              <span class="stat-lbl">Slot Conflicts</span>
            </div>
            <div class="stat-inline">
              <span class="stat-num is-yellow">${String(pending.length).padStart(2, "0")}</span>
              <span class="stat-lbl">Pending Requests</span>
            </div>
            <div class="stat-inline">
              <span class="stat-num is-blue">${String(approved).padStart(2, "0")}</span>
              <span class="stat-lbl">Approved Slots</span>
            </div>
            <div class="stat-inline">
              <span class="stat-num">${String(leaders).padStart(2, "0")}</span>
              <span class="stat-lbl">Verified Leaders</span>
            </div>
          </div>
        </div>
      </section>

      <section class="glass-panel">
        <div class="section-head"><h2 class="section-title">Recent Audit Trail</h2></div>
        <div class="hairline-list">${logsHtml}</div>
      </section>
    `;

    document.getElementById("admin-go-approvals").addEventListener("click", () => {
      state.activeTab = "admin-approvals";
      render();
    });
    document.getElementById("admin-reset-btn").addEventListener("click", async () => {
      await api.resetDemo();
      await refreshData();
      render();
      toast("Demo database reset cleanly.");
    });
  }

  function renderAdminApprovals(root) {
    const pending = state.reservations.filter((r) => r.status === "PENDING");
    const hasConflicts = pending.some((r) => r.has_conflict);

    const queueHtml = pending.length
      ? pending
          .map(
            (r) => `
        <div class="hairline-row" style="align-items:flex-start;flex-direction:column;gap:10px;">
          <div style="display:flex;justify-content:space-between;width:100%;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="row-title">${esc(r.reference_code)} · ${esc(r.title)}</span>
            <div style="display:flex;gap:6px;">
              ${r.has_conflict ? `<span class="badge badge-red">⚠ Competing Slot Conflict</span>` : `<span class="badge badge-green">No Conflict</span>`}
              ${r.requester_is_student_leader ? `<span class="badge badge-yellow">Verified Leader</span>` : ""}
            </div>
          </div>
          <span class="row-sub"><strong>${esc(r.facility_name)}</strong> · ${esc(r.reservation_date)} (${esc(r.start_time)}–${esc(r.end_time)}) · ${r.expected_headcount} pax</span>
          <span class="row-sub">Requester: ${esc(r.requester_name)}${r.requester_organization ? " (" + esc(r.requester_organization) + ")" : ""}${r.attachment_name ? " · 📎 " + esc(r.attachment_name) : ""}</span>
          ${r.admin_remarks ? `<span class="row-sub" style="color:var(--blue-hero-deep);">Admin Feedback: ${esc(r.admin_remarks)}</span>` : ""}
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn-pill btn-success-soft btn-sm" data-approve-res="${r.id}">
              ✓ Approve${r.has_conflict ? " (Auto-Rejects Overlap)" : ""}
            </button>
            <button type="button" class="btn-pill btn-frost btn-sm" data-feedback-res="${r.id}">💬 Feedback</button>
            <button type="button" class="btn-pill btn-danger-soft btn-sm" data-reject-res="${r.id}">✕ Reject</button>
          </div>
        </div>`
          )
          .join("")
      : `<p class="row-sub">All pending facility requests have been resolved.</p>`;

    const cfgFac = state.facilities.find((f) => f.id === state.adminConfigFacilityId) || state.facilities[0];
    const cfgTabs = state.facilities
      .map(
        (f) => `<button type="button" class="day-pill ${f.id === cfgFac.id ? "active" : ""}" data-cfg-fac="${f.id}">${esc(f.name)}</button>`
      )
      .join("");

    const blkHtml = state.blackouts
      .map(
        (b) => `
      <div class="hairline-row">
        <div class="row-main">
          <span class="row-title">${esc(b.facility_name)} · ${esc(b.block_date)} (${esc(b.start_time)}–${esc(b.end_time)})</span>
          <span class="row-sub">${esc(b.reason)}</span>
        </div>
        <button type="button" class="btn-pill btn-danger-soft btn-sm" data-del-blk="${b.id}">Remove</button>
      </div>`
      )
      .join("");

    root.innerHTML = `
      <section class="grid-queue-config">
        <div class="glass-panel">
          <div class="section-head">
            <h2 class="section-title">Pending Approval Queue (${pending.length})</h2>
          </div>
          <div class="hairline-list">${queueHtml}</div>
        </div>

        <div class="glass-panel frost-bright">
          <div class="section-head"><h2 class="section-title">Facility Rules Configurator</h2></div>
          <div class="day-pills">${cfgTabs}</div>
          <form id="cfg-form" class="form-stack">
            <div class="field-row">
              <div class="field">
                <label for="cfg-minc">Min Capacity</label>
                <input id="cfg-minc" type="number" class="input-frost" value="${cfgFac.min_capacity}" required />
              </div>
              <div class="field">
                <label for="cfg-maxc">Max Capacity</label>
                <input id="cfg-maxc" type="number" class="input-frost" value="${cfgFac.max_capacity}" required />
              </div>
            </div>
            <div class="field-row">
              <div class="field">
                <label for="cfg-maxd">Max Duration (mins)</label>
                <input id="cfg-maxd" type="number" class="input-frost" value="${cfgFac.max_duration_minutes}" required />
              </div>
              <div class="field">
                <label for="cfg-buf">Cleanup Buffer (mins)</label>
                <input id="cfg-buf" type="number" class="input-frost" value="${cfgFac.cleanup_buffer_minutes}" required />
              </div>
            </div>
            <div class="chip-group">
              <label class="chip-check"><input type="checkbox" id="cfg-leader" ${cfgFac.require_student_leader ? "checked" : ""} /> Student Leaders Only</label>
              <label class="chip-check"><input type="checkbox" id="cfg-att" ${cfgFac.require_attachment ? "checked" : ""} /> Require Endorsement</label>
              <label class="chip-check"><input type="checkbox" id="cfg-active" ${cfgFac.is_active ? "checked" : ""} /> Facility Active</label>
            </div>
            <button type="submit" class="btn-pill btn-hero">Save Facility Rules</button>
          </form>

          <div style="margin-top:22px;padding-top:18px;border-top:1px solid var(--hairline);">
            <h3 class="section-title" style="font-size:15px;margin-bottom:10px;">Blackout &amp; Maintenance Blocks</h3>
            <div class="hairline-list">${blkHtml}</div>
          </div>
        </div>
      </section>
    `;

    root.querySelectorAll("[data-approve-res]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        try {
          const out = await api.reviewReservation(btn.dataset.approveRes, "APPROVE", "Approved by Admin.");
          await refreshData();
          render();
          const rejCount = (out.auto_rejected_ids || []).length;
          toast(
            rejCount > 0
              ? `Approved! Automatically rejected ${rejCount} competing request(s).`
              : "Reservation approved & QR pass activated."
          );
        } catch (err) {
          toast(err.message, "error");
        }
      });
    });

    root.querySelectorAll("[data-reject-res]").forEach((btn) => {
      btn.addEventListener("click", () => showRejectModal(btn.dataset.rejectRes));
    });

    root.querySelectorAll("[data-feedback-res]").forEach((btn) => {
      btn.addEventListener("click", () => showFeedbackModal(btn.dataset.feedbackRes));
    });

    root.querySelectorAll("[data-cfg-fac]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.adminConfigFacilityId = Number(btn.dataset.cfgFac);
        render();
      });
    });

    document.getElementById("cfg-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await api.updateFacility(cfgFac.id, {
          min_capacity: Number(document.getElementById("cfg-minc").value),
          max_capacity: Number(document.getElementById("cfg-maxc").value),
          max_duration_minutes: Number(document.getElementById("cfg-maxd").value),
          cleanup_buffer_minutes: Number(document.getElementById("cfg-buf").value),
          require_student_leader: document.getElementById("cfg-leader").checked,
          require_attachment: document.getElementById("cfg-att").checked,
          is_active: document.getElementById("cfg-active").checked,
        });
        await refreshData();
        render();
        toast(`Saved updated rules for ${cfgFac.name}.`);
      } catch (err) {
        toast(err.message, "error");
      }
    });

    root.querySelectorAll("[data-del-blk]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        try {
          await api.deleteBlackout(btn.dataset.delBlk);
          await refreshData();
          render();
          toast("Blackout block removed.");
        } catch (err) {
          toast(err.message, "error");
        }
      });
    });
  }

  function renderAdminAnnouncements(root) {
    const annHtml = state.announcements
      .map(
        (a) => `
      <div class="hairline-row">
        <div class="row-main">
          <span class="row-title">${a.is_pinned ? "📌 " : ""}${esc(a.title)}</span>
          <span class="row-sub">${esc(a.body)}</span>
        </div>
        <div style="display:flex;gap:6px;align-items:center;">
          ${statusBadge(a.category)}
          <button type="button" class="btn-pill btn-frost btn-sm" data-pin-ann="${a.id}" data-pinned="${a.is_pinned ? "1" : "0"}">${a.is_pinned ? "Unpin" : "Pin"}</button>
          <button type="button" class="btn-pill btn-danger-soft btn-sm" data-del-ann="${a.id}">Delete</button>
        </div>
      </div>`
      )
      .join("");

    root.innerHTML = `
      <section class="grid-queue-config">
        <div class="glass-panel frost-bright">
          <div class="section-head"><h2 class="section-title">Publish Campus Announcement</h2></div>
          <form id="ann-form" class="form-stack">
            <div class="field">
              <label for="ann-title">Title</label>
              <input id="ann-title" class="input-frost" required placeholder="e.g., Library Extended Hours for Finals" />
            </div>
            <div class="field-row">
              <div class="field">
                <label for="ann-cat">Category</label>
                <select id="ann-cat" class="select-frost">
                  <option value="ADVISORY">ADVISORY</option>
                  <option value="URGENT">URGENT</option>
                  <option value="ACADEMIC">ACADEMIC</option>
                  <option value="ORG">ORG</option>
                </select>
              </div>
              <div class="field">
                <label for="ann-scope">Audience</label>
                <select id="ann-scope" class="select-frost">
                  <option value="ALL">All Students</option>
                  <option value="STUDENT_LEADERS">Student Leaders Only</option>
                </select>
              </div>
            </div>
            <div class="field">
              <label for="ann-body">Message</label>
              <textarea id="ann-body" class="textarea-frost" required placeholder="Write the campus advisory..."></textarea>
            </div>
            <label class="chip-check" style="width:fit-content;"><input type="checkbox" id="ann-pin" checked /> Pin to Student Dashboard</label>
            <button type="submit" class="btn-pill btn-hero">Publish Announcement</button>
          </form>
        </div>

        <div class="glass-panel">
          <div class="section-head"><h2 class="section-title">Published Advisories (${state.announcements.length})</h2></div>
          <div class="hairline-list">${annHtml}</div>
        </div>
      </section>
    `;

    document.getElementById("ann-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await api.createAnnouncement({
          title: document.getElementById("ann-title").value.trim(),
          category: document.getElementById("ann-cat").value,
          audience_scope: document.getElementById("ann-scope").value,
          body: document.getElementById("ann-body").value.trim(),
          is_pinned: document.getElementById("ann-pin").checked,
        });
        await refreshData();
        render();
        toast("Announcement published.");
      } catch (err) {
        toast(err.message, "error");
      }
    });

    root.querySelectorAll("[data-pin-ann]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await api.togglePinAnnouncement(btn.dataset.pinAnn, btn.dataset.pinned !== "1");
        await refreshData();
        render();
      });
    });

    root.querySelectorAll("[data-del-ann]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await api.deleteAnnouncement(btn.dataset.delAnn);
        await refreshData();
        render();
        toast("Announcement deleted.");
      });
    });
  }

  function renderAdminStudents(root) {
    const rows = state.students
      .map(
        (s) => `
      <div class="hairline-row">
        <div class="row-main">
          <span class="row-title">${esc(s.name)} (${esc(s.student_number || "")})</span>
          <span class="row-sub">${esc(s.college || "")}${s.year_level ? " · " + esc(s.year_level) : ""}${s.organization_name ? " · " + esc(s.organization_name) : ""}</span>
        </div>
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          ${s.is_student_leader ? `<span class="badge badge-yellow">Verified Student Leader</span>` : `<span class="badge badge-frost">Regular Student</span>`}
          <button type="button" class="btn-pill btn-sm ${s.is_student_leader ? "btn-danger-soft" : "btn-hero"}" data-toggle-leader="${s.id}" data-cur="${s.is_student_leader ? "1" : "0"}" data-org="${esc(s.organization_name || "Accredited Student Organization")}">
            ${s.is_student_leader ? "Revoke Badge" : "Verify Leader"}
          </button>
        </div>
      </div>`
      )
      .join("");

    root.innerHTML = `
      <section class="glass-panel">
        <div class="section-head">
          <div>
            <h2 class="section-title">Student Directory &amp; Leader Verification</h2>
            <span class="section-meta">Verified Student Leaders unlock Gymnasium &amp; Auditorium booking forms immediately.</span>
          </div>
        </div>
        <div class="hairline-list">${rows}</div>
      </section>
    `;

    root.querySelectorAll("[data-toggle-leader]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        try {
          const enable = btn.dataset.cur !== "1";
          await api.toggleLeaderBadge(btn.dataset.toggleLeader, enable, btn.dataset.org);
          await refreshData();
          render();
          toast(enable ? "Student Leader badge granted." : "Student Leader badge revoked.");
        } catch (err) {
          toast(err.message, "error");
        }
      });
    });
  }

  function render() {
    if (!state.user) return;
    renderChrome();
    const root = document.getElementById("app-content");

    switch (state.activeTab) {
      case "dashboard":
        renderStudentDashboard(root);
        break;
      case "facilities":
        renderStudentFacilities(root);
        break;
      case "announcements":
        renderStudentAnnouncements(root);
        break;
      case "grades":
        renderStudentGrades(root);
        break;
      case "admin-overview":
        renderAdminOverview(root);
        break;
      case "admin-approvals":
        renderAdminApprovals(root);
        break;
      case "admin-announcements":
        renderAdminAnnouncements(root);
        break;
      case "admin-students":
        renderAdminStudents(root);
        break;
      default:
        renderStudentDashboard(root);
    }
  }

  async function boot() {
    document.getElementById("modal-close-btn").addEventListener("click", closeModal);
    document.getElementById("modal-overlay").addEventListener("click", (e) => {
      if (e.target.id === "modal-overlay") closeModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeModal();
    });

    await api.init();
    await refreshData();
    render();
  }

  boot();
})();
