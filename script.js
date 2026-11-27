/* ============================================================
   OMAR TAREK — PORTFOLIO v2 / script.js
   ============================================================ */

document.getElementById("year").textContent = new Date().getFullYear();
const body = document.body;
function pad2(n) { n = String(n); return n.length < 2 ? "0" + n : n; }

/* ---------- CONTENT DATA ---------- */
const WORK = [
  { name: "FreshCart", tagline: "Grocery storefront built with Next.js and Tailwind: products, categories, brands, cart, checkout, orders, login and registration.", repo: "https://github.com/omartarek70/omar-tareq", demo: "https://omar-tareq.vercel.app", grad: "linear-gradient(135deg,#1f5c3f,#0a0a0a)", tag: "Retail" },
  { name: "ERP Management System", tagline: "Angular + ASP.NET Core", grad: "linear-gradient(135deg,#1c1c1c,#3a2020)", tag: "Enterprise" },
  { name: "Pharmacy POS", tagline: "Electron · SQLite", grad: "linear-gradient(135deg,#101820,#0a0a0a)", tag: "Desktop" },
  { name: "Clinic & Pharmacy Platform", tagline: "Concept · Angular + NestJS", grad: "linear-gradient(135deg,#1f2a1c,#0a0a0a)", tag: "Concept" },
  { name: "E-Commerce Web App", tagline: "React + .NET", grad: "linear-gradient(135deg,#22181c,#0a0a0a)", tag: "Retail" },
  { name: "Linked Posts", tagline: "React · JWT Auth", grad: "linear-gradient(135deg,#181c24,#0a0a0a)", tag: "Social" }
];

const SKILLS = [
  "C#", "TypeScript", "JavaScript", "SQL",
  "React.js", "Angular", "Redux Toolkit", "RxJS",
  "ASP.NET Core Web API", "Entity Framework Core", "LINQ", "RESTful APIs", "JWT & Authentication",
  "SQL Server", "PostgreSQL (basic)",
  "Git & GitHub", "Postman", "Docker (fundamentals)",
  "CCNA"
];

const PROCESS = [
  { n: "01", t: "Understand", d: "Read the requirement precisely before touching a single component." },
  { n: "02", t: "Plan &amp; Architect", d: "Sketch the data flow and component structure end to end." },
  { n: "03", t: "Design UI", d: "Build the smallest correct piece — responsive, accessible, first." },
  { n: "04", t: "Build &amp; Test", d: "Wire the API, verify against edge cases, keep the diff clean." },
  { n: "05", t: "Deploy &amp; Iterate", d: "Ship, watch how it's used, tighten what needs tightening." }
];

