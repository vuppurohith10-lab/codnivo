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
} from "lucide-react";
import { buildWokwiDiagram } from "./arduino-course.js";
import PicoBoard from "./PicoBoard.jsx";
import { picoLessons, buildPicoWokwiDiagram } from "./pico-course.js";
import { buildEsp32WokwiDiagram } from "./esp32-course.js";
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
    else if (/^(HIGH|LOW|INPUT|OUTPUT|INPUT_PULLUP|LED_BUILTIN|A[0-5]|T[0-9]|DHT11|DHT22|RISING|FALLING|CHANGE|WIFI_STA|WIFI_AP|WIFI_AP_STA|WIFI_OFF|WL_CONNECTED|WL_DISCONNECTED)$/.test(t))
      color = "#7dd3fc";
    else if (/^(Serial|EEPROM|Servo|LiquidCrystal_I2C|DHT|WiFi|ESP)$/.test(t))
      color = "#ffd166";
    else if (/^(void|int|long|short|float|double|bool|boolean|byte|char|unsigned|signed|const|volatile|static|if|else|for|while|do|switch|case|default|break|continue|return|true|false)$/.test(t))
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

function UnoBoard({ snap, onReset }) {
  const lLed = snap.pins[13]?.pwm ?? 0;
  const topPins = [
    ["13", true], ["12", false], ["11", true, true], ["10", true, true],
    ["9", true, true], ["8", false], ["7", false], ["6", true, true],
    ["5", true, true], ["4", false], ["3", true, true], ["2", false],
    ["1", false], ["0", false],
  ];
  const analogPins = ["A0", "A1", "A2", "A3", "A4", "A5"];
  const powerPins = ["5V", "3.3", "GND", "GND", "VIN"];
  return (
    <svg
      className="unoBoard"
      viewBox="0 0 380 265"
      role="img"
      aria-label="Arduino Uno R3 board"
    >
      {/* Main blue PCB */}
      <path
        d="M18 14 H348 L364 30 V236 L348 252 H18 Q8 252 8 242 V24 Q8 14 18 14 Z"
        fill="#0d6e85"
        stroke="#0a4f61"
        strokeWidth="3"
      />
      {/* Mounting holes */}
      {[[28, 30], [344, 34], [344, 232], [28, 236]].map(([cx, cy], i) => (
        <g key={i}>
          <circle cx={cx} cy={cy} r="7" fill="#e5c87b" />
          <circle cx={cx} cy={cy} r="4" fill="#1b1e28" />
        </g>
      ))}
      {/* USB-B Port */}
      <rect x="-2" y="42" width="54" height="48" rx="4" fill="#c9d1d9" stroke="#7d8792" strokeWidth="2" />
      <rect x="4" y="50" width="38" height="32" rx="2" fill="#e5ecf2" opacity="0.55" />
      {/* DC Barrel Jack */}
      <rect x="-2" y="182" width="60" height="42" rx="4" fill="#20252d" stroke="#111419" strokeWidth="2" />
      {/* Reset button (clickable to restart sketch) */}
      <g
        role="button"
        tabIndex={0}
        aria-label="Reset Arduino board"
        style={{ cursor: "pointer" }}
        onClick={() => onReset?.()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onReset?.();
          }
        }}
      >
        <rect x="46" y="18" width="22" height="22" rx="4" fill="#cbd5e1" />
        <circle cx="57" cy="29" r="6" fill="#e03131" />
      </g>
      {/* Top Digital Header */}
      <rect x="92" y="20" width="248" height="20" rx="3" fill="#171b22" />
      {topPins.map(([num, , isPwm], idx) => {
        const x = 101 + idx * 17;
        const p = snap.pins[Number(num)];
        const active = p && p.digital > 0;
        return (
          <g key={num}>
            <rect
              x={x - 4}
              y={26}
              width="8"
              height="8"
              rx="1.5"
              fill={active ? "#ff922b" : "#3a414d"}
              stroke={active ? "#ffe066" : "#6b7280"}
              strokeWidth="0.9"
            />
            <text
              x={x}
              y={52}
              textAnchor="middle"
              fontSize="7.5"
              fill="#e6f6fa"
              fontFamily="JetBrains Mono, monospace"
            >
              {isPwm ? "~" : ""}
              {num}
            </text>
          </g>
        );
      })}
      {/* Bottom Power Header */}
      <rect x="92" y="226" width="96" height="20" rx="3" fill="#171b22" />
      {powerPins.map((label, idx) => {
        const x = 104 + idx * 18;
        return (
          <g key={idx}>
            <rect x={x - 4} y={232} width="8" height="8" rx="1.5" fill="#3a414d" stroke="#6b7280" strokeWidth="0.9" />
            <text x={x} y={221} textAnchor="middle" fontSize="6.8" fill="#cdeef5" fontFamily="JetBrains Mono, monospace">
              {label}
            </text>
          </g>
        );
      })}
      {/* Bottom Analog Header */}
      <rect x="218" y="226" width="114" height="20" rx="3" fill="#171b22" />
      {analogPins.map((label, idx) => {
        const x = 230 + idx * 18;
        const val = snap.analog[label] ?? 0;
        const lit = val > 20;
        return (
          <g key={label}>
            <rect
              x={x - 4}
              y={232}
              width="8"
              height="8"
              rx="1.5"
              fill={lit ? "#a78bfa" : "#3a414d"}
              stroke={lit ? "#ddd6fe" : "#6b7280"}
              strokeWidth="0.9"
            />
            <text x={x} y={221} textAnchor="middle" fontSize="7.5" fill="#e6f6fa" fontFamily="JetBrains Mono, monospace">
              {label}
            </text>
          </g>
        );
      })}
      {/* Board labels */}
      <text x="128" y="96" fontSize="21" fontWeight="800" fill="#ffffff" letterSpacing="-0.5" fontFamily="Inter Variable, sans-serif">
        ARDUINO
      </text>
      <text x="234" y="96" fontSize="14" fontWeight="700" fill="#9eeaf7" fontFamily="Inter Variable, sans-serif">
        UNO R3
      </text>
      <text x="128" y="111" fontSize="8" fill="#c7eef7" fontFamily="JetBrains Mono, monospace">
        CODNIVO SIM • ATmega328P • 5V
      </text>
      {/* Onboard status LEDs */}
      <g fontFamily="JetBrains Mono, monospace" fontSize="7" fill="#d8f5fa">
        {/* L (Pin 13) */}
        <rect x="112" y="128" width="10" height="6" rx="1.5" fill={lLed > 0 ? "#ffb703" : "#405158"} />
        {lLed > 0 && (
          <circle cx="117" cy="131" r="10" fill="#ffb703" opacity={(lLed / 255) * 0.55} />
        )}
        <text x="126" y="134">L</text>
        {/* TX */}
        <rect x="112" y="143" width="10" height="6" rx="1.5" fill={snap.tx ? "#facc15" : "#405158"} />
        <text x="126" y="149">TX</text>
        {/* RX */}
        <rect x="112" y="158" width="10" height="6" rx="1.5" fill={snap.rx ? "#38bdf8" : "#405158"} />
        <text x="126" y="164">RX</text>
        {/* ON */}
        <rect x="314" y="118" width="10" height="6" rx="1.5" fill={snap.running ? "#4ade80" : "#22543d"} />
        {snap.running && <circle cx="319" cy="121" r="8" fill="#4ade80" opacity="0.45" />}
        <text x="298" y="124">ON</text>
      </g>
      {/* ATmega328P DIP Chip */}
      <rect x="172" y="146" width="154" height="46" rx="4" fill="#1c2026" stroke="#0d0f13" strokeWidth="2" />
      <circle cx="180" cy="169" r="3" fill="#3a414d" />
      <text x="249" y="172" textAnchor="middle" fontSize="9.5" fill="#9ca3af" fontFamily="JetBrains Mono, monospace">
        ATMEGA328P-PU
      </text>
      {Array.from({ length: 14 }, (_, i) => (
        <g key={i} fill="#b8c1cc">
          <rect x={180 + i * 10} y="140" width="4" height="7" />
          <rect x={180 + i * 10} y="191" width="4" height="7" />
        </g>
      ))}
      {/* Crystal */}
      <rect x="92" y="182" width="32" height="14" rx="7" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.2" />
      <text x="108" y="191.5" textAnchor="middle" fontSize="6" fill="#334155" fontFamily="JetBrains Mono, monospace">
        16MHz
      </text>
    </svg>
  );
}

