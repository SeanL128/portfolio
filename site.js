(function () {
  "use strict";
  var reduced = matchMedia("(prefers-reduced-motion: reduce)");
  function $(id) { return document.getElementById(id); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, reduced.matches ? 0 : ms); }); }

  /* Scroll reveals: each section below the fold fades up once. Sections already on screen,
     reduced motion, and hash jumps (#work) skip it so nothing waits on animation. */
  if (!reduced.matches && !location.hash && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -10% 0px" });
    [].forEach.call(document.querySelectorAll("main > section"), function (s) {
      if (s.getBoundingClientRect().top < innerHeight * 0.9) return; // only a sliver showing still reveals
      s.classList.add("reveal"); io.observe(s);
    });
  }

  /* Footer: Philadelphia local time and build hash (decision 16). */
  var clock = $("clock");
  var fmt = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit" });
  function tick() { clock.textContent = fmt.format(new Date()); }
  tick(); setInterval(tick, 15000);
  // ponytail: reads the deployed commit from GitHub at runtime instead of a build step;
  // swap for an injected hash if the site ever gets a build pipeline.
  fetch("https://api.github.com/repos/SeanL128/portfolio/commits/main")
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (c) {
      if (!c || !c.sha) return;
      var a = document.createElement("a");
      a.href = c.html_url; a.textContent = "Build " + c.sha.slice(0, 7);
      $("build").appendChild(a);
    }).catch(function () {});

  /* Pipeline (decisions 7, 15): scripted, verify fails once then passes. */
  var STEPS = [
    ["spec", "Spec", "Writing down what done looks like.", "", 2400],
    ["plan", "Plan", "Breaking it into 3 steps and picking the files to change.", "", 3000],
    ["build", "Build", "Writing the change.", "", 2800],
    ["verify", "Verify", "2 tests failed. Sending it back to Build.", "fail", 3000],
    ["build", "Build", "Writing the change.", "", 2400],
    ["verify", "Verify", "All checks passed.", "pass", 2400],
    ["pr", "PR", "Opened a pull request with the change and what was checked.", "pass", 0]
  ];
  var stageEls = {};
  [].forEach.call($("stages").children, function (li) { stageEls[li.dataset.s] = li; });
  var order = ["spec", "plan", "build", "verify", "pr"];
  var log = $("log"), input = $("pipe-in"), btn = $("pipe-btn"), run = 0;

  function line(labelText, text, cls) {
    var li = document.createElement("li");
    if (labelText) { var b = document.createElement("b"); b.textContent = labelText; li.appendChild(b); }
    else li.className = "title";
    var s = document.createElement("span");
    if (cls) s.className = cls;
    s.textContent = text;
    li.appendChild(s);
    log.appendChild(li);
  }

  $("pipe-form").addEventListener("submit", async function (e) {
    e.preventDefault();
    var id = ++run; // a new run cancels the one in progress
    var spec = input.value.trim() || input.placeholder;
    log.replaceChildren();
    order.forEach(function (s) { stageEls[s].className = ""; });
    line("", "“" + spec + "”");
    for (var i = 0; i < STEPS.length; i++) {
      var st = STEPS[i], at = order.indexOf(st[0]);
      order.forEach(function (s, j) {
        stageEls[s].className = j < at ? "done" : j === at ? (st[3] === "fail" ? "fail" : "on") : "";
      });
      line(st[1], st[2], st[3]);
      await wait(st[4]);
      if (id !== run) return;
    }
    btn.textContent = "Run again";
  });

  /* Hover previews (decisions 30–33): desktop only, keyboard focus too. */
  var canHover = matchMedia("(hover: hover)");
  var pv = $("preview"), timers = [], current = null;
  var C = "var(--red)", G = "var(--blue)";

  function every(fn, ms) { timers.push(setInterval(fn, ms)); }
  function clear() { timers.forEach(clearInterval); timers = []; }

  var demos = {
    alloyd: function () {
      pv.className = "preview";
      pv.innerHTML = // xss-ok: static template, no visitor input
        '<div class="pv-cap">alloyd · one workload, two subscriptions</div>' +
        '<div class="lane"></div>' +
        '<div class="meter"><span>Claude</span><div class="track"><div class="fill" style="background:' + C + '"></div></div><span class="pv-cap">0%</span></div>' +
        '<div class="meter"><span>ChatGPT</span><div class="track"><div class="fill" style="background:' + G + '"></div></div><span class="pv-cap">0%</span></div>' +
        '<div class="pv-cap" style="margin-top:.6rem">Routing to Claude</div>';
      var fills = pv.querySelectorAll(".fill"), pcts = pv.querySelectorAll(".meter .pv-cap");
      var cap = pv.lastChild, lane = pv.querySelector(".lane"), c = 0, g = 0;
      function draw(note) {
        fills[0].style.width = c + "%"; fills[1].style.width = g + "%";
        pcts[0].textContent = c + "%"; pcts[1].textContent = g + "%"; cap.textContent = note;
      }
      if (reduced.matches) { c = 88; g = 36; draw("Claude near its limit, routing to ChatGPT"); return; }
      every(function () {
        if (c >= 88 && g >= 88) { c = 0; g = 0; draw("Limits reset, back to Claude"); return; }
        var toC = c < 88;
        var chip = document.createElement("span");
        chip.className = "chip"; chip.style.background = toC ? C : G;
        lane.appendChild(chip);
        requestAnimationFrame(function () { requestAnimationFrame(function () { chip.style.transform = "translateX(260px)"; }); });
        setTimeout(function () { chip.style.opacity = 0; setTimeout(function () { chip.remove(); }, 250); }, 700);
        if (toC) c = Math.min(88, c + 11); else g = Math.min(88, g + 13);
        draw(toC ? "Routing to Claude" : "Claude near its limit, routing to ChatGPT");
      }, 800);
    },

    nightcrew: function () {
      pv.className = "preview";
      var checks = ["Test re-run", "Tamper check", "Evidence judge"]; // nightcrew's real gate (README)
      pv.innerHTML = '<div class="pv-cap">nightcrew · Add dark mode toggle</div><div style="margin-top:.45rem">' + // xss-ok: static
        checks.map(function (n) { return '<div class="ck"><span>' + n + '</span><span class="pv-cap">waiting</span></div>'; }).join("") +
        '</div><span class="lock">Open pull request · locked</span>';
      var st = pv.querySelectorAll(".ck .pv-cap"), lock = pv.querySelector(".lock");
      function set(i, txt, color) { st[i].textContent = txt; st[i].style.color = color || ""; }
      function done() {
        for (var i = 0; i < 3; i++) set(i, "passed", "var(--ink)");
        lock.className = "lock open"; lock.textContent = "Pull request opened";
      }
      function reset() {
        for (var i = 0; i < 3; i++) set(i, "waiting");
        lock.className = "lock"; lock.textContent = "Open pull request · locked";
      }
      if (reduced.matches) { done(); return; }
      var n = 0;
      every(function () {
        n++;
        if (n === 1) set(0, "2 failed", "var(--amber)");
        if (n === 2) set(0, "fixing");
        if (n === 3) set(0, "passed", "var(--ink)");
        if (n === 4) set(1, "passed", "var(--ink)");
        if (n === 5) done();
        if (n === 8) { n = 0; reset(); }
      }, 900);
    },

    sculpty: function () {
      pv.className = "preview app";
      pv.innerHTML = // xss-ok: static template, sample values (decision 32)
        '<div class="pv-cap" data-k="ev">Sculpty · logging a set</div>' +
        '<div class="scard"><div class="row2"><span class="hd">WORKOUTS</span><span class="pv-cap" data-k="wp">50%</span></div><div>Push Day</div><div class="track"><div class="fill" data-k="wf" style="width:50%"></div></div></div>' +
        '<div class="scard"><div class="row2"><span class="hd">CALORIES</span><span class="pv-cap">target 2,100</span></div><div><span data-k="cal">1,760</span> cal · <span data-k="pro" style="color:#6aa1ff">140g protein</span></div><div class="track"><div class="fill" data-k="cf" style="width:84%"></div></div></div>' +
        '<div class="scard row2"><span class="hd">MEASUREMENTS</span><span data-k="wt">Weight 180.0 lbs</span></div>';
      var k = {};
      [].forEach.call(pv.querySelectorAll("[data-k]"), function (el) { k[el.dataset.k] = el; });
      function set(o) { for (var key in o) { if (key === "wf" || key === "cf") k[key].style.width = o[key]; else k[key].textContent = o[key]; } }
      var frames = [
        { wf: "67%", wp: "67%", ev: "Sculpty · logged a set, 8 × 135 lbs" },
        { wf: "83%", wp: "83%" },
        { cal: "2,080", pro: "170g protein", cf: "99%", ev: "Sculpty · logged a protein shake" },
        { wt: "Weight 179.6 lbs", ev: "Sculpty · logged a weigh-in" },
        {},
        { wf: "50%", wp: "50%", cal: "1,760", pro: "140g protein", cf: "84%", wt: "Weight 180.0 lbs", ev: "Sculpty · logging a set" }
      ];
      if (reduced.matches) { frames.slice(0, 4).forEach(set); return; }
      var i = 0;
      every(function () { set(frames[i++ % frames.length]); }, 1100);
    }
  };

  function place(a) {
    var r = a.getBoundingClientRect(), w = pv.offsetWidth, h = pv.offsetHeight, m = 12;
    var x = Math.min(Math.max(m, r.left), innerWidth - w - m);
    var y = r.bottom + 10 + h < innerHeight ? r.bottom + 10 : r.top - h - 10;
    pv.style.left = x + "px"; pv.style.top = Math.max(m, y) + "px";
  }
  function show(a) {
    if (sigBusy || !canHover.matches || current === a) return;
    hide();
    current = a;
    demos[a.dataset.preview]();
    pv.hidden = false;
    place(a);
    requestAnimationFrame(function () { pv.classList.add("open"); });
  }
  function hide() {
    if (!current) return;
    current = null; clear();
    pv.classList.remove("open"); pv.hidden = true; pv.replaceChildren();
  }
  [].forEach.call(document.querySelectorAll(".pv"), function (a) {
    a.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") show(a); });
    a.addEventListener("pointerleave", hide);
    a.addEventListener("focus", function () { show(a); });
    a.addEventListener("blur", hide);
  });
  addEventListener("keydown", function (e) { if (e.key === "Escape") hide(); });
  addEventListener("scroll", hide, { passive: true });

  /* Signature moment (DESIGN.md): once per browser session, a caret tagged "nightcrew" selects "Sculpty"
     in the bio and types a ✓ note that stays as a link to the listing. The note is inserted at load
     (hidden until its turn) so the bio never reflows while someone is reading it. */
  var sigBusy = false;
  (function () {
    var word = document.querySelector('.bio .pv[data-preview="sculpty"]');
    if (!word) return;
    var note = document.createElement("a");
    note.className = "sig-note"; note.href = "https://apps.apple.com/us/app/sculpty-fitness-tracker/id6746368050";
    note.setAttribute("aria-label", "Verified: Sculpty is live on the App Store");
    note.textContent = "✓ live on the App Store";
    word.after(" ", note);
    var seen = null;
    try { seen = sessionStorage.getItem("sig"); } catch (e) {}
    if (seen || reduced.matches || !("IntersectionObserver" in window) || !note.animate) return;
    note.classList.add("wait");
    var ready = Promise.all([wait(450), document.fonts ? document.fonts.ready : 0]); // after the name rule, on final metrics
    var seenIo = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      seenIo.disconnect(); ready.then(play);
    }, { threshold: 1 });
    seenIo.observe(word);

    function play() {
      try { sessionStorage.setItem("sig", "1"); } catch (e) {}
      sigBusy = true; hide();
      var X = scrollX, Y = scrollY, w = word.getBoundingClientRect();
      note.classList.remove("wait");
      var n = note.getBoundingClientRect(); // nowrap: always one box, maybe on the next line
      var hl = document.createElement("div"), caret = document.createElement("div"), tag = document.createElement("span");
      hl.className = "sig-hl"; caret.className = "sig-caret"; tag.className = "sig-tag";
      [hl, caret, tag].forEach(function (el) { el.setAttribute("aria-hidden", "true"); });
      tag.innerHTML = 'nightcrew <span class="sig-dots"><i></i><i></i><i></i></span>'; // xss-ok: static
      hl.style.cssText = "left:" + (w.left + X) + "px;top:" + (w.top + Y) + "px;width:" + w.width + "px;height:" + w.height + "px";
      caret.style.height = w.height + "px";
      document.body.append(hl, caret, tag);
      // The tag rides in the empty margin left of the column, level with the caret, so it covers no words.
      // Too narrow for it (phones): caret and selection only.
      var col = word.closest(".bio").getBoundingClientRect().left, gap = 18;
      var gx = col - gap - tag.offsetWidth, dy = (w.height - tag.offsetHeight) / 2;
      if (gx < 8) { tag.remove(); tag = null; }

      // Timeline (ms): appears · blinks in place while the tag's dots pulse (thinking) · selects the word ·
      // types the note one character per step · tag turns to ✓ · blinks once · leaves.
      var T = 5800, ease = "cubic-bezier(0.22, 1, 0.36, 1)", step = "step-end";
      var type = "steps(" + note.textContent.length + ", jump-end)";
      function fr(ms, x, y, o, e) { return { transform: "translate(" + (x + X) + "px," + (y + Y) + "px)", opacity: o, offset: ms / T, easing: e || ease }; }
      caret.animate([
        fr(0, w.left, w.top, 0), fr(350, w.left, w.top, 1, step),
        fr(750, w.left, w.top, 0, step), fr(1150, w.left, w.top, 1, step), fr(1550, w.left, w.top, 0, step),
        fr(1950, w.left, w.top, 1), fr(2750, w.right, w.top, 1),
        fr(3250, w.right, w.top, 1), fr(3550, n.left, n.top, 1, type), fr(4750, n.right, n.top, 1, step),
        fr(5050, n.right, n.top, 0, step), fr(5300, n.right, n.top, 1), fr(T, n.right, n.top, 0)
      ], T);
      if (tag) {
        tag.animate([
          fr(0, gx, w.top + dy, 0), fr(350, gx, w.top + dy, 1), fr(3250, gx, w.top + dy, 1),
          fr(3550, gx, n.top + dy, 1), fr(5300, gx, n.top + dy, 1), fr(T, gx, n.top + dy, 0)
        ], T);
        setTimeout(function () { tag.querySelector(".sig-dots").textContent = "✓"; }, 4750);
      }
      // Every track starts at offset 0: a missing 0 keyframe is filled from the element's own style, which
      // flashed the full note (and a full-width selection) before their turn.
      hl.animate([
        { transform: "scaleX(0)", opacity: 1, offset: 0 },
        { transform: "scaleX(0)", opacity: 1, offset: 1950 / T, easing: ease },
        { transform: "scaleX(1)", opacity: 1, offset: 2750 / T },
        { transform: "scaleX(1)", opacity: 1, offset: 5300 / T },
        { transform: "scaleX(1)", opacity: 0, offset: 1 }
      ], { duration: T, fill: "both" });
      note.animate([
        { clipPath: "inset(0 100% 0 0)", offset: 0 },
        { clipPath: "inset(0 100% 0 0)", offset: 3550 / T, easing: type },
        { clipPath: "inset(0 0 0 0)", offset: 4750 / T }
      ], { duration: T, fill: "backwards" });
      setTimeout(function () { hl.remove(); caret.remove(); if (tag) tag.remove(); sigBusy = false; }, T);
    }
  })();
})();
