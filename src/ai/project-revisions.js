import {
  buildSandboxProject,
  buildWizardSpec,
  componentIds,
  detectProjectRequest,
  PART_NAMES,
  fieldError,
} from "./project-builder.js";
import { recipes, supported, validProposal } from "./project-proposals.js";

const examples = {
  branch: "branches",
  sum: "calculator",
  calculator: "calculator",
  temperature: "temperature",
  converter: "temperature",
  tracker: "grades",
  game: "guessingGame",
  banking: "savings",
  logger: "logger",
  gui: "controls",
};
const boardPatterns = [
  ["pico", /\b(pico|rp2040)\b/i],
  ["esp32", /\besp[ -]?32\b/i],
  ["stm32", /\b(stm32|nucleo)\b/i],
  ["arduino", /\b(arduino|uno)\b/i],
  ["rpi", /\b(raspberry pi|rpi|pi 4)\b/i],
];
const field = (spec, key) => spec.fields.find((f) => f.key === key);
const shortName = (id) => PART_NAMES[id].split(" (")[0];
const titleFor = (parts) => parts.map(shortName).join(" + ").slice(0, 60);

// Recreate the trusted form, including its bounds, from the project type.
// Never restore form definitions, run requests or arbitrary instructions.
export function restoreSpec(track, project) {
  const bp = project?.blueprint;
  if (!bp || !Array.isArray(bp.parts) || !bp.values) return null;
  let spec;
  if (bp.kind === "hardware") {
    if (
      !boardPatterns.some(([id]) => id === track) ||
      !bp.parts.length ||
      bp.parts.length > Object.keys(PART_NAMES).length ||
      bp.parts.some(
        (id) => typeof id !== "string" || !Object.hasOwn(PART_NAMES, id),
      ) ||
      new Set(bp.parts).size !== bp.parts.length
    )
      return null;
    spec = buildWizardSpec(track, titleFor(bp.parts), bp.parts);
  } else {
    if (
      !Object.hasOwn(examples, bp.kind) ||
      !supported(examples[bp.kind], track)
    )
      return null;
    spec = detectProjectRequest("Build " + recipes[examples[bp.kind]], track);
    if (spec?.kind !== bp.kind) return null;
  }
  for (const f of spec.fields) {
    const raw = f.key === "stdin" ? (typeof project.stdin === "string" ? project.stdin.trimEnd() : null) : bp.values[f.key];
    if (!["string", "number"].includes(typeof raw) || fieldError(f, raw))
      return null;
    f.value = f.type === "number" ? Number(raw) : raw;
  }
  spec.title = field(spec, "title").value;
  return spec;
}

export function blinkSettings(spec) {
  if (spec?.parts.length !== 1 || spec.parts[0] !== "led") return null;
  return {
    interval: field(spec, "interval").value,
    ledColor: field(spec, "ledColor").value,
  };
}

export function diverged(project, editor) {
  if (!project || !editor) return false;
  return (
    project.code !== editor.code ||
    (editor.parts &&
      project.parts &&
      JSON.stringify(editor.parts) !== JSON.stringify(project.parts)) ||
    !!editor.wiringChanged
  );
}

export function reconfigure(base, track, parts) {
  if (!parts.length) throw Error("Keep at least one component in the project.");
  const changed = parts.join() !== base.parts.join();
  const custom =
    base.title !== titleFor(base.parts) && !base.title.startsWith("Blink · ");
  const spec = buildWizardSpec(
    track,
    changed && !custom ? titleFor(parts) : base.title,
    parts,
  );
  for (const f of spec.fields) {
    const prior = field(base, f.key);
    if (
      !prior ||
      (changed && f.key === "title") ||
      (base.track !== track && f.key === "potPin")
    )
      continue;
    const value =
      prior.max !== f.max &&
      ["potThreshold", "potValue", "ldrValue"].includes(f.key)
        ? Math.round((prior.value * f.max) / prior.max)
        : prior.value;
    if (!fieldError(f, value)) f.value = value;
  }
  return spec;
}