function Esp32Board({ snap, onReset }) {
  const blueLed = snap.pins[2]?.pwm ?? 0;
  const wifiOn = !!(snap.wifi?.connected || snap.wifi?.ap);
  const leftPins = ["EN", "36", "39", "34", "35", "32", "33", "25", "26", "27", "14", "12", "13"];
  const rightPins = ["23", "22", "TX", "RX", "21", "19", "18", "5", "17", "16", "4", "2", "15"];
  return (
    <svg
      className="unoBoard"
      viewBox="0 0 380 265"
      role="img"
      aria-label="ESP32 DevKit V1 board"
    >
      {/* Matte dark ESP32 PCB */}
      <rect x="66" y="10" width="248" height="245" rx="14" fill="#1e222b" stroke="#0f1218" strokeWidth="3" />
      {/* Gold PCB Wi-Fi Meander Antenna */}
      <rect x="132" y="18" width="116" height="40" rx="4" fill="#141820" stroke="#374151" strokeWidth="1.2" />
      <path
        d="M142 50 V26 H154 V46 H166 V26 H178 V46 H190 V26 H202 V46 H214 V26 H226 V46 H238 V26"
        fill="none"
        stroke="#d4af37"
        strokeWidth="3.2"
        strokeLinecap="square"
      />
      {/* Metallic ESP-WROOM-32 RF Shield */}
      <rect x="128" y="62" width="124" height="92" rx="6" fill="url(#espShield)" stroke="#64748b" strokeWidth="1.8" />
      <defs>
        <linearGradient id="espShield" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e2e8f0" />
          <stop offset="50%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#94a3b8" />
        </linearGradient>
      </defs>
      <text x="190" y="99" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#1e293b" fontFamily="Inter Variable, sans-serif">
        ESP-WROOM-32
      </text>
      <text x="190" y="114" textAnchor="middle" fontSize="7.6" fill="#334155" fontFamily="JetBrains Mono, monospace">
        240 MHz • Wi-Fi / BLE
      </text>
      <text x="190" y="128" textAnchor="middle" fontSize="7" fill="#475569" fontFamily="JetBrains Mono, monospace">
        {wifiOn ? (snap.wifi.connected ? `STA ${snap.wifi.ip}` : `AP ${snap.wifi.ip}`) : "3.3V LOGIC"}
      </text>
      {wifiOn && (
        <g stroke="#38bdf8" strokeWidth="1.8" fill="none" opacity="0.9">
          <path d="M270 30 Q282 40 270 50" />
          <path d="M277 24 Q295 40 277 56" />
        </g>
      )}
      {/* Left pin header */}
      {leftPins.map((lbl, i) => {
        const y = 28 + i * 17;
        const p = /^\d+$/.test(lbl) ? snap.pins[Number(lbl)] : null;
        const active = p && p.digital > 0;
        return (
          <g key={"l" + lbl}>
            <circle cx="80" cy={y} r="4.5" fill={active ? "#a78bfa" : "#d4af37"} stroke="#111827" strokeWidth="1" />
            <text x="90" y={y + 2.5} fontSize="7" fill="#cbd5e1" fontFamily="JetBrains Mono, monospace">
              {lbl}
            </text>
          </g>
        );
      })}
      {/* Right pin header */}
      {rightPins.map((lbl, i) => {
        const y = 28 + i * 17;
        const p = /^\d+$/.test(lbl) ? snap.pins[Number(lbl)] : null;
        const active = p && p.digital > 0;
        return (
          <g key={"r" + lbl}>
            <circle cx="300" cy={y} r="4.5" fill={active ? "#38bdf8" : "#d4af37"} stroke="#111827" strokeWidth="1" />
            <text x="290" y={y + 2.5} textAnchor="end" fontSize="7" fill="#cbd5e1" fontFamily="JetBrains Mono, monospace">
              {lbl}
            </text>
          </g>
        );
      })}
      {/* USB-UART chip & voltage regulator */}
      <rect x="166" y="176" width="48" height="32" rx="3" fill="#0f172a" stroke="#334155" strokeWidth="1.2" />
      <text x="190" y="195" textAnchor="middle" fontSize="6.5" fill="#94a3b8" fontFamily="JetBrains Mono, monospace">
        CP2102
      </text>
      {/* Status LEDs */}
      <rect x="134" y="182" width="10" height="6" rx="1.5" fill={snap.running ? "#ef4444" : "#450a0a"} />
      {snap.running && <circle cx="139" cy="185" r="8" fill="#ef4444" opacity="0.4" />}
      <text x="139" y="198" textAnchor="middle" fontSize="6" fill="#cbd5e1" fontFamily="JetBrains Mono, monospace">PWR</text>

      <rect x="236" y="182" width="10" height="6" rx="1.5" fill={blueLed > 0 ? "#38bdf8" : "#1e3a5f"} />
      {blueLed > 0 && <circle cx="241" cy="185" r="10" fill="#38bdf8" opacity={(blueLed / 255) * 0.6} />}
      <text x="241" y="198" textAnchor="middle" fontSize="6" fill="#cbd5e1" fontFamily="JetBrains Mono, monospace">IO2</text>

      {/* EN / Reset button */}
      <g
        role="button"
        tabIndex={0}
        aria-label="Reset ESP32 board"
        style={{ cursor: "pointer" }}
        onClick={() => onReset?.()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onReset?.();
          }
        }}
      >
        <rect x="128" y="216" width="22" height="18" rx="3" fill="#475569" />
        <circle cx="139" cy="225" r="5" fill="#e2e8f0" />
        <text x="139" y="244" textAnchor="middle" fontSize="6" fill="#94a3b8" fontFamily="JetBrains Mono, monospace">EN</text>
      </g>
      {/* BOOT button */}
      <rect x="230" y="216" width="22" height="18" rx="3" fill="#475569" />
      <circle cx="241" cy="225" r="5" fill="#e2e8f0" />
      <text x="241" y="244" textAnchor="middle" fontSize="6" fill="#94a3b8" fontFamily="JetBrains Mono, monospace">BOOT</text>

      {/* Micro-USB Port */}
      <rect x="166" y="232" width="48" height="28" rx="4" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.8" />
    </svg>
  );
}

