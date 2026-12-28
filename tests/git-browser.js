import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";

const live = process.argv.includes("--live");
const base = live ? "https://codnivo.in" : "http://127.0.0.1:3292";
const server =
  !live &&
  spawn(process.execPath, ["server/server.js"], {
    env: {
      ...process.env,
      PORT: "3292",
      DB_PATH: ":memory:",
      GOOGLE_CLIENT_ID: "",
      OFFLINE_TUTOR: "true",
    },
  });
let browser;
try {
  if (server) await once(server.stdout, "data");
  browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(15000);
  for (const width of [1366, 390, 320, 820]) {
    await page.setViewportSize({ width, height: 830 });
    await page.goto(base + "/?page=compiler&track=git");
    const box = page.getByLabel("Enter Git command");
    await box.waitFor();
    const log = page.getByRole("log");
    const size = await box.evaluate((el) => [
      el.clientWidth,
      el.clientHeight,
      parseFloat(getComputedStyle(el).fontSize),
    ]);
    assert(
      size[0] > Math.min(width - 100, 420) && size[1] >= 48 && size[2] >= 16,
      JSON.stringify(size),
    );
    await box.fill("git init");
    await box.press("Enter");
    assert.match(await log.innerText(), /Initialized empty Git/);
    await box.fill("git add .");
    await box.press("End");
    await box.press("Shift+Enter");
    const message =
      "Support long commit messages in the interactive Git sandbox " +
      "a".repeat(55);
    const command = 'git commit -m "' + message + '"';
    await page.keyboard.insertText(command);
    assert.equal(await box.inputValue(), "git add .\n" + command);
    assert((await box.boundingBox()).height > size[1]);
    await page.getByRole("button", { name: "Run", exact: true }).click();
    assert.equal(await box.inputValue(), "");
    assert.match(
      await page.locator(".gitInspector").innerText(),
      /README.md \(clean\)/,
    );
    assert((await page.locator(".gitCommits").innerText()).includes(message));
    await box.fill("draft");
    await box.press("ArrowUp");
    assert.equal(await box.inputValue(), command);
    await box.press("ArrowDown");
    assert.equal(await box.inputValue(), "draft");
    await box.fill("git status");
    await box.press("Enter");
    assert.match(await log.innerText(), /clean/);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert(
      await page
        .locator(".gitLab")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
    await box.scrollIntoViewIfNeeded();
    if (process.env.GIT_SCREENSHOTS)
      await page.screenshot({ path: "/tmp/cod-frame/newgit" + width + ".jpg" });
    await box.fill("clear");
    await box.press("Enter");
    assert.equal(await log.innerText(), "");
    await page.getByRole("button", { name: "Run script" }).click();
    assert.match(await log.innerText(), /First commit/);
    console.log(
      width,
      size,
      "typing, multiline commands, history, clear and script passed",
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  if (server) server.kill();
}
