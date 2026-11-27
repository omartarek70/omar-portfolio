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

    const geo = new THREE.IcosahedronGeometry(2.1, 0);
    const mat = new THREE.MeshBasicMaterial({ color: 0xe2342b, wireframe: true, transparent: true, opacity: 0.5 });
    const mesh = new THREE.Mesh(geo, mat);
    scene.add(mesh);

    let raf = null, inView = true;

    function frame() {
      raf = null;
      if (!reduceMotion) {
        mesh.rotation.y += 0.0028;
        mesh.rotation.x += 0.0011;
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
    (window.requestIdleCallback || window.setTimeout)(start, 200);
  } else {
    // three.js is deferred; wait for it without blocking the page.
    window.addEventListener("load", () => (window.requestIdleCallback || window.setTimeout)(start, 300));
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
