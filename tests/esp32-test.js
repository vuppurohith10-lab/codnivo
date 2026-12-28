import assert from "node:assert/strict";
import {
  esp32Stages,
  esp32Modules,
  esp32Lessons,
  buildEsp32CircuitDiagram,
} from "../src/courses/esp32/esp32-course.js";
import { transpileArduino, createArduinoRuntime } from "../src/simulators/hardware/arduino-sim.js";
import { promptFor, studyNotes } from "../src/ai/tutor.js";
import { explainArduinoCode } from "../src/simulators/hardware/arduino-explain.js";
import { esp32ModuleNotes } from "../src/data/technical-notes.js";

// 1. Curriculum integrity checks
assert.equal(esp32Stages.length, 6);
assert.equal(esp32Modules.length, 12);
assert.equal(esp32Lessons.length, 26);
assert.equal(esp32ModuleNotes.length, esp32Modules.length);
const seenIds = new Set();
for (const m of esp32Modules) {
  for (const id of m.ids) {
    assert.ok(!seenIds.has(id), "Duplicate ESP32 lesson ID: " + id);
    seenIds.add(id);
  }
}
assert.equal(seenIds.size, esp32Lessons.length);

for (const [idx, l] of esp32Lessons.entries()) {
  assert.equal(l.id, idx, "ESP32 lesson ID mismatch");
  assert.ok(l.title.length >= 4, "Missing title");
  assert.ok(l.plain.length >= 80, "Plain note too short: " + l.title);
  assert.ok(Object.keys(l.keywords).length >= 2, "Need >=2 keywords: " + l.title);
  assert.equal(l.q.length, 5, "Quiz shape error: " + l.title);
  assert.ok(l.q[0].endsWith("?"), "Quiz question must end with ?: " + l.title);
  assert.equal(new Set([l.q[1], l.q[2], l.q[3]]).size, 3, "Duplicate quiz options: " + l.title);
  assert.equal(new URL(l.reference[1]).protocol, "https:", "Non-HTTPS ref: " + l.title);
  const diagram = buildEsp32CircuitDiagram(l);
  assert.equal(diagram.version, 1);
  assert.equal(diagram.parts[0].type, "esp32-devkit-v1");
  const ex = explainArduinoCode(l.code, "esp32");
  assert.ok(ex.overview.includes("ESP32 DevKit V1") && ex.steps.length > 0, "Explainer missing for " + l.title);
}
console.log(`ESP32 curriculum, notes, explainers & circuit diagrams verified (${esp32Lessons.length} lessons, ${esp32Modules.length} modules).`);

// 2. Parse + execute every ESP32 sketch cleanly (zero-eval AST interpreter)
for (const l of esp32Lessons) {
  const ast = transpileArduino(l.code);
  assert.ok(ast.functions?.setup || ast.functions?.loop, "Missing setup/loop: " + l.title);
  let err = null;
  const rt = createArduinoRuntime({ board: "esp32", initialParts: l.parts, speed: 4 });
  const p = rt.start(l.code).catch((e) => (err = e));
  await new Promise((r) => setTimeout(r, 45));
  rt.stop();
  await p;
  assert.equal(err, null, `ESP32 sketch ${l.id} (${l.title}) failed: ${err?.message}`);
}
console.log(`All ${esp32Lessons.length} ESP32 sketches parsed and ran cleanly (zero-eval).`);

// 3. Interactive ESP32 hardware checks
// 3a. Capacitive touch sensor -> GPIO 2 LED (Lesson 6)
{
  const rt = createArduinoRuntime({ board: "esp32", initialParts: esp32Lessons[6].parts, speed: 4 });
  const p = rt.start(esp32Lessons[6].code);
  rt.setTouch(4, 20);
  await new Promise((r) => setTimeout(r, 70));
  assert.equal(rt.snapshot().pins[2].digital, 1, "Touch < 35 should turn GPIO 2 HIGH");
  rt.setTouch(4, 70);
  await new Promise((r) => setTimeout(r, 70));
  assert.equal(rt.snapshot().pins[2].digital, 0, "Touch >= 35 should turn GPIO 2 LOW");
  rt.stop();
  await p;
}

// 3b. 12-bit ADC potentiometer -> Servo angle (Lesson 12)
{
  const rt = createArduinoRuntime({ board: "esp32", initialParts: esp32Lessons[12].parts, speed: 4 });
  const p = rt.start(esp32Lessons[12].code);
  rt.setAnalog(34, 4095);
  await new Promise((r) => setTimeout(r, 70));
  assert.equal(rt.snapshot().servos[13], 180, "ADC 4095 should drive servo to 180");
  rt.setAnalog(34, 0);
  await new Promise((r) => setTimeout(r, 70));
  assert.equal(rt.snapshot().servos[13], 0, "ADC 0 should drive servo to 0");
  rt.stop();
  await p;
}

// 3c. Wi-Fi STA connection (Lesson 17)
{
  const logs = [];
  const rt = createArduinoRuntime({
    board: "esp32",
    initialParts: esp32Lessons[17].parts,
    speed: 4,
    onSerial: (s) => logs.push(s),
  });
  const p = rt.start(esp32Lessons[17].code);
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(rt.snapshot().wifi.connected, true);
  assert.ok(logs.some((l) => l.includes("192.168.1.42")));
  rt.stop();
  await p;
}

// 3d. Smart IoT Hub alert (Lesson 19)
{
  const rt = createArduinoRuntime({ board: "esp32", initialParts: esp32Lessons[19].parts, speed: 4 });
  const p = rt.start(esp32Lessons[19].code);
  rt.setSensor("temp", 38);
  await new Promise((r) => setTimeout(r, 120));
  const snap = rt.snapshot();
  assert.ok(snap.lcd.rows[1].includes("ALERT: WARM!"), "Expected ALERT: WARM!, got: " + snap.lcd.rows[1]);
  assert.equal(snap.pins[25].pwm, 255, "Red RGB channel GPIO 25 should be 255");
  rt.stop();
  await p;
}

// 4. AI Tutor integration for ESP32 track
const messages = promptFor({ lesson: 17, track: "esp32", question: "How does WiFi STA mode work?" });
assert.ok(messages[0].content.includes("ESP32 DevKit V1"));
assert.ok(messages[0].content.includes("Full ESP32 course modules:"));
const note = studyNotes(esp32Lessons[0], "Define touchRead", "esp32");
assert.equal(note.track, "esp32");
assert.ok(note.title.toLowerCase().includes("touch"), "Expected touch match, got: " + note.title);

console.log("ESP32 interactive hardware & AI tutor checks passed!");
