import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
import { modules, core, lessons, normalize, sequence } from "../src/courses/c/catalog.js";
import { assessments } from "../src/courses/c/assessments.js";
import { advice, diagnostic } from "../src/courses/c/feedback.js";
const server = spawn(process.execPath, ["server/server.js"], {
  env: { ...process.env, DB_PATH: ":memory:", PORT: "3213" },
});
await once(server.stdout, "data");
let browser;
try {
  assert.equal(
    new Set(modules.flatMap((m) => m.items.flatMap((item) => item.examples)))
      .size,
    184,
  );
  assert.equal(core.length, 145);
  assert.equal(sequence("Browser").length, 145);
  assert.equal(
    normalize({ current: 11, review: true, done: [12, 57] }).tab,
    "quiz",
  );
  assert.deepEqual(normalize({ current: 57, done: [12, 57] }).done, [12]);
  assert.match(
    diagnostic("main.c:5:2: error: expected ';'"),
    /Line 5.*semicolon/,
  );
  assert.match(
    advice(assessments[27].tasks[0], [{ ok: false, output: "Paid" }]),
    /500/,
  );
  browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--no-sandbox"],
  });
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  await page.goto("http://127.0.0.1:3213");
  await page.getByText("Welcome back", { exact: true }).waitFor();
  await page.getByText("Continue as guest").click();
  await page.locator(".featuredHub").waitFor();
  await page.locator(".featuredCard").first().click();
  const tab = (t) =>
    page.locator(".moduleTabs").getByText(t, { exact: true }).click();
  await page.locator(".hero").waitFor();
  await page.screenshot({ path: "/tmp/single.png" });
  assert.equal(await page.locator(".module:visible").count(), 21);
  assert.equal(await page.locator("#moduleJump option:enabled").count(), 21);
  await page.locator("#moduleJump").selectOption("20");
  await page
    .locator(".module")
    .last()
    .locator(".assessmentLink")
    .first()
    .waitFor();
  assert.equal(await page.locator(".module:visible").count(), 21);
  for (const [j, mod] of modules.entries()) {
    const row = page.locator(".module").nth(j);
    if (
      (await row.locator("button").first().getAttribute("aria-expanded")) ===
      "false"
    )
      await row.locator("button").first().click();
    await row.locator(".assessmentLink").first().click();
    const { quiz, tasks } = assessments[mod.key];
    assert.equal(await page.locator(".review h1").textContent(), mod.name);
    assert.equal(await page.locator(".answers button").count(), 12);
    assert.ok(
      await page.getByText("Submit quiz", { exact: true }).isDisabled(),
    );
    await page.locator(".quiz").evaluate(
      (el, indices) =>
        el
          .querySelectorAll(".answers")
          .forEach((group, k) =>
            group.querySelectorAll("button")[indices[k]].click(),
          ),
      quiz.map((q) => q.options.indexOf(q.answer)),
    );
    await page.getByText("Submit quiz", { exact: true }).click();
    assert.equal(await page.getByLabel("Module score").innerText(), "4/10");
    assert.equal(await page.locator(".quiz .reference").count(), 4);
    assert.equal(await page.locator('a[href*="youtu"]').count(), 0);
    await tab("Coding");
    assert.equal(await page.locator(".quiz").count(), 0);
    assert.equal(await page.locator(".editor").count(), 1);
    for (const [i, t] of tasks.entries()) {
      await page.locator(".taskSwitch button").nth(i).click();
      assert.equal(await page.locator(".codingTask h1").textContent(), t.title);
      assert.equal(await page.getByLabel("C source code").inputValue(), t.code);
      assert.equal(await page.locator(".scoreboard").count(), 1);
    }
    console.log(mod.name, "passed");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  server.kill();
}
