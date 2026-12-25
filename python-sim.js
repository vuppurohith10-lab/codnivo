// CSP-safe, zero-eval Python 3 interpreter for Codnivo's browser Python course.
// Supports core Python 3 syntax, OOP, decorators, exceptions, virtual files,
// safe offline stdlib modules (math, random, time, datetime, os, json, csv,
// string, threading, mock requests), and PyQt5 desktop preview descriptors.

const KEYWORDS = new Set([
  "False",
  "None",
  "True",
  "and",
  "as",
  "assert",
  "break",
  "case",
  "class",
  "continue",
  "def",
  "del",
  "elif",
  "else",
  "except",
  "finally",
  "for",
  "from",
  "global",
  "if",
  "import",
  "in",
  "is",
  "lambda",
  "match",
  "nonlocal",
  "not",
  "or",
  "pass",
  "raise",
  "return",
  "try",
  "while",
  "with",
  "yield",
]);

class PySignal {
  constructor(kind, value) {
    this.kind = kind;
    this.value = value;
  }
}

class PyError extends Error {
  constructor(type, message, line = 0) {
    super(message);
    this.pyType = type;
    this.pyLine = line;
  }
}

class PyTuple {
  constructor(items) {
    this.items = items;
  }
}

class PySet {
  constructor(items = []) {
    this.items = [];
    for (const v of items) this.add(v);
  }
  has(v) {
    return this.items.some((x) => pyEq(x, v));
  }
  add(v) {
    if (!this.has(v)) this.items.push(v);
  }
  delete(v) {
    const i = this.items.findIndex((x) => pyEq(x, v));
    if (i >= 0) {
      this.items.splice(i, 1);
      return true;
    }
    return false;
  }
}

class PyDict {
  constructor(entries = []) {
    this.entries = [];
    for (const [k, v] of entries) this.set(k, v);
  }
  find(k) {
    return this.entries.findIndex(([ek]) => pyEq(ek, k));
  }
  has(k) {
    return this.find(k) >= 0;
  }
  get(k, def = null) {
    const i = this.find(k);
    return i >= 0 ? this.entries[i][1] : def;
  }
  set(k, v) {
    const i = this.find(k);
    if (i >= 0) this.entries[i][1] = v;
    else this.entries.push([k, v]);
  }
  delete(k) {
    const i = this.find(k);
    if (i >= 0) {
      const val = this.entries[i][1];
      this.entries.splice(i, 1);
      return val;
    }
    return undefined;
  }
}

class PyKwargs {
  constructor(obj) {
    this.obj = obj;
  }
}

class PyFunc {
  constructor(name, params, body, closure, isNative = false, nativeFn = null) {
    this.name = name;
    this.params = params;
    this.body = body;
    this.closure = closure;
    this.isNative = isNative;
    this.nativeFn = nativeFn;
  }
}

class PyBoundMethod {
  constructor(fn, self) {
    this.fn = fn;
    this.self = self;
  }
}

class PyStaticMethod {
  constructor(fn) {
    this.fn = fn;
  }
}

class PyClassMethod {
  constructor(fn) {
    this.fn = fn;
  }
}

class PyProperty {
  constructor(getter, setter = null, deleter = null) {
    this.getter = getter;
    this.setter = setter;
    this.deleter = deleter;
  }
}

class PyClass {
  constructor(name, bases, dict) {
    this.name = name;
    this.bases = bases;
    this.dict = dict;
  }
  mro() {
    const out = [this];
    const seen = new Set([this]);
    const visit = (cls) => {
      for (const b of cls.bases || []) {
        if (b instanceof PyClass && !seen.has(b)) {
          seen.add(b);
          out.push(b);
          visit(b);
        }
      }
    };
    visit(this);
    return out;
  }
  lookup(name, startAfter = null) {
    const list = this.mro();
    let idx = 0;
    if (startAfter) {
      const pos = list.indexOf(startAfter);
      idx = pos >= 0 ? pos + 1 : 0;
    }
    for (let i = idx; i < list.length; i++) {
      if (Object.hasOwn(list[i].dict, name)) return list[i].dict[name];
    }
    return undefined;
  }
}

class PyInstance {
  constructor(cls) {
    this.__class__ = cls;
    this.__dict__ = Object.create(null);
  }
}

class PySuper {
  constructor(cls, self) {
    this.cls = cls;
    this.self = self;
  }
}

class PyModule {
  constructor(name, attrs) {
    this.name = name;
    this.attrs = attrs;
  }
}

class PyScope {
  constructor(parent = null, isFunc = false, ownerClass = null) {
    this.parent = parent;
    this.vars = Object.create(null);
    this.globals = new Set();
    this.nonlocals = new Set();
    this.isFunc = isFunc;
    this.ownerClass = ownerClass;
  }
  root() {
    let s = this;
    while (s.parent) s = s.parent;
    return s;
  }
  get(name) {
    if (this.globals.has(name)) {
      const r = this.root();
      if (Object.hasOwn(r.vars, name)) return r.vars[name];
      throw new PyError("NameError", `name '${name}' is not defined`);
    }
    let s = this;
    while (s) {
      if (Object.hasOwn(s.vars, name)) return s.vars[name];
      s = s.parent;
    }
    throw new PyError("NameError", `name '${name}' is not defined`);
  }
  set(name, val) {
    if (this.globals.has(name)) {
      this.root().vars[name] = val;
      return;
    }
    if (this.nonlocals.has(name)) {
      let s = this.parent;
      while (s) {
        if (Object.hasOwn(s.vars, name)) {
          s.vars[name] = val;
          return;
        }
        s = s.parent;
      }
    }
    this.vars[name] = val;
  }
  del(name) {
    if (Object.hasOwn(this.vars, name)) delete this.vars[name];
    else if (this.globals.has(name)) delete this.root().vars[name];
  }
}

class PyNumFloat {
  constructor(val) {
    this.val = val;
  }
}

function isFloat(v) {
  return v instanceof PyNumFloat;
}
function numVal(v) {
  if (v instanceof PyNumFloat) return v.val;
  if (typeof v === "boolean") return v ? 1 : 0;
  return v;
}
function isNum(v) {
  return (
    typeof v === "number" || typeof v === "boolean" || v instanceof PyNumFloat
  );
}
function mkFloat(n) {
  return new PyNumFloat(Number(n));
}
function mkInt(n) {
  return Math.trunc(Number(n));
}

function pyBool(v) {
  if (v === null || v === undefined || v === false) return false;
  if (v === true) return true;
  if (typeof v === "number") return v !== 0;
  if (v instanceof PyNumFloat) return v.val !== 0;
  if (typeof v === "string") return v.length > 0;
  if (Array.isArray(v)) return v.length > 0;
  if (v instanceof PyTuple || v instanceof PySet) return v.items.length > 0;
  if (v instanceof PyDict) return v.entries.length > 0;
  return true;
}

function pyEq(a, b) {
  if (a === b) return true;
  if (a === null || b === null) return a === b;
  if (isNum(a) && isNum(b)) return numVal(a) === numVal(b);
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((x, i) => pyEq(x, b[i]));
  }
  if (a instanceof PyTuple && b instanceof PyTuple) {
    return (
      a.items.length === b.items.length &&
      a.items.every((x, i) => pyEq(x, b.items[i]))
    );
  }
  if (a instanceof PySet && b instanceof PySet) {
    return (
      a.items.length === b.items.length && a.items.every((x) => b.has(x))
    );
  }
  if (a instanceof PyDict && b instanceof PyDict) {
    return (
      a.entries.length === b.entries.length &&
      a.entries.every(([k, v]) => b.has(k) && pyEq(v, b.get(k)))
    );
  }
  return false;
}

function pyRepr(v) {
  if (v === null || v === undefined) return "None";
  if (v === true) return "True";
  if (v === false) return "False";
  if (typeof v === "number") return String(v);
  if (v instanceof PyNumFloat) {
    if (Number.isNaN(v.val)) return "nan";
    if (!Number.isFinite(v.val)) return v.val > 0 ? "inf" : "-inf";
    const s = String(v.val);
    return /[.eE]/.test(s) ? s : s + ".0";
  }
  if (typeof v === "string") {
    return v.includes("'") && !v.includes('"')
      ? `"${v}"`
      : `'${v.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`;
  }
  if (Array.isArray(v)) return "[" + v.map(pyRepr).join(", ") + "]";
  if (v instanceof PyTuple) {
    if (v.items.length === 1) return "(" + pyRepr(v.items[0]) + ",)";
    return "(" + v.items.map(pyRepr).join(", ") + ")";
  }
  if (v instanceof PySet) {
    return v.items.length
      ? "{" + v.items.map(pyRepr).join(", ") + "}"
      : "set()";
  }
  if (v instanceof PyDict) {
    return (
      "{" +
      v.entries.map(([k, val]) => `${pyRepr(k)}: ${pyRepr(val)}`).join(", ") +
      "}"
    );
  }
  if (v instanceof PyClass) return `<class '${v.name}'>`;
  if (v instanceof PyInstance) return `<${v.__class__.name} object>`;
  if (v instanceof PyFunc) return `<function ${v.name}>`;
  if (v instanceof PyModule) return `<module '${v.name}'>`;
  return String(v);
}

