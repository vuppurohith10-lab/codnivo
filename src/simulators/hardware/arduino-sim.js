// Zero-eval, CSP-safe Arduino Uno R3 sketch interpreter & hardware simulator.
// Runs purely via a lexer -> recursive-descent parser -> cooperative async AST evaluator,
// so it works under strict Content Security Policy (no `eval`, `Function`, or `unsafe-eval`).

import { boards, i2cAddresses } from "./boards.js";

const TYPE_WORDS = new Set([
  "const",
  "volatile",
  "static",
  "unsigned",
  "signed",
  "void",
  "int",
  "long",
  "short",
  "float",
  "double",
  "bool",
  "boolean",
  "byte",
  "char",
  "uint8_t",
  "uint16_t",
  "uint32_t",
  "int8_t",
  "int16_t",
  "int32_t",
  "size_t",
  "String",
]);
const HW_TYPES = new Set([
  "Servo",
  "LiquidCrystal_I2C",
  "DHT",
  "Adafruit_ILI9341",
  "Adafruit_SSD1306",
  "Adafruit_BME280",
  "Adafruit_NeoPixel",
]);
const MULTI_OPS = [
  "++", "--", "+=", "-=", "*=", "/=", "%=",
  "==", "!=", "<=", ">=", "&&", "||", "<<", ">>", "->",
];

function unescapeStr(raw) {
  let out = "";
  for (let i = 0; i < raw.length; i++) {
    if (raw[i] === "\\" && i + 1 < raw.length) {
      const n = raw[++i];
      if (n === "n") out += "\n";
      else if (n === "t") out += "\t";
      else if (n === "r") out += "\r";
      else if (n === "\\") out += "\\";
      else if (n === '"') out += '"';
      else if (n === "'") out += "'";
      else if (n === "0") out += "\0";
      else out += n;
    } else out += raw[i];
  }
  return out;
}

