import { adcReading } from "./diagnostics.js";
import SignalScope from "../../components/SignalScope.jsx";
import CircuitDiagnostics from "../../components/CircuitDiagnostics.jsx";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Play,
  Square,
  RotateCcw,
  Volume2,
  VolumeX,
  Send,
  Trash2,
  ExternalLink,
  Copy,
  Check,
  Cpu,
  FileCode2,
  Braces,
  Plus,
  X,
  SlidersHorizontal,
  Box,
  Cable,
  Minus,
  Maximize2,
  Minimize2,
  RefreshCw,
  CircuitBoard,
  Undo2,
  Redo2,
  Eraser,
  Layers,
  Search,
  ArrowUpDown,
  Focus,
  Sun,
  Moon,
  Grid3x3,
  Zap,
  Download,
} from "lucide-react";
import { useSandbox, useProjectRun } from "../../ai/SandboxProjects.jsx";
import { checkCircuit } from "../../ai/circuit-check.js";
import { useNivoEditor } from "../../ai/NivoEditor.jsx";
import { boards, projects, makeProject, signals } from "./boards.js";
import { layoutBreadboard } from "./breadboard.js";
import { onboard, protection, wiring } from "./circuit.js";
import { buildCircuitDiagram } from "../../courses/arduino/arduino-course.js";
import PicoBoard from "../../courses/pico/PicoBoard.jsx";
import { picoLessons, buildPicoCircuitDiagram } from "../../courses/pico/pico-course.js";
import { buildEsp32CircuitDiagram } from "../../courses/esp32/esp32-course.js";
import { stm32Lessons, buildStm32CircuitDiagram } from "../../courses/stm32/stm32-course.js";
import { inspectCircuit, spiControls, starterSketch } from "./circuit-builder.js";
import "../../styles/builder.css";
import { createArduinoRuntime } from "./arduino-sim.js";

