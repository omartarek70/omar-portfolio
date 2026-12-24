/* ============================================================
   OMAR TAREK — PORTFOLIO v3 / script.js
   Content (work, skills, process) is in index.html so it renders
   without JavaScript; this file only handles behaviour.
   ============================================================ */

document.getElementById("year").textContent = new Date().getFullYear();

/* ---------- PUBLIC PROJECT COUNT ----------
   The home stat is not typed in: it is the number of project cards on
   /projects/, read from that page, so adding a card raises the number with
   no other edit. The last good number is kept in localStorage so a repeat
   visit paints instantly and a weak phone connection never leaves the stat
   blank, and the fetch is retried once before giving up. */
(function projectCount() {
  const target = document.querySelector("[data-stat-projects]");
  if (!target) return;
  const KEY = "ot-project-count";

  const remembered = () => {
    try { return localStorage.getItem(KEY) || sessionStorage.getItem(KEY) || ""; } catch (e) { return ""; }
  };
  const remember = (value) => {
    try { localStorage.setItem(KEY, value); } catch (e) {}
    try { sessionStorage.setItem(KEY, value); } catch (e) {}
  };

  const cached = remembered();
  if (cached) target.textContent = cached;

  const readCount = (attempt) =>
    fetch("/projects/", { credentials: "same-origin" })
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error("projects page " + res.status))))
      .then((html) => {
        const doc = new DOMParser().parseFromString(html, "text/html");
        const count = doc.querySelectorAll(".case-list .case").length;
        if (!count) throw new Error("no project cards found");
        target.textContent = String(count);
        remember(String(count));
      })
      .catch((err) => {
        if (attempt === 1) {
          return new Promise((resolve) => setTimeout(resolve, 1500)).then(() => readCount(2));
        }
        if (!cached) console.warn("project count unavailable:", err);
      });

  readCount(1);
})();

const body = document.body;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const pageVisible = () => document.visibilityState === "visible";

/* ---------- DEVICE PROFILE ----------
   A phone gets the same motion at a lower cost: fewer particles, a capped
   pixel ratio and a 30fps ceiling. Without this the hero drops to a
   slideshow on a phone GPU and reads as "the animation is broken". */
const isPhone = window.matchMedia("(max-width: 760px)").matches;
const lowPower = isPhone || window.matchMedia("(pointer: coarse)").matches;
const DPR_CAP = lowPower ? 1.5 : 2;
const FRAME_GAP = lowPower ? 1000 / 30 : 0; // 0 = draw every frame

/* ---------- THEME TOGGLE ---------- */
const TT = (k, f) => (window.OT_I18N ? (window.OT_I18N.t(k) || f) : f);
const themeToggle = document.getElementById("theme-toggle");
const storedTheme = localStorage.getItem("ot-theme");
const prefersLight = window.matchMedia("(prefers-color-scheme: light)").matches;
let currentTheme = document.documentElement.getAttribute("data-theme") || storedTheme || (prefersLight ? "light" : "dark");
applyTheme(currentTheme);
themeToggle.addEventListener("click", () => {
  currentTheme = currentTheme === "dark" ? "light" : "dark";
  applyTheme(currentTheme);
  localStorage.setItem("ot-theme", currentTheme);
});
function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  body.setAttribute("data-theme", theme);
  themeToggle.setAttribute("aria-pressed", theme === "light" ? "true" : "false");
  themeToggle.setAttribute("aria-label", theme === "light" ? TT("misc.theme_dark", "Switch to dark mode") : TT("misc.theme_light", "Switch to light mode"));
}

/* ---------- MOBILE MENU ---------- */
const burger = document.getElementById("nav-burger");
const mobileMenu = document.getElementById("mobile-menu");

function setMenu(open) {
  mobileMenu.classList.toggle("open", open);
  document.body.classList.toggle("menu-open", open);
  burger.setAttribute("aria-expanded", open ? "true" : "false");
  burger.setAttribute("aria-label", open ? TT("misc.menu_close", "Close menu") : TT("misc.menu", "Open menu"));
  if (open) {
    mobileMenu.removeAttribute("inert");
    const first = mobileMenu.querySelector("a");
    if (first) first.focus({ preventScroll: true });
  } else {
    mobileMenu.setAttribute("inert", "");
  }
}
burger.addEventListener("click", () => setMenu(!mobileMenu.classList.contains("open")));
mobileMenu.querySelectorAll("a").forEach(a => a.addEventListener("click", () => setMenu(false)));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && mobileMenu.classList.contains("open")) {
    setMenu(false);
    burger.focus({ preventScroll: true });
  }
});

