import assert from "node:assert/strict";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import { preview } from "vite";

// Feed a known red frame through Chromium's actual getUserMedia pipeline.
// Never request the tester's personal camera.
const folder = await mkdtemp(join(tmpdir(), "pi-camera-"));
const source = join(folder, "red.y4m");
const area = 320 * 240;
const frame = Buffer.concat([
  Buffer.from("FRAME\n"),
  Buffer.alloc(area, 81),
  Buffer.alloc(area / 4, 90),
  Buffer.alloc(area / 4, 240),
]);
await writeFile(
  source,
  Buffer.concat([
    Buffer.from("YUV4MPEG2 W320 H240 F30:1 Ip A1:1 C420jpeg\n"),
    ...Array(15).fill(frame),
  ]),
);
const server = await preview({ preview: { host: "127.0.0.1", port: 4247 } });
const browser = await chromium.launch({
  args: [
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
    "--use-file-for-fake-video-capture=" + source,
  ],
});
const page = await browser.newPage({ permissions: ["camera"] });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.setDefaultTimeout(35000);
const click = (name) => page.getByRole("button", { name, exact: true }).click();
const logs = (text) =>
  page.locator(".logs").getByText(text, { exact: false }).first().waitFor();
const open = async (code, isolated = true) => {
  if (!isolated)
    await page.route("**/*", async (route) => {
      const response = await route.fetch();
      const headers = response.headers();
      delete headers["cross-origin-embedder-policy"];
      delete headers["cross-origin-opener-policy"];
      await route.fulfill({ response, headers });
    });
  await page.goto(server.resolvedUrls.local[0]);
  assert.equal(await page.evaluate(() => crossOriginIsolated), isolated);
  if (code) {
    await page.locator("input[type=file]").setInputFiles({
      name: "camera.json",
      mimeType: "application/json",
      buffer: Buffer.from(
        JSON.stringify({
          parts: [{ kind: "camera", model: "Camera Module 3" }],
          code,
        }),
      ),
    });
    // File.text() completes asynchronously. Wait for the dialog or imported
    // source before interacting with the workbench.
    const replace = page.getByRole("button", { name: "Replace", exact: true });
    const imported = page
      .locator(".cm-content")
      .getByText(isolated ? "test.png" : "BGR verified", { exact: false })
      .first();
    await replace.or(imported).first().waitFor();
    if (await replace.isVisible()) await click("Replace");
    await imported.waitFor();
  } else {
    await click("Examples");
    await page
      .locator(".menu button")
      .filter({ hasText: "Camera preview" })
      .click();
  }
  await click("Devices");
  assert.equal(await page.getByLabel("Camera source").inputValue(), "system");
  assert.equal(await page.evaluate(() => window.requests.length), 0);
};
try {
  await page.addInitScript(() => {
    window.requests = [];
    window.tracks = [];
    const original = navigator.mediaDevices.getUserMedia.bind(
      navigator.mediaDevices,
    );
    navigator.mediaDevices.getUserMedia = async (constraints) => {
      window.requests.push(constraints);
      if (window.deny) throw new DOMException("blocked", "NotAllowedError");
      const stream = await original(constraints);
      window.tracks.push(...stream.getTracks());
      if (window.delay)
        await new Promise((resolve) => (window.allow = resolve));
      return stream;
    };
  });
  await open();
  await click("Run simulation");
  await logs("Camera frame");
  await page.locator(".camera-status.live").waitFor();
  await page.locator(".module.camera canvas.preview").waitFor();
  const rgb = await page
    .locator(".module.camera canvas.preview")
    .evaluate((c) => [...c.getContext("2d").getImageData(30, 30, 1, 1).data]);
  assert.ok(rgb[0] > 230 && rgb[1] < 25 && rgb[2] < 25, JSON.stringify(rgb));
  assert.deepEqual(
    await page.evaluate(() => window.requests.map((r) => r.audio)),
    [false],
  );
  await page.screenshot({ path: "/tmp/codnivo-webcam.png" });
  await page.getByLabel("Brightness", { exact: true }).fill("50");
  await page.waitForFunction(() => {
    const red = document
      .querySelector(".camera .preview")
      ?.getContext("2d")
      .getImageData(30, 30, 1, 1).data[0];
    return red > 110 && red < 140;
  });
  await page.getByLabel("Brightness", { exact: true }).fill("100");
  await click("Stop simulation");
  await page.waitForFunction(() => window.tracks[0].readyState === "ended");
  console.log("System video only, red Picamera2 preview and Stop passed", rgb);
  await page.evaluate(() => (window.deny = true));
  await click("Run simulation");
  await logs("Camera permission denied");
  await page.locator(".state.Error").waitFor();
  await page.getByLabel("Camera source").selectOption("virtual");
  await click("Run simulation");
  await logs("Camera frame");
  assert.equal(await page.evaluate(() => window.requests.length), 2);
  await click("Stop simulation");
  console.log("Permission denial and explicit virtual fallback passed");
  await open(`from picamera import PiCamera
from time import sleep
cam=PiCamera()
cam.capture("test.png")
from PIL import Image
r,g,b=Image.open("test.png").getpixel((100,100))
assert r>230 and g<25 and b<25
cam.close()
print("closed")
sleep(30)`);
  await click("Run simulation");
  await logs("closed");
  await page.waitForFunction(() => window.tracks[0].readyState === "ended");
  await page.locator(".state.Running").waitFor();
  await click("Stop simulation");
  await page.evaluate(() => (window.delay = true));
  await click("Run simulation");
  await page.waitForFunction(() => !!window.allow);
  await click("Stop simulation");
  await page.evaluate(() => window.allow());
  await page.waitForFunction(() => window.tracks[1].readyState === "ended");
  console.log("PiCamera.close and Stop during permission request passed");
  await open(
    `import cv2
c=cv2.VideoCapture(0)
ok,f=c.read()
assert ok and f.shape==(360,640,3)
b,g,r=f[100,100]
assert r>230 and b<25 and g<25, (b,g,r)
c.release()
print("BGR verified")`,
    false,
  );
  await click("Run simulation");
  await logs("BGR verified");
  await page.locator(".state.Finished").waitFor();
  await page.waitForFunction(() => window.tracks[0].readyState === "ended");
  assert.deepEqual(errors, []);
  console.log("Non-isolated JSPI and OpenCV BGR video capture passed");
  await click("Examples");
  await page
    .locator(".menu button")
    .filter({ hasText: "Live object detection" })
    .click();
  await click("Replace");
  await click("Run simulation");
  await page.locator(".vision-results").getByText("NanoDet").waitFor();
  await page.locator(".camera .preview").waitFor();
  await page.waitForFunction(
    () =>
      document
        .querySelector(".raster.tft")
        ?.getContext("2d")
        .getImageData(160, 120, 1, 1).data[0] > 220,
  );
  await click("Stop simulation");
  await page.waitForFunction(() =>
    window.tracks.every((t) => t.readyState === "ended"),
  );
  assert.deepEqual(errors, []);
  console.log("System camera → NanoDet → TFT passed");
} catch (e) {
  console.log(
    errors,
    await page
      .locator(".logs")
      .innerText({ timeout: 1500 })
      .catch(() => ""),
  );
  throw e;
} finally {
  await browser.close();
  await server.close();
  await rm(folder, { recursive: true, force: true });
}