const ardToken =
  /(\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|^\s*#\s*[a-z]+|<[^>\n]+\.h>|\b(?:void|int|long|short|float|double|bool|boolean|byte|char|unsigned|signed|const|volatile|static|if|else|for|while|do|switch|case|default|break|continue|return|true|false|HIGH|LOW|INPUT|OUTPUT|INPUT_PULLUP|LED_BUILTIN|A[0-5]|T[0-9]|DHT11|DHT22|RISING|FALLING|CHANGE|WIFI_STA|WIFI_AP|WIFI_AP_STA|WIFI_OFF|WL_CONNECTED|WL_DISCONNECTED|Servo|LiquidCrystal_I2C|DHT|Serial|EEPROM|WiFi|ESP)\b|\b(?:0[bB][01]+|0[xX][0-9a-fA-F]+|\d+(?:\.\d+)?)\b|\b[a-zA-Z_]\w*(?=\())/gm;

function highlightArduino(src) {
  return src.split(ardToken).map((t, i) => {
    if (!(i % 2)) return t;
    let color = "#da9aff";
    if (t.startsWith("//") || t.startsWith("/*")) color = "#7c8294";
    else if (/^["'<]/.test(t)) color = "#a5df93";
    else if (/^\s*#/.test(t)) color = "#e5a0ff";
    else if (/^\d/.test(t)) color = "#ffb579";
    else if (
      /^(HIGH|LOW|INPUT|OUTPUT|INPUT_PULLUP|LED_BUILTIN|A[0-5]|T[0-9]|DHT11|DHT22|RISING|FALLING|CHANGE|WIFI_STA|WIFI_AP|WIFI_AP_STA|WIFI_OFF|WL_CONNECTED|WL_DISCONNECTED)$/.test(
        t,
      )
    )
      color = "#7dd3fc";
    else if (/^(Serial|EEPROM|Servo|LiquidCrystal_I2C|DHT|WiFi|ESP)$/.test(t))
      color = "#ffd166";
    else if (
      /^(void|int|long|short|float|double|bool|boolean|byte|char|unsigned|signed|const|volatile|static|if|else|for|while|do|switch|case|default|break|continue|return|true|false)$/.test(
        t,
      )
    )
      color = "#da9aff";
    else color = "#88c9ff";
    return (
      <span key={i} style={{ color }}>
        {t}
      </span>
    );
  });
}

const ledColors = {
  red: ["#ff3b30", "#ff8a80"],
  green: ["#22c55e", "#86efac"],
  yellow: ["#facc15", "#fef08a"],
  blue: ["#3b82f6", "#93c5fd"],
};

function BenchView({ board, parts, snap, adjust, focus, clearFocus, onSelect, pinChoices }) {
  const building = !!onSelect;
  const canvas = useRef(),
    api = useRef(),
    renderer = useRef({ current: null, retired: new Set() }).current,
    latest = useRef();
  latest.current = { snap, adjust, onSelect, pinChoices };
  const [failed, fail] = useState(false),
    [expanded, expand] = useState(false),
    [studio, setStudio] = useState(() =>
      document.documentElement.dataset.theme === "dark" ? "dark" : "light",
    ),
    [flow, setFlow] = useState(true),
    [camPreset, setCamPreset] = useState("iso"),
    [trace, chooseTrace] = useState("all"),
    [wires, show] = useState(true);
  latest.current.wires = wires;
  latest.current.trace = trace;
  latest.current.focus = focus;
  latest.current.studio = studio;
  latest.current.flow = flow;
  latest.current.camPreset = camPreset;
  // A newly added or rewired part should be immediately visible.
  useEffect(() => {
    if (latest.current.camPreset === "board") setCamPreset("iso");
  }, [parts]);
  useEffect(
    () => () => {
      for (const material of renderer.retired) material.dispose();
      renderer.retired.clear();
      renderer.current?.dispose();
      renderer.current?.forceContextLoss();
      renderer.current = null;
    },
    [failed],
  );
  useEffect(() => {
    let live = true;
    const el = canvas.current;
    if (!el) return;
    const error = () => {
      if (live) fail(true);
    };
    const view = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        view.disconnect();
        import("./workbench.js")
          .then(({ mountBench }) => {
            if (!live) return;
            api.current = mountBench(
              el,
              board,
              parts,
              (...args) => latest.current.adjust(...args),
              error,
              renderer,
              building ? (id) => latest.current.onSelect(id) : undefined,
            );
            api.current.pinOptions(latest.current.pinChoices);
            api.current.focus(latest.current.focus, latest.current.camPreset);
            api.current.studioMode(latest.current.studio);
            api.current.flow(latest.current.flow);
            api.current.update(latest.current.snap);
            api.current.wires(latest.current.wires, latest.current.trace);
          })
          .catch(error);
      },
      { rootMargin: "240px" },
    );
    view.observe(el);
    return () => {
      live = false;
      view.disconnect();
      delete el.dataset.ready;
      api.current?.dispose();
      api.current = null;
    };
  }, [board, parts, failed, building]);
  useEffect(() => api.current?.update(snap), [snap]);
  useEffect(() => api.current?.pinOptions(pinChoices), [pinChoices]);
  useEffect(() => api.current?.focus(focus, latest.current.camPreset), [focus]);
  useEffect(() => {
    if (
      trace !== "all" &&
      !parts.some((p) => wiring(board, p).some((w) => w.kind === trace))
    ) {
      chooseTrace("all");
      api.current?.wires(wires, "all");
    }
  }, [board, parts, trace, wires]);
  useEffect(() => {
    if (!expanded) return;
    const close = (e) => {
      if (e.key === "Escape") expand(false);
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [expanded]);
  function cycleStudio() {
    const order = ["light", "dark", "blueprint"];
    const next = order[(order.indexOf(studio) + 1) % order.length];
    setStudio(next);
    api.current?.studioMode(next);
  }
  function applyPreset(name) {
    setCamPreset(name);
    clearFocus();
    api.current?.preset(name);
  }
  function tool(Icon, label, click, pressed) {
    return (
      <button
        title={label}
        aria-label={label}
        aria-pressed={pressed}
        onClick={click}
      >
        <Icon />
      </button>
    );
  }
  if (failed)
    return (
      <div className="benchFailure" role="status">
        3D view unavailable. You can still run sketches and use the live
        controls below. <button onClick={() => fail(false)}>Retry 3D</button>
      </div>
    );
  const inspecting = camPreset === "board" && !focus;
  const StudioIcon = studio === "dark" ? Moon : studio === "blueprint" ? Grid3x3 : Sun;
  return (
    <div
      className={
        "benchWorld" +
        (expanded ? " expanded" : "") +
        (studio === "dark" ? " nightMat" : "") +
        (studio === "blueprint" ? " blueprintMat" : "")
      }
      data-studio={studio}
    >
      <canvas
        ref={canvas}
        aria-label={board.name + " 3D circuit. Drag to orbit, pinch to zoom."}
      />
      <div className="benchLoading" role="status">
        <Box aria-hidden="true" /> Loading 3D circuit…
      </div>
      <div className="benchChip">
        <Box />
        {board.chip} · {board.volts} V
      </div>
      <div className="benchPresets" role="group" aria-label="Camera presets">
        {[
          ["iso", "Iso"],
          ["board", "Board"],
          ["top", "Top"],
          ["front", "Front"],
          ["side", "Side"],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-label={label + " view"}
            aria-pressed={!focus && camPreset === id}
            onClick={() => applyPreset(id)}
          >
            {label}
          </button>
        ))}
      </div>
      {!inspecting && !!parts.length && (
        <div className="wireFilter" role="group" aria-label="Trace wiring">
          {Object.entries({
            all: "All",
            signal: "Signal",
            ground: "GND",
            power: "Power",
          }).map(
            ([mode, name]) =>
              (mode === "all" ||
                parts.some((p) =>
                  wiring(board, p).some((w) => w.kind === mode),
                )) && (
                <button
                  key={mode}
                  data-net={mode}
                  aria-pressed={wires && mode === trace}
                  onClick={() => {
                    api.current?.wires(true, mode);
                    chooseTrace(mode);
                    show(true);
                  }}
                >
                  {name}
                </button>
              ),
          )}
        </div>
      )}
      <div className="benchTools">
        <SignalScope running={snap.running} read={()=>{
          const result = {};
          const label = k => pinName(k, snap.board==="esp32", snap.board==="pico", snap.board==="stm32");
          for (const [k,p] of Object.entries(snap.pins)) {
            if (p.mode==="INPUT" && !parts.some(part=>String(part.pin)===k && ["button","pir"].includes(part.type))) continue;
            result[label(k)+(p.isPwm?" PWM":"")] = {value: p.isPwm?p.pwm:p.digital,max:p.isPwm?255:1};
          }
          for (const [k,v] of Object.entries(snap.analog)) {
            // Match analogRead, including Pico's adjustable conversion width.
            if(snap.board !== "uno" && k.startsWith("A")) continue;
            const raw = adcReading(snap.board, v, snap.maxAdc);
            result[label(k)+" ADC"]={value:raw,max:snap.maxAdc};
          }
          return result;
        }}/>
        <CircuitDiagnostics board={board} parts={parts} snap={snap} />
        {tool(
          StudioIcon,
          `Studio lighting: ${studio} (click to switch)`,
          cycleStudio,
          studio !== "light",
        )}
        {!inspecting && !!parts.length &&
          tool(
            Zap,
            flow ? "Hide signal flow" : "Show signal flow",
            () => {
              const next = !flow;
              setFlow(next);
              api.current?.flow(next);
            },
            flow,
          )}
        {tool(Plus, "Zoom in", () => api.current?.zoom(1.2))}
        {tool(Minus, "Zoom out", () => api.current?.zoom(1 / 1.2))}
        {tool(RotateCcw, "Reset view", () => applyPreset("iso"))}
        {!inspecting && !!parts.length &&
          tool(
            Cable,
            "Show wiring",
            () => {
              api.current?.wires(!wires, trace);
              show(!wires);
            },
            wires,
          )}
        {tool(
          expanded ? Minimize2 : Maximize2,
          expanded ? "Exit expanded view" : "Expand view",
          () => expand(!expanded),
        )}
      </div>
      <svg className="benchAxes" viewBox="-40 -40 80 80" aria-hidden="true">
        {["X", "Y", "Z"].map((axis, i) => (
          <g key={axis} fill={["#ed5d61", "#17aa76", "#3d83f8"][i]}>
            <line stroke={["#ed5d61", "#17aa76", "#3d83f8"][i]} strokeWidth="2" />
            <circle r="3.4" />
            <text fontSize="12" fontWeight="700" textAnchor="middle">{axis}</text>
          </g>
        ))}
        <circle r="3.5" fill="#8291a7" />
      </svg>
      <span className="benchHint">{building ? "Tap a part to inspect · Drag to orbit" : "Drag to orbit · Scroll to zoom"}</span>
    </div>
  );
}

const ConnectionList = React.memo(function ConnectionList({ board, parts }) {
  const { positions, boards: plates } = layoutBreadboard(board, parts);
  return (
    <details className="circuitMap">
      <summary>Wiring guide · {board.name}</summary>
      <p>
        Black wires share GND. Red wires carry power. EXT 5V is a separate
        supply with its negative terminal tied to board GND. A–E and F–J are separate strips. Each socket below marks the jumper end.
      </p>
      {parts.map((part) => (
        <div className="netRow" key={part.id}>
          <strong>{part.label || part.type}</strong>
          <div>
            {positions.get(part.id)?.pins.map(({ terminal, name, color, socket }) => (
              <span key={terminal}>
                <i
                  style={{
                    backgroundColor: "#" + color.toString(16).padStart(6, "0"),
                  }}
                />
                {{
                  "1.l": "Contact 1",
                  "2.l": "Contact 2",
                  A: "Anode",
                  C: "Cathode",
                  COM: "Common",
                  2: "+",
                  1: "−",
                }[terminal] || terminal} · {plates.length > 1 ? "BB" + (positions.get(part.id).plate.index+1) + " " : ""}{socket} → {name}
              </span>
            ))}
          </div>
          <small>{protection(board, part)}</small>
        </div>
      ))}
      <a href={board.docs} target="_blank" rel="noopener noreferrer">
        Board documentation ↗
      </a>
      {" · "}
      <a href="/wiring" target="_blank" rel="noopener noreferrer">
        Wiring notes and sources ↗
      </a>
    </details>
  );
});

const STM32_PINS = [8, 9, 10, 5, 16, 20, 21, 22, 24, 25, 26, 32, 33, 39, 45];
const STM32_NAMES = boards.stm32.pinNames;
const PICO_GPIO = [...Array.from({ length: 23 }, (_, n) => n), 26, 27, 28];
const UNO_DIGITAL_PINS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];
const UNO_PWM_PINS = new Set([3, 5, 6, 9, 10, 11]);
const UNO_ANALOG_PINS = ["A0", "A1", "A2", "A3", "A4", "A5"];
const ESP_OUTPUT_PINS = [
  2, 4, 5, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 23, 25, 26, 27, 32, 33,
];
const ESP_INPUT_PINS = [...ESP_OUTPUT_PINS, 34, 35, 36, 39];
const ESP_ANALOG_PINS = boards.esp32.adc;
const ESP_TOUCH_PINS = [4, 12, 13, 14, 15, 27, 32, 33];

const PART_TYPES = [
  { type: "led", label: "LED", espOnly: false, singletonNote: false },
  { type: "rgb", label: "RGB LED", espOnly: false, singletonNote: false },
  { type: "button", label: "Pushbutton", espOnly: false, singletonNote: false },
  { type: "pot", label: "Potentiometer", espOnly: false, singletonNote: false },
  { type: "servo", label: "Servo Motor", espOnly: false, singletonNote: false },
  {
    type: "buzzer",
    label: "Piezo Buzzer",
    espOnly: false,
    singletonNote: false,
  },
  { type: "lcd", label: "LCD1602 I2C", espOnly: false, singletonNote: true },
  {
    type: "ultrasonic",
    label: "HC-SR04 Sensor",
    espOnly: false,
    singletonNote: true,
  },
  { type: "dht22", label: "DHT22 Sensor", espOnly: false, singletonNote: true },
  { type: "tft", label: "ILI9341 TFT LCD (SPI)", espOnly: false, singletonNote: true },
  { type: "oled", label: "SSD1306 OLED (I2C)", espOnly: false, singletonNote: true },
  { type: "bme280", label: "BME280 Sensor (I2C)", espOnly: false, singletonNote: true },
  { type: "pir", label: "PIR Motion (HC-SR501)", espOnly: false, singletonNote: false },
  { type: "relay", label: "Relay Module", espOnly: false, singletonNote: false },
  { type: "ldr", label: "LDR Light Sensor", espOnly: false, singletonNote: false },
  { type: "neopixel", label: "WS2812B NeoPixel (8)", espOnly: false, singletonNote: true },
  { type: "max7219", label: "MAX7219 8x8 (SPI)", espOnly: false, singletonNote: true },
  { type: "touch", label: "Touch Sensor", espOnly: true, singletonNote: false },
];

const VALID_PART_TYPES = new Set(PART_TYPES.map((p) => p.type));
const COLOR_OPTIONS = ["red", "green", "yellow", "blue"];

function pinName(pin, isEsp32, isPico, isStm32 = false) {
  if (isStm32) return STM32_NAMES[pin] ?? String(pin);
  if (isPico) return "GP" + pin;
  if (String(pin).startsWith("A")) return String(pin);
  if (isEsp32) return `GPIO ${pin}`;
  return UNO_PWM_PINS.has(Number(pin)) ? `~D${pin}` : `D${pin}`;
}

function getPinOptions(type, isEsp32, isPico, isStm32 = false) {
  if (isStm32) return type === "pot" || type === "ldr" ? boards.stm32.adc : STM32_PINS;
  if (isPico) return type === "pot" || type === "ldr" ? [26, 27, 28] : PICO_GPIO;
  if (type === "pot" || type === "ldr") return isEsp32 ? ESP_ANALOG_PINS : UNO_ANALOG_PINS;
  if (type === "touch") return ESP_TOUCH_PINS;
  // Pull-up buttons and the DHT handshake require output-capable ESP32 pins.
  return isEsp32 ? ESP_OUTPUT_PINS : UNO_DIGITAL_PINS;
}

function collectUsedPins(parts) {
  const used = new Set();
  for (const p of parts) {
    if (p.pin !== undefined) used.add(String(p.pin));
    if (p.trigPin !== undefined) used.add(String(p.trigPin));
    if (p.echoPin !== undefined) used.add(String(p.echoPin));
    if (Array.isArray(p.pins)) p.pins.forEach((x) => used.add(String(x)));
  }
  return used;
}

function pickFreePin(options, used, fallback) {
  for (const opt of options) {
    if (!used.has(String(opt))) return opt;
  }
  return fallback ?? options[0];
}

function buildAutoLabel(part, isEsp32, isPico, isStm32 = false) {
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  if (part.type === "led")
    return `${cap(part.color || "red")} LED (${pinName(part.pin, isEsp32, isPico, isStm32)})`;
  if (part.type === "rgb")
    return `RGB LED (${part.pins.map((p) => pinName(p, isEsp32, isPico, isStm32)).join("/")})`;
  if (part.type === "button")
    return `Button (${pinName(part.pin, isEsp32, isPico, isStm32)})`;
  if (part.type === "pot")
    return isStm32
      ? `Potentiometer (${pinName(part.pin, false, false, true)})`
      : isPico
        ? "ADC Dial (GP" + part.pin + ")"
        : isEsp32
          ? `ADC Dial (GPIO ${part.pin})`
          : `Potentiometer (${part.pin})`;
  if (part.type === "servo")
    return `Servo (${pinName(part.pin, isEsp32, isPico, isStm32)})`;
  if (part.type === "buzzer")
    return `Buzzer (${pinName(part.pin, isEsp32, isPico, isStm32)})`;
  if (part.type === "lcd")
    return isStm32
      ? "LCD1602 I2C (PB8/PB9)"
      : isPico
        ? "LCD1602 I2C (GP4/GP5)"
        : isEsp32
          ? "LCD1602 I2C (21/22)"
          : "LCD1602 I2C (A4/A5)";
  if (part.type === "ultrasonic")
    return `HC-SR04 (${pinName(part.trigPin, isEsp32, isPico, isStm32)}/${pinName(part.echoPin, isEsp32, isPico, isStm32)})`;
  if (part.type === "dht22")
    return `DHT22 (${pinName(part.pin, isEsp32, isPico, isStm32)})`;
  if (part.type === "tft")
    return `ILI9341 TFT (SPI CS ${isStm32 ? STM32_NAMES[part.csPin ?? 10] : part.csPin ?? (isPico ? 17 : isEsp32 ? 5 : 10)})`;
  if (part.type === "oled")
    return `SSD1306 OLED (I2C)`;
  if (part.type === "bme280")
    return `BME280 (I2C 0x76)`;
  if (part.type === "pir")
    return `PIR Motion (${pinName(part.pin, isEsp32, isPico, isStm32)})`;
  if (part.type === "relay")
    return `Relay (${pinName(part.pin, isEsp32, isPico, isStm32)})`;
  if (part.type === "ldr")
    return `LDR Light (${pinName(part.pin, isEsp32, isPico, isStm32)})`;
  if (part.type === "neopixel")
    return `NeoPixel 8 (${pinName(part.pin, isEsp32, isPico, isStm32)})`;
  if (part.type === "max7219")
    return `MAX7219 8x8 (SPI)`;
  if (part.type === "touch")
    return `Touch (${pinName(part.pin, isEsp32, isPico, isStm32)})`;
  return "Component";
}

function loadSavedParts(key, fallback, board) {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || "null");
    if (
      Array.isArray(raw) &&
      raw.every(
        (p) => p && typeof p.id === "string" && VALID_PART_TYPES.has(p.type),
      ) && new Set(raw.map(p => p.id)).size === raw.length &&
      !inspectCircuit(board, raw).issues.length
    ) {
      return raw;
    }
  } catch {}
  return Array.isArray(fallback) ? fallback : [];
}

