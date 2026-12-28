import { core, modules, lessons as cLessons } from "../courses/c/catalog.js";
import { questions } from "../courses/c/practice.js";
import { assessments } from "../courses/c/assessments.js";
import { pythonLessons } from "../courses/python/python-course.js";
import { arduinoLessons } from "../courses/arduino/arduino-course.js";
import { esp32Lessons } from "../courses/esp32/esp32-course.js";
import { picoLessons } from "../courses/pico/pico-course.js";
import { rpiLessons } from "../courses/rpi/rpi-course.js";
import { gitLessons } from "../courses/git/git-course.js";
import { javaLessons } from "../courses/java/java-course.js";
import { stm32Lessons } from "../courses/stm32/stm32-course.js";

export const tracks = [
  ["c", "C Programming", core],
  ["python", "Python 3", pythonLessons],
  ["java", "Java", javaLessons],
  ["git", "Git & GitHub", gitLessons],
  ["arduino", "Arduino Uno R3", arduinoLessons],
  ["esp32", "ESP32", esp32Lessons],
  ["pico", "Raspberry Pi Pico", picoLessons],
  ["stm32", "STM32 Nucleo", stm32Lessons],
  ["rpi", "Raspberry Pi 4", rpiLessons],
];

export const paths = [
  {
    id: "display",
    title: "Build a sensor display",
    goal: "Read an analog signal, scale it and draw it on a TFT display.",
    steps: [
      "arduino:0",
      "arduino:7",
      "arduino:8",
      "arduino:17",
      "rpi:18",
      "rpi:20",
    ],
  },
  {
    id: "code",
    title: "Programming foundations",
    goal: "Compare C and Python, from your first output to an interactive calculator.",
    steps: [
      "c:11",
      "c:12",
      "c:15",
      "c:14",
      "python:1",
      "python:3",
      "python:6",
      "python:7",
    ],
  },
  {
    id: "iot",
    title: "ESP32 connected devices",
    goal: "Combine sensor readings, timed updates and Wi-Fi in a smart hub.",
    steps: [
      "esp32:0",
      "esp32:1",
      "esp32:4",
      "esp32:10",
      "esp32:13",
      "esp32:17",
      "esp32:19",
    ],
  },
  {
    id: "pico",
    title: "Pico desk monitor",
    goal: "Turn raw measurements into a desk display with visual and sound alerts.",
    steps: [
      "pico:0",
      "pico:4",
      "pico:5",
      "pico:7",
      "pico:8",
      "pico:9",
      "pico:19",
    ],
  },
  {
    id: "vision",
    title: "Python to computer vision",
    goal: "Use loops and functions, then process camera images on a Raspberry Pi.",
    steps: [
      "python:0",
      "python:15",
      "python:17",
      "python:30",
      "rpi:0",
      "rpi:21",
      "rpi:22",
    ],
  },
];

export function catalog(progress) {
  const rows = [];
  const bank = [];
  for (const [track, name, lessons] of tracks) {
    const p = progress[track] || {};
    const done = new Set(Array.isArray(p.done) ? p.done : []);
    const saved = new Set(Array.isArray(p.saved) ? p.saved : []);
    for (const lesson of lessons) {
      const { title, id } = lesson;
      const row = {
        key: track + ":" + id,
        track,
        name,
        title,
        id,
        module: lesson.module,
        done: done.has(id),
        saved: saved.has(id),
        current: p.current === id,
        search: [name, title, ...Object.keys(lesson.keywords || {})]
          .join(" ")
          .toLowerCase(),
      };
      rows.push(row);
      if (track === "c") continue;
      const [question, answer, b, c, why] = lesson.q;
      const choice = p.answers?.[id];
      bank.push({
        id: row.key,
        row,
        question,
        answer,
        options: [answer, b, c],
        why,
        missed: choice != null && choice !== answer,
        studied: row.done || choice != null,
        current: row.current,
      });
    }
    if (track !== "c") continue;
    for (const [i, mod] of modules.entries()) {
      const lessonsInModule = rows.filter(
        (r) => r.track === "c" && r.module === i,
      );
      assessments[mod.key].quiz.forEach((quiz, index) => {
        const choice = p.grades?.[mod.key]?.answers?.[index];
        const source = questions.findIndex(
          (q) => q?.question === quiz.question,
        );
        const row =
          lessonsInModule.find((r) => r.id === cLessons[source]?.primary) ??
          lessonsInModule.find((r) => r.current) ??
          lessonsInModule[0];
        bank.push({
          ...quiz,
          row,
          id: "c:" + mod.key + ":" + index,
          topic: mod.name,
          missed: choice != null && quiz.options[choice] !== quiz.answer,
          studied: lessonsInModule.some((r) => r.done) || choice != null,
          current: row.current,
        });
      });
    }
  }
  return { rows, bank };
}

export function filterLessons(rows, track, status, query) {
  const terms = query.trim().toLowerCase().split(/\s+/);
  return rows.filter(
    (row) =>
      (!track || row.track === track) &&
      (status === "all" ||
        (status === "remaining" ? !row.done : row[status])) &&
      terms.every((term) => row.search.includes(term)),
  );
}
