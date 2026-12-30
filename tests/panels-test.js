import { chromium } from "playwright";
import { once } from "node:events";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
const url = "http://127.0.0.1:3277";
const server = spawn(process.execPath, ["server/server.js"], {
  env: {
    ...process.env,
    DB_PATH: ":memory:",
    PORT: "3277",
    OFFLINE_TUTOR: "true",
  },
});
let browser;
try {
  await once(server.stdout, "data");
  browser = await chromium.launch({ channel: "chrome" });
  for (const [width, motion] of [
    [1366, "no-preference"],
    [360, "reduce"],
  ]) {
    const p = await browser.newPage({
      viewport: { width, height: 870 },
      reducedMotion: motion,
    });
    p.setDefaultTimeout(10000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(url + "/?page=library");
    await p.locator(".motionRail[data-placed]").waitFor();
    assert(
      await p
        .locator(".motionRail")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
    for (const [name, total] of [
      ["Hardware labs", 5],
      ["Software", 5],
      ["Notes & Labs", 0],
      ["Contact me", 0],
      ["All", 10],
    ]) {
      const tab = p.getByRole("tab", { name, exact: true });
      await tab.click();
      await p.waitForFunction(
        (title) =>
          document.querySelector(".motionRail [aria-selected=true]")
            ?.textContent === title,
        name,
      );
      assert.equal(await p.locator(".featuredCard").count(), total);
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      assert(
        await tab.evaluate((button) => {
          const s = button.parentElement.style;
          return (
            parseFloat(s.getPropertyValue("--rail-x")) === button.offsetLeft &&
            parseFloat(s.getPropertyValue("--rail-w")) === button.offsetWidth
          );
        }),
      );
    }
    await p
      .locator(".featuredTabs")
      .evaluate((element) => (element.scrollLeft = 0));
    await p.screenshot({
      path: "/tmp/cdn-panels-" + width + ".png",
      animations: "disabled",
    });
    if (width === 360) {
      await p.evaluate(() => {
        localStorage.setItem("codnivo_arduino_progress",
          JSON.stringify({ current: 2, done: [0, 1, 1, 31] }));
        localStorage.setItem("codnivo_esp32_progress",
          JSON.stringify({ current: 0, done: [2, 5] }));
      });
      await p.reload();
      await p.locator(".featuredCard.arduino").waitFor();
      for (const [track, expected] of [["arduino", "3 of 37"], ["esp32", "2 of 26"]]) {
        assert.match(
          await p.locator(".featuredCard." + track + " .featuredProgress").innerText(),
          new RegExp(expected),
        );
      }
      for (const size of [320, 390, 768, 820, 1024, 1366, 360]) {
        await p.setViewportSize({ width: size, height: 870 });
        assert(await p.locator("header nav").evaluate(
          (nav) => nav.scrollWidth <= nav.clientWidth + 1,
        ), "Navigation clipped at " + size);
      }
      await p.getByLabel("Switch course").selectOption("Arduino");
      await p.locator(".ardHero .chipArt").waitFor();
      assert.equal(new URL(p.url()).searchParams.get("lab"), "2");
      await p.getByRole("button", { name: "Courses", exact: true }).click();
      await p.locator(".featuredPrimaryBtn").click();
      await p.locator(".ardHero").waitFor();
      assert.equal(new URL(p.url()).searchParams.get("lab"), "2");
    }
    await p.goto(url + "/?page=compiler&track=c");
    await p.locator(".compilerSwitch[data-placed]").waitFor();
    await p.locator(".compilerSwitch").getByText("Arduino Uno R3").click();
    await p.locator(".benchWorld").waitFor();
    assert.equal(await p.locator(".tutor .askNivo").count(), 0);
    await p.getByRole("button", { name: "Build with Nivo" }).click();
    await p.locator("#nivo-question:focus").waitFor();
    await p.keyboard.press("Escape");
    await p.locator(".sandboxProjects button:focus").waitFor();
    await p.keyboard.press("Control+k");
    await p.locator("#nivo-question:focus").waitFor();
    await p.keyboard.press("Escape");
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.deepEqual(errors, []);
    await p.close();
  }
  const rollout = await browser.newPage();
  // Simulate a missing chunk for one entire document load. Preload and
  // import may each fetch it. Avoid page evaluation until the retry starts
  // because browser automation can grant transient user activation.
  let loads = 0;
  rollout.on("request", request => {
    if (request.isNavigationRequest() && request.frame() === rollout.mainFrame()) loads++;
  });
  const retry = rollout.waitForResponse(response =>
    loads === 2 && /\/assets\/RpiCourse-.*\.js$/.test(response.url()) && response.ok(),
  { timeout: 15000 });
  await rollout.route("**/assets/RpiCourse-*.js", route =>
    loads === 1 ? route.fulfill({status: 404}) : route.continue(),
  );
  await Promise.all([rollout.goto(url + "/?page=rpi&lesson=0"), retry]);
  await rollout.locator(".rpiHero").waitFor({timeout: 10000});
  assert.equal(loads, 2);
  await rollout.close();

  const blocked = await browser.newPage();
  // Preload and import may both request the failed resource. Count actual
  // document loads to detect a refresh loop.
  let visits = 0;
  blocked.on("framenavigated", frame => {
    if (frame === blocked.mainFrame()) visits++;
  });
  await blocked.route("**/assets/ArduinoCourse-*.js", route => route.abort());
  const target = url + "/?page=arduino&lab=0";
  await blocked.goto(target);
  // Avoid calling evaluate during the initial load. A user gesture cancels
  // recovery so an ongoing session cannot be interrupted.
  await blocked.waitForEvent("framenavigated", {
    predicate: frame => frame === blocked.mainFrame(),
    timeout: 9000,
  });
  await blocked.getByText("Reload this page").waitFor({ timeout: 9000 });
  await blocked.waitForTimeout(1500);
  assert.equal(visits, 2);
  console.log(
    "Panel switching, responsive layout, reduced motion and lazy load recovery passed",
  );
} finally {
  await browser?.close();
  server.kill();
}
