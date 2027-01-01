// SPDX-License-Identifier: AGPL-3.0-only
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { chromium } from "playwright";

const local = "http://127.0.0.1:3179";
const official = "https://codnivo.in";
const alias = "https://www.codnivo.in";
const copy = "https://codnivo.in.an-independent-learning-platform.example";
const server = spawn(process.execPath, ["server/server.js"], {
  env: {
    ...process.env,
    PORT: "3179",
    DB_PATH: ":memory:",
    GOOGLE_CLIENT_ID: "",
    OFFLINE_TUTOR: "true",
  },
});
let browser;
try {
  await once(server.stdout, "data");
  browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ serviceWorkers: "block" });
  page.setDefaultTimeout(9000);
  const errors = [];
  const requests = [];
  page.on("pageerror", (error) => errors.push(error.message));
  // Simulate different addresses with the exact same local production build.
  // No DNS, live APIs, account credentials or external requests are needed.
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    requests.push(url);
    if (![local, official, alias, copy].includes(url.origin))
      return route.abort();
    const response = await route.fetch({
      url: local + url.pathname + url.search,
      maxRedirects: 0,
    });
    return route.fulfill({ response });
  });
  const pages = [
    "/",
    "/admin",
    "/pi-lab/index.html",
    "/pi-lab/shell.html",
    "/contact",
    "/security",
    "/privacy",
    "/syllabus/c",
    "/learn/2d-arrays",
  ];
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of pages) {
      await page.goto(copy + path + "?next=private-value#secret");
      await page.getByRole("heading", { name: /unofficial copy/ }).waitFor();
      assert.equal(await page.locator("bdi").textContent(), copy);
      assert.equal(
        await page.locator("form,input,iframe,canvas,#root").count(),
        0,
      );
      assert.equal(
        await page.locator(".primary").getAttribute("href"),
        official + "/",
      );
      assert.equal(
        await page.locator(".primary").getAttribute("rel"),
        "noreferrer",
      );
      assert.equal(
        await page.locator("footer a").first().getAttribute("href"),
        official + "/security#report",
      );
      assert.doesNotMatch(
        await page.locator("body").innerText(),
        /private-value|secret/,
      );
      assert.equal(
        await page.locator("meta[name=robots]").getAttribute("content"),
        "noindex, nofollow",
      );
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        path,
      );
      assert.equal(
        await page
          .locator(".primary")
          .evaluate((a) => getComputedStyle(a).display),
        "flex",
        path,
      );
      if (path === "/")
        await page.screenshot({
          path: "/tmp/codnivo-guard-" + width + ".png",
          fullPage: true,
        });
    }
  }
  assert.deepEqual(errors, []);
  assert(
    requests.every(
      (url) => url.origin === copy && !url.pathname.startsWith("/api/"),
    ),
  );
  await page.goto(copy + "/source");
  assert.match(
    await page.locator("body").innerText(),
    /GNU Affero General Public License/,
  );
  requests.length = 0;
  await page.goto(alias + "/security?test=ok#report");
  await page.waitForURL(official + "/security?test=ok#report");
  await page.locator("#refresh:enabled").waitFor();
  assert(
    !requests.some(
      (url) => url.origin === alias && url.pathname.startsWith("/api/"),
    ),
  );
  await page.goto(copy);
  await page.locator(".primary").click();
  await page.waitForURL(official + "/");
  await page.locator(".authBadge").waitFor();
  assert.match(await page.locator(".authBadge").innerText(), /codnivo\.in/i);
  assert.equal(await page.evaluate(() => document.referrer), "");
  await page.setViewportSize({ width: 320, height: 780 });
  assert(await page.locator(".authBadge").isVisible());
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.goto(local);
  await page.locator("input[type=password]").waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Unofficial copy blocked on 9 pages at 2 widths, official site, www and localhost passed",
  );
} finally {
  await browser?.close();
  server.kill();
}
