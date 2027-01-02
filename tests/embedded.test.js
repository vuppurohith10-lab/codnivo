import test from "node:test";
import assert from "node:assert/strict";
import { boards } from "../src/simulators/hardware/boards.js";
import { inspectCircuit } from "../src/simulators/hardware/circuit-builder.js";
import { createArduinoRuntime } from "../src/simulators/hardware/arduino-sim.js";
import { adcReading } from "../src/simulators/hardware/diagnostics.js";
import { divider, word16 } from "../src/data/embedded.js";

async function run(board, code, parts = [], prepare = () => {}) {
  const lines = [];
  const runtime = createArduinoRuntime({
    board,
    initialParts: parts,
    onSerial: (l) => lines.push(l),
  });
  prepare(runtime);
  await runtime.start("void setup(){" + code + "}");
  return { ...runtime.snapshot(), lines };
}

test("single and combined HAL masks preserve other bits and ports", async () => {
  const { pins } = await run(
    "stm32",
    `
    HAL_GPIO_WritePin(GPIOA, GPIO_PIN_5 | GPIO_PIN_8, GPIO_PIN_SET);
    HAL_GPIO_WritePin(GPIOB, GPIO_PIN_5, GPIO_PIN_SET);
    HAL_GPIO_WritePin(GPIOA, 0, GPIO_PIN_SET);
    HAL_GPIO_TogglePin(GPIOA, GPIO_PIN_8 | GPIO_PIN_9);
    HAL_GPIO_WritePin(GPIOB, GPIO_PIN_5 | GPIO_PIN_9, GPIO_PIN_RESET);
  `,
  );
  assert.deepEqual(
    [0, 5, 8, 9, 21, 25].map((n) => pins[n].digital),
    [0, 1, 0, 1, 0, 0],
  );
  const second = await run(
    "stm32",
    "HAL_GPIO_TogglePin(GPIOB, GPIO_PIN_5 | GPIO_PIN_9);",
  );
  assert.equal(second.pins[21].digital, 1);
  assert.equal(second.pins[25].digital, 1);
});

test("every exposed ESP32 dial works and resolution changes preserve physical inputs", async () => {
  const board = boards.esp32;
  for (const pin of board.adc) assert.ok(board.headers.flat().includes(pin));
  const samples = [...board.adc].map((p, i) => [0, 2048, 4095, 600][i % 4]);
  const all = await run(
    "esp32",
    board.adc.map((pin) => "Serial.println(analogRead(" + pin + "));").join(""),
    [],
    (rt) => board.adc.forEach((pin) => rt.setAnalog(pin, 600)),
  );
  assert.deepEqual(
    all.lines.map(Number),
    board.adc.map(() => 600),
  );
  const widths = [12, 9, 10, 11, 12];
  const { lines, analog } = await run(
    "esp32",
    widths
      .map(
        (bits) =>
          "analogReadResolution(" +
          bits +
          ");" +
          board.adc
            .map((pin) => "Serial.println(analogRead(" + pin + "));")
            .join(""),
      )
      .join(""),
    [],
    (rt) => board.adc.forEach((pin, i) => rt.setAnalog(pin, samples[i])),
  );
  assert.deepEqual(
    lines.map(Number),
    widths.flatMap((bits) =>
      samples.map((n) => Math.round((n * ((1 << bits) - 1)) / 4095)),
    ),
  );
  assert.equal(adcReading("esp32", 2048, 1023), 512);
  assert.deepEqual(
    board.adc.map((p) => analog[p]),
    samples,
  );
});

test("I2C probes see the devices on this circuit only", async () => {
  const screen = { type: "oled", id: "screen" },
    sensor = { type: "bme280", id: "sensor" };
  for (const [parts, want] of [
    [[], ["2", "2"]],
    [[screen], ["0", "2"]],
    [
      [screen, sensor],
      ["0", "0"],
    ],
    [[sensor], ["2", "0"]],
  ]) {
    const { lines } = await run(
      "uno",
      `
      Wire.begin();
      Wire.beginTransmission(0x3C); Serial.println(Wire.endTransmission());
      Wire.beginTransmission(0x76); Serial.println(Wire.endTransmission());
    `,
      parts,
    );
    assert.deepEqual(lines, want);
    assert.deepEqual(inspectCircuit(boards.uno, parts).issues, []);
  }
  for (const b of Object.values(boards)) {
    assert.match(
      inspectCircuit(b, [screen, { ...screen, id: "second" }]).issues[0],
      /0x3C.*screen.*second/,
    );
  }
});

