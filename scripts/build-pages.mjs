import { checkClient } from "./check-client.mjs";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, readdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const dist = path.join(root, "dist");
const viteBin = path.join(root, "node_modules", "vite", "bin", "vite.js");
const clangSrc = path.join(
  root,
  "node_modules",
  "@live-codes",
  "clang-wasm",
  "assets",
);

const seo = spawnSync(
  process.execPath,
  [path.join(root, "scripts", "generate-seo.mjs")],
  { cwd: root, stdio: "inherit" },
);
if (seo.status !== 0) process.exit(seo.status ?? 1);

const build = spawnSync(
  process.execPath,
  [viteBin, "build", "--configLoader", "native"],
  {
    cwd: root,
    stdio: "inherit",
  },
);
if (build.status !== 0) process.exit(build.status ?? 1);

cpSync(clangSrc, path.join(dist, "clang"), { recursive: true });
const piLabDir = path.join(root, "apps", "pi-lab");
const piLabDist = path.join(piLabDir, "dist");
// Both the Python sandbox and Pi 4 use this local CPython distribution.
// Always rebuild the embedded UI so cached dist folders cannot ship stale code.
const npmCmd = process.platform === "win32" ? "npm.cmd" : "npm";
function runPi(args) {
  const result = spawnSync(npmCmd, args, { cwd: piLabDir, stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
if (!existsSync(path.join(piLabDir, "node_modules", "pyodide", "pyodide.mjs"))) {
  runPi(["ci", "--no-audit", "--no-fund"]);
}
runPi(["run", "build", "--", "--configLoader", "native"]);
cpSync(piLabDist, path.join(dist, "pi-lab"), { recursive: true });
console.log("Bundled Raspberry Pi simulator and CPython -> dist/pi-lab/");

writeFileSync(
  path.join(dist, "_headers"),
  `/*
  Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
  Content-Security-Policy: default-src 'self'; script-src 'self' 'wasm-unsafe-eval' https://accounts.google.com https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline' https://accounts.google.com; img-src 'self' data: blob: https://*.googleusercontent.com; font-src 'self' data:; worker-src 'self' blob:; frame-src 'self' https://accounts.google.com; connect-src 'self' https://accounts.google.com https://cloudflareinsights.com; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; script-src-attr 'none'; form-action 'self'; upgrade-insecure-requests
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: accelerometer=(), autoplay=(self), camera=(self), clipboard-read=(), clipboard-write=(self), display-capture=(), encrypted-media=(), fullscreen=(self), geolocation=(), gyroscope=(), hid=(), magnetometer=(), microphone=(), midi=(), payment=(), picture-in-picture=(), publickey-credentials-get=(), screen-wake-lock=(), serial=(), sync-xhr=(), usb=(), xr-spatial-tracking=()
  Origin-Agent-Cluster: ?1
  Cross-Origin-Opener-Policy: same-origin-allow-popups
  Cross-Origin-Resource-Policy: same-origin
  X-DNS-Prefetch-Control: off
  X-Permitted-Cross-Domain-Policies: none
  X-Download-Options: noopen

/security
  ! Permissions-Policy
  ! Referrer-Policy
  Cache-Control: public, max-age=300
  Referrer-Policy: no-referrer
  Permissions-Policy: accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=(), display-capture=(), serial=(), hid=(), clipboard-read=()

/security-status.js
  Cache-Control: no-cache, must-revalidate

/admin
  Cache-Control: private, no-store
  X-Robots-Tag: noindex, nofollow, noarchive

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/clang/*
  Cache-Control: public, max-age=604800

/clang/bin/*.gz
  Content-Type: application/octet-stream
  Cache-Control: public, max-age=604800, immutable

/.well-known/security.txt
  Content-Type: text/plain; charset=utf-8
  Cache-Control: public, max-age=86400

/ads.txt
  Content-Type: text/plain; charset=utf-8
  Cache-Control: public, max-age=86400

/privacy
  Cache-Control: public, max-age=300

/monetag-loader.js
  Cache-Control: public, max-age=300

/syllabus
  ! Content-Security-Policy
  Content-Security-Policy: default-src 'self'; script-src 'self' 'wasm-unsafe-eval' https://accounts.google.com https://static.cloudflareinsights.com https://nap5k.com https://n6wxm.com; style-src 'self' 'unsafe-inline' https://accounts.google.com; img-src 'self' data: blob: https:; font-src 'self' data:; worker-src 'self' blob:; frame-src 'self' https://accounts.google.com https:; connect-src 'self' https:; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; script-src-attr 'none'; form-action 'self'; upgrade-insecure-requests

/syllabus/*
  ! Content-Security-Policy
  Content-Security-Policy: default-src 'self'; script-src 'self' 'wasm-unsafe-eval' https://accounts.google.com https://static.cloudflareinsights.com https://nap5k.com https://n6wxm.com; style-src 'self' 'unsafe-inline' https://accounts.google.com; img-src 'self' data: blob: https:; font-src 'self' data:; worker-src 'self' blob:; frame-src 'self' https://accounts.google.com https:; connect-src 'self' https:; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; script-src-attr 'none'; form-action 'self'; upgrade-insecure-requests

/learn/*
  ! Content-Security-Policy
  Content-Security-Policy: default-src 'self'; script-src 'self' 'wasm-unsafe-eval' https://accounts.google.com https://static.cloudflareinsights.com https://nap5k.com https://n6wxm.com; style-src 'self' 'unsafe-inline' https://accounts.google.com; img-src 'self' data: blob: https:; font-src 'self' data:; worker-src 'self' blob:; frame-src 'self' https://accounts.google.com https:; connect-src 'self' https:; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; script-src-attr 'none'; form-action 'self'; upgrade-insecure-requests

/pi-lab/*
  ! Content-Security-Policy
  ! X-Frame-Options
  ! Permissions-Policy
  ! Cross-Origin-Opener-Policy
  ! Cross-Origin-Resource-Policy
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Embedder-Policy: require-corp
  Cross-Origin-Resource-Policy: same-origin
  X-Frame-Options: SAMEORIGIN
  Permissions-Policy: camera=(self), autoplay=(self), microphone=(), geolocation=(), payment=(), usb=(), display-capture=(), serial=(), hid=(), clipboard-read=()
  Content-Security-Policy: default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; worker-src 'self' blob:; connect-src 'self' blob:; frame-ancestors 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; script-src-attr 'none'

/pi-lab/assets/python.worker-*.js
  ! Content-Security-Policy
  Content-Security-Policy: default-src 'none'; script-src 'self' 'unsafe-eval' 'wasm-unsafe-eval' blob:; connect-src 'self' blob:; worker-src 'none'

/pi-lab/assets/*
  Cache-Control: public, max-age=31536000, immutable
`,
);

writeFileSync(
  path.join(dist, "404.html"),
  `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Not found — Codnivo</title>
  </head>
  <body>
    <main style="font-family:sans-serif;max-width:520px;margin:15vh auto;padding:24px;text-align:center">
      <h1>404</h1>
      <p>Page not found.</p>
      <p><a href="/">Back to Codnivo</a></p>
    </main>
  </body>
</html>
`,
);

const maxBytes = 25 * 1024 * 1024;
function checkSize(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) checkSize(full);
    else {
      const size = statSync(full).size;
      if (size > maxBytes) {
        console.error(
          `File exceeds Cloudflare Pages 25 MiB limit: ${path.relative(dist, full)} (${size} bytes)`,
        );
        process.exit(1);
      }
    }
  }
}
checkSize(dist);
checkClient(dist);
console.log("Cloudflare Pages build ready in dist/ (all files <= 25 MiB).");
