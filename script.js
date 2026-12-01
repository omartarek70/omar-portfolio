/* ============================================================
   OMAR TAREK — PORTFOLIO v3 / script.js
   Content (work, skills, process) is in index.html so it renders
   without JavaScript; this file only handles behaviour.
   ============================================================ */

document.getElementById("year").textContent = new Date().getFullYear();
const body = document.body;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const pageVisible = () => document.visibilityState === "visible";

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
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function start() {
    if (typeof THREE === "undefined") return;
    const w = mount.clientWidth || 400, h = mount.clientHeight || 500;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    camera.position.set(0, 0, 7);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = document.documentElement.getAttribute('data-theme') === 'light' ? 0.9 : 1.1;
    mount.appendChild(renderer.domElement);

    // studio environment for reflections (PMREM from a tiny scene)
    const envScene = new THREE.Scene();
    const envGeo = new THREE.SphereGeometry(30, 24, 16);
    const envMat = new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true });
    const pos = envGeo.attributes.position;
    const colors = [];
    const cTop = new THREE.Color(0x2a2d33), cBot = new THREE.Color(0x0a0a0c), cRed = new THREE.Color(0x7a120c);
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) / 30;
      const c = cTop.clone().lerp(cBot, (y + 1) / 2);
      if (y < -0.25) c.lerp(cRed, Math.min(1, (-y - 0.25) * 1.6) * 0.8); // red glow from below, echoes site palette
      colors.push(c.r, c.g, c.b);
    }
    envGeo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    envScene.add(new THREE.Mesh(envGeo, envMat));
    function softbox(x, y, z, sx, sy, intensity) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(sx, sy),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(intensity, intensity, intensity) }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); envScene.add(m);
    }
    softbox(6, 8, 6, 7, 4, 3.4);    // key window
    softbox(-8, 3, 2, 5, 8, 1.6);   // rim strip
    softbox(2, -7, 4, 6, 2.5, 0.9); // low bounce
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envMap = pmrem.fromScene(envScene, 0.04).texture;

    scene.add(new THREE.AmbientLight(0xffffff, 0.25));
    const key = new THREE.PointLight(0xffffff, 1.1, 40); key.position.set(5, 4, 6); scene.add(key);
    const rim = new THREE.PointLight(0xff5a4a, 1.6, 40); rim.position.set(-6, -3, 4); scene.add(rim);
    const sparkle = new THREE.PointLight(0xffffff, 2.2, 30); scene.add(sparkle); // orbits for living highlights

    // --- the big liquid drop ---
    const profile = [];
    const SEG = 64;
    for (let i = 0; i <= SEG; i++) {
      const u = i / SEG;
      const r = 1.85 * Math.sin(Math.PI * Math.pow(u, 0.62));
      profile.push(new THREE.Vector2(Math.max(r, 0.001), -1.9 + 3.9 * u));
    }
    const dropGeo = new THREE.LatheGeometry(profile, 64);
    dropGeo.computeVertexNormals();
    const base = dropGeo.attributes.position.array.slice();
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0xf4fbff, metalness: 0, roughness: 0.04,
      transmission: 1.0, thickness: 2.8, ior: 1.33,
      attenuationColor: new THREE.Color(0x9fd0f5), attenuationDistance: 2.3,
      clearcoat: 1.0, clearcoatRoughness: 0.06,
      envMap: envMap, envMapIntensity: document.documentElement.getAttribute('data-theme') === 'light' ? 0.85 : 1.5,
      specularIntensity: 1.2
    });
    const drop = new THREE.Mesh(dropGeo, waterMat);
    const group = new THREE.Group();
    group.add(drop);
    scene.add(group);

    // soft contact shadow
    const shC = document.createElement("canvas"); shC.width = shC.height = 256;
    const sg = shC.getContext("2d");
    const grad = sg.createRadialGradient(128, 128, 8, 128, 128, 128);
    grad.addColorStop(0, "rgba(0,0,0,0.42)"); grad.addColorStop(1, "rgba(0,0,0,0)");
    sg.fillStyle = grad; sg.fillRect(0, 0, 256, 256);
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 5.4),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shC), transparent: true, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = -2.06; scene.add(shadow);

    // orbiting beads that merge in and out of the main drop
    const beads = [];
    const beadMat = waterMat.clone(); beadMat.thickness = 0.9;
    for (let i = 0; i < 5; i++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.14 + Math.random() * 0.1, 24, 18), beadMat);
      b.userData = { a: (i / 5) * Math.PI * 2, r: 2.35 + Math.random() * 0.55, sp: 0.22 + Math.random() * 0.2, yo: (Math.random() - 0.5) * 2.2, state: "orbit", t: 0 };
      beads.push(b); scene.add(b);
    }

    // interaction state
    let targetRX = 0, targetRY = 0, excite = 0, lastX = null, lastY = null;
    window.addEventListener("pointermove", (e) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      targetRY = nx * 0.35; targetRX = ny * 0.22;
      if (lastX !== null) excite = Math.min(1.6, excite + (Math.abs(e.clientX - lastX) + Math.abs(e.clientY - lastY)) * 0.004);
      lastX = e.clientX; lastY = e.clientY;
    }, { passive: true });

    let visible = true;
    const io = new IntersectionObserver((en) => { visible = en[0].isIntersecting; }, { threshold: 0.02 });
    io.observe(mount);

    const v = new THREE.Vector3();
    function morph(t) {
      const p = dropGeo.attributes.position;
      const amp = 0.10 + excite * 0.16;
      // drip cycle: every ~6.5s the bottom stretches, releases with a jiggle
      const cyc = (t % 6.5) / 6.5;
      const drip = cyc < 0.5 ? Math.sin(cyc * Math.PI * 2) * Math.pow(1 - cyc * 2, 0.4) : Math.sin(cyc * Math.PI * 14) * Math.exp(-(cyc - 0.5) * 9) * 0.35;
      for (let i = 0; i < p.count; i++) {
        v.set(base[i * 3], base[i * 3 + 1], base[i * 3 + 2]);
        const n = Math.sin(v.y * 2.1 + t * 1.7) * Math.sin(v.x * 1.9 + t * 1.3) * Math.sin(v.z * 2.3 + t * 1.1);
        const n2 = Math.sin(v.y * 4.7 - t * 2.6) * Math.sin(v.x * 4.1 + t * 2.2);
        const grow = 1 + n * amp * 0.5 + n2 * amp * 0.22;
        let x = v.x * grow, z = v.z * grow, y = v.y;
        // surface-tension pull: lower half stretches with drip
        const lowf = Math.max(0, (-v.y - 0.4) / 1.5);
        y -= drip * lowf * 0.85;
        x *= 1 - drip * lowf * 0.18; z *= 1 - drip * lowf * 0.18;
        p.setXYZ(i, x, y, z);
      }
      p.needsUpdate = true;
      dropGeo.computeVertexNormals();
      return drip;
    }

    const clock = new THREE.Clock();
    let raf = null;
    function frame() {
      raf = requestAnimationFrame(frame);
      if (!visible || document.hidden) return;
      const t = clock.getElapsedTime();
      excite = Math.max(0, excite - 0.012);
      const drip = morph(reduced ? t * 0.25 : t);
      group.rotation.x += (targetRX - group.rotation.x) * 0.05;
      group.rotation.y += (targetRY + t * 0.05 - group.rotation.y) * 0.05;
      sparkle.position.set(Math.cos(t * 0.7) * 5, 3 + Math.sin(t * 0.5) * 1.5, Math.sin(t * 0.7) * 5);
      for (const b of beads) {
        const u = b.userData;
        if (u.state === "orbit") {
          u.a += u.sp * 0.016;
          b.position.set(Math.cos(u.a) * u.r, u.yo + Math.sin(t * 0.8 + u.a) * 0.25, Math.sin(u.a) * u.r);
          const s = 1 + Math.sin(t * 3 + u.a * 4) * 0.08; b.scale.set(s, 1 / s, s);
          if (Math.random() < 0.0018 && !reduced) { u.state = "fall"; u.t = 0; }
        } else if (u.state === "fall") {
          u.t += 0.016;
          b.position.y -= 0.06 + u.t * 0.05;
          b.scale.y = Math.min(1.8, b.scale.y + 0.05); b.scale.x = b.scale.z = Math.max(0.6, b.scale.x - 0.02);
          if (b.position.y < -2.0) { u.state = "merge"; u.t = 0; b.visible = false; drop.scale.setScalar(1.045); }
        } else if (u.state === "merge") {
          u.t += 0.016;
          drop.scale.setScalar(1 + Math.sin(Math.min(u.t * 6, Math.PI)) * 0.045);
          if (u.t > 1.2) { u.state = "orbit"; u.a = Math.random() * Math.PI * 2; b.visible = true; b.scale.set(1, 1, 1); drop.scale.setScalar(1); }
        }
      }
      renderer.render(scene, camera);
    }
    frame();

    window.addEventListener("resize", () => {
      const w2 = mount.clientWidth || 400, h2 = mount.clientHeight || 500;
      camera.aspect = w2 / h2; camera.updateProjectionMatrix();
      renderer.setSize(w2, h2);
    });
  }

  if (document.readyState === "complete" || document.readyState === "interactive") start();
  else document.addEventListener("DOMContentLoaded", start);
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
  const isMobile = window.matchMedia("(max-width: 720px)").matches;
  const MAX_DROPS = isMobile ? 26 : 60;
  const GRAV = 1500; // px/s^2

  let W = 0, H = 0, dpr = 1;
  let colliders = { drop: null, portrait: null };

  function measure() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = hero.clientWidth; H = hero.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const hr = hero.getBoundingClientRect();
    const ph = hero.querySelector(".hero__photo");
    const pic = hero.querySelector(".hero__photo picture");
    if (ph) {
      const r = ph.getBoundingClientRect();
      const cx = r.left - hr.left + r.width / 2, cy = r.top - hr.top + r.height * 0.52;
      colliders.drop = { x: cx, y: cy, r: Math.min(r.width, r.height) * 0.46 };
    }
    if (pic) {
      const r = pic.getBoundingClientRect();
      colliders.portrait = { x0: r.left - hr.left, y0: r.top - hr.top, x1: r.right - hr.left, y1: r.bottom - hr.top };
    }
  }
  measure();
  window.addEventListener("resize", measure);

  const drops = [], splats = [], glyphs = [], ripples = [];

  function spawn() {
    if (drops.length >= MAX_DROPS) return;
    drops.push({
      x: Math.random() * W, y: -20,
      vx: (Math.random() - 0.5) * 30, vy: 120 + Math.random() * 160,
      r: 1.6 + Math.random() * 2.4
    });
  }

  function themeInk(a) {
    const light = document.documentElement.getAttribute("data-theme") === "light";
    return light ? `rgba(70,90,110,${a})` : `rgba(190,215,235,${a})`;
  }
  function red(a) { return `rgba(226,52,43,${a})`; }

  function toGlyphs(x, y, n, spread) {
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
    let dt = (now - last) / 1000; last = now;
    if (dt > 0.05) dt = 0.05;
    ctx.clearRect(0, 0, W, H);

    if (Math.random() < (isMobile ? 0.4 : 0.8)) spawn();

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
      const c = colliders.drop;
      if (c) { const dx = d.x - c.x, dy = d.y - c.y; if (dx * dx + dy * dy < c.r * c.r) hit = "water"; }
      const pr = colliders.portrait;
      if (!hit && pr && d.x > pr.x0 && d.x < pr.x1 && d.y > pr.y0 && d.y < pr.y1) hit = "portrait";
      if (!hit && d.y > H - 8) hit = "floor";
      if (hit === "water") {
        ripples.push({ x: d.x, y: d.y, r: d.r * 2, life: 1 });
        toGlyphs(d.x, d.y, 2, 6);
        drops.splice(i, 1); continue;
      }
      if (hit === "portrait") { splash(d.x, d.y, d.r); toGlyphs(d.x, d.y, 2, 14); drops.splice(i, 1); continue; }
      if (hit === "floor") {
        if (d.r > 3.4 && d.vy > 500) { // one bounce for fat fast drops
          d.y = H - 8; d.vy = -d.vy * 0.32; d.vx *= 0.6; d.r *= 0.8;
          splash(d.x, H - 6, d.r * 0.6);
        } else { splash(d.x, H - 6, d.r); drops.splice(i, 1); }
        continue;
      }
      // streak render
      const sp = Math.min(1, d.vy / 700);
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
      s.vy += GRAV * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt * 2.2;
      if (s.life <= 0 || s.y > H) { splats.splice(i, 1); continue; }
      ctx.fillStyle = themeInk(0.7 * s.life);
      const sr = s.r * s.life; if (sr > 0 && isFinite(sr)) { ctx.beginPath(); ctx.arc(s.x, s.y, sr, 0, Math.PI * 2); ctx.fill(); }
    }

    // ripple rings on the water shape
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i];
      r.r += 60 * dt; r.life -= dt * 1.6;
      if (r.life <= 0) { ripples.splice(i, 1); continue; }
      ctx.strokeStyle = themeInk(0.5 * r.life); ctx.lineWidth = 1.2;
      if (r.r > 0 && isFinite(r.r)) { ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.stroke(); }
    }

    // code glyphs fall on and fade
    ctx.textAlign = "center";
    for (let i = glyphs.length - 1; i >= 0; i--) {
      const g = glyphs[i];
      g.vy += 120 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.life -= dt * 0.55;
      if (g.life <= 0 || g.y > H - 4) { glyphs.splice(i, 1); continue; }
      if (Math.random() < 0.06) g.ch = GLYPHS[(Math.random() * GLYPHS.length) | 0];
      ctx.font = `600 ${g.size}px "JetBrains Mono", monospace`;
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
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.width = window.innerWidth * DPR;
    H = canvas.height = window.innerHeight * DPR;
    canvas.style.width = window.innerWidth + "px";
    canvas.style.height = window.innerHeight + "px";
  }
  resize();
  window.addEventListener("resize", resize);

  const COUNT = 46;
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
