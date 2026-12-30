(function () {
  "use strict";

  const STORE_KEY = "basma_bookings_v1";
  const CMS_KEY = "basma_cms_v1";
  const POSTS_KEY = "basma_posts_v1";
  const AUTH_STORE_KEY = "basma_admin_cred_v2";
  const LOCK_KEY = "basma_admin_lockout_v2";
  const SESSION_KEY = "basma_admin_session_v2";

  const IDLE_TIMEOUT_MS = 15 * 60 * 1000; // 15 min inactivity auto-lock
  const MAX_FAILS = 5;
  const LOCKOUT_MS = 60 * 1000; // 60 sec brute-force lockout

  // Default credential stores only the salted SHA-256 hash — zero plaintext password in source!
  const DEFAULT_CRED = {
    username: "admin",
    salt: "basma_studio_v2_salt_9f3c",
    hash: "b02f71f66528f47311370a7dead9702a42329fc1503b5d36fbe233a6ac21b1b2",
    isDefault: true
  };

  const DEFAULT_CMS = {
    "studio.brandName": "بسمة",
    "hero.kicker": "طب الأسنان التجميلي والرقمي · 3D",
    "hero.title1": "ابتسامة طبيعية",
    "hero.title2": "تنسجم مع ملامحك",
    "hero.lead": "تخطيط ثلاثي الأبعاد ورعاية هادئة دقيقة داخل مساحة صُممت لراحتك.",
    "hero.cta": "احجز استشارتك الخاصة",
    "treatments.kicker": "العلاجات المتخصصة · 3D",
    "treatments.title": "دقة هندسية بملمس طبيعي",
    "treatments.intro": "تُصمم كل حالة رقمياً بأبعاد ثلاثية قبل البدء، باستخدام خزف سويسري شفاف وتيتانيوم حيوي عالي النقاء.",
    "t1.title": "زراعة الأسنان الرقمية",
    "t1.meta": "تيتانيوم سويسري · تاج زيركونيوم",
    "t1.desc": "تعويض جذري فائق الثبات يُخطط ثلاثي الأبعاد ليتكامل مع العظم واللثة كأنه سن طبيعي تماماً.",
    "t2.title": "العدسات الخزفية الدقيقة",
    "t2.meta": "سماكة 0.2 مم · شفافية المينا",
    "t2.desc": "قشور خزفية فائقة الرقة تُنحت يدوياً ورقمياً لتصحيح اللون والتناسق مع الحفاظ على بنية السن.",
    "t3.title": "التقويم الشفاف الرقمي",
    "t3.meta": "بوليمر طبي شفاف · بدون أسلاك",
    "t3.desc": "سلسلة قوالب شفافة مصممة بمحاكاة ثلاثية الأبعاد تمنحك اصطفافاً متوازناً بهدوء وراحة يومية.",
    "lab.title": "شاهد خطة علاجك بأبعاد ثلاثية قبل أول إجراء",
    "lab.desc": "نستبدل الطبعات التقليدية المزعجة بماسح ضوئي رقمي يلتقط 6,000 صورة في الثانية لبناء مجسم ثلاثي الأبعاد دقيق لأسنانك.",
    "posts.title": "أحدث المقالات والعروض",
    "posts.intro": "نصائح طبية موثوقة وأخبار الاستوديو والعروض الموسمية، تُدار وتُحدَّث مباشرة من لوحة التحكم.",
    "studio.title": "مساحة صُممت لتزيل رهبة عيادات الأسنان",
    "studio.desc": "صممنا استوديو بسمة بروح معمارية دافئة وإضاءة طبيعية هادئة. نخصص وقتاً كاملاً لكل مراجع دون ازدحام في صالة الانتظار، ونشرح كل تفصيل بوضوح تام.",
    "contact.phone": "0550 12 01 20",
    "contact.address": "شارع الاستقلال، حي النخيل، الطابق الأول"
  };

  const DEFAULT_POSTS = [
    {
      id: "post-1",
      title: "كيف تختار درجة التبييض المناسبة للون بشرتك؟",
      category: "نصيحة طبية",
      date: "2026-12-28",
      excerpt: "دليل هادئ لفهم الفرق بين درجات A2 الطبيعية وA1 المتوازنة وBL2 الخزفية دون مبالغة.",
      content:
        "اختيار درجة بياض الأسنان لا يعني بالضرورة الوصول إلى أشد درجات البياض، بل اختيار درجة تنسجم مع بياض العينين ولون البشرة الطبيعي.\n\nفي استوديو بسمة نبدأ دائماً بمعاينة ضوئية هادئة للدرجات (A2 للدفء الطبيعي، A1 للإشراقة المتوازنة، وBL2 للبياض الناصع)، مع حماية كاملة لطبقة المينا ومنع التحسس بعد الجلسة.",
      image: "assets/3d-veneer.jpg",
      status: "published"
    },
    {
      id: "post-2",
      title: "التقويم الشفاف أم التقليدي؟ مقارنة دقيقة لراحتك",
      category: "علاجات 3D",
      date: "2026-12-24",
      excerpt: "تعرّف على مزايا القوالب الشفافة المصممة رقمياً بالمسح ثلاثي الأبعاد دون أسلاك معدنية.",
      content:
        "بفضل تقنية المسح الرقمي ثلاثي الأبعاد، أصبح بإمكانك رؤية النتيجة المتوقعة لاصطفاف أسنانك قبل بدء العلاج.\n\nيتميز التقويم الشفاف بسهولة إزالته أثناء الأكل وتنظيف الأسنان، وشفافيته العالية التي تجعله شبه غير مرئي في الاجتماعات والحياة اليومية.",
      image: "assets/3d-aligner.jpg",
      status: "published"
    },
    {
      id: "post-3",
      title: "عرض الاستشارة الرقمية المجانية للشهر الحالي",
      category: "عرض خاص",
      date: "2026-12-20",
      excerpt: "احجز استشارتك الخاصة واحصل على فحص سريري أولي مع خطة علاج واضحة ومفصلة.",
      content:
        "نرحب بكم في استوديو بسمة لتجربة رعاية أسنان هادئة بدون انتظار طويل. يشمل هذا العرض الاستشارة السريرية الأولى وشرح كافة خيارات الزراعة الرقمية أو التجميل أو التقويم الشفاف مع جدول دفعات مرن بدون فوائد.",
      image: "assets/suite.jpg",
      status: "published"
    }
  ];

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
  let posts = [];
  let cms = {};
  let filterStatus = "all";
  let searchQuery = "";
  let apiMode = false;
  let idleTimer = null;
  let lockTimer = null;

  /* ---------- Crypto & Sanitization Helpers ---------- */
  async function sha256Hex(str) {
    const enc = new TextEncoder().encode(str);
    const buf = await crypto.subtle.digest("SHA-256", enc);
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  function randomHex(bytes = 16) {
    const arr = new Uint8Array(bytes);
    crypto.getRandomValues(arr);
    return Array.from(arr)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  function escapeHtml(str) {
    return String(str || "").replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function safeImageUrl(url) {
    const u = String(url || "").trim();
    if (/^(https?:\/\/|data:image\/(?:png|jpeg|jpg|webp);base64,|assets\/)/i.test(u)) return u;
    return "";
  }

  function loadCred() {
    try {
      const raw = JSON.parse(localStorage.getItem(AUTH_STORE_KEY) || "null");
      if (raw && raw.username && raw.salt && raw.hash) return raw;
    } catch (_) {}
    return { ...DEFAULT_CRED };
  }

  function getLockState() {
    try {
      return JSON.parse(localStorage.getItem(LOCK_KEY) || '{"fails":0,"until":0}');
    } catch (_) {
      return { fails: 0, until: 0 };
    }
  }

  function setLockState(st) {
    try {
      localStorage.setItem(LOCK_KEY, JSON.stringify(st));
    } catch (_) {}
  }

  function createSession() {
    const sess = { token: randomHex(20), exp: Date.now() + IDLE_TIMEOUT_MS };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(sess));
  }

  function hasValidSession() {
    try {
      const s = JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null");
      return Boolean(s && s.token && s.exp > Date.now());
    } catch (_) {
      return false;
    }
  }

  function touchSession() {
    try {
      const s = JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null");
      if (s && s.token) {
        s.exp = Date.now() + IDLE_TIMEOUT_MS;
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(s));
      }
    } catch (_) {}
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      logout();
    }, IDLE_TIMEOUT_MS);
  }

  function logout() {
    sessionStorage.removeItem(SESSION_KEY);
    clearTimeout(idleTimer);
    $("#app").hidden = true;
    $("#lock-screen").hidden = false;
    $("#pass-input").value = "";
  }

  function passwordScore(pw) {
    let score = 0;
    if (pw.length >= 8) score++;
    if (pw.length >= 12) score++;
    if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
    if (/\d/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    return Math.min(4, score);
  }

  /* ---------- Data Loaders ---------- */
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

  function loadLocalPosts() {
    try {
      const raw = localStorage.getItem(POSTS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
      localStorage.setItem(POSTS_KEY, JSON.stringify(DEFAULT_POSTS));
      return [...DEFAULT_POSTS];
    } catch (_) {
      return [...DEFAULT_POSTS];
    }
  }

  function saveLocalPosts() {
    try {
      localStorage.setItem(POSTS_KEY, JSON.stringify(posts));
    } catch (_) {}
    pushContentToApi();
  }

  function loadLocalCms() {
    try {
      const raw = JSON.parse(localStorage.getItem(CMS_KEY) || "{}");
      return { ...DEFAULT_CMS, ...raw };
    } catch (_) {
      return { ...DEFAULT_CMS };
    }
  }

  function saveLocalCms() {
    try {
      localStorage.setItem(CMS_KEY, JSON.stringify(cms));
    } catch (_) {}
    pushContentToApi();
  }

  function pushContentToApi() {
    fetch("/api/content", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cms, posts })
    }).catch(() => {});
  }

  async function syncFromApiIfAvailable() {
    try {
      const [bRes, cRes] = await Promise.all([
        fetch("/api/bookings", { headers: { Accept: "application/json" } }).catch(() => null),
        fetch("/api/content", { headers: { Accept: "application/json" } }).catch(() => null)
      ]);
      if (bRes && bRes.ok) {
        const data = await bRes.json();
        if (Array.isArray(data.bookings)) {
          bookings = data.bookings;
          apiMode = true;
          saveLocalBookings();
          $("#storage-pill").textContent = "متصل بـ Cloudflare D1";
          renderBookings();
        }
      }
      if (cRes && cRes.ok) {
        const cd = await cRes.json();
        if (cd && cd.ok) {
          if (cd.cms) {
            cms = { ...DEFAULT_CMS, ...cd.cms };
            localStorage.setItem(CMS_KEY, JSON.stringify(cms));
            fillCmsForm();
          }
          if (Array.isArray(cd.posts)) {
            posts = cd.posts;
            localStorage.setItem(POSTS_KEY, JSON.stringify(posts));
            renderPostsAdmin();
          }
        }
      }
    } catch (_) {}
  }

  /* ---------- Renderers ---------- */
  function renderBookings() {
    $("#kpi-total").textContent = bookings.length;
    $("#kpi-pending").textContent = bookings.filter((b) => b.status === "pending").length;
    $("#kpi-confirmed").textContent = bookings.filter((b) => b.status === "confirmed").length;
    $("#kpi-completed").textContent = bookings.filter((b) => b.status === "completed").length;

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
        <td><button type="button" class="del-btn" data-del="${escapeHtml(b.id)}">حذف</button></td>`;
      tbody.appendChild(tr);
    });
  }

  function renderPostsAdmin() {
    const pub = posts.filter((p) => p.status !== "draft").length;
    const draft = posts.length - pub;
    $("#kpi-posts-total").textContent = posts.length;
    $("#kpi-posts-pub").textContent = pub;
    $("#kpi-posts-draft").textContent = draft;

    const grid = $("#posts-admin-grid");
    grid.innerHTML = "";
    $("#posts-empty").hidden = posts.length > 0;

    posts.forEach((p) => {
      const isPub = p.status !== "draft";
      const card = document.createElement("article");
      card.className = "post-admin-card";
      const imgUrl = safeImageUrl(p.image);
      card.innerHTML = `
        ${imgUrl ? `<div class="post-admin-media"><img src="${escapeHtml(imgUrl)}" alt="" /></div>` : ""}
        <div class="post-admin-body">
          <div class="post-admin-meta">
            <span class="status-pill ${isPub ? "published" : "draft"}">${isPub ? "منشور" : "مسودة"}</span>
            <span class="ltr" style="color:var(--muted)">${escapeHtml(p.date || "")}</span>
          </div>
          <h3>${escapeHtml(p.title)}</h3>
          <p>${escapeHtml(p.excerpt)}</p>
          <div class="post-admin-actions">
            <div style="display:flex;gap:6px">
              <button type="button" class="pill-outline btn-xs" data-edit-post="${escapeHtml(p.id)}">تعديل</button>
              <button type="button" class="pill-outline btn-xs" data-toggle-post="${escapeHtml(p.id)}">${isPub ? "إخفاء" : "نشر"}</button>
            </div>
            <button type="button" class="del-btn" data-del-post="${escapeHtml(p.id)}">حذف</button>
          </div>
        </div>`;
      grid.appendChild(card);
    });
  }

  function fillCmsForm() {
    $$("[data-cms-field]").forEach((el) => {
      const k = el.getAttribute("data-cms-field");
      el.value = cms[k] ?? DEFAULT_CMS[k] ?? "";
    });
  }

  function renderLists() {
    $("#services-list").innerHTML = SERVICES.map(
      (s) => `<li><strong>${escapeHtml(s.name)}</strong><span>${escapeHtml(s.meta)}</span></li>`
    ).join("");
    $("#doctors-list").innerHTML = DOCTORS.filter((d) => d.key !== "any")
      .map((d) => `<li><strong>${escapeHtml(d.name)}</strong><span>${escapeHtml(d.spec)}</span></li>`)
      .join("");
  }

  function fillModalSelects() {
    $("#m-service").innerHTML = SERVICES.map((s) => `<option value="${escapeHtml(s.name)}">${escapeHtml(s.name)}</option>`).join("");
    $("#m-doctor").innerHTML = DOCTORS.map((d) => `<option value="${escapeHtml(d.name)}">${escapeHtml(d.name)}</option>`).join("");
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    $("#m-date").value = tomorrow.toISOString().slice(0, 10);
  }

  function openView(v) {
    const titles = {
      bookings: ["الحجوزات والمواعيد", "إدارة طلبات الحجز الواردة من الموقع وحالات المواعيد."],
      posts: ["المنشورات والمقالات", "أضف أو عدّل أو أخفِ المنشورات والعروض التي تظهر في الموقع العام."],
      cms: ["نصوص الموقع والأوصاف", "عدّل العناوين والأوصاف وزر الحجز ومعلومات التواصل مباشرة."],
      services: ["العلاجات والأطباء", "نظرة سريعة على الخدمات والأخصائيين في الاستوديو."],
      settings: ["الأمان والإعدادات", "تغيير كلمة المرور المشفرة ومراجعة إجراءات الحماية."]
    };
    $$(".nav-item").forEach((b) => b.classList.toggle("active", b.dataset.view === v));
    $$(".view").forEach((sec) => sec.classList.toggle("active", sec.id === `view-${v}`));
    $("#view-title").textContent = titles[v][0];
    $("#view-sub").textContent = titles[v][1];
    $("#topbar-actions-bookings").hidden = v !== "bookings";
    $("#topbar-actions-posts").hidden = v !== "posts";
    $("#topbar-actions-cms").hidden = v !== "cms";
  }

  function unlock() {
    $("#lock-screen").hidden = true;
    $("#app").hidden = false;
    const cred = loadCred();
    $("#default-pw-banner").hidden = !cred.isDefault;
    $("#sec-user").value = cred.username;

    bookings = loadLocalBookings();
    posts = loadLocalPosts();
    cms = loadLocalCms();

    renderBookings();
    renderPostsAdmin();
    fillCmsForm();
    renderLists();
    fillModalSelects();
    touchSession();
    syncFromApiIfAvailable();
  }

  /* ---------- Auth & Lockout ---------- */
  function updateLockoutUI() {
    clearInterval(lockTimer);
    const errEl = $("#login-err");
    const btn = $("#login-btn");

    const tick = () => {
      const st = getLockState();
      const rem = Math.ceil((st.until - Date.now()) / 1000);
      if (rem > 0) {
        btn.disabled = true;
        errEl.textContent = `تم قفل الدخول مؤقتاً بسبب محاولات متكررة. حاول بعد ${rem} ثانية.`;
        errEl.classList.add("show");
        return true;
      }
      btn.disabled = false;
      clearInterval(lockTimer);
      return false;
    };

    if (tick()) {
      lockTimer = setInterval(tick, 1000);
    }
  }

  function initAuth() {
    if (hasValidSession()) {
      unlock();
      return;
    }
    updateLockoutUI();

    $("#login-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const st = getLockState();
      if (st.until > Date.now()) {
        updateLockoutUI();
        return;
      }
      const u = $("#user-input").value.trim();
      const pw = $("#pass-input").value;
      const cred = loadCred();
      const attemptHash = await sha256Hex(`${cred.salt}:${pw}`);

      if (u === cred.username && attemptHash === cred.hash) {
        setLockState({ fails: 0, until: 0 });
        $("#login-err").classList.remove("show");
        createSession();
        unlock();
      } else {
        const nextFails = (st.fails || 0) + 1;
        if (nextFails >= MAX_FAILS) {
          setLockState({ fails: 0, until: Date.now() + LOCKOUT_MS });
          updateLockoutUI();
        } else {
          setLockState({ fails: nextFails, until: 0 });
          const left = MAX_FAILS - nextFails;
          $("#login-err").textContent = `بيانات الدخول غير صحيحة. المحاولات المتبقية: ${left}`;
          $("#login-err").classList.add("show");
        }
      }
    });
  }

  /* ---------- Post Editor Helpers ---------- */
  function openPostEditor(post = null) {
    const modal = $("#post-editor-modal");
    $("#post-modal-title").textContent = post ? "تعديل المنشور" : "إضافة منشور جديد";
    $("#p-id").value = post ? post.id : "";
    $("#p-title").value = post ? post.title : "";
    $("#p-category").value = post ? post.category : "نصيحة طبية";
    $("#p-status").value = post ? post.status : "published";
    $("#p-date").value = post ? post.date : new Date().toISOString().slice(0, 10);
    $("#p-image").value = post ? post.image || "" : "";
    $("#p-img-preset").value = "";
    $("#p-excerpt").value = post ? post.excerpt : "";
    $("#p-content").value = post ? post.content || "" : "";
    modal.hidden = false;
  }

  function initEvents() {
    // Track user activity to reset 15-minute auto-lock timer
    ["mousemove", "keydown", "click", "touchstart"].forEach((evt) =>
      document.addEventListener(evt, () => {
        if (!$("#app").hidden) touchSession();
      }, { passive: true })
    );

    $$(".nav-item").forEach((btn) =>
      btn.addEventListener("click", () => openView(btn.dataset.view))
    );

    $("#goto-security-btn")?.addEventListener("click", () => openView("settings"));
    $("#logout-btn").addEventListener("click", logout);
    $("#lock-now-btn").addEventListener("click", logout);

    // Bookings filters & actions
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
      const item = bookings.find((b) => b.id === sel.dataset.id);
      if (!item) return;
      item.status = sel.value;
      saveLocalBookings();
      renderBookings();
      if (apiMode) {
        fetch(`/api/bookings/${encodeURIComponent(item.id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: item.status })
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

    // Add Booking Modal
    const modal = $("#modal");
    const closeModal = () => (modal.hidden = true);
    $("#open-add-btn").addEventListener("click", () => (modal.hidden = false));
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

    // Posts Manager Events
    const pModal = $("#post-editor-modal");
    const closePModal = () => (pModal.hidden = true);
    $("#open-post-btn").addEventListener("click", () => openPostEditor(null));
    $("#close-post-modal").addEventListener("click", closePModal);
    $("#cancel-post-modal").addEventListener("click", closePModal);
    pModal.addEventListener("click", (e) => {
      if (e.target === pModal) closePModal();
    });

    $("#p-img-preset").addEventListener("change", (e) => {
      if (e.target.value) $("#p-image").value = e.target.value;
    });

    // Client-side image compression for uploaded post images (keeps localStorage fast & small)
    $("#p-file").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const im = new Image();
        im.onload = () => {
          const maxW = 900;
          const scale = im.width > maxW ? maxW / im.width : 1;
          const c = document.createElement("canvas");
          c.width = Math.round(im.width * scale);
          c.height = Math.round(im.height * scale);
          c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
          $("#p-image").value = c.toDataURL("image/jpeg", 0.78);
        };
        im.src = reader.result;
      };
      reader.readAsDataURL(file);
    });

    $("#post-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const id = $("#p-id").value || "post-" + Date.now();
      const rec = {
        id,
        title: $("#p-title").value.trim(),
        category: $("#p-category").value,
        status: $("#p-status").value,
        date: $("#p-date").value,
        image: safeImageUrl($("#p-image").value),
        excerpt: $("#p-excerpt").value.trim(),
        content: $("#p-content").value.trim()
      };
      const idx = posts.findIndex((p) => p.id === id);
      if (idx >= 0) posts[idx] = rec;
      else posts.unshift(rec);
      saveLocalPosts();
      renderPostsAdmin();
      closePModal();
    });

    $("#posts-admin-grid").addEventListener("click", (e) => {
      const editBtn = e.target.closest("[data-edit-post]");
      if (editBtn) {
        const p = posts.find((x) => x.id === editBtn.dataset.editPost);
        if (p) openPostEditor(p);
        return;
      }
      const togBtn = e.target.closest("[data-toggle-post]");
      if (togBtn) {
        const p = posts.find((x) => x.id === togBtn.dataset.togglePost);
        if (p) {
          p.status = p.status === "draft" ? "published" : "draft";
          saveLocalPosts();
          renderPostsAdmin();
        }
        return;
      }
      const delBtn = e.target.closest("[data-del-post]");
      if (delBtn) {
        posts = posts.filter((x) => x.id !== delBtn.dataset.delPost);
        saveLocalPosts();
        renderPostsAdmin();
      }
    });

    // Live CMS Copy Editor Events
    const saveCmsHandler = () => {
      $$("[data-cms-field]").forEach((el) => {
        cms[el.getAttribute("data-cms-field")] = el.value.trim();
      });
      saveLocalCms();
      const msg = $("#cms-saved-msg");
      msg.textContent = "تم حفظ النصوص وتحديث الموقع بنجاح.";
      msg.classList.remove("err");
      setTimeout(() => (msg.textContent = ""), 3200);
    };

    $("#cms-form").addEventListener("submit", (e) => {
      e.preventDefault();
      saveCmsHandler();
    });
    $("#cms-save-top-btn").addEventListener("click", saveCmsHandler);

    $("#cms-reset-btn").addEventListener("click", () => {
      cms = { ...DEFAULT_CMS };
      fillCmsForm();
      saveLocalCms();
      const msg = $("#cms-saved-msg");
      msg.textContent = "تمت استعادة النصوص الافتراضية.";
      setTimeout(() => (msg.textContent = ""), 2800);
    });

    // Security Form & Password Strength Meter
    $("#sec-new-pw").addEventListener("input", (e) => {
      const s = passwordScore(e.target.value);
      const bar = $("#pw-meter-bar");
      const txt = $("#pw-meter-text");
      const widths = ["0%", "25%", "50%", "75%", "100%"];
      const colors = ["#b5443c", "#b5443c", "#c68b2c", "#5b8d47", "#1f6e4a"];
      const labels = [
        "استخدم حروفاً كبيرة وصغيرة وأرقاماً أو رموزاً.",
        "كلمة مرور ضعيفة جداً",
        "كلمة مرور متوسطة — أضف رموزاً أو أرقاماً",
        "كلمة مرور جيدة",
        "كلمة مرور قوية جداً"
      ];
      bar.style.width = widths[s];
      bar.style.background = colors[s];
      txt.textContent = labels[s];
    });

    $("#security-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const msg = $("#sec-msg");
      const cred = loadCred();
      const curPw = $("#sec-current-pw").value;
      const newUser = $("#sec-user").value.trim();
      const newPw = $("#sec-new-pw").value;
      const confPw = $("#sec-confirm-pw").value;

      const curHash = await sha256Hex(`${cred.salt}:${curPw}`);
      if (curHash !== cred.hash) {
        msg.textContent = "كلمة المرور الحالية غير صحيحة.";
        msg.classList.add("err");
        return;
      }
      if (newUser.length < 3 || newPw.length < 8) {
        msg.textContent = "اسم المستخدم (3+ أحرف) وكلمة المرور (8+ أحرف) مطلوبان.";
        msg.classList.add("err");
        return;
      }
      if (newPw !== confPw) {
        msg.textContent = "تأكيد كلمة المرور غير مطابق.";
        msg.classList.add("err");
        return;
      }

      const newSalt = randomHex(12);
      const newHash = await sha256Hex(`${newSalt}:${newPw}`);
      localStorage.setItem(
        AUTH_STORE_KEY,
        JSON.stringify({ username: newUser, salt: newSalt, hash: newHash, isDefault: false })
      );
      $("#default-pw-banner").hidden = true;
      $("#sec-current-pw").value = "";
      $("#sec-new-pw").value = "";
      $("#sec-confirm-pw").value = "";
      $("#pw-meter-bar").style.width = "0%";
      msg.textContent = "تم تحديث كلمة المرور المشفّرة بنجاح.";
      msg.classList.remove("err");
      setTimeout(() => (msg.textContent = ""), 3500);
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initAuth();
    initEvents();
  });
})();
