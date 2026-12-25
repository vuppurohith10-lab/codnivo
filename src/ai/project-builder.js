// Nivo AI Interactive Sandbox Project Builder
// Parses natural-language project prompts strictly inside Sandbox mode across all 6 tracks
// (C17, Python 3, Arduino Uno R3, ESP32 DevKit V1, Pi Pico RP2040, Raspberry Pi 4),
// asks the learner for component values, then builds a conflict-free runnable project.
import { boards } from "../simulators/hardware/boards.js";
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
  ["max7219", /\b(max\s*7219|dot\s*matrix|8\s*[x×]\s*8\s*(?:matrix|led))\b/i],
  ["servo", /\b(servo|sg90|motor\s*arm)\b/i],
  ["buzzer", /\b(buzzer|piezo|beeper|alarm\s*tone|horn)\b/i],
  ["rgb", /\b(rgb\s*led|tri-?color\s*led)\b/i],
  ["button", /\b(push\s*button|button|switch|tactile)\b/i],
  ["touch", /\b(touch\s*sensor|capacitive\s*touch)\b/i],
  ["led", /\b(?<!rgb\s)(?<!8\s*[x×]\s*8\s)(?<!neo\s?pixel\s)\bleds?\b/i],
];

const PART_NAMES = {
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

const CREATE_INTENT =
  /\b(make|build|create|design|generate|wire|assemble|construct|new\s+project|project|give\s+me\s+a\s+project|want\s+a\s+project|consists?\s+of|combining|using|with)\b/i;

export function detectProjectRequest(question, track) {
  const q = String(question || "").trim();
  if (!q) return null;
  const hasCreate = CREATE_INTENT.test(q);
  const isHw = ["arduino", "esp32", "pico", "rpi"].includes(track);

  if (isHw) {
    let found = HARDWARE_PATTERNS.filter(([, re]) => re.test(q)).map(([id]) => id);
    // Avoid double-matching LCD when user specifically asked only for "tft lcd"
    if (found.includes("tft") && found.includes("lcd") && !/\b1602|16\s*[x×]\s*2|character\b/i.test(q)) {
      found = found.filter((x) => x !== "lcd");
    }
    if (track !== "esp32") found = found.filter((x) => x !== "touch");
    if (track === "rpi" && found.includes("pot")) {
      // Pi 4 uses MCP3008 SPI ADC for potentiometers
    }
    if (!found.length) return null;
    if (!hasCreate && found.length < 2) return null;
    // Cap to a sensible conflict-free workbench set
    const parts = [...new Set(found)].slice(0, 7);
    const title =
      parts
        .slice(0, 3)
        .map((p) => PART_NAMES[p].split(" (")[0])
        .join(" + ") + " Project";
    return buildWizardSpec(track, title, parts);
  }

  // Software tracks: C17 & Python 3
  if (!hasCreate) return null;
  const kind =
    /\b(calc|calculator|math|arithmetic)\b/i.test(q)
      ? "calculator"
      : /\b(pyqt|gui|window|desktop|app|stopwatch|clock)\b/i.test(q) && track === "python"
        ? "gui"
        : /\b(bank|account|balance|wallet|atm)\b/i.test(q)
          ? "banking"
          : /\b(grade|student|marks?|score|inventory|struct|tracker|record)\b/i.test(q)
            ? "tracker"
            : /\b(temp\w*|celsius|fahrenheit|convert\w*|weight|unit)\b/i.test(q)
              ? "converter"
              : /\b(file|log|notes?|csv|save)\b/i.test(q)
                ? "logger"
                : /\b(password|cipher|encrypt|random|guess|game|quiz)\b/i.test(q)
                  ? "game"
                  : /\b(sensor|temp|pot|led|tft|lcd|oled|servo|ultrasonic)\b/i.test(q)
                    ? "telemetry"
                    : "custom";

  const titleMap = {
    calculator: "Interactive Calculator",
    gui: "PyQt5 Control Panel",
    banking: "Mini Banking Program",
    tracker: track === "c" ? "Student Grade Struct Tracker" : "Student Grade Tracker",
    converter: "Temperature & Unit Converter",
    logger: "File Data Logger",
    game: "Number Guessing Game",
    telemetry: "Sensor Readout Simulator",
    custom: track === "c" ? "Custom C17 Project" : "Custom Python 3 Project",
  };
  return buildSoftwareWizardSpec(track, titleMap[kind], kind, q);
}

function buildSoftwareWizardSpec(track, defaultTitle, kind, rawPrompt) {
  const defaultInput =
    kind === "calculator"
      ? "18\n*\n4\n"
      : kind === "converter"
        ? "28\n"
        : kind === "banking"
          ? "1000\n250\n"
          : kind === "game"
            ? "5\n7\n"
            : kind === "tracker"
              ? "88\n92\n79\n"
              : "Codnivo\n";
  return {
    track,
    kind,
    title: defaultTitle,
    prompt: rawPrompt,
    parts: [],
    fields: [
      { key: "title", label: "Project title", type: "text", value: defaultTitle },
      {
        key: "stdin",
        label: "Sample input (one value per line)",
        type: "text",
        value: defaultInput.replace(/\n/g, ", "),
      },
      {
        key: "threshold",
        label: kind === "converter" ? "Alert threshold (°C)" : "Item count / threshold",
        type: "number",
        min: 1,
        max: 500,
        value: kind === "converter" ? 30 : 3,
      },
    ],
  };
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

function buildWizardSpec(track, title, parts) {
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
    fields.push({ key: "tempValue", label: "Start temperature (°C)", type: "number", min: -20, max: 60, value: 26 });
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
  if (parts.includes("buzzer")) {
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
  return { track, kind: "hardware", title, parts, fields };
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
  const inputOnly = new Set((board.inputOnly || []).map(String));
  const pickOut = () => {
    const candidates = [...board.outputs, ...board.digital];
    const free = candidates.find((p) => !used.has(String(p)) && !inputOnly.has(String(p)) && board.headers.some((r) => r.includes(p)));
    if (free === undefined) throw Error("Not enough free output pins on " + board.name);
    reserve(free);
    return free;
  };
  const pickAdc = () => {
    const free = board.adc.find((p) => !used.has(String(p)));
    if (free === undefined) throw Error("Not enough free analog pins on " + board.name);
    reserve(free);
    return free;
  };

  const parts = [];
  const labelPin = (p) => (typeof p === "number" ? board.prefix + p : String(p));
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
      parts.push({ type: "oled", id: "oled_ai", label: `OLED 128x64 (${board.i2c.join("/")})` });
    } else if (type === "lcd") {
      parts.push({ type: "lcd", id: "lcd_ai", label: `LCD1602 I2C (${board.i2c.join("/")})` });
    } else if (type === "bme280") {
      parts.push({ type: "bme280", id: "bme_ai", label: `BME280 I2C (${board.i2c.join("/")})` });
    } else if (type === "pot") {
      const pin = pickAdc();
      parts.push({ type: "pot", id: "pot_ai", pin, label: `Potentiometer (${labelPin(pin)})` });
    } else if (type === "ldr") {
      const pin = pickAdc();
      parts.push({ type: "ldr", id: "ldr_ai", pin, label: `LDR (${labelPin(pin)})` });
    } else if (type === "ultrasonic") {
      const trig = pickOut();
      const echo = pickOut();
      parts.push({ type: "ultrasonic", id: "us_ai", trig, echo, label: `HC-SR04 (${labelPin(trig)}/${labelPin(echo)})` });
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
      const pin = pickAdc();
      parts.push({ type: "touch", id: "touch_ai", pin, value: 68, label: `Touch (${labelPin(pin)})` });
    } else if (type === "dht22") {
      const pin = pickOut();
      parts.push({ type: "dht22", id: "dht_ai", pin, label: `DHT22 (${labelPin(pin)})` });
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
    setup.push("tft.begin();", "tft.setRotation(1);");
  }
  if (oled) {
    includes.add("Wire");
    includes.add("Adafruit_SSD1306");
    globals.push("Adafruit_SSD1306 display(128, 64, &Wire, -1);");
    setup.push("Wire.begin();", "display.begin(SSD1306_SWITCHCAPVCC, 0x3C);");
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
    includes.add("MAX7219");
    globals.push(`MAX7219 matrix(${mx.csPin});`);
    setup.push("matrix.begin();");
  }
  if (servo) {
    includes.add("Servo");
    globals.push("Servo motor;");
    setup.push(`motor.attach(${servo.pin});`, `motor.write(${startAngle});`);
  }
  if (btn) setup.push(`pinMode(${btn.pin}, INPUT_PULLUP);`);
  if (pir) setup.push(`pinMode(${pir.pin}, INPUT);`);
  if (led) setup.push(`pinMode(${led.pin}, OUTPUT);`);
  if (relay) setup.push(`pinMode(${relay.pin}, OUTPUT);`);
  if (buzzer) setup.push(`pinMode(${buzzer.pin}, OUTPUT);`);
  if (rgb) rgb.pins.forEach((p) => setup.push(`pinMode(${p}, OUTPUT);`));
  if (us) setup.push(`pinMode(${us.trig}, OUTPUT);`, `pinMode(${us.echo}, INPUT);`);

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
      `digitalWrite(${us.trig}, LOW); delayMicroseconds(2);`,
      `digitalWrite(${us.trig}, HIGH); delayMicroseconds(10);`,
      `digitalWrite(${us.trig}, LOW);`,
      `long distCm = pulseIn(${us.echo}, HIGH) * 0.034 / 2;`,
      'Serial.print("DIST cm = "); Serial.println(distCm);',
    );
  }

  // Unified alert flag combining whatever input/sensor exists
  const conds = [];
  if (pot) conds.push(`potRaw >= ${potThresh}`);
  if (pir) conds.push("motion == HIGH");
  if (bme || dht) conds.push(`tempC >= ${tempLimit}`);
  if (us) conds.push(`distCm < ${distLimit}`);
  if (btn) conds.push("pressed");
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
    if (values.matrixMode === "heart") {
      loop.push("for (int r = 0; r < 8; r++) matrix.setRow(r, r % 2 ? 0xAA : 0x55);");
    } else if (pot) {
      loop.push(`int rows = map(potRaw, 0, ${maxAdc}, 0, 8);`, "for (int r = 0; r < 8; r++) matrix.setRow(r, r < rows ? 0xFF : 0x00);");
    } else {
      loop.push("for (int r = 0; r < 8; r++) matrix.setRow(r, alert ? 0xFF : (1 << r));");
    }
  }
  loop.push("delay(350);");

  const headerLines = [...includes].map((inc) => `#include <${inc}.h>`);
  return [
    `// AI-Generated Project: ${cleanText(values.title, 40, "Custom Project")} (${board.name})`,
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
  const title = cleanText(values.title, 40, spec.title);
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
  if (parts.includes("led")) { gzImports.push("LED"); jsonParts.push({ kind: "led", pin: 17, color: "Blue" }); }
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

  lines.push("", "while True:");
  if (parts.includes("pot")) {
    lines.push("    raw = adc.xfer2([1, 0x80, 0])", "    pot_val = ((raw[1] & 3) << 8) | raw[2]", '    print("Potentiometer:", pot_val)');
  }
  if (parts.includes("bme280")) {
    lines.push('    print(f"Temp: {bme.temperature:.1f} C | RH: {bme.humidity:.0f}%")');
  } else if (parts.includes("dht22")) {
    lines.push('    print(f"Temp: {dht.temperature:.1f} C | RH: {dht.humidity:.0f}%")');
  }
  if (parts.includes("tft")) {
    lines.push('    img = Image.new("RGB", (320, 240), "#081226")', "    draw = ImageDraw.Draw(img)", `    draw.rectangle((10, 10, 310, 56), fill="#0047ff")`, `    draw.text((22, 24), "${tftHeader}", fill="white")`);
    if (parts.includes("pot")) lines.push('    draw.text((22, 86), f"POT: {pot_val} / 1023", fill="#38bdf8")', '    draw.rectangle((22, 128, 22 + int(276 * pot_val / 1023), 160), fill="#10b981")');
    lines.push("    tft.image(img)");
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
  if (parts.includes("led") && parts.includes("pot")) lines.push(`    led.value = 1 if pot_val >= ${potThresh} else 0`);
  if (parts.includes("relay") && parts.includes("pir")) lines.push("    relay.value = 1 if pir.motion_detected else 0");
  if (parts.includes("buzzer") && parts.includes("bme280")) lines.push(`    alarm.value = 1 if bme.temperature >= ${tempLimit} else 0`);
  lines.push("    sleep(0.5)");

  const code = lines.join("\n");
  return {
    title,
    code,
    simExample: parts.includes("tft") ? "Climate display" : parts.includes("oled") ? "Weather station" : "Full workbench",
    piJson: JSON.stringify({ code, parts: jsonParts, settings: {} }, null, 2),
  };
}

function generateSoftwareProject(spec, values) {
  const title = cleanText(values.title, 40, spec.title);
  const stdin = String(values.stdin ?? "")
    .split(/,\s*|\r?\n/)
    .filter(Boolean)
    .join("\n");
  const thresh = Number(values.threshold ?? 30);

  if (spec.track === "python") {
    const code =
      spec.kind === "calculator"
        ? `# ${title}\na = float(input("First number: "))\nop = input("Operator (+ - * /): ").strip()\nb = float(input("Second number: "))\n\nif op == "+": print("Result:", a + b)\nelif op == "-": print("Result:", a - b)\nelif op == "*": print("Result:", a * b)\nelif op == "/": print("Result:", "Divide by zero" if b == 0 else a / b)\nelse: print("Unknown operator")`
        : spec.kind === "converter"
          ? `# ${title}\nc = float(input("Temperature in C: "))\nf = c * 9 / 5 + 32\nprint(f"{c:.1f} C = {f:.1f} F")\nif c >= ${thresh}:\n    print("Status: HIGH ALERT")`
          : spec.kind === "banking"
            ? `# ${title}\nbalance = float(input("Starting balance: "))\nwithdraw = float(input("Withdraw amount: "))\nif withdraw > balance:\n    print("Insufficient funds")\nelse:\n    balance -= withdraw\n    print(f"Remaining balance: {balance:.2f}")`
            : spec.kind === "tracker"
              ? `# ${title}\nscores = [float(input(f"Score {i+1}: ")) for i in range(${Math.max(1, Math.min(10, Math.round(thresh)))})]\nprint("Average:", round(sum(scores) / len(scores), 2))\nprint("Highest:", max(scores))`
              : spec.kind === "gui"
                ? `from PyQt5.QtWidgets import QApplication, QMainWindow, QLabel, QPushButton, QVBoxLayout, QWidget\n\napp = QApplication([])\nwin = QMainWindow()\nwin.setWindowTitle("${title}")\nroot = QWidget()\nlayout = QVBoxLayout()\nlayout.addWidget(QLabel("${title} ready!"))\nlayout.addWidget(QPushButton("Run action"))\nroot.setLayout(layout)\nwin.setCentralWidget(root)\nwin.show()`
                : spec.kind === "logger"
                  ? `# ${title}\nwith open("log.txt", "w") as f:\n    f.write("${title}\\n")\n    f.write("Threshold: ${thresh}\\n")\nwith open("log.txt", "r") as f:\n    print(f.read())`
                  : `# ${title}\nname = input("Your name: ") or "Maker"\nfor i in range(1, ${Math.max(2, Math.min(8, Math.round(thresh)))} + 1):\n    print(f"[{i}] ${title} — hello, {name}!")`;
    return { title, code, stdin: stdin ? stdin + "\n" : "" };
  }

  // C17 Compiler
  const code =
    spec.kind === "calculator"
      ? `/* ${title} */\n#include <stdio.h>\n\nint main(void) {\n    double a = 0, b = 0;\n    char op = '+';\n    if (scanf("%lf %c %lf", &a, &op, &b) != 3) return 1;\n    if (op == '+') printf("Result: %.2f\\n", a + b);\n    else if (op == '-') printf("Result: %.2f\\n", a - b);\n    else if (op == '*') printf("Result: %.2f\\n", a * b);\n    else if (op == '/') {\n        if (b == 0) printf("Divide by zero\\n");\n        else printf("Result: %.2f\\n", a / b);\n    }\n    return 0;\n}`
      : spec.kind === "converter"
        ? `/* ${title} */\n#include <stdio.h>\n\nint main(void) {\n    double c = 0;\n    if (scanf("%lf", &c) != 1) return 1;\n    printf("%.1f C = %.1f F\\n", c, c * 9.0 / 5.0 + 32.0);\n    if (c >= ${thresh}.0) printf("Status: HIGH ALERT\\n");\n    return 0;\n}`
        : spec.kind === "tracker"
          ? `/* ${title} */\n#include <stdio.h>\n\nint main(void) {\n    int n = ${Math.max(1, Math.min(10, Math.round(thresh)))};\n    double sum = 0, x = 0;\n    for (int i = 0; i < n; i++) {\n        if (scanf("%lf", &x) != 1) break;\n        sum += x;\n    }\n    printf("Average: %.2f\\n", sum / n);\n    return 0;\n}`
          : spec.kind === "banking"
            ? `/* ${title} */\n#include <stdio.h>\n\nint main(void) {\n    double bal = 0, amt = 0;\n    if (scanf("%lf %lf", &bal, &amt) != 2) return 1;\n    if (amt > bal) printf("Insufficient funds\\n");\n    else printf("Remaining: %.2f\\n", bal - amt);\n    return 0;\n}`
            : `/* ${title} */\n#include <stdio.h>\n\nint main(void) {\n    int n = ${Math.max(1, Math.min(10, Math.round(thresh)))};\n    for (int i = 1; i <= n; i++) {\n        printf("[%d] ${title}\\n", i);\n    }\n    return 0;\n}`;
  return { title, code, stdin: stdin ? stdin + "\n" : "" };
}

export function buildSandboxProject(spec, values = {}) {
  if (spec.kind !== "hardware") return generateSoftwareProject(spec, values);
  if (spec.track === "rpi") return generateRpiProject(spec, values);
  const boardId = spec.track === "esp32" ? "esp32" : spec.track === "pico" ? "pico" : "uno";
  const board = boards[boardId];
  const parts = allocateBoardParts(board, spec.parts, values);
  const check = inspectCircuit(board, parts);
  if (check.issues.length) {
    throw Error("Pin conflict detected: " + check.issues.join(", "));
  }
  const code = generateArduinoCode(board, parts, values);
  const analog = {};
  const sensors = {};
  for (const p of parts) {
    if (p.type === "pot" && values.potValue !== undefined) analog[p.pin] = Number(values.potValue);
    if (p.type === "ldr" && values.ldrValue !== undefined) analog[p.pin] = Number(values.ldrValue);
  }
  if (values.tempValue !== undefined) sensors.temp = Number(values.tempValue);
  if (values.humValue !== undefined) sensors.humidity = Number(values.humValue);
  if (values.distanceValue !== undefined) sensors.distance = Number(values.distanceValue);
  return {
    title: cleanText(values.title, 40, spec.title),
    board: boardId,
    parts,
    code,
    analog,
    sensors,
  };
}
