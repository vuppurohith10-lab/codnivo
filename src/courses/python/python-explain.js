// Plain-English line-by-line Python code explainer for Codnivo's Python track.

export function explainPythonCode(code) {
  const lines = String(code ?? "").split(/\r?\n/);
  const notes = [];

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const text = raw.trim();
    if (!text || text.startsWith("#")) continue;

    let why = null;
    if (/^from\s+([\w.]+)\s+import\s+(.+)/.test(text)) {
      const [, mod, items] = text.match(/^from\s+([\w.]+)\s+import\s+(.+)/);
      why = `Brings ${items} from the ${mod} module so you can use them directly.`;
    } else if (/^import\s+([\w.]+)/.test(text)) {
      const [, mod] = text.match(/^import\s+([\w.]+)/);
      why = `Loads the ${mod} module to unlock extra built-in or library tools.`;
    } else if (/^class\s+(\w+)(?:\(([^)]*)\))?:/.test(text)) {
      const [, name, bases] = text.match(/^class\s+(\w+)(?:\(([^)]*)\))?:/);
      why = bases
        ? `Defines a new blueprint called ${name} that inherits features from ${bases}.`
        : `Defines a new class (blueprint) called ${name} for creating objects.`;
    } else if (/^def\s+__init__\s*\(/.test(text)) {
      why = "The constructor: runs automatically whenever a new object is created.";
    } else if (/^def\s+(__\w+__)\s*\(/.test(text)) {
      const [, name] = text.match(/^def\s+(__\w+__)\s*\(/);
      why = `Defines special magic method ${name} to customize how objects behave with Python operators or printing.`;
    } else if (/^def\s+(\w+)\s*\(([^)]*)\)/.test(text)) {
      const [, name, args] = text.match(/^def\s+(\w+)\s*\(([^)]*)\)/);
      why = args.trim()
        ? `Creates a reusable function named ${name} that accepts (${args.trim()}).`
        : `Creates a reusable function named ${name} with no inputs.`;
    } else if (/^@(property|staticmethod|classmethod|\w+)/.test(text)) {
      const dec = text.slice(1);
      if (dec === "property")
        why = "Turns this method into a managed attribute so you can read it cleanly without parentheses.";
      else if (dec === "staticmethod")
        why = "Marks a helper method that belongs to the class and does not need self or cls.";
      else if (dec === "classmethod")
        why = "Marks a method that receives the class itself (cls) instead of one object instance.";
      else if (dec.endsWith(".setter"))
        why = "Runs automatically when someone assigns a new value to this property (great for validation).";
      else why = `Applies the decorator @${dec} to wrap or extend the function below it.`;
    } else if (/^if\s+__name__\s*==\s*['"]__main__['"]\s*:/.test(text)) {
      why = "Only runs this block when the file is executed directly, not when imported elsewhere.";
    } else if (/^match\s+(.+):/.test(text)) {
      const [, val] = text.match(/^match\s+(.+):/);
      why = `Compares ${val} against each case pattern below from top to bottom.`;
    } else if (/^case\s+(.+):/.test(text)) {
      const [, pat] = text.match(/^case\s+(.+):/);
      why =
        pat.trim() === "_"
          ? "Default fallback case — runs when no earlier pattern matched."
          : `Runs this block if the match value equals ${pat}.`;
    } else if (/^if\s+(.+):/.test(text)) {
      const [, cond] = text.match(/^if\s+(.+):/);
      why = `Checks whether ${cond} is true; if so, runs the indented block below.`;
    } else if (/^elif\s+(.+):/.test(text)) {
      const [, cond] = text.match(/^elif\s+(.+):/);
      why = `If earlier checks were false, tests whether ${cond} is true.`;
    } else if (/^else\s*:/.test(text)) {
      why = "Fallback branch — runs when every condition above was false.";
    } else if (/^for\s+(.+)\s+in\s+(.+):/.test(text)) {
      const [, target, iter] = text.match(/^for\s+(.+)\s+in\s+(.+):/);
      why = `Loops over each item in ${iter}, naming the current item ${target}.`;
    } else if (/^while\s+(.+):/.test(text)) {
      const [, cond] = text.match(/^while\s+(.+):/);
      why = `Keeps repeating the indented block as long as ${cond} stays true.`;
    } else if (/^with\s+open\((.+)\)\s+as\s+(\w+):/.test(text)) {
      const [, args, alias] = text.match(/^with\s+open\((.+)\)\s+as\s+(\w+):/);
      why = `Safely opens a file (${args}) as ${alias} and closes it automatically when the block ends.`;
    } else if (/^try\s*:/.test(text)) {
      why = "Tries running risky code so errors can be caught without crashing the program.";
    } else if (/^except(?:\s+([^:]+))?:/.test(text)) {
      const [, ex] = text.match(/^except(?:\s+([^:]+))?:/);
      why = ex
        ? `Catches ${ex} errors and runs a safe recovery response.`
        : "Catches any error thrown inside the try block.";
    } else if (/^finally\s*:/.test(text)) {
      why = "Always runs at the end whether an error happened or not (ideal for cleanup).";
    } else if (/^return\b/.test(text)) {
      const val = text.slice(6).trim();
      why = val
        ? `Sends ${val} back to whoever called this function.`
        : "Exits the function immediately without sending a value.";
    } else if (/^print\((.+)\)$/.test(text)) {
      const [, expr] = text.match(/^print\((.+)\)$/);
      why = expr.trim().startsWith('f"') || expr.trim().startsWith("f'")
        ? "Prints a formatted f-string, replacing {…} placeholders with live values."
        : `Displays ${expr} in the console output.`;
    } else if (/=\s*input\(/.test(text)) {
      const name = text.split("=")[0].trim();
      why = `Asks the user for text input and stores their answer inside ${name}.`;
    } else if (/=\s*(?:int|float)\(/.test(text)) {
      const name = text.split("=")[0].trim();
      why = `Converts the value to a number before storing it in ${name} (type casting).`;
    } else if (/=\s*\[.+\bfor\b.+\bin\b.+\]/.test(text)) {
      const name = text.split("=")[0].trim();
      why = `Builds the list ${name} in one compact line using a list comprehension.`;
    } else if (/^(\w+)\s*=\s*(.+)$/.test(text) && !text.includes("==")) {
      const [, name, val] = text.match(/^(\w+)\s*=\s*(.+)$/);
      why = `Stores ${val} inside the variable ${name}.`;
    } else if (/^self\.(\w+)\s*=\s*(.+)$/.test(text)) {
      const [, name, val] = text.match(/^self\.(\w+)\s*=\s*(.+)$/);
      why = `Saves ${val} on this specific object as self.${name}.`;
    } else if (/^super\(\)\./.test(text)) {
      why = "Calls the matching method on the parent class so you reuse its setup logic.";
    }

    if (why && notes.length < 18) {
      notes.push({ line: i + 1, code: text, why });
    }
  }

  return notes;
}
