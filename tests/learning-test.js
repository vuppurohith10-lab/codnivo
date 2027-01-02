import assert from "node:assert/strict";
import {
  catalog,
  filterLessons,
  paths,
  tracks,
} from "../src/data/learning-catalog.js";
import {
  updateStudy,
  weekStats,
  practiceQueue,
  dueCount,
  dayNumber,
} from "../src/data/study.js";

const { rows, bank } = catalog({
  python: {
    current: 3,
    done: [0, 1, 1, -1],
    saved: [1],
    answers: { 0: "wrong" },
  },
});
assert.equal(rows.length, 557);
assert.equal(paths.length, 11);
assert.equal(tracks.length, 10);
for (const row of rows) assert.ok(row.topic && Number.isInteger(row.module), row.key);
assert.equal(bank.length, 496);
assert.equal(new Set(bank.map((q) => q.id)).size, bank.length);
for (const [id] of tracks)
  assert.ok(bank.filter((q) => q.row.track === id).length >= 5);
for (const question of bank) {
  assert.ok(question.question && question.why && question.row);
  assert.ok(question.options.includes(question.answer));
  assert.equal(new Set(question.options).size, question.options.length);
}
for (const path of paths) {
  assert.equal(new Set(path.steps).size, path.steps.length);
  for (const step of path.steps)
    assert.ok(
      rows.some((row) => row.key === step),
      step,
    );
}
assert.equal(filterLessons(rows, "python", "done", "").length, 2);
assert.equal(
  filterLessons(rows, "", "saved", "variables Python")[0].key,
  "python:1",
);
assert.ok(
  filterLessons(rows, "rpi", "remaining", "TFT").some((row) => row.id === 20),
);
// Course alias tokens match their exact track without substring noise
assert.deepEqual(
  filterLessons(rows, "", "all", "python3").map((r) => r.key),
  filterLessons(rows, "python", "all", "").map((r) => r.key),
);
assert.deepEqual(
  filterLessons(rows, "", "all", "rpi").map((r) => r.key),
  filterLessons(rows, "rpi", "all", "").map((r) => r.key),
);
assert.deepEqual(
  filterLessons(rows, "", "all", "os").map((r) => r.key),
  filterLessons(rows, "os", "all", "").map((r) => r.key),
);
const osPaging = filterLessons(rows, "", "all", "os paging");
assert.ok(osPaging.length > 0 && osPaging.every((r) => r.track === "os"));
assert.equal(filterLessons(rows, "python", "saved", "python3").length, 1);
assert.equal(
  filterLessons(rows, "python", "remaining", "python3").length,
  filterLessons(rows, "python", "remaining", "").length,
);
assert.equal(filterLessons(rows, "python", "all", "os").length, 0);
assert.equal(filterLessons(rows, "python", "all", "").length, filterLessons(rows, "python", "all", "   ").length);

const monday = dayNumber(new Date(2026, 11, 28, 1));
const base = { days: [monday - 1], goal: 2, reviews: {} };
assert.equal(weekStats(base, monday).count, 0);
assert.equal(weekStats(base, monday).streak, 1);
assert.equal(weekStats(base, monday + 1).streak, 0);
assert.equal(practiceQueue(bank, {}, monday)[0].item.id, "python:0");
const first = updateStudy(base, { "python:0": true, "pico:2": false }, monday);
const again = updateStudy(first, { "python:0": true }, monday);
assert.equal(again.reviews["python:0"].due, monday + 1);
assert.equal(weekStats(again, monday).count, 1);
assert.equal(weekStats(again, monday).streak, 2);
assert.equal(practiceQueue(bank, again.reviews, monday)[0].item.id, "pico:2");
for (const day of [monday, monday + 7])
  assert.equal(dueCount(bank, again.reviews, day),
    practiceQueue(bank, again.reviews, day).filter(q => q.rank < 2).length);
const next = updateStudy(
  again,
  { "python:0": true, "pico:2": true },
  monday + 1,
);
assert.equal(next.reviews["python:0"].due, monday + 4);
assert.equal(next.reviews["pico:2"].due, monday + 2);
assert.equal(weekStats(next, monday + 1).reached, true);
assert.equal(weekStats(next, monday + 7).count, 0);
console.log(
  `All ${rows.length} catalog entries, ${bank.length} practice questions, ${paths.length} paths, local-week boundaries and review intervals passed.`,
);
