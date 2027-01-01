// SPDX-License-Identifier: AGPL-3.0-only
import { createArduinoRuntime } from "../simulators/hardware/arduino-sim.js";
import { buildSandboxProject } from "./project-builder.js";
import { restoreSpec } from "./project-revisions.js";

function testPlan(seed) {
  const { parts, values } = seed.blueprint;
  const has = (id) => parts.includes(id);
  const pin = (type) => seed.parts.find((p) => p.type === type)?.pin;
  const pair = (a, b) => parts.length === 2 && has(a) && has(b);
  const max = seed.board === "uno" ? 1023 : 4095;
  const led = (state) =>
    state.pins[pin("led")].digital ? "LED on" : "LED off";
  if (pair("button", "led"))
    return {
      label: "button → LED",
      steps: [true, false, true].map((pressed) => ({
        input: pressed ? "Pressed" : "Released",
        drive: (rt) => rt.setButton(pin("button"), pressed),
        expected: pressed ? "LED on" : "LED off",
        read: led,
      })),
    };
  if (pair("ldr", "led"))
    return {
      label: "light → LED",
      steps: [0, max, Math.floor(max / 2)].map((value) => ({
        input: "LDR " + value,
        drive: (rt) => rt.setAnalog(pin("ldr"), value),
        expected: value < Math.round(max / 2) ? "LED on" : "LED off",
        read: led,
      })),
    };
  if (pair("pir", "buzzer") || pair("ultrasonic", "buzzer")) {
    const pir = has("pir");
    const { distanceLimit: limit, buzzerFreq } = values;
    return {
      label: (pir ? "motion" : "distance") + " → buzzer",
      steps: (pir
        ? [true, false, true]
        : [limit - 2, limit + 2, limit - 1]
      ).map((value) => ({
        input: pir ? (value ? "Motion" : "Still") : value + " cm",
        drive: (rt) =>
          pir
            ? rt.setButton(pin("pir"), value)
            : rt.setSensor("distance", value),
        expected: (pir ? value : value < limit) ? buzzerFreq + " Hz" : "Silent",
        read: (state) =>
          state.tone.active ? state.tone.freq + " Hz" : "Silent",
      })),
    };
  }
  if (pair("bme280", "oled") || pair("dht22", "oled"))
    return {
      label: "weather → OLED",
      steps: [
        [12, 40],
        [35, 85],
        [22, 60],
      ].map(([temp, humidity]) => ({
        input: temp + " °C · " + humidity + "%",
        drive(rt) {
          rt.setSensor("temp", temp);
          rt.setSensor("humidity", humidity);
        },
        expected: "T: " + temp + " C · H: " + humidity + " %",
        read: (state) =>
          state.oled?.lines.slice(1, 3).join(" · ") || "Blank display",
      })),
    };
  if (
    has("pot") &&
    (has("led") || has("tft") || has("servo")) &&
    parts.every((p) =>
      ["tft", "led", "pot", "servo", "oled", "lcd"].includes(p),
    )
  ) {
    const outputs = ["led", "tft", "servo"].filter(has);
    const label =
      "dial → " +
      outputs.map((id) => (id === "servo" ? id : id.toUpperCase())).join(" + ");
    if (!values.potThreshold && has("led"))
      return { error: "Threshold is zero · Raise it to test both LED states" };
    return {
      label,
      steps: [0, max, Math.floor(max / 2)].map((value) => {
        const high = value >= values.potThreshold;
        const expected = {
          led: high ? "LED on" : "LED off",
          tft: value + (high ? " ALERT" : " OK"),
          servo: Math.trunc((value * 180) / max) + "°",
        };
        return {
          input: "Dial " + value,
          drive: (rt) => rt.setAnalog(pin("pot"), value),
          expected: outputs.map((id) => expected[id]).join(" · "),
          read(state) {
            const text = state.tft?.ops.map((op) => op.t).join(" ") || "";
            const actual = {
              led: has("led") && led(state),
              tft:
                (text.match(/POT:\s*(\d+)\b/)?.[1] ?? "?") +
                " " +
                (text.match(/STATUS:\s*(OK|ALERT)\b/)?.[1] ?? "?"),
              servo: state.servos[pin("servo")] + "°",
            };
            return outputs.map((id) => actual[id]).join(" · ");
          },
        };
      }),
    };
  }
}

// The observer is only attached to an independently regenerated starter.
// Never evaluate model output, editor text or a stored draft as a test.
export async function checkCircuit(
  track,
  project,
  code,
  parts,
  signal,
  report,
) {
  if (signal.aborted || track === "rpi") return false;
  const spec = restoreSpec(track, project);
  if (spec?.kind !== "hardware") return false;
  const seed = buildSandboxProject(spec);
  if (
    code !== seed.code ||
    JSON.stringify(parts) !== JSON.stringify(seed.parts)
  )
    return false;
  const plan = testPlan(seed);
  if (!plan) return false;
  if (plan.error) {
    report(plan.error);
    return true;
  }
  const { label, steps } = plan;
  const results = [];
  // The generated loop ends with delay(). The first loop completes setup,
  // including pull-ups. Each following loop samples exactly one test input.
  let active;
  const rt = createArduinoRuntime({
    board: seed.board,
    initialParts: seed.parts,
    speed: 4,
    onDelay(state) {
      if (signal.aborted) return;
      if (active) {
        const { input, expected, read } = active;
        const observed = read(state);
        results.push({
          input,
          expected,
          observed,
          passed: observed === expected,
        });
      }
      active = steps[results.length];
      if (!active) return rt.stop();
      active.drive(rt);
      report("Checking " + label + " · " + (results.length + 1) + "/3", [
        ...results,
      ]);
    },
  });
  const stop = () => rt.stop();
  signal.addEventListener("abort", stop, { once: true });
  try {
    await rt.start(seed.code);
    if (!signal.aborted) {
      const passed = results.filter((row) => row.passed).length;
      report(
        (passed === steps.length ? "Verified " : "Check incomplete · ") +
          label +
          " · " +
          passed +
          "/3 simulated inputs",
        results,
      );
    }
  } finally {
    signal.removeEventListener("abort", stop);
    stop();
  }
  return true;
}
