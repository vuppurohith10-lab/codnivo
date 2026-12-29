import assert from "node:assert/strict";
import { existsSync, statSync } from "node:fs";
import { boards, makeProject, projects } from "../src/simulators/hardware/boards.js";
import { layoutBreadboard } from "../src/simulators/hardware/breadboard.js";
import { inspectCircuit, spiControls, starterSketch } from "../src/simulators/hardware/circuit-builder.js";
import { circuit, onboard, wiring } from "../src/simulators/hardware/circuit.js";
import { createArduinoRuntime } from "../src/simulators/hardware/arduino-sim.js";

function checkLayout(board, parts) {
  const {positions, boards: plates} = layoutBreadboard(board, parts);
  const occupied = new Set();
  for (const p of parts) {
    const place = positions.get(p.id);
    if (onboard(board,p)) {
      assert.equal(place, undefined);
      continue;
    }
    const {left, span, side, plate, pins} = place;
    assert.equal(pins.length, wiring(board,p).length);
    assert.ok(plates.includes(plate));
    assert.ok(left >= 2 && left + span <= plate.cols - 2);
    for (let c = left; c < left + span; c++) {
      const key = [plate.index, side, c].join("/");
      assert.ok(!occupied.has(key), "Overlapping footprints " + key);
      occupied.add(key);
    }
    const contacts = new Set();
    for (const {col, lead, socket, pin, kind} of pins) {
      assert.equal(socket, (side === 1 ? "A" : "J") + (col + 1));
      for (const contact of new Set([col,lead])) {
        assert.ok(contact >= left && contact < left+span);
        assert.ok(!contacts.has(contact), "Shorted contacts for " + p.type);
        contacts.add(contact);
      }
      if (kind !== "signal") assert.ok(plate.rails.includes(pin));
      if (pin === "EXT 5V")
        assert.notEqual(plate.railZ(side,pin),plate.railZ(side,plate.rails[1]));
    }
  }
}
const examples = [];
for (const board of Object.values(boards)) {
  const track = board.id === "uno" ? "arduino" : board.id;
  const labs = (await import({ stm32: "../src/courses/stm32/stm32-course.js", arduino: "../src/courses/arduino/arduino-course.js", esp32: "../src/courses/esp32/esp32-course.js", pico: "../src/courses/pico/pico-course.js" }[track]))[track + "Lessons"];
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
    checkLayout(board, parts);
    if (parts.length) examples.push({ board, parts });
  }
  const part = makeProject(board, "blink").parts[0];
  assert(inspectCircuit(board, [part, part]).issues.length > 0);
  assert(inspectCircuit(board, [{ ...part, pin: 1000 }]).issues.length > 0);
  assert.throws(() => starterSketch(board, [{ ...part, pin: "invalid" }]));
}
for (const board of Object.values(boards)) {
  // Control pins can move without changing SPI data/clock or an existing LED.
  const occupied = new Set([String(board.spi.cs)]);
  const controls = spiControls(board, "tft", occupied, board.outputs);
  const tft = {type:"tft", id:"screen", ...controls};
  const lamp = {type:"led", id:"lamp", pin:board.spi.cs};
  assert.notEqual(controls.csPin,board.spi.cs);
  assert.deepEqual(inspectCircuit(board,[lamp,tft]).issues,[]);
  assert.ok(starterSketch(board,[lamp,tft]).includes(
    "("+[controls.csPin,controls.dcPin,controls.rstPin].join(", ")+")"));
  checkLayout(board,[lamp,tft]);
  const many = Array.from({length:12},(_,i)=>({...lamp, id:"led"+i, bank:1}));
  checkLayout(board,many);
  assert.equal(layoutBreadboard(board,many).boards.length,3);
  assert.equal(layoutBreadboard(board,[],true).boards.length,1);
  const display = { type: "oled" };
  const sensor = { type: "bme280" };
  const led = { type: "led", pin: board.i2c[0] };
  assert.deepEqual(inspectCircuit(board, [display, sensor]).issues, []);
  for (const pair of [[display, led], [led, display], [{ type: "tft" }, { ...led, pin: board.spi.sck }]])
    assert.ok(inspectCircuit(board, pair).issues.length, board.id);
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
assert.equal(types.size, 18);
for (const type of types) {
  const thumb = `public/components/${type}.webp`;
  assert.ok(existsSync(thumb) && statSync(thumb).size > 500, `Missing or empty Build Circuit thumbnail: ${thumb}`);
}
console.log(
  examples.length +
    " generated starter sketches ran across all 18 component types (incl. SPI, I2C, TFT LCD) and all 18 WebP thumbnails exist",
);
const builds = process.argv.includes("--stress") ? 12000 : examples.length;
const start = performance.now();
let links = 0;
for (let i = 0; i < builds; i++) {
  const { board, parts } = examples[i % examples.length];
  const info = inspectCircuit(board, parts);
  checkLayout(board, parts);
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
