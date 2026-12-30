(function () {
  "use strict";

  const SERVICES = [
    { key: "checkup", name: "فحص شامل واستشارة خاصة" },
    { key: "implant", name: "زراعة الأسنان الرقمية" },
    { key: "veneers", name: "العدسات الخزفية الدقيقة" },
    { key: "aligners", name: "التقويم الشفاف الرقمي" },
    { key: "whitening", name: "تبييض الأسنان الضوئي الآمن" },
    { key: "root", name: "العلاج المجهري للجذور" }
  ];

  const DOCTORS = [
    { key: "any", name: "أول أخصائي متاح" },
    { key: "karim", name: "د. كريم بن علي — زراعة وجراحة" },
    { key: "yassine", name: "د. ياسين منصوري — تجميل وتقويم" }
  ];

  const TIMES = ["09:00", "10:30", "12:00", "14:00", "16:00", "18:00"];
  const DAY_NAMES = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  const MONTHS = ["جانفي", "فيفري", "مارس", "أفريل", "ماي", "جوان", "جويلية", "أوت", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  const reduceMotionMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointerMQ = window.matchMedia("(hover: hover) and (pointer: fine)");
  const prefersReducedMotion = () => reduceMotionMQ.matches;

  /* ---------- Working days (skip Friday, Thursday until 14:00) ---------- */
  function upcomingDays(n) {
    const out = [];
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    while (out.length < n) {
      d.setDate(d.getDate() + 1);
      if (d.getDay() === 5) continue;
      out.push(new Date(d));
    }
    return out;
  }
  const DAYS = upcomingDays(6);

  function dayKey(d) {
    return d.toISOString().slice(0, 10);
  }

  function dayLabel(d, i) {
    if (i === 0 && (d - new Date().setHours(0, 0, 0, 0)) / 864e5 < 1.5) return "غداً";
    return DAY_NAMES[d.getDay()];
  }

  function isTaken(day, time, doctor) {
    if (day.getDay() === 4 && parseInt(time, 10) >= 14) return true;
    const s = dayKey(day) + time + doctor;
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h % 3 === 0;
  }

  const state = {
    service: "checkup",
    doctor: "any",
    day: 0,
    time: null
  };

  /* ---------- Header & Mobile Menu ---------- */
  function initHeader() {
    const header = $("#header");
    const links = $$("#nav a");
    const sections = links.map((a) => $(a.getAttribute("href"))).filter(Boolean);

    const onScroll = () => {
      if (header) header.classList.toggle("scrolled", window.scrollY > 36);
      const y = window.scrollY + 150;
      let current = null;
      sections.forEach((sec, i) => {
        if (sec.offsetTop <= y) current = links[i];
      });
      links.forEach((a) => a.classList.toggle("active", a === current));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    const btn = $("#menu-btn");
    const mob = $("#mobile-nav");
    if (btn && mob) {
      btn.addEventListener("click", () => {
        const open = mob.classList.toggle("open");
        btn.setAttribute("aria-expanded", String(open));
      });
      $$("a", mob).forEach((a) =>
        a.addEventListener("click", () => {
          mob.classList.remove("open");
          btn.setAttribute("aria-expanded", "false");
        })
      );
    }
  }

  /* ---------- Tactile 3D Cards + Hero Portrait Subtle Depth ---------- */
  function init3DInteractions() {
    const cards = $$("[data-tilt3d]");
    cards.forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        if (!finePointerMQ.matches || prefersReducedMotion()) return;
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        const rotY = (px - 0.5) * 9;
        const rotX = -(py - 0.5) * 9;
        card.style.transform = `perspective(1100px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translate3d(0, -4px, 0)`;
        card.style.setProperty("--gx", `${(px * 100).toFixed(1)}%`);
        card.style.setProperty("--gy", `${(py * 100).toFixed(1)}%`);
      });
      card.addEventListener("pointerleave", () => {
        card.style.transform = "";
      });
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          card.click();
        }
      });
    });

    // Subtle mouse-driven 3D parallax on full-screen Hero implant (desktop only)
    const heroSec = $("#hero");
    const heroImg = $("#hero-3d-layer img");
    if (heroSec && heroImg) {
      heroSec.addEventListener("pointermove", (e) => {
        if (!finePointerMQ.matches || prefersReducedMotion()) return;
        const r = heroSec.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        heroImg.style.setProperty("--hx", `${(-nx * 18).toFixed(1)}px`);
        heroImg.style.setProperty("--hy", `${(-ny * 14).toFixed(1)}px`);
      });
      heroSec.addEventListener("pointerleave", () => {
        heroImg.style.setProperty("--hx", "0px");
        heroImg.style.setProperty("--hy", "0px");
      });
    }
  }

  /* ---------- Interactive 360° 3D Digital CAD Lab (#cad-canvas) ---------- */
  function initCad3DLab() {
    const canvas = $("#cad-canvas");
    const viewport = $("#lab-viewport");
    const labelEl = $("#cad-label");
    if (!canvas || !viewport) return;

    const ctx = canvas.getContext("2d");
    const COUNT = 2400;

    const LABELS = {
      arch: "نموذج المسح الضوئي للقوس العلوي — CAD 3D",
      implant: "تخطيط الزراعة السويسرية والتاج الخزفي — 3D",
      align: "محاكاة مسار التقويم الشفاف والإطباق — 3D"
    };

    // Build 3 anatomical 3D point-cloud + CAD contour datasets of equal vertex count for smooth 3D morphing
    function generateArchModel() {
      const pts = [];
      const teethCenters = [-0.88, -0.71, -0.55, -0.41, -0.28, -0.15, -0.05, 0.05, 0.15, 0.28, 0.41, 0.55, 0.71, 0.88];
      for (let idx = 0; idx < COUNT; idx++) {
        if (idx < 2050) {
          // 14-tooth parabolic anatomical arch
          const u = (idx / 2050) * 2 - 1;
          const v = ((idx * 137.508) % 360) / 360;
          const ang = u * Math.PI * 0.47;
          const ax = 1.05 * Math.sin(ang);
          const az = -0.92 * Math.cos(ang) + 0.22;
          const nx = Math.sin(ang);
          const nz = -Math.cos(ang);

          let scallop = 0;
          let th = 0.24;
          let tk = 0.16;
          for (let t = 0; t < teethCenters.length; t++) {
            const d = (u - teethCenters[t]) / 0.068;
            const w = Math.exp(-d * d * 1.55);
            if (w > scallop) scallop = w;
            const hPeak = 0.34 - 0.07 * Math.abs(u);
            th = Math.max(th, hPeak * (0.68 + 0.32 * w));
            tk = Math.max(tk, (0.15 + 0.07 * Math.abs(u)) * (0.76 + 0.24 * w));
          }
          const phi = (v - 0.5) * Math.PI * 1.15;
          const groove = (1 - scallop) * 0.045;
          const rad = (tk - groove) * Math.sin(phi);
          const py = -0.12 + th * Math.cos(phi) - 0.05 * scallop * Math.pow(Math.abs(Math.sin(phi)), 3);
          pts.push({
            x: ax + nx * rad,
            y: py,
            z: az + nz * rad,
            gold: v > 0.44 && v < 0.56 ? 1 : scallop > 0.82 ? 0.45 : 0.15
          });
        } else {
          // Precision CAD calibration base ring
          const t = ((idx - 2050) / (COUNT - 2050)) * Math.PI * 2;
          const ringR = idx % 2 === 0 ? 1.24 : 0.86;
          pts.push({
            x: Math.cos(t) * ringR,
            y: -0.34,
            z: Math.sin(t) * ringR - 0.05,
            gold: 0.92
          });
        }
      }
      return pts;
    }

    function generateImplantModel() {
      const pts = [];
      for (let idx = 0; idx < COUNT; idx++) {
        if (idx < 980) {
          // Anatomical 4-cusp molar crown at top (y from +0.16 to +0.96)
          const u = idx / 980;
          const th = ((idx * 137.508) % 360) * (Math.PI / 180);
          const sq = 1 + 0.1 * Math.cos(4 * th - Math.PI);
          let r, y;
          if (u < 0.72) {
            const t = u / 0.72;
            r = (0.44 + 0.21 * Math.sin(t * Math.PI * 0.8)) * sq;
            const cusp = 0.11 * Math.pow(t, 2) * (0.5 - 0.5 * Math.cos(4 * th));
            y = 0.18 + t * 0.64 + cusp;
          } else {
            const t = (u - 0.72) / 0.28;
            r = 0.58 * sq * (1 - 0.96 * t);
            const cusp = 0.11 * (1 - t) * (0.5 - 0.5 * Math.cos(4 * th));
            y = 0.82 - 0.1 * t + cusp;
          }
          pts.push({ x: r * Math.cos(th), y: -y * 0.95 + 0.08, z: r * 0.92 * Math.sin(th), gold: 0.12 });
        } else if (idx < 1260) {
          // Champagne-gold anodized abutment collar
          const u = (idx - 980) / 280;
          const th = ((idx * 97.3) % 360) * (Math.PI / 180);
          const r = 0.36 + 0.08 * Math.sin(u * Math.PI);
          const y = -0.08 + u * 0.18;
          pts.push({ x: r * Math.cos(th), y, z: r * Math.sin(th), gold: 1.0 });
        } else if (idx < 2120) {
          // Helical threaded titanium implant screw root
          const u = (idx - 1260) / 860;
          const th = ((idx * 137.508) % 360) * (Math.PI / 180);
          const baseR = 0.33 * (1 - 0.38 * Math.pow(u, 1.3));
          const phase = u * 8.0 * Math.PI * 2 - th;
          const thread = 0.048 * Math.max(-0.5, Math.cos(phase));
          const r = Math.max(0.03, baseR + thread);
          const y = 0.11 + u * 0.92;
          pts.push({ x: r * Math.cos(th), y, z: r * Math.sin(th), gold: thread > 0.025 ? 0.78 : 0.25 });
        } else {
          // Precision millimeter CAD rings around axis
          const k = idx - 2120;
          const t = (k / (COUNT - 2120)) * Math.PI * 2;
          const ringY = k % 2 === 0 ? -0.35 : 0.55;
          const ringR = k % 2 === 0 ? 0.92 : 0.66;
          pts.push({ x: Math.cos(t) * ringR, y: ringY, z: Math.sin(t) * ringR, gold: 0.9 });
        }
      }
      return pts;
    }

    function generateAlignModel() {
      const pts = generateArchModel();
      // Add subtle dual-shell expansion & golden orthodontic trajectory vectors
      return pts.map((p, idx) => {
        if (idx >= 2050) {
          const k = idx - 2050;
          const seg = k % 14;
          const t = (k / 14) / ((COUNT - 2050) / 14);
          const ang = ((seg / 13) * 2 - 1) * Math.PI * 0.44;
          const r = 0.76 + t * 0.46;
          return {
            x: Math.sin(ang) * r,
            y: -0.05 - Math.sin(t * Math.PI) * 0.12,
            z: -Math.cos(ang) * r * 0.88 + 0.2,
            gold: 1.0
          };
        }
        const shell = idx % 2 === 0 ? 1.0 : 1.09;
        return {
          x: p.x * shell,
          y: p.y + (idx % 2 === 0 ? 0.04 : -0.05),
          z: p.z * shell,
          gold: idx % 2 === 0 ? 0.15 : 0.88
        };
      });
    }

    const MODELS = {
      arch: generateArchModel(),
      implant: generateImplantModel(),
      align: generateAlignModel()
    };

    const current = MODELS.arch.map((p) => ({ ...p }));
    let target = MODELS.arch;

    let rotY = -0.38;
    let rotX = 0.42;
    let velY = 0;
    let velX = 0;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let inView = true;
    let scanPhase = 0;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = viewport.clientWidth || 500;
      const h = viewport.clientHeight || 380;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize, { passive: true });

    // Switch 3D models with smooth 3D morphing
    $$(".lab-mode").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.model;
        if (!MODELS[key]) return;
        target = MODELS[key];
        if (labelEl) labelEl.textContent = LABELS[key];
        $$(".lab-mode").forEach((b) => {
          const on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-selected", String(on));
        });
      });
    });

    // Mouse & Touch 360° Drag (touch-action: pan-y keeps vertical mobile scroll smooth)
    viewport.addEventListener("mousedown", (e) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      viewport.classList.add("dragging");
    });
    window.addEventListener("mousemove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      velY = dx * 0.0075;
      velX = dy * 0.0055;
      rotY += velY;
      rotX = Math.max(-0.85, Math.min(1.05, rotX + velX));
    });
    window.addEventListener("mouseup", () => {
      dragging = false;
      viewport.classList.remove("dragging");
    });

    let tStartX = 0;
    let tStartY = 0;
    let touchRotating = false;
    viewport.addEventListener(
      "touchstart",
      (e) => {
        if (e.touches.length !== 1) return;
        tStartX = lastX = e.touches[0].clientX;
        tStartY = lastY = e.touches[0].clientY;
        touchRotating = false;
      },
      { passive: true }
    );
    viewport.addEventListener(
      "touchmove",
      (e) => {
        if (e.touches.length !== 1) return;
        const cx = e.touches[0].clientX;
        const cy = e.touches[0].clientY;
        if (!touchRotating) {
          if (Math.abs(cx - tStartX) > Math.abs(cy - tStartY) * 1.15 && Math.abs(cx - tStartX) > 6) {
            touchRotating = true;
          } else {
            return;
          }
        }
        const dx = cx - lastX;
        const dy = cy - lastY;
        lastX = cx;
        lastY = cy;
        velY = dx * 0.009;
        rotY += velY;
        rotX = Math.max(-0.85, Math.min(1.05, rotX + dy * 0.004));
      },
      { passive: true }
    );

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(viewport);

    const projected = new Array(COUNT);

    function drawFrame() {
      requestAnimationFrame(drawFrame);
      if (!inView) return;

      const w = viewport.clientWidth || 500;
      const h = viewport.clientHeight || 380;
      ctx.clearRect(0, 0, w, h);

      const reduced = prefersReducedMotion();
      if (!dragging) {
        rotY += velY + (reduced ? 0 : 0.0022);
        rotX = Math.max(-0.85, Math.min(1.05, rotX + velX));
        velY *= 0.93;
        velX *= 0.9;
      }
      if (!reduced) scanPhase += 0.018;
      const scanX = Math.sin(scanPhase) * 1.15;

      const cosY = Math.cos(rotY),
        sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX),
        sinX = Math.sin(rotX);
      const fov = Math.min(w, h) * 0.72;
      const camDist = 3.05;
      const lerpFactor = reduced ? 0.35 : 0.11;

      for (let i = 0; i < COUNT; i++) {
        const c = current[i];
        const tg = target[i];
        c.x += (tg.x - c.x) * lerpFactor;
        c.y += (tg.y - c.y) * lerpFactor;
        c.z += (tg.z - c.z) * lerpFactor;
        c.gold += (tg.gold - c.gold) * lerpFactor;

        // Rotate Y then X
        const x1 = c.x * cosY - c.z * sinY;
        const z1 = c.x * sinY + c.z * cosY;
        const y2 = c.y * cosX - z1 * sinX;
        const z2 = c.y * sinX + z1 * cosX;

        const depth = camDist + z2;
        const scale = fov / Math.max(0.4, depth);
        const sx = w * 0.5 + x1 * scale;
        const sy = h * 0.52 + y2 * scale;
        const scanBoost = reduced ? 0 : Math.exp(-Math.pow((c.x - scanX) / 0.18, 2)) * 0.45;

        projected[i] = { sx, sy, z2, scale, gold: Math.min(1, c.gold + scanBoost) };
      }

      // Subtle architectural crosshair grid in background
      ctx.strokeStyle = "rgba(204, 169, 116, 0.08)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.52, Math.min(w, h) * 0.33, 0, Math.PI * 2);
      ctx.stroke();

      // Render points sorted roughly or with additive luxury glow
      for (let i = 0; i < COUNT; i++) {
        const p = projected[i];
        // Depth cue: front points (z2 < 0) brighter & larger, back points softer
        const depthNorm = Math.max(0.16, Math.min(1, (1.25 - p.z2) / 2.35));
        const rSize = Math.max(0.85, (p.scale / 210) * (p.gold > 0.7 ? 1.45 : 1.15));

        const gMix = p.gold;
        const cr = Math.round(244 * (1 - gMix) + 208 * gMix);
        const cg = Math.round(239 * (1 - gMix) + 169 * gMix);
        const cb = Math.round(230 * (1 - gMix) + 112 * gMix);
        const alpha = depthNorm * (0.34 + 0.58 * gMix);

        ctx.fillStyle = `rgba(${cr},${cg},${cb},${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, rSize, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    requestAnimationFrame(drawFrame);
  }

  /* ---------- Subtle Photo Parallax (Max 16px) ---------- */
  function initPhotoParallax() {
    const photos = $$("[data-parallax]");
    if (!photos.length) return;

    let ticking = false;
    function update() {
      ticking = false;
      if (prefersReducedMotion()) {
        photos.forEach((img) => (img.style.transform = ""));
        return;
      }
      const vh = window.innerHeight || 800;
      photos.forEach((img) => {
        const box = (img.parentElement || img).getBoundingClientRect();
        if (box.bottom < -40 || box.top > vh + 40) return;
        const center = box.top + box.height * 0.5;
        const norm = Math.max(-1, Math.min(1, (center - vh * 0.5) / (vh * 0.6)));
        const raw = Number(img.dataset.parallax) || 8;
        const y = norm * Math.sign(raw) * Math.min(8, Math.abs(raw));
        img.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) scale(1.07)`;
      });
    }

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Scroll Reveal ---------- */
  function initReveal() {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -36px 0px" }
    );
    $$(".reveal").forEach((el) => io.observe(el));
  }

  /* ---------- Before & After Enamel Shade Simulator ---------- */
  function initSimulator() {
    const stage = $("#sim-stage");
    const cBefore = $("#sim-before");
    const cAfter = $("#sim-after");
    if (!stage || !cBefore) return;

    const img = new Image();
    img.src = "assets/smile.jpg";
    let base = null;

    img.onload = () => {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      [cBefore, cAfter].forEach((c) => {
        c.width = w;
        c.height = h;
      });
      const bctx = cBefore.getContext("2d", { willReadFrequently: true });
      bctx.drawImage(img, 0, 0);
      base = bctx.getImageData(0, 0, w, h);
      render(0.75);
    };

    function smooth(e0, e1, x) {
      const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
      return t * t * (3 - 2 * t);
    }

    function render(level) {
      if (!base) return;
      const w = base.width;
      const h = base.height;
      const out = new ImageData(new Uint8ClampedArray(base.data), w, h);
      const d = out.data;
      const cx = w * 0.5;
      const cy = h * 0.46;
      const rx = w * 0.27;
      const ry = h * 0.175;
      const x0 = Math.floor(cx - rx),
        x1 = Math.ceil(cx + rx);
      const y0 = Math.floor(cy - ry),
        y1 = Math.ceil(cy + ry);

      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const nx = (x - cx) / rx;
          const ny = (y - cy) / ry;
          const dist = Math.sqrt(nx * nx + ny * ny);
          if (dist >= 1) continue;
          const wShape = 1 - smooth(0.76, 1.0, dist);

          const i = (y * w + x) * 4;
          const r = d[i],
            g = d[i + 1],
            b = d[i + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const rg = r - g;
          const gb = g - b;

          const wLum = smooth(72, 132, lum);
          const wPink = 1 - smooth(6, 20, rg - gb * 1.15);
          const wMaxRG = 1 - smooth(44, 62, rg);
          const wt = wShape * wLum * wPink * wMaxRG;
          if (wt <= 0.01) continue;

          const s = level * wt;
          const L = Math.min(252, lum + 38 * level);
          d[i] = r + (L - r) * s;
          d[i + 1] = g + (L * 0.996 - g) * s;
          d[i + 2] = b + (L * 0.985 - b) * s;
        }
      }
      cAfter.getContext("2d").putImageData(out, 0, 0);
    }

    $$(".shade").forEach((btn) =>
      btn.addEventListener("click", () => {
        $$(".shade").forEach((b) => {
          b.classList.toggle("active", b === btn);
          b.setAttribute("aria-checked", String(b === btn));
        });
        render(Number(btn.dataset.level));
      })
    );

    let dragging = false;
    const setSplit = (clientX) => {
      const r = stage.getBoundingClientRect();
      const p = Math.max(3, Math.min(97, ((clientX - r.left) / r.width) * 100));
      stage.style.setProperty("--split", p + "%");
    };
    stage.addEventListener("pointerdown", (e) => {
      dragging = true;
      stage.setPointerCapture(e.pointerId);
      setSplit(e.clientX);
    });
    stage.addEventListener("pointermove", (e) => dragging && setSplit(e.clientX));
    stage.addEventListener("pointerup", () => (dragging = false));
    stage.addEventListener("pointercancel", () => (dragging = false));
  }

  /* ---------- FAQ Accordion ---------- */
  function initFaq() {
    $$(".faq-item").forEach((item) => {
      const q = $(".faq-q", item);
      q.addEventListener("click", () => {
        const open = !item.classList.contains("open");
        $$(".faq-item").forEach((o) => {
          o.classList.remove("open");
          $(".faq-q", o).setAttribute("aria-expanded", "false");
        });
        if (open) {
          item.classList.add("open");
          q.setAttribute("aria-expanded", "true");
        }
      });
    });
  }

  /* ---------- Booking ---------- */
  function fillSelect(sel, items, value) {
    sel.innerHTML = items.map((it) => `<option value="${it.key}">${it.name}</option>`).join("");
    sel.value = value;
  }

  function renderDays() {
    const wrap = $("#b-days");
    wrap.innerHTML = "";
    DAYS.forEach((d, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "chip" + (i === state.day ? " active" : "");
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(i === state.day));
      b.innerHTML = `<small>${dayLabel(d, i)}</small><strong>${d.getDate()}</strong><small>${MONTHS[d.getMonth()]}</small>`;
      b.addEventListener("click", () => {
        state.day = i;
        state.time = null;
        renderDays();
        renderTimes();
      });
      wrap.appendChild(b);
    });
  }

  function renderTimes() {
    const wrap = $("#b-times");
    wrap.innerHTML = "";
    const day = DAYS[state.day];
    TIMES.forEach((t) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "time" + (state.time === t ? " active" : "");
      b.textContent = t;
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(state.time === t));
      if (isTaken(day, t, state.doctor)) {
        b.disabled = true;
        b.title = "محجوز";
      }
      b.addEventListener("click", () => {
        state.time = t;
        renderTimes();
        $("#form-error").classList.remove("show");
      });
      wrap.appendChild(b);
    });
  }

  function nextSlotText() {
    for (let i = 0; i < DAYS.length; i++) {
      const t = TIMES.find((tm) => !isTaken(DAYS[i], tm, "any"));
      if (t) return `أقرب موعد متاح: ${i === 0 ? "غداً" : DAY_NAMES[DAYS[i].getDay()]} الساعة ${t}`;
    }
    return "مواعيد خاصة متاحة هذا الأسبوع";
  }

  function initBooking() {
    const bService = $("#b-service");
    const bDoctor = $("#b-doctor");

    fillSelect(bService, SERVICES, state.service);
    fillSelect(bDoctor, DOCTORS, state.doctor);

    const slotNote = $("#next-slot");
    if (slotNote) slotNote.textContent = nextSlotText();

    bService.addEventListener("change", () => (state.service = bService.value));
    bDoctor.addEventListener("change", () => {
      state.doctor = bDoctor.value;
      state.time = null;
      renderTimes();
    });

    renderDays();
    renderTimes();

    // Preselect treatment when clicking any 3D card or secondary treatment row
    document.addEventListener("click", (e) => {
      const bookEl = e.target.closest("[data-book]");
      if (!bookEl) return;
      const svcKey = bookEl.dataset.book;
      if (SERVICES.some((s) => s.key === svcKey)) {
        state.service = svcKey;
        bService.value = svcKey;
      }
      if (!bookEl.hasAttribute("href")) {
        $("#booking")?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth" });
      }
    });

    const form = $("#booking-form");
    const err = $("#form-error");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = $("#b-name");
      const phone = $("#b-phone");
      const digits = phone.value.replace(/\D/g, "");
      const okName = name.value.trim().length >= 3;
      const okPhone = digits.length >= 8;
      name.classList.toggle("invalid", !okName);
      phone.classList.toggle("invalid", !okPhone);

      if (!state.time || !okName || !okPhone) {
        err.textContent = !state.time
          ? "يرجى اختيار وقت متاح للموعد."
          : "يرجى إدخال الاسم الكامل ورقم هاتف صحيح.";
        err.classList.add("show");
        return;
      }
      err.classList.remove("show");

      const d = DAYS[state.day];
      const svcObj = SERVICES.find((s) => s.key === state.service);
      const docObj = DOCTORS.find((x) => x.key === state.doctor);
      const svc = svcObj.name;
      const doc = docObj.name;
      const ref = "BS-" + Math.floor(10000 + Math.random() * 90000);
      const safeName = name.value.trim().replace(/[<>&]/g, "");
      const code = ($("#b-code")?.value || "+213").trim();
      const fullPhone = `${code} ${phone.value.trim()}`;
      const record = {
        id: ref,
        serviceKey: state.service,
        service: svc,
        doctorKey: state.doctor,
        doctor: doc,
        date: dayKey(d),
        dateLabel: `${DAY_NAMES[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`,
        time: state.time,
        name: safeName,
        phone: fullPhone,
        status: "pending",
        createdAt: new Date().toISOString()
      };
      try {
        const list = JSON.parse(localStorage.getItem("basma_bookings_v1") || "[]");
        list.unshift(record);
        localStorage.setItem("basma_bookings_v1", JSON.stringify(list));
      } catch (_) {}
      try {
        fetch("/api/bookings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(record)
        }).catch(() => {});
      } catch (_) {}

      $("#ticket").innerHTML = `
        <div><span>رقم الموعد</span><strong class="ltr">${ref}</strong></div>
        <div><span>العلاج</span><strong>${svc}</strong></div>
        <div><span>الأخصائي</span><strong>${doc}</strong></div>
        <div><span>الموعد</span><strong>${record.dateLabel} — <span class="ltr">${state.time}</span></strong></div>
        <div><span>الاسم</span><strong>${safeName}</strong></div>`;
      form.style.display = "none";
      $("#success").classList.add("show");
    });

    $("#new-booking").addEventListener("click", () => {
      form.reset();
      state.time = null;
      fillSelect(bService, SERVICES, state.service);
      fillSelect(bDoctor, DOCTORS, state.doctor);
      renderTimes();
      $("#success").classList.remove("show");
      form.style.display = "";
    });
  }

  /* ---------- Live CMS Content & Editorial Posts (XSS-Safe) ---------- */
  const CMS_KEY = "basma_cms_v1";
  const POSTS_KEY = "basma_posts_v1";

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

  function safeImageUrl(url) {
    const u = String(url || "").trim();
    if (!u) return "";
    if (/^(https?:\/\/|data:image\/(?:png|jpeg|jpg|webp);base64,|assets\/)/i.test(u)) {
      return u;
    }
    return "";
  }

  function applyCmsMap(cms) {
    if (!cms || typeof cms !== "object") return;
    $$("[data-cms]").forEach((el) => {
      const key = el.getAttribute("data-cms");
      if (Object.prototype.hasOwnProperty.call(cms, key) && typeof cms[key] === "string" && cms[key].trim() !== "") {
        el.textContent = cms[key];
      }
    });
    if (cms["contact.phone"]) {
      const cleanTel = cms["contact.phone"].replace(/[^\d+]/g, "");
      if (cleanTel.length >= 6) {
        $$('a[href^="tel:"]').forEach((a) => a.setAttribute("href", `tel:${cleanTel}`));
      }
    }
    if (cms["studio.brandName"]) {
      const bn = $(".brand-name");
      if (bn) bn.textContent = cms["studio.brandName"];
      document.title = `${cms["studio.brandName"]} | استوديو طب الأسنان التجميلي والرقمي`;
    }
  }

  function openPostModal(post) {
    const modal = $("#post-modal");
    if (!modal) return;
    $("#pm-cat").textContent = post.category || "مقال طبي";
    $("#pm-date").textContent = post.date || "";
    $("#pm-title").textContent = post.title || "";
    $("#pm-content").textContent = post.content || post.excerpt || "";
    const imgUrl = safeImageUrl(post.image);
    const media = $("#pm-media");
    const img = $("#pm-img");
    if (imgUrl) {
      img.src = imgUrl;
      img.alt = post.title || "";
      media.hidden = false;
    } else {
      media.hidden = true;
      img.removeAttribute("src");
    }
    modal.hidden = false;
  }

  function renderPosts(posts) {
    const section = $("#posts");
    const grid = $("#posts-grid");
    if (!section || !grid) return;
    const published = (Array.isArray(posts) ? posts : []).filter((p) => p && p.status !== "draft");
    if (!published.length) {
      section.hidden = true;
      return;
    }
    section.hidden = false;
    grid.innerHTML = "";
    published.forEach((p) => {
      const card = document.createElement("article");
      card.className = "post-card reveal in";
      card.tabIndex = 0;
      card.setAttribute("role", "button");

      const imgUrl = safeImageUrl(p.image);
      if (imgUrl) {
        const media = document.createElement("div");
        media.className = "post-media";
        const img = document.createElement("img");
        img.src = imgUrl;
        img.alt = p.title || "";
        img.loading = "lazy";
        media.appendChild(img);
        card.appendChild(media);
      }

      const body = document.createElement("div");
      body.className = "post-body";

      const meta = document.createElement("div");
      meta.className = "post-meta";
      const cat = document.createElement("span");
      cat.className = "post-cat";
      cat.textContent = p.category || "مقال";
      const dt = document.createElement("span");
      dt.className = "ltr";
      dt.textContent = p.date || "";
      meta.appendChild(cat);
      meta.appendChild(dt);

      const h3 = document.createElement("h3");
      h3.textContent = p.title || "";

      const ex = document.createElement("p");
      ex.textContent = p.excerpt || "";

      const read = document.createElement("span");
      read.className = "post-read";
      read.textContent = "اقرأ المزيد ←";

      body.appendChild(meta);
      body.appendChild(h3);
      body.appendChild(ex);
      body.appendChild(read);
      card.appendChild(body);

      const open = () => openPostModal(p);
      card.addEventListener("click", open);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      });
      grid.appendChild(card);
    });
  }

  function initCmsAndPosts() {
    let localCms = {};
    let localPosts = DEFAULT_POSTS;
    try {
      const cRaw = localStorage.getItem(CMS_KEY);
      if (cRaw) localCms = JSON.parse(cRaw);
    } catch (_) {}
    try {
      const pRaw = localStorage.getItem(POSTS_KEY);
      if (pRaw) {
        const parsed = JSON.parse(pRaw);
        if (Array.isArray(parsed)) localPosts = parsed;
      } else {
        localStorage.setItem(POSTS_KEY, JSON.stringify(DEFAULT_POSTS));
      }
    } catch (_) {}

    applyCmsMap(localCms);
    renderPosts(localPosts);

    const modal = $("#post-modal");
    if (modal) {
      const close = () => (modal.hidden = true);
      $("#post-modal-close")?.addEventListener("click", close);
      $("#pm-book-cta")?.addEventListener("click", close);
      modal.addEventListener("click", (e) => {
        if (e.target === modal) close();
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !modal.hidden) close();
      });
    }

    // Optional live Cloudflare D1 /api/content hydration
    fetch("/api/content", { headers: { Accept: "application/json" } })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data || !data.ok) return;
        if (data.cms && typeof data.cms === "object") {
          localStorage.setItem(CMS_KEY, JSON.stringify(data.cms));
          applyCmsMap(data.cms);
        }
        if (Array.isArray(data.posts)) {
          localStorage.setItem(POSTS_KEY, JSON.stringify(data.posts));
          renderPosts(data.posts);
        }
      })
      .catch(() => {});
  }

  document.addEventListener("DOMContentLoaded", () => {
    initHeader();
    initCmsAndPosts();
    init3DInteractions();
    initCad3DLab();
    initPhotoParallax();
    initReveal();
    initSimulator();
    initFaq();
    initBooking();
  });
})();
