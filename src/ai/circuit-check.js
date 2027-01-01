import { createArduinoRuntime } from "../simulators/hardware/arduino-sim.js";
import { buildSandboxProject } from "./project-builder.js";
import { restoreSpec } from "./project-revisions.js";

// A short, muted second simulation. Never execute a saved or edited draft.
// Only compare against a freshly generated starter with the same wiring.
export async function checkCircuit(
  track,
  project,
  code,
  parts,
  signal,
  report,
) {
  const spec = restoreSpec(track, project);
  if (!spec || spec.kind !== "hardware" || track === "rpi") return;
  const has = (id) => spec.parts.includes(id);
  const button = has("button") && has("led") && spec.parts.length === 2;
  const dial =
    has("pot") &&
    (has("tft") || has("led") || has("servo")) &&
    spec.parts.every((p) =>
      ["tft", "led", "pot", "servo", "oled", "lcd"].includes(p),
    );
  if (!button && !dial) return;
  const seed = buildSandboxProject(spec);
  if (
    code !== seed.code ||
    JSON.stringify(parts) !== JSON.stringify(seed.parts)
  )
    return;
  const pin = (type) => seed.parts.find((p) => p.type === type)?.pin;
  const max = seed.board === "uno" ? 1023 : 4095;
  const { potThreshold, interval } = seed.blueprint.values;
  if (dial && !potThreshold && !has("servo") && !has("tft")) {
    report("Threshold is zero · Raise it to test both LED states");
    return;
  }
  const inputs = button ? [true, false, true] : [max, 0, max];
  const label = button
    ? "button → LED"
    : "dial → " +
      [has("led") && "LED", has("tft") && "TFT", has("servo") && "servo"]
        .filter(Boolean)
        .join(" + ");
  const rt = createArduinoRuntime({
    board: seed.board,
    initialParts: seed.parts,
    speed: 4,
  });
  let stopped = false;
  const stop = () => rt.stop();
  if (signal.aborted) return;
  signal.addEventListener("abort", stop, { once: true });
  const task = rt.start(seed.code).then(
    () => {
      stopped = true;
    },
    () => {
      stopped = true;
    },
  );
  try {
    for (const [index, value] of inputs.entries()) {
      if (signal.aborted) return;
      report("Checking " + label + " · " + (index + 1) + "/3");
      if (!button) rt.setAnalog(pin("pot"), value);
      const high = button ? value : value >= potThreshold;
      // Count chances to observe the runtime. The first WebGL frame or a
      // background tab can pause both the sketch and the observer for seconds.
      let remaining = Math.ceil((interval / 4 + 1300) / 25);
      while (!signal.aborted) {
        const state = rt.snapshot();
        // Wait for setup() before driving the active-low switch.
        if (
          button &&
          state.pins[pin("button")]?.mode === "INPUT_PULLUP" &&
          state.pins[pin("button")].pressed !== value
        )
          rt.setButton(pin("button"), value);
        const display = state.tft?.ops.map((op) => op.t).join(" ") || "";
        if (stopped || --remaining < 0) {
          report("Check incomplete · " + label + " · Inspect my project");
          return;
        }
        if (
          (!has("led") || state.pins[pin("led")]?.digital === Number(high)) &&
          (!has("servo") || state.servos[pin("servo")] === (value ? 180 : 0)) &&
          (!has("tft") ||
            (display.includes("POT: " + value + " ") &&
              display.includes(high ? "STATUS: ALERT" : "STATUS: OK")))
        )
          break;
        await new Promise((resolve) => setTimeout(resolve, 25));
      }
    }
    if (!signal.aborted)
      report("Verified " + label + " · 3/3 simulated inputs");
  } finally {
    signal.removeEventListener("abort", stop);
    stop();
    await task;
  }
}
