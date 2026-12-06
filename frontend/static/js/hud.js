/* Camply home page ("HUD" edition) behaviour.
 * - Nav: mobile menu, solid background once scrolled.
 * - Hero: an animated wave of glowing orange dots on a canvas.
 * - "One screen" section: an orange bar travels down the rows as you scroll.
 * - Features: a curved, swipeable row of cards (cover flow).
 * - Cards fade up as they scroll into view.
 * - GST demo: switching the client's state swaps CGST + SGST for IGST.
 * - Live Indian Standard Time clock.
 * Everything still reads fine without JavaScript.
 */
(function () {
  "use strict";
  var root = document.querySelector(".hud");
  if (!root) return;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hover = window.matchMedia("(hover: hover)").matches;

  // Navigation
  var nav = root.querySelector("[data-hud-nav]");
  var menu = root.querySelector("[data-hud-menu]");
  if (nav && menu) {
    menu.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      menu.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.querySelectorAll(".hud-mobile a").forEach(function (a) {
      a.addEventListener("click", function () { nav.classList.remove("is-open"); menu.setAttribute("aria-expanded", "false"); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { nav.classList.remove("is-open"); menu.setAttribute("aria-expanded", "false"); }
    });
  }
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var y = window.scrollY;
      if (nav) nav.classList.toggle("is-scrolled", y > 8);
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Hero wave: a twisting ribbon of dotted strands that sweeps from the upper left,
  // dips through the middle and rises to the right, brightest along its centre.
  // Dots are grouped into a few brightness levels so each frame needs only a
  // handful of fills. Pauses when off screen; a single still frame with reduced motion.
  var canvas = root.querySelector("[data-wave]");
  if (canvas && canvas.getContext) {
    var ctx = canvas.getContext("2d");
    var W = 0, H = 0, dpr = 1, strands = 0, step = 0, raf = 0, visible = true;
    var LEVELS = 12;
    var colours = [];
    for (var l = 0; l < LEVELS; l++) {
      var k = l / (LEVELS - 1);
      // dim ember -> Camply orange -> amber/peach on the crest
      var g = Math.round(50 + k * 95 + k * k * 50), b = Math.round(15 + k * 30 + k * k * 45);
      colours.push("rgba(255," + g + "," + b + "," + (0.12 + k * 0.88).toFixed(3) + ")");
    }
    var buckets = [];

    var resize = function () {
      var rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(1, Math.round(rect.width * dpr));
      H = Math.max(1, Math.round(rect.height * dpr));
      canvas.width = W; canvas.height = H;
      var narrow = rect.width < 700;
      strands = narrow ? 30 : 36;               // strands each side of the ribbon's centre
      step = (narrow ? 6 : 7) * dpr;            // gap between dots along a strand
    };

    var draw = function (t) {
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < LEVELS; i++) buckets[i] = [];
      var narrow = W / dpr < 700;
      for (var x = -step; x < W + step; x += step) {
        var u = x / W;                                            // 0 .. 1 across
        // centre line of the ribbon
        var base = H * (0.62 - 0.36 * Math.cos(Math.PI * (u * 1.25 + 0.12)) + 0.03 * Math.sin(u * 7 + t * 0.4));
        if (narrow) base = H * (0.5 - 0.22 * Math.cos(Math.PI * (u * 1.25 + 0.12)));
        // the ribbon twists: its width breathes along the length but never pinches shut
        var twist = Math.cos(u * 4.2 - t * 0.45);
        var width = H * (0.1 + 0.2 * Math.sin(Math.PI * Math.min(1, u * 1.1 + 0.05))) * (0.4 + 0.6 * Math.abs(twist));
        var slant = Math.sin(u * 4.2 - t * 0.45) * step * 1.6;      // leans the dot rows as it twists
        var facing = 0.6 + 0.4 * Math.abs(twist);
        for (var sI = -strands; sI <= strands; sI++) {
          var v = sI / strands;                                    // -1 .. 1 across the ribbon
          // strands spread out further from the ribbon, thinning into the background
          var spreadOut = v * (1 + 2.6 * v * v);
          var px = x + (sI & 1) * step * 0.5 + v * slant;          // stagger rows so no vertical stripes
          var y = base + spreadOut * width * (twist < 0 ? -1 : 1) + Math.sin(u * 9 + v * 3 + t * 0.7) * H * 0.008;
          if (y < -4 || y > H + 4) continue;
          var core = Math.exp(-v * v * 10);
          var light = (0.07 + core * 0.93) * facing;
          var level = Math.max(0, Math.min(LEVELS - 1, Math.round(light * (LEVELS - 1))));
          var size = (0.75 + core * 1.6) * dpr;
          buckets[level].push(px, y, size);
        }
      }
      for (var lv = 0; lv < LEVELS; lv++) {
        var list = buckets[lv];
        if (!list.length) continue;
        ctx.fillStyle = colours[lv];
        ctx.beginPath();
        for (var j = 0; j < list.length; j += 3) ctx.rect(list[j], list[j + 1], list[j + 2], list[j + 2]);
        ctx.fill();
      }
    };

    var start = performance.now();
    var last = 0;
    var loop = function (now) {
      if (now - last > 32) { last = now; draw((now - start) / 1000); }   // about 30 frames a second
      raf = visible ? requestAnimationFrame(loop) : 0;
    };
    resize();
    if (reduce) {
      draw(4);
    } else {
      raf = requestAnimationFrame(loop);
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (entries) {
          visible = entries[0].isIntersecting;
          if (visible && !raf) raf = requestAnimationFrame(loop);
        }).observe(canvas);
      }
    }
    var resizeTimer;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { resize(); if (reduce) draw(4); }, 120);
    });
  }

  // "One screen" section: while the card is pinned, an orange bar sweeps across each
  // row in turn (in from the left, out to the right) and stays on the last row, Camply.
  var rank = root.querySelector("[data-rank]");
  if (rank && !reduce) {
    var sticky = rank.querySelector(".rank-sticky");
    var rows = Array.prototype.slice.call(rank.querySelectorAll(".rank-row"));
    var rankTick = false;
    var clamp01 = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
    var setRank = function () {
      rankTick = false;
      var r = rank.getBoundingClientRect();
      var vh = window.innerHeight;
      var p;
      if (getComputedStyle(sticky).position === "sticky") {
        p = clamp01(-r.top / Math.max(1, r.height - vh));       // 0 when pinned, 1 when it lets go
      } else {
        p = clamp01((vh * 0.9 - r.top) / (vh * 0.55));          // not pinned: run as it enters
      }
      rank.style.setProperty("--p", clamp01(p / 0.15).toFixed(3));   // headline fills first
      // Rows share the rest of the scroll, one step each. A row sweeps in during the first
      // half of its step and holds; it sweeps out while the next row sweeps in, so the
      // bar reads as one bar moving down. The last row, Camply, stays filled.
      var steps = rows.length;
      var t = clamp01((p - 0.08) / 0.84) * (steps - 0.5);       // 0 .. last row fully in
      rows.forEach(function (row, i) {
        var fill = clamp01((t - i) * 2);
        var last = i === steps - 1;
        var clear = last ? 0 : clamp01((t - i - 1) * 2);
        row.style.setProperty("--in", fill.toFixed(3));
        row.style.setProperty("--out", clear.toFixed(3));
      });
    };
    var onRankScroll = function () { if (!rankTick) { rankTick = true; requestAnimationFrame(setRank); } };
    window.addEventListener("scroll", onRankScroll, { passive: true });
    window.addEventListener("resize", onRankScroll);
    setRank();
  }

  // Features cover flow: each card leans by its distance from the centre of the row,
  // so the row curves like a carousel. Starts on the middle card.
  var flow = root.querySelector("[data-flow]");
  if (flow) {
    var cards = Array.prototype.slice.call(flow.children);
    var flowTick = false;
    var bend = function () {
      flowTick = false;
      var box = flow.getBoundingClientRect();
      var mid = box.left + box.width / 2;
      cards.forEach(function (card) {
        var r = card.getBoundingClientRect();
        var d = (r.left + r.width / 2 - mid) / (r.width + 20);
        d = Math.max(-3.2, Math.min(3.2, d));
        card.style.setProperty("--d", d.toFixed(3));
      });
    };
    var onFlow = function () { if (!flowTick) { flowTick = true; requestAnimationFrame(bend); } };
    flow.addEventListener("scroll", onFlow, { passive: true });
    window.addEventListener("resize", onFlow);
    var middle = cards[Math.floor(cards.length / 2)];
    if (middle) flow.scrollLeft = middle.offsetLeft - (flow.clientWidth - middle.offsetWidth) / 2;
    bend();
    // Arrow keys move one card at a time when the row has focus
    flow.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      var step = cards[0].offsetWidth + 20;
      flow.scrollBy({ left: e.key === "ArrowRight" ? step : -step, behavior: reduce ? "auto" : "smooth" });
    });
  }

  // Reveal on scroll
  var items = root.querySelectorAll("[data-reveal]");
  if ("IntersectionObserver" in window && !reduce && items.length) {
    root.classList.add("js-reveal");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var siblings = Array.prototype.indexOf.call(el.parentNode.children, el);
        el.style.transitionDelay = Math.min(siblings, 6) * 60 + "ms";
        el.classList.add("is-in");
        setTimeout(function () { el.style.transitionDelay = ""; }, 1200);
        io.unobserve(el);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.1 });
    items.forEach(function (el) { io.observe(el); });
  }

  // GST demo
  var gst = root.querySelector("[data-gst-demo]");
  if (gst) {
    var clients = { "Kerala": "Kovalam Bay Resorts", "Tamil Nadu": "Lumen Dental Care" };
    gst.addEventListener("click", function (e) {
      var button = e.target.closest("[data-state]");
      if (!button) return;
      var state = button.getAttribute("data-state");
      var intra = state === "Kerala";  // the agency is registered in Kerala
      gst.querySelectorAll("[data-state]").forEach(function (b) {
        var on = b === button;
        b.classList.toggle("is-on", on);
        b.setAttribute("aria-checked", on ? "true" : "false");
      });
      gst.querySelectorAll("[data-tax]").forEach(function (row) {
        row.hidden = (row.getAttribute("data-tax") === "intra") !== intra;
      });
      gst.querySelector("[data-gst-place]").textContent = state;
      gst.querySelector("[data-gst-client]").textContent = clients[state];
      gst.querySelector("[data-gst-kind]").textContent = intra ? "Intra-state" : "Inter-state";
      gst.querySelector("[data-gst-rule]").textContent = intra ? "CGST + SGST" : "IGST";
    });
  }

  // Invoice tilts toward the pointer
  var tilt = root.querySelector("[data-tilt]");
  if (tilt && hover && !reduce) {
    tilt.addEventListener("pointermove", function (e) {
      var r = tilt.getBoundingClientRect();
      tilt.style.setProperty("--ry", (((e.clientX - r.left) / r.width - 0.5) * 12).toFixed(2) + "deg");
      tilt.style.setProperty("--rx", (((e.clientY - r.top) / r.height - 0.5) * -10).toFixed(2) + "deg");
    });
    tilt.addEventListener("pointerleave", function () {
      tilt.style.removeProperty("--ry");
      tilt.style.removeProperty("--rx");
    });
  }

  // Live IST clock
  var clock = root.querySelector("[data-ist-clock]");
  if (clock && window.Intl) {
    var fmt = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit", hour12: true });
    var tick = function () {
      var parts = fmt.formatToParts(new Date());
      var get = function (t) { var p = parts.find(function (x) { return x.type === t; }); return p ? p.value : ""; };
      clock.innerHTML = get("hour") + ":" + get("minute") + " <small>" + get("dayPeriod").toUpperCase() + " IST</small>";
    };
    tick();
    setInterval(tick, 15000);
  }
})();
