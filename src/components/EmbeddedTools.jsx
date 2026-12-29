import React, { useState } from "react";
import { word16, divider } from "../data/embedded.js";

const hex = (n, width = 2) => n.toString(16).padStart(width, "0").toUpperCase();
export function ByteLab() {
  const [value, set] = useState(4660);
  const [editing, edit] = useState(null);
  const high = value >> 8,
    low = value & 255;
  return (
    <section className="notesCard electronicsLab">
      <h2>Inspect a 16-bit word</h2>
      <p>Enter a value in any field. Try 4660, then swap the bytes.</p>
      <div>
        {[
          [10, "Decimal", String(value)],
          [16, "Hex", hex(value, 4)],
          [2, "Binary", value.toString(2).padStart(16, "0")],
        ].map(([base, name, formatted]) => (
          <label key={base}>
            {name}
            <input
              value={editing?.base === base ? editing.text : formatted}
              inputMode={base === 16 ? "text" : "numeric"}
              spellCheck={false}
              aria-invalid={editing?.base === base && editing.invalid}
              onChange={(e) => {
                const text = e.target.value;
                const next = word16(text, base);
                edit({ text, base, invalid: next === null });
                if (next !== null) set(next);
              }}
              onBlur={() => {
                if (!editing?.invalid) edit(null);
              }}
            />
          </label>
        ))}
      </div>
      <output>
        {editing?.invalid
          ? "Enter a complete unsigned word (0–65535) using digits for this base. Other fields retain the last valid word."
          : "High byte 0x" +
            hex(high) +
            " · Low byte 0x" +
            hex(low) +
            " · Little-endian order " +
            hex(low) +
            " " +
            hex(high)}
      </output>
      <button
        type="button"
        disabled={editing?.invalid}
        onClick={() => {
          edit(null);
          set((low << 8) | high);
        }}
      >
        Swap bytes
      </button>
      <p>
        Mask with 0xFF to isolate the low byte. Swapping moves each byte to the
        opposite place value. The same pair 12 34 in hex can mean 4660 or 13330
        depending on which byte comes first.
      </p>
    </section>
  );
}

export function DividerLab() {
  const [values, set] = useState(["3", "1000", "1000"]);
  const [grounded, connect] = useState(true);
  const result = divider(...values, grounded);
  return (
    <section className="notesCard electronicsLab">
      <h2>DC voltage divider</h2>
      <p>
        Connect a source through R1 to the output, then through R2 to the supply
        return. Predict the voltage if R2 doubles.
      </p>
      <div>
        {["Supply (V)", "R1 (Ω)", "R2 (Ω)"].map((name, i) => (
          <label key={name}>
            {name}
            <input
              inputMode="decimal"
              value={values[i]}
              onChange={(e) =>
                set(values.map((v, j) => (j === i ? e.target.value : v)))
              }
            />
          </label>
        ))}
      </div>
      <label>
        <input
          type="checkbox"
          checked={grounded}
          onChange={(e) => connect(e.target.checked)}
        />{" "}
        Connect common ground
      </label>
      <output>
        {result.error ||
          "Output " +
            Number(result.voltage.toPrecision(5)) +
            " V · Current " +
            Number(result.milliamps.toPrecision(5)) +
            " mA"}
      </output>
      <p>
        Vout = supply × R2 / (R1 + R2). This ideal DC model assumes no output
        load and a shared reference. It excludes switching, ADC loading and
        transient effects.
      </p>
    </section>
  );
}
