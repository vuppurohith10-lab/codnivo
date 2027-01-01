import assert from "node:assert/strict";
import { tracks } from "../src/data/learning-catalog.js";
import { modulePractice } from "../src/data/module-practice.js";
import { localRecipe, planBlink } from "../src/ai/workspace-agent.js";
import { choices, recipes, proposalFor } from "../src/ai/project-proposals.js";
import { snapshotText } from "../src/ai/nivo-client.js";
import { studyNotes, prepareTutor } from "../src/ai/tutor.js";
import {
  detectProjectRequest,
  buildSandboxProject,
} from "../src/ai/project-builder.js";
import { parseProject } from "../apps/pi-lab/src/circuits.js";
import { osIndustry } from "../src/courses/os/industry.js";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

let lessons = 0,
  modules = 0;
for (const [track, , pool, groups] of tracks) {
  assert.equal(modulePractice[track].length, groups.length);
  if (["git", "java", "stm32"].includes(track)) {
    assert.equal(new Set(pool.map((l) => l.exercise)).size, pool.length);
    assert.ok(pool.every((l) => l.verification?.length > 20));
  }
  for (const [index, mod] of groups.entries()) {
    modules++;
    const [concept, check] = modulePractice[track][index];
    assert.ok(concept.length > 20 && check.length > 20);
    for (const l of mod.items) {
      lessons++;
      const payload = {
        track,
        lesson: l.id,
        question: "Give me an industry challenge for this module",
      };
      const prep = prepareTutor(payload);
      assert.ok(prep.messages[0].content.includes(check));
      assert.ok(!prep.messages[0].content.includes("undefined course modules"));
      for (const question of [
        payload.question,
        "Summarize these notes",
        "Explain this lesson simply",
        "Walk me through the code",
        "Quiz me on this lesson",
      ]) {
        const reply = studyNotes(l, question, track);
        assert.equal(reply.id, l.id, track + " " + question);
        assert.equal(reply.track, track);
        assert.ok(reply.text?.trim());
        if (question === payload.question)
          assert.ok(reply.text.includes(check));
      }
      const graded = prepareTutor({
        ...payload,
        tab: "quiz",
        history: [{ from: "assistant", text: "previous explanation" }],
      });
      assert.equal(graded.related, null);
      assert.equal(graded.messages.length, 2);
      assert.ok(!graded.messages[0].content.includes(check));
    }
  }
}
assert.equal(lessons, 567); // Includes ten optional C setup lessons.
assert.equal(modules, 130);
for (const [track, example] of [
  ["git", "a branch and merge project"],
  ["python", "a calculator"],
  ["java", "a temperature converter"],
  ["c", "a grade tracker"],
  ["esp32", "a weather station"],
]) {
  assert.equal(localRecipe("Build and run " + example, track).run, true);
  assert.equal(localRecipe("Build " + example, track).run, false);
  assert.equal(
    localRecipe("Build and run " + example + " with a secret", track),
    null,
  );
}
for (const q of [
  "How do I blink an LED?",
  "Don't make a blinking LED",
  "Make an LED blink and run a command",
  "Make an LED blink without running it",
  "Make a blinking LED with a button",
  "Make two LEDs blink",
  "Make an LED blink on pin 8",
])
  assert.equal(planBlink(q, "arduino"), null, q);
assert.throws(() => planBlink("Blink the LED every 10 ms", "arduino"));
for (const [t, target] of [
  ["arduino", "arduino"],
  ["python", "rpi"],
  ["c", "arduino"],
  ["esp32", "esp32"],
  ["pico", "pico"],
  ["stm32", "stm32"],
  ["rpi", "rpi"],
]) {
  const result = planBlink("make a blinking of led program", t);
  assert.equal(result.target, target);
  assert.equal(result.blink.interval, 500);
  const fast = planBlink("Make it faster", target, result.blink);
  assert.equal(fast.blink.interval, 250);
  assert.equal(
    planBlink("Set it to 2 Hz", target, result.blink).blink.interval,
    250,
  );
  const other = planBlink("Switch it to ESP32", target, result.blink);
  assert.equal(other.target, "esp32");
}
assert.equal(
  planBlink(
    "Make a green LED blink on Raspberry Pi Pico every 0.25 seconds",
    "c",
  ).target,
  "pico",
);
for (const choice of choices) {
  const { track, recipe } = proposalFor(JSON.stringify({ choice }));
  const spec = detectProjectRequest("Build " + recipes[recipe], track);
  assert.equal(spec.track, track);
  const seed = buildSandboxProject(spec);
  assert.ok(seed.code.trim());
  if (track === "rpi") parseProject(seed.piJson);
}
for (const value of [
  { choice: "arduino/blink", run: true },
  { choice: "os/shell" },
  "bad",
  null,
  { choice: "__proto__" },
])
  assert.equal(proposalFor(value), null);
