import {systems} from "../courses/c/systems.js";
import { core, modules, lessons as cLessons } from "../courses/c/catalog.js";
import { questions } from "../courses/c/practice.js";
import { assessments } from "../courses/c/assessments.js";
import { pythonLessons, pythonModules } from "../courses/python/python-course.js";
import { arduinoLessons, arduinoModules } from "../courses/arduino/arduino-course.js";
import { esp32Lessons, esp32Modules } from "../courses/esp32/esp32-course.js";
import { picoLessons, picoModules } from "../courses/pico/pico-course.js";
import { rpiLessons, rpiModules } from "../courses/rpi/rpi-course.js";
import { gitLessons, gitModules } from "../courses/git/git-course.js";
import { javaLessons, javaModules } from "../courses/java/java-course.js";
import { stm32Lessons, stm32Modules } from "../courses/stm32/stm32-course.js";
import { osSequence, osModules } from "../courses/os/os-course.js";

export const tracks = [
  ["c", "C Programming", core, modules],
  ["python", "Python 3", pythonLessons, pythonModules],
  ["java", "Java", javaLessons, javaModules],
  ["git", "Git & GitHub", gitLessons, gitModules],
  ["arduino", "Arduino Uno R3", arduinoLessons, arduinoModules],
  ["esp32", "ESP32", esp32Lessons, esp32Modules],
  ["pico", "Raspberry Pi Pico", picoLessons, picoModules],
  ["stm32", "STM32 Nucleo", stm32Lessons, stm32Modules],
  ["rpi", "Raspberry Pi 4", rpiLessons, rpiModules],
  ["os", "Operating Systems", osSequence, osModules],
];

export const paths = [
  {
    id: "nucleo",
    title: "STM32 smart monitor",
    goal: "Read a dial, display a sensor value and trigger an alarm on the Nucleo.",
    steps: [0, 1, 3, 4, 6, 9, 10, 11, 12, 15, 16, 19].map(id => "stm32:" + id),
  },
  {
    id: "collaboration",
    title: "First GitHub contribution",
    goal: "Commit locally, review a diff, merge a branch and prepare a pull request.",
    steps: [1, 2, 4, 7, 10, 11, 14, 20, 21, 22, 23, 25, 26, 27, 33].map(id => "git:" + id),
  },
  {
    id: "java",
    title: "Java from input to objects",
    goal: "Start with Scanner, write methods and model a small program with classes.",
    steps: [0, 1, 2, 4, 6, 18, 22, 25, 30, 38, 39, 43, 51, 55, 56].map(id => "java:" + id),
  },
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
    id: "systems",
    title: "C from first program to systems",
    goal: "Check input and output, design a typed API, then test memory and concurrency boundaries.",
    steps: [0,11,184,12,13,15,21,32,28,40,62,173,101,185,82,187,188,50,186,51,52,150,193,48,189,192,53,55,194,190,191,195,177].map(id => "c:" + id),
  },
  {
    id: "embedded",
    title: "Embedded systems · GPIO to Linux",
    goal: "Build a sensor monitor in stages. Open Notes for experiments with bits, timing, interrupts, Linux and image builds.",
    steps: [
      "c:0", "c:12", "c:21", "c:40", "c:94",
      "arduino:0", "arduino:3", "arduino:6", "arduino:23",
      "esp32:0", "esp32:4", "esp32:13", "esp32:17",
      "c:139", "c:46", "c:153", "pico:0", "pico:4", "pico:23",
      "stm32:0", "stm32:4", "stm32:6", "stm32:15", "stm32:17", "stm32:19",
      "rpi:0", "rpi:7", "rpi:10", "rpi:12", "rpi:18", "rpi:21", "rpi:25",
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
  {
    id: "os",
    title: "Operating systems and embedded Linux",
    goal: "Trace a system call, inspect Linux processes and build a Bash event logger.",
    steps: osSequence.map(l => "os:" + l.id),
  },
];

export function catalog(progress) {
  const rows = [];
  const bank = [];
  for (const [track, name, lessons, trackModules] of tracks) {
    const moduleById = new Map();
    trackModules.forEach((mod, index) => {
      for (const id of mod.ids || []) moduleById.set(id, index);
    });
    const p = progress[track] || {};
    const done = new Set(Array.isArray(p.done) ? p.done : []);
    const saved = new Set(Array.isArray(p.saved) ? p.saved : []);
    for (const lesson of lessons) {
      const { title, id } = lesson;
      const module = track === "c" ? lesson.module : moduleById.get(id);
      const topic = trackModules[module]?.name;
      const row = {
        key: track + ":" + id,
        track,
        name,
        title,
        id,
        module,
        topic,
        done: done.has(id),
        saved: saved.has(id),
        current: p.current === id,
        search: [name, title, topic, ...Object.keys(lesson.keywords || {})]
          .join(" ")
          .toLowerCase(),
      };
      rows.push(row);
      if (track === "c") {
        if (systems.some(s => s.id === id)) {
          bank.push({ ...questions[id], id: "c:systems:"+id, row,
            studied: row.done, current: row.current, missed: false });
        }
        continue;
      }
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

const TRACK_ALIASES = { python3: "python", rpi: "rpi", os: "os" };

export function filterLessons(rows, track, status, query) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return rows.filter(
    (row) =>
      (!track || row.track === track) &&
      (status === "all" ||
        (status === "remaining" ? !row.done : row[status])) &&
      terms.every((term) => {
        const aliasTrack = Object.hasOwn(TRACK_ALIASES, term) ? TRACK_ALIASES[term] : null;
        return aliasTrack ? row.track === aliasTrack : row.search.includes(term);
      }),
  );
}
