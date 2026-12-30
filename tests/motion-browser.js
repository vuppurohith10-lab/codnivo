import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { chromium } from "playwright";

const live = process.argv.includes("--live");
const url = live ? "https://codnivo.in" : "http://127.0.0.1:3291";
const server = live
  ? null
  : spawn(process.execPath, ["server/server.js"], {
      env: {
        ...process.env,
        DB_PATH: ":memory:",
        PORT: "3291",
        OFFLINE_TUTOR: "true",
        GOOGLE_CLIENT_ID: "",
      },
    });
let browser;
try {
  if (server) await once(server.stdout, "data");
  browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  const p = await browser.newPage({
    viewport: { width: 1330, height: 910 },
    reducedMotion: "no-preference",
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(15000);
  await p.goto(url);
  const button = (name) => p.getByRole("button", { name, exact: true });
  const signal = p.locator(".intro .wave").first();
  const animation = (locator) =>
    locator.evaluate((el) => getComputedStyle(el).animationName);
  assert.equal(await animation(signal), "send-signal");
  assert.equal(await p.locator(".authTracks a").count(), 10);
  await p.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(await animation(signal), "none");
  await button("Explore courses").click();
  await p.locator(".featuredTabs[data-placed]").waitFor();
  await p.emulateMedia({ reducedMotion: "no-preference" });
  await p.evaluate(() => document.fonts.ready);
  const cards = p.locator(".featuredCard");
  const names = await cards.evaluateAll((items) =>
    items.map((el) => getComputedStyle(el).viewTransitionName),
  );
  assert.equal(new Set(names).size, 10);
  // A disabled or invalid transition can still deliver the correct DOM.
  // Check the ready promise for real, including both new tracks.
  await p.evaluate(() => {
    const start = document.startViewTransition.bind(document);
    document.startViewTransition = (...args) => {
      const transition = start(...args);
      window.categoryReady = transition.ready.then(
        () => true,
        () => false,
      );
      return transition;
    };
  });
  for (const name of ["Hardware labs", "Software", "All"]) {
    await p.evaluate(() => {
      window.categoryReady = null;
    });
    await p.getByRole("tab", { name, exact: true }).click();
    assert.equal(await p.evaluate(() => window.categoryReady), true);
  }
  const card = cards.first();
  await p.waitForTimeout(500);
  const rect = await card.boundingBox();
  await card.hover({ position: { x: 18, y: 40 } });
  await p.waitForTimeout(270);
  assert.deepEqual(await card.boundingBox(), rect);
  assert.notEqual(
    await card
      .locator("img")
      .evaluate((img) => getComputedStyle(img).transform),
    "none",
  );
  for (const width of [320, 390, 760, 821, 960, 1180, 1366]) {
    await p.setViewportSize({ width, height: 900 });
    await p.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        ),
    );
    assert(
      await p.evaluate(() =>
        ["header nav", ".featuredTabs", "body"].every((selector) => {
          const el = document.querySelector(selector);
          return el.scrollWidth <= el.clientWidth + 1;
        }),
      ),
      "Overflow at " + width,
    );
  }
  await card.click();
  await button("Bookmark lesson").click();
  assert.equal(
    await animation(p.locator(".crumb .bookmarked svg")),
    "save-mark",
  );
  await p.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(await animation(p.locator(".crumb .bookmarked svg")), "none");
  await p.goto(url + "/?page=compiler&track=arduino");
  const canvas = p.locator(".benchWorld canvas");
  await canvas.scrollIntoViewIfNeeded();
  await p.locator(".benchWorld canvas[data-ready]").waitFor();
  await p.waitForTimeout(220);
  await canvas.evaluate((el) => {
    window.renders = 0;
    // Draw-call counts can stay constant while the camera moves.
    const gl = el.getContext("webgl2");
    const clear = gl.clear.bind(gl);
    gl.clear = (mask) => {
      if (mask & gl.COLOR_BUFFER_BIT) window.renders++;
      clear(mask);
    };
  });
  const count = async (name) => {
    await p.evaluate(() => {
      window.renders = 0;
    });
    await button(name).click();
    await p.waitForFunction(() => window.renders > 0);
    await p.waitForTimeout(550);
    return p.evaluate(() => window.renders);
  };
  assert.equal(await count("Top view"), 1);
  await p.emulateMedia({ reducedMotion: "no-preference" });
  assert((await count("Reset view")) > 1);
  const frames = await p.evaluate(() => window.renders);
  await p.waitForTimeout(200);
  assert.equal(
    await p.evaluate(() => window.renders),
    frames,
    "Camera did not settle",
  );
  assert.deepEqual(errors, []);
  console.log(
    "Ten-track transitions, hover stability, responsive layout, saved feedback, reduced motion and camera settling passed",
  );
} finally {
  await browser?.close();
  server?.kill();
}
