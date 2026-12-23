import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { writeFileSync } from "node:fs";
const server = spawn(process.execPath, ["server.js"], {
  env: { ...process.env, DB_PATH: ":memory:", PORT: "3328" },
});
await once(server.stdout, "data");
let b;
try {
  b = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
  });
  let p = await b.newPage({ viewport: { width: 1366, height: 860 } });
  p.on("console", (m) => console.log(m.text().slice(0, 140)));
  p.on("pageerror", console.error);
  await p.goto("http://127.0.0.1:3328");
  await p.waitForSelector("canvas[data-drawn]", { timeout: 12000 });
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: "/tmp/fresh.jpg" });
  await p.setViewportSize({ width: 390, height: 844 });
  await p.screenshot({ path: "/tmp/fresh-mobile.jpg" });
  const src = await p.evaluate(async () => {
    const container = document.querySelector(".studio");
    container.style.cssText =
      "width:730px;height:600px;position:fixed;top:0;left:0";
    const canvas = container.querySelector("canvas");
    await new Promise((r) =>
      requestAnimationFrame(() => requestAnimationFrame(r)),
    );
    return new Promise((resolve) => {
      const old = HTMLCanvasElement.prototype.getContext;
      const gl = old.call(canvas, "webgl2");
      const original = gl.drawElements.bind(gl);
      gl.drawElements = (...args) => {
        original(...args);
        if (!window.queued) {
          window.queued = true;
          queueMicrotask(() => resolve(canvas.toDataURL("image/webp", 0.94)));
        }
      };
    });
  });
  writeFileSync("public/nivo.webp", Buffer.from(src.split(",")[1], "base64"));
} finally {
  await b?.close();
  server.kill();
}
