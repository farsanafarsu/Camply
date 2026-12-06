/* Camply home page (light edition) behaviour.
 * - Nav: border once scrolled, mobile menu.
 * - Walkthrough: tabs with Back / Next and arrow-key support.
 * - Cards fade up as they scroll into view.
 * - GST demo: switching the client's state swaps CGST + SGST for IGST.
 * - Live Indian Standard Time clock.
 * Everything still reads fine without JavaScript.
 */
(function () {
  "use strict";
  var root = document.querySelector(".site");
  if (!root) return;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Navigation
  var nav = root.querySelector("[data-nav]");
  var toggle = root.querySelector("[data-nav-toggle]");
  function closeMenu() {
    nav.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
  }
  if (nav && toggle) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.querySelectorAll(".nav-mobile a").forEach(function (a) { a.addEventListener("click", closeMenu); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenu(); });
  }
  function onScroll() { if (nav) nav.classList.toggle("is-scrolled", window.scrollY > 8); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Walkthrough tabs
  var walk = root.querySelector("[data-walk]");
  if (walk) {
    var tabs = Array.prototype.slice.call(walk.querySelectorAll('[role="tab"]'));
    var prev = walk.querySelector("[data-walk-prev]");
    var next = walk.querySelector("[data-walk-next]");
    var count = walk.querySelector("[data-walk-count]");
    var current = 0;
    function show(i, focus) {
      current = (i + tabs.length) % tabs.length;
      tabs.forEach(function (tab, n) {
        var on = n === current;
        var panel = document.getElementById(tab.getAttribute("aria-controls"));
        tab.setAttribute("aria-selected", on ? "true" : "false");
        tab.tabIndex = on ? 0 : -1;
        panel.hidden = !on;
        if (on && !reduce) {
          panel.classList.remove("is-entering");
          void panel.offsetWidth;
          panel.classList.add("is-entering");
        }
      });
      if (focus) tabs[current].focus();
      count.textContent = "Step " + (current + 1) + " of " + tabs.length;
      prev.disabled = current === 0;
      next.innerHTML = current === tabs.length - 1
        ? 'Start again<i data-lucide="rotate-ccw"></i>'
        : 'Next<i data-lucide="arrow-right"></i>';
      if (window.lucide) window.lucide.createIcons();
    }
    tabs.forEach(function (tab, n) {
      tab.addEventListener("click", function () { show(n); });
      tab.addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight") { e.preventDefault(); show(n + 1, true); }
        if (e.key === "ArrowLeft") { e.preventDefault(); show(n - 1, true); }
      });
    });
    prev.addEventListener("click", function () { show(current - 1); });
    next.addEventListener("click", function () { show(current + 1); });
    prev.disabled = true;
  }

  // Reveal on scroll
  var items = root.querySelectorAll("[data-reveal]");
  if ("IntersectionObserver" in window && !reduce && items.length) {
    root.classList.add("js-reveal");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var index = Array.prototype.indexOf.call(el.parentNode.children, el);
        el.style.transitionDelay = Math.min(index, 6) * 50 + "ms";
        el.classList.add("is-in");
        setTimeout(function () { el.style.transitionDelay = ""; }, 1200);
        io.unobserve(el);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.1 });
    items.forEach(function (el) { io.observe(el); });
  }

  // GST demo (the agency is registered in Kerala)
  var gst = root.querySelector("[data-gst-demo]");
  if (gst) {
    var clients = { "Kerala": "Kovalam Bay Resorts", "Tamil Nadu": "Lumen Dental Care" };
    gst.addEventListener("click", function (e) {
      var button = e.target.closest("[data-state]");
      if (!button) return;
      var state = button.getAttribute("data-state");
      var intra = state === "Kerala";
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

  // Indian Standard Time clock
  var clock = root.querySelector("[data-ist-clock]");
  if (clock && window.Intl) {
    var fmt = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit", hour12: true });
    var tick = function () { clock.textContent = fmt.format(new Date()).toUpperCase() + " IST"; };
    tick();
    setInterval(tick, 15000);
  }
})();
