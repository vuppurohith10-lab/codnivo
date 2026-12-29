import assert from "node:assert/strict";
import { prepareTutor, studyNotes, matchLesson } from "../src/ai/tutor.js";
import { snapshotText } from "../src/ai/nivo-client.js";
import { detectProjectRequest, buildSandboxProject } from "../src/ai/project-builder.js";
import { createArduinoRuntime } from "../src/simulators/hardware/arduino-sim.js";
import { runPython } from "../src/courses/python/python-sim.js";
import { lessons } from "../src/courses/c/catalog.js";
import { arduinoLessons } from "../src/courses/arduino/arduino-course.js";
import { esp32Lessons } from "../src/courses/esp32/esp32-course.js";
import { picoLessons } from "../src/courses/pico/pico-course.js";
import { pythonLessons } from "../src/courses/python/python-course.js";
import { rpiLessons } from "../src/courses/rpi/rpi-course.js";

const tracks = [
  ["c", lessons[0]],
  ["arduino", arduinoLessons[0]],
  ["esp32", esp32Lessons[0]],
  ["pico", picoLessons[0]],
  ["python", pythonLessons[0]],
  ["rpi", rpiLessons[0]],
];

for (const [track, lesson] of tracks) {
  const prep = prepareTutor({
    lesson: lesson.id,
    track,
    tab: "lesson",
    question: "Explain this lesson simply",
  });
  assert.ok(prep && prep.messages.length >= 2, `prepareTutor failed for ${track}`);
  const summary = studyNotes(lesson, "Summarize these notes", track, "notes");
  assert.ok(summary.text.includes("Key ideas") || summary.text.includes("Watch out"), `Notes summary failed for ${track}`);
  const quiz = studyNotes(lesson, "Quiz me on this lesson", track, "lesson");
  assert.ok(quiz.text.includes("Quick quiz"), `Quiz me failed for ${track}`);
}

// Walkthroughs
assert.ok(studyNotes(arduinoLessons[1], "Walk me through the code", "arduino", "lesson").text.includes("L"));
assert.ok(studyNotes(pythonLessons[1], "Walk me through the code", "python", "lesson").text.includes("Line-by-line"));
assert.ok(studyNotes(rpiLessons[13], "Walk me through the code", "rpi", "lesson").text.includes("I²C"));

// Cross-track routing & guides
assert.equal(matchLesson("c", 0, "How does MCP3008 work on Raspberry Pi 4?").track, "rpi");
assert.equal(matchLesson("arduino", 0, "What is a PyQt5 label in Python?").track, "python");
assert.ok(studyNotes(rpiLessons[0], "Compare SPI vs I2C", "rpi").text.includes("SPI vs I²C"));
assert.ok(studyNotes(rpiLessons[0], "Compare Uno ESP32 Pico and Pi 4 boards", "rpi").text.includes("Hardware Tracks Compared"));
assert.ok(studyNotes(rpiLessons[10], "Why do I need a voltage divider on ECHO?", "rpi").text.includes("3.3V"));
assert.ok(studyNotes(lessons[10], "Fix segmentation fault and null pointer in C", "c").text.includes("NULL"));
assert.ok(studyNotes(pythonLessons[4], "Fix IndentationError in Python", "python").text.includes("4-space"));
assert.ok(studyNotes(rpiLessons[16], "Why is my OLED screen blank on I2C?", "rpi").text.includes("oled.show()"));

// snapshotText handles BOTH objects and strings and redacts secrets
assert.ok(snapshotText("print('hi')").includes("print('hi')"));
const redacted = snapshotText({
  code: 'WiFi.begin("Home", "pass123");\nconst token = "sk-abcdefghijklmnop";\nint x = 1;',
});
assert.ok(!redacted.includes("pass123"), "WiFi secret leaked");
assert.ok(!redacted.includes("sk-abcdefghijklmnop"), "API key leaked");
assert.ok(redacted.includes("int x = 1;"));

