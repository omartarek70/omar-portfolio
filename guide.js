/* ============================================================
   QATRA — the water-drop guide.
   - Intro loader (once per session, ~2.5s max)
   - Follows the visitor: announces each section/page when it
     scrolls into view, and explains a project when its card
     is clicked
   - Speaks with the browser's speech synthesis in the selected
     language (text bubble always shows)
   ============================================================ */
(function () {
  var TT = function (k, f) { return window.OT_I18N ? (window.OT_I18N.t(k) || f) : f; };
  var SPEECH_LANG = { en: "en-US", ar: "ar-EG", fr: "fr-FR", de: "de-DE", es: "es-ES", it: "it-IT", tr: "tr-TR", zh: "zh-CN" };
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var unlocked = false;          // speech allowed (first user gesture)
  var muted = false;
  try { muted = localStorage.getItem("ot-guide-mute") === "1"; } catch (e) {}
  var currentKey = null;         // guide id of the visible message
  var announced = {};            // id -> timestamp of last announce
  var REPEAT_AFTER = 60000;      // don't re-announce a section for a minute
  var dwellTimer = null;
  var hideTimer = null;
  var loaderDone = false;

  /* ---------------- DOM ---------------- */
  var wrap = document.createElement("div");
  wrap.id = "qatra";
  wrap.innerHTML =
    '<div class="qatra__bubble" id="qatra-bubble" role="status" hidden>' +
      '<button type="button" class="qatra__close" id="qatra-close"></button>' +
      '<p class="qatra__text" id="qatra-text"></p>' +
      '<p class="qatra__hint" id="qatra-hint"></p>' +
    '</div>' +
    '<button type="button" class="qatra__body" id="qatra-body" aria-label="Qatra">' +
      '<svg viewBox="0 0 64 80" aria-hidden="true">' +
        '<defs><linearGradient id="qgrad" x1="0" y1="0" x2="1" y2="1">' +
          '<stop offset="0" stop-color="#ff5a4d"/><stop offset="0.55" stop-color="#e2342b"/><stop offset="1" stop-color="#8f1710"/>' +
        '</linearGradient></defs>' +
        '<path class="qatra__shape" d="M32 4 C32 4 10 34 10 52 a22 22 0 0 0 44 0 C54 34 32 4 32 4 Z" fill="url(#qgrad)"/>' +
        '<ellipse class="qatra__glint" cx="23" cy="40" rx="5" ry="9" fill="#fff" opacity="0.45" transform="rotate(-18 23 40)"/>' +
        '<g class="qatra__face">' +
          '<circle class="qatra__eye" cx="25" cy="50" r="3.1" fill="#1b0503"/>' +
          '<circle class="qatra__eye" cx="39" cy="50" r="3.1" fill="#1b0503"/>' +
          '<circle cx="26.1" cy="48.9" r="1" fill="#fff"/>' +
          '<circle cx="40.1" cy="48.9" r="1" fill="#fff"/>' +
          '<path class="qatra__mouth" d="M27 59 q5 4.5 10 0" fill="none" stroke="#1b0503" stroke-width="2.2" stroke-linecap="round"/>' +
        '</g>' +
      '</svg>' +
      '<span class="qatra__ring" aria-hidden="true"></span>' +
    '</button>' +
    '<button type="button" class="qatra__voice" id="qatra-voice">' +
      '<svg class="qatra__spk-on" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4Z" stroke-linejoin="round"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" stroke-linecap="round"/></svg>' +
      '<svg class="qatra__spk-off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4Z" stroke-linejoin="round"/><path d="M16.5 9.5l5 5m0-5l-5 5" stroke-linecap="round"/></svg>' +
    '</button>';
  document.body.appendChild(wrap);

  var bubble = document.getElementById("qatra-bubble");
  var textEl = document.getElementById("qatra-text");
  var hintEl = document.getElementById("qatra-hint");
  var bodyBtn = document.getElementById("qatra-body");
  var voiceBtn = document.getElementById("qatra-voice");
  var closeBtn = document.getElementById("qatra-close");

  function refreshVoiceBtn() {
    voiceBtn.classList.toggle("is-muted", muted);
    voiceBtn.setAttribute("aria-label", muted ? TT("g.ui.voice_off", "Unmute the guide voice") : TT("g.ui.voice_on", "Mute the guide voice"));
    voiceBtn.setAttribute("aria-pressed", muted ? "true" : "false");
  }
  closeBtn.setAttribute("aria-label", TT("g.ui.close", "Close"));
  refreshVoiceBtn();

  /* ---------------- speech ---------------- */
  function pickVoice(langCode) {
    if (!("speechSynthesis" in window)) return null;
    var voices = window.speechSynthesis.getVoices() || [];
    var code = (SPEECH_LANG[langCode] || "en-US").toLowerCase();
    var pref = code.slice(0, 2);
    var v = voices.find(function (x) { return (x.lang || "").toLowerCase() === code; });
    if (!v) v = voices.find(function (x) { return (x.lang || "").toLowerCase().indexOf(pref) === 0; });
    return v || null;
  }
  if ("speechSynthesis" in window) window.speechSynthesis.getVoices(); // warm up

  var stickyShown = false;
  var speaking = false, speakToken = 0, keepAlive = null, deferred = null;
  function splitChunks(text) {
    var parts = String(text).match(/[^.!?؟۔。！？\n]+[.!?؟۔。！？]*/g) || [text];
    var out = [], cur = "";
    parts.forEach(function (p) {
      p = p.trim(); if (!p) return;
      if ((cur + " " + p).length < 110) cur = (cur ? cur + " " : "") + p;
      else { if (cur) out.push(cur); cur = p; }
    });
    if (cur) out.push(cur);
    // break any overlong piece at commas/spaces
    var fin = [];
    out.forEach(function (c) {
      while (c.length > 160) {
        var k = c.lastIndexOf(",", 150); if (k < 40) k = c.lastIndexOf(" ", 150); if (k < 40) k = 150;
        fin.push(c.slice(0, k + 1).trim()); c = c.slice(k + 1).trim();
      }
      if (c) fin.push(c);
    });
    return fin;
  }
  function stopSpeech() {
    speakToken++; speaking = false;
    clearInterval(keepAlive); keepAlive = null;
    if ("speechSynthesis" in window) { try { window.speechSynthesis.cancel(); } catch (e) {} }
    wrap.classList.remove("is-speaking");
  }
  function speechDone(token) {
    if (token !== speakToken) return;
    speaking = false; clearInterval(keepAlive); keepAlive = null;
    wrap.classList.remove("is-speaking");
    if (deferred) { var d = deferred; deferred = null; setTimeout(function () { show(d); }, 400); }
    else if (!stickyShown) scheduleHide(2500);
  }
  function speak(text) {
    if (muted || !unlocked || !("speechSynthesis" in window)) return;
    try {
      stopSpeech();
      var token = speakToken;
      var lang = window.OT_I18N ? window.OT_I18N.lang : "en";
      var chunks = splitChunks(text), idx = 0;
      speaking = true;
      wrap.classList.add("is-speaking");
      function next() {
        if (token !== speakToken) return;
        if (idx >= chunks.length) { speechDone(token); return; }
        var u = new SpeechSynthesisUtterance(chunks[idx++]);
        u.lang = SPEECH_LANG[lang] || "en-US";
        var v = pickVoice(lang);
        if (v) u.voice = v;
        u.rate = 1; u.pitch = 1.05;
        u.onend = function () { next(); };
        u.onerror = function (ev) { if (ev && (ev.error === "canceled" || ev.error === "interrupted")) return; next(); };
        window.speechSynthesis.speak(u);
      }
      // keep Chrome's synth from stalling on long speech
      keepAlive = setInterval(function () {
        if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
          window.speechSynthesis.pause(); window.speechSynthesis.resume();
        }
      }, 10000);
      setTimeout(next, 80); // let cancel() settle before speaking
    } catch (e) { speaking = false; }
  }

  /* ---------------- bubble ---------------- */
  function show(id, opts) {
    opts = opts || {};
    // don't cut off the guide mid-sentence for an automatic scroll announcement
    if (opts.auto && speaking) { deferred = id; return; }
    var msg = TT("g." + id, null);
    if (!msg) return;
    currentKey = id;
    textEl.textContent = msg;
    hintEl.textContent = unlocked ? "" : TT("g.ui.hint", "Tap me to hear it out loud");
    hintEl.hidden = unlocked;
    bubble.hidden = false;
    wrap.classList.add("has-bubble");
    if (!reduceMotion) {
      wrap.classList.remove("is-pop");
      void wrap.offsetWidth;
      wrap.classList.add("is-pop");
    }
    clearTimeout(hideTimer);
    stickyShown = !!opts.sticky;
    if (!opts.sticky) scheduleHide(9000);
    if (unlocked) speak(msg);
    else pendingSpeak = msg;
  }
  var pendingSpeak = null;
  function scheduleHide(ms) {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(function () {
      if (speaking) { scheduleHide(1500); return; } // never hide while still talking
      hideBubble();
    }, ms);
  }
  function hideBubble() {
    bubble.hidden = true;
    wrap.classList.remove("has-bubble");
    deferred = null;
    stopSpeech();
  }

  closeBtn.addEventListener("click", function (e) { e.stopPropagation(); hideBubble(); });
  bodyBtn.addEventListener("click", function () {
    if (bubble.hidden) { if (currentKey) show(currentKey, { sticky: true }); }
    else { var msg = textEl.textContent; if (msg) speak(msg); }
  });
  voiceBtn.addEventListener("click", function (e) {
    e.stopPropagation();
    muted = !muted;
    try { localStorage.setItem("ot-guide-mute", muted ? "1" : "0"); } catch (err) {}
    if (muted) stopSpeech();
    refreshVoiceBtn();
    if (!muted && !bubble.hidden) speak(textEl.textContent);
  });

  // first gesture anywhere unlocks speech
  function unlock() {
    if (unlocked) return;
    unlocked = true;
    hintEl.hidden = true;
    if (pendingSpeak && !bubble.hidden) { speak(pendingSpeak); pendingSpeak = null; }
  }
  window.addEventListener("pointerdown", unlock, { passive: true });
  window.addEventListener("keydown", unlock);

  /* ---------------- section announcements ---------------- */
  function tryAnnounce(id) {
    var now = Date.now();
    if (announced[id] && now - announced[id] < REPEAT_AFTER) return;
    announced[id] = now;
    show(id, { auto: true });
  }
  // Announce the section that actually sits at the middle of the viewport
  // (one timer, re-checked at fire time so text never lags behind the page).
  var guideEls = Array.prototype.slice.call(document.querySelectorAll("[data-guide]")).filter(function (el) {
    return el.getAttribute("data-guide").indexOf("p_") !== 0; // project cards speak on click only
  });
  function activeSection() {
    if (window.scrollY < 120) {
      var first = guideEls[0];
      return first ? first.getAttribute("data-guide") : null;
    }
    var mid = window.innerHeight / 2, best = null, bestArea = Infinity;
    guideEls.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top <= mid && r.bottom >= mid && r.height < bestArea) { best = el; bestArea = r.height; }
    });
    return best ? best.getAttribute("data-guide") : null;
  }
  function scheduleCheck() {
    clearTimeout(dwellTimer);
    dwellTimer = setTimeout(function () {
      if (!loaderDone) return;
      var id = activeSection();
      if (id) tryAnnounce(id);
    }, 700);
  }
  window.addEventListener("scroll", scheduleCheck, { passive: true });
  window.addEventListener("resize", scheduleCheck);

  // clicking a project card explains it (links stay links)
  document.querySelectorAll('.work-card[data-guide^="p_"]').forEach(function (card) {
    card.addEventListener("click", function (e) {
      if (e.target.closest("a")) return;
      var id = card.getAttribute("data-guide");
      announced[id] = Date.now();
      show(id);
    });
  });

  // language switch: re-render the visible bubble, stop old speech
  document.addEventListener("ot-lang", function () {
    closeBtn.setAttribute("aria-label", TT("g.ui.close", "Close"));
    refreshVoiceBtn();
    stopSpeech();
    if (!bubble.hidden && currentKey) show(currentKey, { sticky: true });
  });

  /* ---------------- intro loader (once per session) ---------------- */
  function startGuide() {
    loaderDone = true;
    var seen = false;
    try { seen = sessionStorage.getItem("ot_loader_seen") === "1"; } catch (e) {}
    var headEl = document.querySelector(".page-head[data-guide]");
    if (!seen) {
      try { sessionStorage.setItem("ot_loader_seen", "1"); } catch (e) {}
      announced["hero"] = Date.now();
      if (headEl) announced[headEl.getAttribute("data-guide")] = Date.now();
      setTimeout(function () { show("intro"); }, 350);
    } else if (headEl) {
      var id = headEl.getAttribute("data-guide");
      announced[id] = Date.now();
      setTimeout(function () { show(id); }, 900);
    } else {
      announced["hero"] = Date.now();
    }
  }

  var loaderShown = false;
  try { loaderShown = sessionStorage.getItem("ot_loader_seen") === "1"; } catch (e) {}
  if (loaderShown || reduceMotion) { startGuide(); return; }

  var loader = document.createElement("div");
  loader.id = "qatra-loader";
  loader.innerHTML =
    '<div class="qatra-loader__inner">' +
      '<div class="qatra-loader__logo"><img class="qatra-loader__base" src="/assets/ot-mark.png" alt=""><img class="qatra-loader__fill" id="qatra-fill" src="/assets/ot-mark.png" alt=""></div>' +
      '<p class="qatra-loader__pct" id="qatra-pct">0%</p>' +
      '<p class="qatra-loader__word">OMAR TAREK</p>' +
    '</div>';
  document.body.appendChild(loader);
  document.documentElement.classList.add("qatra-loading");

  var t0 = null, DURATION = 2100, finished = false;
  var pctEl = document.getElementById("qatra-pct");
  var fillEl = document.getElementById("qatra-fill");
  function tick(ts) {
    if (finished) return;
    if (t0 === null) t0 = ts;
    var p = Math.min((ts - t0) / DURATION, 1);
    var eased = 1 - Math.pow(1 - p, 2);
    pctEl.textContent = Math.round(eased * 100) + "%";
    fillEl.style.clipPath = "inset(" + (100 - eased * 100).toFixed(1) + "% 0 0 0)";
    if (p < 1) requestAnimationFrame(tick);
    else finish();
  }
  function finish() {
    if (finished) return;
    finished = true;
    loader.classList.add("is-done");
    document.documentElement.classList.remove("qatra-loading");
    setTimeout(function () { loader.remove(); }, 650);
    startGuide();
  }
  requestAnimationFrame(tick);
  setTimeout(finish, 2600); // hard cap, always under 3s
})();