/* ---------- SCROLL REVEAL ---------- */
const revealables = document.querySelectorAll(".reveal");
if (reduceMotion || !("IntersectionObserver" in window)) {
  revealables.forEach(t => t.classList.add("is-visible"));
} else {
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add("is-visible"); io.unobserve(entry.target); }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -60px 0px" });
  revealables.forEach(t => io.observe(t));
}

/* ============================================================
   HERO ACCENT — one slow-spinning wireframe icosahedron behind
   the portrait. Loaded late and paused off-screen so it costs
   nothing while a visitor reads the rest of the page.
   ============================================================ */
/* ============================================================
   HERO — a liquid water drop floating behind the portrait.
   The drop wobbles like water, follows the mouse, and matches
   the talking guide character. Paused off-screen.
   ============================================================ */
(function heroThree() {
  const mount = document.getElementById("hero-3d");
  if (!mount) return;

  // WebGL can be missing or refused (old phone, blocker, lost context).
  // The CSS fallback keeps the hero moving instead of leaving it dead.
  function noWebGL() {
    mount.classList.add("is-3d-fallback");
  }

  function start() {
    if (typeof THREE === "undefined") { noWebGL(); return; }
    const w = mount.clientWidth || 400, h = mount.clientHeight || 500;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    camera.position.set(0, 0, 6);

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: !lowPower, powerPreference: "high-performance" });
    } catch (err) {
      noWebGL();
      return;
    }
    if (!renderer || !renderer.getContext()) { noWebGL(); return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR_CAP));
    renderer.setSize(w, h);
    mount.appendChild(renderer.domElement);
    renderer.domElement.addEventListener("webglcontextlost", (e) => { e.preventDefault(); noWebGL(); }, false);

    const group = new THREE.Group();
    scene.add(group);
    const RED = 0xe2342b;
    const light = document.documentElement.getAttribute('data-theme') === 'light';
    const INK = light ? 0x1b1815 : 0xf3f1ea;
    // thin-line OT monogram sculpture (matches the nav logo): tube O + tube T
    scene.add(new THREE.AmbientLight(0xffffff, 0.35));
    const key = new THREE.PointLight(0xff5a4d, 2.2, 30); key.position.set(4, 3, 5); scene.add(key);
    const rim = new THREE.PointLight(0xffffff, 1.1, 30); rim.position.set(-5, -2, 3); scene.add(rim);
    const shell = new THREE.Group();
    group.add(shell);
    const tubeMat = new THREE.MeshStandardMaterial({ color: RED, metalness: 0.75, roughness: 0.28 });
    const oRing = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.055, 24, 96), tubeMat);
    oRing.position.set(-0.28, 0, 0);
    shell.add(oRing);
    const tBar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.08, 20), tubeMat);
    tBar.rotation.z = Math.PI / 2; tBar.position.set(0.78, 0.34, 0);
    shell.add(tBar);
    const tStem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.58, 20), tubeMat);
    tStem.position.set(0.78, -0.44, 0);
    shell.add(tStem);
    shell.scale.setScalar(1.8);
    const core = new THREE.Group(); shell.add(core); // no-op target for the legacy rotation lines
    // orbit rings
    const rings = [];
    [2.7, 3.15, 3.6].forEach((r, i) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.012, 8, 120),
        new THREE.MeshBasicMaterial({ color: i === 1 ? RED : INK, transparent: true, opacity: i === 1 ? 0.7 : 0.25 }));
      ring.rotation.x = Math.PI / 2 + i * 0.5; ring.rotation.y = i * 0.7;
      group.add(ring); rings.push(ring);
    });
    // floating "code blocks"
    const cubes = [];
    const CUBE_COUNT = lowPower ? 8 : 14;
    for (let i = 0; i < CUBE_COUNT; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22),
        new THREE.MeshStandardMaterial({ color: i % 3 === 0 ? RED : 0x2a2a2a, metalness: 0.6, roughness: 0.35 }));
      const ang = (i / CUBE_COUNT) * Math.PI * 2, rad = 2.9 + (i % 4) * 0.28;
      m.userData = { ang, rad, y: (Math.random() - 0.5) * 3.2, sp: 0.15 + Math.random() * 0.25 };
      group.add(m); cubes.push(m);
    }
    // particle halo
    const N = lowPower ? 120 : 260, pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const u = Math.random() * 2 - 1, t = Math.random() * Math.PI * 2, r = 3.8 + Math.random() * 1.6;
      const q = Math.sqrt(1 - u * u);
      pos[i*3] = r * q * Math.cos(t); pos[i*3+1] = r * u; pos[i*3+2] = r * q * Math.sin(t);
    }
    const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(pg, new THREE.PointsMaterial({ color: INK, size: 0.03, transparent: true, opacity: 0.6 }));
    group.add(pts);

    let px = 0, py = 0, tx = 0, ty = 0, sy = 0, clock = 0;
    window.addEventListener("pointermove", (e) => {
      tx = (e.clientX / window.innerWidth - 0.5) * 2; ty = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });
    window.addEventListener("scroll", () => { sy = Math.min(window.scrollY / 800, 1.5); }, { passive: true });

    let raf = null, inView = true, lastDraw = 0;

    function frame(now) {
      raf = null;
      now = now || 0;
      // 30fps ceiling on phones: same motion, half the GPU and battery.
      if (FRAME_GAP && now - lastDraw < FRAME_GAP - 1) { raf = requestAnimationFrame(frame); return; }
      lastDraw = now;
      if (!reduceMotion) {
        clock += 0.016;
        px += (tx - px) * 0.05; py += (ty - py) * 0.05;
        shell.rotation.y = Math.sin(clock * 0.25) * 0.22; shell.rotation.x = Math.sin(clock * 0.18) * 0.06;
        core.rotation.y -= 0.006; core.rotation.x += 0.003;
        rings.forEach((r, i) => { r.rotation.z += 0.002 * (i + 1) * (i % 2 ? -1 : 1); });
        cubes.forEach((c) => {
          const d = c.userData, a = d.ang + clock * d.sp;
          c.position.set(Math.cos(a) * d.rad, d.y + Math.sin(clock + d.ang) * 0.15, Math.sin(a) * d.rad);
          c.rotation.x += 0.01; c.rotation.y += 0.013;
        });
        pts.rotation.y += 0.0007;
        group.rotation.y = px * 0.5 + sy * 1.2;
        group.rotation.x = py * 0.3;
        const sc = 0.62 * (1 - Math.min(sy, 1) * 0.12); group.scale.set(sc, sc, sc);
      }
      renderer.render(scene, camera);
      if (!reduceMotion && inView && pageVisible()) raf = requestAnimationFrame(frame);
    }
    function play() {
      if (raf === null && inView && pageVisible()) raf = requestAnimationFrame(frame);
    }
    function pause() {
      if (raf !== null) { cancelAnimationFrame(raf); raf = null; }
    }
    play();

    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      inView ? play() : pause();
    }, { threshold: 0 }).observe(mount);
    document.addEventListener("visibilitychange", () => (pageVisible() ? play() : pause()));

    window.addEventListener("resize", () => {
      const nw = mount.clientWidth || w, nh = mount.clientHeight || h;
      camera.aspect = nw / nh; camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      if (raf === null) renderer.render(scene, camera);
    });
  }

  if (typeof THREE !== "undefined") {
    setTimeout(start, 200);
  } else {
    // three.js is deferred; wait for it without blocking the page.
    window.addEventListener("load", () => {
      if (typeof THREE !== "undefined") { setTimeout(start, 300); return; }
      // The CDN did not deliver (slow phone network, blocker). Try a second
      // source once; if that fails too the CSS fallback takes over.
      const s = document.createElement("script");
      s.src = "https://unpkg.com/three@0.128.0/build/three.min.js";
      s.onload = () => setTimeout(start, 60);
      s.onerror = noWebGL;
      document.head.appendChild(s);
    });
  }
})();


