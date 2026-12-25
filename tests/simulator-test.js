import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
import { boards, projects, makeProject, signals } from "../src/simulators/hardware/boards.js";
import { createArduinoRuntime } from "../src/simulators/hardware/arduino-sim.js";

for (const board of Object.values(boards)) {
  for (const id of Object.keys(projects)) {
    const { parts, code } = makeProject(board, id);
    for (const p of parts)
      for (const pin of Object.values(signals(board, p)))
        assert(board.headers.flat().includes(pin));
    const rt = createArduinoRuntime({
      board: board.id,
      initialParts: parts,
      speed: 4,
    });
    rt.setAnalog(board.adc[0], board.max);
    const run = rt.start(code);
    await new Promise((r) => setTimeout(r, 75));
    if (id === "servo" || id === "playground")
      assert.equal(rt.snapshot().servos[board.outputs[2]], 180);
    rt.stop();
    await run;
  }
}
console.log("18 board and project combinations passed");
const origin = process.env.LAB_ORIGIN || "http://127.0.0.1:3289";
const server = process.env.LAB_ORIGIN
  ? null
  : spawn(process.execPath, ["server/server.js"], {
      env: { ...process.env, PORT: "3289", DB_PATH: ":memory:" },
    });
let browser;
try {
  if (server) await once(server.stdout, "data");
  browser = await chromium.launch();
  const errors = [];
  const page = await browser.newPage({
    viewport: { width: 1440, height: 960 },
  });
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(18000);
  const ready = async () => {
    // Off-screen canvases intentionally skip frames until they re-enter the viewport.
    await page.locator(".benchWorld canvas").evaluate((canvas) =>
      canvas.scrollIntoView({ block: "center", behavior: "instant" }),
    );
    await page.locator(".benchWorld canvas[data-ready]").waitFor();
  };
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const url = (track) => origin + "/?page=compiler&track=" + track;
  for (const [track, width] of [
    ["arduino", 1440],
    ["esp32", 1280],
    ["pico", 390],
  ]) {
    await page.setViewportSize({ width, height: 920 });
    await page.goto(url(track));
    await ready();
    await page.getByLabel("Project", { exact: true }).selectOption("servo");
    await ready();
    await click("Start");
    await page.locator(".bench input[type=range]").first().press("End");
    await page
      .locator(".ardPartMeta small")
      .getByText("180°", { exact: true })
      .waitFor();
    await page.waitForTimeout(350);
    await page.screenshot({ path: "/tmp/final-" + track + ".png" });
    await click("Stop");
    await click("Zoom in");
    await click("Reset view");
    for (const [label, mode] of [
      ["GND", "ground"],
      ["Power", "power"],
      ["Signal", "signal"],
      ["All", "all"],
    ]) {
      await page
        .getByRole("group", { name: "Trace wiring" })
        .getByRole("button", { name: label, exact: true })
        .click();
      assert.equal(
        await page.locator(".benchWorld canvas").getAttribute("data-trace"),
        mode,
      );
    }
    assert.match(
      await page.locator(".circuitMap").textContent(),
      /GND.*EXT 5V/s,
    );
    await click("Show wiring");
    assert.equal(
      await page.getByTitle("Show wiring").getAttribute("aria-pressed"),
      "false",
    );
    await click("Expand view");
    await page.keyboard.press("Escape");
    await page.locator(".expanded.benchWorld").waitFor({ state: "detached" });
    await click("Add component");
    await click("Add to board");
    await ready();
    await page
      .locator('.ardPartActions button[aria-label^="Remove"]')
      .last()
      .click();
    await ready();
    await page.getByLabel("Project", { exact: true }).selectOption("sandbox");
    await ready();
    await click("Start");
    await page.waitForTimeout(500);
    await page.screenshot({ path: "/tmp/final-" + track + "-sandbox.png" });
    await click("Stop");
    for (const w of [320, 360, 390, 768, 1024, 1366]) {
      await page.setViewportSize({ width: w, height: 880 });
      // Allow responsive transitions and the resize observer to settle.
      await page.waitForFunction(
        () => document.documentElement.scrollWidth <= innerWidth,
        null,
        { timeout: 2000 },
      );
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        track + " overflows at " + w,
      );
    }
    console.log(
      track + " 3D controls, parts, servo, sandbox and widths passed",
    );
  }
  const fallback = await browser.newPage();
  await fallback.addInitScript(() => {
    const orig = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.startsWith("webgl") ? null : orig.call(this, type, ...args);
    };
  });
  await fallback.goto(url("pico"));
  await fallback.locator(".benchFailure").waitFor({ timeout: 15000 });
  await fallback.getByText("Start", { exact: true }).click();
  await fallback.locator(".bench input[type=range]").first().fill("4095");
  await fallback.waitForFunction(() =>
    document.querySelector(".benchSerial pre")?.textContent.includes("180"),
  );
  assert.deepEqual(errors, []);
  console.log("WebGL fallback passed");
} finally {
  await browser?.close();
  server?.kill();
}