const PICO_GPIO = [...Array.from({ length: 23 }, (_, n) => n), 26, 27, 28];
const UNO_DIGITAL_PINS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];
const UNO_PWM_PINS = new Set([3, 5, 6, 9, 10, 11]);
const UNO_ANALOG_PINS = ["A0", "A1", "A2", "A3", "A4", "A5"];
const ESP_OUTPUT_PINS = [
  2, 4, 5, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 23, 25, 26, 27, 32, 33,
];
const ESP_INPUT_PINS = [...ESP_OUTPUT_PINS, 34, 35, 36, 39];
const ESP_ANALOG_PINS = [32, 33, 34, 35, 36, 39];
const ESP_TOUCH_PINS = [4, 12, 13, 14, 15, 27, 32, 33];

const PART_TYPES = [
  { type: "led", label: "LED", espOnly: false, singletonNote: false },
  { type: "rgb", label: "RGB LED", espOnly: false, singletonNote: false },
  { type: "button", label: "Pushbutton", espOnly: false, singletonNote: false },
  { type: "pot", label: "Potentiometer", espOnly: false, singletonNote: false },
  { type: "servo", label: "Servo Motor", espOnly: false, singletonNote: false },
  { type: "buzzer", label: "Piezo Buzzer", espOnly: false, singletonNote: false },
  { type: "lcd", label: "LCD1602 I2C", espOnly: false, singletonNote: true },
  { type: "ultrasonic", label: "HC-SR04 Sensor", espOnly: false, singletonNote: true },
  { type: "dht22", label: "DHT22 Sensor", espOnly: false, singletonNote: true },
  { type: "touch", label: "Touch Sensor", espOnly: true, singletonNote: false },
];

const VALID_PART_TYPES = new Set(PART_TYPES.map((p) => p.type));
const COLOR_OPTIONS = ["red", "green", "yellow", "blue"];

