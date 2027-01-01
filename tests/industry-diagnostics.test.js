import test from "node:test";
import assert from "node:assert/strict";
import { boards } from "../src/simulators/hardware/boards.js";
import { analyzeCircuit, buildBomCsv } from "../src/simulators/hardware/diagnostics.js";
import {
  TRACK_ORDER,
  industryTracks,
  getTrackMastery,
  progressionStats,
} from "../src/data/industry-mastery.js";

test("analyzeCircuit computes live pin matrix and clean DRC for valid Uno circuit", () => {
  const parts = [
    { type: "led", id: "l1", pin: 10, color: "red", label: "Red LED" },
    { type: "pot", id: "p1", pin: "A0", label: "Dial" },
  ];
  const snap = {
    maxAdc: 1023,
    pins: { 10: { mode: "OUTPUT", digital: 1, isPwm: true, pwm: 128 } },
    analog: { A0: 512 },
  };
  const report = analyzeCircuit(boards.uno, parts, snap);
  assert.equal(report.summary.errors, 0);
  assert.equal(report.summary.warnings, 0);
  assert.ok(report.powerSummary.totalMa > 0);
  const d10 = report.rows.find((r) => r.pin === "10");
  assert.ok(d10);
  assert.equal(d10.dutyPct, 50);
  assert.equal(d10.mode, "OUTPUT");
  const a0 = report.rows.find((r) => r.pin === "A0");
  assert.ok(a0);
  assert.equal(a0.analog, 512);
  assert.ok(a0.volts > 2.4 && a0.volts < 2.6);
});

test("analyzeCircuit warns on 5V HC-SR04 ECHO connected to 3.3V board", () => {
  const parts = [
    { type: "ultrasonic", id: "u1", trigPin: 18, echoPin: 19, label: "HC-SR04" },
  ];
  const report = analyzeCircuit(boards.esp32, parts, null);
  assert.ok(report.findings.some((f) => f.code === "LOGIC_LEVEL_5V" && f.severity === "warn"));
});

test("analyzeCircuit flags ESP32 input-only GPIO used for LED output", () => {
  const parts = [{ type: "led", id: "l1", pin: 34, color: "blue", label: "Bad LED" }];
  const report = analyzeCircuit(boards.esp32, parts, null);
  assert.ok(report.findings.some((f) => f.code === "INPUT_ONLY_GPIO" && f.severity === "error"));
});

test("analyzeCircuit flags pin conflicts and power rail overload", () => {
  const parts = [
    { type: "led", id: "l1", pin: 8, color: "red" },
    { type: "led", id: "l2", pin: 8, color: "green" },
    { type: "servo", id: "s1", pin: 9 },
    { type: "neopixel", id: "n1", pin: 10 },
  ];
  const report = analyzeCircuit(boards.uno, parts, null);
  assert.ok(report.findings.some((f) => f.code === "PIN_CONFLICT" && f.severity === "error"));
  assert.equal(report.powerSummary.overloaded, true);
  assert.ok(report.findings.some((f) => f.code === "RAIL_BUDGET" && f.severity === "error"));
});

test("buildBomCsv outputs valid CSV header, board row, and part rows", () => {
  const parts = [
    { type: "led", id: "l1", pin: 10, color: "red", label: "Status, Red LED" },
  ];
  const csv = buildBomCsv(boards.uno, parts);
  const lines = csv.split("\r\n");
  assert.equal(lines[0], "Qty,Item,Pins,Supply,Est_Current_mA,Engineering_Note");
  assert.equal(lines.length, 3);
  assert.ok(lines[1].includes("Arduino Uno R3"));
  assert.ok(lines[2].includes('"Status, Red LED"'));
});

test("buildBomCsv doubles quotes in a component label containing a comma", () => {
  const parts = [
    { type: "led", id: "l1", pin: 10, color: "red", label: 'Status "A", red' },
  ];
  const lines = buildBomCsv(boards.uno, parts).split("\r\n");
  assert.equal(lines.length, 3);
  assert.ok(lines[1].includes("Arduino Uno R3"));
  assert.ok(lines[2].startsWith('1,"Status ""A"", red",'));
});

test("industry mastery covers all 10 tracks from Beginner to Industry Capstone", () => {
  assert.equal(TRACK_ORDER.length, 10);
  const stats = progressionStats();
  assert.equal(stats.trackCount, 10);
  assert.ok(stats.totalLabs >= 20);

  for (const id of TRACK_ORDER) {
    const track = getTrackMastery(id);
    assert.ok(track, `Missing mastery track for ${id}`);
    assert.equal(track, industryTracks[id]);
    assert.equal(track.tiers.length, 4);
    assert.equal(track.tiers[0].level, "Beginner");
    assert.equal(track.tiers[3].level, "Industry Capstone");
    assert.ok(track.standards.length >= 4);
    assert.ok(track.labs.length >= 2);
    assert.ok(track.capstone.length > 20);
    const ids = new Set();
    for (const lab of track.labs) {
      assert.ok(!ids.has(lab.id), "Duplicate lab ID " + lab.id + " in " + id);
      ids.add(lab.id);
      assert.ok(lab.id && lab.title && lab.level && lab.goal && lab.architecture);
      assert.ok(lab.code.trim().length > 40);
      assert.ok(lab.checklist.length >= 3);
    }
  }
});

test("Pico pin matrix matches analogRead resolution without duplicate aliases", () => {
  for (const maxAdc of [1023, 4095]) {
    const { rows } = analyzeCircuit(boards.pico, [], {
      maxAdc, analog: { 26: 2048, A0: 2048 },
    });
    assert.equal(rows.length, 1);
    assert.equal(rows[0].analog, (maxAdc + 1) / 2);
    assert.equal(rows[0].volts, 1.65);
  }
});
