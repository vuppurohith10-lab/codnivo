import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";

const port = "3295";
const url = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ["server/server.js"], {
  env: {
    ...process.env,
    DB_PATH: ":memory:",
    PORT: port,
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
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));

  await page.goto(`${url}/?page=library`);
  await page.locator(".featuredCard.python").waitFor();
  assert.equal(await page.locator(".featuredCard.python").count(), 1);
  await page.locator(".featuredCard.python").click();

  await page.locator(".hero.pythonHero").waitFor();
  assert.equal(await page.locator("h1").innerText(), "Python tutorial for beginners");
  await page.getByRole("button", { name: "Run code" }).click();
  await page.waitForFunction(() =>
    document.querySelector(".pyOut")?.innerText.includes("I like pizza!"),
  );
  assert.ok(await page.locator(".arduinoExplainList li").count());

  // Notes & Quiz tabs
  await page.locator(".moduleTabs").getByRole("button", { name: "Notes" }).click();
  await page.locator(".studyNotes").waitFor();
  await page.locator(".moduleTabs").getByRole("button", { name: "Quiz" }).click();
  await page.locator(".practice").waitFor();
  await page.locator(".moduleTabs").getByRole("button", { name: "Lesson" }).click();

  // Bookmark & complete
  await page.getByTitle("Bookmark lesson").click();
  await page.getByRole("button", { name: "Mark as complete" }).click();

  // Check PyQt5 Weather API app (#77 -> lesson=76)
  await page.goto(`${url}/?page=python&lesson=76`);
  await page.locator(".hero.pythonHero").waitFor();
  assert.equal(await page.locator("h1").innerText(), "Weather API app");
  await page.getByRole("button", { name: "Run code" }).click();
  await page.locator(".pyQtWindow").waitFor();
  await page.getByLabel("City name").fill("Tokyo");
  await page.getByRole("button", { name: "Get Weather" }).click();
  assert.match(await page.locator(".pyWeatherResult").innerText(), /21°C/);
  assert.match(await page.locator(".pyOut").innerText(), /Hyderabad: 31\.0°C/);

  // Check mobile overflow
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    "Python page overflows horizontally on 390px mobile",
  );
  assert.deepEqual(errors, []);
  console.log("Python browser checks passed");
} finally {
  await browser?.close();
  server.kill();
}
