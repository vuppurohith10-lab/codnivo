// Opt-in only. These five synthetic prompts consume actual Workers AI requests.
// Use a local build of the deployed revision, a fresh browser and in-memory DB.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { chromium } from "playwright";
import { validProposal } from "../src/ai/project-proposals.js";

if (
  !process.argv.includes("--live") ||
  !process.env.TUTOR_URL?.startsWith("https://")
)
  throw Error(
    "Set TUTOR_URL to the deployed HTTPS tutor endpoint and pass --live.",
  );
const port = "3285";
const server = spawn(process.execPath, ["server/server.js"], {
  env: {
    ...process.env,
    PORT: port,
    DB_PATH: ":memory:",
    GOOGLE_CLIENT_ID: "",
    OFFLINE_TUTOR: "false",
  },
});
let browser;
try {
  const started = await Promise.race([
    once(server.stdout, "data"),
    once(server, "exit"),
  ]);
  assert.ok(
    String(started[0]).includes("127.0.0.1:" + port),
    "Local server failed to start",
  );
  browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const button = (name) => page.getByRole("button", { name, exact: true });
  const wizard = page.getByRole("region", { name: "Configure AI project" });
  // Select a subset when rechecking a board to conserve the daily quota.
  const requested = new Set(
    process.argv.slice(2).filter((arg) => arg !== "--live"),
  );
  let checked = 0;
  for (const [track, goal, expected] of [
    [
      "arduino",
      "a weather station showing temperature, humidity and air pressure on a small screen",
      "climateDisplay",
    ],
    [
      "esp32",
      "an alarm that makes a sound when someone walks past",
      "motionAlarm",
    ],
    ["pico", "a hand-operated dial that turns a motor arm", "servoDial"],
    [
      "stm32",
      "a weather station showing temperature, humidity and air pressure on a small screen",
      "climateDisplay",
    ],
    [
      "rpi",
      "a brightness display with a rotary dial and a full color screen",
      "dialDisplay",
    ],
  ]) {
    if (requested.size && !requested.has(track)) continue;
    checked++;
    await page.goto(
      "http://127.0.0.1:" + port + "/?page=compiler&track=" + track,
    );
    await button("Build with Nivo").click();
    const field = page.locator("#nivo-question");
    await field.fill("Plan " + goal + " using this board.");
    const reply = page.waitForResponse((r) => r.url().endsWith("/api/tutor"));
    await field.press("Enter");
    const response = await reply;
    assert.ok(response.ok(), track + " HTTP " + response.status());
    const request = response.request().postDataJSON();
    assert.equal(request.propose, true);
    assert.deepEqual(request.history, []);
    assert.equal(request.attachment, undefined);
    const { proposal, offline, text } = await response.json();
    assert.ok(
      !offline && validProposal(proposal),
      track +
        (offline
          ? " unable to reach endpoint"
          : " received no valid proposal. " + String(text).slice(0, 180)),
    );
    console.log(track, proposal);
    assert.equal(proposal.track, track);
    assert.equal(proposal.recipe, expected);
    await wizard.getByText(/AI suggestion/).waitFor();
    assert.equal(await wizard.getByLabel("Simulator").inputValue(), track);
    const shelf = page.getByLabel("Sandbox project", { exact: true });
    assert.equal(await shelf.inputValue(), "");
    await button("Create & run").click();
    await page
      .locator(".sandboxProjects [role=status]")
      .filter({ hasText: /Simulation running|Verified .*3\/3/ })
      .waitFor({ timeout: 45000 });
    assert.ok(await shelf.inputValue());
    await button("Undo switch").click();
    assert.equal(await shelf.inputValue(), "");
  }
  assert.deepEqual(errors, []);
  assert.equal(checked, requested.size || 5, "Unknown board selection");
  console.log(
    checked,
    "real project plans, browser review, simulator launch and undo passed.",
  );
} finally {
  await browser?.close();
  server.kill();
}
