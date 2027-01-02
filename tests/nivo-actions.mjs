// SPDX-License-Identifier: AGPL-3.0-only
import assert from "node:assert/strict";
import { planBlink, localRecipe } from "../src/ai/workspace-agent.js";
import {
  buildSandboxProject,
  detectProjectRequest,
} from "../src/ai/project-builder.js";
import { revisionFor } from "../src/ai/project-revisions.js";
import { checkCircuit } from "../src/ai/circuit-check.js";

const boards = {
  arduino: "Arduino Uno R3",
  esp32: "ESP32",
  pico: "Raspberry Pi Pico",
  stm32: "STM32",
  rpi: "Raspberry Pi 4",
};
const field = (spec, key) => spec.fields.find((f) => f.key === key).value;
const prompt =
  "Make a TFT and potentiometer project with a refresh interval of ";
for (const [track, name] of Object.entries(boards)) {
  for (const [time, ms] of [
    [".5 s", 500],
    ["0.5 s", 500],
    ["500 ms", 500],
    [".25 seconds", 250],
    [".25 Hz", 2000],
    ["2.5 Hz", 200],
  ]) {
    const plan = planBlink("Blink LED every " + time, track);
    assert.equal(plan.blink.interval, ms);
    assert.equal(plan.seed.title, "Blink · " + ms + " ms");
    assert.equal(plan.seed.blueprint.values.interval, ms);
    assert.ok(
      plan.seed.code.includes(
        track === "rpi" ? "sleep(" + ms / 1000 + ")" : "delay(" + ms + ")",
      ),
    );
    const edited = planBlink("Set it to " + time, track, {
      interval: 750,
      ledColor: "green",
    });
    assert.equal(edited.blink.interval, ms);
    assert.equal(edited.seed.title, plan.seed.title);
    assert.equal(edited.seed.blueprint.values.interval, ms);
  }
  const previous = Object.freeze({ interval: 500, ledColor: "green" });
  for (const edit of [
    "Make it faster and slower",
    "Make it slower and faster",
    "Make it faster and set it to .25 seconds",
    "Set it to .5 s and 2 Hz",
    "Set it to -.5 s",
    "Set it to 0 Hz",
    "Set it to 5.1 seconds",
  ]) {
    assert.throws(() => planBlink(edit, track, previous), /unchanged/i, edit);
  }
  assert.equal(planBlink("Make it slower", track, previous).blink.interval, 1000);
  for (const value of [
    "0 s",
    "-500 ms",
    "- .5 seconds",
    "−1s",
    "5.1s",
    ".01Hz",
    "0 Hz",
    "1.2.3s",
    "1s or 2s",
    "1 to 2 seconds",
    "1/2 s",
  ]) {
    assert.throws(
      () => planBlink("Blink LED every " + value, track),
      /unchanged/i,
      value,
    );
  }
  for (const [duration, expected] of [
    ["1 second", 1000],
    ["1000 ms", 1000],
    [".25s", 250],
    ["0.5 sec", 500],
  ]) {
    const start = detectProjectRequest(prompt + duration, track);
    assert.equal(field(start, "interval"), expected);
    const next = revisionFor("Set the interval to .4 seconds", start);
    assert.equal(field(next, "interval"), 400);
    assert.equal(field(next, "potValue"), field(start, "potValue"));
    assert.equal(field(start, "interval"), expected);
    assert.equal(buildSandboxProject(next).blueprint.values.interval, 400);
  }
  for (const invalid of ["-500 ms", "1s and 2s", "0s", "6 seconds"]) {
    const start = detectProjectRequest(prompt + invalid, track);
    assert.throws(() => buildSandboxProject(start), /interval/);
  }
  const base = detectProjectRequest("Build a TFT and potentiometer", track);
  assert.equal(field(base, "interval"), 350);
  assert.throws(
    () => buildSandboxProject(revisionFor("Set interval to -500 ms", base)),
    /interval/,
  );
  assert.equal(
    localRecipe("Build and run a weather station on " + name, "c").spec.track,
    track,
  );
}
for (const command of [
  "Build and test a weather station on ESP32 and clear my project",
  "Build and test a parking alarm on Uno or Pico",
  "Build and test a servo dial on Pi 4",
  "Build and test a motion alarm every 1s then start a camera",
  "Build and test a weather station with a motor",
])
  assert.equal(localRecipe(command, "arduino"), null);

for (const track of ["arduino", "esp32", "pico", "stm32"]) {
  const custom = localRecipe(
    "Build and test a parking alarm on " + boards[track] + " every .5 seconds",
    "c",
  );
  assert.equal(custom.run, false);
  assert.equal(field(custom.spec, "interval"), 500);
  assert.deepEqual(custom.spec.parts.sort(), ["buzzer", "ultrasonic"]);
  for (const [name, outputs] of [
    ["night light", ["LED on", "LED off", "LED on"]],
    ["motion alarm", ["880 Hz", "Silent", "880 Hz"]],
    ["parking alarm", ["880 Hz", "Silent", "880 Hz"]],
    [
      "weather station",
      ["T: 12 C · H: 40 %", "T: 35 C · H: 85 %", "T: 22 C · H: 60 %"],
    ],
  ]) {
    const command = "Build and test a " + name + " on " + boards[track];
    const plan = localRecipe(command, "python");
    assert.equal(plan.spec.track, track);
    assert.equal(plan.run, true);
    const seed = buildSandboxProject(plan.spec, { interval: 100 });
    const before = JSON.stringify(seed);
    const runs = [];
    const ac = new AbortController();
    const check = (code, parts) =>
      checkCircuit(track, seed, code, parts, ac.signal, (message, rows) =>
        runs.push({ message, rows }),
      );
    assert.equal(await check("// edited", seed.parts), false);
    assert.equal(await check(seed.code, []), false);
    assert.equal(runs.length, 0);
    assert.equal(await check(seed.code, seed.parts), true);
    assert.match(runs.at(-1).message, /Verified .*3\/3/);
    assert.deepEqual(
      runs.at(-1).rows.map((r) => r.observed),
      outputs,
    );
    assert.ok(runs.at(-1).rows.every((r) => r.passed));
    assert.equal(JSON.stringify(seed), before);
    runs.length = 0;
    const run = check(seed.code, seed.parts);
    ac.abort();
    await run;
    assert.ok(!runs.some((r) => r.message.startsWith("Verified")));
  }
}
console.log(
  "Five-board timing, follow-ups, scoped commands, 16 new circuit checks and cancellation passed",
);
