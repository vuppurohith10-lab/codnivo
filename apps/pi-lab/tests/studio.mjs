import { strict as assert } from "node:assert";
import { preview } from "vite";
import { chromium } from "playwright";
import { catalog, createPart, validate } from "../src/devices.js";
import { parseProject } from "../src/circuits.js";
const server = await preview({ preview: { port: 4239, host: "127.0.0.1" } });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
page.setDefaultTimeout(35000);
const b = (name) => page.getByRole("button", { name, exact: true });
const click = (name) => b(name).click();
const snap = async (name) => {
  await page.waitForTimeout(600);
  await page.screenshot({ path: "/tmp/studio-" + name + ".png" });
};
const choose = async (text) => {
  await click("Examples");
  await page.locator(".menu button").filter({ hasText: text }).first().click();
  if (await b("Replace").isVisible()) await click("Replace");
};
const logs = (text) =>
  page.locator(".logs").getByText(text, { exact: false }).first().waitFor();
try {
  await page.goto(server.resolvedUrls.local[0]);
  await page.locator(".viewport canvas").waitFor();
  await page.waitForTimeout(1200);
  await snap("initial");
  await click("Stress test");
  await click("Start test");
  await page
    .locator("dialog [role=status]")
    .filter({ hasText: "Passed" })
    .waitFor();
  console.log(await page.locator(".bench-result").innerText());
  await snap("stress");
  await click("Start test");
  await click("Cancel test");
  await click("Close");
  assert.equal(await page.locator(".part").count(), 3);
  await click("Build circuit");
  await click("Filter SPI");
  await click("MCP3008");
  await click("3D preview");
  await page.locator(".circuit-preview canvas").waitFor();
  await click("Filter CSI");
  await click("Pi Camera");
  await page.getByLabel("Camera model").selectOption("HQ Camera");
  await snap("draft");
  await click("Wiring");
  await click("Cancel");
  assert.equal(await page.locator(".part").count(), 3);
  await click("Libraries");
  await page
    .locator(".package-grid button")
    .filter({ hasText: "MPU6050" })
    .click();
  await click("Devices");
  await click("Run simulation");
  await logs("Acceleration");
  await page.getByLabel("Acceleration X", { exact: true }).fill("1");
  await logs("'x': 1.0");
  await snap("imu");
  await click("Stop simulation");
  await choose("Parking assist");
  await click("Run simulation");
  await logs("Distance 42 cm");
  await page.getByLabel("Distance", { exact: true }).fill("10");
  await logs("Distance 10 cm");
  await page
    .locator(".module.buzzer .standby")
    .filter({ hasText: "Active" })
    .waitFor();
  await click("3D View");
  await snap("servo");
  await click("Stop simulation");
  await choose("Traffic light");
  const parts = [];
  for (const k of [
    ...Object.keys(catalog).filter((k) => k !== "tft"),
    "led",
    "button",
    "led",
  ])
    parts.push(createPart(k, parts));
  assert.equal(validate(parts), "");
  const project = JSON.stringify({ parts, code: "print(42)" });
  assert.equal(parseProject(project).parts.length, 20);
  await page.locator("input[type=file]").setInputFiles({
    name: "all.json",
    mimeType: "application/json",
    buffer: Buffer.from(project),
  });
  await page.locator(".part").nth(19).waitFor();
  await snap("all");
  await choose("Traffic light");
  for (const [w, h] of [
    [1024, 768],
    [860, 750],
    [630, 720],
    [390, 844],
    [360, 740],
    [320, 680],
  ]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(280);
    const report = await page.evaluate(() =>
      [
        ...document.querySelectorAll(
          "html,header,.bench-bar,.view-switch,.parts-title",
        ),
      ]
        .filter((e) => e.scrollWidth > e.clientWidth + 1)
        .map((e) => e.className + " " + e.scrollWidth + " / " + e.clientWidth),
    );
    console.log(w, report);
    if ([390, 1024].includes(w)) await snap(String(w));
    assert.deepEqual(report, []);
  }
  assert.deepEqual(errors, []);
  console.log("Bench, preview, 20 parts, servo, IMU, mobile views passed");
} catch (e) {
  console.log(errors);
  await snap("error");
  throw e;
} finally {
  await browser.close();
  await server.close();
}