// Sandbox AI Project Builder across all tracks
for (const hw of ["arduino", "esp32", "pico", "stm32"]) {
  const spec = detectProjectRequest("make a project which consists of tft lcd and potentiometer", hw);
  assert.ok(spec, `Expected hardware wizard spec on ${hw}`);
  assert.deepEqual(spec.parts.sort(), ["pot", "tft"]);
  assert.equal(
    spec.fields.find((f) => f.key === "potValue").max,
    hw === "arduino" ? 1023 : 4095,
    `Wrong ADC max on ${hw}`,
  );
  const built = buildSandboxProject(spec, {
    title: "My TFT Pot Lab",
    tftTitle: "VOLT METER",
    tftTheme: "emerald",
    potValue: hw === "arduino" ? 700 : 2800,
    potThreshold: hw === "arduino" ? 600 : 2500,
  });
  assert.equal(built.board, hw === "arduino" ? "uno" : hw);
  assert.equal(built.parts.length, 2);
  assert.ok(built.code.includes("VOLT METER"));
  const rt = createArduinoRuntime({ board: built.board, initialParts: built.parts, speed: 4 });
  const task = rt.start(built.code);
  await Promise.race([new Promise((r) => setTimeout(r, 80)), task]);
  assert.equal(rt.snapshot().running, true, `Generated TFT+Pot sketch failed to run on ${hw}`);
  rt.stop();
  await task;
}

const rpiSpec = detectProjectRequest("make a project with tft lcd, potentiometer and bme280", "rpi");
assert.ok(rpiSpec && rpiSpec.parts.includes("tft") && rpiSpec.parts.includes("pot") && rpiSpec.parts.includes("bme280"));
const rpiBuilt = buildSandboxProject(rpiSpec, { title: "Pi Weather TFT", tftTitle: "PI WEATHER" });
assert.ok(rpiBuilt.code.includes("ili9341") && rpiBuilt.code.includes("spidev") && JSON.parse(rpiBuilt.piJson).parts.length === 3);
const { parseProject } = await import("../apps/pi-lab/src/circuits.js");
const { inspectCircuit, starterSketch } = await import("../src/simulators/hardware/circuit-builder.js");
const { boards } = await import("../src/simulators/hardware/boards.js");
for (const track of ["arduino", "esp32", "pico", "stm32", "rpi"]) {
  for (const pair of ["TFT and potentiometer", "LED and button", "OLED and BME280", "LED and MAX7219"]) {
    const seed = buildSandboxProject(detectProjectRequest("build a project with " + pair, track));
    if (track === "rpi") {
      assert.equal(parseProject(seed.piJson).parts.length, 2, pair);
    } else {
      assert.equal(seed.parts.length, 2, pair);
      const board = boards[seed.board];
      assert.deepEqual(inspectCircuit(board, seed.parts).issues, [], track + " " + pair);
      assert.ok(starterSketch(board, seed.parts).includes("setup("));
    }
  }
}
assert.equal(parseProject(rpiBuilt.piJson).parts.length, 3, "Generated Pi 4 JSON must pass parseProject()");

const pySpec = detectProjectRequest("make a calculator program", "python");
assert.ok(pySpec);
const pyBuilt = buildSandboxProject(pySpec, { title: "My Calc", stdin: "10, *, 6" });
const pyRes = runPython(pyBuilt.code, pyBuilt.stdin);
assert.equal(pyRes.error, null, `Generated Python calc errored: ${pyRes.error}`);
assert.ok(pyRes.output.includes("60"), `Expected 60 in output: ${pyRes.output}`);

const cSpec = detectProjectRequest("build a temperature converter", "c");
assert.ok(cSpec);
const cBuilt = buildSandboxProject(cSpec, { title: "Temp Conv", stdin: "32", threshold: 30 });
assert.ok(cBuilt.code.includes("int main(void)") && cBuilt.code.includes("30.0"));

