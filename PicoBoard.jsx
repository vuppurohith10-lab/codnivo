import React, { useState } from "react";

// USB at the top. The left header counts down, the right header counts up.
export const picoHeader = [
  "GP0",
  "GP1",
  "GND",
  "GP2",
  "GP3",
  "GP4",
  "GP5",
  "GND",
  "GP6",
  "GP7",
  "GP8",
  "GP9",
  "GND",
  "GP10",
  "GP11",
  "GP12",
  "GP13",
  "GND",
  "GP14",
  "GP15",
  "GP16",
  "GP17",
  "GND",
  "GP18",
  "GP19",
  "GP20",
  "GP21",
  "GND",
  "GP22",
  "RUN",
  "GP26",
  "GP27",
  "AGND",
  "GP28",
  "ADC_VREF",
  "3V3",
  "3V3_EN",
  "GND",
  "VSYS",
  "VBUS",
];
export default function PicoBoard({ snap, parts, onReset }) {
  const [selected, select] = useState(null);
  const used = new Set(
    parts
      .flatMap((p) =>
        p.type === "lcd" ? [4, 5] : (p.pins ?? [p.pin, p.trigPin, p.echoPin]),
      )
      .filter(Number.isInteger),
  );
  const led = !!snap.pins[25].digital;
  const pin = selected === null ? null : picoHeader[selected];
  const gp = pin?.startsWith("GP") ? Number(pin.slice(2)) : null;
  const description = {
    GND: "Ground return",
    AGND: "Analog ground",
    RUN: "Reset input",
    ADC_VREF: "ADC reference",
    "3V3": "Regulated 3.3 V output",
    "3V3_EN": "Regulator enable",
    VSYS: "System supply",
    VBUS: "USB 5 V supply",
  };
  return (
    <div className="picoMap">
      <svg
        className="picoBoard"
        viewBox="0 0 360 384"
        role="img"
        aria-label={
          "Raspberry Pi Pico, USB at top. Onboard GP25 LED " +
          (led ? "on" : "off")
        }
      >
        <defs>
          <linearGradient id="picoPCB" x2="1" y2="1">
            <stop stopColor="#149773" />
            <stop offset="1" stopColor="#005949" />
          </linearGradient>
          <linearGradient id="picoMetal">
            <stop stopColor="#90a1b0" />
            <stop offset=".45" stopColor="#fafbff" />
            <stop offset="1" stopColor="#758696" />
          </linearGradient>
        </defs>
        <rect x="109" y="15" width="142" height="360" rx="8" fill="#00332e" />
        <rect
          x="109"
          y="12"
          width="142"
          height="360"
          rx="8"
          fill="url(#picoPCB)"
          stroke="#60d6a4"
        />
        <g stroke="#8df2c0" strokeWidth=".9" opacity=".34" fill="none">
          {Array.from({ length: 14 }, (_, i) => (
            <path
              key={i}
              d={`M122 ${68 + i * 18} h${6 + (i % 4) * 3} L${152 + (i % 4) * 3} ${159 + i * 5} M238 ${68 + i * 18} h-${6 + (i % 4) * 3} L${208 - (i % 4) * 3} ${159 + i * 5}`}
            />
          ))}
        </g>
        {[133, 227].flatMap((x) =>
          [25, 359].map((y) => (
            <circle
              key={x + "-" + y}
              cx={x}
              cy={y}
              r="6"
              fill="#10222b"
              stroke="#c4dbcd"
              strokeWidth="2"
            />
          )),
        )}
        <rect
          x="155"
          y="4"
          width="50"
          height="45"
          rx="5"
          fill="url(#picoMetal)"
          stroke="#737d88"
        />
        <rect x="161" y="8" width="38" height="7" rx="2" fill="#27323d" />
        <rect
          x="167"
          y="64"
          width="26"
          height="23"
          rx="4"
          fill="#435354"
          stroke="#cbd5e1"
        />
        <circle cx="180" cy="75" r="8" fill="#fff7dc" />
        <g fontFamily="monospace" textAnchor="middle" fill="#e7fff4">
          <text x="180" y="100" fontSize="10">
            BOOTSEL
          </text>
          <rect
            x="133"
            y="42"
            width="13"
            height="7"
            rx="1"
            fill={led ? "#b5ff66" : "#234236"}
            stroke="#baccad"
            style={{ filter: led ? "drop-shadow(0 0 5px #93ff33)" : "none" }}
          />
          <text x="140" y="61" fontSize="9">
            GP25
          </text>
          <rect x="162" y="116" width="36" height="21" rx="2" fill="#131f23" />
          <rect
            x="144"
            y="159"
            width="72"
            height="72"
            rx="3"
            fill="#17232a"
            stroke="#bcc2bf"
            strokeWidth="4"
            strokeDasharray="2 3"
          />
          <circle cx="151" cy="166" r="2.2" fill="#718681" />
          <text x="180" y="193" fontSize="13">
            RP2040
          </text>
          <text x="180" y="207" fontSize="9">
            ARM
          </text>
          <rect
            x="167"
            y="250"
            width="26"
            height="19"
            rx="4"
            fill="url(#picoMetal)"
          />
          <text x="180" y="305" fontSize="13">
            Raspberry
          </text>
          <text x="180" y="324" fontSize="15" fontWeight="700">
            Pi Pico
          </text>
          <text x="180" y="353" fontSize="9">
            DEBUG
          </text>
          {[166, 180, 194].map((x) => (
            <circle
              key={x}
              cx={x}
              cy="364"
              r="4"
              fill="#11252a"
              stroke="#e9c981"
              strokeWidth="2"
            />
          ))}
        </g>
        {picoHeader.map((name, i) => {
          const left = i < 20,
            y = 21 + (left ? i : 39 - i) * 18,
            x = left ? 117 : 243;
          const n = name.startsWith("GP") ? Number(name.slice(2)) : null;
          const live = snap.pins[n]?.digital;
          const color =
            i === selected
              ? "#ffb65e"
              : live
                ? "#baf572"
                : used.has(n)
                  ? "#5de7d0"
                  : "#b8c6da";
          return (
            <g key={i} onClick={() => select(i)} style={{ cursor: "pointer" }}>
              <rect
                x={left ? 2 : 234}
                y={y - 8}
                width="124"
                height="16"
                rx="4"
                fill={selected === i ? "#ffffff20" : "transparent"}
              />
              <text
                x={left ? 105 : 255}
                y={y + 4}
                textAnchor={left ? "end" : "start"}
                fontFamily="monospace"
                fontSize="12"
                fill={color}
              >
                {left ? i + 1 + "  " + name : name + "  " + (i + 1)}
              </text>
              <circle
                cx={x}
                cy={y}
                r="5"
                fill={live ? color : "#102832"}
                stroke={color}
                strokeWidth="2"
              />
            </g>
          );
        })}
      </svg>
      <div className="picoControls">
        <select
          aria-label="Inspect Pico pin"
          value={selected ?? ""}
          onChange={(e) =>
            select(e.target.value === "" ? null : Number(e.target.value))
          }
        >
          <option value="">Inspect a pin</option>
          {picoHeader.map((name, i) => (
            <option key={i} value={i}>
              {i + 1} · {name}
            </option>
          ))}
        </select>
        <button type="button" onClick={onReset}>
          Restart board
        </button>
      </div>
      <small>
        {pin
          ? "Pin " +
            (selected + 1) +
            " · " +
            pin +
            " · " +
            (description[pin] ??
              (gp >= 26
                ? "ADC" + (gp - 26) + " · " + snap.analog[gp] + "/4095"
                : snap.pins[gp].mode +
                  " · " +
                  (snap.pins[gp].digital ? "HIGH" : "LOW")))
          : "Select a pin to see its role. Teal marks lab connections."}
      </small>
    </div>
  );
}