/* Rain that turns into code: drops fall with gravity, merge mid-air, splash and
   splatter on the water shape / portrait / floor, and where they land they
   dissolve into falling code glyphs. */
(function heroRain() {
  const hero = document.querySelector(".hero");
  if (!hero) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) return;

  const canvas = document.createElement("canvas");
  canvas.id = "hero-rain";
  canvas.setAttribute("aria-hidden", "true");
  hero.appendChild(canvas);
  const ctx = canvas.getContext("2d");

  const GLYPHS = "{}</>;=()[]01+-*#$&".split("");
  const MAX_DROPS = lowPower ? 22 : 60;
  const SPAWN_RATE = lowPower ? 0.16 : 0.32;
  const RAIN_DPR = lowPower ? 1.25 : 2;
  const GRAV = 480; // px/s^2 (slow, gentle rain)
  const SPLAT_GRAV = 900;

  let W = 0, H = 0, dpr = 1;
  let colliders = { portrait: null };

  function measure() {
    dpr = Math.min(window.devicePixelRatio || 1, RAIN_DPR);
    W = hero.clientWidth; H = hero.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const hr = hero.getBoundingClientRect();
    const pic = hero.querySelector(".hero__photo picture");
    if (pic) {
      const r = pic.getBoundingClientRect();
      colliders.portrait = { x0: r.left - hr.left, y0: r.top - hr.top, x1: r.right - hr.left, y1: r.bottom - hr.top };
    }
  }
  measure();
  window.addEventListener("resize", measure);

  const drops = [], splats = [], glyphs = [];

  function spawn() {
    if (drops.length >= MAX_DROPS) return;
    drops.push({
      x: Math.random() * W, y: -20,
      vx: (Math.random() - 0.5) * 30, vy: 40 + Math.random() * 70,
      r: 1.6 + Math.random() * 2.4
    });
  }

  function themeInk(a) {
    const light = document.documentElement.getAttribute("data-theme") === "light";
    return light ? `rgba(70,90,110,${a})` : `rgba(190,215,235,${a})`;
  }
  function red(a) { return `rgba(226,52,43,${a})`; }

  function toGlyphs(x, y, n, spread) {
    if (lowPower) n = Math.max(1, Math.round(n * 0.5));
    for (let i = 0; i < n; i++) {
      glyphs.push({
        x: x + (Math.random() - 0.5) * (spread || 10), y: y,
        vy: 40 + Math.random() * 70, vx: (Math.random() - 0.5) * 24,
        ch: GLYPHS[(Math.random() * GLYPHS.length) | 0],
        life: 1, size: 10 + Math.random() * 5
      });
    }
  }
  function splash(x, y, r) {
    const n = 3 + (Math.random() * 5) | 0;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
      const sp = 90 + Math.random() * 190;
      splats.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 0.7 + Math.random() * r * 0.5, life: 1 });
    }
    toGlyphs(x, y, 1 + (Math.random() * 2) | 0, 8);
  }

  let last = performance.now(), running = true;
  const io = new IntersectionObserver((en) => { running = en[0].isIntersecting; last = performance.now(); }, { threshold: 0.02 });
  io.observe(hero);

  function frame(now) {
    requestAnimationFrame(frame);
    if (!running || document.hidden) { last = now; return; }
    // 30fps ceiling on phones, so the rain never fights the 3D scene for the GPU.
    if (FRAME_GAP && now - last < FRAME_GAP - 1) return;
    let dt = (now - last) / 1000; last = now;
    if (dt > 0.05) dt = 0.05;
    ctx.clearRect(0, 0, W, H);

    if (Math.random() < SPAWN_RATE) spawn();

    // falling drops: gravity, merging, impacts
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      d.vy += GRAV * dt; d.x += d.vx * dt; d.y += d.vy * dt;
      // merge with a nearby smaller drop
      for (let j = drops.length - 1; j > i; j--) {
        const o = drops[j], dx = o.x - d.x, dy = o.y - d.y;
        if (dx * dx + dy * dy < (d.r + o.r) * (d.r + o.r) * 1.4) {
          d.r = Math.min(6, Math.sqrt(d.r * d.r + o.r * o.r));
          d.vy = Math.max(d.vy, o.vy) * 1.02;
          drops.splice(j, 1);
        }
      }
      let hit = null;
      const pr = colliders.portrait;
      if (!hit && pr && d.x > pr.x0 && d.x < pr.x1 && d.y > pr.y0 && d.y < pr.y1) hit = "portrait";
      if (!hit && d.y > H - 8) hit = "floor";
      if (hit === "portrait") { splash(d.x, d.y, d.r); toGlyphs(d.x, d.y, 2, 14); drops.splice(i, 1); continue; }
      if (hit === "floor") {
        if (d.r > 3.4 && d.vy > 380) { // one bounce for fat fast drops
          d.y = H - 8; d.vy = -d.vy * 0.32; d.vx *= 0.6; d.r *= 0.8;
          splash(d.x, H - 6, d.r * 0.6);
        } else { splash(d.x, H - 6, d.r); drops.splice(i, 1); }
        continue;
      }
      // streak render
      const sp = Math.min(1, d.vy / 450);
      ctx.strokeStyle = themeInk(0.5 + sp * 0.3);
      ctx.lineWidth = d.r * 0.9; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(d.x, d.y - (9 + sp * 22)); ctx.lineTo(d.x, d.y); ctx.stroke();
      ctx.fillStyle = themeInk(0.85);
      if (d.r > 0 && isFinite(d.r)) { ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      if (d.r > 0 && isFinite(d.r)) { ctx.beginPath(); ctx.arc(d.x - d.r * 0.3, d.y - d.r * 0.35, d.r * 0.3, 0, Math.PI * 2); ctx.fill(); }
    }

    // splatter particles
    for (let i = splats.length - 1; i >= 0; i--) {
      const s = splats[i];
      s.vy += SPLAT_GRAV * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt * 2.2;
      if (s.life <= 0 || s.y > H) { splats.splice(i, 1); continue; }
      ctx.fillStyle = themeInk(0.7 * s.life);
      const sr = s.r * s.life; if (sr > 0 && isFinite(sr)) { ctx.beginPath(); ctx.arc(s.x, s.y, sr, 0, Math.PI * 2); ctx.fill(); }
    }

    // code glyphs fall on and fade
    ctx.textAlign = "center";
    let fontKey = "";
    for (let i = glyphs.length - 1; i >= 0; i--) {
      const g = glyphs[i];
      g.vy += 55 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.life -= dt * 0.55;
      if (g.life <= 0 || g.y > H - 4) { glyphs.splice(i, 1); continue; }
      if (Math.random() < 0.06) g.ch = GLYPHS[(Math.random() * GLYPHS.length) | 0];
      const size = lowPower ? 12 : Math.round(g.size);
      if (size !== fontKey) { ctx.font = `600 ${size}px "JetBrains Mono", monospace`; fontKey = size; }
      ctx.fillStyle = red(Math.min(0.95, g.life * 1.2));
      ctx.fillText(g.ch, g.x, g.y);
    }
  }
  requestAnimationFrame(frame);
})();

