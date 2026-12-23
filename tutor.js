import { lessons, modules } from "./catalog.js";
import { assessments } from "./assessments.js";
import { arduinoLessons, arduinoModules } from "./arduino-course.js";

export function studyNotes(lesson, question, track = "c") {
  const pool = track === "arduino" ? arduinoLessons : lessons;
  const tokens = question.toLowerCase().match(/[a-z0-9_]+/g) || [];
  let best = lesson,
    score = 0;
  for (const l of pool) {
    const title = l.title.toLowerCase().match(/[a-z0-9_]+/g) || [];
    const keywords = Object.keys(l.keywords).map((k) => k.toLowerCase());
    const count = tokens
      .filter(
        (t) =>
          t.length > 2 &&
          ![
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
          ].includes(t),
      )
      .reduce(
        (n, t) =>
          n +
          (title.includes(t) || title.includes(t + "s")
            ? 3
            : keywords.includes(t)
              ? 2
              : 0),
        0,
      );
    if (count > score) {
      score = count;
      best = l;
    }
  }
  const terms = Object.entries(best.keywords)
    .map(([k, v]) => k + " — " + v)
    .join("\n");
  return {
    id: best.id,
    title: best.title,
    text: /keyword|terms|define/.test(question.toLowerCase())
      ? terms
      : best.plain + "\n\n" + best.example + "\n" + best.code,
  };
}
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
    ? "You are Nivo, the Codnivo Arduino Uno R3 (ATmega328P, 5V) and embedded C tutor. Explain wiring, pins (D0-D13, PWM ~3,5,6,9,10,11, A0-A5, I2C A4/A5, interrupts D2/D3) and code in short simple English under 140 words with a concrete example. "
    : "You are Nivo, the Codnivo C17 tutor. ";
  return [
    {
      role: "system",
      content:
        roleLine +
        "Answer only questions about learning programming and this course. Use short simple English in under 140 words, with a concrete example. Use plain text and fenced code blocks. Explain mistakes without claiming to execute code. For tests, quizzes and exercises give hints, not finished answers. Do not ask for private data. Course context follows.\n" +
        (m?.name ?? "Arduino") +
        " / " +
        l.title +
        "\n" +
        l.plain +
        "\n" +
        context.slice(0, 2000),
    },
    ...prior,
    { role: "user", content: question.trim() },
  ];
}
