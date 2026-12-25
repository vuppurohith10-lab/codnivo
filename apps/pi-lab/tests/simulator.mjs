import { strict as assert } from "node:assert";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";
import { preview } from "vite";
import { pins, parseProject } from "../src/circuits.js";

assert.equal(pins.length, 40);
assert.equal(pins[10], 17);
assert.equal(pins[12], 27);
assert.equal(pins[14], 22);
assert.throws(() =>
  parseProject('{"code":"pass","parts":[{"kind":"button","pin":99}]}'),
);

const server = await preview({ preview: { port: 4199, host: "127.0.0.1" } });
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1400, height: 850 },
  });
  const errors = [];
  page.setDefaultTimeout(18000);
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (entry) => {
    if (entry.type() === "error") errors.push(entry.text());
  });
  const button = (name) => page.getByRole("button", { name, exact: true });
  const click = async (name) => {console.log(name);await button(name).click()};
  const state = (name) => page.locator(".state." + name).waitFor();
  const logs = page.locator(".logs");
  const output = async (text) =>
    logs.getByText(text, { exact: false }).first().waitFor();
  const lit = async (pin) =>
    page
      .locator(".part.lit")
      .getByText("GPIO " + pin + " · On")
      .waitFor();
  const run = async () => {
    await click("Run simulation");
    await state("Running");
  };
  const stop = async () => {
    await click("Stop simulation");
    await state("Ready");
  };
  const example = async (name) => {
    await click("Examples");
    await page.locator(".menu button").filter({ hasText: name }).click();
  };
  const enterCode = async (code) => {
    await page.locator(".cm-content").click();
    await page.keyboard.press("Control+a");
    await page.keyboard.insertText(code);
  };
  await page.goto(server.resolvedUrls.local[0]);
  await page.locator("canvas").waitFor();
  assert.equal(await page.evaluate(() => crossOriginIsolated), true);
  await run();
  await output("GPIO17 is ON");
  await lit(17);
  await click("Pinout");
  assert.equal(await page.locator(".pinmap button").count(), 40);
  await page
    .locator(".pinmap button")
    .nth(10)
    .filter({ hasText: "OUT · HIGH" })
    .waitFor();
  await output("GPIO22 is ON");
  await lit(22);
  await output("GPIO27 is ON");
  await lit(27);
  await stop();
  assert.equal(await page.locator(".lit").count(), 0);
  await click("3D View");
  console.log(
    "Traffic lights follow Python in both views, stop clears output.",
  );
  await click("Zoom in");
  await button("120%").waitFor();
  await click("Top view");
  await button("100%").waitFor();
  await click("Reset view");
  await click("Expand simulation");
  await page.keyboard.press("Escape");
  await button("Expand simulation").waitFor();
  await example("Button input");
  await run();
  await output("Press the button");
  const hold = button("Hold Push button GPIO 2");
  await hold.hover();
  await page.mouse.down();
  await output("Pressed");
  await lit(17);
  await page.mouse.up();
  await output("Released");
  // In top view, convert the first push button's millimeter position
  // on the breadboard to screen coordinates.
  await click("Top view");
  const board = await page.locator("canvas").boundingBox();
  const scale = Math.min(board.height / 133, board.width / 145);
  const x = board.x + board.width / 2 + (13 - 3 * 2.54 - 1.27) * scale;
  const y = board.y + board.height / 2 + (-62 - 9.36 + 25) * scale;
  await page.mouse.move(x, y);
  await page.locator(".tip").filter({ hasText: "Push button" }).waitFor();
  await page.mouse.down();
  await lit(17);
  await page.mouse.up();
  await logs.getByText("Released").nth(1).waitFor();
  await click("Reset view");
  await stop();
  console.log("Camera, expansion and interactive button passed.");
  await example("LED fade");
  await run();
  await lit(18);
  await output("Fading out");
  await stop();
  await example("RPi.GPIO basics");
  await run();
  await lit(17);
  await output("Flash 5");
  await state("Finished");
  await output("Program finished");
  await example("Blink an LED");
  await run();
  await output("LED on");
  await output("LED off");
  await stop();
  console.log("PWM, RPi.GPIO numbering, cleanup and blinking passed.");

  await click("Add component");
  await page.getByLabel("GPIO connection").selectOption("5");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Add component" })
    .click();
  await button("Edit Blue LED GPIO 5").waitFor();
  await enterCode(
    "from gpiozero import LED\nLED(5).on()\nprint(sum(i*i for i in range(5)))",
  );
  await page.keyboard.press("Control+Enter");
  await state("Finished");
  await output("30");
  await lit(5);
  await click("Save");
  const event = page.waitForEvent("download");
  await click("Download project");
  const project = await event;
  const path = await project.path();
  const saved = parseProject(await readFile(path, "utf8"));
  assert.equal(saved.parts[1].pin, 5);
  assert.match(saved.code, /sum\(i\*i/);
  await page.reload();
  await button("Edit Blue LED GPIO 5").waitFor();
  await page
    .locator(".cm-content")
    .getByText("sum", { exact: false })
    .waitFor();
  await click("Edit Blue LED GPIO 5");
  await click("Remove");
  assert.equal(await page.locator(".part").count(), 1);
  await page
    .locator("input[type=file]")
    .setInputFiles({
      name: "pi.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(saved)),
    });
  await click("Replace");
  await button("Edit Blue LED GPIO 5").waitFor();
  console.log(
    "Edited Python, new wiring, autosave and file round-trip passed.",
  );

  await enterCode("from gpiozero import LED\nLED(90)");
  await click("Run simulation");
  await state("Error");
  await output("Invalid GPIO 90");
  await enterCode("while True: pass");
  await run();
  await stop();
  await enterCode("print('Recovered')");
  await click("Run simulation");
  await output("Recovered");
  await state("Finished");
  for (const [width, height] of [
    [1024, 768],
    [861, 790],
    [820, 1040],
    [390, 844],
    [360, 740],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(240);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "Overflow at " + width,
    );
    assert.ok(
      await page
        .locator("canvas")
        .evaluate((c) => c.clientWidth > 200 && c.clientHeight > 200),
    );
  }
  assert.deepEqual(errors, []);
  console.log(
    "Error recovery, cancellation, mobile layouts and browser console passed.",
  );
} finally {
  await browser.close();
  await server.close();
}