function pyFormatValue(v, spec, interp) {
  if (!spec) return pyStr(v, interp);
  const m = spec.match(
    /^(?:([^<>=^])?([<>=^]))?([+\- ])?(#)?(0)?(\d+)?(,|_)?(?:\.(\d+))?([bcdeEfFgGnosxX%])?$/,
  );
  if (!m) return pyStr(v, interp);
  const [, fillRaw, alignRaw, sign, , zeroPad, widthStr, sep, precStr, type] =
    m;
  const width = widthStr ? Number(widthStr) : 0;
  const prec = precStr !== undefined ? Number(precStr) : undefined;
  let core = "";
  let isNumeric = false;
  if (isNum(v) || type) {
    isNumeric = isNum(v);
    const n = isNum(v) ? numVal(v) : Number(v);
    if (type === "f" || type === "F") {
      core = n.toFixed(prec ?? 6);
    } else if (type === "%") {
      core = (n * 100).toFixed(prec ?? 6) + "%";
    } else if (type === "d") {
      core = String(Math.trunc(n));
    } else if (type === "x") {
      core = Math.trunc(n).toString(16);
    } else if (type === "X") {
      core = Math.trunc(n).toString(16).toUpperCase();
    } else if (type === "b") {
      core = Math.trunc(n).toString(2);
    } else if (type === "o") {
      core = Math.trunc(n).toString(8);
    } else if (type === "e" || type === "E") {
      core = n.toExponential(prec ?? 6);
      if (type === "E") core = core.toUpperCase();
    } else if (type === "s") {
      const s = pyStr(v, interp);
      core = prec !== undefined ? s.slice(0, prec) : s;
      isNumeric = false;
    } else if (isNumeric) {
      core = prec !== undefined ? n.toPrecision(prec) : pyStr(v, interp);
    } else {
      const s = pyStr(v, interp);
      core = prec !== undefined ? s.slice(0, prec) : s;
    }
    if (isNumeric) {
      const neg = core.startsWith("-");
      let body = neg ? core.slice(1) : core;
      if (sep === "," || sep === "_") {
        const [ip, fp] = body.split(".");
        body =
          ip.replace(/\B(?=(\d{3})+(?!\d))/g, sep) +
          (fp !== undefined ? "." + fp : "");
      }
      const prefix = neg ? "-" : sign === "+" ? "+" : sign === " " ? " " : "";
      if (zeroPad && !alignRaw && width > prefix.length + body.length) {
        body = "0".repeat(width - prefix.length - body.length) + body;
      }
      core = prefix + body;
    }
  } else {
    const s = pyStr(v, interp);
    core = prec !== undefined ? s.slice(0, prec) : s;
  }
  if (width > core.length) {
    const fill = fillRaw || (zeroPad && isNumeric ? "0" : " ");
    const align = alignRaw || (isNumeric ? ">" : "<");
    const padLen = width - core.length;
    if (align === ">") core = fill.repeat(padLen) + core;
    else if (align === "<") core = core + fill.repeat(padLen);
    else if (align === "^") {
      const left = Math.floor(padLen / 2);
      core = fill.repeat(left) + core + fill.repeat(padLen - left);
    } else core = fill.repeat(padLen) + core;
  }
  return core;
}

function pyStr(v, interp = null) {
  if (typeof v === "string") return v;
  if (v === null || v === undefined) return "None";
  if (v === true) return "True";
  if (v === false) return "False";
  if (typeof v === "number") return String(v);
  if (v instanceof PyNumFloat) return pyRepr(v);
  if (v instanceof PyInstance && interp) {
    const dunder = v.__class__.lookup("__str__");
    if (dunder) {
      const res = interp.callValue(new PyBoundMethod(dunder, v), [], {});
      if (typeof res === "string") return res;
    }
  }
  return pyRepr(v);
}

function pyTypeName(v) {
  if (v === null || v === undefined) return "NoneType";
  if (typeof v === "boolean") return "bool";
  if (typeof v === "number") return "int";
  if (v instanceof PyNumFloat) return "float";
  if (typeof v === "string") return "str";
  if (Array.isArray(v)) return "list";
  if (v instanceof PyTuple) return "tuple";
  if (v instanceof PySet) return "set";
  if (v instanceof PyDict) return "dict";
  if (v instanceof PyInstance) return v.__class__.name;
  if (v instanceof PyClass) return "type";
  if (v instanceof PyFunc || v instanceof PyBoundMethod) return "function";
  if (v instanceof PyModule) return "module";
  return typeof v;
}

function toArray(v) {
  if (Array.isArray(v)) return v;
  if (v instanceof PyTuple || v instanceof PySet) return v.items;
  if (v instanceof PyDict) return v.entries.map(([k]) => k);
  if (typeof v === "string") return Array.from(v);
  throw new PyError(
    "TypeError",
    `'${pyTypeName(v)}' object is not iterable`,
  );
}

function pySlice(seq, start, stop, step) {
  const arr = typeof seq === "string" ? Array.from(seq) : toArray(seq);
  const len = arr.length;
  const st = step === null || step === undefined ? 1 : mkInt(step);
  if (st === 0) throw new PyError("ValueError", "slice step cannot be zero");
  let s, e;
  if (st > 0) {
    s = start === null || start === undefined ? 0 : mkInt(start);
    e = stop === null || stop === undefined ? len : mkInt(stop);
    if (s < 0) s += len;
    if (e < 0) e += len;
    s = Math.max(0, Math.min(len, s));
    e = Math.max(0, Math.min(len, e));
  } else {
    s = start === null || start === undefined ? len - 1 : mkInt(start);
    e = stop === null || stop === undefined ? -len - 1 : mkInt(stop);
    if (s < 0) s += len;
    if (e < 0) e += len;
    s = Math.max(-1, Math.min(len - 1, s));
    e = Math.max(-1, Math.min(len - 1, e));
  }
  const res = [];
  if (st > 0) for (let i = s; i < e; i += st) res.push(arr[i]);
  else for (let i = s; i > e; i += st) res.push(arr[i]);
  if (typeof seq === "string") return res.join("");
  if (seq instanceof PyTuple) return new PyTuple(res);
  return res;
}

// ---------- Tokenizer with INDENT / DEDENT ----------
function tokenize(src) {
  const tokens = [];
  const lines = src.replace(/\r\n?/g, "\n").split("\n");
  const indentStack = [0];
  let parenDepth = 0;

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    let raw = lines[lineIdx];
    const lineNo = lineIdx + 1;

    // Skip blank / comment-only lines when not inside parens
    if (parenDepth === 0) {
      const trimmed = raw.trimStart();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const spaces = raw.slice(0, raw.length - trimmed.length).replace(/\t/g, "    ").length;
      const top = indentStack[indentStack.length - 1];
      if (spaces > top) {
        indentStack.push(spaces);
        tokens.push({ type: "INDENT", value: spaces, line: lineNo });
      } else {
        while (spaces < indentStack[indentStack.length - 1]) {
          indentStack.pop();
          tokens.push({ type: "DEDENT", value: spaces, line: lineNo });
        }
        if (spaces !== indentStack[indentStack.length - 1]) {
          throw new PyError("IndentationError", "unindent does not match any outer indentation level", lineNo);
        }
      }
    }

    let i = 0;
    while (i < raw.length) {
      const ch = raw[i];
      if (ch === " " || ch === "\t") {
        i++;
        continue;
      }
      if (ch === "#") break;

      // Triple-quoted or single-quoted strings, optional f/r prefix
      if (
        ((ch === "f" || ch === "F" || ch === "r" || ch === "R" || ch === "b" || ch === "B") &&
          (raw[i + 1] === '"' || raw[i + 1] === "'")) ||
        ch === '"' ||
        ch === "'"
      ) {
        let prefix = "";
        if (ch !== '"' && ch !== "'") {
          prefix = ch.toLowerCase();
          i++;
        }
        const q = raw[i];
        const triple = raw.slice(i, i + 3) === q + q + q;
        i += triple ? 3 : 1;
        let str = "";
        while (true) {
          if (i >= raw.length) {
            if (triple && lineIdx + 1 < lines.length) {
              str += "\n";
              lineIdx++;
              raw = lines[lineIdx];
              i = 0;
              continue;
            }
            throw new PyError("SyntaxError", "unterminated string literal", lineNo);
          }
          if (triple && raw.slice(i, i + 3) === q + q + q) {
            i += 3;
            break;
          }
          if (!triple && raw[i] === q) {
            i++;
            break;
          }
          if (raw[i] === "\\" && prefix !== "r") {
            const nxt = raw[i + 1];
            const map = { n: "\n", t: "\t", r: "\r", "\\": "\\", "'": "'", '"': '"' };
            str += Object.hasOwn(map, nxt) ? map[nxt] : "\\" + (nxt ?? "");
            i += 2;
          } else {
            str += raw[i++];
          }
        }
        tokens.push({
          type: prefix === "f" ? "FSTRING" : "STRING",
          value: str,
          line: lineNo,
        });
        continue;
      }

      // Numbers
      if (/\d/.test(ch) || (ch === "." && /\d/.test(raw[i + 1] || ""))) {
        let j = i;
        let isFl = false;
        while (j < raw.length && /[\d_]/.test(raw[j])) j++;
        if (raw[j] === "." && raw[j + 1] !== ".") {
          isFl = true;
          j++;
          while (j < raw.length && /[\d_]/.test(raw[j])) j++;
        }
        if (raw[j] === "e" || raw[j] === "E") {
          isFl = true;
          j++;
          if (raw[j] === "+" || raw[j] === "-") j++;
          while (j < raw.length && /\d/.test(raw[j])) j++;
        }
        const numText = raw.slice(i, j).replace(/_/g, "");
        tokens.push({
          type: "NUMBER",
          value: isFl ? mkFloat(Number(numText)) : Number(numText),
          line: lineNo,
        });
        i = j;
        continue;
      }

      // Identifiers & keywords
      if (/[a-zA-Z_]/.test(ch)) {
        let j = i;
        while (j < raw.length && /[a-zA-Z0-9_]/.test(raw[j])) j++;
        const word = raw.slice(i, j);
        tokens.push({
          type: KEYWORDS.has(word) ? "KW" : "ID",
          value: word,
          line: lineNo,
        });
        i = j;
        continue;
      }

      // Multi-char operators
      const three = raw.slice(i, i + 3);
      if (["//=", "**="].includes(three)) {
        tokens.push({ type: "OP", value: three, line: lineNo });
        i += 3;
        continue;
      }
      const two = raw.slice(i, i + 2);
      if (
        ["==", "!=", "<=", ">=", "//", "**", "+=", "-=", "*=", "/=", "%=", "->"].includes(
          two,
        )
      ) {
        tokens.push({ type: "OP", value: two, line: lineNo });
        i += 2;
        continue;
      }

      if (ch === "(" || ch === "[" || ch === "{") parenDepth++;
      if (ch === ")" || ch === "]" || ch === "}")
        parenDepth = Math.max(0, parenDepth - 1);
      tokens.push({ type: "OP", value: ch, line: lineNo });
      i++;
    }

    if (parenDepth === 0) {
      tokens.push({ type: "NEWLINE", value: "\n", line: lineNo });
    }
  }

  while (indentStack.length > 1) {
    indentStack.pop();
    tokens.push({ type: "DEDENT", value: 0, line: lines.length });
  }
  tokens.push({ type: "EOF", value: "", line: lines.length });
  return tokens;
}

