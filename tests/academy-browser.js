import assert from "node:assert/strict";
import { once } from "node:events";
import { spawn } from "node:child_process";
import { chromium } from "playwright";
import { tracks } from "../src/data/learning-catalog.js";
import { investigations } from "../src/data/module-checks.js";

const live = process.argv.includes("--live");
const base = live ? "https://codnivo.in" : "http://127.0.0.1:3286";
const server =
  !live &&
  spawn(process.execPath, ["server/server.js"], {
    env: {
      ...process.env,
      PORT: "3286",
      DB_PATH: ":memory:",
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
  const page = await browser.newPage({
    viewport: { width: 360, height: 800 },
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(16000);
  await page.route("**/*", (r) =>
    r
      .request()
      .url()
      .startsWith(base + "/") || !r.request().url().startsWith("http")
      ? r.continue()
      : r.abort(),
  );
  const fit = async () =>
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      page.url(),
    );
  const button = (scope, name) =>
    scope.getByRole("button", { name, exact: true }).first();
  await page.goto(base + "/?page=library");
  await page.locator(".libraryChip canvas[data-drawn]").waitFor();
  await button(page, "Assemble chip").click();
  await button(page, "Explore chip layers").click();
  await fit();
  await page.goto(base + "/?lesson=15");
  await button(page, "Run example").click();
  await button(page, "Trailing text").click();
  assert.equal(
    await page.getByLabel("Program input", { exact: true }).inputValue(),
    "3x",
  );
  await button(page, "Run code").click();
  await page
    .locator(".out")
    .filter({ hasText: "Process exited with code 1" })
    .waitFor({ timeout: 60000 });
  await button(page, "Maximum").click();
  await button(page, "Run code").click();
  await page
    .locator(".out")
    .filter({ hasText: "Rs 5000" })
    .waitFor({ timeout: 60000 });
  await fit();
  console.log("C lesson rejects a partial number and accepts its upper limit");
  for (const [track, , , mods] of tracks) {
    await page.goto(base + "/?page=" + track + "&lesson=0");
    const panel = page.locator("details.moduleCheck");
    await panel.locator(":scope > summary").click();
    assert.ok((await panel.innerText()).includes(mods[0].items.find(l => l.id === 0).exercise), track);
    await panel.locator("details summary").click();
    assert.ok(
      (await panel.innerText()).includes(investigations[track][0][2]),
      track,
    );
    await fit();
    await panel
      .getByRole("button", { name: "Explore " + mods[1].name, exact: true })
      .click();
    await page
      .locator(".moduleCheck > summary")
      .filter({ hasText: investigations[track][1][0] })
      .waitFor();
    assert.equal(await panel.evaluate((el) => el.open), false);
    await fit();
    console.log(track, "module challenge and navigation passed");
  }
  for (const track of ["arduino", "esp32", "pico", "stm32", "rpi"]) {
    await page.setViewportSize({
      width: track === "rpi" ? 1280 : 390,
      height: 840,
    });
    await page.goto(base + "/?page=compiler&track=" + track);
    const pi = track === "rpi";
    const scope = pi ? page.frameLocator(".rpiLabFrame iframe") : page;
    await button(scope, pi ? "Run simulation" : "Start").click();
    if (pi) await scope.locator(".state.Running").waitFor({ timeout: 40000 });
    await button(scope, "Signal inspector").click();
    const dialog = scope.getByRole("dialog", { name: "Signal inspector" });
    await dialog.locator(".scopeTable b").first().waitFor();
    await page.waitForTimeout(350);
    await button(dialog, "Freeze").click();
    const stats = dialog.locator(".scopeTable");
    const line = await stats.innerText();
    await page.waitForTimeout(200);
    assert.equal(await stats.innerText(), line);
    assert.ok(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth));
    const [file] = await Promise.all([
      page.waitForEvent("download"),
      dialog.getByRole("button", { name: /^Export CSV/ }).click(),
    ]);
    const data = await file.createReadStream();
    let csv = "";
    for await (const chunk of data) csv += chunk;
    const labels = await dialog.locator(".chName").allTextContents();
    assert.ok(labels.length > 0);
    assert.equal(csv.split(/\r?\n/)[0], ["elapsed_ms", ...labels.flatMap(k => [k, k + "_max"])].join(","));
    assert.match(csv, /\n0,/);
    assert.ok(csv.trim().split("\n").length >= 3);
    await button(dialog, "New capture").click();
    if (track === "arduino") {
      const d2 = button(dialog, "D2");
      if ((await d2.getAttribute("aria-pressed")) !== "true") await d2.click();
      // Confirm the idle pull-up is sampled before pressing and releasing D2.
      const row = stats.locator(".scopeStatRow").filter({
        has: page.getByText("D2", { exact: true }),
      });
      await row.getByText("Now 1", { exact: true }).waitFor();
      await button(dialog, "Record on board").click();
      // The rolling window ends five seconds after the dialog closes.
      // Keep some idle samples inside it even if the last timer tick is late.
      await page.locator(".benchTools .scopeArmed").waitFor();
      await page.waitForTimeout(500);
      const key = page.locator(".ardBtn").first();
      await key.focus();
      await page.keyboard.down("Space");
      await page.locator(".ardBtn[aria-pressed=true]").waitFor();
      await page.waitForTimeout(420);
      await page.keyboard.up("Space");
      await page.waitForTimeout(5000);
      await button(scope, "Signal inspector").click();
      await dialog.locator("output").filter({ hasText: "Frozen" }).waitFor();
      assert.match(await row.innerText(), /Edges\s+2\b/);
      assert.match(await row.innerText(), /Min\s+0\s+Max\s+1/);
    }
    await button(dialog, "Close signal inspector").click();
    await fit();
    console.log(track, "signal recording, freeze and CSV passed");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  if (server) server.kill();
}
