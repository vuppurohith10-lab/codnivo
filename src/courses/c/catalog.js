import { systems } from "./systems.js";
import { capstone } from "./capstone.js";
import { cProjects } from "./c-projects.js";
import { lessons as first, source, setups } from "./course.js";
import { advanced } from "./advanced.js";

// Keep the original numeric keys for drafts, bookmarks and submitted assessments.
// A group starts with the teaching example. Other entries are alternate examples.
export const stages = [
  ["First steps", "Write a program, read input and make decisions."],
  ["Program logic", "Repeat tasks, write functions and handle arrays."],
  ["Working with data", "Process text, use bits and organize larger programs."],
  ["Memory & files", "Work with addresses, records and dynamic storage."],
  ["Applied C", "Build data structures and test an inventory manager."],
  ["Beyond C", "Compare C with C++, object-oriented programming and Python."],
];
const plan = [
  [
    11,
    "Your first program",
    [[0, 70], 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, [11, 79], 58, 184, 78],
  ],
  [
    17,
    "Variables & input",
    [[12, 57], 100, 103, 101, 13, [14, 104], 95, [15, 59], 16],
  ],
  [20, "Everyday math", [80, 102, 18, 19, 20]],
  [
    27,
    "Making decisions",
    [
      [21, 119],
      113,
      [27, 105],
      117,
      25,
      22,
      [23, 114],
      [24, 115],
      26,
      [45, 110],
    ],
  ],
  [
    39,
    "Loops & repetition",
    [107, [32, 122], [33, 64, 81], [34, 124, 125], 35, 36, [37, 67], 38, 39],
  ],
  [126, "Control flow patterns", [120, 121, 123, 116, 126]],
  [31, "Functions & scope", [[28, 128, 89], 29, 31, [30, 132], 130, 135]],
  [
    44,
    "Arrays & strings",
    [40, 41, [42, 146], 72, 71, 75, 76, 43, [112, 118], 44],
  ],
  [69, "Input & validation", [[68, 90], 60, 61, 62, 65, 66, 17, 69]],
  [93, "Text processing", [73, 74, 91, 77, 83, 84, 85, 86, 87, 88, 93]],
  [111, "Types, bits & precision", [[94, 99], 106, 185, 111, 109, 96, 98, 97, 108]],
  [
    138,
    "Program structure",
    [127, 129, 136, [131, 92], 133, 134, 82, 187, 188, 138, 137],
  ],
  [52, "Pointers & file I/O", [[50, 140], 186, 51, [52, 63]]],
  [
    150,
    "Pointers in depth",
    [139, 141, 142, 143, 144, 147, 145, 148, 149, 150, 193],
  ],
  [49, "Structs & enums", [[46, 158], 47, [48, 151], 152, [49, 154], 189, 192]],
  [56, "Dynamic memory & time", [53, 54, 55, 194, 56]],
  [159, "Linked records", [153, 155, 156, 157, 159, 190, 191]],
  [167, "Trees & hash tables", [163, 164, 165, 166, 167]],
  [177, "Testing & capstone", [173, 174, 175, 195, 176, 177]],
  [183, "Classic C projects", [178, 179, 180, 181, 182, 183]],
  [
    172,
    "Beyond C: C++, OOP & Python",
    [161, 160, 162, 169, 168, 170, 171, 172],
  ],
];
const names = {
  65: "Compare two fares",
  66: "Find the lowest reading",
  67: "Practice guessing with a loop",
  78: "Where C came from",
  88: "Count digits with an array",
  91: "Copy a character array",
  97: "Bytes and memory addresses",
  112: "Filter orders in a loop",
  126: "Cleanup with labels",
  139: "Array addresses",
  161: "From C to C++",
  58: "Print text and numbers",
  80: "Convert temperatures with decimals",
  83: "Replace characters in a stream",
  84: "Copy input to output",
  152: "Initialize and update a struct",
  57: "Declaring a count",
  69: "Group booking recap",
  70: "Learning by example",

  92: "External variables",
  93: "Count digits in text",
  99: "Mixed number types",

  114: "Choosing a branch",
  127: "Organizing a program",
  168: "Sharing data with a function",
  169: "Grouping statements in C and Python",
};
const goals = [
  "Print a ticket, then check whether the output reached its destination.",
  "Read quantities and calculate a shopping bill.",
  "Use decimals and math functions to price tiles and mats.",
  "Choose the right price or delivery fee with conditions.",
  "Count repeated actions and add daily savings.",
  "Handle ranges, count digits and exit loops safely.",
  "Split a task into functions with clear inputs and results.",
  "Store readings and count the characters in a name.",
  "Read a full line safely and compare entered values.",
  "Count words and reverse a label without losing its terminator.",
  "Choose a number type and inspect individual bits.",
  "Follow a C program from macro expansion to linking across files.",
  "Change a value through its address and save a receipt.",
  "Use pointers to swap values and move through an array.",
  "Group related data and track the status of an order.",
  "Manage a changing list of scores and format a clock.",
  "Link records, traverse variadic arguments and use typed callbacks.",
  "Compare C lookup strategies, iterators and binary search trees.",
  "Validate input and test a stock manager when an order is rejected.",
  "Build classic programs covering escape sequences, math, strings, sorting and games.",
  "See how C concepts evolve in C++, object-oriented design and Python.",
];
const original = [...first, ...advanced, ...capstone, ...cProjects, ...systems];
export const lessons = original.map((l) => ({
  ...l,
  title: names[l.id] ?? l.title.replace(/^\d+\.\d+ /, ""),
}));
lessons[11].plain =
  "Start with main. The braces hold the steps to run. The line at the top includes stdio.h, which declares printf. Each \\n inside the quotes starts a new line, so the route and fare print separately. The semicolon ends each instruction. Returning 0 tells the system the program finished successfully.";
