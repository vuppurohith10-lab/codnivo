// Complete Beginner-to-Advanced Python 3 Course (77 lessons, 15 modules, 7 stages, 20 projects).
import { pythonLessonsA } from "./python-lessons-a.js";
import { pythonLessonsB } from "./python-lessons-b.js";

export const pythonStages = [
  ["Python fundamentals", "Run your first script, store data, cast types, and read input."],
  ["Decisions, strings & loops", "Branch with if/elif/else, format text, and repeat work cleanly."],
  ["Collections & games", "Master lists, sets, tuples, dicts, and build interactive games."],
  ["Functions, modules & mini-apps", "Structure code with functions, comprehensions, match-case & 4 apps."],
  ["Object-oriented Python", "Build classes, inheritance, polymorphism, magic methods & decorators."],
  ["Files, time, threads & APIs", "Handle errors, virtual files, dates, concurrency & mock API calls."],
  ["PyQt5 GUIs & capstones", "Create styled desktop windows, a clock, stopwatch & weather app."],
];

export const pythonLessons = [...pythonLessonsA, ...pythonLessonsB];

const moduleDefs = [
  {
    name: "Getting started & variables",
    goal: "Run print(), declare variables, cast types, read input & do math.",
    stage: 0,
    ids: [0, 1, 2, 3, 4, 5],
  },
  {
    name: "Conditionals & calculators",
    goal: "Use if/elif/else, logical operators, and build 3 converter apps.",
    stage: 1,
    ids: [6, 7, 8, 9, 10, 11],
  },
  {
    name: "Strings & formatting",
    goal: "Clean text, slice sequences, and polish numbers with f-strings.",
    stage: 1,
    ids: [12, 13, 14],
  },
  {
    name: "Loops & timers",
    goal: "Master while, for, nested loops, compound interest & countdowns.",
    stage: 1,
    ids: [15, 16, 17, 18, 19],
  },
  {
    name: "Lists, sets, tuples & dicts",
    goal: "Pick the right collection for carts, grids, quizzes & menus.",
    stage: 2,
    ids: [20, 21, 22, 23, 24, 25],
  },
  {
    name: "Random numbers & games",
    goal: "Build guessing, rock-paper-scissors, and ASCII dice games.",
    stage: 2,
    ids: [26, 27, 28, 29],
  },
  {
    name: "Functions & arguments",
    goal: "Write reusable functions with defaults, keywords, *args & **kwargs.",
    stage: 3,
    ids: [30, 31, 32, 33],
  },
  {
    name: "Pythonic tools & modules",
    goal: "Use iterables, membership, comprehensions, match-case & scopes.",
    stage: 3,
    ids: [34, 35, 36, 37, 38, 39, 40],
  },
  {
    name: "Console capstone apps",
    goal: "Build banking, slot machine, cipher, and hangman programs.",
    stage: 3,
    ids: [41, 42, 43, 44],
  },
  {
    name: "Classes & inheritance",
    goal: "Model real objects with OOP, inheritance, super() & polymorphism.",
    stage: 4,
    ids: [45, 46, 47, 48, 49, 50, 51],
  },
  {
    name: "Methods, properties & decorators",
    goal: "Add @staticmethod, @classmethod, magic methods, @property & wrappers.",
    stage: 4,
    ids: [52, 53, 54, 55, 56],
  },
  {
    name: "Exceptions & file I/O",
    goal: "Catch errors cleanly and read/write files with context managers.",
    stage: 5,
    ids: [57, 58, 59, 60],
  },
  {
    name: "Dates, concurrency & APIs",
    goal: "Schedule alarms, run threads, and fetch JSON API data.",
    stage: 5,
    ids: [61, 62, 63, 64],
  },
  {
    name: "PyQt5 GUI widgets & styling",
    goal: "Build windows, labels, images, layouts, buttons, inputs & QSS.",
    stage: 6,
    ids: [65, 66, 67, 68, 69, 70, 71, 72, 73],
  },
  {
    name: "PyQt5 capstone apps",
    goal: "Ship a live Digital Clock, Stopwatch, and Weather API App.",
    stage: 6,
    ids: [74, 75, 76],
  },
];

export const pythonModules = moduleDefs.map((mod, index) => ({
  ...mod,
  index,
  items: mod.ids.map((id) => pythonLessons[id]),
}));

export const pythonProjectsCount = pythonLessons.filter((l) => l.project).length;
