import assert from "node:assert/strict";
import {
  buildSandboxProject,
  buildWizardSpec,
  detectProjectRequest,
  PART_NAMES,
  fieldError,
} from "../src/ai/project-builder.js";
import { restoreSpec, revisionFor } from "../src/ai/project-revisions.js";
import { recipes, supported } from "../src/ai/project-proposals.js";
import { parseProject } from "../apps/pi-lab/src/circuits.js";
import { boards } from "../src/simulators/hardware/boards.js";
import { inspectCircuit } from "../src/simulators/hardware/circuit-builder.js";
import { createArduinoRuntime } from "../src/simulators/hardware/arduino-sim.js";
import { layoutBreadboard } from "../src/simulators/hardware/breadboard.js";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const failures = [];
let total = 0,
  simulated = 0,
  presets = 0;
async function start(seed) {
  const logs = [];
  const rt = createArduinoRuntime({
    board: seed.board,
    initialParts: seed.parts,
    speed: 4,
    onSerial: (line) => logs.push(line),
  });
  const task = rt.start(seed.code);
  try {
    await Promise.race([task, sleep(42)]);
    assert.equal(rt.snapshot().running, true);
    const pot = seed.parts.find((p) => p.type === "pot");
    const light = seed.parts.find((p) => p.type === "ldr");
    if (pot && light) {
      assert.notEqual(pot.pin, light.pin);
      assert.ok(
        logs.some((line) => line.includes("POT = " + pot.value)),
        logs.join(", "),
      );
      assert.ok(
        logs.some((line) => line.includes("LDR = " + light.value)),
        logs.join(", "),
      );
    }
    simulated++;
  } finally {
    rt.stop();
    await task;
  }
}

for (const track of ["arduino", "esp32", "pico", "stm32", "rpi"]) {
  const ids = Object.keys(PART_NAMES).filter(
    (id) =>
      (id !== "touch" || track === "esp32") &&
      (track !== "rpi" || !["rgb", "ldr"].includes(id)),
  );
  const jobs = [];
  function check(spec) {
    const seed = buildSandboxProject(spec);
    assert.deepEqual(buildSandboxProject(restoreSpec(track, seed)), seed);
    if (track === "rpi") {
      const pi = parseProject(seed.piJson);
      assert.equal(pi.parts.length, spec.parts.length);
    } else {
      const board = boards[seed.board];
      assert.equal(seed.parts.length, spec.parts.length);
      assert.deepEqual(inspectCircuit(board, seed.parts).issues, []);
      assert.ok(layoutBreadboard(board, seed.parts).boards.length);
      jobs.push(seed);
    }
  }
  for (const id of ids) {
    for (const next of [null, ...ids.filter((p) => p !== id)]) {
      const parts = [id, next].filter(Boolean);
      try {
        const spec = buildWizardSpec(track, "Nivo", parts);
        for (const f of spec.fields.filter((f) => f.type === "number")) {
          for (const n of [f.min, f.max]) assert.equal(fieldError(f, n), "");
          for (const n of [f.min - 1, f.max + 1, NaN])
            assert.ok(fieldError(f, n));
        }
        check(spec);
        total++;
      } catch (error) {
        failures.push(track + " " + parts + ": " + error.message.slice(0, 160));
      }
    }
  }
  for (const [key, name] of Object.entries(recipes))
    if (supported(key, track)) {
      check(detectProjectRequest("Build " + name, track));
      presets++;
    }
  for (let i = 0; i < jobs.length; i += 8)
    await Promise.all(
      jobs.slice(i, i + 8).map(async (seed) => {
        try {
          await start(seed);
        } catch (error) {
          failures.push(
            track +
              " " +
              seed.blueprint.parts +
              ": " +
              error.message.slice(0, 160),
          );
        }
      }),
    );
  const dial = buildWizardSpec(track, "Dial", ["pot", "tft"]);
  for (const [pin] of dial.fields.find((f) => f.key === "potPin").options) {
    const seed = buildSandboxProject(dial, { potPin: pin });
    assert.equal(seed.blueprint.values.potPin, pin);
    const next = revisionFor("Add an LED", restoreSpec(track, seed));
    assert.equal(buildSandboxProject(next).blueprint.values.potPin, pin);
  }
  if (track !== "esp32")
    assert.throws(() =>
      buildSandboxProject(buildWizardSpec(track, "Touch", ["touch"])),
    );
  console.log(track, ids.length ** 2, "ordered single/pair cases checked");
}
assert.throws(() =>
  buildSandboxProject(buildWizardSpec("rpi", "SPI", ["tft", "max7219", "pot"])),
);
assert.deepEqual(failures, []);
console.log(
  total,
  "single/pair cases,",
  presets,
  "presets,",
  simulated,
  "microcontroller simulations passed",
);

for (const [track, request, pin] of [
  ["arduino", "on A2", "A2"],
  ["esp32", "on GPIO35", "35"],
  ["pico", "on GP27", "27"],
  ["stm32", "on pin PB0", "16"],
  ["stm32", "on A4", "33"],
  ["rpi", "on CH4", "4"],
]) {
  const seed = buildSandboxProject(
    detectProjectRequest("Build a potentiometer " + request, track),
  );
  assert.equal(seed.blueprint.values.potPin, pin);
}
assert.throws(
  () =>
    buildSandboxProject(
      detectProjectRequest("Build a potentiometer on pin 99", "stm32"),
    ),
  /Choose an available option/,
);
