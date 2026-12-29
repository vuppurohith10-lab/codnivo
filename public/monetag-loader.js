"use strict";
(function () {
  var path = location.pathname;
  var blocked =
    path === "/security" ||
    path === "/admin" ||
    path === "/contact" ||
    path === "/privacy" ||
    path === "/wiring" ||
    path.indexOf("/pi-lab") === 0 ||
    path.indexOf("/api/") === 0;
  if (blocked) return;
  if (navigator.globalPrivacyControl === true) return;
  if (window.__codnivoMonetagLoaded) return;

  function inject(src, zone) {
    var s = document.createElement("script");
    s.async = true;
    s.src = src;
    s.dataset.zone = zone;
    document.head.appendChild(s);
  }

  function start() {
    if (window.__codnivoMonetagLoaded) return;
    window.__codnivoMonetagLoaded = true;
    inject("https://nap5k.com/tag.min.js", "12591796");
    inject("https://n6wxm.com/vignette.min.js", "12591882");
  }

  function isReadyForAds() {
    if (path !== "/" || window.innerWidth < 960) return true;
    // On desktop /, keep the login screen clean; start once the learner enters courses.
    return (
      !document.querySelector(".launch") &&
      !!document.querySelector(".featuredHub, .wrap, .courseShell, .studyHub, .topbar")
    );
  }

  function checkAndStart() {
    if (isReadyForAds()) {
      window.setTimeout(start, 300);
      return;
    }
    var obs = new MutationObserver(function () {
      if (isReadyForAds()) {
        obs.disconnect();
        window.setTimeout(start, 300);
      }
    });
    obs.observe(document.documentElement, { childList: true, subtree: true });
  }

  if (document.readyState === "complete") {
    checkAndStart();
  } else {
    window.addEventListener("load", checkAndStart, { once: true });
  }
})();
