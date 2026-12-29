"use strict";
(function () {
  var path = location.pathname;
  var allowed =
    path === "/syllabus" ||
    path.indexOf("/syllabus/") === 0 ||
    path.indexOf("/learn/") === 0;
  if (!allowed) return;
  if (
    navigator.doNotTrack === "1" ||
    window.doNotTrack === "1" ||
    navigator.globalPrivacyControl === true
  ) {
    return;
  }
  if (window.__codnivoMonetagLoaded) return;
  window.__codnivoMonetagLoaded = true;

  function inject(src, zone) {
    var s = document.createElement("script");
    s.async = true;
    s.src = src;
    s.dataset.zone = zone;
    document.head.appendChild(s);
  }

  function start() {
    // Load after initial content paint so reading speed and Core Web Vitals stay crisp.
    inject("https://nap5k.com/tag.min.js", "12591796");
    inject("https://n6wxm.com/vignette.min.js", "12591882");
  }

  function schedule() {
    if (typeof window.requestIdleCallback === "function") {
      window.requestIdleCallback(start, { timeout: 2500 });
    } else {
      window.setTimeout(start, 1800);
    }
  }

  if (document.readyState === "complete") {
    schedule();
  } else {
    window.addEventListener("load", schedule, { once: true });
  }
})();
