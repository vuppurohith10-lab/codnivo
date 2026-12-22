import { lessons as first, source, setups } from "./course.js";
import { advanced } from "./advanced.js";

// Keep the original numeric keys for drafts, bookmarks and submitted assessments.
// A group starts with the teaching example. Other entries are alternate examples.
const plan = [
  [
    11,
    "Getting started",
    [[0, 70], 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, [11, 79], 58, 78],
  ],
  [
    17,
    "Variables & operators",
    [[12, 57], 100, 103, 13, [14, 104], [15, 59], 16],
  ],
  [
    111,
    "Types & expressions",
    [[94, 99], 96, 97, 98, 101, 102, 95, 106, 107, 108, 109, 111],
  ],
  [20, "Math & calculations", [80, 18, 19, 20]],
  [
    27,
    "Decisions & logic",
    [[21, 119], [27, 105], 22, [23, 114], 25, [24, 115], 26, [45, 110]],
  ],
  [
    39,
    "Loops & projects",
    [[32, 122], [33, 64, 81], [34, 124, 125], 35, 36, [37, 67], 38, 39],
  ],
  [126, "Control flow", [[112, 118], 113, 117, 120, 121, 123, 116, 126]],
  [31, "Functions & scope", [[28, 128, 89], 29, [30, 132], 31, [68, 90]]],
  [
    138,
    "Building programs",
    [127, 129, 130, [131, 92], 133, 134, 135, 136, 137, 82, 138],
  ],
  [44, "Arrays & strings", [40, 41, [42, 146], 71, 72, 75, 76, 43, 44]],
  [69, "Input & comparisons", [60, 61, 62, 17, 65, 66, 69]],
  [93, "Text processing", [73, 74, 77, 83, 84, 85, 86, 87, 88, 91, 93]],
  [49, "Custom types", [[46, 158], 47, [48, 151], [49, 154]]],
  [52, "Pointers & files", [[50, 140], 51, [52, 63]]],
  [
    150,
    "Working with pointers",
    [139, 141, 142, 143, 144, 145, 147, 148, 149, 150],
  ],
  [56, "Dynamic memory & time", [53, 54, 55, 56]],
  [159, "Structures & records", [152, 153, 155, 156, 157, 159]],
  [167, "Objects & data structures", [160, 161, 162, 163, 164, 165, 166, 167]],
  [172, "C and Python collections", [168, 169, 170, 171, 172]],
];
const names = {
  57: "Declaring a count",
  69: "Group booking recap",
  70: "Learning by example",
  78: "Origins of C",
  92: "External variables",
  93: "Count digits in text",
  99: "Mixed number types",
  112: "Following a decision",
  114: "Choosing a branch",
  127: "Organizing a program",
  168: "Sharing data with a function",
  169: "Grouping statements in C and Python",
};
const original = [...first, ...advanced];
export const lessons = original.map((l) => ({
  ...l,
  title: names[l.id] ?? l.title.replace(/^\d+\.\d+ /, ""),
}));
const seen = new Set();
export const modules = plan.map(([key, name, groups], index) => {
  const items = groups.map((group) => {
    const ids = Array.isArray(group) ? group : [group];
    for (const id of ids) {
      if (seen.has(id)) throw Error("Duplicate topic " + id);
      seen.add(id);
      Object.assign(lessons[id], {
        module: index,
        primary: ids[0],
        examples: ids,
      });
    }
    return lessons[ids[0]];
  });
  return { key, name, items };
});
if (seen.size !== lessons.length)
  throw Error(
    "Missing examples " +
      lessons.filter((l) => !seen.has(l.id)).map((l) => l.id),
  );
export const core = modules
  .flatMap((m) => m.items)
  .filter((l) => l.id === 0 || l.id > 10);
export function sequence(platform) {
  return [0, ...setups[platform], ...core.slice(1).map((l) => l.id)];
}
export function lessonLabel(id) {
  const l = lessons[id];
  const index = core.findIndex((item) => item.id === l.primary);
  return index < 0
    ? "Setup guide"
    : "Lesson " + String(index + 1).padStart(2, "0");
}
export function reference(id) {
  return lessons[id].reference ?? source(id);
}
export function normalize(progress) {
  const p = { ...progress };
  if (p.review) {
    const old = modules.find((m) => m.key === p.current);
    if (old) p.current = old.items.at(-1).id;
    p.tab = "quiz";
  }
  p.tab = p.tab === "quiz" || p.tab === "coding" ? p.tab : "lesson";
  p.done = [...new Set(p.done.map((id) => lessons[id].primary))];
  delete p.resume;
  delete p.review;
  return p;
}
