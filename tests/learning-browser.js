import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
import { catalog } from "../src/data/learning-catalog.js";

const live = process.argv.includes("--live");
const base = live ? "https://codnivo.in" : "http://127.0.0.1:3268";
const server =
  !live &&
  spawn(process.execPath, ["server/server.js"], {
    env: {
      ...process.env,
      PORT: "3268",
      GOOGLE_CLIENT_ID: "",
      DB_PATH: ":memory:",
      OFFLINE_TUTOR: "true",
    },
  });
let browser;
try {
  if (server) await once(server.stdout, "data");
  browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  const page = await browser.newPage({
    viewport: { width: 1400, height: 950 },
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(20000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const button = (name) => page.getByRole("button", { name, exact: true });
  const tab = (name) => page.getByRole("tab", { name, exact: true });
  const fit = async () =>
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  const goal = page.getByLabel("Weekly study goal");
  const path = page.getByLabel("Choose a learning path");
  await page.goto(base + "/?page=library");
  await tab("My learning").click();
  await goal.selectOption("1");
  await path.selectOption("vision");
  await page.reload();
  assert.equal(await goal.inputValue(), "1");
  assert.equal(await path.inputValue(), "vision");
  await page.locator(".studySteps [aria-current=step]").click();
  await page.waitForURL(/page=python&lesson=0/);
  await button("Mark as complete").click();
  await button("Bookmark lesson").click();
  await button("Courses").click();
  await page.getByText(/Weekly goal reached/).waitFor();
  assert.match(
    await page.locator(".studySteps [aria-current=step]").innerText(),
    /While loops/,
  );
  assert.equal(await page.locator(".studyDays .studied").count(), 1);
  await page.locator(".trackProgress").filter({ hasText: "Python 3" }).click();
  assert.equal(await page.getByLabel("Filter by track").inputValue(), "python");
  await page.getByLabel("Filter by progress").selectOption("saved");
  assert.equal(await page.locator(".findRow").count(), 1);
  await button("Clear filters").click();
  await page.getByLabel("Search lessons and labs").fill("TFT");
  await page
    .locator(".findRow")
    .filter({ hasText: "ILI9341" })
    .first()
    .waitFor();
  await page.goBack();
  await goal.waitFor();
  console.log(
    "Saved goals, path progression, activity, bookmarks, catalog filters and history passed",
  );

  await page.setViewportSize({ width: 360, height: 800 });
  await fit();
  await page.getByLabel("Practice track").selectOption("python");
  await button("Start practice").click();
  const { bank } = catalog({});
  async function answer(correct) {
    const text = await page.locator(".studySession h3").innerText();
    const item = bank.find(
      (q) => q.question === text && q.row.track === "python",
    );
    assert.ok(item, text);
    const options = page.locator(".studyOption");
    const choices = await options.allTextContents();
    const index = choices.findIndex(
      (t) => (t.slice(1) === item.answer) === correct,
    );
    assert.ok(index >= 0);
    await options.nth(index).click();
    await page.locator(".studyOption.good").waitFor();
    assert.equal(await options.nth(index).isDisabled(), true);
    await fit();
    return text;
  }
  let first;
  for (let i = 0; i < 5; i++) {
    const text = await answer(i !== 0);
    if (!i) first = text;
    await button(i < 4 ? "Next question" : "View results").click();
  }
  await page.getByText("4 of 5 correct").waitFor();
  await button("Retry missed questions").click();
  assert.equal(await answer(true), first);
  await button("View results").click();
  await page.getByText("1 of 1 correct").waitFor();
  await button("Back to my learning").click();
  assert.equal(await page.locator(".studyDays .studied").count(), 1);
  await page.reload();
  await goal.waitFor();
  assert.equal(await page.locator(".studyDays .studied").count(), 1);
  assert.equal(
    await page.evaluate(
      () =>
        Object.keys(
          JSON.parse(localStorage.getItem("codnivo_python_progress")).answers,
        ).length,
    ),
    0,
  );
  for (const id of ["c", "pico", "arduino", "esp32", "rpi", "git", "java", "stm32"]) {
    await page.getByLabel("Practice track").selectOption(id);
    await button("Start practice").click();
    await page.locator(".studyOption").first().click();
    await fit();
    await button("End practice").click();
  }
  await tab("Find lessons").click();
  await page.getByLabel("Search lessons and labs").fill("servo");
  await fit();
  await page
    .locator(".findRow")
    .filter({ hasText: "Potentiometer-controlled servo" })
    .click();
  await page.waitForURL(/page=arduino&lab=16/);
  await page
    .locator("h1")
    .filter({ hasText: "Potentiometer-controlled servo" })
    .waitFor();
  await page.goBack();
  assert.equal(
    await page.getByLabel("Search lessons and labs").inputValue(),
    "servo",
  );
  await page.goto(base + "/?page=rpi&lesson=7&tab=notes");
  const practice = page.locator(".notesPractice");
  const practiceAnswer = practice.locator("details p");
  await practice.waitFor();
  assert.equal(await practiceAnswer.isVisible(), false);
  await practice.locator("summary").press("Enter");
  assert.match(await practiceAnswer.innerText(), /getppid/);
  await page.setViewportSize({ width: 375, height: 812 });
  assert.ok(await practice.locator("pre").evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  await page.goto(base + "/?lesson=94&tab=notes");
  const tool = page.locator(".electronicsLab");
  await tool.getByRole("button", {name:"Swap bytes"}).press("Enter");
  assert.equal(await tool.getByLabel("Decimal").inputValue(), "13330");
  await tool.getByLabel("Hex").fill("");
  assert.equal(await tool.getByLabel("Hex").getAttribute("aria-invalid"), "true");
  await page.goto(base + "/?page=arduino&lab=6&tab=notes");
  assert.match(await tool.locator("output").innerText(), /1.5 V/);
  await tool.getByLabel("R2 (Ω)").fill("2000");
  assert.match(await tool.locator("output").innerText(), /2 V/);
  await page.goto(base + "/?lesson=15");
  await page.locator(".industryToggle").waitFor();
  const tabs = page.locator(".industryTabs [role=tab]");
  if (!await tabs.first().isVisible()) await page.locator(".industryToggle").press("Enter");
  await tabs.first().click();
  for (const [key, target] of [["ArrowLeft",tabs.last()],["ArrowRight",tabs.first()],["End",tabs.last()],["Home",tabs.first()]]) {
    await page.keyboard.press(key);
    assert.equal(await target.getAttribute("aria-selected"),"true");
    assert.ok(await target.evaluate(el=>el===document.activeElement));
    assert.equal(await page.locator('.industryTabs [tabindex="0"]').count(), 1);
  }
  await page.keyboard.press("Tab");
  assert.ok(await page.locator(".industryLab").evaluate(el=>el===document.activeElement));
  await tabs.last().click();
  assert.equal(await tabs.last().getAttribute("aria-selected"), "true");
  assert.deepEqual(errors, []);
  console.log(
    "Track practice, retry, grade separation, mobile layout and Arduino navigation passed",
  );
} finally {
  await browser?.close();
  if (server) server.kill();
}