function pinName(pin, isEsp32, isPico) {
  if (isPico) return "GP" + pin;
  if (String(pin).startsWith("A")) return String(pin);
  if (isEsp32) return `GPIO ${pin}`;
  return UNO_PWM_PINS.has(Number(pin)) ? `~D${pin}` : `D${pin}`;
}

function getPinOptions(type, isEsp32, isPico) {
  if (isPico) return type === "pot" ? [26, 27, 28] : PICO_GPIO;
  if (type === "pot") return isEsp32 ? ESP_ANALOG_PINS : UNO_ANALOG_PINS;
  if (type === "touch") return ESP_TOUCH_PINS;
  if (type === "button" || type === "dht22")
    return isEsp32 ? ESP_INPUT_PINS : UNO_DIGITAL_PINS;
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

function buildAutoLabel(part, isEsp32, isPico) {
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  if (part.type === "led")
    return `${cap(part.color || "red")} LED (${pinName(part.pin, isEsp32, isPico)})`;
  if (part.type === "rgb")
    return `RGB LED (${part.pins.map((p) => (isPico ? "GP" + p : isEsp32 ? p : `D${p}`)).join("/")})`;
  if (part.type === "button")
    return `Button (${pinName(part.pin, isEsp32, isPico)})`;
  if (part.type === "pot")
    return isPico
      ? "ADC Dial (GP" + part.pin + ")"
      : isEsp32
        ? `ADC Dial (GPIO ${part.pin})`
        : `Potentiometer (${part.pin})`;
  if (part.type === "servo")
    return `Servo (${pinName(part.pin, isEsp32, isPico)})`;
  if (part.type === "buzzer")
    return `Buzzer (${pinName(part.pin, isEsp32, isPico)})`;
  if (part.type === "lcd")
    return isPico
      ? "LCD1602 I2C (GP4/GP5)"
      : isEsp32
        ? "LCD1602 I2C (21/22)"
        : "LCD1602 I2C (A4/A5)";
  if (part.type === "ultrasonic")
    return `HC-SR04 (${part.trigPin}/${part.echoPin})`;
  if (part.type === "dht22")
    return `DHT22 (${pinName(part.pin, isEsp32, isPico)})`;
  if (part.type === "touch")
    return `Touch (${pinName(part.pin, isEsp32, isPico)})`;
  return "Component";
}

function loadSavedParts(key, fallback) {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || "null");
    if (
      Array.isArray(raw) &&
      raw.every((p) => p && typeof p.id === "string" && VALID_PART_TYPES.has(p.type))
    ) {
      return raw;
    }
  } catch {}
  return Array.isArray(fallback) ? fallback : [];
}