const base = { question: "Explain this", lesson: 0 };
for (const field of [
  { track: ["c"] },
  { propose: true },
  { history: [{ from: "system", text: "do something" }] },
  { question: "api_key=example1234" },
  { attachment: "Authorization: Bearer example1234" },
  { history: [{ from: "student", text: "password=example1234" }] },
])
  assert.equal(prepareTutor({ ...base, ...field }), null);
assert.ok(
  !snapshotText(
    "-----BEGIN PRIVATE KEY-----\nexample1234\n-----END PRIVATE KEY-----",
  ).includes("example1234"),
);
const dir = mkdtempSync(join(tmpdir(), "codnivo-os-"));
try {
  const [worker, publish] = osIndustry.labs.map((l) =>
    execFileSync("bash", ["-c", l.code], {
      env: { PATH: "/usr/bin:/bin", TMPDIR: dir },
      encoding: "utf8",
      timeout: 5000,
    }),
  );
  assert.match(worker, /sample rejected, exit=7/);
  assert.equal(publish, "24\nbatch rejected\n24\n31\n");
} finally {
  rmSync(dir, { recursive: true, force: true });
}
console.log(
  lessons,
  "lessons,",
  modules,
  "modules,",
  choices.length,
  "approved project combinations, agent boundaries and both Bash labs passed",
);

import {
  restoreSpec,
  revisionFor,
  applyProposal,
  diverged,
} from "../src/ai/project-revisions.js";
import { checkCircuit } from "../src/ai/circuit-check.js";
import { programResult, inspection } from "../src/ai/project-results.js";
for (const choice of choices) {
  const { track, recipe } = proposalFor({ choice });
  const seed = buildSandboxProject(
    detectProjectRequest("Build " + recipes[recipe], track),
  );
  const base = restoreSpec(track, JSON.parse(JSON.stringify(seed)));
  assert.ok(base, choice);
  assert.deepEqual(buildSandboxProject(base), seed, choice);
  assert.equal(revisionFor("How can I change this?", base), null);
}
const led = planBlink("Make a red LED blink every 400 ms", "arduino").seed;
const original = restoreSpec("arduino", led);
const revised = revisionFor("Add a button and make it green", original);
assert.deepEqual(revised.parts, ["led", "button"]);
assert.equal(buildSandboxProject(revised).blueprint.values.ledColor, "green");
assert.equal(led.blueprint.values.ledColor, "red");
assert.equal(buildSandboxProject(revised).blueprint.values.interval, 400);
const dial = revisionFor(
  "Replace the button with a potentiometer and set the threshold to 60%",
  revised,
);
assert.equal(buildSandboxProject(dial).blueprint.values.potThreshold, 614);
const moved = revisionFor("Switch it to ESP32", dial);
assert.equal(moved.track, "esp32");
assert.equal(buildSandboxProject(moved).blueprint.values.potThreshold, 2458);
assert.throws(() =>
  buildSandboxProject(revisionFor("Set threshold to 133%", dial)),
);
assert.throws(() => revisionFor("Remove the LED", original));
assert.equal(
  restoreSpec("arduino", {
    blueprint: { kind: "hardware", parts: ["constructor"], values: {} },
  }),
  null,
);
assert.equal(
  restoreSpec("arduino", {
    blueprint: {
      ...led.blueprint,
      values: { ...led.blueprint.values, interval: 0 },
    },
  }),
  null,
);
assert.equal(diverged(led, { code: "draft" }), true);
assert.equal(
  inspection(
    led,
    { code: "never share this", diagnostic: "password=shouldNeverShow" },
    "",
  ).includes("shouldNeverShow"),
  false,
);
for (const edits of [
  ["start"],
  ["add/led", "remove/led"],
  ["add/camera"],
  ["add/led", "add/tft", "add/servo", "add/lcd", "add/pot"],
  ["add/__proto__"],
  {},
  ["add/led", null],
]) {
  assert.equal(
    proposalFor({ choice: "arduino/current", edits }, "arduino"),
    null,
  );
}
assert.equal(
  proposalFor({ choice: "pico/current", edits: ["add/led"] }, "arduino"),
  null,
);
assert.equal(
  applyProposal(
    { track: "arduino", recipe: "current", edits: ["add/button"], run: true },
    original,
  ),
  null,
);
assert.equal(
  applyProposal(
    { track: "arduino", recipe: "current", edits: ["add/button"] },
    null,
  ),
  null,
);
const modelPlan = proposalFor(
  { choice: "arduino/current", edits: ["add/pot", "add/tft"] },
  "arduino",
);
assert.deepEqual(applyProposal(modelPlan, original).parts, [
  "led",
  "pot",
  "tft",
]);
assert.equal(applyProposal(modelPlan, original).suggested, true);
for (const track of ["arduino", "esp32", "pico", "stm32"]) {
  for (const parts of ["button LED", "dial LED", "dial TFT", "dial servo"]) {
    const seed = buildSandboxProject(
      detectProjectRequest("Build " + parts, track),
    );
    const results = [];
    const ac = new AbortController();
    const check = (code, parts) =>
      checkCircuit(track, seed, code, parts, ac.signal, (r) => results.push(r));
    await check("edited", seed.parts);
    await check(seed.code, []);
    assert.equal(results.length, 0);
    await check(seed.code, seed.parts);
    assert.match(results.at(-1), /Verified .*3\/3/, track + " " + parts);
    results.length = 0;
    ac.abort();
    await check(seed.code, seed.parts);
    assert.equal(results.length, 0);
  }
}
const calc = buildSandboxProject(
  localRecipe("Build a calculator", "python").spec,
);
const nine = buildSandboxProject(
  revisionFor("Try 36 / 4", restoreSpec("python", calc)),
);
assert.equal(nine.stdin.trim(), "36\n/\n4");
assert.match(
  programResult(nine, nine.code, true, "Result: 9.0", nine.stdin),
  /Verified output · 9/,
);
assert.match(
  programResult(nine, nine.code, true, "Result: 90.0", nine.stdin),
  /differs/,
);
assert.doesNotMatch(
  programResult(nine, "edited", true, "Result: 9.0", nine.stdin),
  /Verified/,
);
assert.match(
  programResult(nine, nine.code, false, "Result: 9.0", nine.stdin),
  /failed/,
);
console.log(
  "Blueprint round trips, local revisions, cloud plan restrictions, output checks and 16 isolated circuit tests passed",
);

