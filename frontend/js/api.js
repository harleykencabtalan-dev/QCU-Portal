/**
 * Unified API Client: talks to live 4NF PHP/MySQL backend (/api/*) when connected,
 * and seamlessly falls back to interactive in-memory Demo Mode when MySQL is offline.
 */
window.QcuApi = (() => {
  let mode = "checking"; // "live" | "demo"
  let currentUserId = 2; // Default demo user: Maria Santos (Verified Student Leader)
  let demo = window.QcuData.createDemoState();

  function toMins(t) {
    const [h, m] = String(t).split(":").map(Number);
    return h * 60 + m;
  }
  function minsToStr(m) {
    return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  }
  function overlaps(sA, eA, sB, eB, buf = 0) {
    return sA < eB + buf && sB < eA + buf;
  }

  async function init() {
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        mode = data.database === "connected" ? "live" : "demo";
      } else {
        mode = "demo";
      }
    } catch {
      mode = "demo";
    }
    return mode;
  }

  async function request(method, path, body = null) {
    const headers = { "X-User-Id": String(currentUserId) };
    if (body !== null) {
      headers["Content-Type"] = "application/json";
    }
    const res = await fetch(path, {
      method,
      headers,
      body: body !== null ? JSON.stringify(body) : undefined,
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(payload.message || `Request failed (${res.status})`);
    }
    return payload;
  }

  function annotateDemoConflicts(list) {
    const pending = list.filter((r) => r.status === "PENDING");
    return list.map((r) => {
      const conflicts = [];
      if (r.status === "PENDING") {
        const fac = demo.facilities.find((f) => f.id === r.facility_id);
        const buf = fac ? fac.cleanup_buffer_minutes : 0;
        const sA = toMins(r.start_time);
        const eA = toMins(r.end_time);
        for (const o of pending) {
          if (o.id !== r.id && o.facility_id === r.facility_id && o.reservation_date === r.reservation_date) {
            if (overlaps(sA, eA, toMins(o.start_time), toMins(o.end_time), buf)) {
              conflicts.push(o.id);
            }
          }
        }
      }
      return { ...r, has_conflict: conflicts.length > 0, conflicting_reservation_ids: conflicts };
    });
  }

  function currentDemoUser() {
    return demo.users.find((u) => u.id === currentUserId) || demo.users[0];
  }

  return {
    init,
    getMode: () => mode,
    getUserId: () => currentUserId,
    setUserId: (id) => {
      currentUserId = Number(id);
    },

    async getDemoAccounts() {
      if (mode === "live") {
        return (await request("GET", "/api/auth/demo-accounts")).accounts;
      }
      return demo.users;
    },

    async demoSwitch(userId) {
      currentUserId = Number(userId);
      if (mode === "live") {
        return (await request("POST", "/api/auth/demo-switch", { user_id: currentUserId })).user;
      }
      return currentDemoUser();
    },

    async getCurrentUser() {
      if (mode === "live") {
        return (await request("GET", "/api/auth/me")).user;
      }
      return currentDemoUser();
    },

    async getFacilities() {
      if (mode === "live") {
        return (await request("GET", "/api/facilities")).facilities;
      }
      const u = currentDemoUser();
      return demo.facilities.map((f) => ({
        ...f,
        can_current_user_book: u.role === "ADMIN" || !f.require_student_leader || u.is_student_leader,
      }));
    },

    async updateFacility(id, data) {
      if (mode === "live") {
        return (await request("PUT", `/api/facilities/${id}`, data)).facility;
      }
      const idx = demo.facilities.findIndex((f) => f.id === Number(id));
      if (idx === -1) throw new Error("Facility not found.");
      demo.facilities[idx] = { ...demo.facilities[idx], ...data };
      demo.audit_logs.unshift({
        id: Date.now(),
        actor_name: currentDemoUser().name,
        action: "CONFIG_UPDATE",
        details: `Updated rules for ${demo.facilities[idx].name}.`,
        created_at: new Date().toISOString().slice(0, 19).replace("T", " "),
      });
      return demo.facilities[idx];
    },

    async getAvailability(facilityId, date) {
      if (mode === "live") {
        return await request("GET", `/api/facilities/${facilityId}/availability?date=${encodeURIComponent(date)}`);
      }
      const fac = demo.facilities.find((f) => f.id === Number(facilityId));
      if (!fac) throw new Error("Facility not found.");
      const sameDay = demo.reservations.filter((r) => r.facility_id === fac.id && r.reservation_date === date);
      const approved = sameDay.filter((r) => r.status === "APPROVED");
      const pending = sameDay.filter((r) => r.status === "PENDING");
      const blackouts = demo.blackouts.filter(
        (b) => b.block_date === date && (b.is_campus_wide || (b.facility_ids || []).includes(fac.id))
      );

      const opStart = toMins(fac.operating_start);
      const opEnd = toMins(fac.operating_end);
      const slots = [];
      for (let t = opStart; t + 60 <= opEnd; t += 60) {
        const e = t + 60;
        let status = "AVAILABLE";
        let reason = null;
        let pendingCount = 0;

        for (const blk of blackouts) {
          if (overlaps(t, e, toMins(blk.start_time), toMins(blk.end_time), 0)) {
            status = "BLACKOUT";
            reason = blk.reason;
            break;
          }
        }
        if (status === "AVAILABLE") {
          for (const app of approved) {
            const aS = toMins(app.start_time);
            const aE = toMins(app.end_time);
            if (overlaps(t, e, aS, aE, 0)) {
              status = "BOOKED";
              reason = `${app.reference_code} · ${app.title}`;
              break;
            }
            if (fac.cleanup_buffer_minutes > 0 && overlaps(t, e, aS, aE, fac.cleanup_buffer_minutes)) {
              status = "BUFFER";
              reason = `${fac.cleanup_buffer_minutes}-min cleanup buffer`;
            }
          }
        }
        if (status === "AVAILABLE") {
          for (const p of pending) {
            if (overlaps(t, e, toMins(p.start_time), toMins(p.end_time), 0)) pendingCount++;
          }
          if (pendingCount > 0) {
            status = "PENDING";
            reason = `${pendingCount} competing pending request(s)`;
          }
        }
        slots.push({ start_time: minsToStr(t), end_time: minsToStr(e), status, pending_count: pendingCount, reason });
      }
      return { facility: fac, date, slots, approved_reservations: approved, pending_reservations: pending, blackouts };
    },

    async getReservations(params = {}) {
      if (mode === "live") {
        const qs = new URLSearchParams(params).toString();
        return (await request("GET", `/api/reservations${qs ? "?" + qs : ""}`)).reservations;
      }
      const u = currentDemoUser();
      let list = u.role === "ADMIN" ? [...demo.reservations] : demo.reservations.filter((r) => r.user_id === u.id);
      if (params.status) list = list.filter((r) => r.status === params.status);
      return annotateDemoConflicts(list);
    },

    async createReservation(data) {
      if (mode === "live") {
        return (await request("POST", "/api/reservations", data)).reservation;
      }
      const u = currentDemoUser();
      const fac = demo.facilities.find((f) => f.id === Number(data.facility_id));
      if (!fac) throw new Error("Facility not found.");
      if (!fac.is_active) throw new Error(`${fac.name} is currently disabled by Admin.`);
      if (fac.require_student_leader && u.role !== "ADMIN" && !u.is_student_leader) {
        throw new Error(`Only Verified Student Leaders can request ${fac.name}.`);
      }
      if (fac.require_attachment && !String(data.attachment_name || "").trim()) {
        throw new Error(`${fac.name} requires an adviser endorsement attachment.`);
      }
      const hc = Number(data.expected_headcount || 0);
      if (hc < fac.min_capacity || hc > fac.max_capacity) {
        throw new Error(`Expected headcount must be between ${fac.min_capacity} and ${fac.max_capacity}.`);
      }
      const sM = toMins(data.start_time);
      const eM = toMins(data.end_time);
      if (eM <= sM) throw new Error("End time must be after start time.");
      const dur = eM - sM;
      if (dur < fac.min_duration_minutes || dur > fac.max_duration_minutes) {
        throw new Error(`Duration must be between ${fac.min_duration_minutes} and ${fac.max_duration_minutes} minutes.`);
      }
      for (const blk of demo.blackouts) {
        if (blk.block_date === data.reservation_date && (blk.is_campus_wide || (blk.facility_ids || []).includes(fac.id))) {
          if (overlaps(sM, eM, toMins(blk.start_time), toMins(blk.end_time), 0)) {
            throw new Error(`Requested slot overlaps a blackout block: ${blk.reason}`);
          }
        }
      }
      for (const app of demo.reservations.filter((r) => r.facility_id === fac.id && r.reservation_date === data.reservation_date && r.status === "APPROVED")) {
        if (overlaps(sM, eM, toMins(app.start_time), toMins(app.end_time), fac.cleanup_buffer_minutes)) {
          throw new Error(`Conflicts with approved reservation ${app.reference_code} (including ${fac.cleanup_buffer_minutes}-min buffer).`);
        }
      }
      const newRes = {
        id: Math.max(0, ...demo.reservations.map((r) => r.id)) + 1,
        reference_code: `RES-2026-${Math.floor(1000 + Math.random() * 9000)}`,
        facility_id: fac.id,
        facility_name: fac.name,
        user_id: u.id,
        requester_name: u.name,
        requester_is_student_leader: u.is_student_leader,
        requester_organization: u.organization_name,
        reservation_date: data.reservation_date,
        start_time: data.start_time,
        end_time: data.end_time,
        title: data.title,
        purpose: data.purpose,
        expected_headcount: hc,
        co_attendees: data.co_attendees || [],
        requested_equipment: data.requested_equipment || [],
        attachment_name: data.attachment_name || null,
        publish_as_event: Boolean(data.publish_as_event),
        status: "PENDING",
        admin_remarks: null,
        qr_pass_payload: null,
      };
      demo.reservations.unshift(newRes);
      return annotateDemoConflicts([newRes])[0];
    },

    async cancelReservation(id) {
      if (mode === "live") {
        return (await request("PATCH", `/api/reservations/${id}/cancel`)).reservation;
      }
      const res = demo.reservations.find((r) => r.id === Number(id));
      if (!res) throw new Error("Reservation not found.");
      res.status = "CANCELLED";
      res.admin_remarks = "Cancelled by requester.";
      return res;
    },

    async reviewReservation(id, decision, adminRemarks = "") {
      if (mode === "live") {
        return await request("PATCH", `/api/reservations/${id}/review`, { decision, admin_remarks: adminRemarks });
      }
      const res = demo.reservations.find((r) => r.id === Number(id));
      if (!res) throw new Error("Reservation not found.");
      const fac = demo.facilities.find((f) => f.id === res.facility_id);
      const buf = fac ? fac.cleanup_buffer_minutes : 0;
      const autoRejected = [];
      let publishedEvent = null;

      if (decision === "APPROVE") {
        res.status = "APPROVED";
        res.admin_remarks = adminRemarks || "Approved by Admin.";
        res.qr_pass_payload = `QCU-PASS|${res.reference_code}|FAC:${res.facility_id}|USER:${res.user_id}|${res.reservation_date}`;
        const sA = toMins(res.start_time);
        const eA = toMins(res.end_time);

        for (const other of demo.reservations) {
          if (other.id !== res.id && other.status === "PENDING" && other.facility_id === res.facility_id && other.reservation_date === res.reservation_date) {
            if (overlaps(sA, eA, toMins(other.start_time), toMins(other.end_time), buf)) {
              other.status = "REJECTED";
              other.admin_remarks = `Automatically rejected: slot approved for another reservation (${res.reference_code}).`;
              autoRejected.push(other.id);
            }
          }
        }
        if (res.publish_as_event) {
          publishedEvent = {
            id: Math.max(0, ...demo.events.map((e) => e.id)) + 1,
            title: res.title,
            description: res.purpose,
            event_date: res.reservation_date,
            start_time: res.start_time,
            end_time: res.end_time,
            location: res.facility_name,
            organizer: res.requester_organization || res.requester_name,
            rsvp_user_ids: [res.user_id],
          };
          demo.events.push(publishedEvent);
        }
        demo.audit_logs.unshift({
          id: Date.now(),
          actor_name: currentDemoUser().name,
          action: "APPROVE",
          details: `Approved ${res.reference_code}. Auto-rejected ${autoRejected.length} competing request(s).`,
          created_at: new Date().toISOString().slice(0, 19).replace("T", " "),
        });
      } else if (decision === "REJECT") {
        if (!adminRemarks.trim()) throw new Error("Rejection reason is required.");
        res.status = "REJECTED";
        res.admin_remarks = adminRemarks;
      } else if (decision === "FEEDBACK") {
        if (!adminRemarks.trim()) throw new Error("Feedback message is required.");
        res.admin_remarks = adminRemarks;
        demo.audit_logs.unshift({
          id: Date.now(),
          actor_name: currentDemoUser().name,
          action: "FEEDBACK",
          details: `Sent feedback on ${res.reference_code}: ${adminRemarks}`,
          created_at: new Date().toISOString().slice(0, 19).replace("T", " "),
        });
      }
      return { reservation: res, auto_rejected_ids: autoRejected, published_event: publishedEvent };
    },

    async getBlackouts() {
      if (mode === "live") return (await request("GET", "/api/blackouts")).blackouts;
      return demo.blackouts;
    },

    async createBlackout(data) {
      if (mode === "live") return (await request("POST", "/api/blackouts", data)).blackout;
      const facIds = data.facility_ids || [];
      const isWide = Boolean(data.is_campus_wide) || facIds.length === 0;
      const facNames = demo.facilities.filter((f) => facIds.includes(f.id)).map((f) => f.name);
      const blk = {
        id: Math.max(0, ...demo.blackouts.map((b) => b.id)) + 1,
        is_campus_wide: isWide,
        facility_ids: isWide ? [] : facIds,
        facility_name: isWide ? "All Facilities (Campus-Wide)" : facNames.join(", "),
        block_date: data.block_date,
        start_time: data.start_time,
        end_time: data.end_time,
        reason: data.reason,
      };
      demo.blackouts.push(blk);
      return blk;
    },

    async deleteBlackout(id) {
      if (mode === "live") return await request("DELETE", `/api/blackouts/${id}`);
      demo.blackouts = demo.blackouts.filter((b) => b.id !== Number(id));
    },

    async getAnnouncements() {
      if (mode === "live") return (await request("GET", "/api/announcements")).announcements;
      const u = currentDemoUser();
      if (u.role === "ADMIN") return demo.announcements;
      return demo.announcements.filter(
        (a) => a.audience_scope === "ALL" || (u.is_student_leader && a.audience_scope === "STUDENT_LEADERS")
      );
    },

    async createAnnouncement(data) {
      if (mode === "live") return (await request("POST", "/api/announcements", data)).announcement;
      const item = {
        id: Math.max(0, ...demo.announcements.map((a) => a.id)) + 1,
        title: data.title,
        body: data.body,
        category: data.category || "ADVISORY",
        audience_scope: data.audience_scope || "ALL",
        is_pinned: Boolean(data.is_pinned),
        publisher_name: currentDemoUser().name,
        created_at: new Date().toISOString().slice(0, 19).replace("T", " "),
      };
      demo.announcements.unshift(item);
      return item;
    },

    async togglePinAnnouncement(id, isPinned) {
      if (mode === "live") return (await request("PATCH", `/api/announcements/${id}`, { is_pinned: isPinned })).announcement;
      const a = demo.announcements.find((x) => x.id === Number(id));
      if (a) a.is_pinned = Boolean(isPinned);
      return a;
    },

    async deleteAnnouncement(id) {
      if (mode === "live") return await request("DELETE", `/api/announcements/${id}`);
      demo.announcements = demo.announcements.filter((a) => a.id !== Number(id));
    },

    async getEvents() {
      if (mode === "live") return (await request("GET", "/api/events")).events;
      const uid = currentDemoUser().id;
      return demo.events.map((e) => ({
        ...e,
        rsvp_count: e.rsvp_user_ids.length,
        is_rsvped: e.rsvp_user_ids.includes(uid),
      }));
    },

    async toggleRsvp(eventId) {
      if (mode === "live") return await request("POST", `/api/events/${eventId}/rsvp`);
      const ev = demo.events.find((e) => e.id === Number(eventId));
      if (!ev) throw new Error("Event not found.");
      const uid = currentDemoUser().id;
      if (ev.rsvp_user_ids.includes(uid)) {
        ev.rsvp_user_ids = ev.rsvp_user_ids.filter((x) => x !== uid);
      } else {
        ev.rsvp_user_ids.push(uid);
      }
      return { event_id: ev.id, is_rsvped: ev.rsvp_user_ids.includes(uid), rsvp_count: ev.rsvp_user_ids.length };
    },

    async getStudents() {
      if (mode === "live") return (await request("GET", "/api/admin/students")).students;
      return demo.users.filter((u) => u.role === "STUDENT");
    },

    async toggleLeaderBadge(studentId, enable, orgName) {
      if (mode === "live") {
        return (await request("PATCH", `/api/admin/students/${studentId}/leader-badge`, {
          is_student_leader: enable,
          organization_name: orgName,
        })).student;
      }
      const st = demo.users.find((u) => u.id === Number(studentId));
      if (!st) throw new Error("Student not found.");
      st.is_student_leader = Boolean(enable);
      st.organization_name = enable ? (orgName || st.organization_name || "Accredited Student Organization") : st.organization_name;
      st.digital_id_qr_payload = `QCU-PORTAL|ID:${st.id}|NO:${st.student_number}|ROLE:STUDENT|LEADER:${st.is_student_leader ? 1 : 0}`;
      return st;
    },

    async getAuditLogs() {
      if (mode === "live") return (await request("GET", "/api/admin/audit-logs")).audit_logs;
      return demo.audit_logs;
    },

    async resetDemo() {
      if (mode === "live") return await request("POST", "/api/admin/reset-demo");
      demo = window.QcuData.createDemoState();
      return { message: "Demo state reset." };
    },
  };
})();