function PartCard({
  part,
  snap,
  runtime,
  board = "uno",
  onRemove,
  onEdit,
}) {
  const isEsp32 = board === "esp32";
  const isPico = board === "pico";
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
              next.label = buildAutoLabel(next, isEsp32, isPico);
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
        part.type !== "lcd" && (
          <label>
            Pin
            <select
              value={String(part.pin)}
              aria-label={`${part.label} pin`}
              onChange={(e) => {
                const val = e.target.value;
                const pin = /^A\d$/.test(val) ? val : Number(val);
                const next = { ...part, pin };
                next.label = buildAutoLabel(next, isEsp32, isPico);
                onEdit?.(next);
              }}
            >
              {isPico && part.pin === 25 && (
                <option value="25">GP25 (onboard)</option>
              )}
              {getPinOptions(part.type, isEsp32, isPico).map((p) => (
                <option key={p} value={String(p)}>
                  {pinName(p, isEsp32, isPico)}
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
                next.label = buildAutoLabel(next, isEsp32, isPico);
                onEdit?.(next);
              }}
            >
              {(isPico
                ? PICO_GPIO
                : isEsp32
                  ? ESP_OUTPUT_PINS
                  : UNO_DIGITAL_PINS
              ).map((p) => (
                <option key={p} value={String(p)}>
                  {pinName(p, isEsp32, isPico)}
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
                next.label = buildAutoLabel(next, isEsp32, isPico);
                onEdit?.(next);
              }}
            >
              {(isPico
                ? PICO_GPIO
                : isEsp32
                  ? ESP_INPUT_PINS
                  : UNO_DIGITAL_PINS
              ).map((p) => (
                <option key={p} value={String(p)}>
                  {pinName(p, isEsp32, isPico)}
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
                next.label = buildAutoLabel(next, isEsp32, isPico);
                onEdit?.(next);
              }}
            >
              {(isPico
                ? PICO_GPIO
                : isEsp32
                  ? ESP_OUTPUT_PINS
                  : UNO_DIGITAL_PINS
              ).map((p) => (
                <option key={p} value={String(p)}>
                  {pinName(p, isEsp32, isPico)}
                </option>
              ))}
            </select>
          </label>
        ))}
    </div>
  ) : null;

  const wrap = (inner, extraClass = "") => (
    <div className={"ardPart " + extraClass + (editing ? " isEditing" : "")}>
      {actions}
      <div className="ardPartMain">{inner}</div>
      {editRow}
    </div>
  );

  if (part.type === "led") {
    const val = snap.pins[part.pin]?.pwm ?? 0;
    const [base, bright] = ledColors[part.color] || ledColors.red;
    const op = val / 255;
    return wrap(
      <>
        <span className="ardWireDot" style={{ background: base }} />
        <svg viewBox="0 0 60 66" className="ardSvg" aria-hidden="true">
          {op > 0.02 && (
            <circle cx="30" cy="24" r={16 + op * 10} fill={base} opacity={op * 0.52} />
          )}
          <path d="M18 36 V22 A12 12 0 0 1 42 22 V36 Z" fill={op > 0.05 ? bright : base} opacity={0.35 + op * 0.65} stroke={base} strokeWidth="2" />
          <rect x="14" y="36" width="32" height="6" rx="2" fill={base} opacity={0.6 + op * 0.4} />
          <rect x="22" y="42" width="3" height="20" fill="#cbd5e1" />
          <rect x="35" y="42" width="3" height="16" fill="#94a3b8" />
        </svg>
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
    const lum = Math.max(r, g, b) / 255;
    const col = `rgb(${r},${g},${b})`;
    return wrap(
      <>
        <span className="ardWireDot" style={{ background: lum > 0.05 ? col : "#64748b" }} />
        <svg viewBox="0 0 64 66" className="ardSvg" aria-hidden="true">
          {lum > 0.05 && <circle cx="32" cy="24" r={16 + lum * 10} fill={col} opacity={lum * 0.55} />}
          <path d="M20 36 V22 A12 12 0 0 1 44 22 V36 Z" fill={lum > 0.05 ? col : "#334155"} stroke="#e2e8f0" strokeWidth="1.5" />
          <rect x="16" y="36" width="32" height="6" rx="2" fill="#475569" />
          <rect x="19" y="42" width="2.5" height="18" fill="#f87171" />
          <rect x="27" y="42" width="2.5" height="20" fill="#4ade80" />
          <rect x="35" y="42" width="2.5" height="18" fill="#60a5fa" />
          <rect x="43" y="42" width="2.5" height="16" fill="#94a3b8" />
        </svg>
        <div className="ardPartMeta">
          <b>{part.label}</b>
          <small>RGB({r}, {g}, {b})</small>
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
          onPointerLeave={() => pressed && runtime.current?.setButton(part.pin, false)}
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
    const maxVal = isEsp32 || isPico ? 4095 : 1023;
    const refV = isEsp32 || isPico ? 3.3 : 5;
    const val = snap.analog[part.pin] ?? part.value ?? Math.round(maxVal / 2);
    const deg = -135 + (val / maxVal) * 270;
    const volts = ((val * refV) / maxVal).toFixed(2);
    return wrap(
      <>
        <svg viewBox="0 0 60 60" className="ardSvg" aria-hidden="true">
          <rect x="8" y="8" width="44" height="44" rx="8" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="1.5" />
          <circle cx="30" cy="30" r="16" fill="#0f172a" stroke="#cbd5e1" strokeWidth="2" />
          <g transform={`rotate(${deg} 30 30)`}>
            <line x1="30" y1="30" x2="30" y2="16" stroke="#ff922b" strokeWidth="4" strokeLinecap="round" />
          </g>
        </svg>
        <div className="ardPartMeta">
          <b>{part.label}</b>
          <input
            type="range"
            min="0"
            max={maxVal}
            value={val}
            aria-label={part.label}
            onChange={(e) => runtime.current?.setAnalog(part.pin, Number(e.target.value))}
          />
          <small>{val} / {maxVal} · {volts} V</small>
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
          onChange={(e) => runtime.current?.setTouch(part.pin, Number(e.target.value))}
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
        <svg viewBox="0 0 92 70" className="ardSvgWide" aria-hidden="true">
          <rect x="8" y="28" width="76" height="32" rx="4" fill="#2563eb" stroke="#1e40af" strokeWidth="2" />
          <rect x="2" y="34" width="88" height="7" rx="2" fill="#3b82f6" />
          <circle cx="58" cy="30" r="10" fill="#1d4ed8" />
          <g transform={`rotate(${angle - 90} 58 30)`}>
            <rect x="52" y="6" width="12" height="28" rx="6" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.5" />
            <circle cx="58" cy="30" r="4" fill="#475569" />
          </g>
        </svg>
        <div className="ardPartMeta">
          <b>{part.label}</b>
          <small>{angle}°</small>
        </div>
      </>,
    );
  }
  if (part.type === "buzzer") {
    const active = snap.tone?.active;
    return wrap(
      <>
        <svg viewBox="0 0 64 64" className="ardSvg" aria-hidden="true">
          {active && (
            <>
              <circle cx="32" cy="32" r="26" fill="none" stroke="#a78bfa" strokeWidth="2" opacity="0.7" />
              <circle cx="32" cy="32" r="30" fill="none" stroke="#c4b5fd" strokeWidth="1.5" opacity="0.4" />
            </>
          )}
          <circle cx="32" cy="32" r="20" fill="#18181b" stroke="#52525b" strokeWidth="2" />
          <circle cx="32" cy="32" r="7" fill="#d4d4d8" />
          <circle cx="32" cy="32" r="3" fill="#27272a" />
        </svg>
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
      <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: "8px" }}>
        <div className={"ardLcd " + (lit ? "lit" : "")} aria-label="16x2 I2C LCD">
          <div className="ardLcdRow">{rows[0]}</div>
          <div className="ardLcdRow">{rows[1]}</div>
        </div>
        <div className="ardPartMeta">
          <b>{part.label}</b>
          <small>
            {isPico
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
        <svg viewBox="0 0 92 52" className="ardSvgWide" aria-hidden="true">
          <rect x="4" y="6" width="84" height="40" rx="5" fill="#1d4ed8" stroke="#60a5fa" strokeWidth="1.5" />
          <circle cx="24" cy="26" r="14" fill="#e2e8f0" stroke="#64748b" strokeWidth="2" />
          <circle cx="24" cy="26" r="8" fill="#334155" />
          <circle cx="68" cy="26" r="14" fill="#e2e8f0" stroke="#64748b" strokeWidth="2" />
          <circle cx="68" cy="26" r="8" fill="#334155" />
        </svg>
        <div className="ardPartMeta">
          <b>{part.label}</b>
          <input
            type="range"
            min="2"
            max="400"
            value={dist}
            aria-label={part.label}
            onChange={(e) => runtime.current?.setSensor("distance", Number(e.target.value))}
          />
          <small>{dist} cm</small>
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
            onChange={(e) => runtime.current?.setSensor("temp", Number(e.target.value))}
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
            onChange={(e) => runtime.current?.setSensor("humidity", Number(e.target.value))}
          />
          <small>{h}%</small>
        </label>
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
    { type: "led", id: "led_r", pin: 10, color: "red", label: "Red LED (~D10)" },
    { type: "led", id: "led_g", pin: 8, color: "green", label: "Green LED (D8)" },
    { type: "button", id: "btn1", pin: 2, color: "blue", label: "Button (D2)" },
    { type: "pot", id: "pot1", pin: "A0", label: "Potentiometer (A0)", value: 512 },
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
    { type: "led", id: "led_b", pin: 2, color: "blue", label: "Onboard LED (GPIO 2)" },
    { type: "led", id: "led_g", pin: 25, color: "green", label: "Green LED (GPIO 25)" },
    { type: "button", id: "btn1", pin: 15, color: "blue", label: "Button (GPIO 15)" },
    { type: "pot", id: "pot1", pin: 34, label: "ADC1 Dial (GPIO 34)", value: 2048 },
    { type: "touch", id: "tch1", pin: 4, label: "Touch T0 (GPIO 4)", value: 68 },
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

export default function ArduinoLab({
  lesson,
  board = "uno",
  onCodeChange,
}) {
  const isEsp32 = board === "esp32";
  const isPico = board === "pico";
  const activeLesson =
    lesson ??
    (isPico
      ? picoLessons[12]
      : isEsp32
        ? esp32PlaygroundLesson
        : playgroundLesson);
  const storageKey = isPico
    ? lesson
      ? "pico_code_" + lesson.id
      : "pico_playground"
    : activeLesson.id === "playground" || activeLesson.id === "esp32-playground"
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
    loadSavedParts(partsKey, activeLesson.parts || []),
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [draftType, setDraftType] = useState("led");
  const [draftPin, setDraftPin] = useState(() =>
    String(
      pickFreePin(
        getPinOptions("led", isEsp32, isPico),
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
      isPico
        ? buildPicoWokwiDiagram(withParts)
        : isEsp32
          ? buildEsp32WokwiDiagram(withParts)
          : buildWokwiDiagram(withParts),
      null,
      2,
    );
  }, [activeLesson, isPico, isEsp32, parts]);

  const [snap, setSnap] = useState(() => {
    const temp = createArduinoRuntime({ board, initialParts: parts });
    return temp.snapshot();
  });

  function persistParts(nextParts) {
    setParts(nextParts);
    try {
      localStorage.setItem(partsKey, JSON.stringify(nextParts));
    } catch {}
    if (!runtime.current || !snap.running) {
      const temp = createArduinoRuntime({ board, initialParts: nextParts });
      setSnap(temp.snapshot());
    }
  }

  function selectDraftType(nextType) {
    setDraftType(nextType);
    const used = collectUsedPins(parts);
    if (isPico && parts.some((p) => p.type === "lcd")) {
      used.add("4");
      used.add("5");
    }
    const opts = getPinOptions(nextType, isEsp32, isPico);
    const p1 = pickFreePin(opts, used, opts[0]);
    setDraftPin(String(p1));
    if (nextType === "ultrasonic") {
      const echoOpts = isPico
        ? PICO_GPIO
        : isEsp32
          ? ESP_INPUT_PINS
          : UNO_DIGITAL_PINS;
      const used2 = new Set(used);
      used2.add(String(p1));
      setDraftPin2(String(pickFreePin(echoOpts, used2, isEsp32 ? 18 : 10)));
    }
    if (nextType === "rgb") {
      setDraftRgb(
        isPico
          ? PICO_GPIO.filter((pin) => !used.has(String(pin)))
              .slice(0, 3)
              .map(String)
          : isEsp32
            ? ["25", "26", "27"]
            : ["11", "10", "9"],
      );
    }
    if (nextType === "button" || nextType === "led") {
      setDraftColor(isEsp32 ? "blue" : "red");
    }
    setDraftLabel("");
  }

  const hardwarePins = isPico ? collectUsedPins(parts) : null;
  if (isPico && parts.some((part) => part.type === "lcd")) {
    hardwarePins.add("4");
    hardwarePins.add("5");
  }
  const selectedPins =
    draftType === "lcd"
      ? ["4", "5"]
      : draftType === "ultrasonic"
        ? [draftPin, draftPin2]
        : draftType === "rgb"
          ? draftRgb
          : [draftPin];
  const picoConflict =
    isPico &&
    (selectedPins.some((pin) => hardwarePins.has(pin)) ||
      new Set(selectedPins).size !== selectedPins.length ||
      (draftType === "rgb" && selectedPins.length !== 3));
  function handleAddPart(e) {
    e.preventDefault();
    if (picoConflict) return;
    const id = `${draftType}_${Date.now().toString(36).slice(-4)}_${parts.length + 1}`;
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
        value: isEsp32 || isPico ? 2048 : 512,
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
    }
    if (!nextPart) return;
    nextPart.label =
      draftLabel.trim() || buildAutoLabel(nextPart, isEsp32, isPico);
    const nextParts = [...parts, nextPart];
    persistParts(nextParts);
    if (runtime.current && snap.running) {
      if (nextPart.type === "pot")
        runtime.current.setAnalog(nextPart.pin, nextPart.value);
      if (nextPart.type === "touch")
        runtime.current.setTouch(nextPart.pin, nextPart.value);
    }
    setPickerOpen(false);
    setDraftLabel("");
  }

  function handleRemovePart(partId) {
    persistParts(parts.filter((p) => p.id !== partId));
  }

  function handleEditPart(updated) {
    persistParts(parts.map((p) => (p.id === updated.id ? updated : p)));
  }

  function stopAudio() {
    try {
      osc.current?.stop();
    } catch {}
    osc.current = null;
  }
  function playTone(freq, on) {
    stopAudio();
    if (!on || muted || typeof AudioContext === "undefined") return;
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
      runtime.current?.stop();
      stopAudio();
    };
  }, []);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [serial]);

  useEffect(() => {
    runtime.current?.setSpeed(speed);
  }, [speed]);

  useEffect(() => {
    if (muted) stopAudio();
  }, [muted]);

  function startSim() {
    runtime.current?.stop();
    setError("");
    setSerial([]);
    const rt = createArduinoRuntime({
      board,
      initialParts: parts,
      speed,
      onState: (s) => setSnap(s),
      onSerial: (line) => setSerial((prev) => [...prev.slice(-149), line]),
      onTone: isPico ? undefined : (f, active) => playTone(f, active),
    });
    runtime.current = rt;
    rt.start(code).catch((e) => {
      setError(e?.message || String(e));
    });
  }
  function stopSim() {
    runtime.current?.stop();
    stopAudio();
  }
  function resetSketch() {
    stopSim();
    setCode(activeLesson.code);
    onCodeChange?.(activeLesson.code);
    setSerial([]);
    setError("");
    const defaults = Array.isArray(activeLesson.parts) ? activeLesson.parts : [];
    setParts(defaults);
    setPickerOpen(false);
    try {
      localStorage.removeItem(storageKey);
      localStorage.removeItem(partsKey);
    } catch {}
    const temp = createArduinoRuntime({ board, initialParts: defaults });
    setSnap(temp.snapshot());
  }
  function sendSerial(e) {
    e.preventDefault();
    if (!txText) return;
    runtime.current?.sendSerial(txText);
    setSerial((prev) => [...prev.slice(-149), "> " + txText]);
    setTxText("");
  }

  function restartBoard() {
    if (snap.running) {
      stopSim();
      setTimeout(startSim, 60);
    } else {
      startSim();
    }
  }

  const activePins = Object.entries(snap.pins).filter(
    ([k, p]) =>
      p.mode !== "INPUT" ||
      p.digital > 0 ||
      p.pressed ||
      Number(k) === (isPico ? 25 : isEsp32 ? 2 : 13),
  );

  return (
    <section
      className="wokwi"
      aria-label={
        isPico
          ? "Raspberry Pi Pico Simulator"
          : isEsp32
            ? "ESP32 DevKit V1 Simulator"
            : "Arduino Uno R3 Simulator"
      }
    >
      <div className="wokwiBar">
        <div className="wokwiTabs" role="group" aria-label="Simulator files">
          <button
            type="button"
            aria-pressed={editorTab === "sketch"}
            onClick={() => setEditorTab("sketch")}
          >
            <FileCode2 aria-hidden="true" />
            sketch.ino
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
        <label className="wokwiSpeed">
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
            className="wokwiIcon"
            title={muted ? "Unmute buzzer audio" : "Mute buzzer audio"}
            aria-label={muted ? "Unmute buzzer audio" : "Mute buzzer audio"}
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
          className="wokwiIcon"
          title="Reset sketch"
          aria-label="Reset sketch"
          onClick={resetSketch}
        >
          <RotateCcw aria-hidden="true" />
        </button>
        <button
          type="button"
          className="wokwiIcon"
          title={editorTab === "sketch" ? "Copy sketch" : "Copy diagram.json"}
          aria-label={editorTab === "sketch" ? "Copy sketch" : "Copy diagram.json"}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(editorTab === "sketch" ? code : diagramJson);
              setCopied(true);
              setTimeout(() => setCopied(false), 1400);
            } catch {}
          }}
        >
          {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        </button>
        {snap.running ? (
          <button type="button" className="wokwiStop" onClick={stopSim}>
            <Square aria-hidden="true" fill="currentColor" />
            Stop
          </button>
        ) : (
          <button type="button" className="wokwiPlay" onClick={startSim}>
            <Play aria-hidden="true" fill="currentColor" />
            Start
          </button>
        )}
      </div>

      <div className="wokwiGrid">
        {/* Left: Code + Serial Monitor */}
        <div className="wokwiLeft">
          {editorTab === "sketch" ? (
            <div className="source wokwiEditor">
              <pre ref={numRef} aria-hidden="true">
                {code
                  .split("\n")
                  .map((_, i) => i + 1)
                  .join("\n")}
              </pre>
              <pre ref={preRef} aria-hidden="true">
                {highlightArduino(code + "\n")}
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
                      const next = code.slice(0, s) + insert + code.slice(end);
                      setCode(next);
                      onCodeChange?.(next);
                      try {
                        localStorage.setItem(storageKey, next);
                      } catch {}
                      requestAnimationFrame(() => {
                        el.selectionStart = el.selectionEnd = s + insert.length;
                      });
                    }
                  }
                }}
                onChange={(e) => {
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
            <pre className="wokwiDiagram">{diagramJson}</pre>
          )}
          {error && (
            <div className="wokwiError" role="alert">
              {error}
            </div>
          )}
          <div className="wokwiSerial">
            <div className="wokwiSerialHead">
              <span>
                Serial Monitor · {isPico || isEsp32 ? "115200" : "9600"} baud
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

        {/* Right: Wokwi-style Circuit Canvas */}
        <div className="wokwiCanvas">
          <div className="wokwiCanvasTop">
            <span className={"wokwiStatus " + (snap.running ? "on" : "")}>
              <i />
              {isPico
                ? snap.running
                  ? "Running · RP2040"
                  : "Ready · Pi Pico"
                : snap.running
                  ? isEsp32
                    ? "Simulating · 240 MHz"
                    : "Simulating · 16 MHz"
                  : isEsp32
                    ? "Ready · ESP32 DevKit V1"
                    : "Ready · Uno R3"}
            </span>
            <div className="wokwiCanvasActions">
              <button
                type="button"
                className="wokwiAddBtn"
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
                {pickerOpen ? "Close" : "Add part"}
              </button>
              <a
                href={
                  isPico
                    ? "https://wokwi.com/projects/new/pi-pico"
                    : isEsp32
                      ? "https://wokwi.com/projects/new/esp32"
                      : "https://wokwi.com/projects/new/arduino-uno"
                }
                target="_blank"
                rel="noopener noreferrer"
                className="wokwiExt"
              >
                Open in Wokwi <ExternalLink aria-hidden="true" />
              </a>
            </div>
          </div>
          {pickerOpen && (
            <form
              className="wokwiPicker"
              aria-label="Add component to board"
              onSubmit={handleAddPart}
            >
              <div className="wokwiPickerTypes" role="group" aria-label="Component type">
                {PART_TYPES.filter((pt) => !pt.espOnly || isEsp32).map((pt) => (
                  <button
                    key={pt.type}
                    type="button"
                    aria-pressed={draftType === pt.type}
                    onClick={() => selectDraftType(pt.type)}
                  >
                    {pt.label}
                  </button>
                ))}
              </div>
              <div className="wokwiPickerFields">
                {draftType !== "rgb" &&
                  draftType !== "ultrasonic" &&
                  draftType !== "lcd" && (
                    <label>
                      Pin
                      <select
                        value={draftPin}
                        aria-label="Component pin"
                        onChange={(e) => setDraftPin(e.target.value)}
                      >
                        {getPinOptions(draftType, isEsp32, isPico).map((p) => (
                          <option key={p} value={String(p)}>
                            {pinName(p, isEsp32, isPico)}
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
                        {(isPico
                          ? PICO_GPIO
                          : isEsp32
                            ? ESP_OUTPUT_PINS
                            : UNO_DIGITAL_PINS
                        ).map((p) => (
                          <option key={p} value={String(p)}>
                            {pinName(p, isEsp32, isPico)}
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
                        {(isPico
                          ? PICO_GPIO
                          : isEsp32
                            ? ESP_INPUT_PINS
                            : UNO_DIGITAL_PINS
                        ).map((p) => (
                          <option key={p} value={String(p)}>
                            {pinName(p, isEsp32, isPico)}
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
                        {(isPico
                          ? PICO_GPIO
                          : isEsp32
                            ? ESP_OUTPUT_PINS
                            : UNO_DIGITAL_PINS
                        ).map((p) => (
                          <option key={p} value={String(p)}>
                            {pinName(p, isEsp32, isPico)}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                <label className="wokwiPickerLabel">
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
                  disabled={picoConflict}
                  className="wokwiPickerSubmit"
                >
                  <Plus aria-hidden="true" />
                  Add to board
                </button>
              </div>
              {picoConflict && (
                <small className="wokwiPickerHint" role="status">
                  Choose a different unused GP pin for each connection.
                </small>
              )}
              {draftType === "lcd" && (
                <small className="wokwiPickerHint">
                  Fixed I2C pins:{" "}
                  {isPico
                    ? "SDA=GP4, SCL=GP5"
                    : isEsp32
                      ? "SDA=GPIO 21, SCL=GPIO 22"
                      : "SDA=A4, SCL=A5"}{" "}
                  · address 0x27. Simulator shares one LCD screen.
                </small>
              )}
              {(draftType === "ultrasonic" || draftType === "dht22") &&
                parts.some((p) => p.type === draftType) && (
                  <small className="wokwiPickerHint">
                    Note: the simulator shares one live{" "}
                    {draftType === "ultrasonic"
                      ? "distance reading"
                      : "temperature/humidity reading"}{" "}
                    for all {draftType === "ultrasonic" ? "HC-SR04" : "DHT22"}{" "}
                    cards.
                  </small>
                )}
            </form>
          )}
          <div className="wokwiBoardWrap">
            {isPico ? (
              <PicoBoard snap={snap} parts={parts} onReset={restartBoard} />
            ) : isEsp32 ? (
              <Esp32Board snap={snap} onReset={restartBoard} />
            ) : (
              <UnoBoard snap={snap} onReset={restartBoard} />
            )}
          </div>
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
              No external parts wired yet. Click <b>+ Add part</b> to wire LEDs,
              buttons, sensors, motors, or an LCD like Wokwi.
            </div>
          )}
          <div className="wokwiPins">
            <Cpu aria-hidden="true" />
            {activePins.slice(0, 12).map(([pin, state]) => (
              <span key={pin} className={state.digital > 0 ? "hi" : ""}>
                {isPico ? "GP" : isEsp32 ? "IO" : "D"}
                {pin}:{" "}
                {state.isPwm ? `${state.pwm}` : state.digital ? "HIGH" : "LOW"}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