/* Keep the speech bubble off the case cards at every width: while the bubble's own
   area would cover a screenshot, a project name or a link, it steps aside and leaves
   the droplet and the voice button. On wide screens the card list leaves it a lane,
   so this only fires on the widths in between. */
(function () {
  var wrap = document.getElementById("qatra");
  if (!wrap) return;
  var bubble = document.getElementById("qatra-bubble");
  if (!bubble) return;
  var cards = document.querySelectorAll(".case__card, .case__hero, .case__name, .case__demo, .case__repo, .feature__frame, .feature__phone, .feature__detail, .feature__title, .feature__cta");
  if (!cards.length) return;
  var queued = false;
  function overlaps(a, b) { return !(a.right < b.left || a.left > b.right || a.bottom < b.top || a.top > b.bottom); }
  function check() {
    queued = false;
    if (bubble.hidden) { wrap.classList.remove("qatra--behind"); return; }
    var r = bubble.getBoundingClientRect();
    var hit = false;
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i].getBoundingClientRect();
      if (c.bottom < -80 || c.top > window.innerHeight + 80) continue;
      if (overlaps(r, c)) { hit = true; break; }
    }
    wrap.classList.toggle("qatra--behind", hit);
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(check); } }
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue);
  var mo = new MutationObserver(function () {
    requestAnimationFrame(function () { check(); setTimeout(check, 140); });
  });
  mo.observe(bubble, { attributes: true, attributeFilter: ["hidden"] });
  queue();
  setTimeout(check, 200);
})();