function preprocess(source) {
  const lines = source.replace(/\r/g, "").split("\n");
  const defines = [];
  const cleaned = lines.map((line) => {
    if (/^\s*#\s*include\b/.test(line)) return "";
    const m = line.match(/^\s*#\s*define\s+([A-Za-z_]\w*)\s+(.+?)\s*$/);
    if (m) {
      defines.push([m[1], m[2]]);
      return "";
    }
    return line;
  });
  let code = cleaned.join("\n");
  // Substitute #define names safely outside comments/strings
  for (const [name, val] of defines.sort((a, b) => b[0].length - a[0].length)) {
    const re = new RegExp(
      `(\\/\\*[\\s\\S]*?\\*\\/|\\/\\/[^\\n]*|"(?:\\\\.|[^"\\\\\\n])*"|'(?:\\\\.|[^'\\\\\\n])*')|\\b${name}\\b`,
      "g",
    );
    code = code.replace(re, (m, skip) => (skip ? skip : val));
  }
  return code;
}

function tokenize(source) {
  const s = preprocess(source);
  const tokens = [];
  let i = 0,
    line = 1;
  while (i < s.length) {
    const ch = s[i];
    if (ch === "\n") {
      line++;
      i++;
      continue;
    }
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === "/" && s[i + 1] === "/") {
      while (i < s.length && s[i] !== "\n") i++;
      continue;
    }
    if (ch === "/" && s[i + 1] === "*") {
      i += 2;
      while (i < s.length && !(s[i] === "*" && s[i + 1] === "/")) {
        if (s[i] === "\n") line++;
        i++;
      }
      i += 2;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const q = ch;
      const startLine = line;
      i++;
      let raw = "";
      while (i < s.length && s[i] !== q) {
        if (s[i] === "\\" && i + 1 < s.length) {
          raw += s[i] + s[i + 1];
          i += 2;
        } else {
          if (s[i] === "\n") throw new Error(`Line ${startLine}: Unterminated string literal.`);
          raw += s[i++];
        }
      }
      if (i >= s.length) throw new Error(`Line ${startLine}: Unterminated string literal.`);
      i++;
      tokens.push({ type: "str", value: unescapeStr(raw), line: startLine });
      continue;
    }
    if (/[0-9]/.test(ch)) {
      const start = i;
      if (ch === "0" && (s[i + 1] === "b" || s[i + 1] === "B")) {
        i += 2;
        while (i < s.length && /[01]/.test(s[i])) i++;
        tokens.push({ type: "num", value: parseInt(s.slice(start + 2, i), 2), line });
      } else if (ch === "0" && (s[i + 1] === "x" || s[i + 1] === "X")) {
        i += 2;
        while (i < s.length && /[0-9a-fA-F]/.test(s[i])) i++;
        tokens.push({ type: "num", value: parseInt(s.slice(start, i), 16), line });
      } else {
        while (i < s.length && /[0-9.]/.test(s[i])) i++;
        const val = Number(s.slice(start, i));
        while (i < s.length && /[uUlLfF]/.test(s[i])) i++;
        tokens.push({ type: "num", value: val, line });
      }
      continue;
    }
    if (/[A-Za-z_]/.test(ch)) {
      const start = i;
      while (i < s.length && /[A-Za-z0-9_]/.test(s[i])) i++;
      tokens.push({ type: "id", value: s.slice(start, i), line });
      continue;
    }
    const two = s.slice(i, i + 2);
    if (MULTI_OPS.includes(two)) {
      tokens.push({ type: "op", value: two, line });
      i += 2;
      continue;
    }
    if ("+-*/%&|^!~=<>?:.,;()[]{}".includes(ch)) {
      tokens.push({ type: "op", value: ch, line });
      i++;
      continue;
    }
    throw new Error(`Line ${line}: Unexpected character '${ch}'.`);
  }
  tokens.push({ type: "eof", value: "", line });
  return tokens;
}

function parseProgram(source) {
  if (typeof source !== "string" || !source.trim()) {
    throw new Error("Sketch is empty.");
  }
  const tokens = tokenize(source);
  let pos = 0;
  const peek = (k = 0) => tokens[pos + k] || tokens[tokens.length - 1];
  const next = () => tokens[pos++];
  const match = (type, val) => {
    const t = peek();
    if (t.type === type && (val === undefined || t.value === val)) {
      pos++;
      return t;
    }
    return null;
  };
  const expect = (type, val) => {
    const t = match(type, val);
    if (!t) {
      const got = peek();
      throw new Error(
        `Line ${got.line}: Expected ${val ?? type}, got '${got.value || "end of sketch"}'.`,
      );
    }
    return t;
  };

  function startsTypeAt(idx) {
    const t = tokens[idx];
    return t && t.type === "id" && (TYPE_WORDS.has(t.value) || HW_TYPES.has(t.value));
  }
  function skipTypeKeywords() {
    let base = "";
    let isConst = false;
    while (peek().type === "id" && (TYPE_WORDS.has(peek().value) || HW_TYPES.has(peek().value))) {
      const w = next().value;
      if (w === "const") isConst = true;
      base = w;
    }
    while (match("op", "*")) {}
    return { base, isConst };
  }

  function parseArrayLiteral() {
    expect("op", "{");
    const items = [];
    if (!match("op", "}")) {
      do {
        items.push(parseExpr());
      } while (match("op", ",") && peek().value !== "}");
      expect("op", "}");
    }
    return { kind: "array", items };
  }

  function parsePrimary() {
    const t = peek();
    if (t.type === "num") {
      pos++;
      return { kind: "lit", value: t.value };
    }
    if (t.type === "str") {
      pos++;
      return { kind: "lit", value: t.value };
    }
    if (t.type === "id") {
      if (t.value === "true") { pos++; return { kind: "lit", value: true }; }
      if (t.value === "false") { pos++; return { kind: "lit", value: false }; }
      pos++;
      return { kind: "id", name: t.value, line: t.line };
    }
    if (match("op", "(")) {
      const e = parseExpr();
      expect("op", ")");
      return e;
    }
    if (t.type === "op" && t.value === "{") return parseArrayLiteral();
    throw new Error(`Line ${t.line}: Unexpected token '${t.value || "end of sketch"}'.`);
  }

  function parsePostfix() {
    let expr = parsePrimary();
    while (true) {
      if (match("op", "(")) {
        const args = [];
        if (!match("op", ")")) {
          do {
            args.push(parseExpr());
          } while (match("op", ","));
          expect("op", ")");
        }
        expr = { kind: "call", callee: expr, args };
      } else if (match("op", "[")) {
        const index = parseExpr();
        expect("op", "]");
        expr = { kind: "index", object: expr, index };
      } else if (match("op", ".")) {
        const prop = expect("id").value;
        expr = { kind: "member", object: expr, prop };
      } else if (match("op", "++")) {
        expr = { kind: "update", op: "++", prefix: false, target: expr };
      } else if (match("op", "--")) {
        expr = { kind: "update", op: "--", prefix: false, target: expr };
      } else break;
    }
    return expr;
  }

  function parseUnary() {
    // Handle simple C-style casts like `(int)x` or `(uint8_t*)str`
    if (
      peek().type === "op" &&
      peek().value === "(" &&
      startsTypeAt(pos + 1)
    ) {
      let k = pos + 2;
      while (tokens[k]?.type === "op" && tokens[k]?.value === "*") k++;
      if (tokens[k]?.value === ")") {
        pos = k + 1;
        return { kind: "cast", expr: parseUnary() };
      }
    }
    // Address-of `&huart2` / `&hadc1` for HAL handles
    if (peek().type === "op" && peek().value === "&") {
      pos++;
      return parseUnary();
    }
    const op = peek();
    if (op.type === "op" && ["!", "-", "+", "~"].includes(op.value)) {
      pos++;
      return { kind: "unary", op: op.value, expr: parseUnary() };
    }
    if (match("op", "++")) return { kind: "update", op: "++", prefix: true, target: parseUnary() };
    if (match("op", "--")) return { kind: "update", op: "--", prefix: true, target: parseUnary() };
    return parsePostfix();
  }

  function makeBinary(nextFn, ops) {
    return () => {
      let left = nextFn();
      while (peek().type === "op" && ops.includes(peek().value)) {
        const op = next().value;
        left = { kind: "binary", op, left, right: nextFn() };
      }
      return left;
    };
  }
  const parseMul = makeBinary(parseUnary, ["*", "/", "%"]);
  const parseAdd = makeBinary(parseMul, ["+", "-"]);
  const parseShift = makeBinary(parseAdd, ["<<", ">>"]);
  const parseRel = makeBinary(parseShift, ["<", "<=", ">", ">="]);
  const parseEq = makeBinary(parseRel, ["==", "!="]);
  const parseBitAnd = makeBinary(parseEq, ["&"]);
  const parseBitXor = makeBinary(parseBitAnd, ["^"]);
  const parseBitOr = makeBinary(parseBitXor, ["|"]);
  const parseLogAnd = makeBinary(parseBitOr, ["&&"]);
  const parseLogOr = makeBinary(parseLogAnd, ["||"]);

  function parseTernary() {
    let cond = parseLogOr();
    if (match("op", "?")) {
      const thenExpr = parseExpr();
      expect("op", ":");
      const elseExpr = parseTernary();
      return { kind: "ternary", cond, thenExpr, elseExpr };
    }
    return cond;
  }

  function parseExpr() {
    const left = parseTernary();
    if (peek().type === "op" && ["=", "+=", "-=", "*=", "/=", "%="].includes(peek().value)) {
      const op = next().value;
      return { kind: "assign", op, target: left, value: parseExpr() };
    }
    return left;
  }

  function parseVarDecls(needSemi = true) {
    const { base, isConst } = skipTypeKeywords();
    const decls = [];
    do {
      const name = expect("id").value;
      let ctorArgs = null;
      let init = null;
      if (match("op", "[")) {
        if (!match("op", "]")) {
          parseExpr();
          expect("op", "]");
        }
      }
      if (HW_TYPES.has(base)) {
        if (match("op", "(")) {
          ctorArgs = [];
          if (!match("op", ")")) {
            do {
              ctorArgs.push(parseExpr());
            } while (match("op", ","));
            expect("op", ")");
          }
        } else {
          ctorArgs = [];
        }
      } else if (match("op", "=")) {
        init = parseExpr();
      }
      decls.push({ name, hwType: HW_TYPES.has(base) ? base : null, ctorArgs, init, isConst });
    } while (match("op", ","));
    if (needSemi) expect("op", ";");
    return { kind: "var", decls };
  }

  function parseBlock() {
    expect("op", "{");
    const body = [];
    while (peek().type !== "eof" && !(peek().type === "op" && peek().value === "}")) {
      body.push(parseStmt());
    }
    expect("op", "}");
    return { kind: "block", body };
  }

  function parseStmt() {
    if (match("op", ";")) return { kind: "empty" };
    if (peek().type === "op" && peek().value === "{") return parseBlock();
    if (match("id", "if")) {
      expect("op", "(");
      const cond = parseExpr();
      expect("op", ")");
      const thenBranch = parseStmt();
      const elseBranch = match("id", "else") ? parseStmt() : null;
      return { kind: "if", cond, thenBranch, elseBranch };
    }
    if (match("id", "while")) {
      expect("op", "(");
      const cond = parseExpr();
      expect("op", ")");
      return { kind: "while", cond, body: parseStmt() };
    }
    if (match("id", "do")) {
      const body = parseStmt();
      expect("id", "while");
      expect("op", "(");
      const cond = parseExpr();
      expect("op", ")");
      expect("op", ";");
      return { kind: "doWhile", cond, body };
    }
    if (match("id", "for")) {
      expect("op", "(");
      let init = null;
      if (!match("op", ";")) {
        if (startsTypeAt(pos)) init = parseVarDecls(true);
        else {
          init = { kind: "expr", expr: parseExpr() };
          expect("op", ";");
        }
      }
      const cond = peek().value !== ";" ? parseExpr() : null;
      expect("op", ";");
      const update = peek().value !== ")" ? parseExpr() : null;
      expect("op", ")");
      return { kind: "for", init, cond, update, body: parseStmt() };
    }
    if (match("id", "switch")) {
      expect("op", "(");
      const disc = parseExpr();
      expect("op", ")");
      expect("op", "{");
      const cases = [];
      while (peek().type !== "eof" && peek().value !== "}") {
        if (match("id", "case")) {
          const val = parseExpr();
          expect("op", ":");
          const stmts = [];
          while (peek().type !== "eof" && !["}", "case", "default"].includes(peek().value)) {
            stmts.push(parseStmt());
          }
          cases.push({ test: val, stmts });
        } else if (match("id", "default")) {
          expect("op", ":");
          const stmts = [];
          while (peek().type !== "eof" && !["}", "case", "default"].includes(peek().value)) {
            stmts.push(parseStmt());
          }
          cases.push({ test: null, stmts });
        } else break;
      }
      expect("op", "}");
      return { kind: "switch", disc, cases };
    }
    if (match("id", "return")) {
      const value = peek().value !== ";" ? parseExpr() : null;
      expect("op", ";");
      return { kind: "return", value };
    }
    if (match("id", "break")) {
      expect("op", ";");
      return { kind: "break" };
    }
    if (match("id", "continue")) {
      expect("op", ";");
      return { kind: "continue" };
    }
    if (startsTypeAt(pos)) return parseVarDecls(true);
    const expr = parseExpr();
    expect("op", ";");
    return { kind: "expr", expr };
  }

  const globals = [];
  const functions = {};
  while (peek().type !== "eof") {
    if (match("op", ";")) continue;
    if (!startsTypeAt(pos)) {
      const t = peek();
      throw new Error(`Line ${t.line}: Expected declaration or function, got '${t.value}'.`);
    }
    const savePos = pos;
    const { base } = skipTypeKeywords();
    const name = expect("id").value;
    if (!HW_TYPES.has(base) && match("op", "(")) {
      const params = [];
      if (!match("op", ")")) {
        if (peek().value === "void" && tokens[pos + 1]?.value === ")") {
          pos++;
          expect("op", ")");
        } else {
          do {
            skipTypeKeywords();
            const pName = expect("id").value;
            if (match("op", "[")) {
              if (!match("op", "]")) { parseExpr(); expect("op", "]"); }
            }
            params.push(pName);
          } while (match("op", ","));
          expect("op", ")");
        }
      }
      const body = parseBlock();
      functions[name] = { name, params, body };
    } else {
      pos = savePos;
      globals.push(parseVarDecls(true));
    }
  }
  if (!functions.setup && !functions.loop && !functions.main) {
    throw new Error("Add setup()/loop() or main() functions to your sketch.");
  }
  return { globals, functions };
}

// Exported for compatibility with tests and diagnostics.
export function transpileArduino(source) {
  return parseProgram(source);
}

const BREAK_SIG = { sig: "break" };
const CONT_SIG = { sig: "continue" };

const EEPROM_STORAGE_KEY = "codnivo_arduino_eeprom";
function loadEEPROM(key) {
  try {
    const raw = globalThis.localStorage?.getItem(key);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr) && arr.length === 1024) return arr;
    }
  } catch {}
  return new Array(1024).fill(0);
}
function saveEEPROM(key, mem) {
  try {
    globalThis.localStorage?.setItem(key, JSON.stringify(mem));
  } catch {}
}