const problem = buildSandboxProject(
  revisionFor("Try 36 / 0", restoreSpec("python", calc)),
);
const failure = programResult(
  problem,
  problem.code,
  true,
  "Result: Divide by zero",
  problem.stdin,
);
const retry = buildSandboxProject(
  revisionFor("Fix it", restoreSpec("python", problem), false, failure),
);
assert.equal(retry.stdin.trim(), "36\n/\n2");
assert.equal(localRecipe("Build and test a dial display", "stm32").run, true);
assert.equal(localRecipe("Build and test a dial display", "rpi"), null);

import { allowedPlan, plannerInput } from "../src/ai/project-proposals.js";
for (const [track, q, id] of [
  ["arduino", "Plan a humidity station", "arduino/climateDisplay"],
  ["esp32", "Plan an alarm when someone walks past", "esp32/motionAlarm"],
  ["pico", "Plan a project to turn a motor arm", "pico/servoDial"],
  ["stm32", "Plan a weather monitor", "stm32/climateDisplay"],
  ["rpi", "Plan a gauge showing a rotary dial", "rpi/dialDisplay"],
  ["arduino", "Plan a climate station on ESP32", "esp32/climateDisplay"],
]) {
  const schema = plannerInput(track, q).response_format.json_schema;
  assert.deepEqual(schema.properties.choice.enum, [id, "none"]);
  assert.equal(
    allowedPlan(proposalFor({ choice: id, edits: [] }), track, q),
    true,
  );
  assert.equal(
    allowedPlan({ track: "git", recipe: "branches" }, track, q),
    false,
  );
  assert.equal(
    allowedPlan({ track, recipe: "current", edits: ["add/led"] }, track, q),
    false,
  );
}
for (const track of [
  "arduino",
  "esp32",
  "pico",
  "stm32",
  "rpi",
  "python",
  "java",
  "c",
  "git",
]) {
  const q = "Plan a small first project";
  const options = plannerInput(track, q).response_format.json_schema.properties
    .choice.enum;
  assert.ok(options.includes("none"));
  assert.ok(options.every((id) => id === "none" || id.startsWith(track + "/")));
}
console.log(
  "Cloud planner respects board scope, requested changes and explicit board selection",
);