function PartCard({ part, snap, runtime, board = "uno", onRemove, onEdit }) {
  const isEsp32 = board === "esp32";
  const isPico = board === "pico";
  const isStm32 = board === "stm32";
  const [editing, setEditing] = useState(false);
  const actions = (
    <div className="ardPartActions">
      {part.type !== "lcd" && (
        <button
          type="button"
          title={`Edit ${part.label}`}
          aria-label={`Edit ${part.label}`}
          aria-expanded={editing}
          onClick={() => setEditing((v) => !v)}
        >
          <SlidersHorizontal aria-hidden="true" />
        </button>
      )}
      <button
        type="button"
        title={`Remove ${part.label}`}
        aria-label={`Remove ${part.label}`}
        onClick={() => onRemove?.(part.id)}
      >
        <X aria-hidden="true" />
      </button>
    </div>
  );

  const editRow = editing ? (
    <div className="ardPartEdit">
      {(part.type === "led" || part.type === "button") && (
        <label>
          Color
          <select
            value={part.color || "red"}
            aria-label={`${part.label} color`}
            onChange={(e) => {
              const color = e.target.value;
              const next = { ...part, color };
              next.label = buildAutoLabel(next, isEsp32, isPico, isStm32);
              onEdit?.(next);
            }}
          >
            {COLOR_OPTIONS.map((c) => (
              <option key={c} value={c}>
                {c[0].toUpperCase() + c.slice(1)}
              </option>
            ))}
          </select>
        </label>
      )}
      {part.type !== "rgb" &&
        part.type !== "ultrasonic" &&
        !["lcd","oled","bme280","tft","max7219"].includes(part.type) && (
          <label>
            Pin
            <select
              value={String(part.pin)}
              aria-label={`${part.label} pin`}
              onChange={(e) => {
                const val = e.target.value;
                const pin = /^A\d$/.test(val) ? val : Number(val);
                const next = { ...part, pin };
                next.label = buildAutoLabel(next, isEsp32, isPico, isStm32);
                onEdit?.(next);
              }}
            >
              {isPico && part.pin === 25 && (
                <option value="25">GP25 (onboard)</option>
              )}
              {getPinOptions(part.type, isEsp32, isPico, isStm32).map((p) => (
                <option key={p} value={String(p)}>
                  {pinName(p, isEsp32, isPico, isStm32)}
                </option>
              ))}
            </select>
          </label>
        )}
      {part.type === "ultrasonic" && (
        <>
          <label>
            TRIG
            <select
              value={String(part.trigPin)}
              aria-label={`${part.label} TRIG pin`}
              onChange={(e) => {
                const next = { ...part, trigPin: Number(e.target.value) };
                next.label = buildAutoLabel(next, isEsp32, isPico, isStm32);
                onEdit?.(next);
              }}
            >
              {(isStm32 ? STM32_PINS : isPico
                ? PICO_GPIO
                : isEsp32
                  ? ESP_OUTPUT_PINS
                  : UNO_DIGITAL_PINS
              ).map((p) => (
                <option key={p} value={String(p)}>
                  {pinName(p, isEsp32, isPico, isStm32)}
                </option>
              ))}
            </select>
          </label>
          <label>
            ECHO
            <select
              value={String(part.echoPin)}
              aria-label={`${part.label} ECHO pin`}
              onChange={(e) => {
                const next = { ...part, echoPin: Number(e.target.value) };
                next.label = buildAutoLabel(next, isEsp32, isPico, isStm32);
                onEdit?.(next);
              }}
            >
              {(isStm32 ? STM32_PINS : isPico
                ? PICO_GPIO
                : isEsp32
                  ? ESP_INPUT_PINS
                  : UNO_DIGITAL_PINS
              ).map((p) => (
                <option key={p} value={String(p)}>
                  {pinName(p, isEsp32, isPico, isStm32)}
                </option>
              ))}
            </select>
          </label>
        </>
      )}
      {part.type === "rgb" &&
        ["R", "G", "B"].map((ch, idx) => (
          <label key={ch}>
            {ch}
            <select
              value={String(part.pins[idx])}
              aria-label={`${part.label} ${ch} pin`}
              onChange={(e) => {
                const pins = [...part.pins];
                pins[idx] = Number(e.target.value);
                const next = { ...part, pins };
                next.label = buildAutoLabel(next, isEsp32, isPico, isStm32);
                onEdit?.(next);
              }}
            >
              {(isStm32 ? STM32_PINS : isPico
                ? PICO_GPIO
                : isEsp32
                  ? ESP_OUTPUT_PINS
                  : UNO_DIGITAL_PINS
              ).map((p) => (
                <option key={p} value={String(p)}>
                  {pinName(p, isEsp32, isPico, isStm32)}
                </option>
              ))}
            </select>
          </label>
        ))}
    </div>
  ) : null;

  const wrap = (inner, extraClass = "") => (
    <div
      className={
        "ardPart part-" +
        part.type +
        " " +
        extraClass +
        (editing ? " isEditing" : "")
      }
    >
      {actions}
      <div className="ardPartMain">{inner}</div>
      {editRow}
    </div>
  );

  if (part.type === "led") {
    const val = snap.pins[part.pin]?.pwm ?? 0;
    return wrap(
      <>
        <div className="ardPartMeta">
          <b>{part.label}</b>
          <small>{val > 0 ? `ON · PWM ${val}/255` : "OFF"}</small>
        </div>
      </>,
    );
  }
  if (part.type === "rgb") {
    const r = snap.pins[part.pins[0]]?.pwm ?? 0;
    const g = snap.pins[part.pins[1]]?.pwm ?? 0;
    const b = snap.pins[part.pins[2]]?.pwm ?? 0;
    return wrap(
      <>
        <div className="ardPartMeta">
          <b>{part.label}</b>
          <small>
            RGB({r}, {g}, {b})
          </small>
        </div>
      </>,
    );
  }
  if (part.type === "button") {
    const pressed = snap.pins[part.pin]?.pressed;
    const [base] = ledColors[part.color] || ledColors.red;
    return wrap(
      <>
        <button
          type="button"
          className={"ardBtn " + (pressed ? "down" : "")}
          style={{ "--btnCol": base }}
          aria-label={part.label}
          aria-pressed={!!pressed}
          onPointerDown={() => runtime.current?.setButton(part.pin, true)}
          onPointerUp={() => runtime.current?.setButton(part.pin, false)}
          onPointerCancel={() => runtime.current?.setButton(part.pin, false)}
          onPointerLeave={() => runtime.current?.setButton(part.pin, false)}
          onBlur={() => runtime.current?.setButton(part.pin, false)}
          onKeyDown={(e) => {
            if ((e.key === " " || e.key === "Enter") && !pressed) {
              runtime.current?.setButton(part.pin, true);
            }
          }}
          onKeyUp={(e) => {
            if (e.key === " " || e.key === "Enter") {
              runtime.current?.setButton(part.pin, false);
            }
          }}
        >
          <span />
        </button>
        <div className="ardPartMeta">
          <b>{part.label}</b>
          <small>{pressed ? "PRESSED (LOW)" : "Hold or click"}</small>
        </div>
      </>,
    );
  }
  if (part.type === "pot") {
    const maxVal = isEsp32 || isPico || isStm32 ? 4095 : 1023;
    const refV = isEsp32 || isPico || isStm32 ? 3.3 : 5;
    const val = snap.analog[part.pin] ?? part.value ?? Math.round(maxVal / 2);
    const volts = ((val * refV) / maxVal).toFixed(2);
    return wrap(
      <>
        <div className="ardPartMeta">
          <b>{part.label}</b>
          <input
            type="range"
            min="0"
            max={maxVal}
            value={val}
            aria-label={part.label}
            onChange={(e) =>
              runtime.current?.setAnalog(part.pin, Number(e.target.value))
            }
          />
          <small>
            ADC {adcReading(board, val, snap.maxAdc ?? maxVal)} / {snap.maxAdc ?? maxVal} · {volts} V
          </small>
        </div>
      </>,
      "ardPartWide",
    );
  }
  if (part.type === "touch") {
    const val = snap.touch?.[part.pin] ?? part.value ?? 68;
    const touched = val < 35;
    return wrap(
      <div className="ardPartMeta" style={{ width: "100%" }}>
        <b>{part.label}</b>
        <input
          type="range"
          min="5"
          max="100"
          value={val}
          aria-label={part.label}
          onChange={(e) =>
            runtime.current?.setTouch(part.pin, Number(e.target.value))
          }
        />
        <small>
          touchRead: {val} {touched ? "· TOUCHED" : "· Idle"}
        </small>
      </div>,
      "ardPartWide",
    );
  }
  if (part.type === "servo") {
    const angle = snap.servos[part.pin] ?? 90;
    return wrap(
      <>
        <div className="ardPartMeta">
          <b>{part.label}</b>
          <small>{angle}°</small>
        </div>
      </>,
    );
  }
  if (part.type === "buzzer") {
    const active = snap.tone?.active && snap.tone.pin === part.pin;
    return wrap(
      <>
        <div className="ardPartMeta">
          <b>{part.label}</b>
          <small>{active ? `${snap.tone.freq} Hz` : "Silent"}</small>
        </div>
      </>,
    );
  }
  if (part.type === "lcd") {
    const rows = snap.lcd?.rows || ["                ", "                "];
    const lit = snap.lcd?.backlight !== false;
    return wrap(
      <div
        style={{
          width: "100%",
          display: "flex",
          flexDirection: "column",
          gap: "8px",
        }}
      >
        <div
          className={"ardLcd " + (lit ? "lit" : "")}
          aria-label="16x2 I2C LCD"
        >
          <div className="ardLcdRow">{rows[0]}</div>
          <div className="ardLcdRow">{rows[1]}</div>
        </div>
        <div className="ardPartMeta">
          <b>{part.label}</b>
          <small>
            {isStm32
              ? "I2C1 0x27 · SCL=PB8, SDA=PB9"
              : isPico
                ? "I2C 0x27 · SDA=GP4, SCL=GP5"
                : isEsp32
                  ? "I2C 0x27 · SDA=GPIO21, SCL=GPIO22"
                  : "I2C 0x27 · SDA=A4, SCL=A5"}
          </small>
        </div>
      </div>,
      "ardPartFull",
    );
  }
  if (part.type === "ultrasonic") {
    const dist = snap.sensors?.distance ?? part.distance ?? 80;
    return wrap(
      <>
        <div className="ardPartMeta">
          <b>{part.label}</b>
          <input
            type="range"
            min="2"
            max="400"
            value={dist}
            aria-label={part.label}
            onChange={(e) =>
              runtime.current?.setSensor("distance", Number(e.target.value))
            }
          />
          <small>{snap.sensors.echoLost ? "No echo" : dist + " cm"}</small>
          <label className="faultSwitch"><input type="checkbox" checked={!!snap.sensors.echoLost}
            onChange={e=>runtime.current?.setSensor("echoLost",Number(e.target.checked))}/> Simulate lost echo</label>
        </div>
      </>,
      "ardPartWide",
    );
  }
  if (part.type === "dht22") {
    const t = snap.sensors?.temp ?? part.temp ?? 26;
    const h = snap.sensors?.humidity ?? part.humidity ?? 55;
    return wrap(
      <div className="ardPartMeta" style={{ width: "100%" }}>
        <b>{part.label}</b>
        <label className="ardSliderRow">
          <span>Temp</span>
          <input
            type="range"
            min="-10"
            max="60"
            value={t}
            aria-label="DHT22 temperature"
            onChange={(e) =>
              runtime.current?.setSensor("temp", Number(e.target.value))
            }
          />
          <small>{t}°C</small>
        </label>
        <label className="ardSliderRow">
          <span>Hum</span>
          <input
            type="range"
            min="0"
            max="100"
            value={h}
            aria-label="DHT22 humidity"
            onChange={(e) =>
              runtime.current?.setSensor("humidity", Number(e.target.value))
            }
          />
          <small>{h}%</small>
        </label>
      </div>,
      "ardPartWide",
    );
  }
  if (part.type === "ldr") {
    const maxAdc = boards[board].max;
    const val = snap.analog?.[part.pin] ?? part.value ?? (maxAdc === 4095 ? 2048 : 512);
    return wrap(
      <div className="ardPartMeta" style={{ width: "100%" }}>
        <b>{part.label}</b>
        <label className="ardSliderRow">
          <span>Light</span>
          <input
            type="range"
            min="0"
            max={maxAdc}
            value={val}
            aria-label={part.label + " level"}
            onChange={(e) => runtime.current?.setAnalog(part.pin, Number(e.target.value))}
          />
          <small>ADC {adcReading(board, val, snap.maxAdc ?? maxAdc)}</small>
        </label>
      </div>,
      "ardPartWide",
    );
  }
  if (part.type === "pir") {
    const active = (snap.pins?.[part.pin]?.digital ?? 0) === 1;
    return wrap(
      <div className="ardPartMeta">
        <b>{part.label}</b>
        <button
          type="button"
          className={active ? "ardPartBtn active" : "ardPartBtn"}
          onClick={() => runtime.current?.setButton(part.pin, !active)}
        >
          {active ? "Motion HIGH" : "Trigger Motion"}
        </button>
      </div>,
    );
  }
  if (part.type === "relay") {
    const on = (snap.pins?.[part.pin]?.digital ?? 0) === 1;
    return wrap(
      <div className="ardPartMeta">
        <b>{part.label}</b>
        <small>{on ? "Switch CLOSED · Load ON" : "Switch OPEN · Load OFF"}</small>
      </div>,
    );
  }
  if (part.type === "bme280") {
    const t = snap.sensors?.temp ?? part.temp ?? 26;
    const h = snap.sensors?.humidity ?? part.humidity ?? 55;
    const p = snap.sensors?.pressure ?? part.pressure ?? 1013;
    return wrap(
      <div className="ardPartMeta" style={{ width: "100%" }}>
        <b>{part.label}</b>
        <label className="ardSliderRow">
          <span>Temp</span>
          <input type="range" min="-10" max="60" value={t} aria-label="BME280 temperature" onChange={(e) => runtime.current?.setSensor("temp", Number(e.target.value))} />
          <small>{t}°C</small>
        </label>
        <label className="ardSliderRow">
          <span>RH</span>
          <input type="range" min="0" max="100" value={h} aria-label="BME280 humidity" onChange={(e) => runtime.current?.setSensor("humidity", Number(e.target.value))} />
          <small>{h}%</small>
        </label>
        <label className="ardSliderRow">
          <span>hPa</span>
          <input type="range" min="950" max="1060" value={p} aria-label="BME280 pressure" onChange={(e) => runtime.current?.setSensor("pressure", Number(e.target.value))} />
          <small>{p}</small>
        </label>
      </div>,
      "ardPartWide",
    );
  }
  if (part.type === "oled") {
    const lines = snap.oled?.lines || ["SSD1306 I2C", "128x64 Ready"];
    return wrap(
      <div style={{ width: "100%", background: "#06101e", color: "#38bdf8", fontFamily: "monospace", fontSize: 11.5, padding: "8px 10px", borderRadius: 8, border: "1px solid #1e3a5f", lineHeight: 1.35 }}>
        {lines.map((ln, idx) => <div key={idx}>{ln || "\u00A0"}</div>)}
      </div>,
      "ardPartWide",
    );
  }
  if (part.type === "tft") {
    const tft = snap.tft || { bg: "#081226", ops: [{ k: "text", x: 14, y: 36, t: "ILI9341 320x240 SPI" }] };
    return wrap(
      <svg viewBox="0 0 320 180" style={{ width: "100%", borderRadius: 8, background: tft.bg, border: "2px solid #334155" }} role="img" aria-label="ILI9341 TFT LCD preview">
        {tft.ops.map((op, i) =>
          op.k === "rect" ? (
            <rect key={i} x={op.x} y={op.y * 0.75} width={op.w} height={op.h * 0.75} fill={op.c} rx="4" />
          ) : (
            <text key={i} x={op.x} y={op.y * 0.75 + 14} fill="#f8fafc" fontSize="16" fontFamily="monospace">{op.t}</text>
          ),
        )}
      </svg>,
      "ardPartWide",
    );
  }
  if (part.type === "neopixel") {
    const pixels = snap.neopixels || Array.from({ length: 8 }, () => [20, 30, 50]);
    return wrap(
      <div style={{ width: "100%" }}>
        <b>{part.label}</b>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(8, 1fr)", gap: 5, marginTop: 6 }}>
          {pixels.map(([r, g, b], idx) => (
            <span key={idx} style={{ height: 18, borderRadius: 99, background: `rgb(${r},${g},${b})`, boxShadow: r + g + b > 20 ? `0 0 8px rgb(${r},${g},${b})` : "none", border: "1px solid #334155" }} />
          ))}
        </div>
      </div>,
      "ardPartWide",
    );
  }
  if (part.type === "max7219") {
    const rows = snap.matrix || Array(8).fill(0);
    return wrap(
      <div style={{ width: "100%" }}>
        <b>{part.label}</b>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(8, 1fr)", gap: 3, maxWidth: 150, marginTop: 6, background: "#0f172a", padding: 6, borderRadius: 6 }}>
          {rows.flatMap((byte, r) =>
            Array.from({ length: 8 }, (_, c) => {
              const on = ((byte >> (7 - c)) & 1) === 1;
              return <span key={r + "-" + c} style={{ aspectRatio: "1", borderRadius: 99, background: on ? "#ef4444" : "#27272a", boxShadow: on ? "0 0 5px #ef4444" : "none" }} />;
            }),
          )}
        </div>
      </div>,
      "ardPartWide",
    );
  }
  return null;
}

