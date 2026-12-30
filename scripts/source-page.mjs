// SPDX-License-Identifier: AGPL-3.0-only
import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

const upstream = "vuppurohith10-lab/codnivo";
const read = (file) => readFileSync(file, "utf8");

function git(root, ...args) {
  try {
    return execFileSync("git", args, {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "";
  }
}

export function sourceVersion(root, env = process.env) {
  const remote = git(root, "remote", "get-url", "origin");
  const detected = remote.match(
    /github\.com[:/]([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/i,
  )?.[1];
  const repo =
    env.SOURCE_REPOSITORY || env.GITHUB_REPOSITORY || detected || upstream;
  const revision =
    env.SOURCE_REVISION ||
    env.CF_PAGES_COMMIT_SHA ||
    env.GITHUB_SHA ||
    git(root, "rev-parse", "HEAD");
  if (
    !/^[\w-]+\/[\w-][\w.-]*$/.test(repo) ||
    (revision && !/^[\da-f]{40}$/i.test(revision))
  )
    throw new Error("Expected GitHub owner/repository and full commit SHA");
  if (!revision && env.CF_PAGES) throw new Error("Missing deployment revision");
  // The original remote was renamed. Keep links on the canonical project.
  const name =
    repo.toLowerCase() === "vuppurohith10-lab/codenivo" ? upstream : repo;
  return { url: "https://github.com/" + name, revision };
}

function collectNotices(root) {
  const notices = new Map();
  for (const dir of [root, join(root, "apps/pi-lab")]) {
    const { packages } = JSON.parse(read(join(dir, "package-lock.json")));
    for (const [path, pkg] of Object.entries(packages)) {
      if (!path || pkg.dev) continue;
      const id = path.split("node_modules/").pop() + "@" + pkg.version;
      if (notices.has(id)) continue;
      const base = join(dir, path);
      const files = readdirSync(base).filter((f) =>
        /^(licen[cs]e|notice|third-party-notices)([.-]|$)/i.test(f),
      );
      let terms = files.map((file) => read(join(base, file))).join("\n");
      if (id.startsWith("data-uri-to-buffer@") && !terms) {
        terms = read(join(base, "README.md")).match(
          /\(The MIT License\)[\s\S]+/,
        )?.[0];
      }
      if (id.startsWith("pyodide@")) {
        terms =
          "https://github.com/pyodide/pyodide/tree/" +
          pkg.version +
          "\n" +
          read(join(root, "LICENSES/MPL-2.0.txt"));
      }
      if (!terms?.trim())
        throw new Error("Review missing license notice for " + id);
      notices.set(id, id + " • " + pkg.license + "\n" + terms);
    }
  }
  return [...notices.values()]
    .sort()
    .join("\n\n---------------------------------------\n\n");
}

export function publishSourcePage(root, dist) {
  const { url, revision } = sourceVersion(root);
  const tree = revision ? url + "/tree/" + revision : url;
  const pyodide = JSON.parse(read(join(root, "apps/pi-lab/package-lock.json")))
    .packages["node_modules/pyodide"].version;
  if (!/^[\w.-]+$/.test(pyodide)) throw new Error("Invalid Pyodide version");
  copyFileSync(join(root, "LICENSE"), join(dist, "agpl.txt"));
  copyFileSync(join(root, "LICENSES/ISC.txt"), join(dist, "isc.txt"));
  writeFileSync(join(dist, "third-party.txt"), collectNotices(root));
  writeFileSync(
    join(dist, "source.html"),
    `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>Source code and licenses · Codnivo</title>
<link rel="stylesheet" href="/system.css">
<style>
body{font:1rem/1.65 var(--display);background:#f5f8ff;color:var(--board);margin:0}
main{max-width:42rem;margin:0 auto;padding:clamp(1.25rem,5vw,4rem)}
h1,h2{line-height:1.16;letter-spacing:-.035em;margin:1.1em 0 .5em}
a{color:#1249c1;text-underline-offset:.18em}
.download{background:#1249c1;border-radius:.6em;padding:.7em 1em;display:inline-block;color:white;font-weight:650;text-decoration:none}
li{margin-bottom:.6rem}ul{padding-left:1.2rem}code{overflow-wrap:anywhere}
</style>
</head>
<body><main>
<a href="/">← Codnivo</a>
<h1>Source code and licenses</h1>
<p>Get the public application, simulators, lessons and build scripts for free. No account required.</p>
${
  revision
    ? `<a class="download" href="${url}/archive/${revision}.zip">Download source ZIP</a>
<p>Browse <a href="${tree}">revision <code>${revision.slice(0, 12)}</code></a> or read the <a href="${tree}/README.md">build instructions</a>.</p>`
    : `<p>Local build without a revision. <a href="${url}">Browse the repository</a>.</p>`
}
<h2>Public core</h2>
<p>© 2026 Codnivo and contributors. The public core is available under the <a href="/agpl.txt">GNU Affero General Public License v3 only</a>, without warranty. You may use, modify and share the program under those terms. Earlier code retains its <a href="/isc.txt">ISC notice</a>.</p>
<p><a href="${tree}/LICENSING.md">License scope and guidance for forks</a></p>
<h2>Separate components</h2>
<ul>
<li><a href="/third-party.txt">Package licenses and compiler notices</a></li>
<li>Linux guest · <a href="/pi-lab/linux/NOTICE.txt">Notices</a> · <a href="https://github.com/vuppurohith10-lab/codnivo/releases/download/linux-guest-v1/codnivo-linux-source-v1.tar.gz">Source and build recipes</a></li>
<li><a href="https://github.com/pyodide/pyodide/tree/${pyodide}">Pyodide ${pyodide} source</a> · <a href="${tree}/apps/pi-lab/wheels">Python wheels</a></li>
<li>Fonts · <a href="/fonts/OFL.txt">Website</a> · <a href="/pi-lab/fonts/OFL.txt">Pi simulator</a></li>
<li>Vision models · <a href="/pi-lab/models/face_detection_yunet.LICENSE.txt">YuNet</a> · <a href="/pi-lab/models/object_detection_nanodet.LICENSE.txt">NanoDet</a></li>
</ul></main></body></html>`,
  );
}
