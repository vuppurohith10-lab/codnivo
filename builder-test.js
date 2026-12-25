import assert from "node:assert/strict";
import { boards, makeProject, projects } from "./boards.js";
import { inspectCircuit, starterSketch } from "./circuit-builder.js";
import { circuit } from "./circuit.js";
import { createArduinoRuntime } from "./arduino-sim.js";

const examples = [];
for (const board of Object.values(boards)) {
  const track = board.id === "uno" ? "arduino" : board.id;
  const labs = (await import("./" + track + "-course.js"))[track + "Lessons"];
  for (const lesson of [
    ...labs,
    ...Object.keys(projects).map((id) => makeProject(board, id)),
  ]) {
    const parts = lesson.parts || [];
    assert.deepEqual(
      inspectCircuit(board, parts).issues,
      [],
      board.id + " " + lesson.title,
    );
    if (parts.length) examples.push({ board, parts });
  }
  const part = makeProject(board, "blink").parts[0];
  assert(inspectCircuit(board, [part, part]).issues.length > 0);
  assert(inspectCircuit(board, [{ ...part, pin: 1000 }]).issues.length > 0);
  assert.throws(() => starterSketch(board, [{ ...part, pin: "invalid" }]));
}
const types = new Set();
async function verify({ board, parts }) {
  const code = starterSketch(board, parts);
  for (const p of parts) types.add(p.type);
  const rt = createArduinoRuntime({
    board: board.id,
    initialParts: parts,
    speed: 4,
  });
  const task = rt.start(code);
  try {
    await Promise.race([
      new Promise((resolve) => setTimeout(resolve, 65)),
      task,
    ]);
    assert.equal(rt.snapshot().running, true);
  } finally {
    rt.stop();
    await task;
  }
}
for (let i = 0; i < examples.length; i += 8)
  await Promise.all(examples.slice(i, i + 8).map(verify));
assert.equal(types.size, 10);
console.log(
  examples.length +
    " generated starter sketches ran across all ten component types",
);
const builds = process.argv.includes("--stress") ? 12000 : examples.length;
const start = performance.now();
let links = 0;
for (let i = 0; i < builds; i++) {
  const { board, parts } = examples[i % examples.length];
  const info = inspectCircuit(board, parts);
  const diagram = circuit(board.id, { parts });
  assert(diagram.connections.length >= info.links);
  assert(starterSketch(board, parts).includes("void setup()"));
  links += info.links;
}
console.log(
  builds +
    " local circuit builds and " +
    links +
    " terminal mappings in " +
    Math.round(performance.now() - start) +
    " ms",
);
