// SPDX-License-Identifier: AGPL-3.0-only
import { isSiteOrigin, redirectOrigin, siteOrigin } from "./site-policy.js";

function warnVisitor() {
  document.title = "Unofficial site · Codnivo";
  document
    .querySelectorAll('meta[name="robots"], link[rel="stylesheet"], style')
    .forEach((element) => element.remove());
  const robots = document.createElement("meta");
  robots.name = "robots";
  robots.content = "noindex, nofollow";
  const styles = document.createElement("link");
  styles.rel = "stylesheet";
  styles.href = new URL("./site-warning.css?no-inline", import.meta.url);
  document.head.append(robots, styles);

  const warning = document.createElement("main");
  warning.innerHTML = `
    <header>
      <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none"
        stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 2 3 6v5c0 5.5 5.5 9.6 9 11 3.5-1.4 9-5.5 9-11V6zM12 8v4m0 4h.01"/>
      </svg>
      Address check
    </header>
    <h1>This site is an unofficial copy</h1>
    <p>You’re visiting <bdi dir="ltr"></bdi>. Anyone can host a copy of Codnivo.</p>
    <p>Keep your password and verification codes private. Codnivo courses and labs are free. You never need to pay to unlock them.</p>
    <a class="primary" href="https://codnivo.in/" rel="noreferrer">Open codnivo.in <span aria-hidden="true">→</span></a>
    <p class="hint">Check for <strong>https://codnivo.in</strong> in your browser’s address bar before signing in.</p>
    <footer>
      <a href="https://codnivo.in/security#report" rel="noreferrer">Report a suspicious site</a>
      <a href="/source" rel="noreferrer">Source code</a>
    </footer>`;
  // Only display the origin. A copied link may contain sensitive parameters.
  warning.querySelector("bdi").textContent = location.origin;
  const body = document.createElement("body");
  body.append(warning);
  document.body.replaceWith(body);
}

function checkSite() {
  if (isSiteOrigin(location.origin)) return true;
  if (location.origin === redirectOrigin) {
    // Assign parts individually so even a path starting with // stays on-site.
    const target = new URL(siteOrigin);
    target.pathname = location.pathname;
    target.search = location.search;
    target.hash = location.hash;
    location.replace(target.href);
  } else {
    warnVisitor();
  }
  return false;
}

// Module scripts run after parsing. No learner, admin or simulator code is
// imported until this decision succeeds.
export const siteReady = checkSite();