lessons[11].body = "This first example assumes the terminal accepts its output. Running it successfully does not prove every write succeeded. The error paths lesson shows how to check both the write and the final flush.";
lessons[58].plain =
  "An order screen needs a message and a changing counter number. puts prints one line and moves to the next. In printf, %d marks the spot for a whole number. Replace 3 with another counter number and predict what appears.";
lessons[78].title = "A short history of C";
lessons[78].plain =
  "Dennis Ritchie developed C at Bell Labs in the early 1970s. Brian Kernighan and Dennis Ritchie wrote The C Programming Language in 1978. Its initials, K&R, come from their last names. Print a library label for the book with one line of C.";
lessons[78].code =
  '#include <stdio.h>\n\nint main(void) {\n    puts("The C Programming Language (1978)");\n    return 0;\n}';
lessons[78].keywords = {
  "K&R": "Kernighan and Ritchie, authors of a classic C book.",
  puts: "Prints a message and moves to the next line.",
  string: "Text enclosed in double quotes.",
};
lessons[78].exercise = "Print the two authors on a second line.";
lessons[78].reference = [
  "Bell Labs · History of C",
  "https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html",
];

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
  return {
    key,
    name,
    items,
    goal: goals[index],
    stage: key === 172 ? 5 : Math.min(4, Math.floor(index / 4)),
  };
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
  const p = progress && typeof progress === "object" ? { ...progress } : {};
  if (!Number.isInteger(p.current) || !lessons[p.current]) p.current = 0;
  if (p.review) {
    const old = modules.find((m) => m.key === p.current);
    if (old) p.current = old.items.at(-1).id;
    p.tab = "quiz";
  }
  p.tab = ["lesson", "notes", "quiz", "coding"].includes(p.tab)
    ? p.tab
    : "lesson";
  p.done = [
    ...new Set(
      (Array.isArray(p.done) ? p.done : [])
        .filter((id) => Number.isInteger(id) && lessons[id])
        .map((id) => lessons[id].primary),
    ),
  ];
  p.saved = [
    ...new Set(
      (Array.isArray(p.saved) ? p.saved : []).filter(
        (id) => Number.isInteger(id) && lessons[id],
      ),
    ),
  ];
  if (!p.grades || typeof p.grades !== "object" || Array.isArray(p.grades))
    p.grades = {};
  delete p.resume;
  delete p.review;
  return p;
}
