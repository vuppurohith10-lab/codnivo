import assert from "node:assert/strict";
import { assessments, score, validGrades, matches } from "../src/courses/c/assessments.js";
import { createCompiler } from "@live-codes/clang-wasm";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
const cwd = mkdtempSync("/tmp/codnivo-assess-");
const compiler = await createCompiler("c", { std: "gnu17" });
assert.equal(Object.keys(assessments).length, 21);
assert.ok(!validGrades({ 11: { passed: [3, 4] } }));
for (const { id, quiz, tasks } of Object.values(assessments)) {
  assert.equal(quiz.length, 4);
  const answers = quiz.map((q) => q.options.indexOf(q.answer));
  assert.ok(validGrades({ [id]: { answers, passed: [3, 3] } }));
  assert.equal(score(id, { answers, passed: [3, 3] }).total, 10);
  assert.equal(score(id, { answers, passed: [3, 2] }).complete, false);
  assert.equal(score(id, { passed: [3, 3] }).complete, false);
  assert.equal(tasks.length, 2);
  for (const task of tasks) {
    assert.equal(task.tests.length, 3);
    assert.ok(task.solution !== task.code && !task.code.includes("@"));
    writeFileSync(cwd + "/main.c", task.solution);
    execFileSync("gcc", ["-std=c17", "-Wall", "-Werror", "main.c", "-lm"], {
      cwd,
      timeout: 5000,
    });
    for (const t of task.tests) {
      const input = t.input + "\n";
      assert.ok(
        matches(
          execFileSync("./a.out", [], { input, cwd, timeout: 3000 }).toString(),
          t.output,
        ),
        task.title,
      );
      const r = await compiler.run(task.solution, input);
      assert.ok(
        !r.errors.length && !r.exitCode && matches(r.stdout, t.output),
        task.title + JSON.stringify(r),
      );
    }
    console.log(id, task.title, "3/3");
  }
}
