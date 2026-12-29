import { chromium } from "playwright";
import { once } from "node:events";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
const live = process.argv.includes("--live");
const origin = live ? "https://codnivo.in" : "http://127.0.0.1:3265";
const server = live
  ? null
  : spawn(process.execPath, ["server/server.js"], {
      env: { ...process.env, PORT: "3265", DB_PATH: ":memory:" },
    });
let browser;
try {
  if (server) await once(server.stdout, "data");
  browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage();
  const errors = [];
  // A failed Three.js program only logs to the console. A ready canvas can
  // still be missing the whole cable layer on the fallback renderer.
  page.on("console", (message) => {
    if (/Shader Error|program not valid|INVALID_OPERATION|Multiple instances of Three/.test(message.text()))
      errors.push(message.text());
  });
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  page.setDefaultTimeout(16000);
  const b = (name) => page.getByRole("button", { name, exact: true });
  const click = async (name) => b(name).click();
  const ready = async () => {
    await page
      .locator(".benchWorld canvas")
      .evaluate((el) =>
        el.scrollIntoView({ behavior: "instant", block: "center" }),
      );
    await page
      .locator(".benchWorld canvas[data-ready]")
      .waitFor()
      .catch(async (error) => {
        console.error(
          "Canvas",
          await page.locator(".benchWorld canvas").boundingBox(),
          await page.locator(".benchFailure").count(),
        );
        await page.screenshot({ path: "/tmp/cdn-builder-failure.png" });
        throw error;
      });
  };
  for (const [track, width] of [
    ["arduino", 1440],
    ["esp32", 1090],
    ["pico", 390],
    ["stm32", 1280],
  ]) {
    if (process.env.TEST_BOARD && process.env.TEST_BOARD !== track) continue;
    await page.setViewportSize({ width, height: 960 });
    await page.goto(origin + "/?page=compiler&track=" + track);
    await ready();
    const canvas = page.locator(".benchWorld canvas");
    const circuitCalls = Number(await canvas.getAttribute("data-draws"));
    await click("Board view");
    await page.waitForFunction((calls) => {
      const el = document.querySelector(".benchWorld canvas");
      return el.dataset.view === "board" && Number(el.dataset.draws) < calls;
    }, circuitCalls);
    assert.equal(await page.locator(".wireFilter").count(), 0);
    await click("Top view");
    await page.waitForFunction((calls) => {
      const el = document.querySelector(".benchWorld canvas");
      return el.dataset.view === "circuit" && Number(el.dataset.draws) === calls;
    }, circuitCalls);
    await click("Reset view");
    const original = await page.locator("textarea[name=sketch]").inputValue();
    await page.evaluate(() => {
      window.testCanvas = document.querySelector(".benchWorld canvas");
      window.lost = 0;
      window.testCanvas.addEventListener(
        "webglcontextlost",
        () => window.lost++,
      );
    });
    await click("Add component");
    await page.locator(".netPreview").waitFor();
    await click("Close");
    await click("Build circuit");
    await page.locator(".builderLibrary").waitFor();
    await page.waitForFunction(() =>
      [...document.querySelectorAll(".benchPickerTypes img")].every(
        (i) => i.naturalWidth > 0,
      ),
    );
    await page.waitForTimeout(350);
    await page.screenshot({ path: "/tmp/cdn-build-" + track + ".png" });
    await click("Start empty");
    await ready();
    await click("Undo");
    await ready();
    await click("Redo");
    await ready();
    await click("Cancel");
    assert.equal(
      await page.locator("textarea[name=sketch]").inputValue(),
      original,
    );
    const enter = name => b(name).press("Enter");
    await enter("Build circuit");
    await enter("Start empty");
    for (const type of ["LED", "Potentiometer", "Servo Motor"]) {
      await enter(type);
      await enter("Add to board");
      await ready();
    }
    const search = page.getByRole("searchbox", { name: "Search components" });
    await search.fill("tft");
    assert.equal(await page.locator(".benchPickerTypes button").count(), 1);
    await click("Clear search");
    const move = page.locator('.builtRow button[aria-label^="Move "]').first();
    const bank = await move.getAttribute("aria-label");
    await page.getByRole("button", { name: /^Disconnect / }).last().press("Enter");
    await ready();
    await page.locator(".builtRow button:focus").waitFor();
    await enter("Undo");
    await ready();
    await move.press("Enter");
    await ready();
    assert.notEqual(await move.getAttribute("aria-label"), bank);
    await enter("Undo");
    await ready();
    assert.equal(await move.getAttribute("aria-label"), bank);
    await page.locator(".builtRow button").first().press("Enter");
    assert.match(await page.locator(".placementGuide").innerText(), /GND → [AJ]\d+/);
    await page.locator("canvas[data-focus]").waitFor();
    await click("Reset view");
    await page
      .getByRole("button", { name: /^Rewire / })
      .first()
      .press("Enter");
    const pin = page
      .locator(".padButtons button:not(:disabled)[aria-pressed=false]")
      .first();
    await pin.press("Enter");
    await enter("Update connection");
    await ready();
    await page.getByRole("button", { name: /^Studio lighting:/ }).click();
    if (!live) {
      let times = [];
      for (let i = 0; i < 6; i++) {
        for (const action of ["Undo", "Redo"]) {
          const t = performance.now();
          await click(action);
          await ready();
          times.push(performance.now() - t);
        }
      }
      console.log(
        track,
        "12 edits including click and redraw, median ms",
        Math.round(times.sort((a, b) => a - b)[6]),
      );
    }
    assert(
      await page.evaluate(
        () =>
          window.testCanvas === document.querySelector(".benchWorld canvas") &&
          !window.lost,
      ),
    );
    await page.getByRole("checkbox", { name: /Generate starter/ }).check();
    await enter("Apply circuit");
    await ready();
    const generated = await page.locator("textarea[name=sketch]").inputValue();
    assert.match(generated, /Codnivo simulator/);
    const file = await page
      .locator(".netSummary a[download]")
      .getAttribute("href");
    const json = JSON.parse(decodeURIComponent(file.split(",")[1]));
    assert.equal(json.parts.filter((part) => part.type === "servo").length, 1);
    assert(
      json.connections.some(([a, b]) => a.includes("GND") || b.includes("GND")),
    );
    await click("Start");
    await page.waitForFunction(() =>
      /Dial .* =/.test(document.querySelector(".benchSerial pre").innerText),
    );
    await click("Stop");
    await page.screenshot({ path: "/tmp/cdn-circuit-" + track + ".png" });
    await click("Undo build");
    assert.equal(
      await page.locator("textarea[name=sketch]").inputValue(),
      original,
    );
    await enter("Build circuit");
    await enter("Start empty");
    await click("Pushbutton");
    await click("Add to board");
    await click("Apply circuit");
    await page.reload();
    await ready();
    assert.equal(await page.locator(".ardParts .ardPart").count(), 1);
    assert.equal(
      await page.locator("textarea[name=sketch]").inputValue(),
      original,
    );
    await click("Build circuit");
    for (const w of [320, 390, 768, 940, 1280]) {
      await page.setViewportSize({ width: w, height: 900 });
      await page.waitForFunction(
        () => document.documentElement.scrollWidth <= innerWidth,
        null,
        { timeout: 3000 },
      );
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        track + " overflow at " + w,
      );
    }
    console.log(
      track,
      "builder, display, session, generated sketch and rollback passed",
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  server?.kill();
}
