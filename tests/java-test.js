import assert from "node:assert/strict";
import { javaStages, javaModules, javaLessons } from "../src/courses/java/java-course.js";
import { runJavaProgram } from "../src/courses/java/java-sim.js";

assert.equal(javaStages.length, 6);
assert.equal(javaModules.length, 11);
assert.equal(javaLessons.length, 71);

const seen = new Set();
for (const m of javaModules) for (const id of m.ids) { assert.ok(!seen.has(id)); seen.add(id); }
assert.equal(seen.size, 71);

for (const [idx, l] of javaLessons.entries()) {
  assert.equal(l.id, idx);
  assert.ok(l.videoUrl.startsWith("https://www.youtube.com/watch?v=xTtL8E4LzTQ"));
  const res = runJavaProgram(l.code, l.stdin);
  assert.equal(res.ok, true, `Java lesson ${idx} (${l.title}) failed: ${res.output}`);
  assert.ok(res.output.length > 0);
  if (l.checker) {
    assert.equal(res.output.trim(), "false", l.title);
    assert.equal(runJavaProgram(l.code, l.q[1]).output.trim(), "true", l.title);
  }
}

// Verify Scanner, printf, math, loops
const r1 = runJavaProgram(javaLessons[2].code, "Rohith");
assert.ok(r1.output.includes("Welcome, Rohith!"));
const r2 = runJavaProgram(javaLessons[10].code);
assert.ok(r2.output.includes("1157.63"), "Expected compound interest 1157.63, got " + r2.output);
const r3 = runJavaProgram(javaLessons[22].code);
assert.ok(r3.output.includes("Loop #5"));

// Verify error reporting
const bad = runJavaProgram("public class Main { void main() {");
assert.equal(bad.ok, false);

// Verify Scanner whitespace tokenization, nextLine remainder, and diagnostics (#31)
const sumProgram = [
  "import java.util.Scanner;",
  "public class Main {",
  "  public static void main(String[] args) {",
  "    Scanner in = new Scanner(System.in);",
  "    int a = in.nextInt();",
  "    int b = in.nextInt();",
  "    System.out.println(a + b);",
  "  }",
  "}",
].join("\n");

assert.equal(runJavaProgram(sumProgram, "2 3").output.trim(), "5");
assert.equal(runJavaProgram(sumProgram, "2\t 3").output.trim(), "5");
assert.equal(runJavaProgram(sumProgram, "2\n3").output.trim(), "5");
assert.equal(runJavaProgram(sumProgram, "2\r\n3").output.trim(), "5");

const missing = runJavaProgram(sumProgram, "2");
assert.equal(missing.ok, false);
assert.match(missing.output, /NoSuchElementException/);

const invalid = runJavaProgram(sumProgram, "2\nabc");
assert.equal(invalid.ok, false);
assert.match(invalid.output, /InputMismatchException/);
assert.match(invalid.output, /abc/);

// Mixed token + remainder nextLine()
const mixedProgram = [
  "import java.util.Scanner;",
  "public class Main {",
  "  public static void main(String[] args) {",
  "    Scanner in = new Scanner(System.in);",
  "    int count = in.nextInt();",
  "    String rest = in.nextLine();",
  "    String word = in.next();",
  "    System.out.println(count + '|' + rest + '|' + word);",
  "  }",
  "}",
].join("\n");
assert.equal(runJavaProgram(mixedProgram, "42 hello world\nnext").output.trim(), "42| hello world|next");

// Inline Scanner expressions inside a larger expression
const inlineSum = [
  "import java.util.Scanner;",
  "public class Main {",
  "  public static void main(String[] args) {",
  "    Scanner in = new Scanner(System.in);",
  "    System.out.println(in.nextInt() + in.nextInt());",
  "  }",
  "}",
].join("\n");
assert.equal(runJavaProgram(inlineSum, "10 15").output.trim(), "25");

// Malformed double and boolean fail loudly
const typesProgram = [
  "import java.util.Scanner;",
  "public class Main {",
  "  public static void main(String[] args) {",
  "    Scanner in = new Scanner(System.in);",
  "    double d = in.nextDouble();",
  "    boolean ok = in.nextBoolean();",
  "    System.out.println(d + ':' + ok);",
  "  }",
  "}",
].join("\n");
assert.equal(runJavaProgram(typesProgram, "3.5 true").output.trim(), "3.5:true");
assert.equal(runJavaProgram(typesProgram, "3.5 maybe").ok, false);
assert.equal(runJavaProgram(typesProgram, "nope true").ok, false);

// Empty input to nextLine() fails instead of inventing text
assert.equal(runJavaProgram(javaLessons[2].code, "").ok, false);

console.log("Java course & zero-eval IDE verified (71 lessons, 11 modules).");
