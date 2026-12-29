import { lessons as published } from "../src/courses/c/catalog.js";
import { systems } from "../src/courses/c/systems.js";
import { capstone } from "../src/courses/c/capstone.js";
import { cProjects } from "../src/courses/c/c-projects.js";
import { questions } from "../src/courses/c/practice.js";
import { advanced, advancedModules } from "../src/courses/c/advanced.js";
import assert from "node:assert/strict";
import { sequence, core, setups, source } from "../src/courses/c/course.js";
import { lessons } from "../src/courses/c/course.js";
import { createCompiler } from "@live-codes/clang-wasm";
import { execFileSync as run } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
for (const { title, plain, keywords } of published) {
  assert.ok(plain?.length >= 100, title);
  const entries = Object.entries(keywords);
  assert.ok(entries.length >= 3, title);
  for (const [term, definition] of entries)
    assert.ok(term.trim() && definition.length > 10, title);
}
console.log(
  "Verified learning notes and definitions for",
  lessons.length + advanced.length + capstone.length + cProjects.length + systems.length,
  "topics",
);
assert.equal(
  questions.length,
  lessons.length + advanced.length + capstone.length + cProjects.length + systems.length,
);
for (const lesson of published) {
  const q = questions[lesson.id];
  assert.ok(q.question.endsWith("?"), lesson.title);
  assert.equal(q.options.length, 3);
  assert.equal(new Set(q.options).size, 3);
  assert.ok(q.options.includes(q.answer));
  assert.ok(q.why.length > 15);
  assert.ok(q.options.every((o) => o.trim().length));
  assert.equal(new URL(q.source[1]).protocol, "https:");
}
console.log("Verified practice entries", questions.length);
const cwd = mkdtempSync("/tmp/codnivo-");
const c = await createCompiler("c", { std: "gnu17" });
for (const { title, code, input, expected } of published) {
  writeFileSync(cwd + "/main.c", code);
  run("gcc", ["-std=c17", "-Wall", "-Werror", "-x", "c", "main.c", "-lm"], {
    cwd,
    timeout: 5000,
  });
  run("./a.out", [], { input: input ? input + "\n" : "", cwd, timeout: 3000 });
  const r = await c.run(code, input + "\n");
  if (expected) assert.equal(r.output.trim(), expected, title);
  console.log(title, r.exitCode, r.output.trim(), r.errors.join());
  if (r.exitCode || r.errors.length || !r.output || r.output.includes("failed"))
    process.exitCode = 1;
}

const timestamps =
  "0:00:00 0:00:41 0:01:52 0:02:29 0:02:46 0:04:11 0:04:22 0:05:11 0:05:46 0:06:28 0:08:40 0:09:53 0:15:04 0:35:06 0:44:15 0:50:40 1:06:54 1:15:38 1:25:25 1:30:40 1:36:44 1:44:28 1:55:25 2:02:36 2:10:27 2:18:34 2:26:35 2:34:23 2:41:49 2:51:45 3:00:05 3:05:26 3:10:31 3:21:57 3:27:56 3:30:16 3:40:00 3:46:01 3:53:30 4:05:40 4:21:11 4:32:17 4:37:56 4:46:03 4:58:44 5:13:50 5:21:58 5:27:02 5:35:54 5:48:08 5:54:48 6:02:55 6:08:50 6:15:14 6:24:46 6:31:33 6:43:23";
assert.deepEqual(
  lessons.map((l) => +l.time),
  timestamps
    .split(" ")
    .map((t) => t.split(":").reduce((n, x) => n * 60 + Number(x), 0)),
);
assert.equal(core.length, 47);
const all = new Set();
for (const platform of Object.keys(setups)) {
  const ids = sequence(platform);
  assert.equal(new Set(ids).size, ids.length);
  for (const n of ids) {
    all.add(n);
    assert.ok(source(n)[1].startsWith("https://"));
  }
}
assert.equal(all.size, 57);
console.log("All timestamps and learning paths verified.");
assert.equal(advanced.length, 116);
assert.deepEqual(
  advancedModules.map((m) => m.items.length),
  [13, 24, 18, 15, 12, 12, 9, 8, 5],
);
for (const [i, l] of advanced.entries()) {
  assert.equal(l.id, i + 57);
  assert.ok(l.time > (advanced[i - 1]?.time ?? 0));
  assert.ok(l.exercise && l.example && l.reference[1]);
}
