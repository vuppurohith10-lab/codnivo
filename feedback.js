// Suggestions describe observable symptoms, rather than guessing the student's algorithm.
export const percentage = (n, total) => Math.round((n * 100) / total);
export function diagnostic(message) {
  const text = String(message ?? "");
  const line = text.match(/(?:main\.c|<stdin>):(\d+):/);
  const at = line ? "Line " + line[1] + ". " : "";
  if (text === "timeout")
    return "The program took too long. Check that your loop counter changes and that recursion has a stopping case.";
  if (text === "download")
    return "The compiler could not load. Check your connection and try again. Your score has not changed.";
  const hints = [
    [
      /expected ';'/i,
      "Add the missing semicolon at the end of the statement. Check the preceding line too.",
    ],
    [
      /undeclared identifier '([^']+)'/i,
      (_, name) =>
        "Check the spelling of " + name + " and declare it before using it.",
    ],
    [
      /undeclared function '([^']+)'/i,
      (_, name) =>
        "Check the spelling of " +
        name +
        " and include its header or declare the function first.",
    ],
    [
      /missing terminating/i,
      "Close the quoted text on the same line. Use \\n for a line break inside the text.",
    ],
    [
      /expected '\)'/i,
      "Check that each opening parenthesis has a matching closing parenthesis.",
    ],
    [/expected '\}'/i, "Close the unfinished block with a right brace."],
    [
      /expected expression/i,
      "Check for a missing value after an operator or an empty condition.",
    ],
    [
      /incompatible|conversion/i,
      "Check that the types of the values match the function parameters or variable declaration.",
    ],
    [
      /undefined symbol|undefined reference/i,
      "Check the function name and make sure its body is defined.",
    ],
  ];
  for (const [rule, hint] of hints) {
    const match = text.match(rule);
    if (match) return at + (typeof hint === "function" ? hint(...match) : hint);
  }
  return (
    at + "Start with the first compiler message. Fix that line and check again."
  );
}
export function advice(task, results) {
  const i = results.findIndex((r) => !r.ok);
  if (i < 0) return "All test cases passed. " + task.why;
  const input = task.tests[i].input,
    wanted = (task.tests[i].output ?? "").trim(),
    got = (results[i].output ?? "").trim();
  const start = "Test " + (i + 1) + " · ";
  if (results[i].runtime)
    return (
      start +
      "The program stopped early. Check the exit code, array bounds and any division by zero."
    );
  if (!got)
    return (
      start +
      "No output. Replace the starter comment and use printf or puts to display your answer."
    );
  if (wanted.toLowerCase() === got.toLowerCase())
    return start + "Match the capital letters exactly. Print “" + wanted + "”.";
  if (wanted.replace(/\s/g, "") === got.replace(/\s/g, ""))
    return (
      start +
      (wanted.includes("\n")
        ? "Use \\n between the two lines."
        : "Check the spaces between words and numbers.")
    );
  if (Number.isFinite(+wanted) && +wanted === +got)
    return (
      start +
      "The number is correct. Match the required decimal places and leading zeroes."
    );
  if (
    got.includes(wanted) &&
    got.length > wanted.length &&
    /[^\d.\s-]/.test(got) &&
    !/[a-z]/i.test(wanted)
  )
    return (
      start + "Remove extra labels or prompts. Print only the requested value."
    );
  if (task.id === "task-27-0" && input === "500")
    return (
      start +
      "Include the boundary. A bill of exactly 500 qualifies for free delivery."
    );
  if (task.id === "task-27-1")
    return (
      start +
      "Check the opening and closing limits separately. Include 9 and exclude 18."
    );
  if (task.id === "task-126-1" && input === "0")
    return (
      start +
      "The number zero has one digit. Count the first digit before testing the loop condition."
    );
  if (task.id === "task-111-0" && got !== wanted)
    return (
      start +
      "Check for integer division. Use 2.0 so the average keeps its fractional part."
    );
  if (task.id === "task-56-1")
    return (
      start +
      "Divide by 60 for minutes, use the remainder for seconds and pad both parts to two digits."
    );
  if (
    results.every((r) => (r.output ?? "").trim() === got) &&
    new Set(task.tests.map((t) => t.output)).size > 1
  )
    return (
      start +
      "The program printed the same result for different inputs. Check that you read and use each input."
    );
  return (
    start +
    "For input “" +
    input +
    "”, compare your result with “" +
    wanted +
    "”. " +
    task.why
  );
}
