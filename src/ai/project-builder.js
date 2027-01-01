import { readTiming } from "./project-timing.js";
import { readInt, readNumber } from "../courses/c/input.js";
// Nivo AI Interactive Sandbox Project Builder
// Parses natural-language project prompts strictly inside Sandbox mode across the course tracks
// asks the learner for component values, then builds a conflict-free runnable project.
import { boards, pinName } from "../simulators/hardware/boards.js";
import { inspectCircuit } from "../simulators/hardware/circuit-builder.js";

const HARDWARE_PATTERNS = [
  ["tft", /\b(tft|ili9341|color\s*(?:lcd|screen|display)|320\s*[x×]\s*240)\b/i],
  ["oled", /\b(oled|ssd1306|128\s*[x×]\s*64)\b/i],
  ["lcd", /\b(lcd\s*1602|16\s*[x×]\s*2|character\s*lcd|\blcd\b(?!.*tft))\b/i],
  ["bme280", /\b(bme\s*280|pressure\s*sensor|barometer)\b/i],
  ["dht22", /\b(dht\s*22|dht\s*11|humidity\s*sensor|temp(?:erature)?\s*sensor)\b/i],
  ["pot", /\b(potentiometer|\bpot\b|dial|knob|variable\s*resistor)\b/i],
  ["ldr", /\b(ldr|photo\s*resistor|light\s*sensor|brightness\s*sensor)\b/i],
  ["ultrasonic", /\b(ultrasonic|hc-?sr04|sonar|distance\s*sensor|parking)\b/i],
  ["pir", /\b(pir|hc-?sr501|motion\s*sensor)\b/i],
  ["relay", /\b(relay|lamp\s*switch|mains\s*switch)\b/i],
  ["neopixel", /\b(neopixel|ws2812b?|rgb\s*(?:strip|ring|bar)|pixel\s*(?:strip|ring))\b/i],
  ["max7219", /\b(max\s*7219|dot\s*matrix|led\s*matrix|8\s*[x×]\s*8\s*(?:matrix|led))\b/i],
  ["servo", /\b(servo|sg90|motor\s*arm)\b/i],
  ["buzzer", /\b(buzzer|piezo|beeper|alarm\s*tone|horn)\b/i],
  ["rgb", /\b(rgb\s*led|tri-?color\s*led)\b/i],
  ["button", /\b(push\s*button|button|switch|tactile)\b/i],
  ["touch", /\b(touch\s*sensor|capacitive\s*touch)\b/i],
  ["led", /\b(?<!rgb\s)(?<!8\s*[x×]\s*8\s)(?<!neo\s?pixel\s)\bleds?\b/i],
];

export const PART_NAMES = {
  tft: "ILI9341 TFT LCD (SPI)",
  oled: "SSD1306 OLED (I²C)",
  lcd: "LCD1602 (I²C)",
  bme280: "BME280 (I²C)",
  dht22: "DHT22 Sensor",
  pot: "Potentiometer",
  ldr: "LDR Light Sensor",
  ultrasonic: "HC-SR04 Ultrasonic",
  pir: "PIR Motion (HC-SR501)",
  relay: "Relay Module",
  neopixel: "WS2812B NeoPixel",
  max7219: "MAX7219 8×8 (SPI)",
  servo: "SG90 Servo",
  buzzer: "Piezo Buzzer",
  rgb: "RGB LED",
  button: "Pushbutton",
  touch: "Touch Sensor",
  led: "LED",
};

const CREATE_INTENT = /\b(make|build|create|design|generate|wire up|assemble|construct|write|develop|set up|new project|i (?:want|need)|give me)\b/i;
const BOARD_HINTS = [
  ["stm32", /\b(stm32|nucleo|f401re)\b/i],
  ["pico", /\b(pico|rp2040)\b/i],
  ["esp32", /\besp[ -]?32\b/i],
  ["rpi", /\b(?:raspberry\s*)?pi\s*4\b|\brpi\b/i],
  ["arduino", /\b(arduino|uno)\b/i],
];

export function componentIds(q) {
  const found = HARDWARE_PATTERNS.filter(([, pattern]) => pattern.test(q)).map(([id]) => id);
  return found.filter(id => id !== "lcd" || !found.includes("tft") || /1602|16\s*[x×]\s*2|character/i.test(q));
}

