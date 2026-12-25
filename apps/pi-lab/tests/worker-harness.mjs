import { strict as assert } from "node:assert";
import { readdir } from "node:fs/promises";
import { chromium } from "playwright";
import { preview } from "vite";
import { pins, labExamples } from "../src/circuits.js";
import { defaults, inputSlot, validate } from "../src/devices.js";
export async function withWorker(
  callback,
  { cameraSource = "virtual", port = 4216 } = {},
) {
  const server = await preview({ preview: { host: "127.0.0.1", port } });
  const browser = await chromium.launch();
  const all = labExamples.at(-1);
  assert.equal(validate(all.parts), "");
  const files = await readdir("dist/assets");
  const worker = files.find((f) => f.startsWith("python.worker-"));
  const samples = Object.entries(defaults).flatMap(([k, vs]) =>
    vs.map((v, i) => [inputSlot(k, i), Math.round(v * 100)]),
  );
  try {
    const page = await browser.newPage();
    await page.route("**/assets/index*.js", (route) =>
      route.fulfill({ contentType: "text/javascript", body: "" }),
    );
    await page.goto(server.resolvedUrls.local[0]);
    async function test(name, code, parts = all.parts, shared = true) {
      const result = await page.evaluate(
        ({ worker, code, parts, pins, samples, shared, cameraSource }) =>
          new Promise((resolve, reject) => {
            const w = new Worker("./assets/" + worker, { type: "module" });
            const buffer = shared ? new SharedArrayBuffer(128 * 4) : undefined;
            const area = shared ? new Int32Array(buffer) : null;
            const start = performance.now();
            const timer = setTimeout(() => {
              w.terminate();
              reject(Error("timeout"));
            }, 90000);
            let ready,
              photo = 0,
              total = 0,
              frames = 0,
              lines = 0,
              largest = 0,
              logs = [],
              displays = {};
            w.onerror = (e) => reject(Error(e.message));
            w.onmessage = ({ data: { type, data } }) => {
              if (type === "running") ready = performance.now();
              if (type === "frame") {
                frames++;
                total = data.total;
                largest = Math.max(largest, data.traffic.length);
                lines += data.logs.length;
                logs = logs
                  .concat(data.logs)
                  .slice(cameraSource === "sample" ? -35 : -3);
                for (const [k, v] of Object.entries(data.displays))
                  displays[k] = [
                    v.length,
                    Math.max(...v.slice(0, 2000)),
                    ...(k === "tft" ? v.slice(0, 4) : []),
                  ];
                if (data.photo) photo = data.photo.bytes.length;
              }
              if (type === "done" || type === "error") {
                clearTimeout(timer);
                w.terminate();
                resolve({
                  type,
                  error: data,
                  frames,
                  lines,
                  largest,
                  total,
                  logs,
                  photo,
                  displays,
                  ms: Math.round(performance.now() - (ready || start)),
                });
              }
            };
            w.postMessage({
              type: "init",
              buffer,
              base: new URL("./python/", document.baseURI).href,
              layout: pins,
            });
            for (const [pin, pressed] of samples) {
              if (area) area[pin] = pressed;
              else w.postMessage({ type: "input", pin, pressed });
            }
            w.postMessage({ type: "run", code, parts, cameraSource });
          }),
        { worker, code, parts, pins, samples, shared, cameraSource },
      );
      console.log(name, JSON.stringify(result));
      assert.equal(result.type, "done", result.error);
      assert.ok(result.largest <= 24);
      return result;
    }
    await callback(test, all);
  } finally {
    await browser.close();
    await server.close();
  }
}
