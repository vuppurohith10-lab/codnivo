import assert from "node:assert/strict";
import { prepareTutor, studyNotes, matchLesson } from "../src/ai/tutor.js";
import { snapshotText } from "../src/ai/nivo-client.js";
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

console.log("Nivo AI tests passed across all 6 modules (C, Python, Arduino, ESP32, Pico, Raspberry Pi 4).");
