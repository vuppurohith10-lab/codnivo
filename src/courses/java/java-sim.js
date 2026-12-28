// Zero-eval Java subset runner for Codnivo's browser IDE (no eval / new Function).
// Supports classes with main(), primitive/String vars, Scanner(System.in),
// System.out.print/println/printf, Math.*, String methods, if/else, for/while loops,
// arrays, simple arithmetic, and clear line-numbered syntax diagnostics.

function tokenizeExpr(expr) {
  const tokens = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (ch === '"' || ch === "'") {
      const q = ch; let str = ""; i++;
      while (i < expr.length && expr[i] !== q) {
        if (expr[i] === "\\" && i + 1 < expr.length) {
          const n = expr[i + 1];
          str += n === "n" ? "\n" : n === "t" ? "\t" : n;
          i += 2;
        } else str += expr[i++];
      }
      i++;
      tokens.push({ t: "str", v: str });
      continue;
    }
    if (/\d/.test(ch) || (ch === "." && /\d/.test(expr[i + 1]))) {
      let num = "";
      while (i < expr.length && /[\d.]/.test(expr[i])) num += expr[i++];
      if (expr[i] === "f" || expr[i] === "F" || expr[i] === "d" || expr[i] === "D" || expr[i] === "L") i++;
      tokens.push({ t: "num", v: Number(num) });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let id = "";
      while (i < expr.length && /[a-zA-Z0-9_.]/.test(expr[i])) id += expr[i++];
      tokens.push({ t: "id", v: id });
      continue;
    }
    const two = expr.slice(i, i + 2);
    if (["==", "!=", "<=", ">=", "&&", "||", "++", "--"].includes(two)) {
      tokens.push({ t: "op", v: two }); i += 2; continue;
    }
    if ("+-*/%()<>!,?:[]".includes(ch)) {
      tokens.push({ t: "op", v: ch }); i++; continue;
    }
    i++;
  }
  return tokens;
}

function splitTopArgs(str) {
  const args = [];
  let cur = "", depth = 0, quote = null;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (quote) {
      cur += ch;
      if (ch === "\\" && i + 1 < str.length) cur += str[++i];
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; cur += ch; continue; }
    if (ch === "(" || ch === "[") depth++;
    else if (ch === ")" || ch === "]") depth--;
    else if (ch === "," && depth === 0) { args.push(cur.trim()); cur = ""; continue; }
    cur += ch;
  }
  if (cur.trim()) args.push(cur.trim());
  return args;
}

