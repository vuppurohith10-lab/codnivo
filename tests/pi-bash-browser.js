import assert from "node:assert/strict";
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { pinList } from "../apps/pi-lab/src/bashGPIO.js";
import { fieldNotes } from "../src/courses/os/field-notes.js";

assert.equal(Object.keys(fieldNotes).length, 72);
assert.deepEqual(
  pinList(
    [
      { kind: "led", pin: "1;exit" },
      { kind: "led", pin: 28 },
      { kind: "led", pin: 17 },
      { kind: "button", pin: 4 },
    ],
    "led",
  ),
  [17],
);
const base = "http://127.0.0.1:3259";
const server = spawn(process.execPath, ["server/server.js"], {
  env: {
    ...process.env,
    PORT: "3259",
    DB_PATH: ":memory:",
    GOOGLE_CLIENT_ID: "",
    OFFLINE_TUTOR: "true",
  },
});
let browser;
try {
  await once(server.stdout, "data");
  browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  const course = await browser.newPage();
  await course.goto(base + "/?page=os&lesson=0");
  await course.locator(".osField summary").click();
  await course.getByText(/console service started/).waitFor();
  const [page] = await Promise.all([
    course.waitForEvent("popup"),
    course.locator(".osPiLink").click(),
  ]);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.setDefaultTimeout(15000);
  const pi = page.frameLocator(".rpiLabFrame iframe");
  const lab = pi.locator(".linuxLab");
  const cmd = (name) => pi.getByRole("button", { name, exact: true }).click();
  const ready = () =>
    lab.getByText("Ready", { exact: true }).waitFor({ timeout: 90000 });
  const example = lab.getByLabel("Bash example");
  const editor = lab.getByLabel("Bash script");
  const terminal = lab.locator(".xterm-rows");
  const lamp = lab.locator(".linuxLamp").filter({ hasText: "BCM 17" });
  const read = async (regex) => {
    await terminal.getByText(regex).last().waitFor();
    await ready();
  };
  const run = async (code, regex) => {
    await editor.fill(code);
    await cmd("Run Bash");
    await read(regex);
  };
  await ready();
  assert.equal(await example.inputValue(), "0");
  assert.match(await editor.inputValue(), /gpio_write/);
  await cmd("Inspect system");
  await lab.locator(".osSnapshot").waitFor();
  await ready();
  await editor.press("Control+Enter");
  await lamp.filter({ hasText: "ON" }).waitFor();
  await cmd("Watch in 3D");
  await pi.locator(".gpio-part.lit").filter({ hasText: "GPIO 17" }).waitFor();
  await pi
    .locator(".gpio-part.lit")
    .filter({ hasText: "GPIO 17" })
    .waitFor({ state: "hidden" });
  await cmd("Linux");
  await read(/Flash 3 on BCM 17/);
  assert.equal(await lamp.getAttribute("data-level"), "0");
  await run("gpio_write 17 1 && echo light-set", /light-set/);
  assert.equal(await lamp.getAttribute("data-level"), "1");
  await run("gpio_write 17 9", /Use 0 or 1/);
  await run("gpio_write 25 1", /No writable LED on BCM 25/);
  assert.equal(await lamp.getAttribute("data-level"), "1");
  await run('echo "captured=$(gpio_read 17)"\ngpio_write 17 0', /captured=1/);
  await cmd("Restore script");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    cmd("Save .sh"),
  ]);
  assert.equal(download.suggestedFilename(), "pi-lab.sh");
  assert.equal(
    (await readFile(await download.path(), "utf8")).trim(),
    (await editor.inputValue()).trim(),
  );
  const upload = lab.getByLabel("Open Bash file");
  await upload.setInputFiles({
    name: "demo.sh",
    mimeType: "text/plain",
    buffer: Buffer.from("echo imported-demo\r\n"),
  });
  await lab.getByText(/Review it before running/).waitFor();
  assert.equal(await editor.inputValue(), "echo imported-demo\n");
  assert.doesNotMatch(await terminal.innerText(), /imported-demo/);
  await cmd("Run Bash");
  await read(/imported-demo/);
  await cmd("Restore script");
  await upload.setInputFiles({
    name: "over.sh",
    mimeType: "text/plain",
    buffer: Buffer.alloc(4097, 65),
  });
  await lab.getByRole("alert").waitFor();
  assert.match(await editor.inputValue(), /Hello from Bash/);
  await cmd("Restore script");
  await example.selectOption("1");
  await cmd("Run Bash");
  await read(/On: GPIO 27/);
  await example.selectOption("3");
  await cmd("Run Bash");
  await read(/GPIO 17 0/);
  await example.selectOption("4");
  await cmd("Run Bash");
  await read(/succeeded on try 3/);
  await example.selectOption("5");
  await cmd("Run Bash");
  await read(/Frame late by 3 ms/);
  await cmd("Run simulation");
  await lab.getByText("Stop Python to drive LEDs").waitFor();
  await run("gpio_write 17 1", /No writable LED on BCM 17/);
  await cmd("Stop simulation");
  await pi.locator("button.examples").click();
  await pi
    .locator(".example-list button")
    .filter({ hasText: "Button input" })
    .click();
  if (
    await pi.getByRole("button", { name: "Replace", exact: true }).isVisible()
  )
    await cmd("Replace");
  await example.selectOption("2");
  await cmd("Sample BCM 2 · released");
  await cmd("Run Bash");
  await read(/Button 2 -> LED 17 = 1/);
  assert.equal(await lamp.getAttribute("data-level"), "1");
  await cmd("Sample BCM 2 · held");
  await cmd("Run Bash");
  await read(/Button 2 -> LED 17 = 0/);
  assert.equal(await lamp.getAttribute("data-level"), "0");
  await page.setViewportSize({ width: 360, height: 800 });
  await editor.click();
  assert.ok(await lab.evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
  assert.deepEqual(errors, []);
  console.log(
    "Pi Bash, six examples, script export, 3D transitions, GPIO restrictions and mobile editor passed",
  );
} finally {
  await browser?.close();
  server.kill();
}
