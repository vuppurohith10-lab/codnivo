// Manual performance comparison. Use foreground Chrome on the same GPU for both runs.
// The phone preset emulates touch, viewport and DPR, not another device's chipset.
import { chromium } from "playwright";
import { once } from "node:events";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";

const live = process.argv.includes("--live");
const base = live ? "https://codnivo.in" : "http://127.0.0.1:3294";
const server =
  !live &&
  spawn(process.execPath, ["server/server.js"], {
    env: {
      ...process.env,
      PORT: "3294",
      DB_PATH: ":memory:",
      GOOGLE_CLIENT_ID: "",
      OFFLINE_TUTOR: "true",
    },
  });
let browser;
try {
  if (server) await once(server.stdout, "data");
  browser = await chromium.launch({ channel: "chrome", headless: false });
  console.log("Chrome", browser.version());
  const pairs = Math.min(10, Math.max(1, Number(process.env.PAIRS) || 1));
  for (let sample = 1; sample <= pairs; sample++) {
    for (const phone of [false, true]) {
      const page = await browser.newPage({
        viewport: phone
          ? { width: 390, height: 820 }
          : { width: 1366, height: 780 },
        isMobile: phone,
        hasTouch: phone,
        deviceScaleFactor: phone ? 3 : 1,
      });
      const baseline = await page.evaluate(async () => {
        const frame = () =>
          new Promise((resolve) => requestAnimationFrame(resolve));
        let t = await frame();
        const gaps = [];
        while (gaps.length < 30) {
          const next = await frame();
          gaps.push(next - t);
          t = next;
        }
        return gaps.sort((a, b) => a - b)[15];
      });
      console.log("Blank tab refresh", Math.round(1000 / baseline));
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("response", (r) => {
        if (r.status() >= 400 && r.url().startsWith(base + "/assets/"))
          errors.push(r.status() + " " + r.url());
      });
      await page.addInitScript(() => {
        window.tasks = [];
        new PerformanceObserver((list) =>
          window.tasks.push(
            ...list.getEntries().map((e) => Math.round(e.duration)),
          ),
        ).observe({ type: "longtask", buffered: true });
        // Count actual WebGL frames separately from animation callbacks.
        const wait = WebGL2RenderingContext.prototype.clientWaitSync;
        WebGL2RenderingContext.prototype.clientWaitSync = function (...args) {
          const result = wait.apply(this, args);
          if (result === this.TIMEOUT_EXPIRED)
            this.canvas.queueWaits = (this.canvas.queueWaits || 0) + 1;
          return result;
        };
        const clear = WebGL2RenderingContext.prototype.clear;
        WebGL2RenderingContext.prototype.clear = function (mask) {
          if (this.canvas.isConnected && mask & this.COLOR_BUFFER_BIT)
            this.canvas.renders = (this.canvas.renders || 0) + 1;
          return clear.call(this, mask);
        };
      });
      for (const track of (
        process.env.TRACKS || "dashboard,arduino,esp32,pico,stm32,rpi"
      ).split(",")) {
        const dashboard = track === "dashboard",
          pi = track === "rpi";
        const path = dashboard
          ? "/?page=library&view=learning"
          : "/?page=compiler&track=" + track;
        for (const run of process.env.PAIRS ? ["cold", "warm"] : ["single"]) {
          await page.goto(base + path, { waitUntil: "domcontentloaded" });
          const scope = pi ? page.frameLocator(".rpiLabFrame iframe") : page;
          const area = scope
            .locator(
              dashboard
                ? ".trackProgress"
                : pi
                  ? ".viewport canvas"
                  : ".benchWorld canvas",
            )
            .first();
          await area.waitFor({ timeout: 30000 });
          if (!dashboard) {
            await scope
              .getByRole("button", {
                name: pi ? "Run simulation" : "Start",
                exact: true,
              })
              .first()
              .click();
            await area.evaluate((el) =>
              el.scrollIntoView({ block: "center", behavior: "instant" }),
            );
          }
          if (!dashboard) {
            await scope
              .locator(
                pi
                  ? ".viewport canvas[data-ready]"
                  : ".benchWorld canvas[data-ready]",
              )
              .waitFor();
            if (pi)
              await scope.locator(".state.Running").waitFor({ timeout: 35000 });
          }
          await page.waitForTimeout(850);
          const perf = await area.evaluate(
            async (el, { dashboard, baseline, phone }) => {
              if (document.hidden) throw Error("Chrome tab is hidden");
              const gl = !dashboard && el.getContext("webgl2");
              const debug = gl && gl.getExtension("WEBGL_debug_renderer_info");
              const gpu =
                debug && gl.getParameter(debug.UNMASKED_RENDERER_WEBGL);
              const b = el.getBoundingClientRect();
              const x = b.x + b.width * 0.5,
                y = b.y + b.height * 0.45;
              const max = document.documentElement.scrollHeight - innerHeight;
              const pointer = (action, dx) =>
                el.dispatchEvent(
                  new PointerEvent(action, {
                    clientX: x + dx,
                    clientY: y,
                    pointerId: 1,
                    pointerType: phone ? "touch" : "mouse",
                    isPrimary: true,
                    button: 0,
                    buttons: action === "pointerup" ? 0 : 1,
                    bubbles: true,
                  }),
                );
              const initialWidth = el.width;
              el.queueWaits = 0;
              const init = window.tasks.splice(0);
              if (!dashboard) pointer("pointerdown", 0);
              const gaps = [];
              const frame = () =>
                new Promise((resolve) => requestAnimationFrame(resolve));
              let t = await frame();
              const start = t,
                first = el.renders || 0;
              while (t - start < 2500) {
                const angle = ((t - start) * Math.PI * 2) / 2500;
                if (dashboard)
                  window.scrollTo({
                    top: (max * (1 - Math.cos(angle))) / 2,
                    behavior: "instant",
                  });
                else pointer("pointermove", Math.sin(angle) * b.width * 0.23);
                const next = await frame();
                gaps.push(next - t);
                t = next;
              }
              // End the frame-counting interval before settling and sharpening.
              const rendered = (el.renders || 0) - first;
              const tasks = window.tasks.slice();
              const queueWaits = el.queueWaits;
              let recoveryMs = 0;
              if (!dashboard) {
                const released = performance.now();
                pointer("pointerup", 0);
                await frame();
                while (
                  initialWidth !== el.width &&
                  performance.now() - released < 1000
                )
                  await frame();
                recoveryMs = Math.round(performance.now() - released);
                await new Promise((resolve) => setTimeout(resolve, 250));
                if (initialWidth !== el.width)
                  throw Error("Resolution did not recover after orbit");
              }
              gaps.sort((a, b) => a - b);
              const seconds = (t - start) / 1000;
              return {
                gpu,
                queueWaits,
                rendered,
                recoveryMs,
                pixels: [el.width, el.height],
                init,
                fps: Math.round(gaps.length / seconds),
                webgl: dashboard ? null : Math.round(rendered / seconds),
                p95: +gaps[Math.floor(gaps.length * 0.95)].toFixed(1),
                late: gaps.filter((d) => d > 1.5 * baseline).length,
                over50: gaps.filter((d) => d > 50).length,
                tasks,
                draws: el.dataset.draws,
              };
            },
            { dashboard, baseline, phone },
          );
          console.log(
            phone ? "mobile" : "laptop",
            track,
            sample,
            run,
            JSON.stringify(perf),
          );
          if (!dashboard) {
            assert(perf.webgl > 2, "Orbit did not render");
            await scope
              .getByRole("button", {
                name: pi ? "Stop simulation" : "Stop",
                exact: true,
              })
              .first()
              .click();
          }
        }
      }
      assert.deepEqual(errors, []);
      await page.close();
    }
  }
} finally {
  await browser?.close();
  if (server) server.kill();
}