/* ============================================================
   AMBIENT CANVAS — faint drifting particles, capped at ~30fps
   and paused when the tab is hidden.
   ============================================================ */
(function ambientParticles() {
  const canvas = document.getElementById("fx-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  let W, H, DPR;

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, lowPower ? 1 : 2);
    W = canvas.width = window.innerWidth * DPR;
    H = canvas.height = window.innerHeight * DPR;
    canvas.style.width = window.innerWidth + "px";
    canvas.style.height = window.innerHeight + "px";
  }
  resize();
  window.addEventListener("resize", resize);

  const COUNT = lowPower ? 24 : 46;
  const dots = Array.from({ length: COUNT }, () => ({
    x: Math.random(), y: Math.random(),
    r: 0.6 + Math.random() * 1.4,
    vy: 0.00006 + Math.random() * 0.00012,
    drift: Math.random() * Math.PI * 2
  }));

  let last = 0, raf = null;
  function draw(now) {
    raf = null;
    if (!pageVisible()) return;
    if (now - last < 32) { raf = requestAnimationFrame(draw); return; }
    last = now;
    ctx.clearRect(0, 0, W, H);
    const isLight = body.getAttribute("data-theme") === "light";
    ctx.fillStyle = isLight ? "rgba(201,42,32,0.35)" : "rgba(226,52,43,0.4)";
    dots.forEach(d => {
      if (!reduceMotion) {
        d.y -= d.vy;
        if (d.y < -0.02) d.y = 1.02;
        d.drift += 0.002;
      }
      const x = (d.x + Math.sin(d.drift) * 0.01) * W;
      const y = d.y * H;
      ctx.beginPath();
      ctx.arc(x, y, d.r * DPR, 0, Math.PI * 2);
      ctx.fill();
    });
    raf = requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
  document.addEventListener("visibilitychange", () => {
    if (pageVisible() && raf === null) raf = requestAnimationFrame(draw);
  });
})();

