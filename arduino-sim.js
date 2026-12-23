// Sandboxed cooperative Arduino sketch transpiler & Uno R3 hardware simulator.
// Executes supported beginner-to-advanced Arduino C/C++ sketches safely in-browser
// without external compilation servers. For cycle-accurate AVR emulation, lessons
// also link to official Wokwi docs/sandbox.

const ARDUINO_TYPES =
  "(?:const\\s+|volatile\\s+|static\\s+|unsigned\\s+|signed\\s+)*(?:void|int|long|short|float|double|bool|boolean|byte|char|uint8_t|uint16_t|uint32_t|int8_t|int16_t|int32_t|size_t|String)";

function maskLiteralsAndStripComments(src) {
  const literals = [];
  const out = src.replace(
    /\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g,
    (m) => {
      if (m.startsWith("//") || m.startsWith("/*")) return m.replace(/[^\n]/g, " ");
      const idx = literals.push(m) - 1;
      return `\u0000LIT${idx}\u0000`;
    },
  );
  return { out, literals };
}

function restoreLiterals(src, literals) {
  return src.replace(/\u0000LIT(\d+)\u0000/g, (_, i) => literals[Number(i)]);
}

function convertArrayInit(src) {
  // Turn `= { 1, 2, 3 }` (array initializers) into `= [ 1, 2, 3 ]`
  return src.replace(/(\[\s*\w*\s*\]\s*=\s*)\{([^;{}]*)\}/g, "$1[$2]");
}

