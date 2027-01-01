import { siteReady } from "/src/site-guard.js";
const byId = (id) => document.getElementById(id);
const refresh = byId("refresh");
const list = byId("list");
const header = (response, name) => response.headers.get(name) || "";
function directive(response, name) {
  const parts = header(response, "content-security-policy")
    .split(";")
    .map((v) => v.trim().split(/\s+/));
  return parts.find(([key]) => key === name)?.slice(1) || [];
}
function scripts(r) {
  const sources = directive(r, "script-src");
  const allowed = [
    "'self'",
    "'wasm-unsafe-eval'",
    "https://accounts.google.com",
    "https://static.cloudflareinsights.com",
  ];
  return (
    sources.includes("'self'") &&
    sources.every((s) => allowed.includes(s)) &&
    ["object-src", "base-uri", "script-src-attr"].every(
      (name) => directive(r, name).join(" ") === "'none'",
    )
  );
}
const checks = [
  [
    "home",
    "HTTPS enforcement",
    "Secure connection and a year of HSTS",
    (r) =>
      location.protocol === "https:" &&
      window.isSecureContext &&
      Number(
        header(r, "strict-transport-security").match(
          /(?:^|;)\s*max-age=(\d+)/i,
        )?.[1],
      ) >= 31536000,
  ],
  [
    "home",
    "Script restrictions",
    "Approved sources and no inline scripts",
    scripts,
  ],
  [
    "home",
    "Frame protection",
    "Other sites cannot embed the homepage",
    (r) =>
      header(r, "x-frame-options") === "DENY" &&
      directive(r, "frame-ancestors").join(" ") === "'none'",
  ],
  [
    "home",
    "Device permissions",
    "Camera restricted to same-origin Pi 4 lab; mic, location & USB blocked",
    (r) => {
      const policy = header(r, "permissions-policy")
        .split(",")
        .map((x) => x.trim());
      return (
        (policy.includes("camera=(self)") || policy.includes("camera=()")) &&
        ["microphone", "geolocation", "usb"].every((k) =>
          policy.includes(k + "=()"),
        )
      );
    },
  ],
  [
    "home",
    "Resource protection",
    "Same-origin resources and MIME checks",
    (r) =>
      header(r, "cross-origin-resource-policy") === "same-origin" &&
      header(r, "x-content-type-options") === "nosniff",
  ],
  [
    "home",
    "Referrer privacy",
    "Page paths withheld from other sites",
    (r) =>
      [
        "strict-origin-when-cross-origin",
        "strict-origin",
        "same-origin",
        "no-referrer",
      ].includes(header(r, "referrer-policy")),
  ],
  [
    "api",
    "Account privacy",
    "Private responses with caching disabled",
    (r) => {
      const rules = header(r, "cache-control")
        .split(",")
        .map((x) => x.trim());
      return (
        rules.includes("private") &&
        rules.includes("no-store") &&
        header(r, "referrer-policy") === "no-referrer"
      );
    },
  ],
  [
    "api",
    "Account API restrictions",
    "Same-origin resources and default deny policy",
    (r) =>
      header(r, "cross-origin-resource-policy") === "same-origin" &&
      directive(r, "default-src").join(" ") === "'none'" &&
      directive(r, "frame-ancestors").join(" ") === "'none'",
  ],
  [
    "config",
    "Progress encryption",
    "Server reports a configured encryption key",
    (config) => config.progressEncryption === true,
  ],
  [
    "home",
    "Origin isolation",
    "Cross-origin opener, resource & agent-cluster isolation",
    (r) =>
      ["same-origin", "same-origin-allow-popups"].includes(
        header(r, "cross-origin-opener-policy"),
      ) &&
      header(r, "origin-agent-cluster") === "?1" &&
      header(r, "x-permitted-cross-domain-policies") === "none",
  ],
  [
    "pilab",
    "Pi 4 worker isolation",
    "Dedicated COOP/COEP sandbox for Pyodide & camera",
    (r) =>
      header(r, "cross-origin-opener-policy") === "same-origin" &&
      header(r, "cross-origin-embedder-policy") === "require-corp" &&
      header(r, "permissions-policy").includes("camera=(self)"),
  ],
  [
    "contact",
    "Reporting contact",
    "Published security.txt with a future expiry",
    (value) =>
      /^Contact: mailto:.+@.+$/m.test(value) &&
      /^Canonical: https:\/\/codnivo\.in\/\.well-known\/security\.txt\s*$/m.test(
        value,
      ) &&
      Date.parse(value.match(/^Expires: (.+)$/m)?.[1]) > Date.now(),
  ],
];
async function get(path, method = "GET") {
  const response = await fetch(path, {
    method,
    credentials: "omit",
    cache: "no-store",
    redirect: "error",
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw Error("Unavailable");
  return response;
}
const badges = siteReady && checks.map(([, name, info]) => {
  const row = document.createElement("li");
  const detail = document.createElement("div");
  const title = document.createElement("strong");
  title.textContent = name;
  const note = document.createElement("small");
  note.textContent = info;
  detail.append(title, note);
  const badge = document.createElement("b");
  badge.className = "badge";
  row.append(detail, badge);
  list.append(row);
  return badge;
});
async function check() {
  refresh.disabled = true;
  const score = byId("score");
  score.dataset.status = "";
  score.textContent = "Checking protections…";
  byId("time").textContent = "Requests exclude your account cookies.";
  for (const badge of badges) {
    badge.dataset.status = "";
    badge.textContent = "Checking";
  }
  byId("google").textContent = byId("reset").textContent = "Checking";
  const results = {};
  await Promise.allSettled([
    get("/", "HEAD").then((r) => {
      results.home = r;
    }),
    get("/api/me").then(async (r) => {
      results.api = r;
      const config = await r.json();
      if (
        config &&
        typeof config === "object" &&
        !Array.isArray(config) &&
        config.user == null &&
        typeof config.reset === "boolean"
      )
        results.config = config;
    }),
    get("/pi-lab/", "HEAD").then((r) => {
      results.pilab = r;
    }),
    get("/.well-known/security.txt").then(async (r) => {
      if (header(r, "content-type").startsWith("text/plain"))
        results.contact = await r.text();
    }),
  ]);
  let passed = 0,
    unknown = 0;
  checks.forEach(([key, , , test], index) => {
    const badge = badges[index];
    if (results[key] == null) {
      unknown++;
      badge.textContent = "Unknown";
    } else if (test(results[key])) {
      passed++;
      badge.dataset.status = "pass";
      badge.textContent = "Passed";
    } else {
      badge.dataset.status = "review";
      badge.textContent = "Review";
    }
  });
  const config = results.config;
  byId("google").textContent = config
    ? config.google
      ? "Configured"
      : "Disabled"
    : "Unknown";
  byId("reset").textContent = config
    ? config.reset
      ? "Configured"
      : "Disabled"
    : "Unknown";
  score.dataset.status = passed === checks.length ? "pass" : "review";
  score.textContent =
    passed +
    " of " +
    checks.length +
    " checks passed" +
    (unknown ? " · " + unknown + " unknown" : "");
  byId("time").textContent =
    "Checked in this browser at " + new Date().toLocaleTimeString();
  refresh.disabled = false;
}
if (siteReady) {
  refresh.addEventListener("click", check);
  check();
}
