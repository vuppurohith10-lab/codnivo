// SPDX-License-Identifier: AGPL-3.0-only
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { sourceVersion } from "../scripts/source-page.mjs";

const read = (path) => readFileSync(path, "utf8");
const root = process.cwd();
const page = read("dist/source.html");
const { url, revision } = sourceVersion(root);
if (revision) {
  assert.ok(page.includes(`href="${url}/archive/${revision}.zip"`));
  assert.ok(page.includes(`href="${url}/tree/${revision}"`));
}
assert.ok(read("dist/syllabus/os.html").includes('href="/source"'));
for (const [, path] of page.matchAll(/href="(\/[^"]+)"/g))
  assert.ok(existsSync("dist" + path), "Missing " + path);
assert.equal(read("dist/agpl.txt"), read("LICENSE"));
assert.equal(read("dist/isc.txt"), read("LICENSES/ISC.txt"));
assert.match(read("dist/agpl.txt"), /13\. Remote Network Interaction/);
assert.match(read("dist/isc.txt"), /Copyright \(c\) 2026 Codnivo/);
const notices = read("dist/third-party.txt");
for (const dir of ["", "apps/pi-lab/"]) {
  const { packages } = JSON.parse(read(dir + "package-lock.json"));
  assert.equal(packages[""].license, "AGPL-3.0-only");
  for (const [path, pkg] of Object.entries(packages)) {
    if (!path || pkg.dev) continue;
    const id = path.split("node_modules/").pop() + "@" + pkg.version;
    assert.ok(notices.includes(id + " • "), "Missing notice for " + id);
  }
}
const sha = "1".repeat(40);
assert.deepEqual(
  sourceVersion(root, {
    SOURCE_REPOSITORY: "fork-owner/project",
    CF_PAGES_COMMIT_SHA: sha,
  }),
  { url: "https://github.com/fork-owner/project", revision: sha },
);
assert.throws(() => sourceVersion(root, { SOURCE_REVISION: "main" }));
assert.throws(() =>
  sourceVersion(root, { SOURCE_REPOSITORY: 'bad/repo"><script>' }),
);
console.log(
  "Source archive, local links, dependency notices and fork settings passed",
);