export function describeChanges(base, spec) {
  const changes = [];
  if (base.track !== spec.track)
    changes.push("Move to " + spec.track.toUpperCase());
  for (const id of base.parts)
    if (!spec.parts.includes(id)) changes.push("Remove " + shortName(id));
  for (const id of spec.parts)
    if (!base.parts.includes(id)) changes.push("Add " + shortName(id));
  for (const f of spec.fields) {
    const prior = field(base, f.key);
    if (prior && f.key !== "title" && String(prior.value) !== String(f.value)) {
      changes.push(
        f.type === "textarea"
          ? "Change sample input"
          : f.label + " · " + prior.value + " → " + f.value,
      );
    }
  }
  return changes;
}

// Compound edits are always reviewed. Even a request containing "run" cannot
// grant auto-start permission to a revision or to a cloud-selected recipe.
export function revisionFor(question, base, changed = false, result = "") {
  if (!base) return null;
  const q = question
    .trim()
    .replace(/^(?:please )?(?:(?:can|could|would) you )?/i, "")
    .replace(/[.!]$/, "");
  if (
    !/^(?:add|remove|replace|set|change|switch|move|use|make it|try|test with|run with|edit|adjust|fix|repair|restore|rebuild|reconfigure)\b/i.test(
      q,
    ) ||
    /\b(?:never|don't|do not|without|instead of)\b/i.test(q)
  )
    return null;
  const repair =
    /^(?:fix|repair|restore|rebuild)(?: (?:my |the |this )?(?:project|code|circuit|starter|it))?$/i.test(
      q,
    );
  const configure =
    /^(?:reconfigure|edit|adjust)(?: (?:my |the |this )?(?:project|settings|circuit|values))?$/i.test(
      q,
    );
  let spec = { ...base, fields: base.fields.map((f) => ({ ...f })) };
  let handled = repair || configure;
  function put(key, value) {
    const f = field(spec, key);
    if (!f)
      throw Error(
        "That setting is unavailable for this project. Try “Edit settings” to see the controls.",
      );
    f.value = value;
    handled = true;
  }
  let correction;
  if (repair && /^(?:fix|repair)\b/i.test(q)) {
    if (result.startsWith("Threshold is zero") && field(spec, "potThreshold")) {
      put("potThreshold", Math.round(field(spec, "potThreshold").max / 2));
      correction =
        "Use the middle of the dial so both LED states are reachable";
    } else if (
      result.startsWith("Division by zero") &&
      spec.kind === "calculator"
    ) {
      const n = field(spec, "stdin").value.split(/\s+/)[0];
      put("stdin", (Number.isFinite(Number(n)) ? n : "10") + "\n/\n2");
      correction = "Use a nonzero sample divisor and check the quotient";
    }
  }
  if (!repair && !configure && base.kind === "hardware") {
    let parts = [...base.parts];
    const target =
      boardPatterns.find(([, pattern]) => pattern.test(q))?.[0] || base.track;
    const edits = q.split(
      /(?:,\s*|\s+(?:and |then )+)(?=(?:add|remove|replace|set|change|move|switch|make|use)\b)/i,
    );
    for (const phrase of edits) {
      const verb = phrase
        .match(/^(add|remove|replace)\s+/i)?.[1]
        ?.toLowerCase();
      if (!verb) continue;
      const [first, second] = phrase.split(/\s+with\s+/i);
      const ids = componentIds(verb === "replace" ? first : phrase);
      if (!ids.length) return null;
      if (verb === "add") parts = [...new Set([...parts, ...ids])];
      else {
        if (ids.some((id) => !parts.includes(id)))
          throw Error(
            "One of those parts is missing. Inspect the project to see its components.",
          );
        parts = parts.filter((id) => !ids.includes(id));
        if (verb === "replace") {
          const replacements = second && componentIds(second);
          if (!replacements?.length)
            throw Error(
              "Name the replacement part, for example “Replace the button with a potentiometer”.",
            );
          parts = [...new Set([...parts, ...replacements])];
        }
      }
      handled = true;
    }
    if (target !== base.track) handled = true;
    spec = reconfigure(base, target, parts);
    const color = q.match(/\b(red|blue|yellow|green)\b/i)?.[1].toLowerCase();
    if (color && field(spec, "ledColor")) put("ledColor", color);
    const interval = q.match(
      /(-?\d+(?:\.\d+)?)\s*(ms|milliseconds?|s|seconds?)\b/i,
    );
    if (interval)
      put(
        "interval",
        Number(interval[1]) * (/^s/i.test(interval[2]) ? 1000 : 1),
      );
    else if (/\b(faster|slower)\b/i.test(q))
      put(
        "interval",
        Math.round(
          field(spec, "interval").value * (/faster/i.test(q) ? 0.5 : 2),
        ),
      );
    const limit = field(spec, "potThreshold")
      ? "potThreshold"
      : field(spec, "tempLimit")
        ? "tempLimit"
        : "distanceLimit";
    for (const [pattern, key] of [
      [
        /\b(?:potentiometer|pot|knob|dial)(?: start)?(?: value)?\s*(?:to|at|=)?\s*(-?\d+)\s*(%?)/i,
        "potValue",
      ],
      [/\b(?:threshold|limit)\s*(?:to|at|=)?\s*(-?\d+)\s*(%?)/i, limit],
      [/\btemperature\s*(?:to|at|=)?\s*(-?\d+)/i, "tempValue"],
      [/\bhumidity\s*(?:to|at|=)?\s*(-?\d+)/i, "humValue"],
      [
        /\b(?:buzzer|tone|frequency)\s*(?:to|at|=)?\s*(\d+)\s*hz/i,
        "buzzerFreq",
      ],
      [
        /\b(?:distance|angle)\s*(?:to|at|=)?\s*(\d+)/i,
        /\bangle\b/i.test(q) ? "servoAngle" : "distanceValue",
      ],
    ]) {
      const m = q.match(pattern);
      if (!m) continue;
      if (m[2] && !key.startsWith("pot"))
        throw Error("Use a temperature or distance for that threshold.");
      put(
        key,
        m[2] && field(spec, key)
          ? Math.round((Number(m[1]) * field(spec, key).max) / 100)
          : Number(m[1]),
      );
    }
  } else if (!repair && !configure) {
    const input = q.match(
      /^(?:run with|test with|try|use|(?:change|set) (?:the |my )?(?:sample )?(?:input|values?|scores?) (?:to|as))\s+(?:input )?([\s\S]+)$/i,
    )?.[1];
    if (base.kind === "branch") {
      const branch = q.match(/\bbranch(?: name)?\s+(?:to\s+)?([\w-]+)$/i);
      if (branch) put("branch", branch[1]);
    } else if (input && base.track === "java") {
      const nums = input.split(/[\s,]+/).filter((n) => n && n !== "and");
      if (nums.length !== (base.kind === "sum" ? 2 : 1))
        throw Error("Check the number of values and try again.");
      put("first", nums[0]);
      if (nums.length === 2) put("second", nums[1]);
    } else if (input && field(spec, "stdin")) {
      const expression =
        base.kind === "calculator" &&
        input.match(/^(-?\d+(?:\.\d+)?)\s*([+*/-])\s*(-?\d+(?:\.\d+)?)$/);
      put(
        "stdin",
        expression
          ? expression.slice(1).join("\n")
          : input.split(/[\s,]+/).join("\n"),
      );
    }
    const value = q.match(/\b(threshold|target)\s*(?:to|at|=)?\s*(-?\d+)/i);
    if (value) put(value[1].toLowerCase(), Number(value[2]));
  }
  if (!handled) return null;
  const changes = describeChanges(base, spec);
  if (repair)
    changes.unshift(correction || "Restore starter code and original settings");
  return { ...spec, revision: true, changed, changes, prompt: q };
}

export function applyProposal(plan, base, changed) {
  if (!validProposal(plan)) return null;
  const { recipe, track, edits = [] } = plan;
  const current = recipe === "current";
  const start = current
    ? base
    : detectProjectRequest("Build " + recipes[recipe], track);
  if (!start || start.track !== track) return null;
  if (!edits.length) return { ...start, suggested: true };
  const parts = new Set(start.parts);
  for (const change of edits) {
    const [action, id] = change.split("/");
    if (!Object.hasOwn(PART_NAMES, id)) return null;
    if (action === "add") parts.add(id);
    else if (action === "remove" && parts.has(id)) parts.delete(id);
    else return null;
  }
  if (!parts.size) return null;
  const next = reconfigure(start, track, [...parts]);
  const changes = describeChanges(start, next);
  if (!changes.length) return null;
  // Fail closed on an impossible AI combination before displaying the form.
  buildSandboxProject(next);
  return {
    ...next,
    revision: current,
    changed: current && changed,
    changes,
    suggested: true,
  };
}
