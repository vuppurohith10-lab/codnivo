// Plain-English code explainer for Java lessons.
const RULES = [
  [/public\s+class/, "Defines a Java class matching the filename (Main.java)."],
  [/static\s+void\s+main/, "Entry point where the JVM begins executing your Java program."],
  [/Scanner/, "Reads interactive keyboard input from System.in."],
  [/System\.out\.printf/, "Formats numbers and strings with placeholders like %.2f and %d."],
  [/System\.out\.println/, "Prints text or values followed by a newline."],
  [/for\s*\(/, "Repeats a block a counted number of times."],
  [/while\s*\(/, "Repeats a block as long as the condition stays true."],
  [/if\s*\(/, "Branches execution depending on a boolean condition."],
  [/ArrayList|HashMap/, "Uses Java's resizable Collections framework."],
  [/try\s*\{|catch/, "Handles runtime exceptions gracefully instead of crashing."],
];

export function explainJavaCode(code = "") {
  const steps = [];
  for (const raw of String(code).split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("//")) continue;
    const hit = RULES.find(([re]) => re.test(line));
    if (hit) steps.push({ line, text: hit[1] });
    if (steps.length >= 8) break;
  }
  return {
    overview: "Runs locally in Codnivo's zero-eval Java subset IDE (safe, instant, zero install).",
    steps: steps.length ? steps : [{ line: "Main.java", text: "Java statements execute sequentially inside main()." }],
  };
}
