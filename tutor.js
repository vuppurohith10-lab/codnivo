import { lessons, modules } from "./catalog.js";
import { assessments } from "./assessments.js";

export function studyNotes(lesson, question) {
  const tokens = question.toLowerCase().match(/[a-z0-9_]+/g) || [];
  let best = lesson,
    score = 0;
  for (const l of lessons) {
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
export function promptFor({ lesson, tab, question, history = [] }) {
  const l = lessons[lesson];
  if (
    !Number.isInteger(lesson) ||
    !l ||
    typeof question !== "string" ||
    !question.trim() ||
    question.length > 900 ||
    !Array.isArray(history)
  )
    return null;
  const m = modules[l.module];
  const context =
    tab === "coding"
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
  return [
    {
      role: "system",
      content:
        "You are Nivo, the Codnivo C17 tutor. Answer only questions about learning programming and this course. Use short simple English in under 140 words, with a concrete example. Use plain text and fenced C code blocks. Explain mistakes without claiming to execute code. For tests, quizzes and exercises give hints, not finished answers. Do not ask for private data. Course context follows.\n" +
        m.name +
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
