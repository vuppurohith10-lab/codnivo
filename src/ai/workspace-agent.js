// Only a direct sandbox command can request execution. Never parse model replies,
// forwarded tutor events, stored drafts, URL parameters or attachments as actions.
import { recipes, supported } from "./project-proposals.js";
import {
  detectProjectRequest,
  buildWizardSpec,
  buildSandboxProject,
} from "./project-builder.js";

const boards = [
  ["pico", /\b(?:(?:raspberry\s+)?pi\s+)?pico(?:\s+rp2040)?\b/i],
  ["esp32", /\besp[ -]?32\b/i],
  ["stm32", /\b(?:stm32|nucleo)(?:[- ]f401re)?\b/i],
  ["arduino", /\b(?:arduino(?:\s+uno)?|uno)(?: r3)?\b/i],
  ["rpi", /\b(?:raspberry\s*pi|rpi|pi\s*4)(?:\s*4)?\b/i],
];
const colors = /\b(red|blue|yellow|green)\b/i;
const timing = /(-?\d+(?:\.\d+)?)\s*(milliseconds?|ms|seconds?|sec|s|hz)\b/i;
const direct =
  /^(?:please\s+)?(?:(?:can|could|would) you\s+)?(?:make|build|create|write|generate|run|start|blink|flash|simulate|change|set|switch)\b/i;
export function planBlink(text, track, previous) {
  let q = text.trim().toLowerCase();
  if (!direct.test(q) || q.length > 200) return null;
  const follow = previous && /\b(it|change|switch|faster|slower)\b/.test(q);
  if (
    !follow &&
    (!/\b(blink(?:ing)?|flash(?:ing)?)\b/.test(q) || !/\bled\b/.test(q))
  )
    return null;
  const board = boards.find(([, pattern]) => pattern.test(q));
  if (board) q = q.replace(board[1], " ");
  const target =
    board?.[0] ||
    { c: "arduino", python: "rpi", java: "arduino", git: "arduino" }[track] ||
    track;
  if (!boards.some(([key]) => key === target)) return null;
  const time = q.match(timing);
  const color = q.match(colors)?.[1];
  const speed = q.match(/\b(faster|slower)\b/)?.[1];
  if (speed && (!follow || time)) return null;
  if (follow && !time && !color && !speed && !board && !/\bblink/.test(q))
    return null;
  // Extra components, constraints or negations must never silently disappear.
  const rest = q
    .replace(timing, " ")
    .replace(colors, " ")
    .replace(
      /\b(please|can|could|would|you|me|make|build|create|write|generate|run|start|simulate|blink(?:ing)?|flash(?:ing)?|change|set|switch|it|to|my|an?|the|of|led|project|program|code|sketch|circuit|on|for|using|with|in|every|at|interval|delay|and|faster|slower)\b/g,
      " ",
    );
  if (rest.replace(/[\s,.!?]/g, "")) return null;
  let interval = follow ? previous.interval : 500;
  if (time) {
    const n = Number(time[1]);
    interval = Math.round(
      time[2] === "hz" ? 500 / n : time[2].startsWith("s") ? 1000 * n : n,
    );
  }
  if (speed) interval = Math.round(interval * (speed === "faster" ? 0.5 : 2));
  if (!Number.isInteger(interval) || interval < 100 || interval > 5000)
    throw Error(
      "Choose 100–5000 ms per LED state, or 0.1–5 Hz. Your workspace is unchanged.",
    );
  const ledColor = color || (follow && previous.ledColor) || "blue";
  const spec = buildWizardSpec(target, "Blink · " + interval + " ms", ["led"]);
  const seed = buildSandboxProject(spec, { interval, ledColor });
  return { target, seed, blink: { interval, ledColor } };
}

// A complete "build and run" command opts into known defaults. Anything
// with extra text (pins, numbers, custom labels) stays in the review flow.
const examples = [
  ["nightLight", /^(?:night light|automatic lamp)$/],
  ["motionAlarm", /^(?:motion alarm|motion detector)$/],
  ["parkingAlarm", /^parking (?:alarm|sensor|assistant)$/],
  ["climateDisplay", /^(?:weather station|climate monitor)$/],
  [
    "dialDisplay",
    /^(?:dial display|tft(?: lcd)? (?:and|with) (?:a )?potentiometer)$/,
  ],
  ["buttonLight", /^(?:button light|button and led)$/],
  ["servoDial", /^(?:servo dial|servo and potentiometer)$/],
  ["calculator", /^(?:addition |interactive )?calculator$/],
  ["temperature", /^temperature converter$/],
  ["grades", /^(?:student )?grade tracker$/],
  ["savings", /^(?:mini )?banking (?:program|project)$/],
  ["guessingGame", /^number guessing game$/],
  ["logger", /^file logger$/],
  ["controls", /^pyqt5 (?:gui|control panel)$/],
  ["branches", /^(?:git )?branch and merge(?: project)?$/],
];

export function localRecipe(text, track) {
  const match = text
    .trim()
    .toLowerCase()
    .match(
      /^(?:please )?(?:make|create|build|design|plan|generate)( and (?:run|test))? (?:an? )?(.+?)[.!]?$/,
    );
  if (!match) return null;
  const recipe = examples.find(([, pattern]) => pattern.test(match[2]))?.[0];
  if (!recipe || !supported(recipe, track)) return null;
  if (
    match[1] === " and test" &&
    (track === "rpi" ||
      !["buttonLight", "servoDial", "dialDisplay"].includes(recipe))
  )
    return null;
  const spec = detectProjectRequest("Build " + recipes[recipe], track);
  return spec && { spec, run: Boolean(match[1]) };
}
