// Exercise the notes through the same library links learners use.
import assert from "node:assert/strict";
import { once } from "node:events";
import { spawn } from "node:child_process";
import { chromium } from "playwright";
import { tracks } from "../src/data/learning-catalog.js";
import { noteExamples } from "../src/data/note-examples.js";

const live = process.argv.includes("--live");
const base = live ? "https://codnivo.in" : "http://127.0.0.1:3293";
const server =
  !live &&
  spawn(process.execPath, ["server/server.js"], {
    env: {
      ...process.env,
      DB_PATH: ":memory:",
      PORT: "3293",
      OFFLINE_TUTOR: "true",
      GOOGLE_CLIENT_ID: "",
    },
  });
let browser;
try {
  if (server) await once(server.stdout, "data");
  browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage({ reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(12000);
  const notes = page.locator(".studyNotes");
  const picker = notes.getByLabel("Choose notes module");
  const explain = notes.locator(".notePrediction details");
  const assertFit = async () => {
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      page.url(),
    );
  };
  await page.setViewportSize({ width: 360, height: 810 });
  await page.goto(base + "/learn/", { waitUntil: "domcontentloaded" });
  await assertFit();
  for (const [track, , lessons] of tracks) {
    const section = page.locator("section.mod#" + track);
    assert.equal(await section.locator("li").count(), lessons.length, track);
    assert.equal(await section.locator('a[href*="tab=notes"]').count(), 1);
  }
  let total = 0;
  for (const [track, , , groups] of tracks) {
    await page.setViewportSize({ width: 360, height: 810 });
    await page.goto(base + "/syllabus/" + track, {
      waitUntil: "domcontentloaded",
    });
    const syllabus = await page
      .locator("details.moduleNotes")
      .evaluateAll((nodes) =>
        nodes.map((node) => [node.textContent, node.querySelector("a").href]),
      );
    assert.equal(syllabus.length, groups.length, track);
    for (const [index, group] of groups.entries()) {
      const item = syllabus.find(([text]) =>
        text.includes(noteExamples[track][index].scenario),
      );
      assert.ok(item, track + " " + group.name);
      const url = new URL(item[1]);
      assert.equal(url.searchParams.get("tab"), "notes");
      assert.equal(url.searchParams.get("page") || "c", track);
      assert.equal(
        Number(url.searchParams.get("lesson") ?? url.searchParams.get("lab")),
        group.items[0].id,
      );
    }
    await page.locator("details.moduleNotes > summary").first().click();
    await assertFit();
    await page.goto(base + "/?page=library&view=notes", {
      waitUntil: "domcontentloaded",
    });
    const library = page.locator('[aria-labelledby="hub-notes-heading"]');
    await library.locator(".hubQuickCard." + track).click();
    await notes.waitFor();
    assert.equal(await library.count(), 0);
    assert.equal(await picker.locator("option").count(), groups.length, track);
    for (const [index, group] of groups.entries()) {
      const example = noteExamples[track][index];
      await picker.selectOption(String(index));
      await notes
        .getByRole("heading", { name: group.name, exact: true, level: 1 })
        .waitFor();
      const params = new URL(page.url()).searchParams;
      assert.equal(params.get("tab"), "notes", page.url());
      const current = Number(params.get("lab") ?? params.get("lesson"));
      assert.ok(
        group.items.some((l) => l.id === current),
        page.url() + " " + group.name,
      );
      assert.equal(
        await notes.locator(".noteLessons details").count(),
        group.items.length,
      );
      assert.equal(
        await notes.locator(".noteLessons details[open]").count(),
        1,
      );
      assert.equal(
        await notes.locator(".noteWorked strong").first().innerText(),
        example.scenario,
      );
      assert.equal(await explain.locator("p").isVisible(), false);
      await explain.locator("summary").press("Enter");
      assert.equal(await explain.locator("p").innerText(), example.answer);
      assert.ok(
        await explain.locator("p").evaluate((el) => {
          const style = getComputedStyle(el);
          return (
            parseFloat(style.fontSize) >= 14 &&
            style.color === getComputedStyle(el.closest(".noteWorked")).color
          );
        }),
        "Readability of explanation in " + group.name,
      );
      await assertFit();
      total++;
    }
    await page.setViewportSize({ width: 1366, height: 900 });
    const last = groups.at(-1);
    await page.reload({ waitUntil: "domcontentloaded" });
    await notes
      .getByRole("heading", { name: last.name, exact: true, level: 1 })
      .waitFor();
    await assertFit();
    const target = last.items.at(-1);
    const row = notes.locator(".noteLessons details").last();
    if (!(await row.locator("button").isVisible()))
      await row.locator("summary").click();
    await row.locator("button").click();
    await notes.waitFor({ state: "detached" });
    await page.waitForURL(
      (url) =>
        !url.searchParams.has("tab") &&
        Number(
          url.searchParams.get("lab") ?? url.searchParams.get("lesson"),
        ) === target.id,
    );
    console.log(
      track,
      groups.length,
      "modules, mobile answers, desktop reload and lesson link passed",
    );
  }
  assert.deepEqual(errors, []);
  console.log(total, "notes modules passed");
} finally {
  await browser?.close();
  if (server) server.kill();
}
