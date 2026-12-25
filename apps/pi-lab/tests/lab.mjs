import { strict as assert } from "node:assert";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";
import { preview } from "vite";
import { validate } from "../src/devices.js";
import { parseProject } from "../src/circuits.js";
assert.match(
  validate([
    { kind: "adc", ce: 0 },
    { kind: "matrix", ce: 0 },
  ]),
  /CE0/,
);
assert.match(
  validate([
    { kind: "button", pin: 2 },
    { kind: "bme", address: 118 },
  ]),
  /GPIO 2/,
);
assert.throws(() =>
  parseProject(
    JSON.stringify({ code: "pass", parts: [{ kind: "oled", address: 55 }] }),
  ),
);
const server = await preview({ preview: { host: "127.0.0.1", port: 4289 } });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.setDefaultTimeout(25000);
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text() + m.location().url);
});
const b = (name) => page.getByRole("button", { name, exact: true });
const click = async (name) => b(name).click();
const choose = async (text) => {
  await click("Examples");
  await page.locator(".menu button").filter({ hasText: text }).click();
  if (await b("Replace").isVisible()) await click("Replace");
};
const run = async (text) => {
  await click("Run simulation");
  await page
    .locator(".logs")
    .getByText(text, { exact: false })
    .first()
    .waitFor();
};
const snap = (name) =>
  page.screenshot({ path: "/tmp/lab-" + name + ".png", fullPage: true });
const check = async () => assert.deepEqual(errors, []);
try {
  await page.goto(server.resolvedUrls.local[0]);
  await click("Build circuit");
  await click("Clear");
  await click("BME280");
  await click("SSD1306");
  await click("MCP3008");
  await click("MAX7219");
  await click("Pi Camera");
  await click("Undo");
  await click("Redo");
  await page.getByRole("checkbox").check();
  await snap("builder");
  await click("Apply circuit");
  assert.equal(await page.locator(".part").count(), 5);
  await click("Add component");
  await page.getByLabel("GPIO connection").selectOption("2");
  assert.ok(
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Add component" })
      .isDisabled(),
  );
  await click("Cancel");
  await click("Devices");
  await page.getByLabel("Camera source").selectOption("virtual");
  await run("Camera frame");
  await page.locator(".module.camera .preview").waitFor();
  await page.getByLabel("Temperature", { exact: true }).fill("37");
  await page
    .locator(".logs")
    .getByText("37.0 °C", { exact: false })
    .first()
    .waitFor();
  await page.getByLabel("Channel 0", { exact: true }).fill("910");
  await page
    .locator(".logs")
    .getByText("A0 910", { exact: false })
    .first()
    .waitFor();
  await snap("devices");
  const d = page.waitForEvent("download");
  await click("Download capture");
  const saved = await d;
  const bytes = await readFile(await saved.path());
  assert.deepEqual(Array.from(bytes.slice(0, 2)), [255, 216]);
  await page.getByLabel("Filter bus").selectOption("SPI");
  await page.locator(".record").first().waitFor();
  assert.ok(
    (await page.locator(".record b").allTextContents()).every(
      (t) => t === "SPI",
    ),
  );
  await click("Pi Screen");
  await page.locator(".piscreen-glass canvas").waitFor();
  await click("3D View");
  await click("Reset view");
  await snap("mixed");
  await click("Stop simulation");
  console.log("Builder, live sensors, monitor and captured JPEG passed");
  await check();
  await choose("Weather station");
  await click("Devices");
  await run("55% RH");
  await page.getByRole("slider", { name: "Humidity" }).fill("20");
  await page
    .locator(".logs")
    .getByText("20% RH", { exact: false })
    .first()
    .waitFor();
  await click("Stop simulation");
  await choose("Matrix level meter");
  await run("Channel 0 =");
  await page.getByRole("slider", { name: "Channel 0" }).fill("1023");
  await page
    .locator(".logs")
    .getByText("Channel 0 = 1023", { exact: false })
    .first()
    .waitFor();
  await page.waitForFunction(
    () =>
      document
        .querySelector(".raster.matrix")
        ?.getContext("2d")
        .getImageData(10, 10, 1, 1).data[0] > 190,
  );
  await click("Stop simulation");
  await choose("Edge detection");
  await run("Edge pixels");
  await page.locator(".module.camera .preview").waitFor();
  await click("Stop simulation");
  console.log("Live I2C, SPI, OpenCV passed");
  await check();
  await click("3D View");
  await choose("Traffic light");
  await click("Build circuit");
  await page.setViewportSize({ width: 390, height: 844 });
  await snap("mobile");
  assert.ok(
    await page
      .locator("dialog")
      .evaluate((d) => d.scrollWidth <= d.clientWidth + 1),
  );
  await click("Cancel");
  await page.setViewportSize({ width: 1200, height: 800 });
  await click("Add component");
  await snap("library");
  await click("Cancel");
  const start = performance.now();
  for (let i = 0; i < 16; i++) {
    await choose(i % 2 ? "Traffic light" : "Full workbench");
    assert.equal(await page.locator(".part").count(), i % 2 ? 3 : 8);
    if (i % 4 === 0) {
      await click("Top view");
      await click("Reset view");
    }
  }
  console.log(
    "16 circuit swaps and camera resets in " +
      Math.round(performance.now() - start) +
      " ms",
  );
  await check();
  await page.reload();
  await page.locator(".workbench").waitFor();
  assert.equal(await page.locator(".part").count(), 3);
  await check();
} catch (e) {
  console.log(
    errors,
    (
      await page
        .locator(".logs")
        .innerText({ timeout: 800 })
        .catch(() => "")
    ).slice(-450),
  );
  await snap("error");
  throw e;
} finally {
  await browser.close();
  await server.close();
}
