import assert from "node:assert/strict";
import { stm32Stages, stm32Modules, stm32Lessons } from "../src/courses/stm32/stm32-course.js";
import { createStm32State, simulateStm32Step } from "../src/courses/stm32/stm32-sim.js";

assert.equal(stm32Stages.length, 6);
assert.equal(stm32Modules.length, 10);
assert.equal(stm32Lessons.length, 20);

const seen = new Set();
for (const m of stm32Modules) for (const id of m.ids) { assert.ok(!seen.has(id)); seen.add(id); }
assert.equal(seen.size, 20);

for (const [idx, l] of stm32Lessons.entries()) {
  assert.equal(l.id, idx);
  assert.equal(l.q.length, 5);
  assert.ok(l.q[0].endsWith("?"));
}

let s = createStm32State();
s = simulateStm32Step(s, stm32Lessons[1].code);
assert.equal(s.pins.PA5, 1);
s = simulateStm32Step(s, stm32Lessons[16].code);
assert.equal(s.dmaCount, 1);
s = simulateStm32Step(s, stm32Lessons[18].code);
assert.equal(s.flashBoots, 2);

console.log("STM32 Nucleo-F401RE course & HAL simulator verified (20 labs, 10 modules, 6 stages).");