// ---------- Recursive-Descent Parser ----------
function parse(tokens) {
  let pos = 0;
  const peek = (off = 0) => tokens[pos + off] || tokens[tokens.length - 1];
  const next = () => tokens[pos++];
  const match = (type, value) => {
    const t = peek();
    if (t.type === type && (value === undefined || t.value === value)) {
      pos++;
      return t;
    }
    return null;
  };
  const expect = (type, value) => {
    const t = match(type, value);
    if (!t) {
      const got = peek();
      throw new PyError(
        "SyntaxError",
        `expected ${value ?? type}, got '${got.value || got.type}'`,
        got.line,
      );
    }
    return t;
  };
  const skipNewlines = () => {
    while (peek().type === "NEWLINE") next();
  };

  function parseProgram() {
    const body = [];
    skipNewlines();
    while (peek().type !== "EOF") {
      body.push(...parseStmt());
      skipNewlines();
    }
    return { type: "Program", body };
  }

  function parseSuite() {
    if (peek().type === "NEWLINE") {
      skipNewlines();
      expect("INDENT");
      const body = [];
      skipNewlines();
      while (peek().type !== "DEDENT" && peek().type !== "EOF") {
        body.push(...parseStmt());
        skipNewlines();
      }
      if (peek().type === "DEDENT") next();
      return body;
    }
    return parseSimpleStmt();
  }

  function parseStmt() {
    const t = peek();
    if (t.type === "OP" && t.value === "@") {
      const decorators = [];
      while (match("OP", "@")) {
        decorators.push(parseExpr());
        skipNewlines();
      }
      const stmts = parseStmt();
      if (stmts[0] && (stmts[0].type === "Def" || stmts[0].type === "Class")) {
        stmts[0].decorators = decorators;
      }
      return stmts;
    }
    if (t.type === "KW") {
      if (t.value === "def") return [parseDef()];
      if (t.value === "class") return [parseClass()];
      if (t.value === "if") return [parseIf()];
      if (t.value === "while") return [parseWhile()];
      if (t.value === "for") return [parseFor()];
      if (t.value === "match") return [parseMatch()];
      if (t.value === "try") return [parseTry()];
      if (t.value === "with") return [parseWith()];
    }
    return parseSimpleStmt();
  }

  function parseSimpleStmt() {
    const out = [];
    out.push(parseSmallStmt());
    while (match("OP", ";")) {
      if (peek().type === "NEWLINE" || peek().type === "EOF") break;
      out.push(parseSmallStmt());
    }
    if (peek().type === "NEWLINE") next();
    return out;
  }

  function parseSmallStmt() {
    const t = peek();
    if (t.type === "KW") {
      if (t.value === "pass") {
        next();
        return { type: "Pass", line: t.line };
      }
      if (t.value === "break") {
        next();
        return { type: "Break", line: t.line };
      }
      if (t.value === "continue") {
        next();
        return { type: "Continue", line: t.line };
      }
      if (t.value === "return") {
        next();
        if (
          peek().type === "NEWLINE" ||
          peek().type === "EOF" ||
          (peek().type === "OP" && peek().value === ";")
        )
          return { type: "Return", value: null, line: t.line };
        return { type: "Return", value: parseTupleOrExpr(), line: t.line };
      }
      if (t.value === "raise") {
        next();
        if (peek().type === "NEWLINE" || peek().type === "EOF")
          return { type: "Raise", value: null, line: t.line };
        return { type: "Raise", value: parseExpr(), line: t.line };
      }
      if (t.value === "global" || t.value === "nonlocal") {
        next();
        const names = [expect("ID").value];
        while (match("OP", ",")) names.push(expect("ID").value);
        return {
          type: t.value === "global" ? "Global" : "Nonlocal",
          names,
          line: t.line,
        };
      }
      if (t.value === "del") {
        next();
        const target = parsePostfix();
        return { type: "Del", target, line: t.line };
      }
      if (t.value === "import") {
        next();
        const items = [];
        do {
          const mod = [expect("ID").value];
          while (match("OP", ".")) mod.push(expect("ID").value);
          const alias = match("KW", "as") ? expect("ID").value : null;
          items.push({ mod: mod.join("."), alias });
        } while (match("OP", ","));
        return { type: "Import", items, line: t.line };
      }
      if (t.value === "from") {
        next();
        const mod = [expect("ID").value];
        while (match("OP", ".")) mod.push(expect("ID").value);
        expect("KW", "import");
        const hasParen = !!match("OP", "(");
        const items = [];
        if (match("OP", "*")) {
          items.push({ name: "*", alias: null });
        } else {
          do {
            if (hasParen && peek().type === "OP" && peek().value === ")") break;
            const name = expect("ID").value;
            const alias = match("KW", "as") ? expect("ID").value : null;
            items.push({ name, alias });
          } while (match("OP", ","));
        }
        if (hasParen) expect("OP", ")");
        return { type: "FromImport", mod: mod.join("."), items, line: t.line };
      }
      if (t.value === "assert") {
        next();
        const test = parseExpr();
        const msg = match("OP", ",") ? parseExpr() : null;
        return { type: "Assert", test, msg, line: t.line };
      }
    }

    const left = parseTupleOrExpr();
    if (match("OP", ":")) {
      // Type annotation, optionally with assignment
      parseExpr();
      if (match("OP", "=")) {
        return {
          type: "Assign",
          targets: [left],
          value: parseTupleOrExpr(),
          line: t.line,
        };
      }
      return { type: "Pass", line: t.line };
    }
    const opTok = peek();
    if (
      opTok.type === "OP" &&
      ["+=", "-=", "*=", "/=", "//=", "%=", "**="].includes(opTok.value)
    ) {
      next();
      return {
        type: "AugAssign",
        target: left,
        op: opTok.value.slice(0, -1),
        value: parseTupleOrExpr(),
        line: t.line,
      };
    }
    if (match("OP", "=")) {
      const targets = [left];
      let val = parseTupleOrExpr();
      while (match("OP", "=")) {
        targets.push(val);
        val = parseTupleOrExpr();
      }
      return { type: "Assign", targets, value: val, line: t.line };
    }
    return { type: "ExprStmt", expr: left, line: t.line };
  }

  function parseDef() {
    const start = expect("KW", "def");
    const name = expect("ID").value;
    expect("OP", "(");
    const params = parseParamList();
    expect("OP", ")");
    if (match("OP", "->")) parseExpr();
    expect("OP", ":");
    const body = parseSuite();
    return { type: "Def", name, params, body, decorators: [], line: start.line };
  }

  function parseParamList() {
    const params = [];
    while (peek().type !== "OP" || peek().value !== ")") {
      if (match("OP", "**")) {
        params.push({ name: expect("ID").value, kind: "kwargs" });
      } else if (match("OP", "*")) {
        if (peek().type === "ID") {
          params.push({ name: expect("ID").value, kind: "vararg" });
        }
      } else {
        const name = expect("ID").value;
        if (match("OP", ":")) parseExpr();
        const def = match("OP", "=") ? parseExpr() : null;
        params.push({ name, kind: "pos", default: def });
      }
      if (!match("OP", ",")) break;
    }
    return params;
  }

  function parseClass() {
    const start = expect("KW", "class");
    const name = expect("ID").value;
    const bases = [];
    if (match("OP", "(")) {
      while (peek().type !== "OP" || peek().value !== ")") {
        bases.push(parseExpr());
        if (!match("OP", ",")) break;
      }
      expect("OP", ")");
    }
    expect("OP", ":");
    const body = parseSuite();
    return { type: "Class", name, bases, body, decorators: [], line: start.line };
  }

  function parseIf() {
    const start = expect("KW", "if");
    const branches = [];
    const cond = parseExpr();
    expect("OP", ":");
    branches.push({ cond, body: parseSuite() });
    skipNewlines();
    while (match("KW", "elif")) {
      const ec = parseExpr();
      expect("OP", ":");
      branches.push({ cond: ec, body: parseSuite() });
      skipNewlines();
    }
    let orelse = [];
    if (match("KW", "else")) {
      expect("OP", ":");
      orelse = parseSuite();
    }
    return { type: "If", branches, orelse, line: start.line };
  }

  function parseWhile() {
    const start = expect("KW", "while");
    const cond = parseExpr();
    expect("OP", ":");
    const body = parseSuite();
    let orelse = [];
    skipNewlines();
    if (match("KW", "else")) {
      expect("OP", ":");
      orelse = parseSuite();
    }
    return { type: "While", cond, body, orelse, line: start.line };
  }

  function parseFor() {
    const start = expect("KW", "for");
    const target = parseTargetList();
    expect("KW", "in");
    const iter = parseTupleOrExpr();
    expect("OP", ":");
    const body = parseSuite();
    let orelse = [];
    skipNewlines();
    if (match("KW", "else")) {
      expect("OP", ":");
      orelse = parseSuite();
    }
    return { type: "For", target, iter, body, orelse, line: start.line };
  }

  function parseTargetList() {
    const first = parsePostfix();
    if (!match("OP", ",")) return first;
    const items = [first];
    while (peek().type !== "KW" || peek().value !== "in") {
      items.push(parsePostfix());
      if (!match("OP", ",")) break;
    }
    return { type: "Tuple", items };
  }

  function parseMatch() {
    const start = expect("KW", "match");
    const subject = parseExpr();
    expect("OP", ":");
    skipNewlines();
    expect("INDENT");
    const cases = [];
    skipNewlines();
    while (match("KW", "case")) {
      const patterns = [];
      let isWildcard = false;
      do {
        if (peek().type === "ID" && peek().value === "_") {
          next();
          isWildcard = true;
        } else {
          patterns.push(parseExpr());
        }
      } while (match("OP", "|"));
      const guard = match("KW", "if") ? parseExpr() : null;
      expect("OP", ":");
      const body = parseSuite();
      cases.push({ patterns, isWildcard, guard, body });
      skipNewlines();
    }
    if (peek().type === "DEDENT") next();
    return { type: "Match", subject, cases, line: start.line };
  }

  function parseTry() {
    const start = expect("KW", "try");
    expect("OP", ":");
    const body = parseSuite();
    const handlers = [];
    skipNewlines();
    while (match("KW", "except")) {
      let excType = null;
      let excName = null;
      if (peek().type !== "OP" || peek().value !== ":") {
        excType = parseExpr();
        if (match("KW", "as")) excName = expect("ID").value;
      }
      expect("OP", ":");
      handlers.push({ excType, excName, body: parseSuite() });
      skipNewlines();
    }
    let orelse = [];
    if (match("KW", "else")) {
      expect("OP", ":");
      orelse = parseSuite();
      skipNewlines();
    }
    let finalbody = [];
    if (match("KW", "finally")) {
      expect("OP", ":");
      finalbody = parseSuite();
    }
    return { type: "Try", body, handlers, orelse, finalbody, line: start.line };
  }

  function parseWith() {
    const start = expect("KW", "with");
    const ctx = parseExpr();
    const alias = match("KW", "as") ? expect("ID").value : null;
    expect("OP", ":");
    const body = parseSuite();
    return { type: "With", ctx, alias, body, line: start.line };
  }

  function parseTupleOrExpr() {
    const first = parseExpr();
    if (!match("OP", ",")) return first;
    const items = [first];
    while (
      peek().type !== "NEWLINE" &&
      peek().type !== "EOF" &&
      !(peek().type === "OP" && ["=", ";", ":", ")"].includes(peek().value))
    ) {
      items.push(parseExpr());
      if (!match("OP", ",")) break;
    }
    return { type: "Tuple", items };
  }

  function parseExpr() {
    if (match("KW", "lambda")) {
      const params = [];
      while (peek().type !== "OP" || peek().value !== ":") {
        params.push({ name: expect("ID").value, kind: "pos", default: match("OP", "=") ? parseExpr() : null });
        if (!match("OP", ",")) break;
      }
      expect("OP", ":");
      return { type: "Lambda", params, body: parseExpr() };
    }
    const expr = parseOr();
    if (match("KW", "if")) {
      const cond = parseOr();
      expect("KW", "else");
      const orelse = parseExpr();
      return { type: "Ternary", cond, body: expr, orelse };
    }
    return expr;
  }

  function parseOr() {
    let left = parseAnd();
    while (match("KW", "or")) left = { type: "BoolOp", op: "or", left, right: parseAnd() };
    return left;
  }
  function parseAnd() {
    let left = parseNot();
    while (match("KW", "and")) left = { type: "BoolOp", op: "and", left, right: parseNot() };
    return left;
  }
  function parseNot() {
    if (match("KW", "not")) return { type: "Unary", op: "not", expr: parseNot() };
    return parseCmp();
  }
  function parseCmp() {
    let left = parseBitOr();
    const ops = [];
    const rights = [];
    while (true) {
      const t = peek();
      if (t.type === "OP" && ["==", "!=", "<", "<=", ">", ">="].includes(t.value)) {
        ops.push(next().value);
        rights.push(parseBitOr());
      } else if (t.type === "KW" && t.value === "in") {
        next();
        ops.push("in");
        rights.push(parseBitOr());
      } else if (t.type === "KW" && t.value === "not" && peek(1).type === "KW" && peek(1).value === "in") {
        next();
        next();
        ops.push("not in");
        rights.push(parseBitOr());
      } else if (t.type === "KW" && t.value === "is") {
        next();
        if (match("KW", "not")) ops.push("is not");
        else ops.push("is");
        rights.push(parseBitOr());
      } else break;
    }
    if (!ops.length) return left;
    return { type: "Compare", left, ops, rights };
  }
  function parseBitOr() {
    let left = parseBitAnd();
    while (match("OP", "|")) left = { type: "BinOp", op: "|", left, right: parseBitAnd() };
    return left;
  }
  function parseBitAnd() {
    let left = parseAdd();
    while (match("OP", "&")) left = { type: "BinOp", op: "&", left, right: parseAdd() };
    return left;
  }
  function parseAdd() {
    let left = parseMul();
    while (peek().type === "OP" && (peek().value === "+" || peek().value === "-")) {
      left = { type: "BinOp", op: next().value, left, right: parseMul() };
    }
    return left;
  }
  function parseMul() {
    let left = parseUnary();
    while (peek().type === "OP" && ["*", "/", "//", "%"].includes(peek().value)) {
      left = { type: "BinOp", op: next().value, left, right: parseUnary() };
    }
    return left;
  }
  function parseUnary() {
    if (peek().type === "OP" && (peek().value === "-" || peek().value === "+")) {
      return { type: "Unary", op: next().value, expr: parseUnary() };
    }
    return parsePow();
  }
  function parsePow() {
    const left = parsePostfix();
    if (match("OP", "**")) return { type: "BinOp", op: "**", left, right: parseUnary() };
    return left;
  }
  function parsePostfix() {
    let expr = parsePrimary();
    while (true) {
      if (match("OP", ".")) {
        const attr = expect("ID").value;
        expr = { type: "Attr", obj: expr, attr };
      } else if (match("OP", "[")) {
        let start = null, stop = null, step = null, isSlice = false;
        if (peek().type === "OP" && peek().value === ":") {
          isSlice = true;
        } else {
          start = parseExpr();
        }
        if (match("OP", ":")) {
          isSlice = true;
          if (!(peek().type === "OP" && (peek().value === ":" || peek().value === "]"))) {
            stop = parseExpr();
          }
          if (match("OP", ":")) {
            if (!(peek().type === "OP" && peek().value === "]")) {
              step = parseExpr();
            }
          }
        }
        expect("OP", "]");
        expr = isSlice
          ? { type: "Slice", obj: expr, start, stop, step }
          : { type: "Subscript", obj: expr, index: start };
      } else if (match("OP", "(")) {
        const args = [];
        const kwargs = [];
        let starArgs = null;
        while (peek().type !== "OP" || peek().value !== ")") {
          if (match("OP", "**")) {
            kwargs.push({ spread: parseExpr() });
          } else if (match("OP", "*")) {
            starArgs = parseExpr();
          } else if (
            peek().type === "ID" &&
            peek(1).type === "OP" &&
            peek(1).value === "="
          ) {
            const k = next().value;
            next();
            kwargs.push({ key: k, value: parseExpr() });
          } else {
            const val = parseExpr();
            if (peek().type === "KW" && peek().value === "for") {
              const clauses = parseCompClauses();
              args.push({ type: "ListComp", elt: val, clauses });
            } else {
              args.push(val);
            }
          }
          if (!match("OP", ",")) break;
        }
        expect("OP", ")");
        expr = { type: "Call", fn: expr, args, kwargs, starArgs };
      } else break;
    }
    return expr;
  }

  function parseCompClauses() {
    const clauses = [];
    while (match("KW", "for")) {
      const target = parseTargetList();
      expect("KW", "in");
      const iter = parseOr();
      const ifs = [];
      while (match("KW", "if")) ifs.push(parseOr());
      clauses.push({ target, iter, ifs });
    }
    return clauses;
  }

  function parsePrimary() {
    const t = peek();
    if (t.type === "NUMBER") {
      next();
      return { type: "Lit", value: t.value };
    }
    if (t.type === "STRING") {
      next();
      let val = t.value;
      while (peek().type === "STRING") val += next().value;
      return { type: "Lit", value: val };
    }
    if (t.type === "FSTRING") {
      next();
      return { type: "FString", value: t.value, line: t.line };
    }
    if (t.type === "KW") {
      if (t.value === "True") { next(); return { type: "Lit", value: true }; }
      if (t.value === "False") { next(); return { type: "Lit", value: false }; }
      if (t.value === "None") { next(); return { type: "Lit", value: null }; }
    }
    if (t.type === "ID") {
      next();
      return { type: "Name", id: t.value, line: t.line };
    }
    if (match("OP", "(")) {
      if (match("OP", ")")) return { type: "Tuple", items: [] };
      const first = parseExpr();
      if (peek().type === "KW" && peek().value === "for") {
        const clauses = parseCompClauses();
        expect("OP", ")");
        return { type: "ListComp", elt: first, clauses };
      }
      if (match("OP", ",")) {
        const items = [first];
        while (peek().type !== "OP" || peek().value !== ")") {
          items.push(parseExpr());
          if (!match("OP", ",")) break;
        }
        expect("OP", ")");
        return { type: "Tuple", items };
      }
      expect("OP", ")");
      return first;
    }
    if (match("OP", "[")) {
      if (match("OP", "]")) return { type: "List", items: [] };
      const first = parseExpr();
      if (peek().type === "KW" && peek().value === "for") {
        const clauses = parseCompClauses();
        expect("OP", "]");
        return { type: "ListComp", elt: first, clauses };
      }
      const items = [first];
      while (match("OP", ",")) {
        if (peek().type === "OP" && peek().value === "]") break;
        items.push(parseExpr());
      }
      expect("OP", "]");
      return { type: "List", items };
    }
    if (match("OP", "{")) {
      if (match("OP", "}")) return { type: "Dict", entries: [] };
      const first = parseExpr();
      if (match("OP", ":")) {
        const firstVal = parseExpr();
        if (peek().type === "KW" && peek().value === "for") {
          const clauses = parseCompClauses();
          expect("OP", "}");
          return { type: "DictComp", key: first, value: firstVal, clauses };
        }
        const entries = [[first, firstVal]];
        while (match("OP", ",")) {
          if (peek().type === "OP" && peek().value === "}") break;
          const k = parseExpr();
          expect("OP", ":");
          const v = parseExpr();
          entries.push([k, v]);
        }
        expect("OP", "}");
        return { type: "Dict", entries };
      } else {
        if (peek().type === "KW" && peek().value === "for") {
          const clauses = parseCompClauses();
          expect("OP", "}");
          return { type: "SetComp", elt: first, clauses };
        }
        const items = [first];
        while (match("OP", ",")) {
          if (peek().type === "OP" && peek().value === "}") break;
          items.push(parseExpr());
        }
        expect("OP", "}");
        return { type: "Set", items };
      }
    }
    throw new PyError("SyntaxError", `unexpected token '${t.value || t.type}'`, t.line);
  }

  return parseProgram();
}

