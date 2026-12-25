import { strict as assert } from "node:assert";
import { chromium } from "playwright";
import { preview } from "vite";
const server = await preview({ preview: { host: "127.0.0.1", port: 4295 } });
const browser = await chromium.launch({
  args: ["--use-fake-device-for-media-stream"],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.setDefaultTimeout(35000);
const button = (name) => page.getByRole("button", { name, exact: true });
const click = (name) => button(name).click();
const snap = (name) => page.screenshot({ path: "/tmp/pi-ai-" + name + ".png" });
async function project(name) {
  await click("Examples");
  await page.getByLabel("Search projects").fill(name);
  await page
    .locator(".example-list button")
    .filter({ hasText: name })
    .first()
    .click();
  if (await button("Replace").isVisible()) await click("Replace");
}
try {
  await page.goto(server.resolvedUrls.local[0]);
  await project("Live object detection");
  await page.getByLabel("Camera source").selectOption("sample");
  await click("Run simulation");
  await page.locator(".vision-results").getByText("person").first().waitFor();
  await page.waitForFunction(() =>
    document
      .querySelector(".raster.tft")
      ?.getContext("2d")
      .getImageData(85, 50, 150, 130)
      .data.some((v, i) => i % 4 === 0 && v > 185),
  );
  await page.locator(".camera .preview").waitFor();
  await snap("objects");
  await page.getByLabel("Confidence", { exact: true }).fill("95");
  await page.getByText(/0 detected/).waitFor();
  await page.getByLabel("Confidence", { exact: true }).fill("55");
  await page.getByText(/1 detected/).waitFor();
  await click("3D View");
  await page.waitForTimeout(800);
  await snap("tft");
  await click("Devices");
  await page.setViewportSize({ width: 360, height: 800 });
  await page.waitForTimeout(400);
  await snap("mobile");
  assert.ok(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <= 360 &&
        document.querySelector(".devices").scrollWidth <=
          document.querySelector(".devices").clientWidth,
    ),
  );
  await page.setViewportSize({ width: 1440, height: 900 });
  await click("Stop simulation");
  console.log(
    "Object boxes, confidence adjustment, TFT output and mobile width passed",
  );
  await project("Face detection");
  await click("Run simulation");
  await page
    .locator(".vision-results")
    .getByText("face", { exact: true })
    .waitFor();
  await page.getByText("LED on", { exact: true }).waitFor();
  await click("Stop simulation");
  console.log("YuNet face detection with LED passed");
  await project("Motion switch");
  await click("Devices");
  await click("Run simulation");
  await click("Trigger motion");
  await page.getByText(/Relay on/).waitFor();
  await click("Clear motion");
  await page.getByText(/Relay off/).waitFor();
  await click("Stop simulation");
  await project("PIR camera trap");
  await click("Run simulation");
  await click("Trigger motion");
  await button("Download capture").waitFor();
  await click("Stop simulation");
  console.log("PIR input, relay and camera trap passed");
  await click("Build circuit");
  await click("Clear");
  for (const name of [
    "ILI9341 TFT LCD",
    "DHT22",
    "Relay module",
    "NeoPixel ring",
    "HC-SR501 PIR",
  ])
    await click(name);
  await click("3D preview");
  await page.waitForTimeout(700);
  await snap("modules");
  await page.getByRole("checkbox").check();
  await click("Apply circuit");
  await click("Devices");
  await click("Run simulation");
  await page
    .locator(".logs")
    .getByText(/22.*°C/)
    .first()
    .waitFor();
  await page.getByLabel("DHT temperature").fill("32");
  await page
    .locator(".logs")
    .getByText(/32.*°C/)
    .first()
    .waitFor();
  await page.waitForFunction(
    () =>
      document
        .querySelector(".raster.ring")
        ?.getContext("2d")
        .getImageData(80, 21, 1, 1).data[2] >= 30,
  );
  await click("Stop simulation");
  assert.deepEqual(errors, []);
  console.log(
    "New component library, generated program, DHT22 and NeoPixel output passed",
  );
} catch (e) {
  console.log(
    errors,
    await page
      .locator(".logs")
      .innerText({ timeout: 1500 })
      .catch(() => ""),
  );
  await snap("failure");
  throw e;
} finally {
  await browser.close();
  await server.close();
}
