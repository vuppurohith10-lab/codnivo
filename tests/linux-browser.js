import { chromium } from "playwright";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
const live = process.argv.includes("--live");
const base = live ? "https://codnivo.in" : "http://127.0.0.1:3248";
const server =
  !live &&
  spawn(process.execPath, ["server/server.js"], {
    env: {
      ...process.env,
      PORT: "3248",
      DB_PATH: ":memory:",
      GOOGLE_CLIENT_ID: "",
      OFFLINE_TUTOR: "true",
    },
  });
let browser;
try {
  if (server) await once(server.stdout, "data");
  browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage(
    process.env.PHONE
      ? {
          viewport: { width: 390, height: 844 },
          isMobile: true,
          hasTouch: true,
          deviceScaleFactor: 2,
        }
      : { viewport: { width: 1366, height: 900 } },
  );
  const errors = [],
    assets = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (/\/linux\//.test(r.url())) assets.push(r.status());
  });
  await page.goto(base + "/?page=compiler&track=rpi");
  const pi = page.frameLocator(".rpiLabFrame iframe");
  const button = (name) => pi.getByRole("button", { name, exact: true });
  const click = (name) => button(name).click();
  const lab = pi.locator(".linuxLab");
  const terminal = lab.locator(".xterm-rows");
  const ready = () =>
    lab.getByText("Ready", { exact: true }).waitFor({ timeout: 90000 });
  const command = async (text) => {
    await lab.locator(".xterm-screen").click();
    await page.keyboard.type(text);
    await page.keyboard.press("Enter");
  };
  const run = async (code, result) => {
    await lab.getByLabel("Bash script").fill(code);
    await click("Run Bash");
    await terminal.getByText(result).last().waitFor({ timeout: 16000 });
    await ready();
  };
  await click("Pi Screen");
  await pi.getByLabel("Pi terminal command").fill("cat main.py");
  await pi.getByLabel("Pi terminal command").press("Enter");
  const file = pi.getByLabel("Python source", { exact: true });
  assert.ok((await file.innerText()).split("\n").length > 14);
  await file.press("Control+End");
  // The browser restores the prompt on close. A delayed close handler must
  // not grab focus back if the user has already switched to the editor.
  assert.ok(
    await file.evaluate(async (el) => {
      const doc = el.ownerDocument;
      el.closest("dialog").close();
      const restored =
        doc.activeElement?.getAttribute("aria-label") === "Pi terminal command";
      const editor = doc.querySelector(".cm-content");
      editor.focus();
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
      return restored && doc.activeElement === editor;
    }),
  );
  // Re-open after editing, including blank lines and the end of a long file.
  const editor = pi.locator(".cm-content").first();
  for (const source of [
    "print(1)",
    "# start\n\n" + "# sample\n".repeat(55) + "# last line",
  ]) {
    await editor.focus();
    await page.keyboard.press("Control+a");
    await page.keyboard.insertText(source);
    await pi.getByLabel("Pi terminal command").fill("cat main.py");
    await pi.getByLabel("Pi terminal command").press("Enter");
    assert.equal(await file.textContent(), source);
    await file.press("Control+End");
    await page.waitForTimeout(400);
    assert.ok(
      await file.evaluate(
        (el) => el.scrollHeight - el.scrollTop <= el.clientHeight + 2,
      ),
    );
    await file.press("Escape");
  }
  await pi.getByLabel("Pi terminal command").fill("pin 17 on");
  await pi.getByLabel("Pi terminal command").press("Enter");
  assert.equal(assets.length, 0);
  const start = Date.now();
  await click("Linux");
  await ready();
  console.log("Linux ready in", Date.now() - start, "ms");
  await run(
    'echo "argument=$1 pid=$$ parent=$PPID"; exit 7',
    /argument=sensor-1 pid=\d+ parent=\d+/,
  );
  await terminal.getByText(/exit 7/).waitFor();
  await command("uname -s; echo live-$((4+5))");
  await terminal.getByText(/live-9/).waitFor();
  await run(
    "while read -r pin n; do echo pin-$pin=$n; done < ~/gpio.tsv",
    /pin-17=1/,
  );
  await click("3D View");
  await click("Linux");
  await run("echo preserved > token; cat token; echo $((6*7))", /^42/);
  await page.setViewportSize({ width: 390, height: 844 });
  await lab.scrollIntoViewIfNeeded();
  assert.ok(await lab.evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
  await run('printf "%s\\n" 41 17 | sort -n | head -1', /^17/);
  await lab.getByLabel("Bash script").fill("while true; do :; done");
  await click("Run Bash");
  await page.waitForTimeout(1100);
  await click("Ctrl+C");
  await ready();
  const memory = lab.getByLabel("Linux memory");
  await memory.selectOption("256");
  await click("Cancel");
  assert.equal(await memory.inputValue(), "128");
  await memory.selectOption("256");
  await click("Restart with 256 MiB");
  await ready();
  await run("awk '/^MemTotal:/{if ($2 > 131072) print \"medium-ready\"}' /proc/meminfo", /medium-ready/);
  await run("[[ ! -f token ]] && echo fresh-$((5+3))", /fresh-8/);
  if (!live) {
    await page.route("**/linux/root.bin", (route) => route.abort());
    await click("Reset VM");
    await lab.getByText("Boot failed").waitFor();
    await click("Pi Screen");
    await pi.getByLabel("Pi terminal command").waitFor();
  }
  assert.deepEqual(errors, []);
  assert.ok(assets.length >= 4 && assets.every((s) => s === 200 || s === 304));
  console.log(
    "CLI, script, interrupt, temporary files, reset, Pi preview and mobile layout passed",
  );
} finally {
  await browser?.close();
  if (server) server.kill();
}
