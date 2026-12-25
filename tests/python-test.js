import assert from "node:assert/strict";
import {
  pythonStages,
  pythonModules,
  pythonLessons,
  pythonProjectsCount,
} from "../src/courses/python/python-course.js";
import { runPython } from "../src/courses/python/python-sim.js";
import { explainPythonCode } from "../src/courses/python/python-explain.js";

assert.equal(pythonLessons.length, 77, "Expected exactly 77 Python lessons");
assert.equal(pythonStages.length, 7, "Expected 7 stages");
assert.equal(pythonModules.length, 15, "Expected 15 modules");
assert.ok(pythonProjectsCount >= 18, "Expected at least 18 star projects");

const covered = pythonModules.flatMap((m) => m.ids);
assert.equal(covered.length, 77, "Every lesson must belong to one module");
assert.deepEqual(
  [...new Set(covered)].sort((a, b) => a - b),
  Array.from({ length: 77 }, (_, i) => i),
  "Module IDs must cover 0..76 with no gaps or duplicates",
);

const failed = [];
for (const lesson of pythonLessons) {
  assert.equal(typeof lesson.title, "string");
  assert.ok(lesson.q.length === 5, `Quiz missing explanation on #${lesson.id}`);
  assert.ok(
    /^https:\/\/(docs\.python\.org|doc\.qt\.io)\//.test(lesson.reference[1]),
    `Expected official docs reference on #${lesson.id}: ${lesson.reference[1]}`,
  );
  const res = runPython(lesson.code, lesson.stdin || "", { seed: 7 });
  if (res.error) {
    failed.push(`#${lesson.id + 1} ${lesson.title}: ${res.error}`);
    continue;
  }
  const explained = explainPythonCode(lesson.code);
  assert.ok(explained.length >= 1, `Explainer empty for #${lesson.id}`);
  if (lesson.id >= 65) {
    assert.ok(
      res.gui.length >= 1,
      `Expected PyQt5 preview window on #${lesson.id + 1} ${lesson.title}`,
    );
  }
}

if (failed.length) {
  console.error("Python lesson runner failures:\n" + failed.join("\n"));
  process.exit(1);
}

// Verify key behavioral spot-checks
assert.match(runPython(pythonLessons[3].code, "Pen\n2.5\n4").output, /\$10\.00/);
assert.match(runPython(pythonLessons[7].code, "/\n10\n0").output, /Cannot divide by zero/);
assert.match(runPython(pythonLessons[9].code, "F\n212").output, /100\.0°C/);
assert.match(runPython(pythonLessons[16].code, "1000\n5\n10").output, /1,628\.89/);
assert.match(runPython(pythonLessons[23].code, "B\nC\nB").output, /3\/3 \(100%\)/);
assert.match(runPython(pythonLessons[36].code).output, /\[85, 79, 90, 61\]/);
assert.match(runPython(pythonLessons[41].code, "2\n150\n3\n40\n1\n4").output, /\$110\.00/);
assert.match(runPython(pythonLessons[43].code, "Hello Codnivo!").output, /Decrypted: Hello Codnivo!/);
assert.match(runPython(pythonLessons[44].code, "p\ny\nt\nh\no\nn").output, /YOU WIN!/);
assert.match(runPython(pythonLessons[54].code).output, /Combined pages: 722/);
assert.match(runPython(pythonLessons[55].code).output, /10\.0 cm/);
assert.match(runPython(pythonLessons[57].code, "0").output, /Cleanup complete/);
assert.match(runPython(pythonLessons[60].code).output, /Pizza/);
assert.match(runPython(pythonLessons[64].code, "pikachu").output, /Pikachu/);
assert.match(runPython(pythonLessons[76].code).output, /Hyderabad: 31\.0°C/);

console.log(
  `Python course checks passed: ${pythonLessons.length} lessons, ${pythonModules.length} modules, ${pythonProjectsCount} projects, 12 PyQt5 previews.`,
);