function splitTopLevelCommas(s) {
  const parts = [];
  let depth = 0,
    start = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === "(" || ch === "[" || ch === "{") depth++;
    else if (ch === ")" || ch === "]" || ch === "}") depth--;
    else if (ch === "," && depth === 0) {
      parts.push(s.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(s.slice(start));
  return parts;
}

export function transpileArduino(source) {
  if (typeof source !== "string" || !source.trim()) {
    throw new Error("Sketch is empty.");
  }
  const { out: stripped, literals } = maskLiteralsAndStripComments(source);
  const lines = stripped.split("\n");
  const defines = [];
  const keptLines = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const includeMatch = line.match(/^\s*#\s*include\b/);
    if (includeMatch) {
      keptLines.push("");
      continue;
    }
    const defMatch = line.match(/^\s*#\s*define\s+([A-Za-z_]\w*)\s+(.+?)\s*$/);
    if (defMatch) {
      defines.push([defMatch[1], defMatch[2]]);
      keptLines.push("");
      continue;
    }
    keptLines.push(line);
  }
  let code = keptLines.join("\n");
  // Apply #define substitutions (longest names first)
  for (const [name, val] of defines.sort((a, b) => b[0].length - a[0].length)) {
    const re = new RegExp("\\b" + name + "\\b", "g");
    code = code.replace(re, val);
  }

  // Convert hardware library declarations into runtime constructors
  code = code.replace(
    /\bServo\s+([A-Za-z_]\w*)\s*;/g,
    "let $1 = __rt.createServo();",
  );
  code = code.replace(
    /\bLiquidCrystal_I2C\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*;/g,
    "let $1 = __rt.createLCD($2);",
  );
  code = code.replace(
    /\bDHT\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*;/g,
    "let $1 = __rt.createDHT($2);",
  );

  // Convert typed function definitions into async JS functions and collect names
  const userFns = new Set();
  const fnRe = new RegExp(
    `(^|[;{}\n])\\s*${ARDUINO_TYPES}\\s+([A-Za-z_]\\w*)\\s*\\(([^)]*)\\)\\s*\\{`,
    "gm",
  );
  code = code.replace(fnRe, (full, prefix, name, params) => {
    if (["if", "for", "while", "switch", "else"].includes(name)) return full;
    userFns.add(name);
    const cleanedParams = params.trim() === "void" || !params.trim()
      ? ""
      : splitTopLevelCommas(params)
          .map((p) => {
            const tokens = p.trim().split(/\s+/);
            return tokens[tokens.length - 1].replace(/\[\]|\[\d+\]|\*/g, "");
          })
          .join(", ");
    return `${prefix} async function ${name}(${cleanedParams}) {`;
  });

  if (!userFns.has("setup") && !userFns.has("loop")) {
    throw new Error("Add setup() and loop() functions to your Arduino sketch.");
  }

  // Convert array initializers `int a[] = {1,2};` -> `int a[] = [1,2];`
  code = convertArrayInit(code);

  // Convert variable declarations inside `for (...)` and statements
  const varDeclRe = new RegExp(
    `(^|[;{}\n(])(\\s*)${ARDUINO_TYPES}\\s+([^;()\n]+?)(?=[;)])`,
    "gm",
  );
  // Two-pass safely handles `const int R = 11, G = 5;` and `int i = 0` inside for()
  code = code.replace(varDeclRe, (full, prefix, ws, rest) => {
    if (/\b(?:function|return)\b/.test(rest)) return full;
    if (/^\s*$/.test(rest)) return full;
    const isConst = /\bconst\b/.test(full.slice(prefix.length, full.length - rest.length));
    // Skip function declarations already converted
    if (rest.includes("{")) return full;
    const fixed = rest.replace(/\b([A-Za-z_]\w*)\s*\[\s*\d*\s*\]/g, "$1");
    return `${prefix}${ws}${isConst && !fixed.includes("++") ? "const" : "let"} ${fixed}`;
  });
  // Handle remaining `const int A = 1;` or `byte x = 0;` that had parens like `int raw = analogRead(POT);`
  const varStmtRe = new RegExp(
    `(^|[;{}\n])(\\s*)${ARDUINO_TYPES}\\s+([A-Za-z_]\\w*(?:\\s*\\[\\s*\\d*\\s*\\])?\\s*(?:=[^;]+)?;)`,
    "gm",
  );
  code = code.replace(varStmtRe, (full, prefix, ws, rest) => {
    if (/\b(?:function|return)\b/.test(rest)) return full;
    const head = full.slice(prefix.length, full.length - rest.length);
    const fixed = rest.replace(/\b([A-Za-z_]\w*)\s*\[\s*\d*\s*\]/g, "$1");
    const kw = /\bconst\b/.test(head) && !splitTopLevelCommas(fixed).some((x) => !x.includes("="))
      ? "const"
      : "let";
    return `${prefix}${ws}${kw} ${fixed}`;
  });

  // Insert cooperative yield after opening brace of while/for/do loops
  code = code.replace(
    /\b(for|while)\s*\(([^;]*;[^;]*;[^)]*|[^)]*)\)\s*\{/g,
    (m) => `${m} await __rt.tick();`,
  );
  code = code.replace(/\bdo\s*\{/g, "do { await __rt.tick();");

  // Await delay/delayMicroseconds and user-defined functions (except inside their declaration)
  code = code.replace(
    /(?<!\bfunction\s)(?<!\bawait\s)\b(delay|delayMicroseconds)\s*\(/g,
    "await $1(",
  );
  for (const name of userFns) {
    if (name === "setup" || name === "loop") continue;
    const callRe = new RegExp(
      `(?<!function\\s)(?<!await\\s)(?<!\\.)\\b${name}\\s*\\(`,
      "g",
    );
    code = code.replace(callRe, `await ${name}(`);
  }

  // Convert C-style (int)x casts carefully only for known numeric types
  code = code.replace(/\(\s*(?:int|float|double|long|byte)\s*\)(?=\s*[\w(])/g, "");

  // Restore string/char literals safely
  code = restoreLiterals(code, literals);

  // Wrap in strict scoped runner with all Uno API bindings passed explicitly
  const wrapper = `
"use strict";
const {
  HIGH, LOW, INPUT, OUTPUT, INPUT_PULLUP, LED_BUILTIN,
  A0, A1, A2, A3, A4, A5, DHT11, DHT22,
  RISING, FALLING, CHANGE,
  pinMode, digitalWrite, digitalRead, analogWrite, analogRead,
  delay, delayMicroseconds, millis, micros,
  tone, noTone, pulseIn, attachInterrupt, digitalPinToInterrupt,
  map, constrain, min, max, abs, sq, sqrt, pow, random, randomSeed,
  isnan, bitRead, bitSet, bitClear, bitWrite,
  Serial, EEPROM,
} = __rt;
${code}
if (typeof setup === "function") await setup();
let __loops = 0;
while (__rt.isRunning() && __loops < 100000) {
  __loops++;
  if (typeof loop === "function") await loop();
  else break;
  await __rt.tick();
}
`;
  return wrapper;
}

const EEPROM_STORAGE_KEY = "codnivo_arduino_eeprom";
function loadEEPROM() {
  try {
    const raw = globalThis.localStorage?.getItem(EEPROM_STORAGE_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr) && arr.length === 1024) return arr;
    }
  } catch {}
  return new Array(1024).fill(0);
}
function saveEEPROM(mem) {
  try {
    globalThis.localStorage?.setItem(EEPROM_STORAGE_KEY, JSON.stringify(mem));
  } catch {}
}

export function createArduinoRuntime({ onState, onSerial, onTone, initialParts = [], speed = 1 }) {
  const pins = {};
  for (let i = 0; i <= 13; i++) {
    pins[i] = { mode: "INPUT", digital: 0, pwm: 0, isPwm: false };
  }
  const analog = { A0: 512, A1: 0, A2: 0, A3: 0, A4: 0, A5: 0 };
  const servos = {};
  const lcds = [];
  const sensors = { distance: 80, temp: 26, humidity: 55 };
  const interrupts = {};
  const serialRx = [];
  const eeprom = loadEEPROM();
  let running = false;
  let startTime = Date.now();
  let simOffset = 0;
  let lastEmit = 0;
  let txPulse = 0;
  let rxPulse = 0;
  let toneState = { pin: null, freq: 0, active: false };
  let toneTimer = null;

  for (const p of initialParts) {
    if (p.type === "pot" && p.pin in analog) analog[p.pin] = Number(p.value ?? 512);
    if (p.type === "ultrasonic") sensors.distance = Number(p.distance ?? 80);
    if (p.type === "dht22") {
      sensors.temp = Number(p.temp ?? 26);
      sensors.humidity = Number(p.humidity ?? 55);
    }
    if (p.type === "button" && p.pin in pins) {
      pins[p.pin].digital = 1; // default pull-up idle HIGH
    }
  }

  function snapshot() {
    return {
      running,
      pins: JSON.parse(JSON.stringify(pins)),
      analog: { ...analog },
      servos: { ...servos },
      lcd: lcds[0]
        ? {
            rows: lcds[0].rows.map((r) => r.join("")),
            backlight: lcds[0].backlight,
          }
        : null,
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
    if (typeof p === "string" && /^A[0-5]$/.test(p)) return p;
    const n = Number(p);
    if (n >= 14 && n <= 19) return "A" + (n - 14);
    return n;
  };
  let serialLine = "";
  function serialWrite(text, nl = false) {
    txPulse = Date.now();
    const formatted =
      typeof text === "number" && !Number.isInteger(text)
        ? text.toFixed(2)
        : String(text ?? "");
    serialLine += formatted;
    if (nl) {
      onSerial?.(serialLine);
      serialLine = "";
    }
    emit();
  }

  const rt = {
    HIGH: 1,
    LOW: 0,
    INPUT: "INPUT",
    OUTPUT: "OUTPUT",
    INPUT_PULLUP: "INPUT_PULLUP",
    LED_BUILTIN: 13,
    A0: "A0",
    A1: "A1",
    A2: "A2",
    A3: "A3",
    A4: "A4",
    A5: "A5",
    DHT11: 11,
    DHT22: 22,
    RISING: "RISING",
    FALLING: "FALLING",
    CHANGE: "CHANGE",
    isRunning: () => running,
    async tick() {
      if (!running) throw new Error("__STOP__");
      await new Promise((r) => setTimeout(r, 8));
      if (!running) throw new Error("__STOP__");
    },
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
      if (k in pins) return pins[k].digital ? 1 : 0;
      return 0;
    },
    analogWrite(p, v) {
      const k = normPin(p);
      const val = Math.max(0, Math.min(255, Math.round(Number(v) || 0)));
      if (k in pins) {
        pins[k].pwm = val;
        pins[k].digital = val > 0 ? 1 : 0;
        pins[k].isPwm = true;
      }
      emit();
    },
    analogRead(p) {
      const k = normPin(p);
      if (k in analog) return Math.max(0, Math.min(1023, Math.round(analog[k])));
      return 0;
    },
    async delay(ms) {
      simOffset += Number(ms) || 0;
      emit(true);
      await sleep(Math.min(Number(ms) || 0, 5000));
      if (!running) throw new Error("__STOP__");
    },
    async delayMicroseconds(us) {
      if (!running) throw new Error("__STOP__");
      if (us > 1000) await sleep(us / 1000);
    },
    millis: () => Math.round(Date.now() - startTime + simOffset * 0),
    micros: () => Math.round((Date.now() - startTime) * 1000),
    tone(p, freq, dur) {
      const f = Math.max(31, Math.min(8000, Number(freq) || 440));
      toneState = { pin: normPin(p), freq: f, active: true };
      onTone?.(f, true);
      emit(true);
      clearTimeout(toneTimer);
      if (dur) {
        toneTimer = setTimeout(() => {
          stopTone();
        }, Math.max(40, Number(dur) / Math.max(0.25, speed)));
      }
    },
    noTone() {
      stopTone();
    },
    pulseIn() {
      // HC-SR04 round trip: distance(cm) * 2 / 0.034 ≈ distance * 58.82 us
      return Math.round(sensors.distance * 58.82);
    },
    digitalPinToInterrupt: (p) => normPin(p),
    attachInterrupt(pin, fn, mode) {
      const k = normPin(pin);
      interrupts[k] = { fn, mode };
    },
    map: (x, inMin, inMax, outMin, outMax) =>
      Math.trunc(((x - inMin) * (outMax - outMin)) / (inMax - inMin) + outMin),
    constrain: (x, a, b) => Math.min(b, Math.max(a, x)),
    min: Math.min,
    max: Math.max,
    abs: Math.abs,
    sq: (x) => x * x,
    sqrt: Math.sqrt,
    pow: Math.pow,
    random: (a, b) =>
      b === undefined
        ? Math.floor(Math.random() * a)
        : Math.floor(a + Math.random() * (b - a)),
    randomSeed() {},
    isnan: (x) => Number.isNaN(Number(x)),
    bitRead: (x, n) => (x >> n) & 1,
    bitSet: (x, n) => x | (1 << n),
    bitClear: (x, n) => x & ~(1 << n),
    bitWrite: (x, n, b) => (b ? x | (1 << n) : x & ~(1 << n)),
    Serial: {
      begin() {},
      print: (v) => serialWrite(v, false),
      println: (v = "") => serialWrite(v, true),
      available: () => serialRx.length,
      read: () => {
        if (!serialRx.length) return -1;
        rxPulse = Date.now();
        return serialRx.shift();
      },
      flush() {},
    },
    EEPROM: {
      read: (addr) => eeprom[addr & 1023] ?? 0,
      write: (addr, val) => {
        eeprom[addr & 1023] = (Number(val) || 0) & 255;
        saveEEPROM(eeprom);
      },
      update: (addr, val) => {
        const idx = addr & 1023;
        const v = (Number(val) || 0) & 255;
        if (eeprom[idx] !== v) {
          eeprom[idx] = v;
          saveEEPROM(eeprom);
        }
      },
    },
    createServo() {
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
        read() {
          return attachedPin !== null ? servos[attachedPin] ?? 90 : 0;
        },
      };
    },
    createLCD(_addr = 0x27, cols = 16, numRows = 2) {
      const lcd = {
        cols,
        rows: Array.from({ length: numRows }, () => Array(cols).fill(" ")),
        cursor: { c: 0, r: 0 },
        backlight: true,
      };
      lcds.push(lcd);
      return {
        init() {
          emit(true);
        },
        begin() {
          emit(true);
        },
        backlight() {
          lcd.backlight = true;
          emit(true);
        },
        noBacklight() {
          lcd.backlight = false;
          emit(true);
        },
        clear() {
          lcd.rows = Array.from({ length: numRows }, () => Array(cols).fill(" "));
          lcd.cursor = { c: 0, r: 0 };
          emit(true);
        },
        setCursor(c, r) {
          lcd.cursor = {
            c: Math.max(0, Math.min(cols - 1, Math.round(c) || 0)),
            r: Math.max(0, Math.min(numRows - 1, Math.round(r) || 0)),
          };
        },
        print(val) {
          const text =
            typeof val === "number" && !Number.isInteger(val)
              ? val.toFixed(2)
              : String(val ?? "");
          for (const ch of text) {
            if (lcd.cursor.c >= cols) break;
            lcd.rows[lcd.cursor.r][lcd.cursor.c++] = ch;
          }
          emit();
        },
      };
    },
    createDHT() {
      return {
        begin() {},
        readTemperature: () => sensors.temp,
        readHumidity: () => sensors.humidity,
      };
    },
  };

  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;

  return {
    snapshot,
    async start(code) {
      if (running) return;
      const compiled = transpileArduino(code);
      const runner = new AsyncFunction("__rt", compiled);
      running = true;
      startTime = Date.now();
      serialLine = "";
      emit(true);
      try {
        await runner(rt);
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
      running = false;
      stopTone();
      emit(true);
    },
    setSpeed(s) {
      speed = Math.max(0.25, Math.min(4, Number(s) || 1));
    },
    setButton(pin, pressed) {
      const k = normPin(pin);
      if (!(k in pins)) return;
      const prev = pins[k].digital;
      pins[k].pressed = pressed;
      // INPUT_PULLUP buttons are active-low (pressed -> 0, released -> 1)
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
            isr.fn();
          } catch {}
        }
      }
    },
    setAnalog(pin, value) {
      const k = normPin(pin);
      if (k in analog) {
        analog[k] = Math.max(0, Math.min(1023, Math.round(Number(value) || 0)));
        emit(true);
      }
    },
    setSensor(key, value) {
      if (key in sensors) {
        sensors[key] = Number(value);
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
