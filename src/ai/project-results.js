import { snapshotText } from "./nivo-client.js";
import { diverged } from "./project-revisions.js";

// Check concrete output, independently of whether the runner exited normally.
// An unrecognised or edited program gets a completion status only.
export function programResult(project, code, ok, output = "", input = "") {
  if (
    project?.blueprint?.kind === "calculator" &&
    code === project.code &&
    /(?:cannot )?divide by zero/i.test(output)
  )
    return "Division by zero · Try a nonzero divisor";
  if (!ok) return "Run failed · Inspect my project for next steps";
  const done = "Run finished · Review output";
  if (!project?.blueprint || code !== project.code || !output) return done;
  const { kind, values } = project.blueprint;
  const fields = input.trim().split(/\s+/);
  const [a, b, c] = fields;
  let expected,
    label,
    digits = 2;
  switch (kind) {
    case "calculator":
      if (fields.length !== 3) return done;
      if (b === "/" && Number(c) === 0)
        return "Division by zero · Try a nonzero divisor";
      expected = { "+": +a + +c, "-": a - c, "*": a * c, "/": a / c }[b];
      label = "Result:";
      break;
    case "tracker":
      if (fields.length !== project.stdin.trim().split(/\s+/).length)
        return done;
      expected = fields.reduce((sum, n) => sum + Number(n), 0) / fields.length;
      label = "Average:";
      break;
    case "banking":
      if (fields.length !== 2 || +b > +a) return done;
      expected = a - b;
      label = output.includes("Remaining balance:")
        ? "Remaining balance:"
        : "Remaining:";
      break;
    case "converter":
      if (fields.length !== 1) return done;
      expected = a * 1.8 + 32;
      label = "C =";
      digits = 1;
      break;
    case "sum":
      expected = Number(values.first) + Number(values.second);
      break;
    case "temperature":
      expected = values.first * 1.8 + 32;
      break;
    case "logger":
      expected = values.threshold;
      label = "Threshold:";
      break;
    case "game":
      return fields.some((n) => Number(n) === values.target) &&
        output.includes("Correct!")
        ? "Verified winning guess"
        : done;
    default:
      return done;
  }
  if (!Number.isFinite(expected)) return done;
  const tail = label ? output.split(label)[1] : output;
  const value = tail?.trim().split(/\s+/)[0];
  if (
    !value ||
    Math.abs(Number(value) - expected) > 0.5 * 10 ** -digits + 1e-9 ||
    !Number.isFinite(Number(value))
  )
    return "Output differs · Check your sample input";
  return "Verified output · " + Number(value);
}

export function repairHint(status = "") {
  if (status.startsWith("Threshold is zero"))
    return "The dial cannot go below zero. Ask me to “Fix it” to test a 50% threshold.";
  if (status.startsWith("Division by zero"))
    return "The third input is the divisor. Ask me to “Fix it” to try a divisor of 2.";
  return "";
}

export const inspectRequest = (q) =>
  /^(?:please )?(?:(?:can|could|would) you )?(?:inspect|check|review|diagnose|test|verify|debug|show)(?: (?:my|the|this|current|last|my current|my last))? (?:project|circuit|wiring|code|program|run|output|results?|workspace|it|simulation|connections)[?.!]?$/i.test(
    q,
  );

export function inspection(project, editor, status) {
  if (!editor)
    return "Open an editor first, then ask me to inspect the project.";
  const {
    code = "",
    inventory,
    diagnostic,
    signals,
    running,
    piParts,
  } = editor;
  const lines = [];
  const changed = diverged(project, editor);
  lines.push(
    "**" +
      (code.trim() ? code.split("\n").length + " lines" : "Empty editor") +
      (project ? (changed ? " · Edited draft" : " · Starter code") : "") +
      "**",
  );
  if (inventory) {
    lines.push(
      editor.parts.length +
        " parts · " +
        inventory.links +
        " connections · " +
        inventory.grounds +
        " GND",
    );
    lines.push(
      inventory.issues.length
        ? snapshotText({ signals: inventory.issues.join("\n") })
        : "No pin or I²C address conflicts detected.",
    );
    if (signals) lines.push(snapshotText({ signals }).slice(0, 850));
  } else if (piParts) {
    lines.push(
      "Pi peripherals · " +
        (piParts
          .map((p) => p.kind + (Number.isInteger(p.pin) ? " GPIO" + p.pin : ""))
          .join(", ") || "None"),
    );
  } else if (signals && !signals.startsWith("stdin:"))
    lines.push(snapshotText({ signals }).split("\n").slice(1).join("\n"));
  if (diagnostic) lines.push(snapshotText({ diagnostic: String(diagnostic) }));
  if (status) lines.push("**Last run** · " + status);
  else if (running !== undefined)
    lines.push(running ? "Simulation running." : "Simulator idle.");
  else lines.push("No run recorded for this project in this session.");
  if (repairHint(status)) lines.push(repairHint(status));
  else if (
    changed ||
    diagnostic ||
    /failed|differs|incomplete/i.test(status || "")
  ) {
    lines.push(
      project?.blueprint
        ? "Try “Restore starter” to review a clean copy. Your current draft stays saved."
        : "Review the editor and its diagnostics. Use the attachment preview if you want to share code for help.",
    );
  } else if (project?.blueprint) {
    lines.push(
      "Ask me to “Edit settings” to try a variation in a new project.",
    );
  }
  return lines.join("\n\n");
}
