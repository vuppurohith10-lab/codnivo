import { lessons, modules } from "./catalog.js";
import { assessments } from "./assessments.js";
import { arduinoLessons, arduinoModules } from "./arduino-course.js";
import { esp32Lessons, esp32Modules } from "./esp32-course.js";

const stopWords = new Set([
  "what",
  "explain",
  "please",
  "give",
  "example",
  "this",
  "that",
  "how",
  "the",
  "and",
  "for",
  "can",
  "why",
  "code",
  "lesson",
  "simple",
  "step",
  "does",
  "works",
  "with",
  "from",
  "about",
  "course",
]);

function bestMatch(pool, tokens, preferredTrack, poolTrack) {
  let best = null;
  let score = 0;
  for (const l of pool) {
    const title = l.title.toLowerCase().match(/[a-z0-9_]+/g) || [];
    const keywords = Object.keys(l.keywords).map((k) => k.toLowerCase());
    const count = tokens.reduce(
      (n, t) =>
        n +
        (title.includes(t) || title.includes(t + "s")
          ? 3
          : keywords.some((k) => k.includes(t))
            ? 2
            : 0),
      0,
    );
    const boosted = count > 0 && poolTrack === preferredTrack ? count + 0.5 : count;
    if (boosted > score) {
      score = boosted;
      best = l;
    }
  }
  return { best, score };
}

export function studyNotes(lesson, question, track = "c") {
  const tokens = (question.toLowerCase().match(/[a-z0-9_]+/g) || []).filter(
    (t) => t.length > 2 && !stopWords.has(t),
  );
  // Search across C, Arduino Uno R3, and ESP32 courses — never restricted to one module.
  const candidates = [
    bestMatch(lessons, tokens, track, "c"),
    bestMatch(arduinoLessons, tokens, track, "arduino"),
    bestMatch(esp32Lessons, tokens, track, "esp32"),
  ];
  const tracks = ["c", "arduino", "esp32"];
  let best = lesson;
  let matchedTrack = track;
  let topScore = 0;
  candidates.forEach((hit, i) => {
    if (hit.best && hit.score > topScore) {
      topScore = hit.score;
      best = hit.best;
      matchedTrack = tracks[i];
    }
  });
  const terms = Object.entries(best.keywords)
    .map(([k, v]) => k + " — " + v)
    .join("\n");
  return {
    id: best.id,
    title: best.title,
    track: matchedTrack,
    text: /keyword|terms|define/.test(question.toLowerCase())
      ? terms
      : best.plain + "\n\n" + best.example + "\n" + best.code,
  };
}

const cOutline = modules.map((m) => m.name).join(", ");
const arduinoOutline = arduinoModules.map((m) => m.name).join(", ");
const esp32Outline = esp32Modules.map((m) => m.name).join(", ");

export function promptFor({ lesson, tab, track = "c", question, history = [] }) {
  if (
    !Number.isInteger(lesson) ||
    typeof question !== "string" ||
    !question.trim() ||
    question.length > 900 ||
    !Array.isArray(history)
  )
    return null;
  const isArduino = track === "arduino";
  const isEsp32 = track === "esp32";
  const l = isEsp32
    ? esp32Lessons[lesson]
    : isArduino
      ? arduinoLessons[lesson]
      : lessons[lesson];
  if (!l) return null;
  const m = isEsp32
    ? esp32Modules.find((mod) => mod.ids.includes(l.id))
    : isArduino
      ? arduinoModules.find((mod) => mod.ids.includes(l.id))
      : modules[l.module];
  const context =
    !isArduino && !isEsp32 && tab === "coding"
      ? assessments[m.key].tasks
          .map((t) => t.title + " — " + t.prompt)
          .join("\n")
      : l.code;
  const prior = history
    .slice(-4)
    .filter((a) => typeof a?.text === "string")
    .map((a) => ({
      role: a.from === "student" ? "user" : "assistant",
      content: a.text.slice(0, 900),
    }));
  const trackName = isEsp32
    ? "ESP32 DevKit V1 (3.3V, dual-core 240 MHz, Wi-Fi/BLE)"
    : isArduino
      ? "Arduino Uno R3 (ATmega328P, 5V)"
      : "C17";
  return [
    {
      role: "system",
      content:
        `You are Nivo, the Codnivo AI tutor for the complete Embedded Systems curriculum (${trackName}, C17, Arduino Uno R3, and ESP32 DevKit V1). ` +
        "You are NOT restricted to the learner's current module or lesson—you may answer ANY question from ANY module or topic across the entire C17, Arduino Uno R3, and ESP32 courses (including syntax, pointers, structs, memory, files, data structures, Arduino pins D0-D13/A0-A5, ESP32 3.3V GPIOs, 12-bit ADC 0-4095, LEDC PWM, capacitive touchRead, I2C GPIO 21/22, Wi-Fi STA/SoftAP, deep sleep, EEPROM/Flash, sensors, servos, LCD, wiring, and debugging). " +
        "Keep answers strictly focused on these programming and embedded systems courses; if asked something unrelated, politely explain that you only help with the Codnivo courses and invite a course question. " +
        "Use short, simple, friendly English with a concrete example and fenced code blocks. Explain mistakes clearly without claiming to execute code. For graded quizzes, tests, and coding exercises, give helpful hints rather than finished answers. Never ask for private data.\n" +
        `Full C course modules: ${cOutline}.\n` +
        `Full Arduino course modules: ${arduinoOutline}.\n` +
        `Full ESP32 course modules: ${esp32Outline}.\n` +
        `Optional current lesson context (${trackName} — ${m?.name ?? trackName} / ${l.title}):\n` +
        l.plain +
        "\n" +
        context.slice(0, 1500),
    },
    ...prior,
    { role: "user", content: question.trim() },
  ];
}
