import assert from "node:assert/strict";
import { createCompiler } from "@live-codes/clang-wasm";
import { tracks } from "../src/data/learning-catalog.js";
import * as notes from "../src/data/technical-notes.js";
import { studyNotes, prepareTutor } from "../src/ai/tutor.js";
import { investigations } from "../src/data/module-checks.js";
import { lessons } from "../src/courses/c/catalog.js";
import {
  buildSandboxProject,
  detectProjectRequest,
} from "../src/ai/project-builder.js";
import { createArduinoRuntime } from "../src/simulators/hardware/arduino-sim.js";
import { runPython } from "../src/courses/python/python-sim.js";
const scenarios = new Set();
let modules = 0,
  total = 0;
for (const [track, , items, groups] of tracks) {
  const checks = investigations[track];
  assert.equal(groups.length, checks.length);
  assert.equal(notes[track + "ModuleNotes"].length, groups.length);
  const seen = new Set();
  for (const [i, m] of groups.entries()) {
    modules++;
    assert.ok(
      checks[i].length === 3 && checks[i].every((x) => x.length >= 18),
      track + " " + i,
    );
    const note = notes[track + "ModuleNotes"][i];
    const label = track + " " + m.name;
    assert.ok(note.summary && note.points.length && note.watchOut.length && note.syntax, label);
    assert.ok(note.sources.length && note.sources.every(([name, url]) =>
      name && new URL(url).protocol === "https:"), label);
    assert.equal(note.example.module, m.name, label);
    for (const key of ["scenario", "reasoning", "question", "answer"]) {
      assert.ok(note.example[key].trim().length >= 15, label + " missing " + key);
    }
    assert.ok(!scenarios.has(note.example.scenario), "Duplicate example " + label);
    scenarios.add(note.example.scenario);
    const question = "Summarize these notes";
    const payload = { lesson: m.items[0].id, track, question, tab: "notes" };
    const prompt = prepareTutor(payload).messages[0].content;
    assert.ok(prompt.includes(note.example.reasoning), label);
    assert.ok(!prepareTutor({ ...payload, tab: "quiz" }).messages[0].content.includes(note.example.reasoning), label);
    if (note.practice) {
      for (const field of ["title", "question", "answer"]) {
        assert.ok(note.practice[field]?.trim(), track + " " + i + " missing " + field);
      }
    }
    for (const l of m.items) {
      assert.ok(l.code && l.exercise && l.plain, track + " " + l.id);
      const summary = studyNotes(l, question, track, "notes").text;
      assert.ok(summary.includes(note.example.scenario), label + " lesson " + l.id);
      assert.ok(!seen.has(l.id), track + " " + l.id);
      seen.add(l.id);
    }
  }
  assert.ok(items.every((l) => seen.has(l.id)));
  total += items.length;
  if (track === "python") {
    assert.match(
      runPython(items[3].code, "Pen\n2.5\n-1").output,
      /Check the item/,
    );
    assert.match(
      runPython(items[7].code, "/\nabc\n3").output,
      /Enter two numbers/,
    );
  }
  if (["arduino", "esp32", "pico", "stm32"].includes(track)) {
    const l = items.find((l) => l.parts.some((p) => p.type === "ultrasonic"));
    const output = [];
    const rt = createArduinoRuntime({
      board: track === "arduino" ? "uno" : track,
      initialParts: l.parts,
      onSerial: (line) => output.push(line),
      speed: 4,
    });
    rt.setSensor("echoLost", 1);
    const task = rt.start(l.code);
    try {
      const waitFor = async (text) => {
        for (let i = 0; i < 80; i++) {
          if (output.join("").includes(text)) return;
          await new Promise((r) => setTimeout(r, 20));
        }
        assert.fail(track + " missing " + text + " in " + output.join(","));
      };
      await waitFor("No echo");
      assert.ok(!output.join("").includes("0 cm"));
      rt.setSensor("echoLost", 0);
      await waitFor("Distance");
    } finally {
      rt.stop();
      await task;
    }
  }
}
console.log(
  "Checked",
  modules,
  "modules and",
  total,
  "lessons, Python rejection, sensor loss and recovery",
);
const c = await createCompiler("c", { std: "gnu17" });
async function check(code, input, ok, label) {
  const result = await c.run(code, input + "\n");
  assert.deepEqual(result.errors, [], label);
  assert.equal(result.exitCode === 0, ok, label + " returned " + result.output);
}
await check(notes.cModuleNotes[16].practice.code, "", true, "Embedded event queue");
for (const [id, invalid] of [
  [15, ["", "0", "101", "3x", "1".repeat(57)]],
  [17, ["abc", "a".repeat(24) + " X"]],
  [26, ["3 / 0", "1 + nan", "1 / 1e-350", "1 + 3x"]],
  [37, ["4x"]],
  [39, ["500000000000"]],
  [41, ["1 2", "1 2x 3"]],
  [44, ["5 wrong"]],
  [59, ["50000x"]],
  [69, ["-5", "99999999999999999"]],
]) {
  for (const value of invalid)
    await check(lessons[id].code, value, false, "Lesson " + id);
}
for (const name of [
  "calculator",
  "temperature converter",
  "bank account",
  "grade tracker",
  "file logger",
  "number guessing game",
]) {
  const spec = detectProjectRequest("make a " + name, "c");
  const { code, stdin } = buildSandboxProject(spec);
  await check(code, stdin, true, name);
  if (stdin) await check(code, "34x", false, name);
}
console.log("C input boundaries and all six generated C projects passed");
