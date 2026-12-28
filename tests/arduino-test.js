import assert from "node:assert/strict";
import {
  arduinoStages,
  arduinoModules,
  arduinoLessons,
  buildCircuitDiagram,
} from "../src/courses/arduino/arduino-course.js";
import { transpileArduino, createArduinoRuntime } from "../src/simulators/hardware/arduino-sim.js";
import { promptFor, studyNotes } from "../src/ai/tutor.js";

// 1. Curriculum integrity checks
assert.equal(arduinoStages.length, 6);
assert.equal(arduinoModules.length, 14);
assert.equal(arduinoLessons.length, 37);
const seenIds = new Set();
for (const m of arduinoModules) {
  for (const id of m.ids) {
    assert.ok(!seenIds.has(id), "Duplicate Arduino lesson ID: " + id);
    seenIds.add(id);
  }
}
assert.equal(seenIds.size, arduinoLessons.length);

for (const [idx, l] of arduinoLessons.entries()) {
  assert.equal(l.id, idx, "Lesson ID mismatch");
  assert.ok(l.title.length >= 4, "Missing title");
  assert.ok(l.plain.length >= 80, "Plain note too short: " + l.title);
  assert.ok(Object.keys(l.keywords).length >= 2, "Need >=2 keywords: " + l.title);
  assert.equal(l.q.length, 5, "Quiz shape error: " + l.title);
  assert.ok(l.q[0].endsWith("?"), "Quiz question must end with ?: " + l.title);
  assert.equal(new Set([l.q[1], l.q[2], l.q[3]]).size, 3, "Duplicate quiz options: " + l.title);
  assert.equal(new URL(l.reference[1]).protocol, "https:", "Non-HTTPS ref: " + l.title);
  const diagram = buildCircuitDiagram(l);
  assert.equal(diagram.version, 1);
  assert.equal(diagram.parts[0].type, "arduino-uno");
}
console.log(`Arduino curriculum & circuit diagrams verified (${arduinoLessons.length} lessons, ${arduinoModules.length} modules).`);

// 2. Parse + execute every sketch cleanly (zero-eval AST interpreter)
for (const l of arduinoLessons) {
  const ast = transpileArduino(l.code);
  assert.ok(ast.functions?.setup || ast.functions?.loop, "Missing setup/loop: " + l.title);
  let err = null;
  const rt = createArduinoRuntime({ initialParts: l.parts, speed: 4 });
  const p = rt.start(l.code).catch((e) => (err = e));
  await new Promise((r) => setTimeout(r, 40));
  rt.stop();
  await p;
  assert.equal(err, null, `Sketch ${l.id} (${l.title}) failed: ${err?.message}`);
}
console.log(`All ${arduinoLessons.length} Arduino sketches parsed and ran cleanly (zero-eval).`);

// 3. Interactive hardware checks
// 3a. Serial command controller (Lesson 11)
{
  const logs = [];
  const rt = createArduinoRuntime({
    initialParts: arduinoLessons[11].parts,
    speed: 4,
    onSerial: (s) => logs.push(s),
  });
  const p = rt.start(arduinoLessons[11].code);
  await new Promise((r) => setTimeout(r, 40));
  rt.sendSerial("1");
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(rt.snapshot().pins[9].digital, 1, "Command '1' should turn D9 HIGH");
  rt.sendSerial("0");
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(rt.snapshot().pins[9].digital, 0, "Command '0' should turn D9 LOW");
  rt.stop();
  await p;
  assert.ok(logs.some((l) => l.includes("LED turned ON")));
  assert.ok(logs.some((l) => l.includes("LED turned OFF")));
}

// 3b. Potentiometer -> Servo mapping (Lesson 16)
{
  const rt = createArduinoRuntime({
    initialParts: arduinoLessons[16].parts,
    speed: 4,
  });
  const p = rt.start(arduinoLessons[16].code);
  rt.setAnalog("A0", 1023);
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(rt.snapshot().servos[9], 180, "A0=1023 should drive servo to 180");
  rt.setAnalog("A0", 0);
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(rt.snapshot().servos[9], 0, "A0=0 should drive servo to 0");
  rt.stop();
  await p;
}

// 3c. External interrupt (Lesson 25)
{
  const logs = [];
  const rt = createArduinoRuntime({
    initialParts: arduinoLessons[25].parts,
    speed: 4,
    onSerial: (s) => logs.push(s),
  });
  const p = rt.start(arduinoLessons[25].code);
  await new Promise((r) => setTimeout(r, 40));
  rt.setButton(2, true);
  rt.setButton(2, false);
  rt.setButton(2, true);
  rt.setButton(2, false);
  await new Promise((r) => setTimeout(r, 80));
  rt.stop();
  await p;
  assert.ok(logs.some((l) => l.includes("Interrupt count: 2")), "Expected ISR count 2, got " + logs.join(" | "));
}

// 3d. Smart parking sensor LCD + buzzer (Lesson 28)
{
  const rt = createArduinoRuntime({
    initialParts: arduinoLessons[28].parts,
    speed: 4,
  });
  const p = rt.start(arduinoLessons[28].code);
  rt.setSensor("distance", 20);
  await new Promise((r) => setTimeout(r, 120));
  const snap = rt.snapshot();
  assert.ok(snap.lcd.rows[1].includes("STOP!"), "Expected STOP! on LCD row 2, got: " + snap.lcd.rows[1]);
  assert.equal(snap.pins[10].digital, 1, "Warning LED D10 should be HIGH");
  rt.stop();
  await p;
}

// 3e. Smart climate monitor station LCD + alert (Lesson 30)
{
  const rt = createArduinoRuntime({
    initialParts: arduinoLessons[30].parts,
    speed: 4,
  });
  const p = rt.start(arduinoLessons[30].code);
  rt.setSensor("temp", 35);
  await new Promise((r) => setTimeout(r, 120));
  const snap = rt.snapshot();
  assert.ok(snap.lcd.rows[1].includes("HOT!"), "Expected HOT! on LCD row 2, got: " + snap.lcd.rows[1]);
  assert.equal(snap.pins[10].digital, 1, "Heat alert LED D10 should be HIGH");
  rt.stop();
  await p;
}

// 4. AI Tutor integration for Arduino track
const messages = promptFor({ lesson: 6, track: "arduino", question: "Explain PWM" });
assert.ok(messages[0].content.includes("Arduino Uno R3"));
assert.ok(messages[0].content.includes("PWM LED fading"));
const note = studyNotes(arduinoLessons[0], "Define servo", "arduino");
assert.ok(note.title.toLowerCase().includes("servo"), "Expected servo note match, got: " + note.title);

console.log("Interactive hardware & AI tutor checks passed!");
