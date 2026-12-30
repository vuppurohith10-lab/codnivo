import SignalScope from "../../../src/components/SignalScope.jsx";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Box,
  PanelsTopLeft,
  Cable,
  Mouse,
  Cpu,
  Maximize,
  Minimize,
  Plus,
  Minus,
  Scan,
  EllipsisVertical,
  Grid2X2,
  Monitor,
  PanelTop,
  Rotate3D,
  Settings2,
  Activity,
  CircuitBoard,
} from "lucide-react";
import {Selection,LevelTrace} from "./Motion";
import { Devices, usePreview } from "./Devices";
import { SymbolIcon } from "./Builder";
import { slots, isGPIO, port, MAX_PARTS } from "./devices";
import { createScene } from "./scene";
import PiScreenPanel from "./PiScreenPanel";
import { pins, colors, partName } from "./circuits";

export function PartIcon({ part, id }) {
  if (part.kind === "button")
    return (
      <svg viewBox="0 0 36 36" className="particon" aria-hidden="true">
        <path d="M7 6v24m22-24v24" stroke="#9da8b9" strokeWidth="3" />
        <rect x="4" y="7" width="28" height="22" rx="3" fill="#212835" />
        <rect x="5" y="8" width="26" height="19" rx="3" fill="#c7ccd5" />
        <circle cx="18" cy="17.5" r="8.3" fill="#273449" />
        <circle cx="18" cy="17" r="7" fill="#236cf3" />
        <path
          d="M14 14q2-3 6-2"
          strokeWidth="1.7"
          stroke="#87c7ff"
          fill="none"
          strokeLinecap="round"
        />
      </svg>
    );
  const c = colors[part.color];
  return (
    <svg viewBox="0 0 36 40" className="particon" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" x2="1" y1="0" y2=".28">
          <stop offset="0" stopColor={c} />
          <stop offset=".28" stopColor="#fff" stopOpacity=".4" />
          <stop offset=".65" stopColor={c} />
          <stop offset="1" stopColor="#430c00" stopOpacity=".25" />
        </linearGradient>
      </defs>
      <path
        d="M14 22v15m8-15v12"
        stroke="#8c98aa"
        strokeWidth="2.35"
        strokeLinecap="round"
      />
      <path d="M8.5 22V13a9.5 9.5 0 1 1 19 0v9Z" fill={c} stroke="#19223722" />
      <path d="M8.5 22V13a9.5 9.5 0 1 1 19 0v9Z" fill={"url(#" + id + ")"} />
      <rect
        x="6.3"
        y="20.1"
        width="23.4"
        height="5.3"
        rx="2"
        fill={c}
        stroke="#19223718"
      />
      <rect
        x="6.3"
        y="20.1"
        width="23.4"
        height="5.3"
        rx="2"
        fill={"url(#" + id + ")"}
      />
      <path
        d="M12.3 14q0-5 4-6"
        stroke="white"
        strokeOpacity=".9"
        fill="none"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Axes({ axisRef }) {
  return (
    <svg
      className="axes"
      ref={axisRef}
      viewBox="-40 -40 80 80"
      aria-hidden="true"
    >
      {["X", "Y", "Z"].map((n, i) => (
        <g key={n} fill={["#ed5d61", "#17aa76", "#3d83f8"][i]}>
          <line
            stroke={["#ed5d61", "#17aa76", "#3d83f8"][i]}
            strokeWidth="1.9"
          />
          <circle r="3.4" />
          <text fontSize="11" fontWeight="700" textAnchor="middle">
            {n}
          </text>
        </g>
      ))}
      <circle r="3.5" fill="#8291a7" />
    </svg>
  );
}

function Pinout({ parts, levels, selected, select, edit, unavailable }) {
  const label = (p) => (typeof p === "number" ? "GPIO " + p : p);
  const getPart = (k) =>
    parts.find((p) => slots(p).some(([, n]) => n === pins[k]));
  const desc = (k) => {
    const p = pins[k],
      l = levels[p];
    if (typeof p !== "number")
      return p === "GND" ? "Ground" : p === "3V3" ? "3.3 V" : "5 V";
    if (!l) {
      const link = getPart(k);
      return link && !isGPIO(link)
        ? slots(link).find(([, n]) => n === p)[0]
        : "Idle";
    }
    return (
      l.mode +
      " · " +
      (l.value === 0
        ? "LOW"
        : l.value === 1
          ? "HIGH"
          : Math.round(l.value * 100) + "%")
    );
  };
  const part = getPart(selected);
  return (
    <div className="pinout">
      <div className="pinbody">
        {unavailable && (
          <p>WebGL 2 is unavailable. Use the interactive GPIO header here.</p>
        )}
        <div className="pin-title">
          <strong>40-pin GPIO header</strong>
          <span>BCM numbering</span>
        </div>
        <div className="pinmap">
          {pins.map((p, k) => (
            <button
              key={k}
              className={
                (selected === k ? "selected " : "") +
                (levels[p]?.value ? "high" : "")
              }
              onClick={() => select(k)}
            >
              <b>{k + 1}</b>
              <span>{label(p)}</span>
              <i
                style={{
                  background:
                    colors[getPart(k)?.color] ||
                    (getPart(k) ? "#337fff" : undefined),
                }}
              />
              <small>{desc(k)}</small>
            </button>
          ))}
        </div>
        <div className="pinInfo">
          <div>
            <strong>
              Pin {selected + 1} · {label(pins[selected])}
            </strong>
            <br />
            {part ? partName(part) + " · " : ""}
            {desc(selected)}
          </div>
          {typeof pins[selected] === "number" &&
            (part || parts.length < MAX_PARTS) && (
              <button
                className="link"
                onClick={() =>
                  edit(part ? parts.indexOf(part) : -1, pins[selected])
                }
              >
                {part ? "Edit component" : "+ Connect"}
              </button>
            )}
        </div>
      </div>
    </div>
  );
}

const LinuxLab = React.lazy(() => import("./LinuxLab"));

class LinuxBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) {
      return this.props.active ? (
        <p role="alert">Linux could not load. Use Pi Screen, or save your work and reload to retry.</p>
      ) : null;
    }
    return this.props.children;
  }
}

