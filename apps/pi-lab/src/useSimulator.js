import { useCallback, useEffect, useRef, useState } from "react";
import { inputSlot } from "./devices";
import { createSystemCamera } from "./systemCamera";
import { pins } from "./circuits";

export default function useSimulator() {
  const [cameraSource, setCameraSource] = useState("system");
  const [cameraStatus, setCameraStatus] = useState("idle");
  const [cameraError, setCameraError] = useState("");
  const [cameraFacing, setCameraFacing] = useState("user");
  const updateCameraStatus = useCallback((nextStatus, msg = "") => {
    setCameraStatus(nextStatus);
    setCameraError(nextStatus === "unavailable" ? msg : "");
  }, []);
  const cameraRef = useRef(null);
  const [displays, setDisplays] = useState({});
  const [photo, setPhoto] = useState(null);
  const [activity, setActivity] = useState({ traffic: [], total: 0 });
  const resetDevices = () => {
    setDisplays({});
    setPhoto(null);
    setActivity({ traffic: [], total: 0 });
  };
  const [status, setStatus] = useState("Ready");
  const [version, setVersion] = useState("3.14");
  const [levels, setLevels] = useState({});
  const [pressed, setPressed] = useState({});
  const [screenCommands, setScreenCommands] = useState([]);
  const [logs, setLogs] = useState([
    { type: "info", text: "Ready to run main.py" },
  ]);
  const engine = useRef(),
    held = useRef({});
  const log = useCallback(
    (text, type = "info") => setLogs((l) => [...l.slice(-249), { text, type }]),
    [],
  );
  const active = status === "Running" || status === "Starting";
  function release({ keepCamera = false } = {}) {
    if (!keepCamera) {
      engine.current?.camera?.close();
      cameraRef.current?.close();
      cameraRef.current = null;
    }
    engine.current?.worker.terminate();
    engine.current = null;
  }
  function ensureCamera() {
    if (!cameraRef.current) {
      cameraRef.current = createSystemCamera(updateCameraStatus, (msg) => {
        if (engine.current?.error) engine.current.error(msg);
        else updateCameraStatus("unavailable", msg);
      });
    }
    return cameraRef.current;
  }
  function requestCamera(nextFacing = cameraFacing) {
    setCameraFacing(nextFacing);
    const cam = ensureCamera();
    // Keep the request inside the user gesture.
    return cam.request(nextFacing);
  }
  function stopCamera() {
    cameraRef.current?.close();
    cameraRef.current = null;
    updateCameraStatus("idle");
  }
  function prepare() {
    const worker = new Worker(new URL("./python.worker.js", import.meta.url), {
      type: "module",
    });
    const buffer = window.crossOriginIsolated
      ? new SharedArrayBuffer(128 * 4)
      : undefined;
    const inputs = buffer ? new Int32Array(buffer) : null;
    engine.current = { worker, inputs };
    const error = (message) => {
      if (engine.current?.worker !== worker) return;
      release();
      setStatus("Error");
      log(message, "error");
    };
    engine.current.error = error;
    worker.onerror = (e) =>
      error(
        e.message || "Could not start Python. Reload the page and try again.",
      );
    worker.onmessage = ({ data: { type, data } }) => {
      if (engine.current?.worker !== worker) return;
      if (type === "camera-frame" && engine.current.camera) {
        if (
          !Number.isInteger(data.width) ||
          !Number.isInteger(data.height) ||
          data.width < 1 ||
          data.height < 1 ||
          data.width > 1920 ||
          data.height > 1080 ||
          !Number.isFinite(data.zoom) ||
          data.zoom < 1 ||
          data.zoom > 3 ||
          (data.buffer &&
            (!window.crossOriginIsolated ||
              !(data.buffer instanceof SharedArrayBuffer) ||
              data.buffer.byteLength < 4 + data.width * data.height * 4))
        ) {
          error("Invalid camera frame request.");
          return;
        }
        engine.current.camera
          .capture(data, worker)
          .catch((e) => error(e.message));
      }
      if (type === "camera-close") engine.current.camera?.close();
      if (type === "ready") setVersion(data);
      if (type === "running") setStatus("Running");
      if (type === "frame") {
        if (data.traffic.length)
          setActivity((prev) => ({
            total: data.total,
            traffic: prev.traffic.concat(data.traffic).slice(-120),
          }));
        if (data.photo) setPhoto(data.photo);
        if (Object.keys(data.displays).length)
          setDisplays((old) => ({ ...old, ...data.displays }));
        if (Object.keys(data.pins).length)
          setLevels((old) => ({ ...old, ...data.pins }));
        if (data.logs.length)
          setLogs((l) =>
            l.concat(data.logs.map((text) => ({ text }))).slice(-250),
          );
        if (data.screenOps?.length) {
          setScreenCommands((old) => {
            const clearIdx = data.screenOps.findLastIndex(
              (c) => c.op === "clear",
            );
            const base = clearIdx >= 0 ? [] : old;
            const added =
              clearIdx >= 0 ? data.screenOps.slice(clearIdx) : data.screenOps;
            return base.concat(added).slice(-220);
          });
        }
      }
      if (type === "done") {
        release();
        setStatus("Finished");
        log("Program finished.");
      }
      if (type === "error") error(data);
    };
    worker.postMessage({
      type: "init",
      buffer,
      base: new URL("./python/", document.baseURI).href,
      layout: pins,
    });
    for (const pin of Object.keys(held.current))
      if (held.current[pin]) writeInput(+pin, true);
    return worker;
  }
  useEffect(() => {
    prepare();
    const leave = () => {
      if (engine.current?.camera)
        engine.current.error("Camera session closed when leaving the page.");
      else stopCamera();
    };
    window.addEventListener("pagehide", leave);
    return () => {
      window.removeEventListener("pagehide", leave);
      release();
    };
  }, []);
  function run(code, parts, settings) {
    resetDevices();
    setLogs([{ text: "$ python main.py", type: "command" }]);
    setLevels({});
    setScreenCommands([]);
    setStatus("Starting");
    const worker = engine.current?.worker ?? prepare();
    for (const [kind, values] of Object.entries(settings))
      values.forEach((v, i) => sample(kind, i, v));
    const systemCamera =
      cameraSource === "system" && parts.some((p) => p.kind === "camera");
    if (systemCamera) {
      const cam = ensureCamera();
      engine.current.camera = cam;
      // Do not let a rejected permission request leave Python waiting on a frame.
      cam.request(cameraFacing).catch(engine.current.error);
    } else {
      setCameraStatus("idle");
      setCameraError("");
    }
    worker.postMessage({
      type: "run",
      code,
      parts,
      systemCamera,
      cameraSource,
    });
  }
  function sample(kind, i, value) {
    writeInput(inputSlot(kind, i), Math.round(value * 100));
  }
  function stop(reset = false) {
    if (reset) resetDevices();
    else setDisplays({});
    if (status === "Ready") stopCamera();
    if (status !== "Ready") release();
    else for (const pin of Object.keys(held.current)) writeInput(+pin, false);
    setLevels({});
    setScreenCommands([]);
    setStatus("Ready");
    held.current = {};
    setPressed({});
    if (reset) {
      setLogs([{ type: "info", text: "Ready to run main.py" }]);
    } else log("Simulation stopped.");
  }
  const setManualPin = useCallback((pin, value) => {
    setLevels((old) => ({
      ...old,
      [pin]: { mode: "OUT", value: Number(value) },
    }));
  }, []);
  function writeInput(pin, pressed) {
    const engineNow = engine.current;
    if (!engineNow) return;
    if (engineNow.inputs) {
      Atomics.store(engineNow.inputs, pin, Number(pressed));
      Atomics.notify(engineNow.inputs, 28);
    } else engineNow.worker.postMessage({ type: "input", pin, pressed });
  }
  const input = useCallback((pin, pressed) => {
    held.current = { ...held.current, [pin]: pressed };
    setPressed(held.current);
    writeInput(pin, pressed);
  }, []);
  useEffect(() => {
    const blur = () =>
      Object.keys(held.current).forEach((pin) => input(+pin, false));
    window.addEventListener("blur", blur);
    return () => window.removeEventListener("blur", blur);
  }, [input]);
  return {
    cameraSource,
    cameraStatus,
    cameraError,
    cameraFacing,
    requestCamera,
    stopCamera,
    setCameraSource: (source) => {
      if (active) return;
      if (source !== "system") stopCamera();
      setCameraSource(source);
      setCameraStatus("idle");
      setCameraError("");
      setDisplays((old) => ({ ...old, camera: null, vision: null, tft: null }));
      setPhoto(null);
    },
    activity,
    displays,
    photo,
    sample,
    levels,
    pressed,
    logs,
    screenCommands,
    version,
    status,
    active,
    run,
    stop,
    input,
    log,
    setManualPin,
    clear: () => {
      setLogs([]);
      setScreenCommands([]);
    },
  };
}
