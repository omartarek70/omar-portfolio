/* ============================================================
   i18n core — dictionary registry, translation applier and the
   language switcher. Language files set window.OT_DICT.<lang>.
   ============================================================ */
window.OT_DICT = window.OT_DICT || {};

window.OT_I18N = (function () {
  var LANGS = [
    { code: "en", name: "English" },
    { code: "ar", name: "العربية" },
    { code: "fr", name: "Français" },
    { code: "de", name: "Deutsch" },
    { code: "es", name: "Español" },
    { code: "it", name: "Italiano" },
    { code: "tr", name: "Türkçe" },
    { code: "zh", name: "中文" }
  ];
  var TITLES = {
    "/": "meta.title_home",
    "/index.html": "meta.title_home",
    "/projects/": "meta.title_projects",
    "/about/": "meta.title_about",
    "/contact/": "meta.title_contact",
    "/notes/": "meta.title_notes"
  };
  var current = "en";

  function detect() {
    try {
      var q = new URLSearchParams(window.location.search).get("lang");
      if (q && window.OT_DICT[q]) { try { localStorage.setItem("ot-lang", q); } catch (e) {} return q; }
      var L = localStorage.getItem("ot-lang");
      if (L && window.OT_DICT[L]) return L;
      var n = (navigator.language || "en").slice(0, 2).toLowerCase();
      if (window.OT_DICT[n]) return n;
    } catch (e) {}
    return "en";
  }

  function t(key, lang) {
    lang = lang || current;
    var d = window.OT_DICT[lang] || {};
    if (Object.prototype.hasOwnProperty.call(d, key)) return d[key];
    var en = window.OT_DICT.en || {};
    if (Object.prototype.hasOwnProperty.call(en, key)) return en[key];
    return null;
  }

  function apply(lang) {
    current = lang;
    var d = window.OT_DICT[lang] || {};
    document.documentElement.setAttribute("lang", lang);
    document.documentElement.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
    if (lang === "ar" && !document.getElementById("ot-arabic-font")) {
      var f = document.createElement("link");
      f.id = "ot-arabic-font"; f.rel = "stylesheet";
      f.href = "https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;900&display=swap";
      document.head.appendChild(f);
    }
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var v = t(el.getAttribute("data-i18n"), lang);
      if (v != null) el.textContent = v;
    });
    document.querySelectorAll("[data-i18n-html]").forEach(function (el) {
      var v = t(el.getAttribute("data-i18n-html"), lang);
      if (v != null) el.innerHTML = v;
    });
    document.querySelectorAll("[data-i18n-ph]").forEach(function (el) {
      var v = t(el.getAttribute("data-i18n-ph"), lang);
      if (v != null) el.setAttribute("placeholder", v);
    });
    document.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
      var v = t(el.getAttribute("data-i18n-aria"), lang);
      if (v != null) el.setAttribute("aria-label", v);
    });
    var path = window.location.pathname;
    var tkey = TITLES[path] || TITLES[path.replace(/\/index\.html$/, "/")];
    if (tkey) { var tv = t(tkey, lang); if (tv) document.title = tv; }
    var btn = document.getElementById("lang-toggle");
    if (btn) btn.querySelector(".lang__code").textContent = lang.toUpperCase();
    document.querySelectorAll(".lang__menu button").forEach(function (b) {
      b.setAttribute("aria-pressed", b.dataset.lang === lang ? "true" : "false");
    });
    document.querySelectorAll(".mobile-menu__langs button").forEach(function (b) {
      b.setAttribute("aria-pressed", b.dataset.lang === lang ? "true" : "false");
    });
    document.dispatchEvent(new CustomEvent("ot-lang", { detail: { lang: lang } }));
  }

  function set(lang) {
    if (!window.OT_DICT[lang]) return;
    try { localStorage.setItem("ot-lang", lang); } catch (e) {}
    if (lang === "ar" && !document.getElementById("ot-arabic-font")) {
      var f = document.createElement("link");
      f.id = "ot-arabic-font"; f.rel = "stylesheet";
      f.href = "https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;900&display=swap";
      document.head.appendChild(f);
    }
    apply(lang);
  }

  function buildSwitcher() {
    var actions = document.querySelector(".nav__actions");
    if (actions && !document.getElementById("lang-toggle")) {
      var wrap = document.createElement("div");
      wrap.className = "lang";
      var btn = document.createElement("button");
      btn.id = "lang-toggle";
      btn.className = "lang__toggle";
      btn.type = "button";
      btn.setAttribute("aria-haspopup", "true");
      btn.setAttribute("aria-expanded", "false");
      btn.setAttribute("aria-label", "Language");
      btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="8.6"/><path d="M3.4 12h17.2M12 3.4c2.4 2.3 3.7 5.3 3.7 8.6s-1.3 6.3-3.7 8.6c-2.4-2.3-3.7-5.3-3.7-8.6s1.3-6.3 3.7-8.6Z"/></svg><span class="lang__code">' + current.toUpperCase() + "</span>";
      var menu = document.createElement("div");
      menu.className = "lang__menu";
      menu.setAttribute("role", "menu");
      LANGS.forEach(function (L) {
        var b = document.createElement("button");
        b.type = "button";
        b.dataset.lang = L.code;
        b.setAttribute("role", "menuitem");
        b.setAttribute("aria-pressed", L.code === current ? "true" : "false");
        b.innerHTML = '<span class="lang__name">' + L.name + '</span><span class="lang__tag">' + L.code.toUpperCase() + "</span>";
        b.addEventListener("click", function () { set(L.code); closeMenu(); });
        menu.appendChild(b);
      });
      function closeMenu() {
        wrap.classList.remove("open");
        btn.setAttribute("aria-expanded", "false");
      }
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        var open = wrap.classList.toggle("open");
        btn.setAttribute("aria-expanded", open ? "true" : "false");
      });
      document.addEventListener("click", function (e) { if (!wrap.contains(e.target)) closeMenu(); });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenu(); });
      wrap.appendChild(btn);
      wrap.appendChild(menu);
      actions.insertBefore(wrap, actions.firstChild);
    }
    var mm = document.getElementById("mobile-menu");
    if (mm && !mm.querySelector(".mobile-menu__langs")) {
      var row = document.createElement("div");
      row.className = "mobile-menu__langs";
      LANGS.forEach(function (L) {
        var b = document.createElement("button");
        b.type = "button";
        b.dataset.lang = L.code;
        b.textContent = L.code.toUpperCase();
        b.setAttribute("aria-label", L.name);
        b.setAttribute("aria-pressed", L.code === current ? "true" : "false");
        b.addEventListener("click", function () { set(L.code); });
        row.appendChild(b);
      });
      mm.appendChild(row);
    }
  }

  function init() {
    current = detect();
    buildSwitcher();
    apply(current);
  }
  if (document.readyState === "complete") init();
  else document.addEventListener("DOMContentLoaded", init);

  return { t: t, set: set, apply: apply, get lang() { return current; }, LANGS: LANGS };
})();