export default function Workbench({
  parts,
  sim,
  code,
  build,
  onRun,
  settings,
  onSample,
  edit,
  full,
  setFull,
}) {
  const frame = usePreview(sim.displays.camera);
  const canvas = useRef(),
    scene = useRef(),
    axes = useRef(),
    editor = useRef(edit),
    screenActionRef = useRef(),
    bootTimer = useRef();
  editor.current = edit;
  const [bashRunning,setBashRunning]=useState(false);
  const [linux, openLinux] = useState(()=>new URLSearchParams(location.search).has("bash"));
  const [view, setView] = useState(linux ? "linux" : "3d");
  useEffect(() => {
    if (
      parts.some((p) => p.kind === "camera") &&
      (code.includes("codnivo_vision") ||
        code.includes("cv2.VideoCapture") ||
        code.includes("MotionSensor"))
    )
      setView("devices");
  }, [parts]);
  const [selected, select] = useState(10);
  const [zoom, setZoom] = useState(100);
  const [desk, setDesk] = useState(false);
  const [signals,setSignals]=useState(()=> {
    try{return localStorage.getItem("codnivo:signals")!=="off"}catch{return true}
  });
  const [top, setTop] = useState(false);
  const [hover, setHover] = useState();
  const [failed, setFailed] = useState(false);
  const [screenOpts, setScreenOpts] = useState({
    power: true,
    app: "desktop",
    wallpaper: "dawn",
    brightness: 100,
    menuOpen: false,
    inputBuffer: "",
    bootProgress: 1,
  });

  const updateScreenOpts = useCallback(
    (patch) => setScreenOpts((prev) => ({ ...prev, ...patch })),
    [],
  );

  const triggerReboot = useCallback(() => {
    clearInterval(bootTimer.current);
    setScreenOpts((prev) => ({
      ...prev,
      power: true,
      menuOpen: false,
      bootProgress: 0.08,
    }));
    if(matchMedia("(prefers-reduced-motion: reduce)").matches){
      setScreenOpts(prev=>({...prev,bootProgress:1}));
      return;
    }
    const started = performance.now();
    bootTimer.current = setInterval(() => {
      const p = Math.min(1, (performance.now() - started) / 2100);
      setScreenOpts((prev) => ({ ...prev, bootProgress: p }));
      if (p >= 1) clearInterval(bootTimer.current);
    }, 65);
  }, []);

  useEffect(() => () => clearInterval(bootTimer.current), []);

  const handleScreenAction = useCallback(
    (action) => {
      if (!action) return;
      if (action === "menu") {
        setScreenOpts((prev) => ({ ...prev, menuOpen: !prev.menuOpen }));
      } else if (action === "closeMenu") {
        setScreenOpts((prev) => ({ ...prev, menuOpen: false }));
      } else if (action.startsWith("app:")) {
        setScreenOpts((prev) => ({
          ...prev,
          app: action.slice(4),
          menuOpen: false,
        }));
      } else if (action === "run") {
        setScreenOpts((prev) => ({ ...prev, menuOpen: false }));
        onRun();
      } else if (action === "clear") {
        sim.clear();
        setScreenOpts((prev) => ({ ...prev, menuOpen: false }));
      } else if (action === "power") {
        setScreenOpts((prev) => {
          const nextPower = !prev.power;
          if (nextPower) {
            setTimeout(() => triggerReboot(), 0);
          }
          return { ...prev, power: nextPower, menuOpen: false };
        });
      } else if (action === "reboot") {
        triggerReboot();
      } else if (action === "focusTerminal") {
        setView("screen");
      } else if (action.startsWith("pin:")) {
        const pin = Number(action.slice(4));
        if (sim.active) {
          sim.log(
            "Stop main.py first to manually toggle GPIO " + pin + ".",
            "info",
          );
        } else {
          const cur = sim.levels[pin]?.value || 0;
          sim.setManualPin(pin, cur ? 0 : 1);
          sim.log(`GPIO ${pin} -> ${cur ? "LOW" : "HIGH"}`, "prompt");
        }
      } else if (action.startsWith("btn:")) {
        const pin = Number(action.slice(4));
        const cur = !!sim.pressed[pin];
        sim.input(pin, !cur);
        sim.log(
          `Button GPIO ${pin} -> ${!cur ? "HELD" : "RELEASED"}`,
          "prompt",
        );
      }
    },
    [onRun, sim, triggerReboot],
  );
  screenActionRef.current = handleScreenAction;

  const handleTerminalCommand = useCallback(
    (raw) => {
      const lower = raw.toLowerCase();
      sim.log(`pi@codnivo:~ $ ${raw}`, "command");
      setScreenOpts((prev) => ({ ...prev, inputBuffer: "" }));

      if (lower === "help") {
        sim.log(
          "Commands: help, run, stop, clear, ls, cat main.py, gpio readall, pin <n> on|off|toggle, uname -a, neofetch, date, whoami, hostname, pwd, echo <msg>, reboot, power off",
          "info",
        );
      } else if (
        lower === "run" ||
        lower === "python main.py" ||
        lower === "python3 main.py"
      ) {
        if (!sim.active) onRun();
        else sim.log("main.py is already running.", "info");
      } else if (lower === "stop") {
        if (sim.active) sim.stop();
        else sim.log("No simulation is currently running.", "info");
      } else if (lower === "clear") {
        sim.clear();
      } else if (lower === "ls" || lower === "ls -la") {
        sim.log("main.py   gpio_lab.json   README.md   Desktop/");
      } else if (lower === "pwd") {
        sim.log("/home/pi/codnivo");
      } else if (lower === "whoami") {
        sim.log("pi");
      } else if (lower === "hostname") {
        sim.log("codnivo-pi4");
      } else if (lower === "date") {
        sim.log(new Date().toString());
      } else if (lower === "uname -a") {
        sim.log("Linux codnivo-pi4 6.6.51-rpt-rpi-v8 #1 SMP aarch64 GNU/Linux");
      } else if (lower === "neofetch") {
        sim.log(
          "Raspberry Pi 4 Model B Rev 1.5 · BCM2711 · 4GB LPDDR4",
          "prompt",
        );
        sim.log(`OS: Raspberry Pi OS (Codnivo Sim) · Python ${sim.version}`);
        sim.log(`Display: HDMI-A-1 1024×600 · Attached parts: ${parts.length}`);
      } else if (lower === "cat main.py") {
        sim.log("Opened main.py • " + code.split("\n").length + " lines");
      } else if (lower === "gpio readall") {
        if (!parts.length) {
          sim.log("No components attached.", "info");
        } else {
          parts.forEach((p) => {
            if (!isGPIO(p)) {
              sim.log(partName(p) + " · " + port(p));
              return;
            }
            const val =
              p.kind === "button"
                ? sim.pressed[p.pin]
                  ? 1
                  : 0
                : sim.levels[p.pin]?.value || 0;
            sim.log(
              `GPIO ${String(p.pin).padStart(2, " ")} (${partName(p)}): ${val ? "HIGH" : "LOW"}`,
            );
          });
        }
      } else if (lower.startsWith("pin ")) {
        const [, pinStr, mode = "toggle"] = lower.split(/\s+/);
        const pin = Number(pinStr);
        if (!Number.isInteger(pin) || !pins.includes(pin)) {
          sim.log(`Invalid BCM pin: ${pinStr}`, "error");
        } else if (sim.active) {
          sim.log("Stop main.py first to manually control pins.", "error");
        } else {
          const cur = sim.levels[pin]?.value || 0;
          const next =
            mode === "on" || mode === "1" || mode === "high"
              ? 1
              : mode === "off" || mode === "0" || mode === "low"
                ? 0
                : cur
                  ? 0
                  : 1;
          sim.setManualPin(pin, next);
          sim.log(`GPIO ${pin} set to ${next ? "HIGH" : "LOW"}`, "prompt");
        }
      } else if (lower.startsWith("echo ")) {
        sim.log(raw.slice(5));
      } else if (lower === "reboot") {
        triggerReboot();
      } else if (lower === "power off" || lower === "shutdown") {
        setScreenOpts((prev) => ({ ...prev, power: false, menuOpen: false }));
      } else {
        sim.log(
          `bash: ${raw.split(/\s+/)[0]}: command not found. Type 'help'.`,
          "error",
        );
      }
    },
    [code, onRun, parts, sim, triggerReboot],
  );

  const screenState = useMemo(
    () => ({
      ...screenOpts,
      status: sim.status,
      parts: parts.filter(isGPIO),
      frame,
      levels: sim.levels,
      pressed: sim.pressed,
      terminalLines: sim.logs,
      screenCommands: sim.screenCommands,
    }),
    [
      screenOpts,
      sim.status,
      sim.levels,
      sim.pressed,
      sim.logs,
      sim.screenCommands,
      parts,
      frame,
    ],
  );

  useEffect(() => {
    const unavailable = () => {
      setFailed(true);
      setView("pins");
    };
    if (
      !canvas.current.getContext("webgl2", {
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      })
    ) {
      unavailable();
      return;
    }
    const element = canvas.current;
    element.addEventListener("webglcontextlost", unavailable);
    scene.current = createScene(element, {
      onZoom: setZoom,
      onHover: setHover,
      onInput: sim.input,
      onScreenAction: (action) => screenActionRef.current?.(action),
      onPin: (k) => {
        select(k);
        setView("pins");
      },
      onComponent: (i) => editor.current(i),
      onAxes: (vs) => {
        vs.forEach(({ x, y }, i) => {
          const [l, c, t] = axes.current.children[i].children;
          const r = Math.max(0.5, Math.hypot(x, y));
          for (const [key, v] of [
            ["x", x],
            ["y", -y],
          ]) {
            l.setAttribute(key + "2", v * 24);
            c.setAttribute("c" + key, v * 24);
            t.setAttribute(key, v * (24 + 10 / r) + (key === "y" ? 4 : 0));
          }
        });
      },
    });
    return () => {
      element.removeEventListener("webglcontextlost", unavailable);
      scene.current.destroy();
    };
  }, []);
  useEffect(() => scene.current?.setParts(parts), [parts]);
  useEffect(()=>{
    scene.current?.setSignals(signals);
    try{localStorage.setItem("codnivo:signals",signals?"on":"off")}catch{}
  },[signals]);
  useEffect(
    () => scene.current?.update(sim.levels,sim.pressed,sim.displays,sim.activity,sim.active),
    [parts, sim.levels, sim.pressed, sim.displays,sim.activity,sim.active],
  );
  useEffect(() => scene.current?.setScreenState(screenState), [screenState]);
  const reset = (v = false) => {
    scene.current.reset(v);
    setTop(v);
    setDesk(false);
  };
  return (
    <section
      className={"workbench panel" + (full ? " fullscreen" : "")} data-view={view} data-run={sim.status}
      aria-label="Simulation"
    >
      <div className="bench-bar bar">
        <h2>
          <Cpu />
          Raspberry Pi 4 Model B
        </h2>
        <span className={"state " + sim.status} role="status">
          <i />
          {bashRunning && !sim.active ? "Bash running" : sim.status}
        </span>
        <Selection className="view-switch" value={view}>
          <button
            aria-pressed={view === "3d"}
            disabled={failed}
            onClick={() => setView("3d")}
          >
            <Box />
            3D View
          </button>
          <button
            aria-pressed={view === "devices"}
            onClick={() => setView("devices")}
          >
            <Activity />
            Devices
          </button>
          <button
            aria-pressed={view === "screen"}
            onClick={() => setView("screen")}
          >
            <Monitor />
            Pi Screen
          </button>
          <button
            aria-pressed={view === "pins"}
            onClick={() => setView("pins")}
          >
            <Grid2X2 />
            Pinout
          </button>
          <button
            aria-pressed={view === "linux"}
            onClick={() => {
              openLinux(true);
              setView("linux");
            }}
          >
            Linux
          </button>
        </Selection>
        <button
          className="icon expand"
          aria-label={full ? "Exit expanded view" : "Expand simulation"}
          title={full ? "Exit expanded view" : "Expand simulation"}
          onClick={() => setFull(!full)}
        >
          {full ? <Minimize /> : <Maximize />}
        </button>
      </div>
      <div className="viewport" hidden={view !== "3d"}>
        <canvas
          ref={canvas}
          aria-label="3D Raspberry Pi workbench with live HDMI monitor. Drag to rotate, scroll to zoom, right-drag to pan."
        />
        {!failed && <span className="pi-loading" role="status">Loading 3D circuit…</span>}
        <Selection className="scene-switch" value={desk}>
          <button
            aria-pressed={!desk}
            title="Focus circuit"
            aria-label="Focus circuit"
            onClick={() => reset()}
          >
            <CircuitBoard />
            Circuit
          </button>
          <button
            aria-pressed={desk}
            title="Show workbench and monitor"
            aria-label="Desk view"
            onClick={() => {
              scene.current.desk();
              setDesk(true);
              setTop(false);
            }}
          >
            <PanelsTopLeft />
            Desk
          </button>
        </Selection>
        <button className="signal-control" title="Highlight activity on wires and show recent GPIO levels" aria-label="Signal flow" aria-pressed={signals} onClick={()=>setSignals(!signals)}>
          <Activity/> Signals <i/>
        </button>
        <div className="orbit-hint">
          <Mouse />
          Drag to orbit · Scroll to zoom
        </div>
        <Axes axisRef={axes} />
        <div className="camtools">
          <SignalScope running={sim.status==="Running"} read={()=>Object.fromEntries(
            Object.entries(sim.levels).map(([k,state])=>["GPIO "+k,{value:Number(state.value),max:1}])
          )}/>
          <button
            title="Focus live Pi screen"
            aria-label="Focus Pi screen"
            onClick={() => {
              setTop(false);
              setDesk(true);
              scene.current.focusScreen();
            }}
          >
            <Monitor />
          </button>
          <button
            aria-pressed={top}
            title={top ? "Perspective view" : "Top view"}
            aria-label={top ? "Angled view" : "Top view"}
            onClick={() => reset(!top)}
          >
            {top ? <Rotate3D /> : <PanelTop />}
          </button>
          <em />
          <button
            aria-label="Zoom out"
            title="Zoom out"
            disabled={zoom <= 47}
            onClick={() => scene.current.zoom(1 / 1.2)}
          >
            <Minus />
          </button>
          <button
            className="zoom"
            title="Reset zoom"
            onClick={() => scene.current.zoom()}
          >
            {zoom}%
          </button>
          <button
            aria-label="Zoom in"
            title="Zoom in"
            disabled={zoom >= 360}
            onClick={() => scene.current.zoom(1.2)}
          >
            <Plus />
          </button>
          <em />
          <button
            title="Reset view"
            aria-label="Reset view"
            onClick={() => reset()}
          >
            <Scan />
          </button>
        </div>
        {hover && (
          <div className="tip" style={{ left: hover.x, top: hover.y }}>
            {hover.label}
          </div>
        )}
      </div>
      {linux && (
        <LinuxBoundary active={view === "linux"}>
          <React.Suspense fallback={view === "linux" ? <p>Loading Linux…</p> : null}>
            <LinuxLab
              active={view === "linux"}
              levels={sim.levels}
              parts={parts.filter(isGPIO)}
              pressed={sim.pressed}
              pythonActive={sim.active}
              setPin={sim.setManualPin}
              watchBoard={failed?undefined:()=>setView("3d")}
              onRunning={setBashRunning}
            />
          </React.Suspense>
        </LinuxBoundary>
      )}
      {view === "devices" && (
        <Devices
          ai={code.includes("codnivo_vision")}
          parts={parts}
          sim={sim}
          frame={frame}
          settings={settings}
          onSample={onSample}
          edit={edit}
        />
      )}
      {view === "screen" && (
        <PiScreenPanel
          code={code}
          screenState={screenState}
          onAction={handleScreenAction}
          onCommand={handleTerminalCommand}
          onUpdateScreen={updateScreenOpts}
        />
      )}
      {view === "pins" && (
        <Pinout
          parts={parts}
          levels={sim.levels}
          selected={selected}
          select={select}
          edit={edit}
          unavailable={failed}
        />
      )}
      <div className="parts" hidden={view === "devices" || view === "linux"}>
        <div className="parts-title">
          <h3>
            Components <span>{parts.length}</span>
          </h3>
          <button
            className="link build-small"
            aria-label="Open circuit builder"
            onClick={build}
          >
            <Cable />
            Build circuit
          </button>
          <button
            className="link"
            title={
              parts.length >= MAX_PARTS ? "All slots are occupied" : undefined
            }
            disabled={parts.length >= MAX_PARTS}
            onClick={() => edit(-1)}
          >
            <Plus />
            Add component
          </button>
        </div>
        <div className="partlist">
          {!parts.length && (
            <p>Choose Add component or Build circuit to connect a device.</p>
          )}
          {parts.map((p, i) => {
            if (!isGPIO(p))
              return (
                <div className="part" key={p.kind}>
                  <button
                    className="partinfo"
                    aria-label={"Inspect " + partName(p)}
                    onClick={() => setView("devices")}
                  >
                    <SymbolIcon kind={p.kind} />
                    <span>
                      {partName(p)}
                      <small>
                        {p.kind === "camera"
                          ? sim.cameraSource === "sample"
                            ? "Sample photo"
                            : sim.cameraSource === "virtual"
                              ? "Virtual scene"
                              : sim.cameraStatus === "live"
                                ? "● Live · System camera"
                                : "System camera"
                          : port(p)}
                      </small>
                    </span>
                  </button>
                  <button
                    className="part-btn"
                    aria-label={"Configure " + partName(p)}
                    title="Component settings"
                    onClick={() => edit(i)}
                  >
                    <EllipsisVertical />
                  </button>
                </div>
              );
            const button = p.kind === "button",
              level = button ? sim.pressed[p.pin] : sim.levels[p.pin]?.value;
            return (
              <div className={"part gpio-part" + (level ? " lit" : "")} style={{"--part-color":button?"#2670df":p.color==="Yellow"?"#d28900":p.color==="White"?"#4e7290":colors[p.color]}} key={p.pin}>
                <button
                  className="partinfo"
                  aria-label={
                    (button ? "Hold " : "Edit ") +
                    partName(p) +
                    " GPIO " +
                    p.pin
                  }
                  {...(button
                    ? {
                        onPointerDown: (e) => {
                          e.currentTarget.setPointerCapture(e.pointerId);
                          sim.input(p.pin, true);
                        },
                        onLostPointerCapture: () => sim.input(p.pin, false),
                        onKeyDown: (e) => {
                          if (["Enter", " "].includes(e.key))
                            sim.input(p.pin, true);
                        },
                        onKeyUp: () => sim.input(p.pin, false),
                        onBlur: () => sim.input(p.pin, false),
                        "aria-pressed": !!level,
                      }
                    : { onClick: () => edit(i) })}
                >
                  <PartIcon part={p} id={"bulb" + i} />
                  <span>
                    {partName(p)}
                    <small>
                      GPIO {p.pin}
                      {level
                        ? button
                          ? " · Held"
                          : " · On"
                        : button
                          ? " · Hold"
                          : ""}
                    </small>
                  </span>
                </button>
                {signals && (sim.status==="Running" || bashRunning) && view==="3d" && <LevelTrace pin={p.pin} level={level}/>}
                <button
                  className="part-btn"
                  title="Component settings"
                  aria-label={"Configure GPIO " + p.pin}
                  onClick={() => edit(i)}
                >
                  {button ? <Settings2 /> : <EllipsisVertical />}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