export const playgroundLesson = {
  id: "playground",
  title: "Arduino Uno R3 Playground",
  parts: [
    {
      type: "led",
      id: "led_r",
      pin: 10,
      color: "red",
      label: "Red LED (~D10)",
    },
    {
      type: "led",
      id: "led_g",
      pin: 8,
      color: "green",
      label: "Green LED (D8)",
    },
    { type: "button", id: "btn1", pin: 2, color: "blue", label: "Button (D2)" },
    {
      type: "pot",
      id: "pot1",
      pin: "A0",
      label: "Potentiometer (A0)",
      value: 512,
    },
    { type: "servo", id: "sv1", pin: 9, label: "Servo (D9)" },
    { type: "buzzer", id: "bz1", pin: 7, label: "Buzzer (D7)" },
    { type: "lcd", id: "lcd1", label: "LCD1602 I2C (A4/A5)" },
  ],
  code: `#include <Servo.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>

Servo arm;
LiquidCrystal_I2C lcd(0x27, 16, 2);

const int BTN = 2, POT = A0;
const int LED_G = 8, LED_R = 10, BUZZER = 7;

void setup() {
  pinMode(BTN, INPUT_PULLUP);
  pinMode(LED_G, OUTPUT);
  pinMode(LED_R, OUTPUT);
  pinMode(BUZZER, OUTPUT);
  arm.attach(9);
  lcd.init();
  lcd.backlight();
  Serial.begin(9600);
  Serial.println("Arduino Uno R3 Playground Ready!");
}

void loop() {
  int raw = analogRead(POT);
  int angle = map(raw, 0, 1023, 0, 180);
  int pressed = (digitalRead(BTN) == LOW);
  arm.write(angle);
  digitalWrite(LED_G, pressed ? LOW : HIGH);
  digitalWrite(LED_R, pressed ? HIGH : LOW);
  if (pressed) tone(BUZZER, 660, 80);

  lcd.setCursor(0, 0);
  lcd.print("Angle: ");
  lcd.print(angle);
  lcd.print(" deg    ");
  lcd.setCursor(0, 1);
  lcd.print(pressed ? "BTN: PRESSED    " : "Pot: ");
  if (!pressed) {
    lcd.print(raw);
    lcd.print("        ");
  }
  delay(120);
}`,
};

export const esp32PlaygroundLesson = {
  id: "esp32-playground",
  title: "ESP32 DevKit V1 Playground",
  parts: [
    {
      type: "led",
      id: "led_b",
      pin: 2,
      color: "blue",
      label: "Onboard LED (GPIO 2)",
    },
    {
      type: "led",
      id: "led_g",
      pin: 25,
      color: "green",
      label: "Green LED (GPIO 25)",
    },
    {
      type: "button",
      id: "btn1",
      pin: 15,
      color: "blue",
      label: "Button (GPIO 15)",
    },
    {
      type: "pot",
      id: "pot1",
      pin: 34,
      label: "ADC1 Dial (GPIO 34)",
      value: 2048,
    },
    {
      type: "touch",
      id: "tch1",
      pin: 4,
      label: "Touch T0 (GPIO 4)",
      value: 68,
    },
    { type: "lcd", id: "lcd1", label: "LCD1602 I2C (21/22)" },
  ],
  code: `#include <WiFi.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);

void setup() {
  pinMode(2, OUTPUT);
  pinMode(25, OUTPUT);
  pinMode(15, INPUT_PULLUP);
  lcd.init();
  lcd.backlight();
  Serial.begin(115200);
  WiFi.begin("Codnivo-IoT", "demo-pass");
  Serial.print("ESP32 WiFi IP: ");
  Serial.println(WiFi.localIP());
}

void loop() {
  int raw = analogRead(34);
  int touched = touchRead(4) < 35;
  int pressed = digitalRead(15) == LOW;
  digitalWrite(2, touched ? HIGH : LOW);
  digitalWrite(25, pressed ? HIGH : LOW);
  lcd.setCursor(0, 0);
  lcd.print("ADC:"); lcd.print(raw); lcd.print("       ");
  lcd.setCursor(0, 1);
  lcd.print(touched ? "TOUCHED!        " : pressed ? "BTN PRESSED!    " : "WiFi Connected  ");
  delay(200);
}`,
};

export default function ArduinoLab(props) {
  const [preset, select] = useState("sandbox");
  const board = props.board || "uno";
  const template = useMemo(
    () => (preset === "sandbox" ? null : makeProject(boards[board], preset)),
    [board, preset],
  );
  return (
    <Session
      key={preset}
      {...props}
      preset={preset}
      select={select}
      template={template}
    />
  );
}