test("Pico preview explains unsupported second-core callbacks", async () => {
  await assert.rejects(
    createArduinoRuntime({ board: "pico" }).start(
      "void setup(){} void loop1(){}",
    ),
    /Core 1/,
  );
});

test("bounded DC divider and 16-bit conversions", () => {
  assert.deepEqual(divider("3", "1000", "1000", true), {
    voltage: 1.5,
    milliamps: 1.5,
  });
  assert.equal(divider("3", "1000", "2000", true).voltage, 2);
  assert.match(divider("3", "1000", "1000", false).error, /floating/);
  for (const invalid of ["", "Infinity", "-1", "0", "1e99"])
    assert.ok(divider("3", invalid, "1", true).error);
  for (const v of [0, 1, 4660, 65535])
    for (const base of [2, 10, 16])
      assert.equal(word16(v.toString(base), base), v);
  for (const s of ["", "65536", "-1", "1.5", "0x"])
    assert.equal(word16(s, 10), null);
});

test("Nucleo analog inputs read independent simultaneous voltages at both widths", async () => {
  const aliases = ["A0", "A3", "A4", "A5"];
  const pins = ["PA0", "PB0", "PC1", "PC0"];
  const samples = [0, 930, 2048, 4095];
  const read = names => names.map(p => "Serial.println(analogRead(" + p + "));").join("");
  const {lines} = await run("stm32", read(pins) + "analogReadResolution(10);" + read(aliases), [],
    rt => boards.stm32.adc.forEach((pin,i) => rt.setAnalog(pin,samples[i])));
  assert.deepEqual(lines.map(Number),[...samples,...samples.map(n=>adcReading("stm32",n,1023))]);
});

test("pulseIn only synthesizes an active-HIGH echo on a wired ultrasonic pin", async () => {
  const wired = [
    ["uno", 3, 4],
    ["esp32", 5, 18],
    ["pico", 3, 6],
    ["stm32", 32, 33],
  ];
  for (const [board, trigPin, echoPin] of wired) {
    const part = { type: "ultrasonic", id: "us1", trigPin, echoPin, distance: 80 };
    // Missing device returns 0
    const missing = await run(board, `Serial.println(pulseIn(${echoPin}, HIGH, 30000));`, []);
    assert.deepEqual(missing.lines, ["0"], `${board} missing device`);
    // Wrong pin (trigPin and an unrelated pin) returns 0
    const wrongPin = await run(
      board,
      `Serial.println(pulseIn(${trigPin}, HIGH, 30000)); Serial.println(pulseIn(8, HIGH, 30000));`,
      [part],
    );
    assert.deepEqual(wrongPin.lines, ["0", "0"], `${board} wrong pin`);
    // LOW level returns 0 on wired echo pin
    const low = await run(board, `Serial.println(pulseIn(${echoPin}, LOW, 30000));`, [part]);
    assert.deepEqual(low.lines, ["0"], `${board} LOW level`);
    // Echo loss returns 0
    const lost = await run(
      board,
      `Serial.println(pulseIn(${echoPin}, HIGH, 30000));`,
      [part],
      (rt) => rt.setSensor("echoLost", 1),
    );
    assert.deepEqual(lost.lines, ["0"], `${board} echo loss`);
    // Timeout shorter than echo duration returns 0
    const shortTimeout = await run(board, `Serial.println(pulseIn(${echoPin}, HIGH, 1000));`, [part]);
    assert.deepEqual(shortTimeout.lines, ["0"], `${board} short timeout`);
    // Valid echo at known distance (80 cm * 58.82 = 4706 us)
    const ok = await run(board, `Serial.println(pulseIn(${echoPin}, HIGH, 30000));`, [part]);
    assert.deepEqual(ok.lines, [String(Math.round(80 * 58.82))], `${board} valid echo`);
  }
});
