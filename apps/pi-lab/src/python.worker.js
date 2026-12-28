import gpioSource from "./gpio.py?raw";
import peripherals from "./peripherals.py?raw";
import extensions from "./extensions.py?raw";
import components from "./components.py?raw";
import vision from "./vision.py?raw";
import camera from "./camera.py?raw";
import { inputSlot } from "./devices.js";

let modelRoot;
let interpreter,
  shared,
  lastFlush = 0,
  nextPoll = 0;
let skipped = 0,
  pins = {},
  logs = [],
  screenOps = [],
  displays = {},
  traffic = [],
  total = 0,
  photo = null;
const inputs = {};
const send = (type, data) => postMessage({ type, data });
function flush(force = false) {
  const now = performance.now();
  if (!force && now - lastFlush < 40) return;
  if (
    logs.length ||
    Object.keys(pins).length ||
    screenOps.length ||
    traffic.length ||
    photo ||
    Object.keys(displays).length
  ) {
    if (skipped) logs.unshift("… " + skipped + " earlier lines skipped");
    skipped = 0;
    send("frame", { pins, logs, screenOps, traffic, total, displays, photo });
    pins = {};
    logs = [];
    screenOps = [];
    traffic = [];
    displays = {};
    photo = null;
  }
  lastFlush = now;
}
function log(line) {
  if (logs.length >= 64) {
    logs.shift();
    skipped++;
  }
  logs.push(String(line).slice(0, 2000));
  flush();
}
const get = (i) => (shared ? Atomics.load(shared, i) : inputs[i] || 0);
// A camera read must look synchronous to Python even on browsers without
// WebAssembly JSPI. Reuse one shared frame buffer when isolation is enabled.
let cameraBuffer, resolveFrame;
function readCamera(width, height, zoom) {
  if (!shared)
    return new Promise((resolve) => {
      resolveFrame = resolve;
      send("camera-frame", { width, height, zoom });
    });
  const size = 4 + Math.max(512, width * height * 4);
  if (!cameraBuffer || cameraBuffer.byteLength < size)
    cameraBuffer = new SharedArrayBuffer(size);
  const signal = new Int32Array(cameraBuffer, 0, 1);
  Atomics.store(signal, 0, 0);
  send("camera-frame", { width, height, zoom, buffer: cameraBuffer });
  Atomics.wait(signal, 0, 0);
  const length = Atomics.load(signal, 0);
  const pixels = new Uint8Array(cameraBuffer, 4, Math.abs(length)).slice();
  return length < 0 ? { error: new TextDecoder().decode(pixels) } : { pixels };
}
const bridge = {
  camera_read: readCamera,
  camera_close: () => send("camera-close"),
  camera_async: () => !shared,
  connected: (pin) => get(pin) > 0,
  sample: (kind, i) => get(inputSlot(kind, i)) / 100,
  needs_poll: () => !shared && performance.now() >= nextPoll,
  wait: (ms) => {
    flush();
    if (shared) Atomics.wait(shared, 28, 0, ms);
    else {
      nextPoll = performance.now() + 10;
      return new Promise((resolve) => setTimeout(resolve, ms));
    }
  },
  pin: (pin, mode, value) => {
    pins[pin] = { mode, value };
    flush();
  },
  screen: (json) => {
    const cmd = JSON.parse(json);
    if (cmd.op === "clear") screenOps = [cmd];
    else if (screenOps.length < 220) screenOps.push(cmd);
    flush();
  },
  trace: (bus, device, op, detail) => {
    total++;
    if (traffic.length >= 24) traffic.shift();
    traffic.push({
      id: total,
      bus,
      device,
      op,
      detail: String(detail).slice(0, 112),
    });
    flush();
  },
  display: (kind, bytes) => {
    const value = bytes.toJs();
    if (value.byteLength <= 3000000) displays[kind] = value;
    flush();
  },
  file: (name, mime, data) => {
    const bytes = data.toJs();
    if (bytes.byteLength <= 5000000)
      photo = { name: String(name).split("/").pop(), mime, bytes };
    flush();
  },
};
async function init({ buffer, layout }) {
  // The runtime is a sibling of assets/ (or src/ on the dev server).
  const base = new URL("../python/", self.location.href).href;
  modelRoot = new URL("../models/", base);
  shared = buffer ? new Int32Array(buffer) : null;
  const { loadPyodide } = await import(/* @vite-ignore */ base + "pyodide.mjs");
  const py = await loadPyodide({
    indexURL: base,
    stdout: log,
    stderr: log,
    jsglobals: Object.create(null),
  });
  py.registerJsModule("sim_io", bridge);
  py.globals.set("_layout", JSON.stringify(layout));
  py.runPython(gpioSource);
  send("ready", py.runPython("sys.version.split()[0]"));
  return py;
}
self.onmessage = async ({ data }) => {
  try {
    if (data.type === "camera-result") {
      const resolve = resolveFrame;
      resolveFrame = null;
      resolve?.(data);
      return;
    }
    if (data.type === "init") {
      interpreter = init(data);
      await interpreter;
    }
    if (data.type === "input") inputs[data.pin] = data.pressed;
    if (data.type === "run") {
      const py = await interpreter;
      const match = (re) => re.test(data.code);
      const ai = match(/\bcodnivo_vision\b/);
      const cameraNeeded =
        ai ||
        data.parts.some((p) => p.kind === "camera") ||
        match(/\b(picamera2?|cv2)\b/);
      const packages = [];
      if (cameraNeeded || match(/\bnumpy\b/)) packages.push("numpy");
      if (
        cameraNeeded ||
        data.parts.some((p) => p.kind === "oled" || p.kind === "tft") ||
        match(/\b(PIL|adafruit_ssd1306)\b/)
      )
        packages.push("pillow");
      if (ai || match(/\bcv2\b/)) packages.push("opencv-python");
      if (packages.length)
        await py.loadPackage(packages, { messageCallback: () => {} });
      const sample = data.cameraSource === "sample" && cameraNeeded;
      if (sample || ai) {
        py.FS.mkdirTree("/models");
        const files = {};
        if (sample) files["sample.png"] = "astronaut.png";
        if (ai) {
          files["yunet.onnx"] = "face_detection_yunet_2023mar.onnx";
          files["nanodet.onnx"] = "object_detection_nanodet_2022nov.onnx";
        }
        await Promise.all(
          Object.entries(files).map(async ([name, file]) => {
            const res = await fetch(new URL(file, modelRoot));
            if (!res.ok) throw Error("Could not load " + file);
            py.FS.writeFile(
              "/models/" + name,
              new Uint8Array(await res.arrayBuffer()),
            );
          }),
        );
      }
      py.globals.set("_sample_photo", sample);
      py.globals.set("_circuit", JSON.stringify(data.parts));
      py.globals.set("_source", data.code);
      py.runPython(peripherals);
      py.runPython(extensions);
      py.runPython(components);
      if (cameraNeeded) {
        py.globals.set("_system_camera", Boolean(data.systemCamera));
        py.runPython(camera);
      }
      if (ai) py.runPython(vision);
      send("running");
      const error = await py.runPythonAsync("_execute(_source)");
      flush(true);
      if (error) send("error", error);
      else send("done");
    }
  } catch (e) {
    flush(true);
    send("error", e.message);
  }
};