function Session({
  preset,
  select,
  template,
  lesson,
  board = "uno",
  onCodeChange,
}) {
  const isEsp32 = board === "esp32";
  const isPico = board === "pico";
  const isStm32 = board === "stm32";
  const { project, blink, report, checkRequest } = useSandbox();
  const activeLesson =
    lesson ?? project ??
    template ??
    (isStm32
      ? stm32Lessons[19]
      : isPico
        ? picoLessons[12]
        : isEsp32
          ? esp32PlaygroundLesson
          : playgroundLesson);
  const storageKey = project ? project.key : template
    ? "lab_" + board + "_" + preset
    : isStm32
      ? lesson
        ? "stm32_code_" + lesson.id
        : "stm32_playground"
      : isPico
        ? lesson
          ? "pico_code_" + lesson.id
          : "pico_playground"
        : activeLesson.id === "playground" ||
            activeLesson.id === "esp32-playground"
          ? isEsp32
            ? "esp32_playground"
            : "ard_playground"
          : (isEsp32 ? "esp32_code_" : "ard_code_") + activeLesson.id;
  const [code, setCode] = useState(() => {
    try {
      return localStorage.getItem(storageKey) ?? activeLesson.code;
    } catch {
      return activeLesson.code;
    }
  });
  const partsKey = storageKey + "_parts";
  const [parts, setParts] = useState(() =>
    loadSavedParts(partsKey, activeLesson.parts || [], boards[board]),
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [draft, setDraft] = useState(null);
  const [generate, setGenerate] = useState(false);
  const [backup, setBackup] = useState(null);
  const [focus, setFocus] = useState(null);
  const [status, setStatus] = useState("");
  const benchRef = useRef();
  const inventory = useMemo(
    () => inspectCircuit(boards[board], parts),
    [board, parts],
  );
  const [channel, setChannel] = useState(0);
  const [editingId, setEditingId] = useState(null);
  const [query, setQuery] = useState("");
  const [draftType, setDraftType] = useState("led");
  const [draftPin, setDraftPin] = useState(() =>
    String(
      pickFreePin(
        getPinOptions("led", isEsp32, isPico, isStm32),
        collectUsedPins(parts),
        isEsp32 ? 26 : 11,
      ),
    ),
  );
  const [draftPin2, setDraftPin2] = useState(() => (isEsp32 ? "18" : "10"));
  const [draftRgb, setDraftRgb] = useState(() =>
    isEsp32 ? ["25", "26", "27"] : ["11", "10", "9"],
  );
  const [draftColor, setDraftColor] = useState("red");
  const [draftLabel, setDraftLabel] = useState("");
  const [editorTab, setEditorTab] = useState("sketch");
  const [speed, setSpeed] = useState(1);
  const [muted, setMuted] = useState(true);
  const mute = useRef(true);
  const [serial, setSerial] = useState([]);
  const [txText, setTxText] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const runtime = useRef(null);
  const audioCtx = useRef(null);
  const osc = useRef(null);
  const preRef = useRef(null);
  const numRef = useRef(null);
  const logRef = useRef(null);

  const diagramJson = useMemo(() => {
    const withParts = { ...activeLesson, parts };
    return JSON.stringify(
      isStm32
        ? buildStm32CircuitDiagram(withParts)
        : isPico
          ? buildPicoCircuitDiagram(withParts)
          : isEsp32
            ? buildEsp32CircuitDiagram(withParts)
            : buildCircuitDiagram(withParts),
      null,
      2,
    );
  }, [activeLesson, isStm32, isPico, isEsp32, parts]);

  const [snap, setSnap] = useState(() => {
    const temp = createArduinoRuntime({ board, initialParts: parts });
    return temp.snapshot();
  });

  function preview(nextParts) {
    stopSim();
    setFocus(null);
    setError("");
    setParts(nextParts);
    setSnap(makeRuntime(nextParts).snapshot());
  }
  function save(nextParts, nextCode) {
    preview(nextParts);
    if (nextCode !== undefined) {
      setCode(nextCode);
      onCodeChange?.(nextCode);
      setEditorTab("sketch");
      setSerial([]);
    }
    try {
      localStorage.setItem(partsKey, JSON.stringify(nextParts));
      if (nextCode !== undefined) localStorage.setItem(storageKey, nextCode);
      setStatus("Circuit saved on this device.");
    } catch {
      setStatus("Device storage unavailable. Changes only last in this tab.");
    }
  }
  function persistParts(nextParts) {
    if (draft) {
      setDraft({
        ...draft,
        past: [...draft.past.slice(-39), parts],
        future: [],
      });
      preview(nextParts);
    } else {
      setBackup(null);
      save(nextParts);
    }
  }
  function historyStep(back) {
    const { past, future } = draft;
    if ((back && !past.length) || (!back && !future.length)) return;
    const next = back ? past.at(-1) : future[0];
    setDraft({
      ...draft,
      past: back ? past.slice(0, -1) : [...past, parts],
      future: back ? [parts, ...future] : future.slice(1),
    });
    preview(next);
    selectDraftType(draftType, next);
  }
  function enterBuilder() {
    setQuery("");
    stopSim();
    setStatus("");
    setError("");
    setFocus(null);
    setPickerOpen(false);
    setDraft({ original: parts, past: [], future: [] });
    setGenerate(false);
    selectDraftType(draftType);
    requestAnimationFrame(() =>
      benchRef.current?.scrollIntoView({ block: "start" }),
    );
  }
  function finishBuilder(apply) {
    if (apply) {
      let sketch;
      try {
        if (generate) sketch = starterSketch(boards[board], parts);
      } catch {
        setError("Check the selected pins before generating a sketch.");
        return;
      }
      setBackup({ parts: draft.original, code });
      save(parts, sketch);
    } else preview(draft.original);
    setDraft(null);
    setEditingId(null);
    setPickerOpen(false);
    requestAnimationFrame(() =>
      benchRef.current?.scrollIntoView({ block: "start" }),
    );
  }

  function selectDraftType(nextType, sourceParts = parts) {
    setChannel(0);
    setEditingId(null);
    setDraftType(nextType);
    const used = new Set(
      sourceParts.flatMap((p) =>
        Object.values(signals(boards[board], p)).map(String),
      ),
    );

    const opts = getPinOptions(nextType, isEsp32, isPico, isStm32);
    const p1 = pickFreePin(opts, used, opts[0]);
    setDraftPin(String(p1));
    if (nextType === "ultrasonic") {
      const echoOpts = isStm32 ? STM32_PINS : isPico
        ? PICO_GPIO
        : isEsp32
          ? ESP_INPUT_PINS
          : UNO_DIGITAL_PINS;
      const used2 = new Set(used);
      used2.add(String(p1));
      setDraftPin2(String(pickFreePin(echoOpts, used2, isEsp32 ? 18 : 10)));
    }
    if (nextType === "rgb") {
      const free = opts.filter((pin) => !used.has(String(pin)));
      setDraftRgb([0, 1, 2].map((i) => String(free[i] ?? opts[i])));
    }
    if (nextType === "button" || nextType === "led") {
      setDraftColor(isEsp32 ? "blue" : "red");
    }
    setDraftLabel("");
  }

  const hardwarePins = new Set(
    parts
      .filter((p) => p.id !== editingId)
      .flatMap((p) => Object.values(signals(boards[board], p)).map(String)),
  );

  const fixedBus = ["lcd", "bme280", "oled"].includes(draftType) ? "I²C" :
    ["max7219", "tft"].includes(draftType) ? "SPI" : "";
  function makeDraftPart(id) {
    const parsedPin = /^A\d$/.test(draftPin) ? draftPin : Number(draftPin);
    let nextPart;
    if (draftType === "led" || draftType === "button") {
      nextPart = { type: draftType, id, pin: parsedPin, color: draftColor };
    } else if (draftType === "rgb") {
      nextPart = {
        type: "rgb",
        id,
        pins: draftRgb.map((x) => Number(x)),
      };
    } else if (draftType === "pot") {
      nextPart = {
        type: "pot",
        id,
        pin: parsedPin,
        value: isEsp32 || isPico || isStm32 ? 2048 : 512,
      };
    } else if (draftType === "touch") {
      nextPart = { type: "touch", id, pin: Number(draftPin), value: 68 };
    } else if (draftType === "servo") {
      nextPart = { type: "servo", id, pin: Number(draftPin) };
    } else if (draftType === "buzzer") {
      nextPart = { type: "buzzer", id, pin: Number(draftPin) };
    } else if (draftType === "lcd") {
      nextPart = { type: "lcd", id };
    } else if (draftType === "ultrasonic") {
      nextPart = {
        type: "ultrasonic",
        id,
        trigPin: Number(draftPin),
        echoPin: Number(draftPin2),
        distance: 80,
      };
    } else if (draftType === "dht22") {
      nextPart = {
        type: "dht22",
        id,
        pin: Number(draftPin),
        temp: 26,
        humidity: 55,
      };
    } else if (draftType === "tft" || draftType === "max7219") {
      const outputs = getPinOptions(draftType, isEsp32, isPico, isStm32);
      nextPart = { type: draftType, id, ...spiControls(boards[board], draftType, hardwarePins, outputs) };
    } else if (draftType === "oled") {
      nextPart = { type: "oled", id };
    } else if (draftType === "bme280") {
      nextPart = { type: "bme280", id, temp: 24, humidity: 50, pressure: 1013 };
    } else if (draftType === "pir") {
      nextPart = { type: "pir", id, pin: Number(draftPin) };
    } else if (draftType === "relay") {
      nextPart = { type: "relay", id, pin: Number(draftPin) };
    } else if (draftType === "ldr") {
      nextPart = { type: "ldr", id, pin: parsedPin, value: isEsp32 || isPico || isStm32 ? 2048 : 512 };
    } else if (draftType === "neopixel") {
      nextPart = { type: "neopixel", id, pin: Number(draftPin) };

    }
    if (!nextPart) return;
    nextPart.label =
      draftLabel.trim() || buildAutoLabel(nextPart, isEsp32, isPico, isStm32);
    return nextPart;
  }
  const candidate = (draft || pickerOpen) && makeDraftPart("preview");
  const selectedPins = candidate ? Object.values(signals(boards[board], candidate)).map(String) : [];
  const pinConflict = candidate && inspectCircuit(boards[board],
    [...parts.filter(p => p.id !== editingId), candidate]).issues.join(" · ");
  function editConnection(part) {
    setQuery("");
    selectDraftType(part.type);
    setEditingId(part.id);
    setFocus(part.id);
    if (part.type === "rgb") setDraftRgb(part.pins.map(String));
    else if (part.type === "ultrasonic") {
      setDraftPin(String(part.trigPin));
      setDraftPin2(String(part.echoPin));
    } else setDraftPin(String(part.pin));
    if (part.color) setDraftColor(part.color);
    if (part.label !== buildAutoLabel(part, isEsp32, isPico, isStm32))
      setDraftLabel(part.label || "");
    benchRef.current
      ?.querySelector(".benchPicker")
      ?.scrollIntoView({ block: "nearest" });
  }
  const channels = candidate ? Object.keys(signals(boards[board],candidate)) : [];
  const options = !candidate ? [] :
      draftType === "lcd" || draftType === "oled" || draftType === "bme280"
        ? boards[board].i2c
        : draftType === "tft" || draftType === "max7219"
          ? Object.values(signals(boards[board], candidate))
          : draftType === "ultrasonic" && channel === 1 && isEsp32
          ? ESP_INPUT_PINS
          : getPinOptions(draftType, isEsp32, isPico, isStm32);
  function assign(pin) {
      if (draftType === "rgb")
        setDraftRgb(draftRgb.map((v, i) => (i === channel ? String(pin) : v)));
      else if (channel === 1) setDraftPin2(String(pin));
      else setDraftPin(String(pin));
    }
  function selectable(pin) {
    const key = String(pin);
    return !fixedBus && !hardwarePins.has(key) &&
      (!selectedPins.includes(key) || selectedPins[channel] === key);
  }
  const pinChoices = draft && !fixedBus ? {
    allowed: options.filter(selectable),
    active: selectedPins[channel],
    assign,
  } : null;
  function pinPad() {
    return (
      <div className="pinPad">
        <div className="padHead">
          Signal pins
          {channels.length > 1 &&
            !fixedBus &&
            channels.map((label, i) => (
              <button
                key={label}
                type="button"
                aria-pressed={channel === i}
                onClick={() => setChannel(i)}
              >
                {label}
              </button>
            ))}
          <small>
            {fixedBus
              ? fixedBus + " pins"
              : options.filter((p) => !hardwarePins.has(String(p))).length +
                " free"}
          </small>
        </div>
        <div className="padButtons">
          {options.map((pin) => {
            const busy = hardwarePins.has(String(pin));
            const selected = selectedPins.includes(String(pin));
            const name = pinName(pin, isEsp32, isPico, isStm32);
            return (
              <button
                key={pin}
                type="button"
                aria-label={"Assign " + name + (busy ? " (in use)" : "")}
                disabled={!selectable(pin)}
                aria-pressed={selected}
                onClick={() => assign(pin)}
              >
                {name.replace("GPIO ", "IO")}
              </button>
            );
          })}
        </div>
        <small>
          {fixedBus === "SPI" ? "Data and clock are fixed. Control pins use free outputs." : fixedBus ? "Bus pins are assigned by the board." : "Choose a signal pin."} Ground and power connect automatically.
        </small>
      </div>
    );
  }
  function handleAddPart(e) {
    e.preventDefault();
    if (pinConflict) return;
    const nextPart = makeDraftPart(
      editingId || draftType + "_" + crypto.randomUUID(),
    );
    const nextParts = editingId
      ? parts.map((p) => (p.id === editingId ? { ...p, ...nextPart } : p))
      : [...parts, nextPart];
    persistParts(nextParts);
    if (draft) selectDraftType(draftType, nextParts);
    setPickerOpen(false);
    setDraftLabel("");
  }

  function moveBank(place) {
    const moved = parts.map(p=>p.id === place.part.id ? {...p,bank:-place.side} : p);
    persistParts(moved);
    selectDraftType(draftType,moved);
  }

  function handleRemovePart(partId) {
    const keep = parts.filter((p) => p.id !== partId);
    persistParts(keep);
    if (draft) {
      selectDraftType(draftType, keep);
      requestAnimationFrame(() => {
        const bench = benchRef.current;
        (bench?.querySelector(".builtRow button:not(:disabled)") ??
          bench?.querySelector(".partSearch input"))?.focus();
      });
    }
  }

  function handleEditPart(updated) {
    const next = Object.values(signals(boards[board], updated));
    const occupied = parts
      .filter((p) => p.id !== updated.id)
      .flatMap((p) => Object.values(signals(boards[board], p)));
    if (
      new Set(next).size !== next.length ||
      next.some((pin) => occupied.includes(pin))
    ) {
      setError("That pin is already in use. Choose another connection.");
      return;
    }
    setError("");
    const changed = parts.map((p) => (p.id === updated.id ? updated : p));
    persistParts(changed);
    if (draft) selectDraftType(draftType, changed);
  }

  function stopAudio() {
    try {
      osc.current?.stop();
    } catch {}
    osc.current = null;
  }
  function playTone(freq, on) {
    stopAudio();
    if (!on || mute.current || typeof AudioContext === "undefined") return;
    try {
      audioCtx.current ??= new AudioContext();
      if (audioCtx.current.state === "suspended") audioCtx.current.resume();
      const o = audioCtx.current.createOscillator();
      const g = audioCtx.current.createGain();
      o.type = "square";
      o.frequency.value = freq;
      g.gain.value = 0.04;
      o.connect(g);
      g.connect(audioCtx.current.destination);
      o.start();
      osc.current = o;
    } catch {}
  }

  useEffect(() => {
    return () => {
      const old = runtime.current;
      runtime.current = null;
      old?.stop();
      stopAudio();
      audioCtx.current?.close();
    };
  }, []);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [serial]);

  useEffect(() => {
    runtime.current?.setSpeed(speed);
  }, [speed]);

  useEffect(() => {
    mute.current = muted;
    if (muted) stopAudio();
  }, [muted]);

  useNivoEditor(() => ({
    code,
    diagnostic: error,
    inventory, parts, running: snap.running,
    signals: parts
      .map((part) => {
        const pins = Object.entries(signals(boards[board], part)).map(
          ([terminal, pin]) => {
            const name =
              typeof pin === "number" ? boards[board].prefix + pin : pin;
            const state = snap.pins[pin];
            const reading =
              part.type === "pot"
                ? snap.analog[pin]
                : part.type === "touch"
                  ? snap.touch[pin]
                  : part.type === "servo"
                    ? snap.servos[pin]
                    : state?.isPwm
                      ? state.pwm
                      : state?.digital;
            return (
              terminal + " " + name + (reading == null ? "" : " = " + reading)
            );
          },
        );
        const rails = wiring(boards[board], part)
          .filter((t) => t.kind !== "signal")
          .map((t) => t.terminal + " → " + t.name);
        return (
          part.type +
          " · " +
          [...pins, ...rails, protection(boards[board], part)].join(", ")
        );
      })
      .join("\n"),
  }));
  const highlighted = useMemo(() => highlightArduino(code + "\n"), [code]);
  const lines = useMemo(
    () =>
      code
        .split("\n")
        .map((_, i) => i + 1)
        .join("\n"),
    [code],
  );
  const sceneParts = useMemo(
    () => parts.filter((p) => !onboard(boards[board], p)),
    [parts, board],
  );

  function makeRuntime(initialParts = parts) {
    const rt = createArduinoRuntime({
      board,
      initialParts,
      speed,
      onState: (s) => {
        if (runtime.current === rt) setSnap(s);
      },
      onSerial: (line) => {
        if (runtime.current === rt)
          setSerial((prev) => [...prev.slice(-149), line]);
      },
      onTone: isPico
        ? undefined
        : (f, active) => {
            if (runtime.current === rt) playTone(f, active);
          },
    });
    runtime.current = rt;
    return rt;
  }
  useEffect(() => {
    if (!runtime.current) makeRuntime();
  }, []);
  function adjust(part, value) {
    const rt = runtime.current || makeRuntime();
    if (part.type === "button") rt.setButton(part.pin, value);
    else if (part.type === "pot") rt.setAnalog(part.pin, value);
    else if (part.type === "touch") rt.setTouch(part.pin, value ? 12 : 68);
  }
  const observed = useRef(new Set());
  const ledState = blink ? snap.pins[parts[0]?.pin]?.digital : undefined;
  const matchesStarter = useMemo(() => project && code === project.code &&
    JSON.stringify(parts) === JSON.stringify(project.parts),[project, code, parts]);
  useEffect(() => {
    const manual = checkRequest?.pending;
    if (manual) checkRequest.pending = false;
    if (!project || !report) return;
    if (error) return report("Simulation stopped · Check the editor error");
    if (!snap.running && !manual) return report("");
    if (!matchesStarter) return report("Edited draft · Starter checks paused");
    if (blink) return;
    if (!manual) report("Simulation running · " + inventory.links + " connections");
    const controller = new AbortController();
    checkCircuit(board === "uno" ? "arduino" : board, project, code, parts, controller.signal, report)
      .then(checked => {
        if (manual && !checked && !controller.signal.aborted)
          report("No matching test · Inspect my project");
      })
      .catch(() => { if (!controller.signal.aborted) report("Check incomplete · Inspect my project"); });
    return () => controller.abort();
  }, [project, board, code, parts, snap.running, inventory, blink, report, error, matchesStarter, checkRequest]);
  useEffect(() => {
    if (!blink) return;
    if (!snap.running || !matchesStarter || error) {
      observed.current.clear();
      return;
    }
    if (ledState === 0 || ledState === 1) observed.current.add(ledState);
    report(observed.current.size === 2
      ? "Verified HIGH and LOW · " + parts[0].label + " · " + blink.interval + " ms per state"
      : "Running · Checking LED output…");
  }, [blink, snap.running, error, ledState, parts, report, matchesStarter]);
  useProjectRun(code, startSim);
  function startSim() {
    stopSim();
    setError("");
    setSerial([]);
    const rt = makeRuntime();
    for (const p of parts) {
      if (p.type === "pot" || p.type === "ldr") rt.setAnalog(p.pin, snap.analog[p.pin]);
      if (p.type === "touch") rt.setTouch(p.pin, snap.touch[p.pin]);
    }
    for (const [key, val] of Object.entries(snap.sensors))
      rt.setSensor(key, val);
    rt.start(code).catch((e) => {
      if (runtime.current === rt) setError(e?.message || String(e));
    });
  }
  function stopSim() {
    runtime.current?.stop();
    stopAudio();
  }
  function resetSketch() {
    setBackup(null);
    setStatus("");
    setFocus(null);
    stopSim();
    setCode(activeLesson.code);
    onCodeChange?.(activeLesson.code);
    setSerial([]);
    setError("");
    const defaults = Array.isArray(activeLesson.parts)
      ? activeLesson.parts
      : [];
    setParts(defaults);
    setPickerOpen(false);
    try {
      localStorage.removeItem(storageKey);
      localStorage.removeItem(partsKey);
    } catch {}
    const temp = makeRuntime(defaults);
    setSnap(temp.snapshot());
  }
  function sendSerial(e) {
    e.preventDefault();
    if (!txText) return;
    runtime.current?.sendSerial(txText);
    setSerial((prev) => [...prev.slice(-149), "> " + txText]);
    setTxText("");
  }

  const activePins = Object.entries(snap.pins).filter(
    ([k, p]) =>
      p.mode !== "INPUT" ||
      p.digital > 0 ||
      p.pressed ||
      Number(k) === (isStm32 ? 5 : isPico ? 25 : isEsp32 ? 2 : 13),
  );

  const available = PART_TYPES.filter(pt => !pt.espOnly || isEsp32);
  const term = draft ? query.trim().toLowerCase() : "";
  const matches = available.filter(pt => (pt.label+" "+pt.type).toLowerCase().includes(term));
  const plan = useMemo(
    () => draft ? layoutBreadboard(boards[board],parts,true) : null,
    [board,parts,draft],
  );
  const selectedPlace = plan?.positions.get(focus);
  const picker = (draft || pickerOpen) && (
    <form
      className="benchPicker"
      aria-label="Add component to board"
      onSubmit={handleAddPart}
    >
      {draft && (
        <div className="partSearch">
          <Search aria-hidden="true" />
          <input type="search" aria-label="Search components" placeholder="Find a component or model"
            value={query} onChange={e=>setQuery(e.target.value)}
            onKeyDown={e=>{
              if(e.key==="Enter"){
                e.preventDefault();
                if(matches.length===1) selectDraftType(matches[0].type);
              }
            }} />
          {query && <button type="button" aria-label="Clear search" onClick={()=>setQuery("")}><X /></button>}
        </div>
      )}
      {!matches.length && <small role="status">No components match. Try LED, sensor or LCD.</small>}
      <div
        className="benchPickerTypes"
        role="group"
        aria-label="Component type"
      >
        {matches.map((pt) => (
          <button
            key={pt.type}
            type="button"
            aria-pressed={draftType === pt.type}
            onClick={() => selectDraftType(pt.type)}
          >
            <img
              width="76"
              height="56"
              alt=""
              src={"/components/" + pt.type + ".webp"}
            />
            {pt.label}
          </button>
        ))}
      </div>
      {draft && (
        <div className="partChosen">
          <img src={"/components/"+draftType+".webp"} alt="" />
          <strong>{available.find(pt=>pt.type===draftType)?.label}</strong>
          <small>{editingId ? "Rewiring" : "Selected"}</small>
        </div>
      )}
      {draft && pinPad()}
      {editingId && (
        <button
          type="button"
          className="builderClear"
          onClick={() => {
            setFocus(null);
            selectDraftType(draftType);
          }}
        >
          Cancel rewiring
        </button>
      )}
      <div className="netPreview">
        {wiring(boards[board], candidate).map((w) => (
          <span key={w.terminal + ":" + w.name}>
            <i
              style={{
                backgroundColor: "#" + w.color.toString(16).padStart(6, "0"),
              }}
            />
            {w.terminal} → {w.name}
          </span>
        ))}
        <small>{protection(boards[board], candidate)}</small>
      </div>
      <div className="benchPickerFields">
        {draftType !== "rgb" &&
          draftType !== "ultrasonic" &&
          !fixedBus && (
            <label>
              Pin
              <select
                value={draftPin}
                aria-label="Component pin"
                onChange={(e) => setDraftPin(e.target.value)}
              >
                {getPinOptions(draftType, isEsp32, isPico, isStm32).map((p) => (
                  <option key={p} value={String(p)}>
                    {pinName(p, isEsp32, isPico, isStm32)}
                  </option>
                ))}
              </select>
            </label>
          )}
        {(draftType === "led" || draftType === "button") && (
          <label>
            Color
            <select
              value={draftColor}
              aria-label="Component color"
              onChange={(e) => setDraftColor(e.target.value)}
            >
              {COLOR_OPTIONS.map((c) => (
                <option key={c} value={c}>
                  {c[0].toUpperCase() + c.slice(1)}
                </option>
              ))}
            </select>
          </label>
        )}
        {draftType === "ultrasonic" && (
          <>
            <label>
              TRIG pin
              <select
                value={draftPin}
                aria-label="Ultrasonic TRIG pin"
                onChange={(e) => setDraftPin(e.target.value)}
              >
                {(isStm32 ? STM32_PINS : isPico
                  ? PICO_GPIO
                  : isEsp32
                    ? ESP_OUTPUT_PINS
                    : UNO_DIGITAL_PINS
                ).map((p) => (
                  <option key={p} value={String(p)}>
                    {pinName(p, isEsp32, isPico, isStm32)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              ECHO pin
              <select
                value={draftPin2}
                aria-label="Ultrasonic ECHO pin"
                onChange={(e) => setDraftPin2(e.target.value)}
              >
                {(isStm32 ? STM32_PINS : isPico
                  ? PICO_GPIO
                  : isEsp32
                    ? ESP_INPUT_PINS
                    : UNO_DIGITAL_PINS
                ).map((p) => (
                  <option key={p} value={String(p)}>
                    {pinName(p, isEsp32, isPico, isStm32)}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
        {draftType === "rgb" &&
          ["R", "G", "B"].map((ch, idx) => (
            <label key={ch}>
              {ch} pin
              <select
                value={draftRgb[idx]}
                aria-label={`RGB ${ch} pin`}
                onChange={(e) => {
                  const next = [...draftRgb];
                  next[idx] = e.target.value;
                  setDraftRgb(next);
                }}
              >
                {(isStm32 ? STM32_PINS : isPico
                  ? PICO_GPIO
                  : isEsp32
                    ? ESP_OUTPUT_PINS
                    : UNO_DIGITAL_PINS
                ).map((p) => (
                  <option key={p} value={String(p)}>
                    {pinName(p, isEsp32, isPico, isStm32)}
                  </option>
                ))}
              </select>
            </label>
          ))}
        <label className="benchPickerLabel">
          Label (optional)
          <input
            type="text"
            value={draftLabel}
            maxLength={40}
            placeholder="Auto-named by pin"
            onChange={(e) => setDraftLabel(e.target.value)}
          />
        </label>
        <button
          type="submit"
          disabled={!!pinConflict}
          className="benchPickerSubmit"
        >
          <Plus aria-hidden="true" />
          {editingId ? "Update connection" : "Add to board"}
        </button>
      </div>
      {pinConflict && (
        <small className="benchPickerHint" role="status">
          {pinConflict}. {pinConflict.includes("I²C address")
            ? "Remove the duplicate module. These addresses are fixed."
            : "Choose an unused pin or move the conflicting component."}
        </small>
      )}
      {isEsp32 && ["pot", "ldr"].includes(draftType) && (
        <small className="benchPickerHint">Use GPIO32–39 for Wi-Fi projects. The preview does not model ADC2 contention with Wi-Fi.</small>
      )}
      {draftType === "lcd" && (
        <small className="benchPickerHint">
          Fixed I2C pins:{" "}
          {isStm32
            ? "SCL=PB8, SDA=PB9"
            : isPico
              ? "SDA=GP4, SCL=GP5"
              : isEsp32
                ? "SDA=GPIO 21, SCL=GPIO 22"
                : "SDA=A4, SCL=A5"}{" "}
          · address 0x27. Simulator shares one LCD screen.
        </small>
      )}
      {(draftType === "ultrasonic" || draftType === "dht22") &&
        parts.some((p) => p.type === draftType) && (
          <small className="benchPickerHint">
            Note: the simulator shares one live{" "}
            {draftType === "ultrasonic"
              ? "distance reading"
              : "temperature/humidity reading"}{" "}
            for all {draftType === "ultrasonic" ? "HC-SR04" : "DHT22"} cards.
          </small>
        )}
    </form>
  );
  const download = useMemo(
    () =>
      "data:application/json;charset=utf-8," + encodeURIComponent(diagramJson),
    [diagramJson],
  );
  const countText =
    parts.length +
    " component" +
    (parts.length === 1 ? "" : "s") +
    " · " +
    inventory.links +
    " connections";
  return (
    <>
      <section
        ref={benchRef}
        className={"bench" + (draft ? " building" : "")}
        aria-label={
          isStm32
            ? "STM32 Nucleo-F401RE Simulator"
            : isPico
              ? "Raspberry Pi Pico Simulator"
              : isEsp32
                ? "ESP32 DevKit V1 Simulator"
                : "Arduino Uno R3 Simulator"
        }
      >
        <div className="benchBar">
          {draft ? (
            <>
              <strong className="buildTitle">
                <CircuitBoard /> Build circuit
              </strong>
              <button
                className="benchIcon"
                aria-label="Undo"
                title="Undo"
                disabled={!draft.past.length}
                onClick={() => historyStep(true)}
              >
                <Undo2 />
              </button>
              <button
                className="benchIcon"
                aria-label="Redo"
                title="Redo"
                disabled={!draft.future.length}
                onClick={() => historyStep(false)}
              >
                <Redo2 />
              </button>
              <button
                className="builderClear"
                disabled={!parts.length}
                onClick={() => {
                  persistParts([]);
                  selectDraftType(draftType, []);
                }}
              >
                <Eraser />
                Start empty
              </button>
              <div className="grow" />
              <button className="builderClear jumpToBoard" onClick={() =>
                benchRef.current?.querySelector(".benchCanvas")?.scrollIntoView({block:"start"})}>
                3D preview
              </button>
              <button
                className="builderClear"
                onClick={() => finishBuilder(false)}
              >
                Cancel
              </button>
              <button
                className="benchPlay"
                disabled={
                  !!editingId ||
                  !!inventory.issues.length ||
                  (generate && !parts.length)
                }
                onClick={() => finishBuilder(true)}
              >
                <Check />
                Apply circuit
              </button>
            </>
          ) : (
            <>
              {!lesson && !project && (
                <select
                  aria-label="Project"
                  value={preset}
                  onChange={(e) => select(e.target.value)}
                >
                  <option value="sandbox">My sandbox</option>
                  {Object.entries(projects).map(([id, name]) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                </select>
              )}
              <div
                className="benchTabs"
                role="group"
                aria-label="Simulator files"
              >
                <button
                  type="button"
                  aria-pressed={editorTab === "sketch"}
                  onClick={() => setEditorTab("sketch")}
                >
                  <FileCode2 aria-hidden="true" />
                  {isStm32 ? "main.cpp" : "sketch.ino"}
                </button>
                <button
                  type="button"
                  aria-pressed={editorTab === "diagram"}
                  onClick={() => setEditorTab("diagram")}
                >
                  <Braces aria-hidden="true" />
                  diagram.json
                </button>
              </div>
              <div className="grow" />
              <button
                className="benchIcon"
                aria-label="Restart simulation"
                title="Restart simulation"
                onClick={startSim}
              >
                <RefreshCw />
              </button>
              <label className="benchSpeed">
                Speed
                <select
                  value={speed}
                  aria-label="Simulation speed"
                  onChange={(e) => setSpeed(Number(e.target.value))}
                >
                  <option value={0.5}>0.5×</option>
                  <option value={1}>1×</option>
                  <option value={2}>2×</option>
                  <option value={4}>4×</option>
                </select>
              </label>
              {!isPico && (
                <button
                  type="button"
                  className="benchIcon"
                  title={muted ? "Unmute buzzer audio" : "Mute buzzer audio"}
                  aria-label={
                    muted ? "Unmute buzzer audio" : "Mute buzzer audio"
                  }
                  onClick={() => setMuted((m) => !m)}
                >
                  {muted ? (
                    <VolumeX aria-hidden="true" />
                  ) : (
                    <Volume2 aria-hidden="true" />
                  )}
                </button>
              )}
              <button
                type="button"
                className="benchIcon"
                title="Reset sketch"
                aria-label="Reset sketch"
                onClick={resetSketch}
              >
                <RotateCcw aria-hidden="true" />
              </button>
              <button
                type="button"
                className="benchIcon"
                title={
                  editorTab === "sketch" ? "Copy sketch" : "Copy diagram.json"
                }
                aria-label={
                  editorTab === "sketch" ? "Copy sketch" : "Copy diagram.json"
                }
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(
                      editorTab === "sketch" ? code : diagramJson,
                    );
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1400);
                  } catch {}
                }}
              >
                {copied ? (
                  <Check aria-hidden="true" />
                ) : (
                  <Copy aria-hidden="true" />
                )}
              </button>
              {snap.running ? (
                <button type="button" className="benchStop" onClick={stopSim}>
                  <Square aria-hidden="true" fill="currentColor" />
                  Stop
                </button>
              ) : (
                <button type="button" className="benchPlay" onClick={startSim}>
                  <Play aria-hidden="true" fill="currentColor" />
                  Start
                </button>
              )}
            </>
          )}
        </div>

        <div className="benchGrid">
          {/* Left: Code + Serial Monitor */}
          {draft ? (
            <div className="builderLibrary">
              <div className="libraryHeading">
                <Layers /> Component library{" "}
                <small aria-live="polite">{matches.length} of {available.length} parts</small>
              </div>
              {picker}
              <label className="starterToggle">
                <input
                  type="checkbox"
                  checked={generate}
                  onChange={(e) => setGenerate(e.target.checked)}
                />
                <span>
                  Generate starter sketch
                  <small>
                    {generate
                      ? "Replaces this sketch when applied. Undo build restores it."
                      : "Keep the current sketch and only change the wiring."}
                  </small>
                </span>
              </label>
              {inventory.issues.length > 0 && (
                <div role="alert" className="benchError">
                  {inventory.issues.join(" · ")}
                </div>
              )}
              {error && (
                <div className="benchError" role="alert">
                  {error}
                </div>
              )}
            </div>
          ) : (
            <div className="benchLeft">
              {editorTab === "sketch" ? (
                <div className="source benchEditor">
                  <pre ref={numRef} aria-hidden="true">
                    {lines}
                  </pre>
                  <pre ref={preRef} aria-hidden="true">
                    {highlighted}
                  </pre>
                  <textarea
                    id="arduino-sketch-code"
                    name="sketch"
                    spellCheck={false}
                    aria-label="Arduino sketch code"
                    wrap="off"
                    value={code}
                    readOnly={snap.running}
                    onScroll={(e) => {
                      if (preRef.current && numRef.current) {
                        preRef.current.scrollTop = numRef.current.scrollTop =
                          e.target.scrollTop;
                        preRef.current.scrollLeft = e.target.scrollLeft;
                      }
                    }}
                    onKeyDown={(e) => {
                      if (snap.running) return;
                      const el = e.currentTarget;
                      const s = el.selectionStart,
                        end = el.selectionEnd;
                      if (e.key === "Tab") {
                        e.preventDefault();
                        const next = code.slice(0, s) + "  " + code.slice(end);
                        setBackup(null);
                        setCode(next);
                        onCodeChange?.(next);
                        try {
                          localStorage.setItem(storageKey, next);
                        } catch {}
                        requestAnimationFrame(() => {
                          el.selectionStart = el.selectionEnd = s + 2;
                        });
                      } else if (e.key === "Enter" && !e.shiftKey) {
                        const lineStart = code.lastIndexOf("\n", s - 1) + 1;
                        const currentLine = code.slice(lineStart, s);
                        const indent = currentLine.match(/^\s*/)?.[0] || "";
                        const extra = /\{\s*$/.test(currentLine) ? "  " : "";
                        if (indent || extra) {
                          e.preventDefault();
                          const insert = "\n" + indent + extra;
                          const next =
                            code.slice(0, s) + insert + code.slice(end);
                          setBackup(null);
                          setCode(next);
                          onCodeChange?.(next);
                          try {
                            localStorage.setItem(storageKey, next);
                          } catch {}
                          requestAnimationFrame(() => {
                            el.selectionStart = el.selectionEnd =
                              s + insert.length;
                          });
                        }
                      }
                    }}
                    onChange={(e) => {
                      setBackup(null);
                      setCode(e.target.value);
                      onCodeChange?.(e.target.value);
                      setError("");
                      try {
                        localStorage.setItem(storageKey, e.target.value);
                      } catch {}
                    }}
                  />
                </div>
              ) : (
                <pre className="benchDiagram">{diagramJson}</pre>
              )}
              {error && (
                <div className="benchError" role="alert">
                  {error}
                </div>
              )}
              <div className="benchSerial">
                <div className="benchSerialHead">
                  <span>
                    Serial Monitor · {isStm32 || isPico || isEsp32 ? "115200" : "9600"}{" "}
                    baud
                  </span>
                  <button
                    type="button"
                    title="Clear serial monitor"
                    aria-label="Clear serial monitor"
                    onClick={() => setSerial([])}
                  >
                    <Trash2 aria-hidden="true" />
                  </button>
                </div>
                <pre ref={logRef} aria-live="polite">
                  {serial.length
                    ? serial.join("\n")
                    : snap.running
                      ? "Running… waiting for Serial output."
                      : isStm32
                        ? "Press Start to run your STM32 HAL firmware."
                        : isPico
                          ? "Press Start to run your Pico sketch."
                          : isEsp32
                            ? "Click Start to simulate this ESP32 DevKit V1 sketch."
                            : "Click Start to simulate this Arduino Uno R3 sketch."}
                </pre>
                <form onSubmit={sendSerial}>
                  <input
                    id="arduino-serial-input"
                    name="serialInput"
                    type="text"
                    aria-label="Serial input"
                    placeholder="Send to Serial (e.g. 1, 0, ?)"
                    value={txText}
                    onChange={(e) => setTxText(e.target.value)}
                  />
                  <button type="submit" aria-label="Send serial message">
                    <Send aria-hidden="true" />
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* Right: 3D workbench */}
          <div className="benchCanvas">
            <div className="benchCanvasTop">
              <span className={"benchStatus " + (snap.running ? "on" : "")}>
                <i />
                {isStm32
                  ? snap.running
                    ? "Running · Cortex-M4"
                    : "Ready · Nucleo-F401RE"
                  : isPico
                    ? snap.running
                      ? "Running · RP2040"
                      : "Ready · Pi Pico"
                    : snap.running
                      ? isEsp32
                        ? "Running · ESP32"
                        : "Running · Uno R3"
                      : isEsp32
                        ? "Ready · ESP32 DevKit V1"
                        : "Ready · Uno R3"}
              </span>
              {draft && pinChoices && (
                <span className="pinSelection" role="status">
                  {channels[channel]} → {pinName(selectedPins[channel],isEsp32,isPico,isStm32)}
                  <small>Tap a cyan pin to change</small>
                </span>
              )}
              {draft ? (
                <span className="partCount" role="status">
                  {countText}
                </span>
              ) : (
                <div className="benchCanvasActions">
                  <button className="openBuilder" onClick={enterBuilder}>
                    <CircuitBoard /> Build circuit
                  </button>
                  <button
                    type="button"
                    className="benchAddBtn"
                    aria-expanded={pickerOpen}
                    onClick={() => {
                      if (!pickerOpen) selectDraftType(draftType);
                      setPickerOpen((v) => !v);
                    }}
                  >
                    {pickerOpen ? (
                      <X aria-hidden="true" />
                    ) : (
                      <Plus aria-hidden="true" />
                    )}
                    {pickerOpen ? "Close" : "Add component"}
                  </button>
                  <a
                    href={boards[board].docs}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="benchExt"
                  >
                    Board guide <ExternalLink aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>
            {pickerOpen && picker}
            <BenchView
              focus={focus}
              clearFocus={() => setFocus(null)}
              pinChoices={pinChoices}
              onSelect={draft ? id=>setFocus(prev=>prev===id?null:id) : null}
              board={boards[board]}
              parts={sceneParts}
              snap={snap}
              adjust={adjust}
            />
            {draft && (
              <>
              <button className="builderClear jumpToBoard" onClick={() =>
                benchRef.current?.scrollIntoView({block:"start"})}>
                Component library
              </button>
              <div className="placementGuide" aria-live="polite" aria-atomic="true">
                {selectedPlace ? (
                  <>
                    <div className="libraryHeading">
                      <strong>{selectedPlace.part.label}</strong>
                      <button type="button" onClick={()=>setFocus(null)}>Show circuit</button>
                    </div>
                    <div className="netPreview">
                      {selectedPlace.pins.map(w=>(
                        <span key={w.terminal}>
                          <i style={{backgroundColor:"#"+w.color.toString(16).padStart(6,"0")}} />
                          {w.name} → {w.socket} · {w.terminal}
                        </span>
                      ))}
                    </div>
                    <small>{protection(boards[board],selectedPlace.part)}</small>
                  </>
                ) : (
                  <small>Tap a part to inspect its wiring. Use the arrows to move it between banks A–E and F–J.</small>
                )}
              </div>
              </>
            )}
            {draft && (
              <div className="draftList">
                <div className="libraryHeading">
                  On the board <small>{inventory.grounds} GND returns</small>
                </div>
                {parts.map((p) => {
                  const place = plan.positions.get(p.id);
                  const bank = place?.side === 1 ? "A–E" : "F–J";
                  return (
                  <div className="builtRow" key={p.id}>
                    <button
                      disabled={onboard(boards[board], p)}
                      aria-pressed={focus === p.id}
                      onClick={() => setFocus(focus === p.id ? null : p.id)}
                      title="Focus in 3D"
                    >
                      <img alt="" src={"/components/" + p.type + ".webp"} />
                      <span>
                        {p.label}
                        <small>
                          {place ? (plan.boards.length>1 ? "BB"+(place.plate.index+1)+" · " : "") +
                            bank + " · " + place.pins.map(w=>w.name).join(" · ") : "Internal trace"}
                        </small>
                      </span>
                      <Focus />
                    </button>
                    {place && <button
                      type="button"
                      aria-label={"Move " + p.label + " to bank " + (place.side === 1 ? "F–J" : "A–E")}
                      title="Move to opposite breadboard bank"
                      disabled={!!editingId}
                      onClick={()=>moveBank(place)}
                    ><ArrowUpDown /></button>}
                    {!onboard(boards[board], p) && !["lcd","oled","bme280","tft","max7219"].includes(p.type) && (
                      <button
                        onClick={() => editConnection(p)}
                        aria-label={"Rewire " + p.label}
                        title="Change pins"
                      >
                        <SlidersHorizontal />
                      </button>
                    )}
                    <button
                      onClick={() => handleRemovePart(p.id)}
                      aria-label={"Disconnect " + p.label}
                    >
                      <X />
                    </button>
                  </div>
                );})}
                {!parts.length && (
                  <p>Choose a component, then select Add to board.</p>
                )}
              </div>
            )}
            {!draft && (!!parts.length || backup) && (
              <div className="netSummary">
                <span>
                  <Cable />
                  {countText}
                </span>
                <a href={download} download={board + "-circuit.json"}>
                  <Download />
                  Circuit JSON
                </a>
                {backup && (
                  <button
                    onClick={() => {
                      save(backup.parts, backup.code);
                      setBackup(null);
                    }}
                  >
                    <Undo2 />
                    Undo build
                  </button>
                )}
                {status && <small role="status">{status}</small>}
              </div>
            )}
            {!!parts.length && (
              <ConnectionList board={boards[board]} parts={parts} />
            )}
            {!draft && (
              <>
                {isPico && (
                  <PicoBoard snap={snap} parts={parts} onReset={startSim} />
                )}
                {isEsp32 && code.includes("WiFi.begin") && (
                  <label className="faultSwitch"><input type="checkbox" checked={!!snap.sensors.networkDown}
                    onChange={e=>runtime.current?.setSensor("networkDown",Number(e.target.checked))}/> Simulate Wi-Fi outage</label>
                )}
                {isEsp32 && (snap.wifi.connected || snap.wifi.ap) && (
                  <small className="benchWifi">
                    Simulated Wi-Fi · {snap.wifi.mode} · {snap.wifi.ip}
                  </small>
                )}
                {parts.length > 0 ? (
                  <div className="ardParts">
                    {parts.map((part) => (
                      <PartCard
                        key={part.id}
                        part={part}
                        snap={snap}
                        runtime={runtime}
                        board={board}
                        onRemove={handleRemovePart}
                        onEdit={handleEditPart}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="ardPartsEmpty">
                    No external parts wired yet. Choose <b>+ Add component</b>{" "}
                    to wire LEDs, buttons, sensors, motors, or an LCD.
                  </div>
                )}
                <div className="benchPins">
                  <Cpu aria-hidden="true" />
                  {activePins.slice(0, 12).map(([pin, state]) => (
                    <span key={pin} className={state.digital > 0 ? "hi" : ""}>
                      {isStm32 ? (STM32_NAMES[pin] ?? `P${pin}`) : `${isPico ? "GP" : isEsp32 ? "IO" : "D"}${pin}`}:{" "}
                      {state.isPwm
                        ? `${state.pwm}`
                        : state.digital
                          ? "HIGH"
                          : "LOW"}
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
        <div className="benchNote">
          Virtual circuit · Sketches drive the simulation. Power and pin checks are estimates. Check the wiring guide before using
          hardware.
        </div>
      </section>
    </>
  );
}
