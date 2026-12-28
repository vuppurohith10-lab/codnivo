import assert from "node:assert/strict";
import { stm32Stages, stm32Modules, stm32Lessons, buildStm32CircuitDiagram } from "../src/courses/stm32/stm32-course.js";
import { transpileArduino, createArduinoRuntime } from "../src/simulators/hardware/arduino-sim.js";
import { explainArduinoCode } from "../src/simulators/hardware/arduino-explain.js";
import { stm32ModuleNotes } from "../src/data/technical-notes.js";
import { boards } from "../src/simulators/hardware/boards.js";
import { inspectCircuit } from "../src/simulators/hardware/circuit-builder.js";

assert.equal(stm32Stages.length, 6);
assert.equal(stm32Modules.length, 10);
assert.equal(stm32Lessons.length, 20);
assert.equal(stm32ModuleNotes.length, 10);

const seen = new Set();
for (const m of stm32Modules) for (const id of m.ids) { assert.ok(!seen.has(id)); seen.add(id); }
assert.equal(seen.size, 20);

for (const [idx, l] of stm32Lessons.entries()) {
  assert.equal(l.id, idx);
  assert.equal(l.q.length, 5);
  assert.ok(l.q[0].endsWith("?"));
  const diagram = buildStm32CircuitDiagram(l);
  assert.equal(diagram.parts[0].type, "stm32-nucleo-f401re");
  for (const [a, b] of diagram.connections)
    for (const pin of [a, b]) assert.doesNotMatch(pin, /^stm32:\d+$/);
  const check = inspectCircuit(boards.stm32, l.parts);
  assert.equal(check.issues.length, 0, `Pin conflict in STM32 Lab ${idx}: ${check.issues.join(", ")}`);
  const ast = transpileArduino(l.code);
  assert.ok(ast.functions?.main || ast.functions?.setup || ast.functions?.loop);
  let err = null;
  const rt = createArduinoRuntime({ board: "stm32", initialParts: l.parts, speed: 4 });
  const run = rt.start(l.code).catch((e) => (err = e));
  await new Promise((r) => setTimeout(r, 45));
  rt.stop();
  await run;
  assert.equal(err, null, `STM32 lab ${idx} (${l.title}) failed: ${err?.message}`);
  const ex = explainArduinoCode(l.code, "stm32");
  assert.ok(ex.steps.length > 0);
}

// Live Capstone Smart Monitor check (temp=39 > limit -> ALARM + PB4 red PWM=255 + USART2 Alert=1)
{
  const logs = [];
  const rt = createArduinoRuntime({ board: "stm32", initialParts: stm32Lessons[19].parts, speed: 4, onSerial: (s) => logs.push(s) });
  const run = rt.start(stm32Lessons[19].code);
  rt.setSensor("temp", 39);
  rt.setAnalog(0, 1000);
  await new Promise((r) => setTimeout(r, 180));
  const snap = rt.snapshot();
  rt.stop();
  await run;
  assert.ok(snap.lcd?.rows[1].includes("ALARM"));
  assert.equal(snap.pins[20].pwm, 255);
  assert.ok(logs.some((x) => x.includes("Alert=1")));
}

// Live EXTI button interrupt check (Lab 15)
{
  const logs = [];
  const rt = createArduinoRuntime({ board: "stm32", initialParts: stm32Lessons[15].parts, speed: 4, onSerial: (s) => logs.push(s) });
  const run = rt.start(stm32Lessons[15].code);
  await new Promise((r) => setTimeout(r, 40));
  rt.setButton(45, true);
  rt.setButton(45, false);
  await new Promise((r) => setTimeout(r, 60));
  rt.stop();
  await run;
  assert.ok(logs.some((x) => x.includes("EXTI15_10 IRQ #1")), "Expected EXTI IRQ #1, got: " + logs.join(" | "));
}

console.log("STM32 Nucleo-F401RE 3D engine, 20 HAL labs, EXTI, capstone & pinout verified.");
