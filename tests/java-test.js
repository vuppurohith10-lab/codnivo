import assert from "node:assert/strict";
import { javaStages, javaModules, javaLessons } from "../src/courses/java/java-course.js";
import { runJavaProgram } from "../src/courses/java/java-sim.js";

assert.equal(javaStages.length, 6);
assert.equal(javaModules.length, 11);
assert.equal(javaLessons.length, 71);

const seen = new Set();
for (const m of javaModules) for (const id of m.ids) { assert.ok(!seen.has(id)); seen.add(id); }
assert.equal(seen.size, 71);

for (const [idx, l] of javaLessons.entries()) {
  assert.equal(l.id, idx);
  assert.ok(l.videoUrl.startsWith("https://www.youtube.com/watch?v=xTtL8E4LzTQ"));
  const res = runJavaProgram(l.code, l.stdin);
  assert.equal(res.ok, true, `Java lesson ${idx} (${l.title}) failed: ${res.output}`);
  assert.ok(res.output.length > 0);
  if (l.checker) {
    assert.equal(res.output.trim(), "false", l.title);
    assert.equal(runJavaProgram(l.code, l.q[1]).output.trim(), "true", l.title);
  }
}

// Verify Scanner, printf, math, loops
const r1 = runJavaProgram(javaLessons[2].code, "Rohith");
assert.ok(r1.output.includes("Welcome, Rohith!"));
const r2 = runJavaProgram(javaLessons[10].code);
assert.ok(r2.output.includes("1157.63"), "Expected compound interest 1157.63, got " + r2.output);
const r3 = runJavaProgram(javaLessons[22].code);
assert.ok(r3.output.includes("Loop #5"));

// Verify error reporting
const bad = runJavaProgram("public class Main { void main() {");
assert.equal(bad.ok, false);

console.log("Java course & zero-eval IDE verified (71 lessons, 11 modules).");
