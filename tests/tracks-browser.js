import { chromium, firefox, webkit } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";

const live = process.argv.includes("--live");
const base = live ? "https://codnivo.in" : "http://127.0.0.1:3298";
const server = !live && spawn(process.execPath, ["server/server.js"], {
  env: { ...process.env, PORT: "3298", DB_PATH: ":memory:", OFFLINE_TUTOR:"true", GOOGLE_CLIENT_ID: "" },
});
const engine = process.env.BROWSER || "chrome";
let browser;
try {
  if (server) await once(server.stdout, "data");
  browser = engine === "chrome" ? await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]})
    : await ({firefox,webkit})[engine].launch();
  const page = await browser.newPage({viewport:{width:360,height:820},reducedMotion:"reduce"});
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.setDefaultTimeout(14000);
  const button = name => page.getByRole("button", {name,exact:true});
  const tab = name => page.getByRole("tab", {name,exact:true});
  const fit = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    "Page overflow " + page.url());
  await page.goto(base + "/?page=library&view=learning");
  await page.getByLabel("Weekly study goal").waitFor();
  assert.equal(await page.locator(".trackProgress").count(), 10);
  assert.equal(await page.locator(".studio canvas").count(), 0);
  await fit();
  await tab("All").click();
  assert.equal(await page.locator(".featuredCard").count(), 10);
  for (const [track, pageName, index] of [["git", "Git", 0], ["java", "Java", 0], ["stm32", "STM32", 0]]) {
    console.log("Checking", track);
    await page.getByLabel("Switch course").selectOption(pageName);
    await page.locator(".courseMain .hero").waitFor();
    await fit();
    await button("Open sidebar").click();
    assert.equal(await page.locator(".stageBlock").count(), 6);
    await button("Close sidebar").click();
    await button(track === "stm32" ? "Bookmark lab" : "Bookmark lesson").click();
    await tab("Notes").click();
    await page.locator(".studyNotes").waitFor();
    await fit();
    await tab("Quiz").click();
    await page.locator(".quizOpts button").first().click();
    await page.locator(".quizWhy").waitFor();
    await fit();
    await button("Courses").click();
    const card = page.locator(".featuredCard." + track);
    await card.waitFor();
    assert.match(await card.innerText(), /1 of /);
    await button("Saved").click();
    await page.locator(".saved button").filter({hasText: new RegExp("^"+pageName)}).first().click();
    await page.locator(".courseMain").waitFor();
    const params = new URL(page.url()).searchParams;
    assert.equal(params.get("page"),track);
    assert.equal(Number(params.get(track === "stm32" ? "lab" : "lesson")),index);
    await button("Courses").click();
  }
  assert.deepEqual(errors, []);
  console.log(engine, "Dashboard, Git, Java and STM32 navigation, progress, notes, quizzes and saved lessons passed");
} finally {
  await browser?.close();
  if (server) server.kill();
}
