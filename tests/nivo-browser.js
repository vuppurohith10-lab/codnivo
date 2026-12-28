import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
const origin = "http://127.0.0.1:3278";
const server = spawn(process.execPath, ["server/server.js"], {
  env: {
    ...process.env,
    PORT: "3278",
    DB_PATH: ":memory:",
    OFFLINE_TUTOR: "true",
  },
});
let browser;
try {
  await once(server.stdout, "data");
  browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 1366, height: 830 },
    reducedMotion: "reduce",
  });
  const errors = [],
    bodies = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(9000);
  let mode = "stream";
  await page.route("**/api/tutor", async (route) => {
    bodies.push(route.request().postDataJSON());
    if (mode === "limit")
      return route.fulfill({ status: 429, json: { error: "limit" } });
    if (mode === "slow")
      await new Promise((resolve) => setTimeout(resolve, 1000));
    return route
      .fulfill({
        contentType: "text/event-stream",
        headers: {
          "x-nivo-lesson": encodeURIComponent(
            JSON.stringify({
              track: "esp32",
              id: 6,
              title: "Built-in capacitive touch pin",
            }),
          ),
        },
        body: 'data: {"response":"Read the pad with `touchRead`.\\n\\n```cpp\\n"}\n\ndata: {"response":"int n = touchRead(4);\\n```"}\n\ndata: [DONE]\n\n',
      })
      .catch(() => {});
  });
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const field = page.getByLabel("Ask Nivo", { exact: true });
  const preview = page.getByLabel("Code preview");
  const open = () => page.locator(".askNivo, .sandboxProjects button").click();
  const shot = (name) =>
    page.locator(".chat").screenshot({ path: "/tmp/nivo-" + name + ".png" });
  await page.goto(origin + "/?lesson=0");
  await open();
  await shot("intro");
  await field.fill("Explain ESP32 touchRead");
  await click("Send question");
  await page.locator(".nivoCode pre").waitFor();
  await shot("reply");
  assert.equal(
    await page.locator(".nivoResource").getAttribute("href"),
    "/?page=esp32&lab=6",
  );
  assert(!bodies[0].attachment);
  await click("Make it simpler");
  await page.locator(".bubble.assistant").nth(1).waitFor();
  assert.equal(bodies[1].history.length, 2);
  await click("Clear conversation");
  mode = "limit";
  await field.fill("Explain Pico ADC");
  await field.press("Enter");
  await page.getByText("AI request limit reached · Course notes").waitFor();
  assert.equal(
    await page.locator(".nivoResource").getAttribute("href"),
    "/?page=pico&lab=4",
  );
  await click("Edit and retry");
  assert.equal(await field.inputValue(), "Explain Pico ADC");
  await click("Clear conversation");
  mode = "slow";
  assert.equal(await page.getByLabel("Attach code").count(), 0);
  await page.goto(origin + "/?page=compiler&track=c");
  await open();
  await click("Attach code");
  await preview.fill("int draft = 42;");
  await field.fill("Example please");
  await field.press("Enter");
  await click("Stop response");
  assert.equal(await field.inputValue(), "Example please");
  assert.equal(await preview.inputValue(), "int draft = 42;");
  await page.waitForTimeout(1100);
  assert.equal(await page.locator(".bubble").count(), 0);
  mode = "stream";
  await page.goto(origin + "/?page=esp32&lab=6");
  await page
    .locator("#arduino-sketch-code")
    .fill('WiFi.begin("hidden","private");\nint x=41;');
  const before = bodies.length;
  await page.locator(".arduinoExplainAiBtn").click();
  await preview.waitFor();
  assert.equal(bodies.length, before);
  assert.match(await preview.inputValue(), /int x=41/);
  assert.doesNotMatch(await preview.inputValue(), /hidden|private/);
  await preview.fill("int x=42;");
  await click("Send question");
  await page.locator(".bubble.assistant").waitFor();
  assert.equal(bodies.at(-1).attachment, "int x=42;");
  await field.fill("What is a pointer?");
  await field.press("Enter");
  await page.locator(".bubble.assistant").nth(1).waitFor();
  assert.equal(bodies.at(-1).history.length, 0);
  await page.setViewportSize({ width: 375, height: 760 });
  for (const track of ["c", "arduino", "esp32", "pico"]) {
    await page.goto(origin + "/?page=compiler&track=" + track);
    await page.locator(track === "c" ? ".editor" : ".bench").waitFor();
    await open();
    await click("Attach code");
    await preview.waitFor();
    assert.match(
      await preview.inputValue(),
      track === "c" ? /Editor/ : /Virtual wiring/,
    );
    if (track === "esp32") await shot("mobile");
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await click("Remove attachment");
    await field.fill("Check my example");
    await field.press("Enter");
    await page.locator(".bubble.assistant").waitFor();
    assert.equal(bodies.at(-1).track, track);
    assert(!bodies.at(-1).attachment);
    await page.keyboard.press("Escape");
    await page.locator(".sandboxProjects button:focus").waitFor();
  }
  assert.deepEqual(errors, []);
  console.log(
    "Nivo chat, links, cancellation, mobile and all four editors passed",
  );
} finally {
  await browser?.close();
  server.kill();
}
