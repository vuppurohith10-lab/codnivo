import { assessments } from "../src/courses/c/assessments.js";
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
const server = spawn(process.execPath, ["server/server.js"], {
  env: {
    ...process.env,
    PORT: "3193",
    DB_PATH: ":memory:",
    DEV_OTP: "true",
    OFFLINE_TUTOR: "true",
  },
});
let log = "";
server.stdout.on("data", (d) => (log += d));
server.stderr.on("data", (d) => console.log(String(d)));
const browser = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1024 },
  });
  page.setDefaultTimeout(15000);
  page.on("pageerror", (e) => console.error(e));
  page.on("console", (m) => console.log(m.text().slice(0, 160)));
  await new Promise((r) => setTimeout(r, 350));
  const blocked = await browser.newPage();
  await blocked.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw Error("Storage blocked");
      },
    }),
  );
  await blocked.goto("http://127.0.0.1:3193/?lesson=12&tab=coding");
  await blocked.locator(".codingNav").waitFor({ timeout: 10000 });
  await blocked.getByTitle("Toggle theme").click();
  await blocked.close();
  await page.goto("http://127.0.0.1:3193");
  await page.getByText("Welcome back", { exact: true }).waitFor();
  await page.getByText("Continue as guest").waitFor();
  assert.equal(
    await page.getByRole("button", { name: "Continue with Google" }).count(),
    0,
  );
  await page.getByRole("button", { name: "Forgot password?" }).click();
  await page.getByRole("button", { name: "Back to sign in" }).click();
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [
    [1366, 850],
    [390, 844],
    [1024, 768],
    [1600, 800],
  ]) {
    await page.setViewportSize({ width, height });
    assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
    await page.screenshot({
      animations: "disabled",
      path: "/tmp/login" + width + ".png",
      fullPage: true,
    });
  }
  await page.setViewportSize({ width: 1440, height: 1024 });
  await page.getByText("Continue as guest").click();
  await page.locator(".featuredHub").waitFor();
  await page.locator(".featuredCard").first().click();
  await page.waitForSelector(".hero");
  await page.evaluate(() => document.fonts.ready);
  async function checkNotes(term) {
    assert.ok((await page.locator(".walkthrough").innerText()).length >= 100);
    assert.ok((await page.locator(".keywords dt").count()) >= 3);
    assert.ok(
      (await page.locator(".keywords dt").allInnerTexts()).includes(term),
    );
    assert.ok(
      await page
        .locator(".keywords")
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
    );
  }
  await checkNotes("printf");
  await page.locator(".askNivo").click();
  await page.getByText("Explain this lesson simply", { exact: true }).click();
  await page.locator(".bubble.notes").waitFor();
  await page.getByTitle("Clear conversation").click();
  await page.route(
    "**/api/tutor",
    (r) =>
      r.fulfill({
        json: { text: "printf writes formatted text to the display." },
      }),
    { times: 1 },
  );
  await page
    .getByLabel("Ask Nivo", { exact: true })
    .fill("What does printf do?");
  await page.getByLabel("Send question").click();
  await page.locator(".bubble.assistant").waitFor();
  assert.equal(
    await page
      .locator(".bubble.assistant")
      .evaluate((el) => getComputedStyle(el).position),
    "static",
  );
  await page
    .locator(".chat")
    .screenshot({ path: "/tmp/tutor-dialog.png", animations: "disabled" });
  await page.getByTitle("Close tutor").click();
  await page.locator(".askNivo").waitFor();
  await page.locator(".moduleTabs button").last().click();
  assert.match(page.url(), /lesson=0&tab=coding/);
  // A lesson explanation stays available in its original tab. Graded work
  // gets a clean conversation with the hint policy and no previous answers.
  assert.equal(await page.locator(".bubble.assistant").count(), 0);
  await page.locator(".askNivo").click();
  await page.getByText("Give me a hint", { exact: true }).waitFor();
  await page.getByTitle("Close tutor").click();
  await page.goBack();
  await page.locator(".hero").waitFor();
  assert.equal(await page.locator(".bubble.assistant").count(), 1);
  assert.match(await page.locator(".bubble.assistant").innerText(), /printf writes/);
  await page.goForward();
  await page.locator(".codingNav").waitFor();
  await page.goBack();
  await page.locator(".hero").waitFor();
  await page.screenshot({ animations: "disabled", path: "/tmp/cod.png" });
  const click = (t) => page.getByText(t, { exact: true }).first().click();
  const fill = (n, t) => page.locator("input[name=" + n + "]").fill(t);
  const platform = page.getByLabel("Practice environment");
  const next = () => page.getByTitle("Next lesson", { exact: true }).click();
  const previous = () =>
    page.getByTitle("Previous lesson", { exact: true }).click();
  async function checkPractice(correct, file) {
    const box = page.locator(".practice");
    const answers = box.locator(".answers button");
    assert.equal(await answers.count(), 3);
    const choices = await answers.allTextContents();
    const match = choices.findIndex((c) => c.endsWith(correct));
    assert.ok(match >= 0);
    const bar = page.locator('[role="progressbar"]');
    const progress = await bar.getAttribute("aria-valuenow");
    await answers.nth((match + 1) % 3).click();
    assert.match(await box.getByRole("status").innerText(), /Try again/);
    await answers.nth(match).click();
    assert.match(await box.getByRole("status").innerText(), /Correct!/);
    assert.equal(await bar.getAttribute("aria-valuenow"), progress);
    assert.match(await box.locator("a").getAttribute("href"), /^https:/);
    await box.screenshot({
      animations: "disabled",
      path: "/tmp/" + file + ".png",
    });
    await box.getByRole("button", { name: "Reset", exact: true }).click();
    assert.equal(await box.getByRole("status").innerText(), "");
    assert.ok(await page.locator(".exampleLinks").isVisible());
    assert.ok(await box.evaluate((el) => el.scrollWidth <= el.clientWidth));
  }
  await checkPractice("printf", "practice-intro");
  const heading = () => page.locator("h1").innerText();
  await next();
  assert.equal(await heading(), "Your first C program");
  await previous();
  for (const [key, steps] of Object.entries({
    Windows: [
      "Check for GCC",
      "Install GCC with MSYS2",
      "Add GCC to Windows Path",
    ],
    macOS: ["Install Clang on macOS"],
    Linux: ["Install GCC on Linux"],
  })) {
    await platform.selectOption(key);
    if ((await heading()) !== "Install VS Code") await click("Install VS Code");
    assert.equal(await heading(), "Install VS Code");

    assert.match(await page.locator(".row").innerText(), /^0 of 157/);

    await checkNotes("Editor");
    await click("Open the VS Code terminal");
    for (const step of steps) {
      await next();
      assert.equal(await heading(), step);
    }
    await next();
    assert.equal(await heading(), "Your first C program");
    assert.match(
      await page.locator(".shell").first().innerText(),
      key === "macOS" ? /clang -std=c17/ : /gcc -std=c17/,
    );
    await previous();
    assert.equal(await heading(), steps.at(-1));
    if (key === "Windows") {
      await page.getByTitle("Bookmark lesson").click();
      await platform.selectOption("Browser");
      await click("Saved");
      await click("Setup guide · Add GCC to Windows Path");
      assert.equal(await platform.inputValue(), "Windows");
      await page.getByTitle("Remove bookmark").click();
    }
  }
  await platform.selectOption("Browser");
  await previous();
  assert.equal(await heading(), "Introduction to C");
  const source = page.getByLabel("C source code");
  await click("Run example");
  await source.fill(
    (await source.inputValue()).replace(
      "Hello! Ready to brew?",
      "Your coffee is ready!",
    ),
  );
  await click("Run code");
  await page.waitForFunction(
    () =>
      document
        .querySelector(".out")
        ?.innerText.includes("Your coffee is ready"),
    null,
    { timeout: 30000 },
  );
  await click("Back to Introduction to C");
  await page.getByTitle("Bookmark lesson").click();
  await click("Mark as complete");
  await page.getByTitle("Toggle theme").click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ animations: "disabled", path: "/tmp/mob.png" });
  await click("Sign in");
  await click("Create account");
  await fill("name", "Test");
  await fill("email", "test@example.com");
  await fill("password", "somethinglong");
  await page.locator("form .orange").click();
  const start = page.getByRole("button", {
    name: /Start your first course|Continue where you left off/,
  });
  await start.waitFor();
  assert.equal(await page.locator(".featuredCard:visible").count(), 10);
  assert.equal(await page.evaluate(() => localStorage.getItem("guest")), null);
  assert.equal(await page.locator(".hero").count(), 0);
  await page.screenshot({
    path: "/tmp/library-mobile.png",
    animations: "disabled",
  });
  assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  await click("Test");
  await click("Sign out");
  await click("Forgot password?");
  await fill("email", "test@example.com");
  await click("Send code");
  await page.waitForSelector("input[name=otp]");
  await fill("otp", "000000");
  await fill("password", "changedpassword");
  await click("Reset password");
  await page.getByText("Invalid or expired code.").waitFor();
  await fill("otp", log.match(/code: (\d+)/)[1]);
  await fill("password", "changedpassword");
  await click("Reset password");
  await page.getByText("Password updated. Sign in to continue.").waitFor();
  await fill("password", "changedpassword");
  await page.locator("form .orange").click();
  await click("Test");
  await page.getByTitle("Close", { exact: true }).click();
  await page.reload();
  await start.waitFor();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.screenshot({ path: "/tmp/library.png", animations: "disabled" });
  await start.click();
  await page.locator(".hero").waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await page.getByText("Test", { exact: true }).first().waitFor();
  assert.equal(
    await page
      .locator(".progress .row")
      .innerText()
      .then((x) => x.startsWith("1 of 157")),
    true,
  );
  await click("Saved");
  await click("Lesson 01 · Introduction to C");

  const tab = (t) =>
    page.locator(".moduleTabs").getByText(t, { exact: true }).click();
  await click("Coding exercise");
  await page.screenshot({
    path: "/tmp/task-small.png",
    animations: "disabled",
  });
  assert.equal(await page.locator(".editor").count(), 1);
  await page.setViewportSize({ width: 1440, height: 1024 });
  await tab("Quiz");
  const points = () => page.locator(".modulePoints").innerText();
  const a = assessments[11];
  const submit = async (wrong) => {
    for (const [i, q] of a.quiz.entries()) {
      await page
        .locator(".quiz .practice")
        .nth(i)
        .locator(".answers button")
        .nth((q.options.indexOf(q.answer) + (wrong && i === 0 ? 1 : 0)) % 3)
        .click();
    }
    await click("Submit quiz");
  };
  await submit(true);
  assert.equal(await points(), "Score 3/10");
  await click("Retry quiz");
  await submit(false);
  assert.equal(await points(), "Score 4/10");
  await click("Open coding practice");
  const check = async (code, percent) => {
    await source.fill(code);
    await click("Check code");
    await page.waitForFunction(
      (p) =>
        document.querySelector(".percent")?.textContent === p &&
        document.querySelector(".tip"),
      percent,
      { timeout: 60000 },
    );
  };
  await check(a.tasks[0].solution.replace("x);", "x)"), "0%");
  assert.match(await page.locator(".tip").innerText(), /semicolon/);
  await check(a.tasks[0].solution.replace("Ticket %d", "ticket %d"), "0%");
  assert.match(await page.locator(".tip").innerText(), /capital letters/);
  await check(
    a.tasks[0].solution.replace('Ticket %d",x', 'Ticket %d",x<50?x:0'),
    "67%",
  );
  assert.equal(await points(), "Score 6/10");
  await page.screenshot({
    path: "/tmp/task-desktop.png",
    animations: "disabled",
  });
  await check(a.tasks[0].solution, "100%");
  assert.equal(await points(), "Score 7/10");
  await click("Next question");
  await page.setViewportSize({ width: 390, height: 844 });
  const persisted = page.waitForResponse(
    (r) =>
      r.url().endsWith("/api/progress") &&
      r.ok() &&
      r.request().postDataJSON().grades?.[11]?.passed?.[1] === 3,
    { timeout: 60000 },
  );
  await check(a.tasks[1].solution, "100%");
  await persisted;
  assert.equal(await points(), "Score 10/10");
  assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  await page.locator(".scoreboard").screenshot({ path: "/tmp/scoreboard.png" });
  await page.reload();
  await page.getByText("Test", { exact: true }).first().waitFor();
  assert.equal(await points(), "Score 10/10");
  assert.match(await page.locator(".codingNav").innerText(), /100%/);
  await tab("Lesson");
  await page.getByTitle("Course content").click();
  assert.equal(await page.locator(".module:visible").count(), 21);
  await page.locator("#moduleJump").selectOption("20");
  await click("Python dictionaries from 3.6 to 3.7+");
  await page.getByTitle("Start quiz").click();
  await tab("Coding");
  assert.equal(await heading(), "Walk the list");
  assert.equal(await page.locator('a[href*="youtu"]').count(), 0);
  await page.goto("http://127.0.0.1:3193/?lesson=11");
  await page.getByText("Test", { exact: true }).first().waitFor();
  assert.equal(await heading(), "Your first C program");
  await click("Test");
  await click("Sign out everywhere");
  await click("Cancel");
  await click("Sign out everywhere");
  await click("Confirm sign out");
  await page.getByText("Welcome back", { exact: true }).waitFor();
  console.log("Passed");
} finally {
  await browser.close();
  server.kill();
}