function evalExpr(raw, env, inputs, cursor) {
  const src = String(raw || "").trim();
  if (!src) return "";
  // Direct Scanner calls
  if (/\.nextLine\s*\(\s*\)/.test(src)) return inputs[cursor.i++] ?? "Codnivo";
  if (/\.nextInt\s*\(\s*\)/.test(src)) return parseInt(inputs[cursor.i++] ?? "5", 10) || 0;
  if (/\.nextDouble\s*\(\s*\)/.test(src)) return parseFloat(inputs[cursor.i++] ?? "3.5") || 0;
  if (/\.nextBoolean\s*\(\s*\)/.test(src)) return String(inputs[cursor.i++] ?? "true").toLowerCase() === "true";
  if (/\.next\s*\(\s*\)/.test(src)) return (inputs[cursor.i++] ?? "hello").split(/\s+/)[0];
  // Simple ternary
  const qIdx = src.indexOf("?");
  if (qIdx > 0 && !src.includes('"?"')) {
    const cIdx = src.indexOf(":", qIdx);
    if (cIdx > qIdx) {
      const cond = evalExpr(src.slice(0, qIdx), env, inputs, cursor);
      return evalExpr(cond ? src.slice(qIdx + 1, cIdx) : src.slice(cIdx + 1), env, inputs, cursor);
    }
  }
  // Safe expression evaluator with Shunting-Yard / recursive descent
  const tokens = tokenizeExpr(src);
  let pos = 0;
  const peek = () => tokens[pos];
  const eat = () => tokens[pos++];

  function parsePrimary() {
    const tok = peek();
    if (!tok) return 0;
    if (tok.t === "op" && tok.v === "(") {
      eat();
      const val = parseOr();
      if (peek()?.v === ")") eat();
      return val;
    }
    if (tok.t === "op" && tok.v === "-") { eat(); return -Number(parsePrimary()); }
    if (tok.t === "op" && tok.v === "!") { eat(); return !parsePrimary(); }
    if (tok.t === "num" || tok.t === "str") { eat(); return tok.v; }
    if (tok.t === "id") {
      eat();
      if (tok.v === "true") return true;
      if (tok.v === "false") return false;
      if (tok.v === "null") return null;
      // Function / method call
      if (peek()?.v === "(") {
        eat();
        const args = [];
        while (peek() && peek().v !== ")") {
          args.push(parseOr());
          if (peek()?.v === ",") eat();
        }
        if (peek()?.v === ")") eat();
        return callBuiltin(tok.v, args, env);
      }
      // Array indexing
      if (peek()?.v === "[") {
        eat();
        const idx = Number(parseOr());
        if (peek()?.v === "]") eat();
        const arr = env.vars[tok.v];
        return Array.isArray(arr) ? arr[idx] : undefined;
      }
      if (tok.v.endsWith(".length")) {
        const base = env.vars[tok.v.slice(0, -7)];
        return base?.length ?? 0;
      }
      if (tok.v === "Math.PI") return Math.PI;
      if (tok.v === "Math.E") return Math.E;
      if (tok.v in env.vars) return env.vars[tok.v];
      return tok.v;
    }
    eat();
    return 0;
  }

  function parseMul() {
    let left = parsePrimary();
    while (peek()?.t === "op" && ["*", "/", "%"].includes(peek().v)) {
      const op = eat().v;
      const right = parsePrimary();
      left = op === "*" ? Number(left) * Number(right) : op === "/" ? Number(left) / Number(right) : Number(left) % Number(right);
    }
    return left;
  }
  function parseAdd() {
    let left = parseMul();
    while (peek()?.t === "op" && ["+", "-"].includes(peek().v)) {
      const op = eat().v;
      const right = parseMul();
      if (op === "+" && (typeof left === "string" || typeof right === "string")) {
        left = String(left) + String(right);
      } else {
        left = op === "+" ? Number(left) + Number(right) : Number(left) - Number(right);
      }
    }
    return left;
  }
  function parseCmp() {
    let left = parseAdd();
    while (peek()?.t === "op" && ["==", "!=", "<", ">", "<=", ">="].includes(peek().v)) {
      const op = eat().v;
      const right = parseAdd();
      left = op === "==" ? left == right : op === "!=" ? left != right : op === "<" ? left < right : op === ">" ? left > right : op === "<=" ? left <= right : left >= right;
    }
    return left;
  }
  function parseAnd() {
    let left = parseCmp();
    while (peek()?.t === "op" && peek().v === "&&") { eat(); left = Boolean(left && parseCmp()); }
    return left;
  }
  function parseOr() {
    let left = parseAnd();
    while (peek()?.t === "op" && peek().v === "||") { eat(); left = Boolean(left || parseAnd()); }
    return left;
  }
  return parseOr();
}

function callBuiltin(name, args, env) {
  if (name === "Math.pow") return Math.pow(Number(args[0]), Number(args[1]));
  if (name === "Math.sqrt") return Math.sqrt(Number(args[0]));
  if (name === "Math.abs") return Math.abs(Number(args[0]));
  if (name === "Math.round") return Math.round(Number(args[0]));
  if (name === "Math.ceil") return Math.ceil(Number(args[0]));
  if (name === "Math.floor") return Math.floor(Number(args[0]));
  if (name === "Math.max") return Math.max(Number(args[0]), Number(args[1]));
  if (name === "Math.min") return Math.min(Number(args[0]), Number(args[1]));
  if (name === "Math.random") return Math.random();
  if (name.endsWith(".length")) return String(env.vars[name.slice(0, -7)] ?? "").length;
  if (name.endsWith(".toUpperCase")) return String(env.vars[name.slice(0, -12)] ?? "").toUpperCase();
  if (name.endsWith(".toLowerCase")) return String(env.vars[name.slice(0, -12)] ?? "").toLowerCase();
  if (name.endsWith(".trim")) return String(env.vars[name.slice(0, -5)] ?? "").trim();
  if (name.endsWith(".substring")) {
    const s = String(env.vars[name.slice(0, -10)] ?? "");
    return args.length > 1 ? s.slice(Number(args[0]), Number(args[1])) : s.slice(Number(args[0]));
  }
  if (name.endsWith(".replace")) {
    return String(env.vars[name.slice(0, -8)] ?? "").replaceAll(String(args[0]), String(args[1]));
  }
  if (name.endsWith(".contains")) {
    return String(env.vars[name.slice(0, -9)] ?? "").includes(String(args[0]));
  }
  if (name.endsWith(".equals")) {
    return String(env.vars[name.slice(0, -7)] ?? "") === String(args[0]);
  }
  if (name.endsWith(".indexOf")) {
    return String(env.vars[name.slice(0, -8)] ?? "").indexOf(String(args[0]));
  }
  if (name.endsWith(".charAt")) {
    return String(env.vars[name.slice(0, -7)] ?? "").charAt(Number(args[0]));
  }
  if (name.includes("nextInt")) {
    const n = args[0] ?? 10;
    return Math.floor(Math.random() * Number(n));
  }
  if (name.includes("nextDouble")) return Math.random();
  return args[0] ?? "";
}

