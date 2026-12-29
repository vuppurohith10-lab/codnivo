import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
const live = process.argv.includes("--live");
const port = "3264";
const base = live ? "https://codnivo.in" : "http://127.0.0.1:" + port;
const server = !live && spawn(process.execPath, ["server/server.js"], {
  env: { ...process.env, DB_PATH: ":memory:", PORT: port, OFFLINE_TUTOR: "true", GOOGLE_CLIENT_ID: "" },
});
let browser;
try {
  if (server) await once(server.stdout, "data");
  browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  const page = await browser.newPage({ viewport: { width: 1320, height: 940 } });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.setDefaultTimeout(20000);
  const open = track => page.goto(base + "/?page=compiler&track=" + track);
  const button = name => page.getByRole("button", { name, exact: true });
  const python = page.getByLabel("Python source code");
  const output = page.locator(".pyOut");
  const prompt = "make a project which consists of tft lcd and potentiometer";
  const wizard = page.getByRole("region", { name: "Configure AI project" });
  const shelf = page.getByLabel("Sandbox project", { exact: true });
  const field = name => wizard.locator('[name="' + name + '"]');
  const create = button("Create & Load Project");
  const ask = async message => {
    await button("Build with Nivo").click();
    await page.locator("#nivo-question").fill(message);
    await page.locator("#nivo-question").press("Enter");
    await wizard.waitFor();
  };
  const run = async () => {
    await page.locator(".pyRunBtn").click();
    await page.locator(".pyOutMeta small").waitFor();
    return output.innerText();
  };
  const fits = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await page.route("**/api/tutor", route => route.fulfill({ status: 429, json: { error: "limit" } }));
  await open("python");
  const original = 'import statistics\nprint(statistics.median([3, 1, 7]))';
  await python.fill(original);
  assert.equal(await run(), "3");
  await python.fill('print("before")\nprint(1/0)');
  assert.match(await run(), /before[\s\S]*ZeroDivisionError/);
  await button("Line 2").click();
  assert.equal(await python.evaluate(el => el.value.slice(el.selectionStart, el.selectionEnd)), "print(1/0)");
  await python.fill("while True: pass");
  await python.press("Control+Enter");
  await page.getByText("Running…", { exact: true }).waitFor();
  await button("Stop").click();
  assert.match(await output.innerText(), /Stopped/);
  await page.getByLabel("Load Python starter preset").selectOption("files");
  assert.match(await run(), /Codnivo Python 3/);
  await page.getByText(/Virtual files \(1\)/).waitFor();
  await page.getByLabel("Load Python starter preset").selectOption("pyqt");
  await run();
  await page.locator(".pyQtWindow").waitFor();
  await python.fill(original);
  await page.setViewportSize({ width: 390, height: 844 });
  await fits();
  await ask("Create an interactive calculator");
  await field("stdin").fill("12\n*\n7");
  await create.click();
  await wizard.waitFor({ state: "detached" });
  assert.match(await run(), /Result: 84/);
  const calc = await shelf.inputValue();
  await python.fill('print("draft")');
  await shelf.selectOption("");
  assert.equal(await python.inputValue(), original);
  await shelf.selectOption(calc);
  assert.equal(await python.inputValue(), 'print("draft")');
  await page.reload();
  assert.equal(await python.inputValue(), 'print("draft")');
  await ask(prompt);
  assert.equal(await wizard.getByLabel("Simulator").inputValue(), "rpi");
  await wizard.getByLabel("Simulator").selectOption("esp32");
  await field("potValue").fill("3000");
  await create.click();
  await page.waitForURL(/track=esp32/);
  await page.locator(".bench").waitFor();
  console.log("CPython, preview, stop, traceback, mobile, draft switching and board handoff passed");
  await open("c");
  await ask("Make a student grade tracker");
  await field("stdin").fill("40\n80");
  await create.click();
  await button("Run code").click();
  await page.locator(".out").filter({hasText: "Average: 60.00"}).waitFor({timeout:60000});
  console.log("Clang project passed");
  for (const board of ["arduino", "pico", "esp32", "stm32", "rpi"]) {
    await page.setViewportSize(board === "arduino" ? {width:390,height:844} : {width:1400,height:980});
    await open(board);
    const previous = await shelf.inputValue();
    await ask(prompt);
    await wizard.getByRole("button", { name: "Cancel" }).click();
    await wizard.waitFor({ state:"detached" });
    await button("Close tutor").click();
    assert.equal(await shelf.inputValue(), previous);
    await ask(prompt + ' at 40% threshold 75% header "DIAL" amber 250 ms');
    assert.equal(await wizard.locator(".nivoWizardParts span").count(), 2);
    assert.equal(await field("tftTitle").inputValue(), "DIAL");
    assert.equal(await field("interval").inputValue(), "250");
    const max = ["pico","esp32","stm32"].includes(board) ? 4095 : 1023;
    assert.equal(Number(await field("potValue").inputValue()), Math.round(max * 0.4));
    await field("potValue").fill(String(max + 1));
    await create.click();
    await wizard.getByRole("alert").waitFor();
    await field("potValue").fill("805");
    await field("potPin").selectOption(({ arduino: "A2", pico: "27", esp32: "35", stm32: "0", rpi: "3" })[board]);
    await field("potThreshold").fill("750");
    await field("title").fill("My dial");
    await create.click();
    await wizard.waitFor({ state: "detached" });
    assert.equal(await shelf.locator("option:checked").innerText(), "My dial");
    if (board === "rpi") {
      const frame = page.frameLocator("iframe[title*='Raspberry']");
      await frame.locator(".cm-content").filter({hasText:"DIAL"}).waitFor();
      await frame.getByRole("button", { name: "Run simulation" }).click();
      try {
        await frame.locator(".logs").filter({hasText:/Potentiometer:\s*805/}).waitFor({state:"attached",timeout:45000});
        await frame.locator(".logs").filter({hasText:"ALERT"}).waitFor({state:"attached"});
      } catch (e) {
        console.log(await frame.locator(".console").innerText());
        throw e;
      }
      await frame.getByRole("button", { name: "Stop simulation" }).click();
    } else {
      await page.locator(".benchPlay").click();
      await page.locator(".benchSerial pre").filter({hasText:"POT = 805"}).waitFor({state:"attached"});
      await page.locator(".benchStop").click();
    }
    console.log(board + " TFT and potentiometer passed");
  }
  await page.goto(base + "/?page=python&lesson=0");
  await page.locator(".askNivo").click();
  await page.locator("#nivo-question").fill(prompt);
  await Promise.all([page.waitForRequest("**/api/tutor"), page.locator("#nivo-question").press("Enter")]);
  assert.equal(await wizard.count(), 0);
  assert.equal(await shelf.count(), 0);
  console.log("Lessons stayed tutor-only");
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  if (server) server.kill();
}