export function createArduinoRuntime({
  onState,
  onSerial,
  onTone,
  onDelay,
  initialParts = [],
  speed = 1,
  board = "uno",
}) {
  const isEsp32 = board === "esp32";
  const isPico = board === "pico";
  const isStm32 = board === "stm32";
  const maxAdc = isEsp32 || isPico || isStm32 ? 4095 : 1023;
  const pins = {};
  const maxPin = isStm32 ? 45 : isEsp32 ? 39 : isPico ? 28 : 13;
  for (let i = 0; i <= maxPin; i++) {
    pins[i] = { mode: "INPUT", digital: 0, pwm: 0, isPwm: false };
  }
  const analog = isStm32
    ? Object.fromEntries(boards.stm32.adc.map(pin => [pin, 2048]))
    : isEsp32
      ? { ...Object.fromEntries(boards.esp32.adc.map(pin => [pin, 0])), 32: 2048, 33: 1500, 34: 2048, 35: 1024, 36: 0, 39: 0, A0: 2048 }
      : isPico
        ? { 26: 2048, 27: 1500, 28: 1024, A0: 2048, A1: 1500, A2: 1024 }
        : { A0: 512, A1: 0, A2: 0, A3: 0, A4: 0, A5: 0 };
  const touch = {
    4: 68,
    12: 72,
    13: 70,
    14: 74,
    15: 69,
    27: 71,
    32: 75,
    33: 73,
  };
  let adcMax = isPico ? 1023 : maxAdc;
  let pwmRange = 255;
  let wifiConnected = false;
  let wifiSsid = "";
  let wifiMode = "OFF";
  let wifiAp = "";
  let sleepMs = 0;
  const ledcFreq = {};
  const ledcRes = {};
  const servos = {};
  const lcds = [];
  const tfts = [];
  const oleds = [];
  const strips = [];
  const spiMatrix = Array(8).fill(0);
  let spiRowPending = null;
  const sensors = { echoLost: 0, networkDown: 0, distance: 80, temp: 26, humidity: 55, pressure: 1013, motion: 0 };
  const interrupts = {};
  const serialRx = [];
  const memoryKey = isStm32 ? "codnivo_stm32_eeprom" : isPico ? "codnivo_pico_eeprom" : isEsp32 ? "codnivo_esp32_eeprom" : EEPROM_STORAGE_KEY;
  const eeprom = loadEEPROM(memoryKey);
  let running = false;
  let runId = 0;
  let lastWallTime = Date.now();
  let simTime = 0;
  let lastEmit = 0;
  let txPulse = 0;
  let rxPulse = 0;
  let toneState = { pin: null, freq: 0, active: false };
  let toneTimer = null;

  for (const p of initialParts) {
    if ((p.type === "pot" || p.type === "ldr") && p.pin in analog)
      analog[p.pin] = Number(p.value ?? Math.round(maxAdc / 2));
    if (p.type === "touch" && p.pin in touch)
      touch[p.pin] = Number(p.value ?? 68);
    if (p.type === "ultrasonic") sensors.distance = Number(p.distance ?? 80);
    if (p.type === "dht22" || p.type === "bme280") {
      sensors.temp = Number(p.temp ?? 26);
      sensors.humidity = Number(p.humidity ?? 55);
      if (p.pressure !== undefined) sensors.pressure = Number(p.pressure);
    }
    if (p.type === "pir" && p.pin in pins) pins[p.pin].digital = sensors.motion ? 1 : 0;
    if (p.type === "button" && p.pin in pins) pins[p.pin].digital = 1;
  }

  function advanceClock() {
    const now = Date.now();
    if (running) simTime += (now - lastWallTime) * Math.max(0.25, speed);
    lastWallTime = now;
    return simTime;
  }
  function snapshot() {
    return {
      running,
      board,
      maxAdc: adcMax,
      pins: Object.fromEntries(Object.entries(pins).map(([pin,state])=>[pin,{...state}])),
      analog: { ...analog },
      touch: { ...touch },
      wifi: {
        connected: wifiConnected,
        ssid: wifiSsid,
        mode: wifiMode,
        ap: wifiAp,
        ip: wifiConnected ? "192.168.1.42" : wifiAp ? "192.168.4.1" : "0.0.0.0",
        rssi: wifiConnected ? -54 : 0,
      },
      sleepMs,
      servos: { ...servos },
      lcd: lcds[0]
        ? {
            rows: lcds[0].rows.map((r) => r.join("")),
            backlight: lcds[0].backlight,
          }
        : null,
      tft: tfts[0] ? { bg: tfts[0].bg, ops: tfts[0].ops.slice(-24) } : null,
      oled: oleds[0] ? { lines: oleds[0].lines.slice(0, 6) } : null,
      neopixels: strips[0] ? strips[0].pixels.map((p) => p.slice()) : null,
      matrix: [...spiMatrix],
      sensors: { ...sensors },
      tone: { ...toneState },
      tx: Date.now() - txPulse < 160,
      rx: Date.now() - rxPulse < 160,
    };
  }
  function emit(force = false) {
    const now = Date.now();
    if (force || now - lastEmit >= 32) {
      lastEmit = now;
      onState?.(snapshot());
    }
  }
  function stopTone() {
    clearTimeout(toneTimer);
    toneState = { pin: null, freq: 0, active: false };
    onTone?.(0, false);
    emit(true);
  }
  function sleep(ms) {
    if (!running) return Promise.resolve();
    const scaled = Math.max(0, ms / Math.max(0.25, speed));
    return new Promise((resolve) => {
      const start = Date.now();
      const check = () => {
        if (!running) return resolve();
        const elapsed = Date.now() - start;
        if (elapsed >= scaled) return resolve();
        setTimeout(check, Math.min(25, scaled - elapsed));
      };
      setTimeout(check, Math.min(25, scaled));
    });
  }
  const normPin = (p) => {
    if (isStm32 && typeof p === "string" && /^A[0345]$/.test(p))
      return { A0: 0, A3: 16, A4: 33, A5: 32 }[p];
    if (typeof p === "string" && /^A[0-5]$/.test(p) && !isPico) return p;
    if (typeof p === "string" && /^T[0-9]$/.test(p)) {
      const tMap = { T0: 4, T1: 0, T2: 2, T3: 15, T4: 13, T5: 12, T6: 14, T7: 27, T8: 33, T9: 32 };
      return tMap[p] ?? 4;
    }
    const n = Number(p);
    if (board === "uno" && n >= 14 && n <= 19) return "A" + (n - 14);
    if (isPico && (p === "A0" || p === "A1" || p === "A2")) {
      return 26 + Number(p[1]);
    }
    return n;
  };
  const bus = new Set(initialParts.map(p => i2cAddresses[p.type]).filter(Number.isInteger));
  let destination = null;
  function updatePort(port, mask, transform) {
    if (!(mask & 0xffff)) return;
    for (let bit = 0; bit < 16; bit++) {
      if (!(mask & (1 << bit))) continue;
      const pin = pins[Number(port) + bit];
      if (!pin) continue;
      pin.mode = "OUTPUT";
      pin.digital = transform(pin.digital) ? 1 : 0;
      pin.pwm = pin.digital * 255;
    }
    emit();
  }
  let serialLine = "";
  function formatValue(text, fmt) {
    if (typeof text === "number") {
      if (fmt === "HEX") return Math.trunc(text).toString(16).toUpperCase();
      if (fmt === "BIN") return (Math.trunc(text) >>> 0).toString(2);
      if (fmt === "OCT") return Math.trunc(text).toString(8);
      if (fmt === "DEC") return String(Math.trunc(text));
      if (typeof fmt === "number" && fmt >= 0 && fmt <= 6) return text.toFixed(fmt);
      if (!Number.isInteger(text)) return text.toFixed(2);
    }
    return String(text ?? "");
  }
  function serialWrite(text, nl = false, fmt) {
    txPulse = Date.now();
    serialLine += formatValue(text, fmt);
    if (nl) {
      onSerial?.(serialLine);
      serialLine = "";
    }
    emit();
  }

  const builtins = {
    HIGH: 1,
    LOW: 0,
    INPUT: "INPUT",
    OUTPUT: "OUTPUT",
    INPUT_PULLUP: "INPUT_PULLUP",
    LED_BUILTIN: isStm32 ? 5 : isEsp32 ? 2 : isPico ? 25 : 13,
    A0: isStm32 ? 0 : isEsp32 ? 34 : isPico ? 26 : "A0",
    // STM32 Nucleo-F401RE HAL constants (Port*16 + pinNum)
    GPIOA: 0,
    GPIOB: 16,
    GPIOC: 32,
    GPIO_PIN_0: 1 << 0, GPIO_PIN_1: 1 << 1, GPIO_PIN_2: 1 << 2, GPIO_PIN_3: 1 << 3,
    GPIO_PIN_4: 1 << 4, GPIO_PIN_5: 1 << 5, GPIO_PIN_6: 1 << 6, GPIO_PIN_7: 1 << 7,
    GPIO_PIN_8: 1 << 8, GPIO_PIN_9: 1 << 9, GPIO_PIN_10: 1 << 10, GPIO_PIN_11: 1 << 11,
    GPIO_PIN_12: 1 << 12, GPIO_PIN_13: 1 << 13, GPIO_PIN_14: 1 << 14, GPIO_PIN_15: 1 << 15,
    GPIO_PIN_SET: 1,
    GPIO_PIN_RESET: 0,
    PA0: 0, PA2: 2, PA3: 3, PA5: 5, PA8: 8, PA9: 9, PA10: 10,
    PB0: 16, PB4: 20, PB5: 21, PB6: 22, PB8: 24, PB9: 25, PB10: 26,
    PB13: 29, PB14: 30, PB15: 31, PC0: 32, PC1: 33, PC7: 39, PC13: 45,
    TIM_CHANNEL_1: 1, TIM_CHANNEL_2: 2, TIM_CHANNEL_3: 3, TIM_CHANNEL_4: 4,
    PWR_MAINREGULATOR_ON: 0, PWR_SLEEPENTRY_WFI: 1,
    FLASH_TYPEPROGRAM_WORD: 2,
    huart2: { id: "USART2" }, hadc1: { id: "ADC1" }, hi2c1: { id: "I2C1" },
    htim2: { id: "TIM2" }, htim3: { id: "TIM3" }, htim4: { id: "TIM4" }, hiwdg: { id: "IWDG" },
    HAL_OK: 0,
    HAL_Init: () => 0,
    SystemClock_Config: () => 0,
    HAL_GetTick: () => Math.round(advanceClock()),
    async HAL_Delay(ms = 100) { await sleep(Math.max(10, Number(ms) || 100)); },
    HAL_GPIO_TogglePin(port, mask) {
      updatePort(port, mask, (old) => !old);
    },
    HAL_GPIO_WritePin(port, mask, state) {
      updatePort(port, mask, () => state);
    },
    HAL_GPIO_ReadPin(port, mask) {
      return Object.entries(pins).some(([n, pin]) => {
        const bit = Number(n) - Number(port);
        return bit >= 0 && bit < 16 && (mask & (1 << bit)) && pin.digital;
      }) ? 1 : 0;
    },
    HAL_ADC_GetValue: () => Math.round(analog[0] ?? 2048),
    HAL_UART_Transmit(_h, data) {
      serialWrite(String(data ?? "").replace(/\r?\n$/, ""), true);
      return 0;
    },
    HAL_I2C_Master_Transmit: () => 0,
    HAL_ADC_Start_DMA: (_h, buffer, count) => {
      if (!Array.isArray(buffer) || !Number.isInteger(count) || count <= 0 || count > buffer.length) return 1;
      buffer.fill(Math.round(analog[0] ?? 2048), 0, count);
      serialWrite(`[DMA] ADC1 PA0=${Math.round(analog[0] ?? 2048)}`, true);
      return 0;
    },
    HAL_UART_Transmit_DMA: (_h, data) => {
      serialWrite(`[DMA] ${String(data ?? "")}`, true);
      return 0;
    },
    HAL_IWDG_Refresh: () => 0,
    HAL_PWR_EnterSLEEPMode: () => 0,
    HAL_FLASH_Unlock: () => 0,
    HAL_FLASH_Lock: () => 0,
    HAL_FLASH_Program: (_t, _a, val) => {
      eeprom[0] = Number(val) & 255;
      saveEEPROM(memoryKey, eeprom);
      serialWrite(`[Flash] Stored boot counter = ${val}`, true);
      return 0;
    },
    __HAL_TIM_SET_COMPARE(htim, ch, val) {
      const id = htim?.id || "";
      const mapPin =
        id === "TIM3" ? (ch === 1 ? 20 : ch === 2 ? 39 : 16) :
        id === "TIM4" ? 22 :
        id === "TIM2" ? (ch === 3 ? 26 : 5) : 5;
      const num = Math.max(0, Math.min(4095, Number(val) || 0));
      if (id === "TIM4" && ch === 1) {
        const deg = Math.max(0, Math.min(180, Math.round(num > 250 ? ((num - 1000) / 1000) * 180 : num)));
        servos[22] = deg;
      } else if (mapPin in pins) {
        pins[mapPin].mode = "OUTPUT";
        pins[mapPin].isPwm = true;
        pins[mapPin].pwm = num > 255 ? Math.round((num / 4095) * 255) : num;
        pins[mapPin].digital = pins[mapPin].pwm > 0 ? 1 : 0;
      }
      emit();
    },
    lcd_print(col, row, text) {
      if (!lcds.length) {
        lcds.push({ rows: [Array(16).fill(" "), Array(16).fill(" ")], cursor: { c: 0, r: 0 }, backlight: true });
      }
      const r = Math.max(0, Math.min(1, Number(row) || 0));
      const c = Math.max(0, Math.min(15, Number(col) || 0));
      const s = String(text ?? "");
      for (let i = 0; i < s.length && c + i < 16; i++) lcds[0].rows[r][c + i] = s[i];
      emit(true);
    },
    printf(fmt, ...vals) {
      let i = 0;
      const out = String(fmt ?? "").replace(/%%|%[-+]?(\d+)?(?:\.(\d+))?([dfsbc])/g, (m, _w, p, t) => {
        if (m === "%%") return "%";
        const v = vals[i++];
        if (t === "d") return String(Math.trunc(Number(v) || 0));
        if (t === "f") return (Number(v) || 0).toFixed(p ? Number(p) : 2);
        return String(v ?? "");
      });
      serialWrite(out.replace(/\n$/, ""), true);
    },
    A1: isPico ? 27 : "A1",
    A2: isPico ? 28 : "A2",
    A3: isStm32 ? 16 : "A3",
    A4: isStm32 ? 33 : "A4",
    A5: isStm32 ? 32 : "A5",
    BOOTSEL: 0,
    T0: 4,
    T2: 2,
    T3: 15,
    T4: 13,
    T5: 12,
    T6: 14,
    T7: 27,
    T8: 33,
    T9: 32,
    WL_CONNECTED: 3,
    WL_DISCONNECTED: 6,
    WIFI_STA: "STA",
    WIFI_AP: "AP",
    WIFI_AP_STA: "AP+STA",
    WIFI_OFF: "OFF",
    DEC: "DEC",
    HEX: "HEX",
    OCT: "OCT",
    BIN: "BIN",
    DHT11: 11,
    DHT22: 22,
    RISING: "RISING",
    FALLING: "FALLING",
    CHANGE: "CHANGE",
    pinMode(p, mode) {
      const k = normPin(p);
      if (k in pins) {
        pins[k].mode = mode;
        if (mode === "INPUT_PULLUP" && pins[k].digital === 0 && !pins[k].pressed) {
          pins[k].digital = 1;
        }
      }
      emit();
    },
    digitalWrite(p, v) {
      const k = normPin(p);
      if (k in pins) {
        const hi = v ? 1 : 0;
        pins[k].digital = hi;
        pins[k].pwm = hi ? 255 : 0;
        pins[k].isPwm = false;
      }
      emit();
    },
    digitalRead(p) {
      const k = normPin(p);
      return k in pins ? (pins[k].digital ? 1 : 0) : 0;
    },
    analogWriteRange(r) {
      pwmRange = Math.max(1, Number(r) || 255);
    },
    analogWrite(p, v) {
      const k = normPin(p);
      const val = Math.max(
        0,
        Math.min(255, Math.round(((Number(v) || 0) / pwmRange) * 255)),
      );
      if (k in pins) {
        pins[k].pwm = val;
        pins[k].digital = val > 0 ? 1 : 0;
        pins[k].isPwm = true;
      }
      emit();
    },
    analogReadTemp() {
      return Number((sensors.temp + 1.5).toFixed(2));
    },
    rp2040: {
      f_cpu: () => 133000000,
      getFreeHeap: () => 238592,

      reboot() {
        serialWrite("[RP2040] Reboot requested.", true);
      },
    },
    analogRead(p) {
      const k = normPin(p);
      if (k in analog) {
        return Math.max(
          0,
          Math.min(
            adcMax,
            Math.round((analog[k] * adcMax) / maxAdc),
          ),
        );
      }
      return 0;
    },
    analogReadResolution(bits) {
      const b = Math.max(9, Math.min(12, Math.round(Number(bits) || 12)));
      adcMax = (1 << b) - 1;
    },
    ledcAttach(p, freq = 5000, resolution = 8) {
      const k = normPin(p);
      ledcFreq[k] = Number(freq) || 5000;
      ledcRes[k] = Math.max(1, Math.min(16, Math.round(Number(resolution) || 8)));
      if (k in pins) {
        pins[k].mode = "OUTPUT";
        pins[k].isPwm = true;
      }
      return 1;
    },
    ledcSetup(ch, freq = 5000, resolution = 8) {
      ledcFreq["ch" + ch] = Number(freq) || 5000;
      ledcRes["ch" + ch] = Math.max(1, Math.min(16, Math.round(Number(resolution) || 8)));
      return ledcFreq["ch" + ch];
    },
    ledcAttachPin(p, ch) {
      const k = normPin(p);
      ledcRes[k] = ledcRes["ch" + ch] ?? 8;
      if (k in pins) {
        pins[k].mode = "OUTPUT";
        pins[k].isPwm = true;
      }
    },
    ledcWrite(target, duty) {
      const k = normPin(target);
      const res = ledcRes[k] ?? ledcRes["ch" + k] ?? 8;
      const maxVal = (1 << res) - 1;
      const scaled = Math.max(0, Math.min(255, Math.round(((Number(duty) || 0) / maxVal) * 255)));
      if (k in pins) {
        pins[k].pwm = scaled;
        pins[k].digital = scaled > 0 ? 1 : 0;
        pins[k].isPwm = true;
      }
      emit();
    },
    touchRead(p) {
      const k = normPin(p);
      return k in touch ? Math.round(touch[k]) : 70;
    },
    esp_sleep_enable_timer_wakeup(us) {
      sleepMs = Math.max(0, Math.round((Number(us) || 0) / 1000));
      emit(true);
    },
    async esp_deep_sleep_start() {
      serialWrite(`[ESP32] Entering deep sleep for ${sleepMs} ms...`, true);
      emit(true);
      await sleep(Math.min(Math.max(200, sleepMs || 500), 1200));
      throw new Error("__STOP__");
    },
    ESP: {
      getChipModel: () =>
        isEsp32 ? "ESP32-D0WDQ6" : isPico ? "RP2040" : "ATmega328P",
      getCpuFreqMHz: () => (isEsp32 ? 240 : isPico ? 133 : 16),
      getFreeHeap: () => 284160,
      getFlashChipSize: () => 4194304,
      restart() {
        serialWrite("[ESP32] Restart requested.", true);
      },
    },
    WiFi: {
      mode(m) {
        wifiMode = String(m || "STA");
        emit(true);
      },
      begin(ssid) {
        wifiSsid = String(ssid || "Codnivo-WiFi");
        wifiMode = "STA";
        wifiConnected = !sensors.networkDown;
        emit(true);
        return wifiConnected ? 3 : 6;
      },
      softAP(ssid) {
        wifiAp = String(ssid || "Codnivo-ESP32");
        wifiMode = "AP";
        emit(true);
        return 1;
      },
      disconnect() {
        wifiConnected = false;
        wifiSsid = "";
        emit(true);
      },
      status: () => (wifiConnected ? 3 : 6),
      localIP: () => (wifiConnected ? "192.168.1.42" : "0.0.0.0"),
      softAPIP: () => (wifiAp ? "192.168.4.1" : "0.0.0.0"),
      RSSI: () => (wifiConnected ? -54 : 0),
    },
    async delay(ms) {
      const target = Math.min(Math.max(0, Number(ms) || 0), 5000);
      emit(true);
      // Optional headless observer sees outputs before a short tone expires.
      onDelay?.(snapshot());
      await sleep(target);
      advanceClock();
      if (!running) throw new Error("__STOP__");
    },
    async delayMicroseconds(us) {
      if (!running) throw new Error("__STOP__");
      if (us > 1000) await sleep(us / 1000);
      else simTime += Math.max(0, Number(us) || 0) / 1000;
    },
    millis: () => Math.round(advanceClock()),
    micros: () => Math.round(advanceClock() * 1000),
    tone(p, freq, dur) {
      const currentRun = runId;
      const f = Math.max(31, Math.min(8000, Number(freq) || 440));
      toneState = { pin: normPin(p), freq: f, active: true };
      onTone?.(f, true);
      emit(true);
      clearTimeout(toneTimer);
      if (dur) {
        toneTimer = setTimeout(() => {
          if (runId === currentRun) stopTone();
        }, Math.max(40, Number(dur) / Math.max(0.25, speed)));
      }
    },
    noTone: () => stopTone(),
    pulseIn: (_pin, _level, timeout = 1000000) => {
      const width = Math.round(sensors.distance * 58.82);
      return !sensors.echoLost && width <= Number(timeout) ? width : 0;
    },
    digitalPinToInterrupt: (p) => normPin(p),
    attachInterrupt(pin, fn, mode) {
      interrupts[normPin(pin)] = { fn, mode };
    },
    map: (x, inMin, inMax, outMin, outMax) =>
      Math.trunc(Math.trunc(((x - inMin) * (outMax - outMin)) / (inMax - inMin)) + outMin),
    constrain: (x, a, b) => Math.min(b, Math.max(a, x)),
    min: Math.min,
    max: Math.max,
    abs: Math.abs,
    sq: (x) => x * x,
    sqrt: Math.sqrt,
    pow: Math.pow,
    random: (a, b) =>
      b === undefined ? Math.floor(Math.random() * a) : Math.floor(a + Math.random() * (b - a)),
    randomSeed() {},
    isnan: (x) => Number.isNaN(Number(x)),
    bitRead: (x, n) => (x >> n) & 1,
    bitSet: (x, n) => x | (1 << n),
    bitClear: (x, n) => x & ~(1 << n),
    bitWrite: (x, n, b) => (b ? x | (1 << n) : x & ~(1 << n)),
    Serial: {
      begin() {},
      print: (v, fmt) => serialWrite(v, false, fmt),
      println: (v = "", fmt) => serialWrite(v, true, fmt),
      available: () => serialRx.length,
      read: () => {
        if (!serialRx.length) return -1;
        rxPulse = Date.now();
        return serialRx.shift();
      },
      flush() {},
    },
    SPI: {
      begin() {},
      beginTransaction() {},
      endTransaction() {},
      transfer(val) {
        const b = Number(val) & 255;
        if (spiRowPending === null) {
          spiRowPending = b;
        } else {
          if (spiRowPending >= 1 && spiRowPending <= 8) {
            spiMatrix[spiRowPending - 1] = b;
            emit();
          }
          spiRowPending = null;
        }
        return b;
      },
    },
    Wire: {
      begin() {},
      setSDA() {},
      setSCL() {},
      beginTransmission(address) { destination = Number(address); },
      write: (v) => (typeof v === "string" ? v.length : 1),
      endTransmission() {
        const code = bus.has(destination) ? 0 : 2;
        destination = null;
        return code;
      },
      // Only address probes are modeled here. Raw register reads have no data.
      requestFrom: () => 0,
      available: () => 0,
      read: () => 0,
    },
    EEPROM: {
      begin() {
        return 1;
      },
      commit() {
        saveEEPROM(memoryKey, eeprom);
        return 1;
      },
      read: (addr) => eeprom[addr & 1023] ?? 0,
      write: (addr, val) => {
        eeprom[addr & 1023] = (Number(val) || 0) & 255;
        if (!isPico) saveEEPROM(memoryKey, eeprom);
      },
      update: (addr, val) => {
        const idx = addr & 1023;
        const v = (Number(val) || 0) & 255;
        if (eeprom[idx] !== v) {
          eeprom[idx] = v;
          if (!isPico) saveEEPROM(memoryKey, eeprom);
        }
      },
    },
  };

  function makeHW(type) {
    if (type === "Servo") {
      let attachedPin = null;
      return {
        attach(p) {
          attachedPin = normPin(p);
          servos[attachedPin] = 90;
          emit(true);
        },
        write(angle) {
          if (attachedPin === null) return;
          servos[attachedPin] = Math.max(0, Math.min(180, Math.round(Number(angle) || 0)));
          emit();
        },
        read: () => (attachedPin !== null ? servos[attachedPin] ?? 90 : 0),
      };
    }
    if (type === "LiquidCrystal_I2C") {
      return (_addr = 0x27, cols = 16, numRows = 2) => {
        const lcd = {
          cols,
          rows: Array.from({ length: numRows }, () => Array(cols).fill(" ")),
          cursor: { c: 0, r: 0 },
          backlight: true,
        };
        lcds.push(lcd);
        return {
          init: () => emit(true),
          begin: () => emit(true),
          backlight: () => { lcd.backlight = true; emit(true); },
          noBacklight: () => { lcd.backlight = false; emit(true); },
          clear: () => {
            lcd.rows = Array.from({ length: numRows }, () => Array(cols).fill(" "));
            lcd.cursor = { c: 0, r: 0 };
            emit(true);
          },
          setCursor: (c, r) => {
            lcd.cursor = {
              c: Math.max(0, Math.min(cols - 1, Math.round(c) || 0)),
              r: Math.max(0, Math.min(numRows - 1, Math.round(r) || 0)),
            };
          },
          print: (val, digits) => {
            const text = formatValue(val, digits);
            for (const ch of text) {
              if (lcd.cursor.c >= cols) break;
              lcd.rows[lcd.cursor.r][lcd.cursor.c++] = ch;
            }
            emit();
          },
        };
      };
    }
    if (type === "DHT") {
      return () => ({
        begin() {},
        readTemperature: () => sensors.temp,
        readHumidity: () => sensors.humidity,
      });
    }
    if (type === "Adafruit_BME280") {
      return () => ({
        begin: () => true,
        readTemperature: () => sensors.temp,
        readHumidity: () => sensors.humidity,
        readPressure: () => (sensors.pressure ?? 1013) * 100,
      });
    }
    if (type === "Adafruit_ILI9341") {
      const rgb565ToHex = (c) => {
        const n = Number(c) || 0;
        const r = ((n >> 11) & 31) * 8;
        const g = ((n >> 5) & 63) * 4;
        const b = (n & 31) * 8;
        return `rgb(${r},${g},${b})`;
      };
      return () => {
        const tft = { bg: "#081226", ops: [], x: 10, y: 20, lineBuf: "" };
        tfts.push(tft);
        return {
          begin: () => emit(true),
          setRotation: () => {},
          setTextColor: () => {},
          setTextSize: () => {},
          fillScreen: (c) => {
            tft.bg = rgb565ToHex(c);
            tft.ops = [];
            tft.lineBuf = "";
            emit(true);
          },
          fillRect: (x, y, w, h, c) => {
            tft.ops.push({ k: "rect", x: Number(x) || 0, y: Number(y) || 0, w: Number(w) || 0, h: Number(h) || 0, c: rgb565ToHex(c) });
            if (tft.ops.length > 24) tft.ops.shift();
            emit();
          },
          setCursor: (x, y) => {
            tft.x = Number(x) || 0;
            tft.y = Number(y) || 0;
            tft.lineBuf = "";
          },
          print: (v) => {
            tft.lineBuf += formatValue(v);
          },
          println: (v = "") => {
            const text = tft.lineBuf + formatValue(v);
            tft.ops.push({ k: "text", x: tft.x, y: tft.y, t: text.slice(0, 34) });
            tft.lineBuf = "";
            tft.y += 26;
            if (tft.ops.length > 24) tft.ops.shift();
            emit();
          },
        };
      };
    }
    if (type === "Adafruit_SSD1306") {
      return () => {
        const oled = { lines: [], cur: "" };
        oleds.push(oled);
        return {
          begin: () => true,
          clearDisplay: () => {
            oled.lines = [];
            oled.cur = "";
          },
          setTextSize: () => {},
          setTextColor: () => {},
          setCursor: () => { oled.cur = ""; },
          print: (v) => { oled.cur += formatValue(v); },
          println: (v = "") => {
            oled.lines.push((oled.cur + formatValue(v)).slice(0, 22));
            oled.cur = "";
          },
          display: () => emit(true),
        };
      };
    }
    if (type === "Adafruit_NeoPixel") {
      return (count = 8) => {
        const n = Math.max(1, Math.min(24, Number(count) || 8));
        const strip = { pixels: Array.from({ length: n }, () => [0, 0, 0]) };
        strips.push(strip);
        return {
          begin: () => emit(true),
          clear: () => {
            strip.pixels = Array.from({ length: n }, () => [0, 0, 0]);
          },
          setPixelColor: (i, r = 0, g = 0, b = 0) => {
            const idx = Math.trunc(Number(i) || 0);
            if (idx >= 0 && idx < n) strip.pixels[idx] = [Number(r) & 255, Number(g) & 255, Number(b) & 255];
          },
          show: () => emit(true),
        };
      };
    }
    return null;
  }

  class Scope {
    constructor(parent = null) {
      this.parent = parent;
      this.vars = new Map();
    }
    define(name, value) {
      this.vars.set(name, value);
    }
    resolve(name) {
      if (this.vars.has(name)) return this.vars;
      if (this.parent) return this.parent.resolve(name);
      return null;
    }
    get(name) {
      const m = this.resolve(name);
      if (m) return m.get(name);
      throw new Error(`Undefined identifier '${name}'.`);
    }
    set(name, value) {
      const m = this.resolve(name);
      if (m) m.set(name, value);
      else throw new Error(`Undefined variable '${name}'.`);
    }
  }

  function applyAssignOp(op, cur, val) {
    if (op === "=") return val;
    if (op === "+=") return cur + val;
    if (op === "-=") return cur - val;
    if (op === "*=") return cur * val;
    if (op === "/=") return cur / val;
    if (op === "%=") return cur % val;
    return val;
  }

  async function tick() {
    if (!running) throw new Error("__STOP__");
    await new Promise((r) => setTimeout(r, 8));
    if (!running) throw new Error("__STOP__");
  }

  async function evalProgram(ast) {
    const global = new Scope();
    for (const [k, v] of Object.entries(builtins)) global.define(k, v);
    for (const [name, fnDef] of Object.entries(ast.functions)) {
      global.define(name, { __userFn: fnDef });
    }

    async function callFn(fn, args) {
      if (fn && fn.__userFn) {
        const def = fn.__userFn;
        const fnScope = new Scope(global);
        def.params.forEach((p, idx) => fnScope.define(p, args[idx]));
        const res = await execBlock(def.body, fnScope);
        return res && res.sig === "return" ? res.value : undefined;
      }
      if (typeof fn === "function") return await fn(...args);
      throw new Error("Attempted to call a non-function value.");
    }

    async function writeTarget(target, op, val, scope, evaluated = null) {
      if (target.kind === "id") {
        const next = op === "=" ? val : applyAssignOp(op, scope.get(target.name), val);
        scope.set(target.name, next);
        return next;
      }
      if (target.kind === "index") {
        const arr = evaluated ? evaluated.arr : await evalExpr(target.object, scope);
        const idx = evaluated ? evaluated.idx : await evalExpr(target.index, scope);
        const next = op === "=" ? val : applyAssignOp(op, arr[idx], val);
        arr[idx] = next;
        return next;
      }
      if (target.kind === "member") {
        const obj = evaluated ? evaluated.obj : await evalExpr(target.object, scope);
        const next = op === "=" ? val : applyAssignOp(op, obj[target.prop], val);
        obj[target.prop] = next;
        return next;
      }
      throw new Error("Invalid assignment target.");
    }

    async function evalExpr(node, scope) {
      switch (node.kind) {
        case "lit": return node.value;
        case "id": return scope.get(node.name);
        case "array": {
          const out = [];
          for (const item of node.items) out.push(await evalExpr(item, scope));
          return out;
        }
        case "cast": return await evalExpr(node.expr, scope);
        case "unary": {
          const v = await evalExpr(node.expr, scope);
          if (node.op === "!") return !v;
          if (node.op === "-") return -v;
          if (node.op === "+") return +v;
          if (node.op === "~") return ~v;
          return v;
        }
        case "update": {
          const cur = Number(await evalExpr(node.target, scope)) || 0;
          const next = node.op === "++" ? cur + 1 : cur - 1;
          await writeTarget(node.target, "=", next, scope);
          return node.prefix ? next : cur;
        }
        case "assign": {
          const val = await evalExpr(node.value, scope);
          return await writeTarget(node.target, node.op, val, scope);
        }
        case "ternary": {
          const c = await evalExpr(node.cond, scope);
          return await evalExpr(c ? node.thenExpr : node.elseExpr, scope);
        }
        case "binary": {
          if (node.op === "&&") return (await evalExpr(node.left, scope)) ? Boolean(await evalExpr(node.right, scope)) : false;
          if (node.op === "||") return (await evalExpr(node.left, scope)) ? true : Boolean(await evalExpr(node.right, scope));
          const l = await evalExpr(node.left, scope);
          const r = await evalExpr(node.right, scope);
          switch (node.op) {
            case "+": return l + r;
            case "-": return l - r;
            case "*": return l * r;
            case "/": return l / r;
            case "%": return l % r;
            case "==": return l == r;
            case "!=": return l != r;
            case "<": return l < r;
            case "<=": return l <= r;
            case ">": return l > r;
            case ">=": return l >= r;
            case "&": return l & r;
            case "|": return l | r;
            case "^": return l ^ r;
            case "<<": return l << r;
            case ">>": return l >> r;
          }
          break;
        }
        case "index": {
          const obj = await evalExpr(node.object, scope);
          const idx = await evalExpr(node.index, scope);
          return obj?.[idx];
        }
        case "member": {
          const obj = await evalExpr(node.object, scope);
          return obj?.[node.prop];
        }
        case "call": {
          if (node.callee.kind === "member") {
            const args = [];
            for (const a of node.args) args.push(await evalExpr(a, scope));
            const obj = await evalExpr(node.callee.object, scope);
            const method = obj?.[node.callee.prop];
            if (typeof method !== "function") {
              throw new Error(`Unknown method '${node.callee.prop}'.`);
            }
            return await method.apply(obj, args);
          }
          const fn = await evalExpr(node.callee, scope);
          if (
            node.callee.kind === "id" &&
            (fn === builtins.bitSet || fn === builtins.bitClear || fn === builtins.bitWrite)
          ) {
            const target = node.args[0];
            if (!target || !["id", "index", "member"].includes(target.kind)) {
              throw new Error(`${node.callee.name}() requires an assignable target.`);
            }
            let cur;
            let evaluated = null;
            if (target.kind === "id") {
              cur = scope.get(target.name);
            } else if (target.kind === "index") {
              const arr = await evalExpr(target.object, scope);
              const idx = await evalExpr(target.index, scope);
              cur = arr[idx];
              evaluated = { arr, idx };
            } else {
              const obj = await evalExpr(target.object, scope);
              cur = obj[target.prop];
              evaluated = { obj };
            }
            const rest = [];
            for (const a of node.args.slice(1)) rest.push(await evalExpr(a, scope));
            const next = await callFn(fn, [cur, ...rest]);
            return await writeTarget(target, "=", next, scope, evaluated);
          }
          const args = [];
          for (const a of node.args) args.push(await evalExpr(a, scope));
          return await callFn(fn, args);
        }
      }
      return undefined;
    }

    async function execVar(stmt, scope) {
      for (const d of stmt.decls) {
        if (d.hwType) {
          const args = [];
          for (const a of d.ctorArgs || []) args.push(await evalExpr(a, scope));
          if (d.hwType === "Servo") scope.define(d.name, makeHW("Servo"));
          else scope.define(d.name, makeHW(d.hwType)(...args));
        } else {
          const val = d.init ? await evalExpr(d.init, scope) : 0;
          scope.define(d.name, val);
        }
      }
    }

    async function execBlock(block, scope) {
      for (const st of block.body) {
        const res = await execStmt(st, scope);
        if (res) return res;
      }
      return null;
    }

    async function execStmt(stmt, scope) {
      if (!running) throw new Error("__STOP__");
      switch (stmt.kind) {
        case "empty": return null;
        case "var": await execVar(stmt, scope); return null;
        case "expr": await evalExpr(stmt.expr, scope); return null;
        case "block": return await execBlock(stmt, new Scope(scope));
        case "return": {
          const value = stmt.value ? await evalExpr(stmt.value, scope) : undefined;
          return { sig: "return", value };
        }
        case "break": return BREAK_SIG;
        case "continue": return CONT_SIG;
        case "if": {
          if (await evalExpr(stmt.cond, scope)) return await execStmt(stmt.thenBranch, scope);
          if (stmt.elseBranch) return await execStmt(stmt.elseBranch, scope);
          return null;
        }
        case "while": {
          while (await evalExpr(stmt.cond, scope)) {
            await tick();
            const res = await execStmt(stmt.body, scope);
            if (res === BREAK_SIG) break;
            if (res?.sig === "return") return res;
          }
          return null;
        }
        case "doWhile": {
          do {
            await tick();
            const res = await execStmt(stmt.body, scope);
            if (res === BREAK_SIG) break;
            if (res?.sig === "return") return res;
          } while (await evalExpr(stmt.cond, scope));
          return null;
        }
        case "for": {
          const loopScope = new Scope(scope);
          if (stmt.init) await execStmt(stmt.init, loopScope);
          while (!stmt.cond || (await evalExpr(stmt.cond, loopScope))) {
            await tick();
            const res = await execStmt(stmt.body, loopScope);
            if (res === BREAK_SIG) break;
            if (res?.sig === "return") return res;
            if (stmt.update) await evalExpr(stmt.update, loopScope);
          }
          return null;
        }
        case "switch": {
          const val = await evalExpr(stmt.disc, scope);
          let matched = false;
          let defaultCase = null;
          for (const c of stmt.cases) {
            if (c.test === null) {
              defaultCase = c;
              continue;
            }
            if (!matched && (await evalExpr(c.test, scope)) == val) matched = true;
            if (matched) {
              for (const st of c.stmts) {
                const res = await execStmt(st, scope);
                if (res === BREAK_SIG) return null;
                if (res?.sig === "return") return res;
              }
            }
          }
          if (!matched && defaultCase) {
            for (const st of defaultCase.stmts) {
              const res = await execStmt(st, scope);
              if (res === BREAK_SIG) return null;
              if (res?.sig === "return") return res;
            }
          }
          return null;
        }
      }
      return null;
    }

    // Wrap user ISR handlers so hardware button clicks serialize like a single-core AVR
    let isrQueue = Promise.resolve();
    const origAttach = builtins.attachInterrupt;
    builtins.attachInterrupt = (pin, fn, mode) => {
      origAttach(pin, () => {
        isrQueue = isrQueue
          .then(() => callFn(fn, []))
          .catch(() => {});
        return isrQueue;
      }, mode);
    };
    global.define("attachInterrupt", builtins.attachInterrupt);

    for (const g of ast.globals) await execVar(g, global);
    if (ast.functions.setup) await callFn(global.get("setup"), []);
    if (ast.functions.main && !ast.functions.setup && !ast.functions.loop) {
      await callFn(global.get("main"), []);
      return;
    }
    let loops = 0;
    while (running && loops < 100000) {
      loops++;
      if (ast.functions.loop) await callFn(global.get("loop"), []);
      else break;
      await tick();
    }
  }

  return {
    snapshot,
    async start(code) {
      if (running) return;
      const ast = parseProgram(code);
      if (isPico && (ast.functions.setup1 || ast.functions.loop1)) {
        throw Error("Core 1 entry points need physical Pico hardware. In the preview call a second task from loop() using millis().");
      }
      destination = null;
      adcMax = isPico ? 1023 : maxAdc;
      runId++;
      running = true;
      lastWallTime = Date.now();
      simTime = 0;
      serialLine = "";
      emit(true);
      try {
        await evalProgram(ast);
      } catch (e) {
        if (e?.message !== "__STOP__") {
          running = false;
          stopTone();
          emit(true);
          throw e;
        }
      } finally {
        running = false;
        stopTone();
        if (serialLine) {
          onSerial?.(serialLine);
          serialLine = "";
        }
        emit(true);
      }
    },
    stop() {
      runId++;
      running = false;
      stopTone();
      emit(true);
    },
    setSpeed(s) {
      advanceClock();
      speed = Math.max(0.25, Math.min(4, Number(s) || 1));
    },
    setButton(pin, pressed) {
      const k = normPin(pin);
      if (!(k in pins)) return;
      const prev = pins[k].digital;
      pins[k].pressed = pressed;
      const next = pins[k].mode === "INPUT_PULLUP" ? (pressed ? 0 : 1) : pressed ? 1 : 0;
      pins[k].digital = next;
      emit(true);
      const isr = interrupts[k];
      if (isr && prev !== next) {
        const match =
          isr.mode === "CHANGE" ||
          (isr.mode === "FALLING" && prev === 1 && next === 0) ||
          (isr.mode === "RISING" && prev === 0 && next === 1);
        if (match) {
          try {
            Promise.resolve(isr.fn()).catch(() => {});
          } catch {}
        }
      }
    },
    setAnalog(pin, value) {
      const k = normPin(pin);
      if (k in analog) {
        analog[k] = Math.max(
          0,
          Math.min(maxAdc, Math.round(Number(value) || 0)),
        );
        emit(true);
      }
    },
    setTouch(pin, value) {
      const k = normPin(pin);
      if (k in touch) {
        touch[k] = Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
        emit(true);
      }
    },
    setSensor(key, value) {
      if (Object.hasOwn(sensors, key) && Number.isFinite(Number(value))) {
        sensors[key] = Number(value);
        if (key === "networkDown" && wifiSsid && wifiMode === "STA")
          wifiConnected = !sensors.networkDown;
        emit(true);
      }
    },
    sendSerial(text) {
      rxPulse = Date.now();
      for (const ch of String(text ?? "")) serialRx.push(ch);
      emit(true);
    },
  };
}
