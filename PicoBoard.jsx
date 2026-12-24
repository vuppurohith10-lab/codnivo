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
            (used.has(gp) ? "Connected · " : "") +
            (description[pin] ??
              (gp >= 26
                ? "ADC" + (gp - 26) + " · " + snap.analog[gp] + "/4095"
                : snap.pins[gp].mode +
                  " · " +
                  (snap.pins[gp].digital ? "HIGH" : "LOW")))
          : "Select a physical pin to see its role and live state."}
      </small>
    </div>
  );
}
