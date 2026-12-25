import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
import { picoLessons } from "../src/courses/pico/pico-course.js";

const origin = "http://127.0.0.1:3258";
const server = spawn(process.execPath, ["server/server.js"], {
  env: {
    ...process.env,
    DB_PATH: ":memory:",
    PORT: "3258",
    OFFLINE_TUTOR: "true",
  },
});
let browser;
try {
  await once(server.stdout, "data");
  browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--no-sandbox"],
  });
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  const button = (name) => page.getByRole("button", { name, exact: true });
  const lab = (n) => origin + "/?page=pico&lab=" + n;
  await page.goto(origin + "/syllabus/pico");
  assert.equal(await page.locator(".mod a[href*='?page=pico']").count(), 20);
  await page.goto(origin + "/?page=library");
  await page.locator(".featuredCard.pico").waitFor();
  await page.screenshot({ path: "/tmp/cod-pico-hub.png", fullPage: true });
  await page.locator("#hub-notes-heading").waitFor();
  await page.locator(".hubQuickCard.pico").first().click();
  await page.locator(".studyNotes").waitFor();
  await button("Courses").click();
  await page.locator(".hubQuickCard.pico").last().click();
  await page.locator(".benchWorld").waitFor();
  assert.equal(page.url(), origin + "/?page=compiler&track=pico");
  await button("Add component").click();
  const pins = page.getByLabel("Component pin", { exact: true });
  assert.equal(await pins.locator("option").count(), 26);
  await button("Potentiometer").click();
  assert.deepEqual(await pins.locator("option").allTextContents(), [
    "GP26",
    "GP27",
    "GP28",
  ]);
  await button("LED").click();
  await pins.selectOption("16");
  assert.equal(await button("Add to board").isDisabled(), true);
  await pins.selectOption("14");
  await button("Add to board").click();
  await page.locator(".ardParts").getByText("Red LED (GP14)", { exact: true }).waitFor();
  await page.reload();
  await page.locator(".ardParts").getByText("Red LED (GP14)", { exact: true }).waitFor();
  await page.getByRole("button", { name: /Remove Red LED/ }).click();
  await button("Courses").click();
  await page.locator(".featuredCard.pico").click();
  await page.locator(".picoHero").waitFor();
  assert.equal(await page.locator("aside .module:visible").count(), 10);
  await page.screenshot({ path: "/tmp/cod-pico-course.png" });
  await button("Start").click();
  await page
    .getByText(/Free Heap \(bytes\): 238592/)
    .last()
    .waitFor();
  await button("Stop").click();
  await page.selectOption('[aria-label="Inspect Pico pin"]', "30");
  assert.match(await page.locator(".picoMap small").innerText(), /GP26/);
  await button("Bookmark lab").click();
  await button("Mark as complete").click();
  await button("Notes").click();
  await page.locator(".studyNotes").waitFor();
  assert.equal(page.url(), lab(0) + "&tab=notes");
  await page.reload();
  await page.locator(".studyNotes").waitFor();
  await button("Quiz").click();
  await page.locator(".answers button").first().click();
  await page.getByText("Correct!", { exact: true }).waitFor();
  await button("Next lab").first().click();
  assert.equal(page.url(), lab(1));
  await page.goBack();
  await page.getByText("Correct!", { exact: true }).waitFor();
  await button("Lesson").click();
  await page
    .getByRole("heading", { name: picoLessons[0].title, exact: true })
    .waitFor();
  await page.reload();
  await page.getByText("Quiz score · 1 / 20 correct").waitFor();
  await button("Bookmarks").click();
  await page.locator(".saved button").first().click();
  await page.locator(".picoHero").waitFor();
  await button("Simulator").click();
  await page.locator(".benchWorld").waitFor();
  await button("Start").click();
  await page.locator('.bench input[type="range"]').first().fill("4095");
  await page.waitForFunction(() =>
    document.querySelector(".benchSerial pre")?.textContent.includes("180"),
  );
  await button("Stop").click();
  for (const width of [800, 990, 1140, 1240]) {
    await page.setViewportSize({ width, height: 840 });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "Simulator overflows at " + width,
    );
  }
  await page.setViewportSize({ width: 390, height: 844 });
  for (const l of picoLessons) {
    await page.goto(lab(l.id), { waitUntil: "domcontentloaded" });
    await page.locator(".picoHero").waitFor();
    assert.equal(await page.locator(".picoHero h1").innerText(), l.title);
    assert.equal(
      await page.locator("#arduino-sketch-code").inputValue(),
      l.code,
    );
    assert.equal(await page.locator(".answers button").count(), 3);
    assert.equal(await page.locator(".benchWorld").count(), 1);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      l.title + " overflows",
    );
  }
  await button("Start").click();
  const board = await page.locator(".benchWorld").boundingBox();
  const editor = await page.locator(".benchEditor").boundingBox();
  const serial = await page.locator(".benchSerial").boundingBox();
  assert.ok(board.height >= 240, "Board is too small on mobile");
  assert.ok(editor.height >= 300, "Editor collapsed on mobile");
  assert.ok(
    serial.y >= editor.y + editor.height - 1,
    "Serial Monitor overlaps the editor",
  );
  await page
    .locator(".benchWorld")
    .evaluate((el) =>
      el.scrollIntoView({ block: "center", behavior: "instant" }),
    );
  await page.screenshot({ path: "/tmp/cod-pico-mobile.png" });
  await button("Course content").click();
  await page.selectOption("#picoModuleJump", "0");
  await page.locator("aside .items button").first().click();
  assert.equal(page.url(), lab(0));
  assert.deepEqual(errors, []);
  console.log(
    "Pico dashboard, board, bookmarks, browser history, quiz, progress, sandbox, and all mobile labs passed.",
  );
} finally {
  await browser?.close();
  server.kill();
}
