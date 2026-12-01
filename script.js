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
  themeToggle.setAttribute("aria-label", theme === "light" ? "Switch to dark mode" : "Switch to light mode");
}

/* ---------- MOBILE MENU ---------- */
const burger = document.getElementById("nav-burger");
const mobileMenu = document.getElementById("mobile-menu");

function setMenu(open) {
  mobileMenu.classList.toggle("open", open);
  burger.setAttribute("aria-expanded", open ? "true" : "false");
  burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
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
(function heroThree() {
  const mount = document.getElementById("hero-3d");
  if (!mount) return;

  function start() {
    if (typeof THREE === "undefined") return;
    const w = mount.clientWidth || 400, h = mount.clientHeight || 500;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    camera.position.set(0, 0, 6);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    mount.appendChild(renderer.domElement);

    const group = new THREE.Group();
    scene.add(group);
    const RED = 0xe2342b;
    const light = document.documentElement.getAttribute('data-theme') === 'light';
    const INK = light ? 0x1b1815 : 0xf3f1ea;
    // wireframe shell
    const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(2.1, 1),
      new THREE.MeshBasicMaterial({ color: RED, wireframe: true, transparent: true, opacity: 0.32 }));
    group.add(shell);
    // lit core
    scene.add(new THREE.AmbientLight(0xffffff, 0.35));
    const key = new THREE.PointLight(0xff5a4d, 2.2, 30); key.position.set(4, 3, 5); scene.add(key);
    const rim = new THREE.PointLight(0xffffff, 1.1, 30); rim.position.set(-5, -2, 3); scene.add(rim);
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 0),
      new THREE.MeshStandardMaterial({ color: 0x1a1a1a, metalness: 0.85, roughness: 0.25, flatShading: true }));
    group.add(core);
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
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22),
        new THREE.MeshStandardMaterial({ color: i % 3 === 0 ? RED : 0x2a2a2a, metalness: 0.6, roughness: 0.35 }));
      const ang = (i / 14) * Math.PI * 2, rad = 2.9 + (i % 4) * 0.28;
      m.userData = { ang, rad, y: (Math.random() - 0.5) * 3.2, sp: 0.15 + Math.random() * 0.25 };
      group.add(m); cubes.push(m);
    }
    // particle halo
    const N = 260, pos = new Float32Array(N * 3);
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

    let raf = null, inView = true;

    function frame() {
      raf = null;
      if (!reduceMotion) {
        clock += 0.016;
        px += (tx - px) * 0.05; py += (ty - py) * 0.05;
        shell.rotation.y += 0.0028; shell.rotation.x += 0.0011;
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
      if (inView && pageVisible()) raf = requestAnimationFrame(frame);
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
    window.addEventListener("load", () => setTimeout(start, 300));
  }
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
      contactNote.textContent = "Please fill in every field first.";
      contactNote.dataset.state = "error";
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      contactNote.textContent = "That email address looks incomplete.";
      contactNote.dataset.state = "error";
      return;
    }

    const subject = `Portfolio inquiry from ${name}`;
    const body = `${message}\n\n— ${name} (${email})`;
    const mailtoLink = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

    window.location.href = mailtoLink;
    contactNote.dataset.state = "ok";
    contactNote.textContent = "Your email app should open with the message ready. If nothing opens, write to omartarek2166@gmail.com or use WhatsApp.";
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
    copyLabel.textContent = "Copied";
    setTimeout(() => {
      copyBtn.dataset.copied = "false";
      copyLabel.textContent = "Copy email address";
    }, 2200);
  });
}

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
