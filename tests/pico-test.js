import assert from "node:assert/strict";
import {
  picoStages,
  picoModules,
  picoLessons,
  buildPicoCircuitDiagram,
} from "../src/courses/pico/pico-course.js";
import { transpileArduino, createArduinoRuntime } from "../src/simulators/hardware/arduino-sim.js";
import { promptFor, studyNotes } from "../src/ai/tutor.js";
import { explainArduinoCode } from "../src/simulators/hardware/arduino-explain.js";
import { picoModuleNotes } from "../src/data/technical-notes.js";

// 1. Curriculum integrity checks
assert.equal(picoStages.length, 6);
assert.equal(picoModules.length, 12);
assert.equal(picoLessons.length, 25);
assert.equal(picoModuleNotes.length, picoModules.length);
const seenIds = new Set();
for (const m of picoModules) {
  for (const id of m.ids) {
    assert.ok(!seenIds.has(id), "Duplicate Pi Pico lesson ID: " + id);
    seenIds.add(id);
  }
}
assert.equal(seenIds.size, picoLessons.length);

for (const [idx, l] of picoLessons.entries()) {
  assert.equal(l.id, idx, "Pi Pico lesson ID mismatch");
  assert.ok(l.title.length >= 4, "Missing title");
  assert.ok(l.plain.length >= 80, "Plain note too short: " + l.title);
  assert.ok(
    Object.keys(l.keywords).length >= 2,
    "Need >=2 keywords: " + l.title,
  );
  assert.equal(l.q.length, 5, "Quiz shape error: " + l.title);
  assert.ok(l.q[0].endsWith("?"), "Quiz question must end with ?: " + l.title);
  assert.equal(
    new Set([l.q[1], l.q[2], l.q[3]]).size,
    3,
    "Duplicate quiz options: " + l.title,
  );
  assert.equal(
    new URL(l.reference[1]).protocol,
    "https:",
    "Non-HTTPS ref: " + l.title,
  );
  const diagram = buildPicoCircuitDiagram(l);
  assert.equal(diagram.version, 1);
  assert.equal(diagram.parts[0].type, "pi-pico");
  const gp = diagram.connections
    .flat()
    .filter((pin) => typeof pin === "string" && pin.startsWith("pico:GP"));
  assert.ok(
    gp.every((pin) => /^pico:GP(?:[0-9]|1[0-9]|2[012678])$/.test(pin)),
    l.title + " uses a hidden GPIO",
  );
  if (l.id === 11) {
    assert.equal(
      diagram.parts.filter((p) => p.attrs.value === "10000").length,
      2,
    );
    assert.ok(
      !diagram.connections.some(
        (link) =>
          link.includes("pico:GP6") &&
          link.some((v) => String(v).endsWith(":ECHO")),
      ),
    );
  }
  const ex = explainArduinoCode(l.code, "pico");
  assert.ok(
    ex.overview.includes("Raspberry Pi Pico") && ex.steps.length > 0,
    "Explainer missing for " + l.title,
  );
}
console.log(
  `Pi Pico curriculum, notes, explainers & circuit diagrams verified (${picoLessons.length} lessons, ${picoModules.length} modules).`,
);

// 2. Parse + execute every Pi Pico sketch cleanly (zero-eval AST interpreter)
for (const l of picoLessons) {
  const ast = transpileArduino(l.code);
  assert.ok(
    ast.functions?.setup || ast.functions?.loop,
    "Missing setup/loop: " + l.title,
  );
  let err = null;
  const rt = createArduinoRuntime({
    board: "pico",
    initialParts: l.parts,
    speed: 4,
  });
  const p = rt.start(l.code).catch((e) => (err = e));
  await new Promise((r) => setTimeout(r, 45));
  rt.stop();
  await p;
  assert.equal(
    err,
    null,
    `Pi Pico sketch ${l.id} (${l.title}) failed: ${err?.message}`,
  );
}
console.log(`All ${picoLessons.length} Pi Pico sketches parsed and ran cleanly (zero-eval).`);

