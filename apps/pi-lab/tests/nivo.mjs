import { strict as assert } from "node:assert";
import { withWorker } from "./worker-harness.mjs";
import { parseProject } from "../src/circuits.js";
import {
  buildSandboxProject,
  buildWizardSpec,
  detectProjectRequest,
  PART_NAMES,
} from "../../../src/ai/project-builder.js";
import { recipes, supported } from "../../../src/ai/project-proposals.js";

// Use the same local CPython and virtual peripherals as the Pi simulator.
// Limit only the outer loop so failures propagate without a permanent worker.
const cases = Object.keys(PART_NAMES)
  .filter((id) => !["ldr", "rgb", "touch"].includes(id))
  .map((id) => buildWizardSpec("rpi", id, [id]));
for (const [id, description] of Object.entries(recipes)) {
  if (supported(id, "rpi"))
    cases.push(detectProjectRequest("Build " + description, "rpi"));
}
const failures = [];
await withWorker(async (test) => {
  for (const spec of cases) {
    try {
      const { piJson } = buildSandboxProject(spec, { interval: 100 });
      const { code, parts } = parseProject(piJson);
      assert.ok(code.includes("while True:"));
      const result = await test(
        spec.title,
        code.replace("while True:", "for _ in range(2):") +
          '\nprint("Nivo done")',
        parts,
      );
      assert.ok(result.logs.join(" ").includes("Nivo done"));
      if (spec.parts.includes("tft")) assert.ok(result.displays.tft?.[0] > 0);
      if (spec.parts.includes("oled")) assert.ok(result.displays.oled?.[0] > 0);
    } catch (error) {
      failures.push([spec.title, error.message.slice(0, 280)]);
    }
  }
});
assert.deepEqual(failures, []);
console.log(cases.length + " Nivo Raspberry Pi starters ran in CPython");
