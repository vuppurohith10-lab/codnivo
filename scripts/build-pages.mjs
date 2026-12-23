import { spawnSync } from "node:child_process";
import { cpSync, readdirSync, statSync, writeFileSync } from "node:fs";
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
    env: { ...process.env, VITE_STATIC: "true" },
  },
);
if (build.status !== 0) process.exit(build.status ?? 1);

cpSync(clangSrc, path.join(dist, "clang"), { recursive: true });

writeFileSync(
  path.join(dist, "_headers"),
  `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin

/clang/*
  Cache-Control: public, max-age=604800

/clang/bin/*.gz
  Content-Type: application/octet-stream
  Cache-Control: public, max-age=604800, immutable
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
console.log("Cloudflare Pages build ready in dist/ (all files <= 25 MiB).");