// ---------- Seeded deterministic PRNG (so quizzes/tests can optionally seed) ----------
function makeRng(seed) {
  let s = seed === undefined ? (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0 : (Number(seed) >>> 0);
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- Offline mock API data for requests.get() ----------
const MOCK_POKEMON = {
  pikachu: { name: "pikachu", id: 25, height: 4, weight: 60 },
  charizard: { name: "charizard", id: 6, height: 17, weight: 905 },
  bulbasaur: { name: "bulbasaur", id: 1, height: 7, weight: 69 },
  squirtle: { name: "squirtle", id: 7, height: 5, weight: 90 },
  eevee: { name: "eevee", id: 133, height: 3, weight: 65 },
  typhlosion: { name: "typhlosion", id: 157, height: 17, weight: 795 },
};

const MOCK_WEATHER = {
  london: { name: "London", tempC: 14, desc: "scattered clouds", id: 802 },
  tokyo: { name: "Tokyo", tempC: 21, desc: "clear sky", id: 800 },
  hyderabad: { name: "Hyderabad", tempC: 31, desc: "sunny", id: 800 },
  newyork: { name: "New York", tempC: 18, desc: "light rain", id: 500 },
  delhi: { name: "Delhi", tempC: 29, desc: "haze", id: 721 },
  bengaluru: { name: "Bengaluru", tempC: 24, desc: "few clouds", id: 801 },
  paris: { name: "Paris", tempC: 16, desc: "overcast clouds", id: 804 },
};

function toPyValue(x) {
  if (x === null || x === undefined) return null;
  if (typeof x === "boolean" || typeof x === "string") return x;
  if (typeof x === "number") return Number.isInteger(x) ? x : mkFloat(x);
  if (Array.isArray(x)) return x.map(toPyValue);
  if (typeof x === "object") {
    return new PyDict(Object.entries(x).map(([k, v]) => [k, toPyValue(v)]));
  }
  return String(x);
}

// ---------- Virtual File Handle ----------
class PyFile {
  constructor(fs, path, mode) {
    this.fs = fs;
    this.path = path;
    this.mode = mode;
    this.closed = false;
    if (mode.includes("r") && !Object.hasOwn(fs, path)) {
      throw new PyError("FileNotFoundError", `No such file or directory: '${path}'`);
    }
    if (mode.includes("x") && Object.hasOwn(fs, path)) {
      throw new PyError("FileExistsError", `File exists: '${path}'`);
    }
    if (mode.includes("w") || mode.includes("x")) fs[path] = "";
    else if (mode.includes("a") && !Object.hasOwn(fs, path)) fs[path] = "";
  }
  write(text) {
    this.fs[this.path] = (this.fs[this.path] || "") + String(text);
    return String(text).length;
  }
  read() {
    return this.fs[this.path] ?? "";
  }
  readlines() {
    const content = this.read();
    return content ? content.split(/(?<=\n)/) : [];
  }
  close() {
    this.closed = true;
  }
}

// ---------- Main Interpreter ----------
export function runPython(code, stdinText = "", options = {}) {
  const maxSteps = options.maxSteps ?? 45000;
  const maxOutput = options.maxOutput ?? 20000;
  let steps = 0;
  let output = "";
  const stdoutLines = [];
  const stdinLines = String(stdinText ?? "")
    .replace(/\r\n?/g, "\n")
    .split("\n");
  if (stdinLines.length === 1 && stdinLines[0] === "") stdinLines.length = 0;
  let stdinIdx = 0;
  const files = {
    "stuff/test.txt": "Hello from Codnivo virtual file!\nLine 2: Python File I/O",
    "output.txt": "Pizza\nBurger\nSalad\n",
    ...(options.files || {}),
  };
  const rng = makeRng(options.seed);
  const guiState = { windows: [] };
  const apiNotes = [];

  const emit = (text) => {
    if (output.length >= maxOutput) return;
    output += text;
    if (output.length > maxOutput) output = output.slice(0, maxOutput) + "\n…[output truncated]";
  };

  const step = (line) => {
    steps++;
    if (steps > maxSteps) {
      throw new PyError(
        "RuntimeError",
        `Stopped after ${maxSteps} steps to prevent an infinite loop.`,
        line,
      );
    }
  };

  const globalScope = new PyScope(null, false);

  const interp = {
    callValue(fn, args, kwargs) {
      if (fn instanceof PyBoundMethod) {
        return interp.callValue(fn.fn, [fn.self, ...args], kwargs);
      }
      if (fn instanceof PyStaticMethod) {
        return interp.callValue(fn.fn, args, kwargs);
      }
      if (fn instanceof PyClass) {
        const inst = new PyInstance(fn);
        const init = fn.lookup("__init__");
        if (init) interp.callValue(new PyBoundMethod(init, inst), args, kwargs);
        return inst;
      }
      if (!(fn instanceof PyFunc)) {
        throw new PyError("TypeError", `'${pyTypeName(fn)}' object is not callable`);
      }
      if (fn.isNative) {
        return fn.nativeFn(args, kwargs || {});
      }
      const scope = new PyScope(fn.closure, true);
      let posIdx = 0;
      const usedKw = new Set();
      let varargName = null;
      let kwargName = null;
      for (const p of fn.params) {
        if (p.kind === "vararg") {
          varargName = p.name;
        } else if (p.kind === "kwargs") {
          kwargName = p.name;
        } else if (posIdx < args.length) {
          scope.vars[p.name] = args[posIdx++];
        } else if (Object.hasOwn(kwargs || {}, p.name)) {
          scope.vars[p.name] = kwargs[p.name];
          usedKw.add(p.name);
        } else if (p.default) {
          scope.vars[p.name] = evalExpr(p.default, fn.closure);
        } else {
          throw new PyError(
            "TypeError",
            `${fn.name}() missing required argument: '${p.name}'`,
          );
        }
      }
      if (varargName) scope.vars[varargName] = new PyTuple(args.slice(posIdx));
      if (kwargName) {
        const entries = Object.entries(kwargs || {})
          .filter(([k]) => !usedKw.has(k))
          .map(([k, v]) => [k, v]);
        scope.vars[kwargName] = new PyDict(entries);
      }
      try {
        execBlock(fn.body, scope);
      } catch (sig) {
        if (sig instanceof PySignal && sig.kind === "return") return sig.value;
        throw sig;
      }
      return null;
    },
  };

  function nativeFn(name, fn) {
    return new PyFunc(name, [], [], null, true, fn);
  }

  function makeClass(name, bases, rawMethods) {
    const dict = Object.create(null);
    for (const [k, v] of Object.entries(rawMethods)) dict[k] = v;
    return new PyClass(name, bases, dict);
  }

  // ---------- Mock Stdlib Modules ----------
  function makeModules() {
    const mathMod = new PyModule("math", {
      pi: mkFloat(Math.PI),
      e: mkFloat(Math.E),
      sqrt: nativeFn("sqrt", ([x]) => mkFloat(Math.sqrt(numVal(x)))),
      ceil: nativeFn("ceil", ([x]) => mkInt(Math.ceil(numVal(x)))),
      floor: nativeFn("floor", ([x]) => mkInt(Math.floor(numVal(x)))),
      pow: nativeFn("pow", ([a, b]) => mkFloat(Math.pow(numVal(a), numVal(b)))),
      fabs: nativeFn("fabs", ([x]) => mkFloat(Math.abs(numVal(x)))),
      sin: nativeFn("sin", ([x]) => mkFloat(Math.sin(numVal(x)))),
      cos: nativeFn("cos", ([x]) => mkFloat(Math.cos(numVal(x)))),
      tan: nativeFn("tan", ([x]) => mkFloat(Math.tan(numVal(x)))),
      log: nativeFn("log", ([x, b]) =>
        mkFloat(b === undefined ? Math.log(numVal(x)) : Math.log(numVal(x)) / Math.log(numVal(b))),
      ),
      trunc: nativeFn("trunc", ([x]) => mkInt(Math.trunc(numVal(x)))),
    });

    const randomMod = new PyModule("random", {
      randint: nativeFn("randint", ([a, b]) => {
        const lo = mkInt(a), hi = mkInt(b);
        return lo + Math.floor(rng() * (hi - lo + 1));
      }),
      randrange: nativeFn("randrange", ([a, b, s = 1]) => {
        const lo = b === undefined ? 0 : mkInt(a);
        const hi = b === undefined ? mkInt(a) : mkInt(b);
        const count = Math.max(1, Math.ceil((hi - lo) / mkInt(s)));
        return lo + Math.floor(rng() * count) * mkInt(s);
      }),
      random: nativeFn("random", () => mkFloat(rng())),
      uniform: nativeFn("uniform", ([a, b]) => mkFloat(numVal(a) + rng() * (numVal(b) - numVal(a)))),
      choice: nativeFn("choice", ([seq]) => {
        const arr = toArray(seq);
        if (!arr.length) throw new PyError("IndexError", "cannot choose from an empty sequence");
        return arr[Math.floor(rng() * arr.length)];
      }),
      shuffle: nativeFn("shuffle", ([arr]) => {
        for (let i = arr.length - 1; i > 0; i--) {
          const j = Math.floor(rng() * (i + 1));
          [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return null;
      }),
      sample: nativeFn("sample", ([seq, k]) => {
        const copy = [...toArray(seq)];
        const out = [];
        for (let i = 0; i < Math.min(mkInt(k), copy.length); i++) {
          const j = Math.floor(rng() * copy.length);
          out.push(copy.splice(j, 1)[0]);
        }
        return out;
      }),
      seed: nativeFn("seed", () => null),
    });

    const nowBase = options.now ? new Date(options.now) : new Date();
    const pad2 = (n) => String(n).padStart(2, "0");
    function formatStrftime(d, fmt) {
      return String(fmt)
        .replace(/%Y/g, String(d.getFullYear()))
        .replace(/%m/g, pad2(d.getMonth() + 1))
        .replace(/%d/g, pad2(d.getDate()))
        .replace(/%H/g, pad2(d.getHours()))
        .replace(/%I/g, pad2(d.getHours() % 12 || 12))
        .replace(/%M/g, pad2(d.getMinutes()))
        .replace(/%S/g, pad2(d.getSeconds()))
        .replace(/%p/g, d.getHours() >= 12 ? "PM" : "AM")
        .replace(/%a/g, ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getDay()]);
    }

    const timeMod = new PyModule("time", {
      sleep: nativeFn("sleep", () => null), // non-blocking in browser preview
      time: nativeFn("time", () => mkFloat(Date.now() / 1000)),
      strftime: nativeFn("strftime", ([fmt]) => formatStrftime(new Date(), fmt)),
    });

    const DateTimeCls = makeClass("datetime", [], {
      __init__: nativeFn("__init__", ([self, y = 2026, m = 1, d = 1, h = 0, min = 0, s = 0]) => {
        self.__dict__._d = new Date(mkInt(y), mkInt(m) - 1, mkInt(d), mkInt(h), mkInt(min), mkInt(s));
        self.__dict__.year = mkInt(y);
        self.__dict__.month = mkInt(m);
        self.__dict__.day = mkInt(d);
        self.__dict__.hour = mkInt(h);
        self.__dict__.minute = mkInt(min);
        self.__dict__.second = mkInt(s);
        return null;
      }),
      now: new PyStaticMethod(nativeFn("now", () => {
        const d = new Date(nowBase.getTime());
        const inst = new PyInstance(DateTimeCls);
        inst.__dict__._d = d;
        inst.__dict__.year = d.getFullYear();
        inst.__dict__.month = d.getMonth() + 1;
        inst.__dict__.day = d.getDate();
        inst.__dict__.hour = d.getHours();
        inst.__dict__.minute = d.getMinutes();
        inst.__dict__.second = d.getSeconds();
        return inst;
      })),
      strftime: nativeFn("strftime", ([self, fmt]) => formatStrftime(self.__dict__._d, fmt)),
      __str__: nativeFn("__str__", ([self]) => {
        const d = self.__dict__._d;
        return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
      }),
    });

    const DateCls = makeClass("date", [], {
      __init__: nativeFn("__init__", ([self, y, m, d]) => {
        self.__dict__.year = mkInt(y);
        self.__dict__.month = mkInt(m);
        self.__dict__.day = mkInt(d);
        return null;
      }),
      today: new PyStaticMethod(nativeFn("today", () => {
        const d = nowBase;
        const inst = new PyInstance(DateCls);
        inst.__dict__.year = d.getFullYear();
        inst.__dict__.month = d.getMonth() + 1;
        inst.__dict__.day = d.getDate();
        return inst;
      })),
      __str__: nativeFn("__str__", ([self]) => `${self.__dict__.year}-${pad2(self.__dict__.month)}-${pad2(self.__dict__.day)}`),
    });

    const TimeCls = makeClass("time", [], {
      __init__: nativeFn("__init__", ([self, h = 0, m = 0, s = 0]) => {
        self.__dict__.hour = mkInt(h);
        self.__dict__.minute = mkInt(m);
        self.__dict__.second = mkInt(s);
        return null;
      }),
      __str__: nativeFn("__str__", ([self]) => `${pad2(self.__dict__.hour)}:${pad2(self.__dict__.minute)}:${pad2(self.__dict__.second)}`),
    });

    const dtMod = new PyModule("datetime", {
      date: DateCls,
      time: TimeCls,
      datetime: DateTimeCls,
    });

    const stringMod = new PyModule("string", {
      punctuation: "!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~",
      digits: "0123456789",
      ascii_lowercase: "abcdefghijklmnopqrstuvwxyz",
      ascii_uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
      ascii_letters: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ",
      whitespace: " \t\n\r",
    });

    const osPathMod = new PyModule("os.path", {
      exists: nativeFn("exists", ([p]) => Object.hasOwn(files, String(p)) || String(p).startsWith("stuff")),
      isfile: nativeFn("isfile", ([p]) => Object.hasOwn(files, String(p))),
      isdir: nativeFn("isdir", ([p]) => String(p) === "stuff" || String(p) === "."),
    });
    const osMod = new PyModule("os", {
      path: osPathMod,
      getcwd: nativeFn("getcwd", () => "/workspace/codnivo"),
      listdir: nativeFn("listdir", () => Object.keys(files)),
    });

    function pyToJsPlain(v) {
      if (v === null || typeof v === "boolean" || typeof v === "string") return v;
      if (typeof v === "number") return v;
      if (v instanceof PyNumFloat) return v.val;
      if (Array.isArray(v)) return v.map(pyToJsPlain);
      if (v instanceof PyTuple) return v.items.map(pyToJsPlain);
      if (v instanceof PyDict) {
        const out = {};
        for (const [k, val] of v.entries) out[String(k)] = pyToJsPlain(val);
        return out;
      }
      return pyStr(v, interp);
    }

    const jsonMod = new PyModule("json", {
      dumps: nativeFn("dumps", ([obj], kw) => JSON.stringify(pyToJsPlain(obj), null, kw?.indent ? mkInt(kw.indent) : undefined)),
      dump: nativeFn("dump", ([obj, fh], kw) => {
        fh.write(JSON.stringify(pyToJsPlain(obj), null, kw?.indent ? mkInt(kw.indent) : undefined));
        return null;
      }),
      loads: nativeFn("loads", ([s]) => toPyValue(JSON.parse(String(s)))),
      load: nativeFn("load", ([fh]) => toPyValue(JSON.parse(fh.read()))),
    });

    const csvMod = new PyModule("csv", {
      writer: nativeFn("writer", ([fh]) => ({
        writerow: nativeFn("writerow", ([row]) => {
          fh.write(toArray(row).map((c) => pyStr(c, interp)).join(",") + "\n");
          return null;
        }),
      })),
      reader: nativeFn("reader", ([fh]) =>
        fh
          .read()
          .trim()
          .split("\n")
          .filter(Boolean)
          .map((line) => line.split(",")),
      ),
    });

    const ThreadCls = makeClass("Thread", [], {
      __init__: nativeFn("__init__", ([self], kw) => {
        self.__dict__.target = kw.target;
        self.__dict__.args = kw.args ? toArray(kw.args) : [];
        return null;
      }),
      start: nativeFn("start", ([self]) => {
        if (self.__dict__.target) {
          interp.callValue(self.__dict__.target, self.__dict__.args, {});
        }
        return null;
      }),
      join: nativeFn("join", () => null),
    });
    const threadingMod = new PyModule("threading", { Thread: ThreadCls });

    const requestsMod = new PyModule("requests", {
      get: nativeFn("get", ([url]) => {
        const u = String(url).toLowerCase();
        let data = { message: "Offline sample response", url: String(url) };
        let status = 200;
        if (u.includes("pokeapi.co")) {
          const name = u.split("/pokemon/")[1]?.replace(/\/.*$/, "") || "pikachu";
          if (MOCK_POKEMON[name]) data = MOCK_POKEMON[name];
          else {
            status = 404;
            data = { detail: "Not found" };
          }
        } else if (u.includes("openweathermap.org")) {
          const qMatch = u.match(/[?&]q=([^&]+)/);
          const cityKey = decodeURIComponent(qMatch?.[1] || "london").replace(/\s+/g, "");
          const city = MOCK_WEATHER[cityKey] || MOCK_WEATHER.london;
          data = {
            name: city.name,
            main: { temp: city.tempC + 273.15 },
            weather: [{ description: city.desc, id: city.id }],
          };
        }
        apiNotes.push(`[Offline mock API] GET ${url} -> ${status}`);
        return new PyModule("Response", {
          status_code: status,
          ok: status >= 200 && status < 300,
          text: JSON.stringify(data),
          json: nativeFn("json", () => toPyValue(data)),
        });
      }),
    });

    const sysMod = new PyModule("sys", {
      argv: ["main.py"],
      version: "3.12 (Codnivo offline browser runner)",
      exit: nativeFn("exit", ([code = 0]) => {
        throw new PySignal("exit", mkInt(code));
      }),
    });

    // Helper sample module used by "#39 Modules"
    const exampleMod = new PyModule("example", {
      pi: mkFloat(3.14159),
      square: nativeFn("square", ([x]) => binOp("*", x, x)),
      cube: nativeFn("cube", ([x]) => binOp("*", binOp("*", x, x), x)),
      circumference: nativeFn("circumference", ([r]) => binOp("*", mkFloat(2 * 3.14159), r)),
      area: nativeFn("area", ([r]) => binOp("*", mkFloat(3.14159), binOp("*", r, r))),
    });

    // ---------- Mock PyQt5 GUI capture for #66-#77 ----------
    function makeWidgetClass(kind) {
      const cls = makeClass(kind, [], {
        __init__: nativeFn("__init__", ([self, textOrParent, maybeParent]) => {
          self.__dict__._widget = {
            kind,
            text: typeof textOrParent === "string" ? textOrParent : "",
            placeholder: "",
            style: "",
            objectName: "",
            checked: false,
            align: "",
            font: "",
            geometry: null,
            children: [],
            layout: null,
            pixmap: "",
          };
          const parent =
            textOrParent instanceof PyInstance && textOrParent.__dict__._widget
              ? textOrParent
              : maybeParent instanceof PyInstance && maybeParent.__dict__._widget
                ? maybeParent
                : null;
          if (parent) parent.__dict__._widget.children.push(self.__dict__._widget);
          if (kind === "QMainWindow" || kind === "QWidget") {
            self.__dict__._window = {
              title: "PyQt5 Window",
              geometry: [100, 100, 420, 260],
              style: "",
              widget: self.__dict__._widget,
            };
          }
          return null;
        }),
        setWindowTitle: nativeFn("setWindowTitle", ([self, title]) => {
          if (self.__dict__._window) self.__dict__._window.title = String(title);
          return null;
        }),
        setGeometry: nativeFn("setGeometry", ([self, x, y, w, h]) => {
          const g = [mkInt(x), mkInt(y), mkInt(w), mkInt(h)];
          self.__dict__._widget.geometry = g;
          if (self.__dict__._window) self.__dict__._window.geometry = g;
          return null;
        }),
        setText: nativeFn("setText", ([self, text]) => {
          self.__dict__._widget.text = String(text);
          return null;
        }),
        text: nativeFn("text", ([self]) => self.__dict__._widget.text || ""),
        setPlaceholderText: nativeFn("setPlaceholderText", ([self, text]) => {
          self.__dict__._widget.placeholder = String(text);
          return null;
        }),
        setFont: nativeFn("setFont", ([self, font]) => {
          self.__dict__._widget.font = font?.__dict__?._font || "";
          return null;
        }),
        setStyleSheet: nativeFn("setStyleSheet", ([self, css]) => {
          self.__dict__._widget.style = String(css);
          if (self.__dict__._window) self.__dict__._window.style = String(css);
          return null;
        }),
        setAlignment: nativeFn("setAlignment", ([self, align]) => {
          self.__dict__._widget.align = String(align);
          return null;
        }),
        setObjectName: nativeFn("setObjectName", ([self, name]) => {
          self.__dict__._widget.objectName = String(name);
          return null;
        }),
        setPixmap: nativeFn("setPixmap", ([self, pix]) => {
          self.__dict__._widget.pixmap = pix?.__dict__?.path || "image.png";
          return null;
        }),
        setScaledContents: nativeFn("setScaledContents", () => null),
        setWindowIcon: nativeFn("setWindowIcon", () => null),
        setChecked: nativeFn("setChecked", ([self, flag]) => {
          self.__dict__._widget.checked = pyBool(flag);
          return null;
        }),
        isChecked: nativeFn("isChecked", ([self]) => self.__dict__._widget.checked),
        setDisabled: nativeFn("setDisabled", ([self, flag]) => {
          self.__dict__._widget.disabled = pyBool(flag);
          return null;
        }),
        setCentralWidget: nativeFn("setCentralWidget", ([self, w]) => {
          self.__dict__._widget.children = [w.__dict__._widget];
          return null;
        }),
        setLayout: nativeFn("setLayout", ([self, layout]) => {
          self.__dict__._widget.layout = layout.__dict__._layout;
          return null;
        }),
        show: nativeFn("show", ([self]) => {
          if (self.__dict__._window) {
            if (!guiState.windows.includes(self.__dict__._window)) {
              guiState.windows.push(self.__dict__._window);
            }
          } else {
            guiState.windows.push({
              title: self.__dict__._widget.title || "PyQt5 App",
              geometry: self.__dict__._widget.geometry || [100, 100, 420, 280],
              style: self.__dict__._widget.style,
              widget: self.__dict__._widget,
            });
          }
          return null;
        }),
        clicked: new PyModule("signal", { connect: nativeFn("connect", () => null) }),
        stateChanged: new PyModule("signal", { connect: nativeFn("connect", () => null) }),
        toggled: new PyModule("signal", { connect: nativeFn("connect", () => null) }),
        timeout: new PyModule("signal", { connect: nativeFn("connect", () => null) }),
      });
      return cls;
    }

    function makeLayoutClass(kind) {
      return makeClass(kind, [], {
        __init__: nativeFn("__init__", ([self]) => {
          self.__dict__._layout = { kind, items: [] };
          return null;
        }),
        addWidget: nativeFn("addWidget", ([self, w, row, col]) => {
          self.__dict__._layout.items.push({
            widget: w.__dict__._widget,
            row: row !== undefined ? mkInt(row) : undefined,
            col: col !== undefined ? mkInt(col) : undefined,
          });
          return null;
        }),
        addLayout: nativeFn("addLayout", ([self, l]) => {
          self.__dict__._layout.items.push({ layout: l.__dict__._layout });
          return null;
        }),
      });
    }

    const qtWidgetsMod = new PyModule("PyQt5.QtWidgets", {
      QApplication: makeClass("QApplication", [], {
        __init__: nativeFn("__init__", () => null),
        exec_: nativeFn("exec_", () => 0),
      }),
      QMainWindow: makeWidgetClass("QMainWindow"),
      QWidget: makeWidgetClass("QWidget"),
      QLabel: makeWidgetClass("QLabel"),
      QPushButton: makeWidgetClass("QPushButton"),
      QCheckBox: makeWidgetClass("QCheckBox"),
      QRadioButton: makeWidgetClass("QRadioButton"),
      QLineEdit: makeWidgetClass("QLineEdit"),
      QButtonGroup: makeClass("QButtonGroup", [], {
        __init__: nativeFn("__init__", () => null),
        addButton: nativeFn("addButton", () => null),
      }),
      QVBoxLayout: makeLayoutClass("QVBoxLayout"),
      QHBoxLayout: makeLayoutClass("QHBoxLayout"),
      QGridLayout: makeLayoutClass("QGridLayout"),
    });

    const qtGuiMod = new PyModule("PyQt5.QtGui", {
      QFont: makeClass("QFont", [], {
        __init__: nativeFn("__init__", ([self, family = "Arial", size = 14]) => {
          self.__dict__._font = `${size}px ${family}`;
          return null;
        }),
      }),
      QIcon: makeClass("QIcon", [], {
        __init__: nativeFn("__init__", ([self, path = ""]) => {
          self.__dict__.path = String(path);
          return null;
        }),
      }),
      QPixmap: makeClass("QPixmap", [], {
        __init__: nativeFn("__init__", ([self, path = ""]) => {
          self.__dict__.path = String(path);
          return null;
        }),
      }),
    });

    const qtCoreMod = new PyModule("PyQt5.QtCore", {
      Qt: new PyModule("Qt", {
        AlignLeft: "left",
        AlignRight: "right",
        AlignTop: "top",
        AlignBottom: "bottom",
        AlignCenter: "center",
        AlignHCenter: "center",
        AlignVCenter: "center",
        Checked: 2,
      }),
      QTimer: makeClass("QTimer", [], {
        __init__: nativeFn("__init__", ([self]) => {
          self.__dict__.timeout = new PyModule("signal", { connect: nativeFn("connect", () => null) });
          return null;
        }),
        start: nativeFn("start", () => null),
        stop: nativeFn("stop", () => null),
      }),
      QTime: makeClass("QTime", [], {
        __init__: nativeFn("__init__", ([self, h = 0, m = 0, s = 0, ms = 0]) => {
          self.__dict__.h = mkInt(h);
          self.__dict__.m = mkInt(m);
          self.__dict__.s = mkInt(s);
          self.__dict__.ms = mkInt(ms);
          return null;
        }),
        currentTime: new PyStaticMethod(nativeFn("currentTime", () => {
          const d = new Date();
          const inst = new PyInstance(qtCoreMod.attrs.QTime);
          inst.__dict__.h = d.getHours();
          inst.__dict__.m = d.getMinutes();
          inst.__dict__.s = d.getSeconds();
          inst.__dict__.ms = d.getMilliseconds();
          return inst;
        })),
        toString: nativeFn("toString", ([self]) => {
          const h = self.__dict__.h;
          const ampm = h >= 12 ? "PM" : "AM";
          return `${pad2(h % 12 || 12)}:${pad2(self.__dict__.m)}:${pad2(self.__dict__.s)} ${ampm}`;
        }),
      }),
    });

    return {
      math: mathMod,
      random: randomMod,
      time: timeMod,
      datetime: dtMod,
      string: stringMod,
      os: osMod,
      "os.path": osPathMod,
      json: jsonMod,
      csv: csvMod,
      threading: threadingMod,
      requests: requestsMod,
      sys: sysMod,
      example: exampleMod,
      PyQt5: new PyModule("PyQt5", {
        QtWidgets: qtWidgetsMod,
        QtGui: qtGuiMod,
        QtCore: qtCoreMod,
      }),
      "PyQt5.QtWidgets": qtWidgetsMod,
      "PyQt5.QtGui": qtGuiMod,
      "PyQt5.QtCore": qtCoreMod,
    };
  }

  const modules = makeModules();

  // ---------- Builtins ----------
  globalScope.vars.__name__ = "__main__";
  globalScope.vars.print = nativeFn("print", (args, kw) => {
    const sep = kw.sep !== undefined ? pyStr(kw.sep, interp) : " ";
    const end = kw.end !== undefined ? pyStr(kw.end, interp) : "\n";
    const line = args.map((a) => pyStr(a, interp)).join(sep) + end;
    emit(line);
    if (line.endsWith("\n")) stdoutLines.push(line.slice(0, -1));
    return null;
  });
  globalScope.vars.input = nativeFn("input", ([prompt = ""]) => {
    const p = pyStr(prompt, interp);
    const val = stdinIdx < stdinLines.length ? stdinLines[stdinIdx++] : "";
    if (p) emit(p + val + "\n");
    return val;
  });
  globalScope.vars.len = nativeFn("len", ([x]) => {
    if (typeof x === "string" || Array.isArray(x)) return x.length;
    if (x instanceof PyTuple || x instanceof PySet) return x.items.length;
    if (x instanceof PyDict) return x.entries.length;
    if (x instanceof PyInstance) {
      const m = x.__class__.lookup("__len__");
      if (m) return interp.callValue(new PyBoundMethod(m, x), [], {});
    }
    throw new PyError("TypeError", `object of type '${pyTypeName(x)}' has no len()`);
  });
  globalScope.vars.type = nativeFn("type", ([x]) => `<class '${pyTypeName(x)}'>`);
  globalScope.vars.isinstance = nativeFn("isinstance", ([obj, cls]) => {
    if (obj instanceof PyInstance && cls instanceof PyClass) return obj.__class__.mro().includes(cls);
    return pyTypeName(obj) === (cls?.name ?? cls);
  });
  globalScope.vars.int = nativeFn("int", ([x = 0, base]) => {
    if (base !== undefined) return parseInt(String(x), mkInt(base));
    if (typeof x === "boolean") return x ? 1 : 0;
    if (typeof x === "number") return Math.trunc(x);
    if (x instanceof PyNumFloat) return Math.trunc(x.val);
    const trimmed = String(x).trim();
    if (!/^[+-]?\d+$/.test(trimmed))
      throw new PyError("ValueError", `invalid literal for int() with base 10: '${x}'`);
    return parseInt(trimmed, 10);
  });
  globalScope.vars.float = nativeFn("float", ([x = 0]) => {
    const n = isNum(x) ? numVal(x) : Number(String(x).trim());
    if (Number.isNaN(n))
      throw new PyError("ValueError", `could not convert string to float: '${x}'`);
    return mkFloat(n);
  });
  globalScope.vars.str = nativeFn("str", ([x = ""]) => pyStr(x, interp));
  globalScope.vars.bool = nativeFn("bool", ([x = false]) => pyBool(x));
  globalScope.vars.list = nativeFn("list", ([x]) => (x === undefined ? [] : [...toArray(x)]));
  globalScope.vars.tuple = nativeFn("tuple", ([x]) => new PyTuple(x === undefined ? [] : [...toArray(x)]));
  globalScope.vars.set = nativeFn("set", ([x]) => new PySet(x === undefined ? [] : toArray(x)));
  globalScope.vars.dict = nativeFn("dict", (args, kw) => {
    const d = new PyDict();
    if (args[0] instanceof PyDict) for (const [k, v] of args[0].entries) d.set(k, v);
    for (const [k, v] of Object.entries(kw || {})) d.set(k, v);
    return d;
  });
  globalScope.vars.range = nativeFn("range", ([a, b, s = 1]) => {
    const start = b === undefined ? 0 : mkInt(a);
    const stop = b === undefined ? mkInt(a) : mkInt(b);
    const st = mkInt(s);
    if (st === 0) throw new PyError("ValueError", "range() arg 3 must not be zero");
    const out = [];
    if (st > 0) for (let i = start; i < stop && out.length < 10000; i += st) out.push(i);
    else for (let i = start; i > stop && out.length < 10000; i += st) out.push(i);
    return out;
  });
  globalScope.vars.enumerate = nativeFn("enumerate", ([seq, start = 0]) =>
    toArray(seq).map((v, i) => new PyTuple([mkInt(start) + i, v])),
  );
  globalScope.vars.zip = nativeFn("zip", (...args) => {
    const list = args[0] || [];
    if (!Array.isArray(list)) return [];
    return [];
  });
  globalScope.vars.zip = new PyFunc("zip", [], [], null, true, (args) => {
    const arrs = args.map(toArray);
    const len = arrs.length ? Math.min(...arrs.map((a) => a.length)) : 0;
    return Array.from({ length: len }, (_, i) => new PyTuple(arrs.map((a) => a[i])));
  });
  globalScope.vars.reversed = nativeFn("reversed", ([seq]) => [...toArray(seq)].reverse());
  globalScope.vars.sorted = nativeFn("sorted", ([seq], kw) => {
    const arr = [...toArray(seq)];
    arr.sort((a, b) => {
      if (isNum(a) && isNum(b)) return numVal(a) - numVal(b);
      return String(a).localeCompare(String(b));
    });
    if (kw?.reverse) arr.reverse();
    return arr;
  });
  globalScope.vars.sum = nativeFn("sum", ([seq, start = 0]) => {
    let acc = start;
    for (const v of toArray(seq)) acc = binOp("+", acc, v);
    return acc;
  });
  globalScope.vars.min = nativeFn("min", (args) => {
    const items = args.length === 1 && !isNum(args[0]) ? toArray(args[0]) : args;
    return items.reduce((a, b) => (cmpOp("<", b, a) ? b : a));
  });
  globalScope.vars.max = nativeFn("max", (args) => {
    const items = args.length === 1 && !isNum(args[0]) ? toArray(args[0]) : args;
    return items.reduce((a, b) => (cmpOp(">", b, a) ? b : a));
  });
  globalScope.vars.abs = nativeFn("abs", ([x]) =>
    isFloat(x) ? mkFloat(Math.abs(x.val)) : Math.abs(numVal(x)),
  );
  globalScope.vars.round = nativeFn("round", ([x, ndigits]) => {
    if (ndigits === undefined) return Math.round(numVal(x));
    const f = Math.pow(10, mkInt(ndigits));
    return mkFloat(Math.round(numVal(x) * f) / f);
  });
  globalScope.vars.pow = nativeFn("pow", ([a, b]) => binOp("**", a, b));
  globalScope.vars.chr = nativeFn("chr", ([n]) => String.fromCharCode(mkInt(n)));
  globalScope.vars.ord = nativeFn("ord", ([s]) => String(s).charCodeAt(0));
  globalScope.vars.any = nativeFn("any", ([seq]) => toArray(seq).some(pyBool));
  globalScope.vars.all = nativeFn("all", ([seq]) => toArray(seq).every(pyBool));
  globalScope.vars.hasattr = nativeFn("hasattr", ([obj, name]) => {
    try { getAttr(obj, String(name)); return true; } catch { return false; }
  });
  globalScope.vars.getattr = nativeFn("getattr", ([obj, name, def]) => {
    try { return getAttr(obj, String(name)); } catch (e) { if (def !== undefined) return def; throw e; }
  });
  globalScope.vars.setattr = nativeFn("setattr", ([obj, name, val]) => {
    setAttr(obj, String(name), val);
    return null;
  });
  globalScope.vars.open = nativeFn("open", ([path, mode = "r"]) => new PyFile(files, String(path), String(mode)));
  globalScope.vars.super = nativeFn("super", ([], _kw) => {
    // Resolved via call hook in evalExpr when inside a method
    return new PySuper(null, null);
  });
  globalScope.vars.Exception = makeClass("Exception", [], {});
  globalScope.vars.ValueError = makeClass("ValueError", [globalScope.vars.Exception], {});
  globalScope.vars.ZeroDivisionError = makeClass("ZeroDivisionError", [globalScope.vars.Exception], {});
  globalScope.vars.TypeError = makeClass("TypeError", [globalScope.vars.Exception], {});
  globalScope.vars.FileNotFoundError = makeClass("FileNotFoundError", [globalScope.vars.Exception], {});
  globalScope.vars.FileExistsError = makeClass("FileExistsError", [globalScope.vars.Exception], {});
  globalScope.vars.IndexError = makeClass("IndexError", [globalScope.vars.Exception], {});
  globalScope.vars.KeyError = makeClass("KeyError", [globalScope.vars.Exception], {});

  // ---------- Operators ----------
  function binOp(op, a, b) {
    if (a instanceof PyInstance) {
      const map = { "+": "__add__", "-": "__sub__", "*": "__mul__" };
      if (map[op]) {
        const m = a.__class__.lookup(map[op]);
        if (m) return interp.callValue(new PyBoundMethod(m, a), [b], {});
      }
    }
    if (op === "+") {
      if (typeof a === "string" && typeof b === "string") return a + b;
      if (Array.isArray(a) && Array.isArray(b)) return [...a, ...b];
      if (a instanceof PyTuple && b instanceof PyTuple) return new PyTuple([...a.items, ...b.items]);
      if (isNum(a) && isNum(b)) {
        const res = numVal(a) + numVal(b);
        return isFloat(a) || isFloat(b) ? mkFloat(res) : res;
      }
      throw new PyError("TypeError", `unsupported operand type(s) for +: '${pyTypeName(a)}' and '${pyTypeName(b)}'`);
    }
    if (op === "-") {
      if (a instanceof PySet && b instanceof PySet) return new PySet(a.items.filter((x) => !b.has(x)));
      const res = numVal(a) - numVal(b);
      return isFloat(a) || isFloat(b) ? mkFloat(res) : res;
    }
    if (op === "*") {
      if (typeof a === "string" && isNum(b)) return a.repeat(Math.max(0, mkInt(b)));
      if (isNum(a) && typeof b === "string") return b.repeat(Math.max(0, mkInt(a)));
      if (Array.isArray(a) && isNum(b)) return Array.from({ length: Math.max(0, mkInt(b)) }, () => a).flat();
      const res = numVal(a) * numVal(b);
      return isFloat(a) || isFloat(b) ? mkFloat(res) : res;
    }
    if (op === "/") {
      if (numVal(b) === 0) throw new PyError("ZeroDivisionError", "division by zero");
      return mkFloat(numVal(a) / numVal(b));
    }
    if (op === "//") {
      if (numVal(b) === 0) throw new PyError("ZeroDivisionError", "integer division by zero");
      const res = Math.floor(numVal(a) / numVal(b));
      return isFloat(a) || isFloat(b) ? mkFloat(res) : res;
    }
    if (op === "%") {
      if (numVal(b) === 0) throw new PyError("ZeroDivisionError", "modulo by zero");
      const av = numVal(a), bv = numVal(b);
      const res = ((av % bv) + bv) % bv;
      return isFloat(a) || isFloat(b) ? mkFloat(res) : res;
    }
    if (op === "**") {
      const res = Math.pow(numVal(a), numVal(b));
      return isFloat(a) || isFloat(b) || numVal(b) < 0 ? mkFloat(res) : res;
    }
    if (op === "|") {
      if (a instanceof PySet && b instanceof PySet) return new PySet([...a.items, ...b.items]);
      return mkInt(a) | mkInt(b);
    }
    if (op === "&") {
      if (a instanceof PySet && b instanceof PySet) return new PySet(a.items.filter((x) => b.has(x)));
      return mkInt(a) & mkInt(b);
    }
    throw new PyError("TypeError", `unsupported operator '${op}'`);
  }

  function cmpOp(op, a, b) {
    if (op === "==") {
      if (a instanceof PyInstance) {
        const m = a.__class__.lookup("__eq__");
        if (m) return pyBool(interp.callValue(new PyBoundMethod(m, a), [b], {}));
      }
      return pyEq(a, b);
    }
    if (op === "!=") return !cmpOp("==", a, b);
    if (op === "is") return a === b;
    if (op === "is not") return a !== b;
    if (op === "in" || op === "not in") {
      let found = false;
      if (b instanceof PyInstance) {
        const m = b.__class__.lookup("__contains__");
        if (m) found = pyBool(interp.callValue(new PyBoundMethod(m, b), [a], {}));
      } else if (typeof b === "string") found = b.includes(String(a));
      else if (b instanceof PyDict) found = b.has(a);
      else if (b instanceof PySet) found = b.has(a);
      else found = toArray(b).some((x) => pyEq(x, a));
      return op === "in" ? found : !found;
    }
    if (op === "<" && a instanceof PyInstance) {
      const m = a.__class__.lookup("__lt__");
      if (m) return pyBool(interp.callValue(new PyBoundMethod(m, a), [b], {}));
    }
    if (op === ">" && a instanceof PyInstance) {
      const m = a.__class__.lookup("__gt__");
      if (m) return pyBool(interp.callValue(new PyBoundMethod(m, a), [b], {}));
    }
    const av = isNum(a) ? numVal(a) : String(a);
    const bv = isNum(b) ? numVal(b) : String(b);
    if (op === "<") return av < bv;
    if (op === "<=") return av <= bv;
    if (op === ">") return av > bv;
    if (op === ">=") return av >= bv;
    return false;
  }

  // ---------- Attribute access ----------
  function getAttr(obj, attr) {
    if (obj instanceof PyModule) {
      if (Object.hasOwn(obj.attrs, attr)) return obj.attrs[attr];
      throw new PyError("AttributeError", `module '${obj.name}' has no attribute '${attr}'`);
    }
    if (obj instanceof PySuper) {
      const val = obj.self.__class__.lookup(attr, obj.cls);
      if (val instanceof PyFunc) return new PyBoundMethod(val, obj.self);
      if (val !== undefined) return val;
      throw new PyError("AttributeError", `'super' object has no attribute '${attr}'`);
    }
    if (obj instanceof PyClass) {
      const val = obj.lookup(attr);
      if (val instanceof PyClassMethod) return new PyBoundMethod(val.fn, obj);
      if (val instanceof PyStaticMethod) return val.fn;
      if (val !== undefined) return val;
      throw new PyError("AttributeError", `type object '${obj.name}' has no attribute '${attr}'`);
    }
    if (obj instanceof PyInstance) {
      const clsAttr = obj.__class__.lookup(attr);
      if (clsAttr instanceof PyProperty) {
        return interp.callValue(clsAttr.getter, [obj], {});
      }
      if (Object.hasOwn(obj.__dict__, attr)) return obj.__dict__[attr];
      if (clsAttr instanceof PyStaticMethod) return clsAttr.fn;
      if (clsAttr instanceof PyClassMethod) return new PyBoundMethod(clsAttr.fn, obj.__class__);
      if (clsAttr instanceof PyFunc) return new PyBoundMethod(clsAttr, obj);
      if (clsAttr !== undefined) return clsAttr;
      throw new PyError("AttributeError", `'${obj.__class__.name}' object has no attribute '${attr}'`);
    }
    if (obj instanceof PyFile) {
      const methods = {
        read: nativeFn("read", () => obj.read()),
        readlines: nativeFn("readlines", () => obj.readlines()),
        write: nativeFn("write", ([s]) => obj.write(s)),
        close: nativeFn("close", () => { obj.close(); return null; }),
      };
      if (Object.hasOwn(methods, attr)) return methods[attr];
    }
    if (typeof obj === "string") {
      const s = obj;
      const m = {
        upper: () => s.toUpperCase(),
        lower: () => s.toLowerCase(),
        capitalize: () => s ? s[0].toUpperCase() + s.slice(1).toLowerCase() : "",
        title: () => s.replace(/\b\w/g, (c) => c.toUpperCase()),
        strip: () => s.trim(),
        lstrip: () => s.trimStart(),
        rstrip: () => s.trimEnd(),
        find: (sub) => s.indexOf(String(sub)),
        rfind: (sub) => s.lastIndexOf(String(sub)),
        index: (sub) => {
          const i = s.indexOf(String(sub));
          if (i < 0) throw new PyError("ValueError", "substring not found");
          return i;
        },
        count: (sub) => (sub === "" ? s.length + 1 : s.split(String(sub)).length - 1),
        isdigit: () => s.length > 0 && /^\d+$/.test(s),
        isalpha: () => s.length > 0 && /^[a-zA-Z]+$/.test(s),
        isalnum: () => s.length > 0 && /^[a-zA-Z0-9]+$/.test(s),
        isspace: () => s.length > 0 && /^\s+$/.test(s),
        replace: (a, b) => s.split(String(a)).join(String(b)),
        split: (sep) => (sep === undefined ? s.trim().split(/\s+/).filter(Boolean) : s.split(String(sep))),
        join: (seq) => toArray(seq).map((x) => pyStr(x, interp)).join(s),
        startswith: (p) => s.startsWith(String(p)),
        endswith: (p) => s.endsWith(String(p)),
        center: (w, fill = " ") => {
          const width = mkInt(w);
          if (width <= s.length) return s;
          const l = Math.floor((width - s.length) / 2);
          return fill.repeat(l) + s + fill.repeat(width - s.length - l);
        },
        zfill: (w) => s.padStart(mkInt(w), "0"),
      };
      if (Object.hasOwn(m, attr)) return nativeFn(attr, (args) => m[attr](...args));
    }
    if (Array.isArray(obj)) {
      const m = {
        append: (v) => { obj.push(v); return null; },
        extend: (seq) => { obj.push(...toArray(seq)); return null; },
        insert: (i, v) => { obj.splice(mkInt(i), 0, v); return null; },
        remove: (v) => {
          const idx = obj.findIndex((x) => pyEq(x, v));
          if (idx < 0) throw new PyError("ValueError", "list.remove(x): x not in list");
          obj.splice(idx, 1);
          return null;
        },
        pop: (i) => {
          if (!obj.length) throw new PyError("IndexError", "pop from empty list");
          return i === undefined ? obj.pop() : obj.splice(mkInt(i), 1)[0];
        },
        clear: () => { obj.length = 0; return null; },
        index: (v) => {
          const idx = obj.findIndex((x) => pyEq(x, v));
          if (idx < 0) throw new PyError("ValueError", `${pyRepr(v)} is not in list`);
          return idx;
        },
        count: (v) => obj.filter((x) => pyEq(x, v)).length,
        sort: (_a, kw) => {
          obj.sort((a, b) => (isNum(a) && isNum(b) ? numVal(a) - numVal(b) : String(a).localeCompare(String(b))));
          if (kw?.reverse) obj.reverse();
          return null;
        },
        reverse: () => { obj.reverse(); return null; },
        copy: () => [...obj],
      };
      if (Object.hasOwn(m, attr)) return nativeFn(attr, (args, kw) => m[attr](args[0], args[1] !== undefined ? args[1] : kw));
    }
    if (obj instanceof PySet) {
      const m = {
        add: (v) => { obj.add(v); return null; },
        remove: (v) => { if (!obj.delete(v)) throw new PyError("KeyError", pyRepr(v)); return null; },
        discard: (v) => { obj.delete(v); return null; },
        pop: () => obj.items.pop() ?? null,
        clear: () => { obj.items.length = 0; return null; },
      };
      if (Object.hasOwn(m, attr)) return nativeFn(attr, (args) => m[attr](...args));
    }
    if (obj instanceof PyTuple) {
      const m = {
        index: (v) => {
          const idx = obj.items.findIndex((x) => pyEq(x, v));
          if (idx < 0) throw new PyError("ValueError", "tuple.index(x): x not in tuple");
          return idx;
        },
        count: (v) => obj.items.filter((x) => pyEq(x, v)).length,
      };
      if (Object.hasOwn(m, attr)) return nativeFn(attr, (args) => m[attr](...args));
    }
    if (obj instanceof PyDict) {
      const m = {
        get: (k, def = null) => obj.get(k, def),
        keys: () => obj.entries.map(([k]) => k),
        values: () => obj.entries.map(([, v]) => v),
        items: () => obj.entries.map(([k, v]) => new PyTuple([k, v])),
        update: (other) => {
          if (other instanceof PyDict) for (const [k, v] of other.entries) obj.set(k, v);
          return null;
        },
        pop: (k, def) => {
          const v = obj.delete(k);
          if (v === undefined) {
            if (def !== undefined) return def;
            throw new PyError("KeyError", pyRepr(k));
          }
          return v;
        },
        popitem: () => {
          const last = obj.entries.pop();
          if (!last) throw new PyError("KeyError", "popitem(): dictionary is empty");
          return new PyTuple(last);
        },
        clear: () => { obj.entries.length = 0; return null; },
        copy: () => new PyDict([...obj.entries]),
      };
      if (Object.hasOwn(m, attr)) return nativeFn(attr, (args) => m[attr](...args));
    }
    throw new PyError("AttributeError", `'${pyTypeName(obj)}' object has no attribute '${attr}'`);
  }

  function setAttr(obj, attr, val) {
    if (obj instanceof PyInstance) {
      const clsAttr = obj.__class__.lookup(attr);
      if (clsAttr instanceof PyProperty && clsAttr.setter) {
        interp.callValue(clsAttr.setter, [obj, val], {});
        return;
      }
      obj.__dict__[attr] = val;
      return;
    }
    if (obj instanceof PyClass) {
      obj.dict[attr] = val;
      return;
    }
    throw new PyError("AttributeError", `cannot set attribute '${attr}' on '${pyTypeName(obj)}'`);
  }

  // ---------- F-string evaluator ----------
  function evalFString(raw, scope, line) {
    let out = "";
    let i = 0;
    while (i < raw.length) {
      if (raw[i] === "{" && raw[i + 1] === "{") { out += "{"; i += 2; continue; }
      if (raw[i] === "}" && raw[i + 1] === "}") { out += "}"; i += 2; continue; }
      if (raw[i] === "{") {
        let depth = 1;
        let j = i + 1;
        while (j < raw.length && depth > 0) {
          if (raw[j] === "{") depth++;
          else if (raw[j] === "}") depth--;
          j++;
        }
        const inner = raw.slice(i + 1, j - 1);
        let exprSrc = inner;
        let spec = "";
        let bDepth = 0;
        let inQ = "";
        for (let k = inner.length - 1; k >= 0; k--) {
          const c = inner[k];
          if (inQ) { if (c === inQ) inQ = ""; continue; }
          if (c === '"' || c === "'") { inQ = c; continue; }
          if (c === ")" || c === "]" || c === "}") bDepth++;
          else if (c === "(" || c === "[" || c === "{") bDepth--;
          else if (c === ":" && bDepth === 0) {
            exprSrc = inner.slice(0, k);
            spec = inner.slice(k + 1);
            break;
          }
        }
        const ast = parse(tokenize(exprSrc.trim()));
        const val = evalExpr(ast.body[0].expr, scope);
        out += pyFormatValue(val, spec, interp);
        i = j;
      } else {
        out += raw[i++];
      }
    }
    if (line && steps > maxSteps) step(line);
    return out;
  }

  // ---------- Target assignment ----------
  function assignTarget(target, value, scope) {
    if (target.type === "Name") {
      scope.set(target.id, value);
    } else if (target.type === "Tuple" || target.type === "List") {
      const items = toArray(value);
      target.items.forEach((t, i) => assignTarget(t, items[i] ?? null, scope));
    } else if (target.type === "Attr") {
      setAttr(evalExpr(target.obj, scope), target.attr, value);
    } else if (target.type === "Subscript") {
      const obj = evalExpr(target.obj, scope);
      const idx = evalExpr(target.index, scope);
      if (obj instanceof PyDict) obj.set(idx, value);
      else if (Array.isArray(obj)) {
        const i = mkInt(idx) < 0 ? obj.length + mkInt(idx) : mkInt(idx);
        obj[i] = value;
      }
    }
  }

  function evalComp(clauses, idx, scope, emitFn) {
    if (idx >= clauses.length) {
      emitFn(scope);
      return;
    }
    const c = clauses[idx];
    const iter = toArray(evalExpr(c.iter, scope));
    for (const item of iter) {
      step(0);
      const inner = new PyScope(scope, false);
      assignTarget(c.target, item, inner);
      if (c.ifs.every((cond) => pyBool(evalExpr(cond, inner)))) {
        evalComp(clauses, idx + 1, inner, emitFn);
      }
    }
  }

  function evalExpr(node, scope) {
    if (!node) return null;
    step(node.line || 0);
    switch (node.type) {
      case "Lit":
        return node.value;
      case "FString":
        return evalFString(node.value, scope, node.line);
      case "Name":
        return scope.get(node.id);
      case "List":
        return node.items.map((x) => evalExpr(x, scope));
      case "Tuple":
        return new PyTuple(node.items.map((x) => evalExpr(x, scope)));
      case "Set":
        return new PySet(node.items.map((x) => evalExpr(x, scope)));
      case "Dict":
        return new PyDict(node.entries.map(([k, v]) => [evalExpr(k, scope), evalExpr(v, scope)]));
      case "ListComp": {
        const out = [];
        evalComp(node.clauses, 0, scope, (s) => out.push(evalExpr(node.elt, s)));
        return out;
      }
      case "SetComp": {
        const out = new PySet();
        evalComp(node.clauses, 0, scope, (s) => out.add(evalExpr(node.elt, s)));
        return out;
      }
      case "DictComp": {
        const out = new PyDict();
        evalComp(node.clauses, 0, scope, (s) =>
          out.set(evalExpr(node.key, s), evalExpr(node.value, s)),
        );
        return out;
      }
      case "Lambda":
        return new PyFunc("<lambda>", node.params, [{ type: "Return", value: node.body }], scope);
      case "Unary": {
        const v = evalExpr(node.expr, scope);
        if (node.op === "not") return !pyBool(v);
        if (node.op === "-") return isFloat(v) ? mkFloat(-v.val) : -numVal(v);
        return v;
      }
      case "BoolOp": {
        const l = evalExpr(node.left, scope);
        if (node.op === "and") return pyBool(l) ? evalExpr(node.right, scope) : l;
        return pyBool(l) ? l : evalExpr(node.right, scope);
      }
      case "BinOp":
        return binOp(node.op, evalExpr(node.left, scope), evalExpr(node.right, scope));
      case "Compare": {
        let cur = evalExpr(node.left, scope);
        for (let i = 0; i < node.ops.length; i++) {
          const r = evalExpr(node.rights[i], scope);
          if (!cmpOp(node.ops[i], cur, r)) return false;
          cur = r;
        }
        return true;
      }
      case "Ternary":
        return pyBool(evalExpr(node.cond, scope))
          ? evalExpr(node.body, scope)
          : evalExpr(node.orelse, scope);
      case "Attr":
        return getAttr(evalExpr(node.obj, scope), node.attr);
      case "Subscript": {
        const obj = evalExpr(node.obj, scope);
        const idx = evalExpr(node.index, scope);
        if (obj instanceof PyDict) {
          if (!obj.has(idx)) throw new PyError("KeyError", pyRepr(idx));
          return obj.get(idx);
        }
        if (obj instanceof PyInstance) {
          const m = obj.__class__.lookup("__getitem__");
          if (m) return interp.callValue(new PyBoundMethod(m, obj), [idx], {});
        }
        const arr = typeof obj === "string" ? obj : toArray(obj);
        const i = mkInt(idx) < 0 ? arr.length + mkInt(idx) : mkInt(idx);
        if (i < 0 || i >= arr.length) throw new PyError("IndexError", "index out of range");
        return arr[i];
      }
      case "Slice":
        return pySlice(
          evalExpr(node.obj, scope),
          node.start ? evalExpr(node.start, scope) : null,
          node.stop ? evalExpr(node.stop, scope) : null,
          node.step ? evalExpr(node.step, scope) : null,
        );
      case "Call": {
        // Special handling for super() inside class methods
        if (node.fn.type === "Name" && node.fn.id === "super" && node.args.length === 0) {
          let s = scope;
          let ownerCls = null;
          while (s && !ownerCls) {
            if (s.ownerClass) ownerCls = s.ownerClass;
            s = s.parent;
          }
          const self = scope.vars.self ?? scope.parent?.vars?.self;
          if (ownerCls && self) return new PySuper(ownerCls, self);
        }
        const fn = evalExpr(node.fn, scope);
        const args = node.args.map((a) => evalExpr(a, scope));
        if (node.starArgs) args.push(...toArray(evalExpr(node.starArgs, scope)));
        const kwargs = {};
        for (const kw of node.kwargs) {
          if (kw.spread) {
            const d = evalExpr(kw.spread, scope);
            if (d instanceof PyDict) for (const [k, v] of d.entries) kwargs[String(k)] = v;
          } else {
            kwargs[kw.key] = evalExpr(kw.value, scope);
          }
        }
        return interp.callValue(fn, args, kwargs);
      }
      default:
        return null;
    }
  }

  function execBlock(stmts, scope) {
    for (const stmt of stmts) {
      step(stmt.line || 0);
      execStmt(stmt, scope);
    }
  }

  function execStmt(stmt, scope) {
    switch (stmt.type) {
      case "Pass":
        return;
      case "Break":
        throw new PySignal("break");
      case "Continue":
        throw new PySignal("continue");
      case "Return":
        throw new PySignal("return", stmt.value ? evalExpr(stmt.value, scope) : null);
      case "Global":
        for (const n of stmt.names) scope.globals.add(n);
        return;
      case "Nonlocal":
        for (const n of stmt.names) scope.nonlocals.add(n);
        return;
      case "Del":
        if (stmt.target.type === "Name") scope.del(stmt.target.id);
        else if (stmt.target.type === "Subscript") {
          const obj = evalExpr(stmt.target.obj, scope);
          const idx = evalExpr(stmt.target.index, scope);
          if (obj instanceof PyDict) obj.delete(idx);
          else if (Array.isArray(obj)) obj.splice(mkInt(idx), 1);
        } else if (stmt.target.type === "Attr") {
          const obj = evalExpr(stmt.target.obj, scope);
          if (obj instanceof PyInstance) delete obj.__dict__[stmt.target.attr];
        }
        return;
      case "Assert":
        if (!pyBool(evalExpr(stmt.test, scope))) {
          throw new PyError("AssertionError", stmt.msg ? pyStr(evalExpr(stmt.msg, scope), interp) : "");
        }
        return;
      case "Raise": {
        if (!stmt.value) throw new PyError("RuntimeError", "re-raise");
        const v = evalExpr(stmt.value, scope);
        if (v instanceof PyInstance) throw new PyError(v.__class__.name, "raised");
        throw new PyError("Exception", pyStr(v, interp));
      }
      case "ExprStmt":
        evalExpr(stmt.expr, scope);
        return;
      case "Assign": {
        const val = evalExpr(stmt.value, scope);
        for (const t of stmt.targets) assignTarget(t, val, scope);
        return;
      }
      case "AugAssign": {
        const cur = evalExpr(stmt.target, scope);
        const val = evalExpr(stmt.value, scope);
        assignTarget(stmt.target, binOp(stmt.op, cur, val), scope);
        return;
      }
      case "Import": {
        for (const { mod, alias } of stmt.items) {
          const m = modules[mod];
          if (!m) throw new PyError("ModuleNotFoundError", `No module named '${mod}'`);
          scope.set(alias || mod.split(".")[0], modules[alias ? mod : mod.split(".")[0]] || m);
        }
        return;
      }
      case "FromImport": {
        const m = modules[stmt.mod];
        if (!m) throw new PyError("ModuleNotFoundError", `No module named '${stmt.mod}'`);
        for (const { name, alias } of stmt.items) {
          if (name === "*") {
            for (const [k, v] of Object.entries(m.attrs)) scope.set(k, v);
          } else {
            if (!Object.hasOwn(m.attrs, name))
              throw new PyError("ImportError", `cannot import name '${name}' from '${stmt.mod}'`);
            scope.set(alias || name, m.attrs[name]);
          }
        }
        return;
      }
      case "Def": {
        let fn = new PyFunc(stmt.name, stmt.params, stmt.body, scope);
        // Handle @property / @x.setter / @staticmethod / @classmethod / custom decorators
        for (const dec of [...(stmt.decorators || [])].reverse()) {
          if (dec.type === "Name" && dec.id === "staticmethod") {
            fn = new PyStaticMethod(fn);
          } else if (dec.type === "Name" && dec.id === "classmethod") {
            fn = new PyClassMethod(fn);
          } else if (dec.type === "Name" && dec.id === "property") {
            fn = new PyProperty(fn);
          } else if (dec.type === "Attr" && dec.attr === "setter" && dec.obj.type === "Name") {
            const existing = scope.vars[dec.obj.id];
            if (existing instanceof PyProperty) {
              existing.setter = fn;
              fn = existing;
            }
          } else if (dec.type === "Attr" && dec.attr === "deleter" && dec.obj.type === "Name") {
            const existing = scope.vars[dec.obj.id];
            if (existing instanceof PyProperty) {
              existing.deleter = fn;
              fn = existing;
            }
          } else {
            const decFn = evalExpr(dec, scope);
            fn = interp.callValue(decFn, [fn], {});
          }
        }
        scope.set(stmt.name, fn);
        return;
      }
      case "Class": {
        const bases = stmt.bases.map((b) => evalExpr(b, scope));
        const cls = new PyClass(stmt.name, bases, Object.create(null));
        const clsScope = new PyScope(scope, false, cls);
        execBlock(stmt.body, clsScope);
        for (const [k, v] of Object.entries(clsScope.vars)) {
          cls.dict[k] = v;
          if (v instanceof PyFunc) {
            const s = new PyScope(v.closure, false, cls);
            v.closure = s;
          }
        }
        scope.set(stmt.name, cls);
        return;
      }
      case "If": {
        for (const br of stmt.branches) {
          if (pyBool(evalExpr(br.cond, scope))) {
            execBlock(br.body, scope);
            return;
          }
        }
        if (stmt.orelse.length) execBlock(stmt.orelse, scope);
        return;
      }
      case "While": {
        let broke = false;
        while (pyBool(evalExpr(stmt.cond, scope))) {
          step(stmt.line);
          try {
            execBlock(stmt.body, scope);
          } catch (sig) {
            if (sig instanceof PySignal && sig.kind === "break") { broke = true; break; }
            if (sig instanceof PySignal && sig.kind === "continue") continue;
            throw sig;
          }
        }
        if (!broke && stmt.orelse.length) execBlock(stmt.orelse, scope);
        return;
      }
      case "For": {
        let broke = false;
        const items = toArray(evalExpr(stmt.iter, scope));
        for (const item of items) {
          step(stmt.line);
          assignTarget(stmt.target, item, scope);
          try {
            execBlock(stmt.body, scope);
          } catch (sig) {
            if (sig instanceof PySignal && sig.kind === "break") { broke = true; break; }
            if (sig instanceof PySignal && sig.kind === "continue") continue;
            throw sig;
          }
        }
        if (!broke && stmt.orelse.length) execBlock(stmt.orelse, scope);
        return;
      }
      case "Match": {
        const subject = evalExpr(stmt.subject, scope);
        for (const c of stmt.cases) {
          const hit = c.isWildcard || c.patterns.some((p) => pyEq(subject, evalExpr(p, scope)));
          if (hit && (!c.guard || pyBool(evalExpr(c.guard, scope)))) {
            execBlock(c.body, scope);
            return;
          }
        }
        return;
      }
      case "Try": {
        let failed = false;
        try {
          execBlock(stmt.body, scope);
        } catch (err) {
          if (err instanceof PySignal) throw err;
          failed = true;
          let handled = false;
          for (const h of stmt.handlers) {
            let matchExc = !h.excType;
            if (!matchExc) {
              const tVal = evalExpr(h.excType, scope);
              const targetName = tVal?.name || "";
              matchExc =
                targetName === "Exception" ||
                targetName === err.pyType ||
                (Array.isArray(tVal) && tVal.some((x) => x?.name === err.pyType));
            }
            if (matchExc) {
              if (h.excName) scope.set(h.excName, err.message);
              execBlock(h.body, scope);
              handled = true;
              break;
            }
          }
          if (!handled) throw err;
        } finally {
          if (stmt.finalbody.length) execBlock(stmt.finalbody, scope);
        }
        if (!failed && stmt.orelse.length) execBlock(stmt.orelse, scope);
        return;
      }
      case "With": {
        const ctx = evalExpr(stmt.ctx, scope);
        if (stmt.alias) scope.set(stmt.alias, ctx);
        try {
          execBlock(stmt.body, scope);
        } finally {
          if (ctx instanceof PyFile) ctx.close();
        }
        return;
      }
      default:
        return;
    }
  }

  let error = null;
  try {
    const tokens = tokenize(String(code ?? ""));
    const ast = parse(tokens);
    execBlock(ast.body, globalScope);
  } catch (err) {
    if (err instanceof PySignal && err.kind === "exit") {
      // clean exit
    } else if (err instanceof PyError) {
      error = `${err.pyType}${err.pyLine ? ` (line ${err.pyLine})` : ""}: ${err.message}`;
    } else {
      error = `Error: ${err?.message || String(err)}`;
    }
  }

  return {
    output: output.replace(/\n$/, ""),
    stdoutLines,
    error,
    steps,
    files,
    apiNotes,
    gui: guiState.windows,
  };
}