/* ---------- CONTACT FORM (mailto) ---------- */
const CONTACT_EMAIL = "omartarek2166@gmail.com";
const contactForm = document.getElementById("contact-form");
const contactNote = document.getElementById("cf-note");
if (contactForm) {
  contactForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = contactForm.name.value.trim();
    const email = contactForm.email.value.trim();
    const message = contactForm.message.value.trim();

    if (!name || !email || !message) {
      contactNote.textContent = TT("contact.err_fill", "Please fill in every field first.");
      contactNote.dataset.state = "error";
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      contactNote.textContent = TT("contact.err_email", "That email address looks incomplete.");
      contactNote.dataset.state = "error";
      return;
    }

    const subject = `Portfolio inquiry from ${name}`;
    const body = `${message}\n\n— ${name} (${email})`;
    const mailtoLink = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

    window.location.href = mailtoLink;
    contactNote.dataset.state = "ok";
    contactNote.textContent = TT("contact.ok_note", "Your email app should open with the message ready. If nothing opens, write to omartarek2166@gmail.com or use WhatsApp.");
  });
}

/* ---------- COPY EMAIL ---------- */
const copyBtn = document.getElementById("copy-email");
const copyLabel = document.getElementById("copy-email-label");
if (copyBtn && copyLabel) {
  const email = copyBtn.dataset.email || CONTACT_EMAIL;
  copyBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(email);
    } catch (err) {
      const tmp = document.createElement("textarea");
      tmp.value = email;
      tmp.setAttribute("readonly", "");
      tmp.style.position = "fixed";
      tmp.style.opacity = "0";
      document.body.appendChild(tmp);
      tmp.select();
      document.execCommand("copy");
      document.body.removeChild(tmp);
    }
    copyBtn.dataset.copied = "true";
    copyLabel.textContent = TT("cta.copied", "Copied");
    setTimeout(() => {
      copyBtn.dataset.copied = "false";
      copyLabel.textContent = TT("cta.copy_value", "Copy email address");
    }, 2200);
  });
}

