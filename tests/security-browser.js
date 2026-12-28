import assert from "node:assert/strict";
import { once } from "node:events";
import { spawn } from "node:child_process";
import { chromium } from "playwright";

const live = process.argv.includes("--live");
const origin = live ? "https://codnivo.in" : "http://127.0.0.1:3197";
const server = live
  ? null
  : spawn(process.execPath, ["server/server.js"], {
      env: {
        ...process.env,
        PORT: "3197",
        DB_PATH: ":memory:",
        DEV_OTP: "false",
      },
    });
let browser;
try {
  if (server) await once(server.stdout, "data");
  browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
  const page = await browser.newPage({
    viewport: { width: 1300, height: 960 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const requests = [];
  page.on("request", (request) => {
    if (request.url() === origin + "/api/me") requests.push(request);
  });
  if (!live)
    await page
      .context()
      .addCookies([{ name: "test", value: "local", url: origin }]);
  await page.goto(origin + "/security");
  const done = () =>
    page.waitForSelector("#refresh:enabled", { timeout: 14000 });
  await done();
  const score = page.locator("#score");
  console.log(
    await score.textContent(),
    await page
      .locator("li")
      .filter({ hasText: /Review|Unknown/ })
      .allTextContents(),
  );
  assert.equal(requests.length, 1);
  assert.equal(await requests[0].headerValue("cookie"), null);
  assert.equal(
    await page.locator(".badge[data-status=pass]").count(),
    live ? 12 : 11,
  );
  assert.equal(await page.locator("#reset").textContent(), "Disabled");
  assert.equal(
    await page.locator("#google").textContent(),
    live ? "Configured" : "Disabled",
  );
  await page.screenshot({ path: "/tmp/codnivo-security-desktop.png" });
  await page.emulateMedia({ colorScheme: "dark" });
  for (const width of [768, 390, 320]) {
    await page.setViewportSize({ width, height: 845 });
    assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
    if (width === 390)
      await page.screenshot({ path: "/tmp/codnivo-security-mobile.png" });
  }
  if (!live) {
    await page.route(origin + "/api/me", (route) => route.abort());
    await page.route(origin + "/", (route) =>
      route.fulfill({ status: 200, body: "" }),
    );
    await page.locator("#refresh").click();
    await done();
    assert.match(
      await score.textContent(),
      /2 of 12 checks passed · 3 unknown/,
    );
    assert.equal(await page.locator("#reset").textContent(), "Unknown");
    assert.equal(await page.locator(".badge[data-status=review]").count(), 7);
    await page.unrouteAll();
    await page.locator("#refresh").click();
    await done();
    assert.equal(await score.textContent(), "11 of 12 checks passed");
  }
  assert.deepEqual(errors, []);
  console.log("Security status and responsive layout passed");
} finally {
  await browser?.close();
  server?.kill();
}
