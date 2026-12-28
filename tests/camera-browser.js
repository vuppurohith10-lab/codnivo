import assert from "node:assert/strict";
import { once } from "node:events";
import { spawn } from "node:child_process";
import { chromium } from "playwright";

// Physical webcam access is opt-in. Never record frames or save a screenshot.
const real = process.argv.includes("--real-camera");
const live = process.argv.includes("--live");
const base = live ? "https://codnivo.in" : "http://127.0.0.1:3299";
const server = !live && spawn(process.execPath, ["server/server.js"], {
  env: { ...process.env, PORT: "3299", DB_PATH: ":memory:", GOOGLE_CLIENT_ID: "", OFFLINE_TUTOR: "true" },
});
let browser;
try {
  if (server) await once(server.stdout, "data");
  browser = await chromium.launch({
    channel: "chrome",
    headless: !real,
    args: real ? [] : ["--use-fake-device-for-media-stream", "--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await page.context().grantPermissions(["camera"], { origin: base });
  if (real) {
    await page.route("**/*", route => {
      const req = route.request();
      const local = new URL(req.url()).origin === base;
      return local && ["GET", "HEAD"].includes(req.method()) ? route.continue() : route.abort();
    });
  }
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  if (!real) page.on("console", m => { if (m.type() === "error") console.log(m.text().slice(0, 180)); });
  page.setDefaultTimeout(26000);
  await page.addInitScript(() => {
    window.videoRequests = [];
    window.videoTracks = [];
    const devices = navigator.mediaDevices;
    if (!devices) return;
    const request = devices.getUserMedia.bind(devices);
    devices.getUserMedia = constraints => {
      window.videoRequests.push({ audio: constraints.audio, gesture: navigator.userActivation.isActive });
      if (window.denyVideo) return Promise.reject(new DOMException("Denied", "NotAllowedError"));
      return request(constraints).then(stream => {
        window.videoTracks.push(...stream.getTracks());
        return stream;
      });
    };
  });
  for (const embedded of [true, false]) {
    await page.goto(base + (embedded ? "/?page=rpi&lesson=21" : "/pi-lab/?example=Camera%20preview"));
    const scope = embedded ? page.frameLocator(".rpiLabFrame iframe") : page;
    const btn = name => scope.getByRole("button", { name, exact: true });
    await btn("Devices").click();
    const status = scope.locator(".camera-status");
    await status.waitFor();
    const requests = () => status.evaluate(() => window.videoRequests);
    assert.equal((await requests()).length, 0);
    await status.evaluate(() => { window.denyVideo = true; });
    await btn("Enable camera").click();
    await scope.locator(".camera-status.unavailable").waitFor();
    assert.match(await status.innerText(), /denied/i);
    await status.evaluate(() => { window.denyVideo = false; });
    await btn("Enable camera").click();
    await scope.locator(".camera-status.live, .camera-status.unavailable").waitFor();
    assert.match(await status.innerText(), /System camera ready/i);
    const dimensions = await status.evaluate(async () => {
      const video = document.querySelector("video");
      const start = video.currentTime;
      await new Promise(resolve => setTimeout(resolve, 800));
      return [video.videoWidth, video.videoHeight, video.currentTime - start];
    });
    assert(dimensions.every(n => n > 0), "No advancing webcam frames");
    console.log(real ? "Webcam" : "Synthetic", dimensions.slice(0, 2).join("×"), "frames advancing");
    await btn("Turn off").click();
    assert.equal(await scope.locator("video").count(), 0);
    assert.equal(await status.evaluate(() => window.videoTracks[0].readyState), "ended");
    await btn("Run simulation").click();
    try {
      await scope.getByLabel("Pi camera preview").first().waitFor({timeout: 34000});
    } catch (error) {
      if (!real) console.error((await scope.locator("body").innerText()).slice(-850));
      throw error;
    }
    await btn("Stop simulation").click();
    await scope.locator("video").waitFor({state:"detached"});
    assert.deepEqual(
      await status.evaluate(() => window.videoTracks.map(t => [t.kind, t.readyState])),
      [["video", "ended"], ["video", "ended"]],
    );
    assert.deepEqual(await requests(), Array(3).fill({ audio: false, gesture: true }));
    console.log(embedded ? "Embedded" : "Standalone", "camera denial, retry, preview and release passed");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  if (server) server.kill();
}