/* ---------- LANGUAGE CHANGE: refresh dynamic labels ---------- */
document.addEventListener("ot-lang", () => {
  applyTheme(currentTheme);
  burger.setAttribute("aria-label", mobileMenu.classList.contains("open") ? TT("misc.menu_close", "Close menu") : TT("misc.menu", "Open menu"));
  if (copyBtn && copyLabel && copyBtn.dataset.copied !== "true") copyLabel.textContent = TT("cta.copy_value", "Copy email address");
});

/* ---------- NAV SHADOW ON SCROLL ---------- */
const navEl = document.getElementById("nav");
let navTick = false;
window.addEventListener("scroll", () => {
  if (navTick) return;
  navTick = true;
  requestAnimationFrame(() => {
    navEl.style.boxShadow = window.scrollY > 40 ? "0 1px 0 var(--line)" : "none";
    navTick = false;
  });
}, { passive: true });

/* ---------- ABOUT: JUMP NAV CURRENT SECTION ---------- */
const jumpLinks = Array.from(document.querySelectorAll(".jump a"));
if (jumpLinks.length) {
  const targets = jumpLinks
    .map((a) => document.querySelector(a.getAttribute("href")))
    .filter(Boolean);
  const setCurrent = () => {
    const line = window.innerHeight * 0.35;
    let active = targets[0];
    targets.forEach((t) => { if (t.getBoundingClientRect().top <= line) active = t; });
    jumpLinks.forEach((a) => {
      if (a.getAttribute("href") === "#" + active.id) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  };
  setCurrent();
  window.addEventListener("scroll", setCurrent, { passive: true });
}

/* ============================================================
   3D TILT — project cards lean toward the pointer (desktop only).
   ============================================================ */
(function cardTilt() {
  if (reduceMotion || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  document.querySelectorAll(".work-grid > *").forEach((card) => {
    card.style.transformStyle = "preserve-3d";
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transition = "transform .08s linear";
      card.style.transform = "perspective(900px) rotateY(" + (x * 10) + "deg) rotateX(" + (-y * 10) + "deg) translateZ(8px)";
    });
    card.addEventListener("pointerleave", () => {
      card.style.transition = "transform .5s cubic-bezier(.16,.8,.24,1)";
      card.style.transform = "";
    });
  });
})();

/* header backdrop once the page scrolls */
(function(){
  var nav = document.querySelector(".nav");
  if(!nav) return;
  function upd(){ nav.classList.toggle("is-scrolled", window.scrollY > 40); }
  upd();
  window.addEventListener("scroll", upd, {passive:true});
})();