// 3. Interactive Pico hardware checks
// Check the actual serial output and LED state, not just syntax.
{
  const lines = [];
  const rt = createArduinoRuntime({
    board: "pico",
    initialParts: [],
    onSerial: (line) => lines.push(line),
    speed: 4,
  });
  const run = rt.start(picoLessons[0].code);
  await new Promise((resolve) => setTimeout(resolve, 35));
  rt.stop();
  await run;
  assert.equal(lines.join("\n"), picoLessons[0].expected);
}
{
  const rt = createArduinoRuntime({
    board: "pico",
    initialParts: picoLessons[1].parts,
  });
  const run = rt.start(picoLessons[1].code);
  await new Promise((resolve) => setTimeout(resolve, 40));
  const led = rt.snapshot().pins[25];
  rt.stop();
  await run;
  assert.equal(led.digital, 1);
}
// 3a. Internal RP2040 die temp sensor (Lesson 5)
{
  const logs = [];
  const rt = createArduinoRuntime({
    board: "pico",
    initialParts: picoLessons[5].parts,
    speed: 4,
    onSerial: (s) => logs.push(s),
  });
  const p = rt.start(picoLessons[5].code);
  rt.setSensor("temp", 30);
  await new Promise((r) => setTimeout(r, 70));
  rt.stop();
  await p;
  assert.ok(
    logs.some((l) => l.includes("31.50 C")),
    "Expected 31.50 C die temp, got: " + logs.join(" | "),
  );
}

// 3b. 12-bit GP26 dial -> Servo on GP16 (Lesson 12)
{
  const rt = createArduinoRuntime({
    board: "pico",
    initialParts: picoLessons[12].parts,
    speed: 4,
  });
  const p = rt.start(picoLessons[12].code);
  rt.setAnalog(26, 4095);
  await new Promise((r) => setTimeout(r, 70));
  assert.equal(
    rt.snapshot().servos[16],
    180,
    "ADC 4095 should drive servo to 180",
  );
  rt.setAnalog(26, 0);
  await new Promise((r) => setTimeout(r, 70));
  assert.equal(rt.snapshot().servos[16], 0, "ADC 0 should drive servo to 0");
  rt.stop();
  await p;
}

// 3c. Interrupt click counter on GP16 (Lesson 14)
{
  const logs = [];
  const rt = createArduinoRuntime({
    board: "pico",
    initialParts: picoLessons[14].parts,
    speed: 4,
    onSerial: (s) => logs.push(s),
  });
  const p = rt.start(picoLessons[14].code);
  await new Promise((r) => setTimeout(r, 40));
  rt.setButton(16, true);
  rt.setButton(16, false);
  rt.setButton(16, true);
  rt.setButton(16, false);
  await new Promise((r) => setTimeout(r, 80));
  rt.stop();
  await p;
  assert.ok(
    logs.some((l) => l.includes("IRQ count: 2")),
    "Expected IRQ count 2, got: " + logs.join(" | "),
  );
}

// 3d. Capstone Smart Desk Monitor alert (Lesson 19)
{
  const rt = createArduinoRuntime({
    board: "pico",
    initialParts: picoLessons[19].parts,
    speed: 4,
  });
  const p = rt.start(picoLessons[19].code);
  rt.setSensor("temp", 39);
  await new Promise((r) => setTimeout(r, 120));
  const snap = rt.snapshot();
  assert.ok(
    snap.lcd.rows[1].includes("ALERT: WARM!"),
    "Expected ALERT: WARM!, got: " + snap.lcd.rows[1],
  );
  assert.equal(snap.pins[11].pwm, 255, "Red RGB channel GP11 should be 255");
  rt.stop();
  await p;
}

// 4. AI Tutor integration for Pi Pico track
const messages = promptFor({
  lesson: 5,
  track: "pico",
  question: "How does analogReadTemp work?",
});
assert.ok(messages[0].content.includes("Raspberry Pi Pico"));
assert.ok(messages[0].content.includes("Full Pi Pico course modules:"));
const note = studyNotes(picoLessons[0], "Define bitRead", "pico");
assert.equal(note.track, "pico");
assert.ok(
  note.title.toLowerCase().includes("bitwise"),
  "Expected bitwise match, got: " + note.title,
);

console.log("Pi Pico interactive hardware & AI tutor checks passed!");
