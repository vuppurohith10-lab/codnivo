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

test("map truncates the quotient before adding the output offset", async (t) => {
  const cases = [
    [[90, 0, 180, 255, 0], 128],
    [[90, 0, 180, 0, 255], 127],
    [[0, 0, 180, 255, 0], 255],
    [[180, 0, 180, 255, 0], 0],
    [[0, 0, 180, 0, 255], 0],
    [[180, 0, 180, 0, 255], 255],
    [[1, 0, 2, -4, -1], -3],
    [[1, 0, 2, -1, -4], -2],
    [[1, 2, 0, 10, 9], 10],
    [[-1, 0, 2, 10, 11], 10],
    [[0, 0, 2, 0.5, 2.5], 0],
  ];
  for (const board of Object.keys(boards)) {
    await t.test(board, async () => {
      const { lines } = await run(
        board,
        cases.map(([args]) => `Serial.println(map(${args.join(",")}));`).join(""),
      );
      assert.deepEqual(lines.map(Number), cases.map(([, want]) => want));
    });
  }
});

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

test("bitSet, bitClear and bitWrite mutate variables and array elements in place", async () => {
  for (const board of ["uno", "esp32", "pico", "stm32"]) {
    const { lines } = await run(
      board,
      `
      byte x = 0;
      bitSet(x, 3);
      Serial.println(x);
      bitWrite(x, 2, 1);
      Serial.println(x);
      bitSet(x, 3);
      Serial.println(x);
      bitWrite(x, 3, 0);
      Serial.println(x);
      byte y = 7;
      bitClear(y, 0);
      Serial.println(y);
      Serial.println(bitRead(y, 1));
      Serial.println(y);
      byte arr[2] = {0, 7};
      bitSet(arr[0], 4);
      bitClear(arr[1], 1);
      bitWrite(arr[1], 3, 1);
      Serial.println(arr[0]);
      Serial.println(arr[1]);
    `,
    );
    assert.deepEqual(lines, ["8", "12", "12", "4", "6", "1", "6", "16", "13"], board);
  }
});