const dialPrompt = 'make a project which consists of tft lcd and potentiometer at 40% threshold 75% header "DIAL" amber 150 ms';
for (const track of ["c", "python", "arduino", "esp32", "pico", "rpi"]) {
  for (const help of ["Explain how to build a TFT LCD and potentiometer", "Why is my project with a servo stuck?", "Help me debug my program", "What is a TFT LCD?"]) {
    assert.equal(detectProjectRequest(help, track), null);
  }
  const spec = detectProjectRequest(dialPrompt, track);
  assert.deepEqual(spec.parts, ["tft", "pot"]);
  assert.equal(spec.track, ({ c: "arduino", python: "rpi" })[track] ?? track);
  const max = ["esp32", "pico"].includes(track) ? 4095 : 1023;
  const dial = buildSandboxProject(spec);
  const reading = Math.round(0.4 * max);
  assert.match(dial.code, /DIAL/);
  for (const invalid of ["", -1, 0.5, max + 1, Infinity, "not a number"]) {
    assert.throws(() => buildSandboxProject(spec, { potValue: invalid }));
  }
  assert.throws(() => buildSandboxProject(spec, { potPin: "bogus" }));
  assert.throws(() => buildSandboxProject(spec, { tftTitle: '"); bad();' }));
  if (spec.track === "rpi") {
    const pi = parseProject(dial.piJson);
    assert.equal(pi.settings.adc[0], reading);
    assert.deepEqual(pi.parts.map(p => p.ce).sort(), [0,1]);
    assert.match(dial.code, /sleep\(0\.15\)/);
    continue;
  }
  const pot = dial.parts.find(p => p.type === "pot");
  assert.equal(pot.value, reading);
  const rt = createArduinoRuntime({ board: dial.board, initialParts: dial.parts, speed: 4 });
  const task = rt.start(dial.code);
  const screen = () => rt.snapshot().tft?.ops.map(op => op.t).join(" ") ?? "";
  try {
    for (const [level, status] of [[reading, "OK"], [max, "ALERT"], [0, "OK"]]) {
      rt.setAnalog(pot.pin, level);
      for (let n = 0; n < 40 && !screen().includes("POT: " + level + " "); n++)
        await Promise.race([task, new Promise(resolve => setTimeout(resolve, 15))]);
      assert.ok(screen().includes("POT: " + level + " "), screen());
      assert.ok(screen().includes("STATUS: " + status), screen());
    }
  } finally {
    rt.stop();
    await task;
  }
}
for (const track of ["arduino", "esp32", "pico", "stm32"]) {
  for (const parts of ["OLED and BME280", "ultrasonic and buzzer", "potentiometer and MAX7219", "servo and button"]) {
    const seed = buildSandboxProject(detectProjectRequest("build a project with " + parts, track));
    const runtime = createArduinoRuntime({ board: seed.board, initialParts: seed.parts, speed: 4 });
    const task = runtime.start(seed.code);
    try {
      await Promise.race([task, new Promise(resolve => setTimeout(resolve, 60))]);
      assert.equal(runtime.snapshot().running, true, track + ": " + parts);
    } finally {
      runtime.stop();
      await task;
    }
  }
}
assert.throws(() => buildSandboxProject(detectProjectRequest("build TFT, potentiometer and MAX7219", "rpi")), /SPI/);
for (const track of ["c", "python"]) {
  for (const type of ["calculator", "temperature converter", "grade tracker", "bank account", "number guessing game", "file logger"]) {
    const spec = detectProjectRequest("build a " + type, track);
    const seed = buildSandboxProject(spec);
    assert.ok(seed.code && seed.title.length > 0);
    assert.equal(typeof seed.title, "string");
    if (track === "python") {
      const result = runPython(seed.code, seed.stdin);
      assert.equal(result.error, null, type);
    }
  }
}

const { createGitState, runGitCommand } = await import("../src/courses/git/git-sim.js");
const { runJavaProgram } = await import("../src/courses/java/java-sim.js");
const branch = detectProjectRequest("Build a Git branch and merge project", "git");
assert.throws(() => buildSandboxProject(branch, { branch: "main" }));
let git = createGitState();
for (const cmd of buildSandboxProject(branch).code.split("\n")) {
  const result = runGitCommand(git, cmd);
  assert.ok(result.ok, cmd + " " + result.output);
  git = result.state;
}
assert.equal(git.head.ref, "main");
assert.match(git.files["hello.txt"], /Hello/);
for (const [prompt, expected] of [["Make a temperature converter", "68"], ["Create an addition calculator", "32"]]) {
  const { code } = buildSandboxProject(detectProjectRequest(prompt, "java"));
  assert.equal(runJavaProgram(code).output.trim(), expected);
}
console.log("Nivo AI and Sandbox Project Builder passed across nine tracks.");