/* ---------- RENDER: WORK ---------- */
const workGrid = document.getElementById("work-grid");
WORK.forEach((w, i) => {
  const el = document.createElement("article");
  el.className = "work-card reveal";
  el.innerHTML = `
    <div class="work-card__visual" style="background:${w.grad}">
      <span class="work-card__tag">${w.tag}</span>
      <h4>${w.name}</h4>
    </div>
    <div class="work-card__foot">
      <span class="work-card__index">${pad2(i + 1)}</span>
      <div class="work-card__meta">
        <h3>${w.name}</h3>
        <p>${w.tagline}</p>
      </div>
      ${w.repo ? `<span class="work-card__links"><a class="work-card__demo" href="${w.demo}" target="_blank" rel="noopener">Live demo</a><a class="work-card__arrow" href="${w.repo}" target="_blank" rel="noopener" aria-label="View ${w.name} code on GitHub"><svg viewBox="0 0 16 16" fill="none"><path d="M4 12l8-8M6 4h6v6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg></a></span>` : ""}
    </div>`;
  workGrid.appendChild(el);
});

/* ---------- RENDER: SKILLS CHIPS ---------- */
const chipRow = document.getElementById("chip-row");
SKILLS.forEach(s => {
  const el = document.createElement("span");
  el.className = "chip";
  el.textContent = s;
  chipRow.appendChild(el);
});

/* ---------- RENDER: PROCESS ---------- */
const processList = document.getElementById("process-list");
PROCESS.forEach(p => {
  const el = document.createElement("li");
  el.className = "process-item reveal";
  el.innerHTML = `<span class="process-item__num">${p.n}</span><div><h4>${p.t}</h4><p>${p.d}</p></div>`;
  processList.appendChild(el);
});

/* ---------- SCROLL REVEAL ---------- */
const io = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) { entry.target.classList.add("is-visible"); io.unobserve(entry.target); }
  });
}, { threshold: 0.12, rootMargin: "0px 0px -60px 0px" });
document.querySelectorAll(".reveal").forEach(t => io.observe(t));

/* ---------- THEME TOGGLE ---------- */
const themeToggle = document.getElementById("theme-toggle");
const storedTheme = localStorage.getItem("ot-theme");
const prefersLight = window.matchMedia("(prefers-color-scheme: light)").matches;
let currentTheme = storedTheme || (prefersLight ? "light" : "dark");
applyTheme(currentTheme);
themeToggle.addEventListener("click", () => {
  currentTheme = currentTheme === "dark" ? "light" : "dark";
  applyTheme(currentTheme);
  localStorage.setItem("ot-theme", currentTheme);
});
function applyTheme(theme) {
  body.setAttribute("data-theme", theme);
  themeToggle.setAttribute("aria-pressed", theme === "light" ? "true" : "false");
}

/* ---------- MOBILE MENU ---------- */
const burger = document.getElementById("nav-burger");
const mobileMenu = document.getElementById("mobile-menu");
burger.addEventListener("click", () => {
  const isOpen = mobileMenu.classList.toggle("open");
  burger.setAttribute("aria-expanded", isOpen ? "true" : "false");
});
mobileMenu.querySelectorAll("a").forEach(a => a.addEventListener("click", () => {
  mobileMenu.classList.remove("open");
  burger.setAttribute("aria-expanded", "false");
}));

/* ============================================================
   LIGHT 3D ACCENT — a single slow-spinning wireframe icosahedron
   behind the portrait. Deliberately minimal: one shape, one
   light, no orbit controls, respects reduced-motion.
   ============================================================ */
(function heroThree() {
  const mount = document.getElementById("hero-3d");
  if (!mount || typeof THREE === "undefined") return;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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

  let raf;
  function animate() {
    if (!reduceMotion) {
      mesh.rotation.y += 0.0028;
      mesh.rotation.x += 0.0011;
    }
    renderer.render(scene, camera);
    raf = requestAnimationFrame(animate);
  }
  animate();

  function onResize() {
    const nw = mount.clientWidth || w, nh = mount.clientHeight || h;
    camera.aspect = nw / nh; camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
  }
  window.addEventListener("resize", onResize);
})();

/* ============================================================
   AMBIENT CANVAS — faint drifting particles across the whole
   page, kept subtle (low opacity, few particles) per "light 3D".
   ============================================================ */
(function ambientParticles() {
  const canvas = document.getElementById("fx-canvas");
  const ctx = canvas.getContext("2d");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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

  function draw() {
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
    requestAnimationFrame(draw);
  }
  draw();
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

    const subject = `Portfolio inquiry from ${name}`;
    const body = `${message}\n\n— ${name} (${email})`;
    const mailtoLink = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

    window.location.href = mailtoLink;
    contactNote.dataset.state = "ok";
    contactNote.textContent = "Your email app should open with the message ready. If nothing opens, write to omartarek2166@gmail.com or use WhatsApp.";
  });
}

/* ---------- SAFE TOP-LINK NAVIGATION ---------- */
document.querySelectorAll('a[href="#"]').forEach(link => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
});

/* ---------- NAV SHADOW ON SCROLL ---------- */
const navEl = document.getElementById("nav");
window.addEventListener("scroll", () => {
  navEl.style.boxShadow = window.scrollY > 40 ? "0 1px 0 var(--line)" : "none";
}, { passive: true });
