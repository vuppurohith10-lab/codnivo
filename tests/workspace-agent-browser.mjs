import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
const server = spawn(process.execPath, ["server/server.js"], {
  env: {
    ...process.env,
    PORT: "3288",
    DB_PATH: ":memory:",
    OFFLINE_TUTOR: "true",
    GOOGLE_CLIENT_ID: "",
  },
});
let browser;
try {
  await once(server.stdout, "data");
  browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage({
    viewport: { width: 1350, height: 930 },
  });
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message.slice(0, 180));
  });
  page.setDefaultTimeout(16000);
  const go = (q) => page.goto("http://127.0.0.1:3288/?" + q);
  const btn = (name) => page.getByRole("button", { name, exact: true });
  const ask = async (q) => {
    await btn("Build with Nivo").click();
    await page.locator("#nivo-question").fill(q);
    await page.locator("#nivo-question").press("Enter");
  };
  const shelf = page.getByLabel("Sandbox project", { exact: true });
  const status = page.locator(".sandboxProjects [role=status]");
  const wizard = page.getByRole("region", { name: "Configure AI project" });
  const follow = async (q) => {
    await page.locator("#nivo-question").fill(q);
    await page.locator("#nivo-question").press("Enter");
  };
  let chats = 0;
  await page.route("**/api/tutor", (r) => {
    chats++;
    return r.fulfill({ status: 429, json: {} });
  });
  for (const track of ["c", "stm32", "pico", "esp32", "rpi"]) {
    if (track === "pico")
      await page.setViewportSize({ width: 390, height: 844 });
    if (track === "esp32")
      await page.setViewportSize({ width: 1350, height: 930 });
    await go("page=compiler&track=" + track);
    await ask("Make a blinking LED every .5 s");
    await btn("Undo switch").waitFor();
    if (track === "rpi") {
      const frame = page.frameLocator('iframe[title*="Pi"]');
      await frame
        .getByRole("button", { name: "Stop simulation" })
        .waitFor({ timeout: 45000 });
      await page
        .getByText(/Verified HIGH and LOW.*GPIO17/)
        .waitFor({ timeout: 30000 });
    } else {
      await page.getByText(/Verified HIGH and LOW.*500 ms/).waitFor();
      if (track === "c") {
        await ask("Make it faster");
        await page.getByText(/Verified HIGH and LOW.*250 ms/).waitFor();
        await btn("Undo switch").click();
        await page
          .locator(".sandboxProjects")
          .getByText(/Saved on this device/)
          .waitFor();
        await page.reload();
        await shelf.waitFor();
        assert.equal(await page.locator(".benchStatus.on").count(), 0);
      } else {
        await btn("Undo switch").click();
        await page.waitForFunction(
          () => document.querySelector(".sandboxProjects select")?.value === "",
        );
      }
    }
    console.log(track, "blink passed");
  }
  for (const [track, command, selector, result] of [
    ["java", "Build and run a temperature converter", ".javaOut pre", "68"],
    [
      "git",
      "Build and run a Git branch and merge project",
      ".gitCommits",
      "Add greeting",
    ],
    ["c", "Build and run a grade tracker", ".out", "Average:"],
  ]) {
    await go("page=compiler&track=" + track);
    await ask(command);
    await page
      .locator(selector)
      .filter({ hasText: result })
      .waitFor({ timeout: 60000 });
    await status
      .filter({
        hasText: track === "git" ? /main · \d+ commits/ : /Verified output/,
      })
      .waitFor();
    console.log(track, "direct run passed");
  }
  await go("page=compiler&track=python");
  await ask("Create an interactive calculator");
  await btn("Create & run").click();
  await page
    .locator(".pyOut")
    .filter({ hasText: "Result: 72" })
    .waitFor({ timeout: 45000 });
  await status.filter({ hasText: "Verified output · 72" }).waitFor();
  await ask("Try 36 / 4");
  await wizard.waitFor();
  assert.equal(await wizard.locator('[name="stdin"]').inputValue(), "36\n/\n4");
  await btn("Create & run").click();
  await status
    .filter({ hasText: "Verified output · 9" })
    .waitFor({ timeout: 45000 });
  await ask("my api_key = exampleFake1234");
  await page.getByText(/looks like a credential/).waitFor();
  assert.equal(chats, 0);
  await go("page=compiler&track=arduino");
  await page.route(
    "**/api/tutor",
    (route) => {
      assert.equal(route.request().postDataJSON().propose, true);
      return route.fulfill({
        json: { proposal: { recipe: "climateDisplay", track: "esp32" } },
      });
    },
    { times: 1 },
  );
  await ask("Plan a greenhouse monitoring station on ESP32");
  await page.getByText(/AI suggestion/).waitFor();
  assert.equal(
    await page.locator(".nivoWizard").getByLabel("Simulator").inputValue(),
    "esp32",
  );
  assert.equal(await page.locator(".benchStatus.on").count(), 0);
  await wizard.locator('[name="tempLimit"]').fill("37");
  await follow("Add a green LED");
  await wizard.locator('[name="ledColor"]').waitFor();
  assert.equal(await wizard.locator('[name="tempLimit"]').inputValue(), "37");
  assert.equal(await wizard.locator('[name="ledColor"]').inputValue(), "green");
  await wizard.getByText(/AI suggestion/).waitFor();
  await btn("Cancel").click();
  assert.equal(await page.locator(".nivoWizard").count(), 0);
  await btn("Close tutor").click();
  await ask("Make a red LED blink every 400 ms");
  await status.filter({ hasText: /Verified HIGH and LOW.*400 ms/ }).waitFor();
  const firstId = await shelf.inputValue();
  await page.reload();
  await page.locator(".bench").waitFor();
  await ask("Add a button and make it green");
  await wizard.waitFor();
  assert.equal(await wizard.locator('[name="interval"]').inputValue(), "400");
  assert.equal(await wizard.locator('[name="ledColor"]').inputValue(), "green");
  assert.equal(await shelf.inputValue(), firstId);
  await btn("Create & run").click();
  await status.filter({ hasText: "Verified button → LED · 3/3" }).waitFor();
  const secondId = await shelf.inputValue();
  assert.notEqual(secondId, firstId);
  await ask("Inspect my project");
  await page
    .locator(".bubble.notes")
    .filter({ hasText: /2 parts.*GND/ })
    .waitFor();
  assert.equal(chats, 0);
  const payload = [];
  await page.route(
    "**/api/tutor",
    (route) => {
      payload.push(route.request().postDataJSON());
      return route.fulfill({ json: { text: "Acknowledged" } });
    },
    { times: 1 },
  );
  await follow("Explain input pull-ups");
  await page.locator(".bubble.assistant").waitFor();
  assert.deepEqual(payload[0].history, []);
  assert.equal(payload[0].attachment, undefined);
  await btn("Close tutor").click();
  await page.setViewportSize({ width: 390, height: 844 });
  await ask(
    "Replace the button with a potentiometer and set the threshold to 60%",
  );
  await wizard.waitFor();
  assert.equal(
    await wizard.locator('[name="potThreshold"]').inputValue(),
    "614",
  );
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await btn("Create & run").click();
  await status.filter({ hasText: "Verified dial → LED · 3/3" }).waitFor();
  await btn("Undo switch").click();
  assert.equal(await shelf.inputValue(), secondId);
  await page.setViewportSize({ width: 1350, height: 930 });
  const sketch = page.locator("#arduino-sketch-code");
  await sketch.fill("// custom draft");
  await ask("Test my circuit");
  await page.getByText(/This draft has manual edits/).waitFor();
  assert.equal(await sketch.inputValue(), "// custom draft");
  await follow("Add a buzzer");
  await wizard.getByText(/manual changes/).waitFor();
  await btn("Create & Load Project").click();
  await btn("Undo switch").click();
  assert.equal(await sketch.inputValue(), "// custom draft");
  await page.route(
    "**/api/tutor",
    (route) => {
      payload.push(route.request().postDataJSON());
      return route.fulfill({
        json: {
          proposal: {
            track: "arduino",
            recipe: "current",
            edits: ["remove/button", "add/pot", "add/tft"],
          },
        },
      });
    },
    { times: 1 },
  );
  await ask(
    "Upgrade my project to use a dial and show a graph instead of a switch",
  );
  await wizard.getByText(/AI suggestion/).waitFor();
  assert.equal(await wizard.locator(".nivoWizardParts span").count(), 3);
  assert.ok(!JSON.stringify(payload.at(-1)).includes("custom draft"));
  await btn("Cancel").click();
  assert.equal(await shelf.inputValue(), secondId);
  assert.equal(await sketch.inputValue(), "// custom draft");
  await btn("Close tutor").click();
  await ask("Build a potentiometer and LED with threshold 0%");
  await btn("Create & run").click();
  await status.filter({ hasText: /Threshold is zero/ }).waitFor();
  await ask("Fix it");
  await wizard.getByText(/middle of the dial/).waitFor();
  assert.equal(
    await wizard.locator('[name="potThreshold"]').inputValue(),
    "512",
  );
  await btn("Create & run").click();
  await status.filter({ hasText: "Verified dial → LED · 3/3" }).waitFor();
  console.log(
    "Local inspection privacy, compound changes, isolated checks, mobile review, undo and AI edits passed",
  );
  const report = page.getByRole("region", { name: "Circuit test results" });
  const initialChats = chats;
  await page.setViewportSize({ width: 390, height: 844 });
  await go("page=compiler&track=arduino");
  await ask("Build and test a parking alarm on ESP32");
  await status.filter({ hasText: /Verified distance → buzzer.*3\/3/ }).waitFor();
  await btn("Build with Nivo").click();
  await report.waitFor();
  assert.deepEqual(await report.locator("td").allTextContents(), ["880 Hz", "Silent", "880 Hz"]);
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await report.scrollIntoViewIfNeeded();
  await page.screenshot({ path: "/tmp/nivo-mobile-results.png" });
  const alarmId = await shelf.inputValue();
  await page.reload();
  await shelf.waitFor();
  await ask("Test my circuit");
  await report.getByText(/Verified distance → buzzer/).waitFor();
  assert.equal(await shelf.inputValue(), alarmId);
  assert.equal(await page.locator(".benchStatus.on").count(), 0);
  await btn("Close tutor").click();
  await ask("Build a TFT and potentiometer at 40% with a refresh interval of -500 ms");
  await wizard.getByText(/Enter a whole number/).waitFor();
  await btn("Create & run").click();
  assert.equal(await shelf.inputValue(), alarmId);
  await follow("Set the refresh interval to 1 second");
  assert.equal(await wizard.locator('[name="interval"]').inputValue(), "1000");
  assert.equal(await wizard.locator('[name="potValue"]').inputValue(), "1638");
  await follow("Set the threshold to 60% and change the refresh interval to .25 seconds");
  assert.equal(await wizard.locator('[name="interval"]').inputValue(), "250");
  await wizard.getByLabel("Simulator").selectOption("arduino");
  assert.equal(await wizard.locator('[name="interval"]').inputValue(), "250");
  assert.equal(await wizard.locator('[name="potThreshold"]').inputValue(), "614");
  await btn("Create & run").click();
  await status.filter({ hasText: /Verified dial → TFT.*3\/3/ }).waitFor();
  assert.equal(chats, initialChats);
  console.log("Cross-board build, local test results, idle retest and timing correction passed");
  await page.setViewportSize({ width: 1350, height: 930 });
  await ask("Build and test a motion alarm");
  await status.filter({ hasText: /Verified motion → buzzer/ }).waitFor();
  await btn("Trigger Motion").click();
  await btn("Motion HIGH").click();
  await btn("Trigger Motion").waitFor();
  await go("page=os&lesson=0");
  await page.locator(".askNivo").click();
  await btn("Give me an industry challenge for this module").click();
  await page.locator(".nivoResource[href*='page=os']").waitFor();
  assert.deepEqual(errors, []);
  console.log("Reviewed run, credential blocking, OS course coach passed");
} finally {
  await browser?.close();
  server.kill();
}
