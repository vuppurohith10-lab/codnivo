// Optional authoring check. Compile only the reviewed course fixtures, never learner code.
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import { javaLessons } from "../src/courses/java/java-course.js";
import { prediction } from "../src/courses/java/predictions.js";

const cwd = mkdtempSync(join(tmpdir(), "codnivo-jdk-"));
try {
  const cases = javaLessons.map(({ id }) => prediction(id));
  const files = cases.map(({ source }, id) => {
    const name = "Example" + id;
    writeFileSync(join(cwd, name + ".java"), source.replace("public class Main", "public class " + name));
    return name + ".java";
  });
  execFileSync("javac", ["--release", "21", ...files], { cwd, timeout: 30000 });
  for (const [id, { q }] of cases.entries()) {
    const out = execFileSync("java", ["Example" + id], { cwd, timeout: 4000, encoding: "utf8" });
    assert.equal(out.trim(), q[1], javaLessons[id].title);
  }
  console.log(cases.length, "Java 21 programs compiled and matched the expected answers");
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
