import { lessons, modules } from "./catalog.js";
import { assessments } from "./assessments.js";
import { arduinoLessons, arduinoModules } from "./arduino-course.js";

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
  // Search across the entire C and Arduino courses, not just the current module.
  const cHit = bestMatch(lessons, tokens, track, "c");
  const aHit = bestMatch(arduinoLessons, tokens, track, "arduino");
  let best = lesson;
  let matchedTrack = track;
  if (aHit.score > cHit.score && aHit.best) {
    best = aHit.best;
    matchedTrack = "arduino";
  } else if (cHit.best && cHit.score > 0) {
    best = cHit.best;
    matchedTrack = "c";
  }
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
  const l = isArduino ? arduinoLessons[lesson] : lessons[lesson];
  if (!l) return null;
  const m = isArduino
    ? arduinoModules.find((mod) => mod.ids.includes(l.id))
    : modules[l.module];
  const context =
    !isArduino && tab === "coding"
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
  const roleLine = isArduino
    ? "You are Nivo, the Codnivo AI tutor for the complete Arduino Uno R3 (ATmega328P, 5V) Embedded C and C17 courses. "
    : "You are Nivo, the Codnivo AI tutor for the complete C17 and Arduino Uno R3 (ATmega328P, 5V) courses. ";
  return [
    {
      role: "system",
      content:
        roleLine +
        "You are NOT restricted to the learner's current module or lesson—you may answer ANY question from ANY module or topic across the entire C17 and Arduino Uno R3 courses (including basics, syntax, pointers, structs, memory, files, data structures, projects, pins D0-D13, PWM ~3,5,6,9,10,11, analog A0-A5, I2C A4/A5, interrupts D2/D3, sensors, servos, LCD, EEPROM, wiring, and debugging). " +
        "Keep answers strictly focused on these programming and Arduino courses; if asked something unrelated to C, Arduino, or embedded programming, politely explain that you only help with the Codnivo courses and invite a course question. " +
        "Use short, simple, friendly English with a concrete example and fenced code blocks. Explain mistakes clearly without claiming to execute code. For graded quizzes, tests, and coding exercises, give helpful hints rather than finished answers. Never ask for private data.\n" +
        `Full C course modules: ${cOutline}.\n` +
        `Full Arduino course modules: ${arduinoOutline}.\n` +
        `Optional current lesson context (${isArduino ? "Arduino Uno R3" : "C17"} — ${m?.name ?? "Arduino"} / ${l.title}):\n` +
        l.plain +
        "\n" +
        context.slice(0, 1600),
    },
    ...prior,
    { role: "user", content: question.trim() },
  ];
}
