import assert from "node:assert/strict";
import { once } from "node:events";
import { spawn } from "node:child_process";
import { chromium } from "playwright";
const live = process.argv.includes("--live");
const origin = live ? "https://codnivo.in" : "http://127.0.0.1:3167";
const server = live
  ? null
  : spawn(process.execPath, ["server/server.js"], {
      env: { ...process.env, DB_PATH: ":memory:", PORT: "3167" },
    });
let browser;
try {
  if (server) await once(server.stdout, "data");
  browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
  const page = await browser.newPage({
    viewport: { width: 1340, height: 920 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const reports = [];
  page.on("response", (r) => {
    if (r.url() === origin + "/api/admin") reports.push(r.status());
  });
  let granted = false;
  if (!live) {
    await page.route("https://accounts.google.com/gsi/client", (route) =>
      route.fulfill({
        contentType: "text/javascript",
        body: `window.google={accounts:{id:{
        initialize(options){this.options=options},
        renderButton(target){const button=document.createElement("button");button.textContent="Sign in with Google";
        button.onclick=()=>this.options.callback({credential:"sample"});target.append(button)}
      }}}`,
      }),
    );
    await page.route(origin + "/api/admin", async (route) => {
      const req = route.request();
      assert.equal(req.headers().origin, origin);
      const { action } = req.postDataJSON();
      if (action === "login" || action === "logout") {
        granted = action === "login";
        return route.fulfill({ json: {} });
      }
      if (!granted)
        return route.fulfill({
          status: 401,
          json: { client: "fixture", nonce: "test" },
        });
      await route.fulfill({
        json: {
          accounts: { total: 1000, saved: 796, google: 714, password: 286 },
          sessions: { total: 146, accounts: 125 },
          usage: { requests: 1217, blocked: 21 },
          security: { ai: true, encryption: true, reset: false },
          now: Date.now(),
          expires: Date.now() + 900000,
        },
      });
    });
  }
  const response = await page.goto(origin + "/admin");
  if (live) {
    assert.match(response.headers()["x-robots-tag"], /noindex/);
    assert.match(response.headers()["cache-control"], /no-store/);
    await page
      .locator(".googleButton iframe")
      .first()
      .waitFor({ timeout: 16000 });
  } else await page.getByText("Sign in with Google").waitFor();
  assert.deepEqual(reports, [401]);
  assert.equal(await page.locator(".dash").count(), 0);
  await page.screenshot({ path: "/tmp/codnivo-admin-gate.png" });
  const checkSize = async (width, screen) => {
    await page.setViewportSize({ width, height: 900 });
    assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
    if (width === 390 || width === 1340)
      await page.screenshot({
        path: "/tmp/codnivo-" + screen + width + ".png",
        fullPage: true,
      });
  };
  for (const w of [390, 320]) await checkSize(w, "admin-login");
  if (!live) {
    await page.getByText("Sign in with Google").click();
    await page.locator(".dash").waitFor();
    for (const w of [1340, 768, 390, 320]) await checkSize(w, "admin");
    await page.getByText("Refresh").click();
    await page.getByText("Sign out of admin").click();
    await page.waitForURL(origin + "/");
    assert.equal(granted, false);
  }
  assert.deepEqual(errors, []);
  console.log(
    live
      ? "Public admin sign-in and anonymous access restrictions verified"
      : "Admin sign-in, mobile and desktop layout, refresh and logout passed",
  );
} finally {
  await browser?.close();
  server?.kill();
}
