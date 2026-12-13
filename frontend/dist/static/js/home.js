/* Camply home page behaviour.
 * - Hero: a ribbon of orange dots on a canvas, kept below the text.
 * - Opening scene: while pinned, scrolling scatters the tabs, drops in the client's
 *   message, then gathers everything into one dashboard.
 * - Turning point: words light up as they scroll up the screen.
 * - The week: the day rail fills as you read; each panel plays once when it appears.
 * - Friday: switching the client's state swaps CGST + SGST for IGST.
 * Without JavaScript, or with reduced motion, the page reads as a normal static page.
 */
(function () {
  "use strict";
  var root = document.querySelector(".site");
  if (!root) return;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s) { return root.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(root.querySelectorAll(s)); };
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var ease = function (v) { return v * v * (3 - 2 * v); };

  // ----- Navigation -----
  var nav = $("[data-nav]"), menu = $("[data-menu]");
  var setMenu = function (open) {
    nav.classList.toggle("is-open", open);
    menu.setAttribute("aria-expanded", String(open));
  };
  menu.addEventListener("click", function () { setMenu(!nav.classList.contains("is-open")); });
  nav.addEventListener("click", function (e) { if (e.target.closest(".nav-links a")) setMenu(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && nav.classList.contains("is-open")) { setMenu(false); menu.focus(); }
  });

  // ----- Turning point: wrap each word -----
  var words = [], line = $("[data-words]");
  if (!reduce) {
    var text = line.textContent.trim().split(/\s+/);
    line.textContent = "";
    text.forEach(function (w, i) {
      var s = document.createElement("span");
      s.textContent = w;
      if (i) line.appendChild(document.createTextNode(" "));
      line.appendChild(s);
      words.push(s);
    });
  }

  // ----- Everything tied to the scroll position -----
  var scene = $("[data-scene]"), beats = $$("[data-beat]");
  var chapters = $$("[data-chapter]"), days = $$("[data-day]");
  if (!reduce) scene.classList.add("is-live");

  var update = function () {
    var vh = window.innerHeight, r;
    nav.classList.toggle("is-solid", window.scrollY > 8);

    if (!reduce) {
      r = scene.getBoundingClientRect();
      var p = clamp(-r.top / Math.max(1, r.height - vh));       // 0 when pinned, 1 when it lets go
      scene.style.setProperty("--spread", ease(clamp((p + 0.05) / 0.3)).toFixed(3));
      scene.style.setProperty("--msg", (ease(clamp((p - 0.3) / 0.1)) * (1 - ease(clamp((p - 0.56) / 0.08)))).toFixed(3));
      scene.style.setProperty("--gather", ease(clamp((p - 0.56) / 0.24)).toFixed(3));
      var on = p < 0.3 ? 0 : p < 0.6 ? 1 : 2;
      beats.forEach(function (b, i) { b.classList.toggle("is-on", i === on); });

      r = line.getBoundingClientRect();
      var lit = clamp((vh * 0.82 - r.top) / (vh * 0.42 + r.height * 0.6)) * words.length;
      words.forEach(function (w, i) { w.classList.toggle("is-lit", i < lit); });
    }

    var mark = vh * 0.6, active = -1;
    chapters.forEach(function (c, i) {
      var b = c.getBoundingClientRect();
      days[i].style.setProperty("--fill", clamp((mark - b.top) / b.height).toFixed(3));
      if (b.top < mark) active = i;
    });
    days.forEach(function (d, i) {
      d.classList.toggle("is-on", i === active);
      if (i === active) d.setAttribute("aria-current", "true"); else d.removeAttribute("aria-current");
    });
  };
  var queued = false;
  var queue = function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; update(); });
  };
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue);
  update();

  // ----- Panels play once -----
  if (!reduce && "IntersectionObserver" in window) {
    root.classList.add("js-play");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.closest("[data-chapter]").classList.add("is-in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.45 });
    $$("[data-chapter] .panel").forEach(function (el) { io.observe(el); });
  }

  // ----- Friday: GST follows the client's state -----
  var pick = $("[data-gst-pick]"), inv = $("[data-invoice]");
  var options = $$("[data-gst-pick] button");
  var choose = function (button) {
    var intra = button.dataset.state === "Kerala";      // the agency is registered in Kerala
    options.forEach(function (b) {
      b.setAttribute("aria-checked", String(b === button));
      b.tabIndex = b === button ? 0 : -1;
    });
    inv.querySelectorAll("[data-tax]").forEach(function (row) { row.hidden = (row.dataset.tax === "intra") !== intra; });
    inv.querySelector("[data-inv-client]").textContent = button.dataset.client;
    inv.querySelector("[data-inv-place]").textContent = button.dataset.state;
  };
  pick.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) choose(b); });
  pick.addEventListener("keydown", function (e) {
    if (!/^Arrow/.test(e.key)) return;
    e.preventDefault();
    var step = /Left|Up/.test(e.key) ? -1 : 1;
    var next = options[(options.indexOf(document.activeElement) + step + options.length) % options.length];
    choose(next);
    next.focus();
  });

  // ----- Hero ribbon: dots grouped by strength so a frame needs only a few fills -----
  var canvas = $("[data-wave]"), ctx = canvas.getContext && canvas.getContext("2d");
  if (!ctx) return;
  var W, H, dpr, LEVELS = 10, visible = true, raf = 0, last = 0;
  var size = function () {
    var r = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.width = Math.max(1, Math.round(r.width * dpr));
    H = canvas.height = Math.max(1, Math.round(r.height * dpr));
  };
  var draw = function (t) {
    var buckets = [], i, step = 9 * dpr, rows = 34;
    for (i = 0; i < LEVELS; i++) buckets.push([]);
    ctx.clearRect(0, 0, W, H);
    for (var x = -step; x < W + step; x += step) {
      var u = x / W;
      var base = H * (0.82 + 0.06 * Math.sin(u * 5.2 + t * 0.35) - 0.04 * Math.cos(u * 2.4 - t * 0.2));
      var twist = Math.cos(u * 3.8 - t * 0.4);
      var half = H * 0.2 * (0.35 + 0.65 * Math.abs(twist));
      for (var s = -rows; s <= rows; s++) {
        var v = s / rows;
        var y = base + v * half * (twist < 0 ? -1 : 1) + Math.sin(u * 9 + v * 3 + t * 0.6) * H * 0.008;
        var glow = Math.exp(-v * v * 4) * (0.45 + 0.55 * Math.abs(twist));
        buckets[Math.min(LEVELS - 1, Math.floor(glow * LEVELS))].push(x + (s & 1) * step / 2, y, (0.8 + glow * 1.6) * dpr);
      }
    }
    buckets.forEach(function (b, l) {
      var k = l / (LEVELS - 1);
      ctx.fillStyle = "rgba(255," + Math.round(80 + k * 62) + "," + Math.round(25 + k * 55) + "," + (0.16 + k * 0.84).toFixed(2) + ")";
      ctx.beginPath();
      for (var j = 0; j < b.length; j += 3) { ctx.moveTo(b[j] + b[j + 2], b[j + 1]); ctx.arc(b[j], b[j + 1], b[j + 2], 0, 6.283); }
      ctx.fill();
    });
  };
  var loop = function (now) {
    raf = 0;
    if (!visible) return;
    if (now - last > 32) { last = now; draw(now / 1000); }      // about 30 frames a second
    raf = requestAnimationFrame(loop);
  };
  size();
  draw(2);
  if (!reduce) {
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (e) {
        visible = e[0].isIntersecting;
        if (visible && !raf) raf = requestAnimationFrame(loop);
      }).observe(canvas);
    }
    raf = requestAnimationFrame(loop);
  }
  window.addEventListener("resize", function () { size(); draw(reduce ? 2 : performance.now() / 1000); });
})();
