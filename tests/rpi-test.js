import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { rpiStages, rpiModules, rpiLessons } from "../src/courses/rpi/rpi-course.js";
import { explainRpiCode } from "../src/courses/rpi/rpi-explain.js";
import { rpiModuleNotes } from "../src/data/technical-notes.js";

assert.equal(rpiLessons.length, 26, "Expected 26 Raspberry Pi 4 labs");
assert.equal(rpiStages.length, 6, "Expected 6 stages matching Arduino/ESP32/Pico");
assert.equal(rpiModules.length, 12, "Expected 12 modules");
assert.equal(rpiModuleNotes.length, 12, "Expected 12 verified note modules");

const covered = rpiModules.flatMap((m) => m.ids);
assert.deepEqual(
  [...new Set(covered)].sort((a, b) => a - b),
  Array.from({ length: 26 }, (_, i) => i),
  "Raspberry Pi module IDs must cover 0..25 with no gaps",
);

// Verify every simExample exists inside apps/pi-lab/src/circuits.js
const circuitsSource = readFileSync("apps/pi-lab/src/circuits.js", "utf8");

for (const lesson of rpiLessons) {
  assert.ok(lesson.code.length > 20, `Code too short on #${lesson.id}`);
  assert.ok(lesson.expected.length > 0, `Expected output missing on #${lesson.id}`);
  assert.ok(Array.isArray(lesson.parts) && lesson.parts.length >= 1, `Parts tags missing on #${lesson.id}`);
  assert.ok(lesson.q.length === 5, `Quiz tuple must have 5 items on #${lesson.id}`);
  assert.ok(/^https:\/\//.test(lesson.reference[1]), `Invalid ref URL on #${lesson.id}`);
  assert.ok(
    circuitsSource.includes(`"${lesson.simExample}"`),
    `simExample "${lesson.simExample}" on lab #${lesson.id} not found in apps/pi-lab/src/circuits.js`,
  );
  const exp = explainRpiCode(lesson.code);
  assert.ok(typeof exp.overview === "string" && exp.overview.length > 15, `Explainer overview missing on #${lesson.id}`);
  assert.ok(Array.isArray(exp.steps) && exp.steps.length >= 1, `Explainer steps empty on #${lesson.id}`);
  assert.ok(exp.steps.every((s) => s.line >= 1 && s.code && s.text), `Malformed explainer step on #${lesson.id}`);
}

// Verify integrated simulator has NO Stress test tab
const piMain = readFileSync("apps/pi-lab/src/main.jsx", "utf8");
const piTools = readFileSync("apps/pi-lab/src/Tools.jsx", "utf8");
assert.ok(!/stress/i.test(piMain), "Stress test button/modal must be removed from apps/pi-lab/src/main.jsx");
assert.ok(!/export function Stress/.test(piTools), "Stress component must be removed from apps/pi-lab/src/Tools.jsx");
assert.ok(existsSync("apps/pi-lab/dist/index.html"), "Integrated Pi simulator must be built");

console.log(
  `Raspberry Pi 4 course & simulator checks passed (${rpiLessons.length} labs, ${rpiModules.length} modules, ${rpiStages.length} stages, zero Stress test UI).`,
);