export function detectProjectRequest(question, track) {
  const q = String(question || "").trim();
  if (!q || !["c","python","arduino","esp32","pico","stm32","rpi","java","git"].includes(track)) return null;
  // Explanations, reviews and debugging stay in the normal tutor flow.
  if (/^(?:please\s+)?(?:how|what|when|where|why|which|explain|help me debug|debug|review|fix|check|compare|can i|do not|don't)\b/i.test(q)) return null;
  const create = CREATE_INTENT.test(q) || /^(?:a\s+)?(?:project|circuit|wire|connect)\b/i.test(q);
  const parts = componentIds(q);
  if (!create && !(parts.length > 1 && !q.includes("?") && /^(tft|led|potentiometer|oled|servo|lcd|dht22|bme280|esp32|arduino|pico)\b/i.test(q))) return null;
  if (track === "git" || track === "java") {
    const fields = [{ key: "title", label: "Project title", type: "text" }];
    if (track === "git" && /\b(git|branch|merge|commit)\b/i.test(q)) {
      const title = "Feature branch workflow";
      fields[0].value = title;
      fields.push({ key: "branch", type: "text", label: "New branch name", value: "feature" });
      return { track, kind: "branch", title, fields, parts: [] };
    }
    if (track === "java" && /\b(temperature|converter|celsius|fahrenheit|calculator|arithmetic)\b/i.test(q)) {
      const kind = /calc|arithmetic/i.test(q) ? "sum" : "temperature";
      const title = kind === "sum" ? "Addition calculator" : "Celsius to Fahrenheit";
      fields[0].value = title;
      fields.push({ key: "first", type: "number", label: kind === "sum" ? "First integer" : "Celsius", min: -10000, max: 10000, value: 20 });
      if (kind === "sum") fields.push({ key: "second", type: "number", label: "Second integer", min: -10000, max: 10000, value: 12 });
      return { track, kind, title, fields, parts: [] };
    }
    if (!BOARD_HINTS.some(([, re]) => re.test(q))) return null;
  }
  if (parts.length) {
    const board = BOARD_HINTS.find(([, re]) => re.test(q))?.[0] ??
      (track === "python" ? "rpi" : track === "c" ? "arduino" : track);
    const title = parts.slice(0, 3).map(id => PART_NAMES[id].split(" (")[0]).join(" + ").slice(0, 60);
    return buildWizardSpec(board, title, parts, q);
  }
  if (track !== "c" && track !== "python") return null;
  const templates = [
    ["calculator", /\b(calc|calculator|arithmetic)\b/i, "Interactive Calculator", "18\n*\n4"],
    ["converter", /\b(temp(?:erature)?|celsius|fahrenheit)\b/i, "Temperature Converter", "28"],
    ["banking", /\b(bank\w*|account|balance|wallet|atm)\b/i, "Mini Banking Program", "1000\n250"],
    ["tracker", /\b(grade\w*|student|marks?|scores?)\b/i, "Student Grade Tracker", "88\n92\n79"],
    ["game", /\b(guess\w*|number game)\b/i, "Number Guessing Game", "5\n7"],
    ["logger", /\b(log|logger|logging|notes?)\b/i, "File Data Logger", ""],
    ["gui", /\b(pyqt5?|gui|control panel)\b/i, "PyQt5 Control Panel", ""],
  ];
  const template = templates.find(([, re]) => re.test(q));
  if (!template || (template[0] === "gui" && track !== "python")) return null;
  const [kind, , title, stdin] = template;
  const fields = [{ key: "title", label: "Project title", type: "text", value: title }];
  if (stdin) fields.push({ key: "stdin", label: "Sample input (one value per line)", type: "textarea", value: stdin });
  if (kind === "converter" || kind === "logger") fields.push({
    key: "threshold", label: "Alert threshold (°C)", type: "number", min: -100, max: 500, value: 30,
  });
  if (kind === "game") fields.push({ key: "target", label: "Number to guess", type: "number", min: 1, max: 100, value: 7 });
  return { track, kind, title, fields, parts: [] };
}

export function fieldError(field, raw) {
  if (raw == null || !String(raw).trim()) return field.type === "select" ? "Choose an available option." : "Enter a value.";
  if (field.type === "textarea" && String(raw).length > 500) return "Use up to 500 characters.";
  if (field.key === "branch" && (!/^[a-zA-Z][a-zA-Z0-9_-]{0,39}$/.test(raw) || /^(main|HEAD)$/i.test(raw)))
    return "Choose a new branch starting with a letter. Use letters, digits, underscores or dashes.";
  if (field.type === "number" && (!Number.isInteger(Number(raw)) || Number(raw) < field.min || Number(raw) > field.max))
    return "Enter a whole number from " + field.min + " to " + field.max + ".";
  if (field.type === "select" && !field.options.some(([id]) => id === raw)) return "Choose an available option.";
  if (field.type === "text" && (String(raw).length > (field.maxLength || 60) || /["'\\;\r\n]|[*/]\/|\/\*/.test(raw)))
    return "Use a shorter label without quotes, comments, backslashes or semicolons.";
  return "";
}

function safeColorToRgb565(color) {
  return color === "emerald" ? "0x07E0" : color === "rose" ? "0xF800" : color === "amber" ? "0xFD20" : "0x03DF";
}

function safeHexRgb(color) {
  return color === "green" || color === "emerald"
    ? [16, 185, 129]
    : color === "red" || color === "rose"
      ? [239, 68, 68]
      : color === "amber" || color === "yellow"
        ? [245, 158, 11]
        : [0, 160, 255];
}

function cleanText(val, max = 18, fallback = "CODNIVO") {
  const s = String(val ?? "")
    .replace(/["'\\\r\n;]/g, "")
    .trim()
    .slice(0, max);
  return s || fallback;
}

export function buildWizardSpec(track, title, parts, prompt = "") {
  const maxAdc =
    track === "uno" || track === "arduino" || track === "rpi" ? 1023 : 4095;
  const fields = [{ key: "title", label: "Project title", type: "text", value: title }];
  if (parts.includes("tft")) {
    fields.push({ key: "tftTitle", label: "TFT LCD screen header", type: "text", value: "LIVE MONITOR" });
    fields.push({
      key: "tftTheme",
      label: "TFT accent color",
      type: "select",
      value: "blue",
      options: [
        ["blue", "Blue"],
        ["emerald", "Emerald"],
        ["amber", "Amber"],
        ["rose", "Red"],
      ],
    });
  }
  if (parts.includes("oled")) {
    fields.push({ key: "oledTitle", label: "OLED header text", type: "text", value: "CODNIVO OLED" });
  }
  if (parts.includes("lcd")) {
    fields.push({ key: "lcdTitle", label: "LCD1602 row 1 text", type: "text", value: "Codnivo Lab" });
  }
  if (parts.includes("pot")) {
    const pi = track === "rpi";
    const board = pi ? null : boards[track === "arduino" ? "uno" : track];
    const hasI2c = parts.some(id => ["lcd", "oled", "bme280"].includes(id));
    const inputs = pi ? Array.from({ length: 8 }, (_, i) => i)
      : board.adc.filter(pin => (!hasI2c || !board.i2c.includes(pin)) && (track !== "esp32" || pin >= 32));
    const options = inputs.map(pin => [String(pin), pi ? "MCP3008 · CH" + pin : pinName(board, pin)]);
    const requested = prompt.match(/\b(?:potentiometer|pot|dial)\s+(?:on\s+(?:pin\s+)?|pin\s*)(?:gpio|gp|ch)?\s*((?:P[ABC]|A)?\d+)\b/i)?.[1]?.toUpperCase();
    const aliases = track === "stm32" ? { A0: "0", A3: "16", A4: "33", A5: "32" }
      : track === "pico" ? { A0: "26", A1: "27", A2: "28" } : {};
    const selected = requested
      ? options.find(([id,label]) => id === (aliases[requested] ?? requested) || label === requested)?.[0]
      : options[0][0];
    if (selected === undefined) options.unshift(["", requested + " unavailable · select a pin"]);
    fields.push({
      key: "potPin", label: pi ? "ADC channel" : "Potentiometer signal pin", type: "select",
      options, value: selected ?? "",
    });
    fields.push({
      key: "potValue",
      label: `Potentiometer start value (0–${maxAdc})`,
      type: "number",
      min: 0,
      max: maxAdc,
      value: Math.round(maxAdc * 0.6),
    });
    fields.push({
      key: "potThreshold",
      label: `Alert threshold (0–${maxAdc})`,
      type: "number",
      min: 0,
      max: maxAdc,
      value: Math.round(maxAdc * 0.75),
    });
  }
  if (parts.includes("ldr")) {
    fields.push({
      key: "ldrValue",
      label: `LDR light start value (0–${maxAdc})`,
      type: "number",
      min: 0,
      max: maxAdc,
      value: Math.round(maxAdc * 0.45),
    });
  }
  if (parts.includes("bme280") || parts.includes("dht22")) {
    fields.push({ key: "tempValue", label: "Start temperature (°C)", type: "number", min: track === "rpi" ? -20 : -10, max: 60, value: 26 });
    fields.push({ key: "humValue", label: "Start humidity (%)", type: "number", min: 0, max: 100, value: 55 });
    fields.push({ key: "tempLimit", label: "High-temp alert (°C)", type: "number", min: 0, max: 60, value: 30 });
  }
  if (parts.includes("ultrasonic")) {
    fields.push({ key: "distanceValue", label: "Start distance (cm)", type: "number", min: 2, max: 300, value: 35 });
    fields.push({ key: "distanceLimit", label: "Alarm threshold (cm)", type: "number", min: 5, max: 200, value: 25 });
  }
  if (parts.includes("servo")) {
    fields.push({ key: "servoAngle", label: "Start servo angle (0–180°)", type: "number", min: 0, max: 180, value: 90 });
  }
  if (parts.includes("led") || parts.includes("neopixel")) {
    fields.push({
      key: "ledColor",
      label: parts.includes("neopixel") ? "LED / NeoPixel color" : "LED color",
      type: "select",
      value: "blue",
      options: [
        ["blue", "Blue"],
        ["green", "Green"],
        ["red", "Red"],
        ["yellow", "Yellow"],
      ],
    });
  }
  if (parts.includes("buzzer") && track !== "rpi") {
    fields.push({ key: "buzzerFreq", label: "Buzzer tone (Hz)", type: "number", min: 200, max: 4000, value: 880 });
  }
  if (parts.includes("max7219")) {
    fields.push({
      key: "matrixMode",
      label: "MAX7219 display pattern",
      type: "select",
      value: "bar",
      options: [
        ["bar", "Live level bar"],
        ["heart", "Solid checker / pulse"],
      ],
    });
  }
  fields.push({ key: "interval", label: "Refresh interval (ms)", type: "number", min: 100, max: 5000, value: 350 });
  const initial = prompt.match(/\b(?:pot(?:entiometer)?|knob|dial)\s*(?:start(?:s|ing)?(?: value)?|value|set)?\s*(?:of|at|to|is|=|:)?\s*(-?\d+)(?:\s*(%)|(?!\w|\s*(?:ms|kΩ|ohms?)))/i);
  const limit = prompt.match(/\b(?:alert(?: threshold)?|threshold)\s*(?:of|at|above|to|is|=|:)?\s*(-?\d+)\s*(%?)(?!\w)/i);
  const delay = readTiming(prompt.replace(/["'][^"']*["']/g, " "));
  const header = prompt.match(/(?:header|tft title|display text)\s*(?:is|=|:)?\s*["']([^"']+)["']/i);
  const theme = prompt.match(/\b(amber|emerald|green|rose|red|blue)\b/i)?.[1].toLowerCase();
  const reading = match => match?.[2] ? Math.round(maxAdc * Number(match[1]) / 100) : Number(match[1]);
  for (const field of fields) {
    if (field.key === "potValue" && initial) field.value = reading(initial);
    if (field.key === "potThreshold" && limit) field.value = reading(limit);
    if (field.key === "interval" && delay) field.value = delay.ms;
    if (header && field.key === (parts.includes("tft") ? "tftTitle" : parts.includes("oled") ? "oledTitle" : "lcdTitle"))
      field.value = header[1];
    if (field.key === "tftTheme" && theme) field.value = ({ red: "rose", green: "emerald" })[theme] || theme;
    if (field.key === "ledColor" && theme) field.value = ({ rose: "red", amber: "yellow", emerald: "green" })[theme] || theme;
    if (field.key === "tftTitle") field.maxLength = 18;
    if (["oledTitle", "lcdTitle"].includes(field.key)) field.maxLength = 16;
  }
  return { track, kind: "hardware", title, parts, fields, prompt };
}

function allocateBoardParts(board, reqTypes, values) {
  const used = new Set();
  const reserve = (pin) => used.add(String(pin));
  if (reqTypes.some((t) => ["lcd", "oled", "bme280"].includes(t))) {
    (board.i2c || []).forEach(reserve);
  }
  if (reqTypes.some((t) => ["tft", "max7219"].includes(t))) {
    if (board.spi) [board.spi.mosi, board.spi.miso, board.spi.sck].forEach(reserve);
  }
  if (reqTypes.includes("tft") && board.spi) {
    reserve(board.spi.cs);
    reserve(board.spi.dc);
    reserve(board.spi.rst);
  }
  if (reqTypes.includes("max7219") && board.spi) reserve(board.spi.cs);
  const inputOnly = new Set((board.inputOnly || []).map(String));
  const pickOut = () => {
    const candidates = [...board.outputs, ...board.digital];
    const free = candidates.find((p) => !used.has(String(p)) && !inputOnly.has(String(p)) && board.headers.some((r) => r.includes(p)));
    if (free === undefined) throw Error("Not enough free output pins on " + board.name);
    reserve(free);
    return free;
  };
  const pickAdc = (preferred) => {
    const free = board.adc.find((p) => !used.has(String(p)) && (preferred === undefined || String(p) === preferred));
    if (free === undefined) throw Error("Not enough free analog pins on " + board.name);
    reserve(free);
    return free;
  };

  // Reserve constrained inputs before general GPIO. A change in the order
  // of a request must never take the learner's chosen analog pin.
  const potPin = reqTypes.includes("pot") ? pickAdc(values.potPin) : null;
  const lightPin = reqTypes.includes("ldr") ? pickAdc() : null;
  const parts = [];
  const labelPin = (p) => pinName(board, p);
  const color = ["red", "green", "blue", "yellow"].includes(values.ledColor) ? values.ledColor : "blue";

  for (const type of reqTypes) {
    if (type === "tft") {
      parts.push({
        type: "tft",
        id: "tft_ai",
        csPin: board.spi.cs,
        dcPin: board.spi.dc,
        rstPin: board.spi.rst,
        label: `TFT LCD (CS ${labelPin(board.spi.cs)})`,
      });
    } else if (type === "max7219") {
      const cs = reqTypes.includes("tft") ? pickOut() : board.spi.cs;
      reserve(cs);
      parts.push({
        type: "max7219",
        id: "mx_ai",
        csPin: cs,
        label: `MAX7219 8x8 (CS ${labelPin(cs)})`,
      });
    } else if (type === "oled") {
      parts.push({ type: "oled", id: "oled_ai", label: `OLED 128x64 (${board.i2c.map(labelPin).join("/")})` });
    } else if (type === "lcd") {
      parts.push({ type: "lcd", id: "lcd_ai", label: `LCD1602 I2C (${board.i2c.map(labelPin).join("/")})` });
    } else if (type === "bme280") {
      parts.push({ type: "bme280", id: "bme_ai", temp: values.tempValue, humidity: values.humValue, label: `BME280 I2C (${board.i2c.map(labelPin).join("/")})` });
    } else if (type === "pot") {
      const pin = potPin;
      parts.push({ type: "pot", id: "pot_ai", pin, value: values.potValue, label: `Potentiometer (${labelPin(pin)})` });
    } else if (type === "ldr") {
      const pin = lightPin;
      parts.push({ type: "ldr", id: "ldr_ai", pin, value: values.ldrValue, label: `LDR (${labelPin(pin)})` });
    } else if (type === "ultrasonic") {
      const trig = pickOut();
      const echo = pickOut();
      parts.push({ type: "ultrasonic", id: "us_ai", trigPin: trig, echoPin: echo, distance: values.distanceValue, label: `HC-SR04 (${labelPin(trig)}/${labelPin(echo)})` });
    } else if (type === "rgb") {
      const pins = [pickOut(), pickOut(), pickOut()];
      parts.push({ type: "rgb", id: "rgb_ai", pins, label: `RGB (${pins.map(labelPin).join("/")})` });
    } else if (type === "led") {
      const pin = pickOut();
      parts.push({ type: "led", id: "led_ai", pin, color, label: `LED ${color} (${labelPin(pin)})` });
    } else if (type === "button") {
      const pin = pickOut();
      parts.push({ type: "button", id: "btn_ai", pin, color: "blue", label: `Button (${labelPin(pin)})` });
    } else if (type === "touch") {
      const pin = [4, 12, 13, 14, 15, 27, 32, 33].find(p => !used.has(String(p)) && board.headers.some(row => row.includes(p)));
      if (pin === undefined) throw Error("No free touch pin.");
      reserve(pin);
      parts.push({ type: "touch", id: "touch_ai", pin, value: 68, label: `Touch (${labelPin(pin)})` });
    } else if (type === "dht22") {
      const pin = pickOut();
      parts.push({ type: "dht22", id: "dht_ai", temp: values.tempValue, humidity: values.humValue, pin, label: `DHT22 (${labelPin(pin)})` });
    } else if (type === "pir") {
      const pin = pickOut();
      parts.push({ type: "pir", id: "pir_ai", pin, label: `PIR (${labelPin(pin)})` });
    } else if (type === "relay") {
      const pin = pickOut();
      parts.push({ type: "relay", id: "relay_ai", pin, label: `Relay (${labelPin(pin)})` });
    } else if (type === "servo") {
      const pin = pickOut();
      parts.push({ type: "servo", id: "srv_ai", pin, label: `Servo (${labelPin(pin)})` });
    } else if (type === "buzzer") {
      const pin = pickOut();
      parts.push({ type: "buzzer", id: "bz_ai", pin, label: `Buzzer (${labelPin(pin)})` });
    } else if (type === "neopixel") {
      const pin = pickOut();
      parts.push({ type: "neopixel", id: "neo_ai", pin, label: `NeoPixel 8 (${labelPin(pin)})` });
    }
  }
  return parts;
}

function generateArduinoCode(board, parts, values) {
  const maxAdc = board.max;
  const includes = new Set();
  const globals = [];
  const setup = [`Serial.begin(${board.id === "uno" ? 9600 : 115200});`];
  const loop = [];

  const pot = parts.find((p) => p.type === "pot");
  const ldr = parts.find((p) => p.type === "ldr");
  const analogPart = pot || ldr;
  const tft = parts.find((p) => p.type === "tft");
  const oled = parts.find((p) => p.type === "oled");
  const lcd = parts.find((p) => p.type === "lcd");
  const bme = parts.find((p) => p.type === "bme280");
  const dht = parts.find((p) => p.type === "dht22");
  const pir = parts.find((p) => p.type === "pir");
  const us = parts.find((p) => p.type === "ultrasonic");
  const btn = parts.find((p) => p.type === "button");
  const led = parts.find((p) => p.type === "led");
  const rgb = parts.find((p) => p.type === "rgb");
  const relay = parts.find((p) => p.type === "relay");
  const buzzer = parts.find((p) => p.type === "buzzer");
  const servo = parts.find((p) => p.type === "servo");
  const neo = parts.find((p) => p.type === "neopixel");
  const mx = parts.find((p) => p.type === "max7219");
  const touch = parts.find((p) => p.type === "touch");

  const tftHeader = cleanText(values.tftTitle, 18, "LIVE MONITOR");
  const oledHeader = cleanText(values.oledTitle, 16, "CODNIVO OLED");
  const lcdHeader = cleanText(values.lcdTitle, 16, "Codnivo Lab");
  const tftAccent = safeColorToRgb565(values.tftTheme);
  const [nr, ng, nb] = safeHexRgb(values.ledColor);
  const potThresh = Math.max(0, Math.min(maxAdc, Number(values.potThreshold ?? Math.round(maxAdc * 0.75))));
  const tempLimit = Number(values.tempLimit ?? 30);
  const distLimit = Number(values.distanceLimit ?? 25);
  const freq = Math.max(200, Math.min(4000, Number(values.buzzerFreq ?? 880)));
  const startAngle = Math.max(0, Math.min(180, Number(values.servoAngle ?? 90)));

  if (analogPart && board.id !== "uno") setup.push("analogReadResolution(12);");
  if (tft) {
    includes.add("SPI");
    includes.add("Adafruit_ILI9341");
    globals.push(`Adafruit_ILI9341 tft(${tft.csPin}, ${tft.dcPin}, ${tft.rstPin});`);
    setup.push("SPI.begin();", "tft.begin();", "tft.setRotation(1);");
  }
  if (oled) {
    includes.add("Wire");
    includes.add("Adafruit_SSD1306");
    globals.push("Adafruit_SSD1306 display(128, 64);");
    setup.push("Wire.begin();", "display.begin();");
  }
  if (lcd) {
    includes.add("Wire");
    includes.add("LiquidCrystal_I2C");
    globals.push("LiquidCrystal_I2C lcd(0x27, 16, 2);");
    setup.push("lcd.init();", "lcd.backlight();", `lcd.setCursor(0, 0);`, `lcd.print("${lcdHeader}");`);
  }
  if (bme) {
    includes.add("Wire");
    includes.add("Adafruit_BME280");
    globals.push("Adafruit_BME280 bme;");
    setup.push("Wire.begin();", "bme.begin(0x76);");
  }
  if (dht) {
    includes.add("DHT");
    globals.push(`DHT dht(${dht.pin}, DHT22);`);
    setup.push("dht.begin();");
  }
  if (neo) {
    includes.add("Adafruit_NeoPixel");
    globals.push(`Adafruit_NeoPixel strip(8, ${neo.pin});`);
    setup.push("strip.begin();");
  }
  if (mx) {
    includes.add("SPI");
    setup.push("SPI.begin();", "pinMode(" + mx.csPin + ", OUTPUT);");
  }
  if (servo) {
    includes.add(board.id === "esp32" ? "ESP32Servo" : "Servo");
    globals.push("Servo motor;");
    setup.push(`motor.attach(${servo.pin});`, `motor.write(${startAngle});`);
  }
  if (btn) setup.push(`pinMode(${btn.pin}, INPUT_PULLUP);`);
  if (pir) setup.push(`pinMode(${pir.pin}, INPUT);`);
  if (led) setup.push(`pinMode(${led.pin}, OUTPUT);`);
  if (relay) setup.push(`pinMode(${relay.pin}, OUTPUT);`);
  if (buzzer) setup.push(`pinMode(${buzzer.pin}, OUTPUT);`);
  if (rgb) rgb.pins.forEach((p) => setup.push(`pinMode(${p}, OUTPUT);`));
  if (us) setup.push(`pinMode(${us.trigPin}, OUTPUT);`, `pinMode(${us.echoPin}, INPUT);`);

  // Loop reads sensors first
  if (pot) {
    loop.push(`int potRaw = analogRead(${pot.pin});`, `int pct = map(potRaw, 0, ${maxAdc}, 0, 100);`, 'Serial.print("POT = ");', 'Serial.print(potRaw);', 'Serial.print(" (");', 'Serial.print(pct);', 'Serial.println("%)");');
  }
  if (ldr) {
    loop.push(`int lightRaw = analogRead(${ldr.pin});`, 'Serial.print("LDR = ");', "Serial.println(lightRaw);");
  }
  if (bme) {
    loop.push("float tempC = bme.readTemperature();", "float humPct = bme.readHumidity();", "float presHpa = bme.readPressure() / 100.0;", 'Serial.print("BME280 T="); Serial.print(tempC); Serial.print("C RH="); Serial.println(humPct);');
  } else if (dht) {
    loop.push("float tempC = dht.readTemperature();", "float humPct = dht.readHumidity();", 'Serial.print("DHT22 T="); Serial.print(tempC); Serial.print("C RH="); Serial.println(humPct);');
  }
  if (pir) {
    loop.push(`int motion = digitalRead(${pir.pin});`, 'Serial.print("PIR = "); Serial.println(motion);');
  }
  if (btn) {
    loop.push(`bool pressed = digitalRead(${btn.pin}) == LOW;`);
  }
  if (touch) {
    loop.push(`int touchVal = touchRead(${touch.pin});`, 'Serial.print("TOUCH = "); Serial.println(touchVal);');
  }
  if (us) {
    loop.push(
      `digitalWrite(${us.trigPin}, LOW); delayMicroseconds(2);`,
      `digitalWrite(${us.trigPin}, HIGH); delayMicroseconds(10);`,
      `digitalWrite(${us.trigPin}, LOW);`,
      `unsigned long echoUs = pulseIn(${us.echoPin}, HIGH, 30000);`,
      'if (echoUs == 0) { Serial.println("No echo"); delay(200); return; }',
      'long distCm = echoUs * 0.034 / 2;',
      'Serial.print("DIST cm = "); Serial.println(distCm);',
    );
  }

  // Unified alert flag combining whatever input/sensor exists
  const conds = [];
  if (pot) conds.push(`potRaw >= ${potThresh}`);
  if (ldr) conds.push("lightRaw < " + Math.round(maxAdc / 2));
  if (touch) conds.push("touchVal < 35");
  if (pir) conds.push("motion == HIGH");
  if (bme || dht) conds.push(`tempC >= ${tempLimit}`);
  if (us) conds.push(`distCm < ${distLimit}`);
  if (btn) conds.push("pressed");
  if (!conds.length && (led || buzzer || relay || rgb)) {
    globals.push("bool pulse = false;");
    loop.push("pulse = !pulse;");
    conds.push("pulse");
  }
  const alertExpr = conds.length ? conds.join(" || ") : "false";
  loop.push(`bool alert = (${alertExpr});`);

  // Drive displays with real connected values
  if (tft) {
    loop.push("tft.fillScreen(0x0410);", `tft.fillRect(10, 10, 300, 42, ${tftAccent});`, "tft.setCursor(22, 22);", `tft.println("${tftHeader}");`);
    if (pot) {
      loop.push(
        "int barW = map(potRaw, 0, " + maxAdc + ", 0, 280);",
        "tft.setCursor(16, 78);",
        'tft.print("POT: "); tft.println(potRaw);',
        "tft.setCursor(16, 108);",
        'tft.print("LEVEL: "); tft.print(pct); tft.println("%");',
        "tft.fillRect(16, 146, 280, 28, 0x18E3);",
        `tft.fillRect(16, 146, barW, 28, alert ? 0xF800 : ${tftAccent});`,
      );
    } else if (bme || dht) {
      loop.push(
        "tft.setCursor(16, 78);",
        'tft.print("TEMP: "); tft.print(tempC); tft.println(" C");',
        "tft.setCursor(16, 110);",
        'tft.print("HUM : "); tft.print(humPct); tft.println(" %");',
      );
    } else if (ldr) {
      loop.push("tft.setCursor(16, 82);", 'tft.print("LDR: "); tft.println(lightRaw);');
    } else if (us) {
      loop.push("tft.setCursor(16, 82);", 'tft.print("DIST: "); tft.print(distCm); tft.println(" cm");');
    }
    loop.push("tft.setCursor(16, 192);", 'tft.println(alert ? "STATUS: ALERT" : "STATUS: OK");');
  }
  if (oled) {
    loop.push("display.clearDisplay();", "display.setCursor(0, 0);", `display.println("${oledHeader}");`);
    if (pot) loop.push('display.print("POT: "); display.println(potRaw);');
    if (bme || dht) {
      loop.push('display.print("T: "); display.print(tempC); display.println(" C");');
      loop.push('display.print("H: "); display.print(humPct); display.println(" %");');
    }
    if (ldr) loop.push('display.print("LDR: "); display.println(lightRaw);');
    if (us) loop.push('display.print("CM: "); display.println(distCm);');
    if (pir) loop.push('display.println(motion ? "MOTION!" : "Idle");');
    loop.push("display.display();");
  }
  if (lcd) {
    loop.push("lcd.setCursor(0, 1);");
    if (pot) loop.push('lcd.print("POT:"); lcd.print(potRaw); lcd.print("   ");');
    else if (bme || dht) loop.push('lcd.print("T:"); lcd.print(tempC); lcd.print("C ");');
    else if (us) loop.push('lcd.print("CM:"); lcd.print(distCm); lcd.print("   ");');
    else loop.push('lcd.print(alert ? "ALERT!          " : "Ready           ");');
  }
  if (led) loop.push(`digitalWrite(${led.pin}, alert ? HIGH : LOW);`);
  if (relay) loop.push(`digitalWrite(${relay.pin}, alert ? HIGH : LOW);`);
  if (buzzer) loop.push(`if (alert) tone(${buzzer.pin}, ${freq}, 120); else noTone(${buzzer.pin});`);
  if (servo) {
    if (pot) loop.push(`motor.write(map(potRaw, 0, ${maxAdc}, 0, 180));`);
    else if (us) loop.push("motor.write(constrain(distCm * 2, 0, 180));");
    else loop.push(`motor.write(alert ? 150 : ${startAngle});`);
  }
  if (rgb) {
    loop.push(
      `digitalWrite(${rgb.pins[0]}, alert ? HIGH : LOW);`,
      `digitalWrite(${rgb.pins[1]}, alert ? LOW : HIGH);`,
      `digitalWrite(${rgb.pins[2]}, LOW);`,
    );
  }
  if (neo) {
    if (pot) {
      loop.push(`int lit = map(potRaw, 0, ${maxAdc}, 0, 8);`);
    } else if (ldr) {
      loop.push(`int lit = map(lightRaw, 0, ${maxAdc}, 8, 0);`);
    } else {
      loop.push("int lit = alert ? 8 : 3;");
    }
    loop.push(
      "strip.clear();",
      `for (int i = 0; i < lit; i++) strip.setPixelColor(i, ${nr}, ${ng}, ${nb});`,
      "strip.show();",
    );
  }
  if (mx) {
    if (pot) loop.push("int rows = map(potRaw, 0, " + maxAdc + ", 0, 8);");
    const pattern = values.matrixMode === "heart" ? "r % 2 ? 0xAA : 0x55" : pot ? "r < rows ? 0xFF : 0x00" : "alert ? 0xFF : (1 << r)";
    loop.push(
      "for (int r = 0; r < 8; r++) {",
      "  digitalWrite(" + mx.csPin + ", LOW);",
      "  SPI.transfer(r + 1);",
      "  SPI.transfer(" + pattern + ");",
      "  digitalWrite(" + mx.csPin + ", HIGH);",
      "}",
    );
  }
  loop.push("delay(" + values.interval + ");");

  const headerLines = [...includes].map((inc) => `#include <${inc}.h>`);
  return [
    `// AI-Generated Project: ${cleanText(values.title, 60, "Custom Project")} (${board.name})`,
    ...headerLines,
    ...globals,
    "",
    "void setup() {",
    ...setup.map((ln) => "  " + ln),
    "}",
    "",
    "void loop() {",
    ...loop.map((ln) => "  " + ln),
    "}",
  ].join("\n");
}

function generateRpiProject(spec, values) {
  const parts = spec.parts;
  if (parts.includes("rgb") || parts.includes("ldr"))
    throw Error("For RGB LEDs or LDRs, select Arduino, Pico or ESP32.");
  if (parts.includes("tft") && parts.includes("pot") && parts.includes("max7219"))
    throw Error("The Pi has two SPI chip selects. Remove the TFT, matrix or potentiometer ADC.");
  const settings = {};
  const channel = Number(values.potPin);
  if (parts.includes("pot")) {
    settings.adc = [];
    settings.adc[channel] = values.potValue;
  }
  if (parts.includes("dht22")) settings.dht = [values.tempValue, values.humValue];
  if (parts.includes("bme280")) settings.bme = [values.tempValue, values.humValue];
  if (parts.includes("ultrasonic")) settings.ultrasonic = [values.distanceValue];
  const accent = { blue: "#0057cf", rose: "#c62742", emerald: "#047857", amber: "#b45309" }[values.tftTheme];
  const title = cleanText(values.title, 60, spec.title);
  const tftHeader = cleanText(values.tftTitle, 18, "PI 4 MONITOR");
  const oledHeader = cleanText(values.oledTitle, 16, "CODNIVO PI 4");
  const potThresh = Math.max(0, Math.min(1023, Number(values.potThreshold ?? 700)));
  const tempLimit = Number(values.tempLimit ?? 30);
  const [nr, ng, nb] = safeHexRgb(values.ledColor);
  const lines = [`# AI-Generated Raspberry Pi 4 Project: ${title}`, "from time import sleep"];
  const jsonParts = [];

  const hasI2c = ["oled", "bme280", "lcd"].some((k) => parts.includes(k));
  let nextCe = 0;
  const pickCe = () => {
    const ce = nextCe;
    nextCe = nextCe === 0 ? 1 : 0;
    return ce;
  };
  const tftCe = parts.includes("tft") ? pickCe() : null;
  const adcCe = parts.includes("pot") ? pickCe() : null;
  const mxCe = parts.includes("max7219") ? pickCe() : null;
  const btnPin = hasI2c ? 5 : 2;

  if (parts.includes("pot")) {
    lines.push("import spidev");
    jsonParts.push({ kind: "adc", ce: adcCe });
  }
  if (parts.includes("max7219")) {
    if (!parts.includes("pot")) lines.push("import spidev");
    jsonParts.push({ kind: "matrix", ce: mxCe });
  }
  if (parts.includes("tft")) {
    lines.push("import board, digitalio", "from adafruit_rgb_display import ili9341", "from PIL import Image, ImageDraw");
    jsonParts.push({ kind: "tft", ce: tftCe, dc: 25, rst: 24 });
  }
  if (parts.includes("oled")) {
    lines.push("import board, adafruit_ssd1306");
    jsonParts.push({ kind: "oled", address: 0x3c });
  }
  if (parts.includes("bme280")) {
    lines.push("import board", "from adafruit_bme280 import basic as adafruit_bme280");
    jsonParts.push({ kind: "bme", address: 0x76 });
  }
  if (parts.includes("dht22")) {
    lines.push("import board, adafruit_dht");
    jsonParts.push({ kind: "dht", pin: 4 });
  }
  if (parts.includes("lcd")) {
    lines.push("from RPLCD.i2c import CharLCD");
    jsonParts.push({ kind: "lcd", address: 0x27 });
  }
  if (parts.includes("neopixel")) {
    lines.push("import board, neopixel");
    jsonParts.push({ kind: "ring", pin: 18 });
  }
  const gzImports = [];
  if (parts.includes("led")) { gzImports.push("LED"); jsonParts.push({ kind: "led", pin: 17, color: values.ledColor[0].toUpperCase() + values.ledColor.slice(1) }); }
  if (parts.includes("button")) { gzImports.push("Button"); jsonParts.push({ kind: "button", pin: btnPin }); }
  if (parts.includes("pir")) { gzImports.push("MotionSensor"); jsonParts.push({ kind: "pir", pin: 16 }); }
  if (parts.includes("relay")) { gzImports.push("OutputDevice"); jsonParts.push({ kind: "relay", pin: 27 }); }
  if (parts.includes("buzzer")) { gzImports.push("Buzzer"); jsonParts.push({ kind: "buzzer", pin: 23 }); }
  if (parts.includes("servo")) { gzImports.push("AngularServo"); jsonParts.push({ kind: "servo", pin: 22 }); }
  if (parts.includes("ultrasonic")) { gzImports.push("DistanceSensor"); jsonParts.push({ kind: "ultrasonic", pin: 19, trigger: 26 }); }
  if (gzImports.length) lines.push(`from gpiozero import ${gzImports.join(", ")}`);

  lines.push("");
  if (parts.includes("pot")) {
    lines.push(`adc = spidev.SpiDev(); adc.open(0, ${adcCe}); adc.max_speed_hz = 1000000`);
  }
  if (parts.includes("tft")) {
    lines.push(`tft = ili9341.ILI9341(board.SPI(), cs=digitalio.DigitalInOut(board.CE${tftCe}), dc=digitalio.DigitalInOut(board.D25), rst=digitalio.DigitalInOut(board.D24), rotation=90)`);
  }
  if (parts.includes("oled")) {
    lines.push("oled = adafruit_ssd1306.SSD1306_I2C(128, 64, board.I2C(), addr=0x3C)");
  }
  if (parts.includes("bme280")) {
    lines.push("bme = adafruit_bme280.Adafruit_BME280_I2C(board.I2C(), address=0x76)");
  }
  if (parts.includes("dht22")) lines.push("dht = adafruit_dht.DHT22(board.D4)");
  if (parts.includes("neopixel")) lines.push("pixels = neopixel.NeoPixel(board.D18, 12, auto_write=False)");
  if (parts.includes("led")) lines.push("led = LED(17)");
  if (parts.includes("pir")) lines.push("pir = MotionSensor(16)");
  if (parts.includes("relay")) lines.push("relay = OutputDevice(27, active_high=True)");
  if (parts.includes("buzzer")) lines.push("alarm = Buzzer(23)");

  if (parts.includes("button")) lines.push(`button = Button(${btnPin})`);
  if (parts.includes("servo")) lines.push("motor = AngularServo(22, min_angle=-90, max_angle=90)", `motor.angle = ${values.servoAngle - 90}`);
  if (parts.includes("ultrasonic")) lines.push("sonar = DistanceSensor(echo=19, trigger=26, max_distance=4)");
  if (parts.includes("lcd")) lines.push('lcd = CharLCD("PCF8574", 0x27, cols=16, rows=2)', `lcd.write_string("${cleanText(values.lcdTitle, 16)}")`);
  if (parts.includes("max7219")) lines.push("matrix = spidev.SpiDev()", `matrix.open(0, ${mxCe})`, "matrix.max_speed_hz = 1000000", "matrix.xfer2([0x0C, 1])", "matrix.xfer2([0x0B, 7])");
  lines.push("", "alert = False", "while True:");
  if (parts.includes("pot")) {
    lines.push("    raw = adc.xfer2([1, 0x80 | (" + channel + " << 4), 0])", "    pot_val = ((raw[1] & 3) << 8) | raw[2]", '    print("Potentiometer:", pot_val)');
  }
  if (parts.includes("bme280")) {
    lines.push('    print(f"Temp: {bme.temperature:.1f} C | RH: {bme.humidity:.0f}%")');
  } else if (parts.includes("dht22")) {
    lines.push('    print(f"Temp: {dht.temperature:.1f} C | RH: {dht.humidity:.0f}%")');
  }
  const conditions = [];
  if (parts.includes("pot")) conditions.push(`pot_val >= ${potThresh}`);
  if (parts.includes("bme280")) conditions.push(`bme.temperature >= ${tempLimit}`);
  if (parts.includes("dht22")) conditions.push(`dht.temperature >= ${tempLimit}`);
  if (parts.includes("ultrasonic")) {
    lines.push("    cm = round(sonar.distance * 100)", '    print("Distance:", cm)');
    conditions.push(`cm < ${values.distanceLimit}`);
  }
  if (parts.includes("button")) conditions.push("button.is_pressed");
  if (parts.includes("pir")) conditions.push("pir.motion_detected");
  const fallback = parts.some(id => ["led", "relay", "buzzer"].includes(id)) ? "not alert" : "False";
  lines.push("    alert = " + (conditions.join(" or ") || fallback));
  if (conditions.length) lines.push('    print("ALERT" if alert else "OK")');
  if (parts.includes("tft")) {
    lines.push(
      '    img = Image.new("RGB", (320, 240), "#081226")',
      "    draw = ImageDraw.Draw(img)",
      `    draw.rectangle((10, 10, 310, 56), fill="${accent}")`,
      `    draw.text((22, 20), "${tftHeader}", fill="white", font_size=22)`,
    );
    if (parts.includes("pot")) lines.push(
      '    draw.text((22, 76), f"POT: {pot_val} / 1023", fill="white", font_size=25)',
      '    draw.rectangle((22, 124, 298, 152), fill="#203149")',
      `    draw.rectangle((22, 124, 22 + int(276 * pot_val / 1023), 152), fill="#ef4444" if alert else "${accent}")`,
    );
    else if (parts.includes("bme280") || parts.includes("dht22")) {
      const sensor = parts.includes("bme280") ? "bme" : "dht";
      lines.push(`    draw.text((22, 78), f"{${sensor}.temperature:.1f} C / {${sensor}.humidity:.0f}% RH", fill="white", font_size=23)`);
    }
    lines.push('    draw.text((22, 180), "ALERT" if alert else "OK", fill="white", font_size=20)', "    tft.image(img)");
  }
  if (parts.includes("oled")) {
    lines.push("    oled.fill(0)", `    oled.text("${oledHeader}", 4, 4, 1)`);
    if (parts.includes("bme280")) lines.push('    oled.text(f"T:{bme.temperature:.1f}C H:{bme.humidity:.0f}%", 4, 24, 1)');
    if (parts.includes("pot")) lines.push('    oled.text(f"POT:{pot_val}", 4, 44, 1)');
    lines.push("    oled.show()");
  }
  if (parts.includes("neopixel")) {
    lines.push(`    pixels.fill((${nr}, ${ng}, ${nb}))`, "    pixels.show()");
  }
  if (parts.includes("led")) lines.push("    led.value = int(alert)");
  if (parts.includes("relay")) lines.push("    relay.value = int(alert)");
  if (parts.includes("buzzer")) lines.push("    alarm.value = int(alert)");
  if (parts.includes("servo")) lines.push(parts.includes("pot") ? "    motor.angle = round(180 * pot_val / 1023) - 90" : `    motor.angle = 90 if alert else ${values.servoAngle - 90}`);
  if (parts.includes("lcd")) lines.push("    lcd.cursor_pos = (1, 0)", parts.includes("pot") ? '    lcd.write_string(f"POT: {pot_val:<5}")' : '    lcd.write_string("ALERT" if alert else "OK   ")');
  if (parts.includes("max7219")) {
    const pattern = values.matrixMode === "heart" ? "0xaa if row % 2 else 0x55" : parts.includes("pot") ? "255 if row < round(pot_val * 8 / 1023) else 0" : "1 << row";
    lines.push("    for row in range(8):", `        matrix.xfer2([row + 1, ${pattern}])`);
  }
  lines.push(`    sleep(${values.interval / 1000})`);

  const code = lines.join("\n");
  return {
    title,
    code,
    piJson: JSON.stringify({ code, parts: jsonParts, settings }, null, 2),
  };
}

function generateSoftwareProject(spec, values) {
  const title = cleanText(values.title, 60, spec.title);
  const stdin = String(values.stdin ?? "")
    .split(/,\s*|\r?\n/)
    .filter(Boolean)
    .join("\n");
  const samples = stdin.split("\n");
  if (spec.kind === "tracker" && (samples.length > 50 || samples.some(v => !Number.isFinite(Number(v))))) {
    throw Error("Enter up to 50 numeric scores, one per line.");
  }
  const thresh = spec.kind === "tracker" ? samples.length : values.threshold;
  if (spec.kind === "game") {
    if (samples.length > 50 || samples.some(v => !Number.isInteger(Number(v)) || +v < 1 || +v > 100)) {
      throw Error("Enter up to 50 whole numbers from 1 to 100.");
    }
    const code = spec.track === "python" ? `# ${title}
target = ${values.target}
for attempt in range(${samples.length}):
    guess = int(input("Your guess: "))
    if guess == target:
        print("Correct!")
        break
    print("Higher" if guess < target else "Lower")
` : `/* ${title} */
#include <stdio.h>
${readInt}

int main(void) {
    const int target = ${values.target};
    int guess, status;
    while ((status = read_int(&guess)) == 1) {
        if (guess < 1 || guess > 100) return 1;
        if (guess == target) {
            puts("Correct!");
            break;
        }
        puts(guess < target ? "Higher" : "Lower");
    }
    return status < 0 || fflush(stdout) == EOF || ferror(stdout);
}`;
    return { title, code, stdin: stdin + "\n" };
  }
  if (spec.kind === "logger" && spec.track === "c") {
    const code = `/* ${title} */
#include <stdio.h>

int main(void) {
    FILE *log = fopen("log.txt", "w+");
    if (!log) return 1;
    int failed = fprintf(log, "Threshold: %d\\n", ${thresh}) < 0;
    if (!failed && fseek(log, 0, SEEK_SET) != 0) failed = 1;
    char line[64];
    while (!failed && fgets(line, sizeof line, log))
        if (fputs(line, stdout) == EOF) failed = 1;
    if (ferror(log)) failed = 1;
    if (fclose(log) != 0) failed = 1;
    return failed || fflush(stdout) == EOF || ferror(stdout);
}`;
    return { title, code, stdin: "" };
  }

  if (spec.track === "python") {
    const code =
      spec.kind === "calculator"
        ? `# ${title}\na = float(input("First number: "))\nop = input("Operator (+ - * /): ").strip()\nb = float(input("Second number: "))\n\nif op == "+": print("Result:", a + b)\nelif op == "-": print("Result:", a - b)\nelif op == "*": print("Result:", a * b)\nelif op == "/": print("Result:", "Divide by zero" if b == 0 else a / b)\nelse: print("Unknown operator")`
        : spec.kind === "converter"
          ? `# ${title}\nc = float(input("Temperature in C: "))\nf = c * 9 / 5 + 32\nprint(f"{c:.1f} C = {f:.1f} F")\nif c >= ${thresh}:\n    print("Status: HIGH ALERT")`
          : spec.kind === "banking"
            ? `# ${title}\nbalance = float(input("Starting balance: "))\nwithdraw = float(input("Withdraw amount: "))\nif withdraw > balance:\n    print("Insufficient funds")\nelse:\n    balance -= withdraw\n    print(f"Remaining balance: {balance:.2f}")`
            : spec.kind === "tracker"
              ? `# ${title}\nscores = [float(input(f"Score {i+1}: ")) for i in range(${thresh})]\nprint("Average:", round(sum(scores) / len(scores), 2))\nprint("Highest:", max(scores))`
              : spec.kind === "gui"
                ? `from PyQt5.QtWidgets import QApplication, QMainWindow, QLabel, QPushButton, QVBoxLayout, QWidget\n\napp = QApplication([])\nwin = QMainWindow()\nwin.setWindowTitle("${title}")\nroot = QWidget()\nlayout = QVBoxLayout()\nlayout.addWidget(QLabel("${title} ready!"))\nlayout.addWidget(QPushButton("Run action"))\nroot.setLayout(layout)\nwin.setCentralWidget(root)\nwin.show()`
                : spec.kind === "logger"
                  ? `# ${title}\nwith open("log.txt", "w") as f:\n    f.write("${title}\\n")\n    f.write("Threshold: ${thresh}\\n")\nwith open("log.txt", "r") as f:\n    print(f.read())`
                  : null;
    return { title, code, stdin: stdin ? stdin + "\n" : "" };
  }

  // Keep the generated C source self-contained when downloaded.
  const bodies = {
    calculator: `double a, b, result;
    char op[2];
    if (read_number(&a) != 1 || scanf("%1s", op) != 1 ||
        read_number(&b) != 1) return 1;
    switch (op[0]) {
        case '+': result = a + b; break;
        case '-': result = a - b; break;
        case '*': result = a * b; break;
        case '/':
            if (b == 0) { puts("Cannot divide by zero"); return 1; }
            result = a / b;
            break;
        default: return 1;
    }
    printf("Result: %.2f\\n", result);`,
    converter: `double c;
    if (read_number(&c) != 1) return 1;
    printf("%.1f C = %.1f F\\n", c, c * 9.0 / 5.0 + 32.0);
    if (c >= ${thresh}.0) puts("Status: HIGH ALERT");`,
    tracker: `int n = ${thresh};
    double sum = 0, x;
    for (int i = 0; i < n; i++) {
        if (read_number(&x) != 1) return 1;
        sum += x;
    }
    printf("Average: %.2f\\n", sum / n);`,
    banking: `// Practice only. Use exact minor units for a real ledger.
    double bal, amt;
    if (read_number(&bal) != 1 || read_number(&amt) != 1 ||
        bal < 0 || amt <= 0) return 1;
    if (amt > bal) puts("Insufficient funds");
    else printf("Remaining: %.2f\\n", bal - amt);`,
  };
  const code = `/* ${title} */
#include <stdio.h>
// Use separate tokens. Nonzero magnitudes must be between 1e-9 and 1e9.
${readNumber}

int main(void) {
    ${bodies[spec.kind]}
    return fflush(stdout) == EOF || ferror(stdout);
}`;
  return { title, code, stdin: stdin ? stdin + "\n" : "" };
}

export function buildSandboxProject(spec, values = {}) {
  const checked = {};
  for (const field of spec.fields) {
    const raw = values[field.key] ?? field.value;
    const error = fieldError(field, raw);
    if (error) throw Error(field.label + " — " + error);
    checked[field.key] = field.type === "number" ? Number(raw) : raw;
  }
  const seed = compileStarter(spec, checked);
  // Rebuild from an allowlisted spec for follow-ups. Prompts and runnable
  // permissions are deliberately absent. The seed already holds sample input.
  const { stdin, ...valuesToKeep } = checked;
  return { ...seed, blueprint: { kind: spec.kind, parts: spec.parts, values: valuesToKeep } };
}

function compileStarter(spec, values) {
  if (spec.track === "git") {
    const code = ["git init", "git add .", 'git commit -m "Initial commit"',
      "git checkout -b " + values.branch, "echo Hello > hello.txt", "git add hello.txt",
      'git commit -m "Add greeting"', "git checkout main", "git merge " + values.branch, "git log --oneline"].join("\n");
    return { title: values.title, code };
  }
  if (spec.track === "java") {
    const expression = spec.kind === "sum" ? values.first + " + " + values.second : values.first + " * 1.8 + 32";
    return { title: values.title, code: "public class Main {\n  public static void main(String[] args) {\n    double result = " + expression + ";\n    System.out.println(result);\n  }\n}" };
  }
  if (spec.kind !== "hardware") return generateSoftwareProject(spec, values);
  if (spec.track !== "esp32" && spec.parts.includes("touch")) throw Error("Choose ESP32 for a touch sensor.");
  if (spec.track === "rpi") return generateRpiProject(spec, values);
  const boardId = spec.track === "arduino" ? "uno" : spec.track;
  const board = boards[boardId];
  const parts = allocateBoardParts(board, spec.parts, values);
  const check = inspectCircuit(board, parts);
  if (check.issues.length) {
    throw Error("Pin conflict detected: " + check.issues.join(", "));
  }
  const code = generateArduinoCode(board, parts, values);
  return {
    title: cleanText(values.title, 60, spec.title),
    board: boardId,
    parts,
    code,
  };
}