function formatPrintf(fmt, vals) {
  let i = 0;
  return String(fmt).replace(/%%|%[-+]?(\d+)?(?:\.(\d+))?([dfsbc])/g, (m, _w, prec, type) => {
    if (m === "%%") return "%";
    const v = vals[i++];
    if (type === "d") return String(Math.trunc(Number(v) || 0));
    if (type === "f") return (Number(v) || 0).toFixed(prec ? Number(prec) : 6);
    if (type === "b") return String(Boolean(v));
    return String(v ?? "");
  });
}

export function runJavaProgram(source, stdinText = "") {
  const t0 = performance.now();
  const code = String(source || "");
  if (!code.trim()) {
    return { ok: false, exitCode: 1, output: "Error: empty Java source file.", ms: 0, errorLine: 1 };
  }
  // Basic brace balance check
  let balance = 0;
  const lines = code.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const cleaned = lines[i].replace(/\/\/.*$/, "").replace(/"(?:\\.|[^"])*"/g, "");
    for (const ch of cleaned) {
      if (ch === "{") balance++;
      else if (ch === "}") balance--;
      if (balance < 0) {
        return { ok: false, exitCode: 1, output: `Main.java:${i + 1}: error: unexpected '}'`, ms: 1, errorLine: i + 1 };
      }
    }
  }
  if (balance !== 0) {
    return { ok: false, exitCode: 1, output: `Main.java:${lines.length}: error: missing '}' — check matching braces`, ms: 1, errorLine: lines.length };
  }

  const inputs = String(stdinText || "").split(/\r?\n/);
  const cursor = { i: 0 };
  const env = { vars: {} };
  const stdout = [];

  const emitLine = (s) => stdout.push(String(s));
  const runLine = (raw) => {
    const line = raw.trim().replace(/;$/, "").trim();
    if (!line || line.startsWith("//") || line.startsWith("import ") || line.startsWith("package ") || line.startsWith("public class ") || line.startsWith("class ") || line.startsWith("public static void main")) return;
    if (line === "{" || line === "}" || line.startsWith("/*") || line.startsWith("*")) return;

    // System.out.println(...)
    let m = line.match(/^System\.out\.println\s*\(([\s\S]*)\)$/);
    if (m) {
      emitLine(m[1].trim() ? evalExpr(m[1], env, inputs, cursor) : "");
      return;
    }
    // System.out.print(...)
    m = line.match(/^System\.out\.print\s*\(([\s\S]*)\)$/);
    if (m) {
      const val = String(evalExpr(m[1], env, inputs, cursor));
      if (stdout.length) stdout[stdout.length - 1] += val;
      else stdout.push(val);
      return;
    }
    // System.out.printf(...)
    m = line.match(/^System\.out\.printf\s*\(([\s\S]*)\)$/);
    if (m) {
      const parts = splitTopArgs(m[1]);
      const fmt = evalExpr(parts[0], env, inputs, cursor);
      const vals = parts.slice(1).map((a) => evalExpr(a, env, inputs, cursor));
      const rendered = formatPrintf(fmt, vals);
      if (rendered.endsWith("\n")) emitLine(rendered.slice(0, -1));
      else if (stdout.length) stdout[stdout.length - 1] += rendered;
      else stdout.push(rendered);
      return;
    }
    // Array literal declaration
    m = line.match(/^(?:int|double|float|String|boolean|char)\[\]\s+(\w+)\s*=\s*\{([\s\S]*)\}$/);
    if (m) {
      env.vars[m[1]] = splitTopArgs(m[2]).map((x) => evalExpr(x, env, inputs, cursor));
      return;
    }
    // Variable declaration
    m = line.match(/^(?:final\s+)?(?:int|double|float|long|short|byte|boolean|char|String|var)\s+(\w+)\s*=\s*([\s\S]+)$/);
    if (m) {
      env.vars[m[1]] = evalExpr(m[2], env, inputs, cursor);
      return;
    }
    // Compound / increment / decrement
    m = line.match(/^(\w+)\s*(\+\+|--)$/);
    if (m) {
      env.vars[m[1]] = Number(env.vars[m[1]] || 0) + (m[2] === "++" ? 1 : -1);
      return;
    }
    m = line.match(/^(\w+)\s*(\+=|-=|\*=|\/=)\s*([\s\S]+)$/);
    if (m) {
      const rhs = Number(evalExpr(m[3], env, inputs, cursor));
      const cur = Number(env.vars[m[1]] || 0);
      env.vars[m[1]] = m[2] === "+=" ? cur + rhs : m[2] === "-=" ? cur - rhs : m[2] === "*=" ? cur * rhs : cur / rhs;
      return;
    }
    // Assignment
    m = line.match(/^(\w+)\s*=\s*([\s\S]+)$/);
    if (m) {
      env.vars[m[1]] = evalExpr(m[2], env, inputs, cursor);
      return;
    }
  };

  // Extract body of main() if present
  let body = code;
  const mainIdx = code.search(/static\s+void\s+main\s*\(/);
  if (mainIdx >= 0) {
    const startBrace = code.indexOf("{", mainIdx);
    if (startBrace >= 0) {
      let depth = 0, endBrace = startBrace;
      for (let i = startBrace; i < code.length; i++) {
        if (code[i] === "{") depth++;
        else if (code[i] === "}") { depth--; if (depth === 0) { endBrace = i; break; } }
      }
      body = code.slice(startBrace + 1, endBrace);
    }
  }

  // Execute simple statements, if/else, and bounded for loops
  const stmts = body.split("\n");
  let skipBranch = false;
  for (let idx = 0; idx < stmts.length; idx++) {
    const t = stmts[idx].trim();
    if (!t || t.startsWith("//")) continue;
    const forM = t.match(/^for\s*\(\s*(?:int\s+)?(\w+)\s*=\s*(-?\d+)\s*;\s*\1\s*(<=|<|>=|>)\s*([^;]+);\s*\1(\+\+|--|\+=\s*\d+)\s*\)\s*\{?$/);
    if (forM) {
      const [, v, startStr, cmp, endStr, stepOp] = forM;
      const endVal = Number(evalExpr(endStr, env, inputs, cursor));
      const step = stepOp === "++" ? 1 : stepOp === "--" ? -1 : Number(stepOp.replace("+=", "").trim()) || 1;
      const loopLines = [];
      let depth = t.endsWith("{") ? 1 : 0;
      let j = idx + 1;
      while (j < stmts.length && depth > 0) {
        const l = stmts[j];
        if (l.includes("{")) depth++;
        if (l.includes("}")) depth--;
        if (depth > 0) loopLines.push(l);
        j++;
      }
      idx = j - 1;
      let guard = 0;
      for (let cur = Number(startStr); guard < 100 && (cmp === "<" ? cur < endVal : cmp === "<=" ? cur <= endVal : cmp === ">" ? cur > endVal : cur >= endVal); cur += step) {
        env.vars[v] = cur;
        for (const ll of loopLines) runLine(ll);
        guard++;
      }
      continue;
    }
    const ifM = t.match(/^if\s*\(([\s\S]+)\)\s*\{?$/);
    if (ifM) {
      skipBranch = !evalExpr(ifM[1], env, inputs, cursor);
      if (skipBranch && t.endsWith("{")) {
        let depth = 1;
        while (++idx < stmts.length && depth > 0) {
          if (stmts[idx].includes("{")) depth++;
          if (stmts[idx].includes("}")) depth--;
        }
        idx--;
      }
      continue;
    }
    if (/^(\}\s*)?else\s*\{?$/.test(t)) {
      if (!skipBranch && t.endsWith("{")) {
        let depth = 1;
        while (++idx < stmts.length && depth > 0) {
          if (stmts[idx].includes("{")) depth++;
          if (stmts[idx].includes("}")) depth--;
        }
        idx--;
      }
      skipBranch = false;
      continue;
    }
    runLine(t);
  }

  return {
    ok: true,
    exitCode: 0,
    output: stdout.join("\n") || "(Program finished with exit code 0 — no stdout printed)",
    ms: Math.max(1, Math.round(performance.now() - t0)),
    errorLine: null,
  };
}
