(function () {
  "use strict";

  const STORE_KEY = "basma_bookings_v1";
  const SETTINGS_KEY = "basma_settings_v1";
  const AUTH_KEY = "basma_admin_auth";

  const SERVICES = [
    { key: "checkup", name: "فحص شامل واستشارة خاصة", meta: "30 دقيقة" },
    { key: "implant", name: "زراعة الأسنان الرقمية", meta: "60 دقيقة" },
    { key: "veneers", name: "العدسات الخزفية الدقيقة", meta: "جلستان" },
    { key: "aligners", name: "التقويم الشفاف الرقمي", meta: "45 دقيقة" },
    { key: "whitening", name: "تبييض الأسنان الضوئي الآمن", meta: "45 دقيقة" },
    { key: "root", name: "العلاج المجهري للجذور", meta: "60 دقيقة" }
  ];

  const DOCTORS = [
    { key: "any", name: "أول أخصائي متاح", spec: "تنسيق مباشر" },
    { key: "karim", name: "د. كريم بن علي", spec: "زراعة الأسنان وجراحة الفم" },
    { key: "yassine", name: "د. ياسين منصوري", spec: "التركيبات الخزفية والتقويم الرقمي" }
  ];

  const DEFAULT_SETTINGS = {
    name: "استوديو بسمة لطب الأسنان",
    phone: "0550 12 01 20",
    address: "شارع الاستقلال، حي النخيل، الطابق الأول",
    pin: "2026"
  };

  const SEED_BOOKINGS = [
    {
      id: "BS-48210",
      service: "زراعة الأسنان الرقمية",
      doctor: "د. كريم بن علي",
      date: "2026-12-31",
      dateLabel: "الخميس 31 ديسمبر",
      time: "10:30",
      name: "أمين بن صالح",
      phone: "+213 550 44 12 90",
      status: "confirmed",
      createdAt: "2026-12-30T09:15:00Z"
    },
    {
      id: "BS-48195",
      service: "العدسات الخزفية الدقيقة",
      doctor: "د. ياسين منصوري",
      date: "2027-01-02",
      dateLabel: "السبت 2 جانفي",
      time: "14:00",
      name: "يوسف مرابط",
      phone: "+213 661 23 87 11",
      status: "pending",
      createdAt: "2026-12-30T10:20:00Z"
    },
    {
      id: "BS-48162",
      service: "التقويم الشفاف الرقمي",
      doctor: "د. ياسين منصوري",
      date: "2027-01-03",
      dateLabel: "الأحد 3 جانفي",
      time: "12:00",
      name: "نديم بوعلام",
      phone: "+213 770 81 55 02",
      status: "pending",
      createdAt: "2026-12-30T11:05:00Z"
    },
    {
      id: "BS-48088",
      service: "فحص شامل واستشارة خاصة",
      doctor: "أول أخصائي متاح",
      date: "2026-12-29",
      dateLabel: "الثلاثاء 29 ديسمبر",
      time: "16:00",
      name: "سمير حداد",
      phone: "+213 555 90 13 44",
      status: "completed",
      createdAt: "2026-12-28T15:00:00Z"
    }
  ];

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  let bookings = [];
  let filterStatus = "all";
  let searchQuery = "";
  let apiMode = false;

  function loadSettings() {
    try {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}") };
    } catch (_) {
      return { ...DEFAULT_SETTINGS };
    }
  }

  function saveSettings(s) {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  }

  function loadLocalBookings() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) return JSON.parse(raw);
      localStorage.setItem(STORE_KEY, JSON.stringify(SEED_BOOKINGS));
      return [...SEED_BOOKINGS];
    } catch (_) {
      return [...SEED_BOOKINGS];
    }
  }

  function saveLocalBookings() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(bookings));
    } catch (_) {}
  }

  async function syncFromApiIfAvailable() {
    try {
      const res = await fetch("/api/bookings", { headers: { Accept: "application/json" } });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.bookings)) {
        bookings = data.bookings;
        apiMode = true;
        saveLocalBookings();
        $("#storage-pill").textContent = "متصل بقاعدة بيانات Cloudflare D1";
        renderBookings();
      }
    } catch (_) {
      // Running locally or without Pages Functions D1 binding — stay cleanly on localStorage
    }
  }

  function renderKpis() {
    const total = bookings.length;
    const pending = bookings.filter((b) => b.status === "pending").length;
    const confirmed = bookings.filter((b) => b.status === "confirmed").length;
    const completed = bookings.filter((b) => b.status === "completed").length;
    $("#kpi-total").textContent = total;
    $("#kpi-pending").textContent = pending;
    $("#kpi-confirmed").textContent = confirmed;
    $("#kpi-completed").textContent = completed;
  }

  function escapeHtml(str) {
    return String(str || "").replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" }[c]));
  }

  function renderBookings() {
    renderKpis();
    const q = searchQuery.trim().toLowerCase();
    const list = bookings.filter((b) => {
      if (filterStatus !== "all" && b.status !== filterStatus) return false;
      if (!q) return true;
      return (
        String(b.name || "").toLowerCase().includes(q) ||
        String(b.phone || "").toLowerCase().includes(q) ||
        String(b.id || "").toLowerCase().includes(q) ||
        String(b.service || "").toLowerCase().includes(q)
      );
    });

    const tbody = $("#bookings-tbody");
    tbody.innerHTML = "";
    $("#empty-state").hidden = list.length > 0;

    list.forEach((b) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td class="ltr"><strong>${escapeHtml(b.id)}</strong></td>
        <td class="patient-cell">
          <strong>${escapeHtml(b.name)}</strong>
          <small class="ltr">${escapeHtml(b.phone)}</small>
        </td>
        <td>${escapeHtml(b.service)}</td>
        <td>${escapeHtml(b.doctor)}</td>
        <td>
          <strong>${escapeHtml(b.dateLabel || b.date)}</strong>
          <small class="ltr" style="display:block;color:var(--muted)">${escapeHtml(b.time)}</small>
        </td>
        <td>
          <select class="status-select ${escapeHtml(b.status)}" data-id="${escapeHtml(b.id)}" aria-label="حالة الحجز">
            <option value="pending" ${b.status === "pending" ? "selected" : ""}>قيد الانتظار</option>
            <option value="confirmed" ${b.status === "confirmed" ? "selected" : ""}>مؤكد</option>
            <option value="completed" ${b.status === "completed" ? "selected" : ""}>مكتمل</option>
            <option value="cancelled" ${b.status === "cancelled" ? "selected" : ""}>ملغي</option>
          </select>
        </td>
        <td>
          <button type="button" class="del-btn" data-del="${escapeHtml(b.id)}">حذف</button>
        </td>`;
      tbody.appendChild(tr);
    });
  }

  function renderLists() {
    $("#services-list").innerHTML = SERVICES.map(
      (s) => `<li><strong>${s.name}</strong><span>${s.meta}</span></li>`
    ).join("");
    $("#doctors-list").innerHTML = DOCTORS.filter((d) => d.key !== "any")
      .map((d) => `<li><strong>${d.name}</strong><span>${d.spec}</span></li>`)
      .join("");
  }

  function fillModalSelects() {
    $("#m-service").innerHTML = SERVICES.map((s) => `<option value="${s.name}">${s.name}</option>`).join("");
    $("#m-doctor").innerHTML = DOCTORS.map((d) => `<option value="${d.name}">${d.name}</option>`).join("");
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    $("#m-date").value = tomorrow.toISOString().slice(0, 10);
  }

  function fillSettingsForm() {
    const s = loadSettings();
    $("#s-name").value = s.name;
    $("#s-phone").value = s.phone;
    $("#s-address").value = s.address;
    $("#s-pin").value = s.pin;
  }

  function unlock() {
    $("#lock-screen").hidden = true;
    $("#app").hidden = false;
    bookings = loadLocalBookings();
    renderBookings();
    renderLists();
    fillModalSelects();
    fillSettingsForm();
    syncFromApiIfAvailable();
  }

  function initAuth() {
    if (sessionStorage.getItem(AUTH_KEY) === "1") {
      unlock();
      return;
    }
    $("#login-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const entered = $("#pin-input").value.trim();
      const expected = loadSettings().pin || "2026";
      if (entered === expected) {
        sessionStorage.setItem(AUTH_KEY, "1");
        $("#login-err").classList.remove("show");
        unlock();
      } else {
        $("#login-err").classList.add("show");
      }
    });
  }

  function initEvents() {
    const titles = {
      bookings: ["الحجوزات والمواعيد", "إدارة طلبات الحجز الواردة من الموقع وحالات المواعيد."],
      services: ["العلاجات والأطباء", "نظرة سريعة على الخدمات والأخصائيين في الاستوديو."],
      settings: ["ساعات العمل والإعدادات", "بيانات الاستوديو الأساسية وإعداد رمز دخول الإدارة."]
    };

    $$(".nav-item").forEach((btn) =>
      btn.addEventListener("click", () => {
        const v = btn.dataset.view;
        $$(".nav-item").forEach((b) => b.classList.toggle("active", b === btn));
        $$(".view").forEach((sec) => sec.classList.toggle("active", sec.id === `view-${v}`));
        $("#view-title").textContent = titles[v][0];
        $("#view-sub").textContent = titles[v][1];
      })
    );

    $("#logout-btn").addEventListener("click", () => {
      sessionStorage.removeItem(AUTH_KEY);
      location.reload();
    });

    $("#search-input").addEventListener("input", (e) => {
      searchQuery = e.target.value;
      renderBookings();
    });

    $$("#status-filters .chip").forEach((chip) =>
      chip.addEventListener("click", () => {
        filterStatus = chip.dataset.status;
        $$("#status-filters .chip").forEach((c) => c.classList.toggle("active", c === chip));
        renderBookings();
      })
    );

    $("#bookings-tbody").addEventListener("change", (e) => {
      const sel = e.target.closest(".status-select");
      if (!sel) return;
      const id = sel.dataset.id;
      const next = sel.value;
      const item = bookings.find((b) => b.id === id);
      if (!item) return;
      item.status = next;
      saveLocalBookings();
      renderBookings();
      if (apiMode) {
        fetch(`/api/bookings/${encodeURIComponent(id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: next })
        }).catch(() => {});
      }
    });

    $("#bookings-tbody").addEventListener("click", (e) => {
      const del = e.target.closest("[data-del]");
      if (!del) return;
      const id = del.dataset.del;
      bookings = bookings.filter((b) => b.id !== id);
      saveLocalBookings();
      renderBookings();
      if (apiMode) {
        fetch(`/api/bookings/${encodeURIComponent(id)}`, { method: "DELETE" }).catch(() => {});
      }
    });

    // Modal
    const modal = $("#modal");
    const openModal = () => (modal.hidden = false);
    const closeModal = () => (modal.hidden = true);
    $("#open-add-btn").addEventListener("click", openModal);
    $("#close-modal").addEventListener("click", closeModal);
    $("#cancel-modal").addEventListener("click", closeModal);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });

    $("#add-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const rec = {
        id: "BS-" + Math.floor(10000 + Math.random() * 90000),
        name: $("#m-name").value.trim(),
        phone: $("#m-phone").value.trim(),
        service: $("#m-service").value,
        doctor: $("#m-doctor").value,
        date: $("#m-date").value,
        dateLabel: $("#m-date").value,
        time: $("#m-time").value,
        status: "confirmed",
        createdAt: new Date().toISOString()
      };
      bookings.unshift(rec);
      saveLocalBookings();
      renderBookings();
      if (apiMode) {
        fetch("/api/bookings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(rec)
        }).catch(() => {});
      }
      e.target.reset();
      fillModalSelects();
      closeModal();
    });

    // Export CSV
    $("#export-btn").addEventListener("click", () => {
      const header = ["id", "name", "phone", "service", "doctor", "date", "time", "status"];
      const rows = [header.join(",")].concat(
        bookings.map((b) =>
          header.map((k) => `"${String(b[k] || "").replace(/"/g, '""')}"`).join(",")
        )
      );
      const blob = new Blob(["\uFEFF" + rows.join("\n")], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "basma-bookings.csv";
      a.click();
      URL.revokeObjectURL(url);
    });

    // Settings
    $("#settings-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const s = {
        name: $("#s-name").value.trim() || DEFAULT_SETTINGS.name,
        phone: $("#s-phone").value.trim() || DEFAULT_SETTINGS.phone,
        address: $("#s-address").value.trim() || DEFAULT_SETTINGS.address,
        pin: $("#s-pin").value.trim() || DEFAULT_SETTINGS.pin
      };
      saveSettings(s);
      $("#saved-msg").textContent = "تم حفظ الإعدادات بنجاح.";
      setTimeout(() => ($("#saved-msg").textContent = ""), 2500);
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initAuth();
    initEvents();
  });
})();
