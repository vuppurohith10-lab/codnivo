import { i2cAddresses, signals, pinName } from "./boards.js";
import { onboard, wiring } from "./circuit.js";

// Keep hardware SPI data/clock fixed. Reserve all free defaults before
// looking for alternative control pins so a busy CS does not displace DC.
export function spiControls(board, type, occupied, outputs) {
  const { mosi, sck, cs, dc, rst } = board.spi;
  const defaults = type === "tft" ? { csPin: cs, dcPin: dc, rstPin: rst } : { csPin: cs };
  const reserved = new Set([mosi, sck, ...Object.values(defaults)]);
  const free = outputs.filter(pin => !reserved.has(pin) && !occupied.has(String(pin)));
  return Object.fromEntries(Object.entries(defaults).map(([key, pin]) => [
    key, occupied.has(String(pin)) ? (free.shift() ?? pin) : pin,
  ]));
}

export function inspectCircuit(board, parts) {
  const addresses = new Map();
  const pins = new Map(),
    issues = [];
  const i2cPins = new Set((board.i2c || []).map(String));
  const spiShared = board.spi ? new Set([String(board.spi.mosi), String(board.spi.sck)]) : new Set();
  const isI2cPart = (p) => ["lcd", "oled", "bme280"].includes(p.type);
  const isSpiPart = (p) => ["tft", "max7219"].includes(p.type);
  let links = 0,
    grounds = 0;
  for (const part of parts) {
    if (isI2cPart(part)) {
      const address = i2cAddresses[part.type];
      const name = (part.label || part.type) + (part.id ? " (" + part.id + ")" : "");
      if (addresses.has(address)) {
        issues.push("I²C address 0x" + address.toString(16).toUpperCase() +
          " is shared by " + addresses.get(address) + " and " + name);
      }
      addresses.set(address, name);
    }
    const internal = onboard(board, part);
    for (const [sigName, pin] of Object.entries(signals(board, part))) {
      const key = String(pin);
      const label = pinName(board, pin);
      if (!internal && !board.headers.some((row) => row.includes(pin)))
        issues.push("Unavailable pin " + label);
      const bus = isI2cPart(part) && i2cPins.has(key) ? "I2C" :
        isSpiPart(part) && ["MOSI", "DIN", "SCK"].includes(sigName) && spiShared.has(key) ? "SPI" : null;
      // Bus devices share clock/data only with other users of that bus.
      if (pins.has(key) && (!bus || pins.get(key) !== bus))
        issues.push("Shared signal pin " + label);
      pins.set(key, bus);
    }
    for (const wire of wiring(board, part)) {
      links++;
      if (wire.kind === "ground") grounds++;
    }
  }
  return { links, grounds, issues: [...new Set(issues)] };
}

// Generate a small simulator exercise from known component types and pin numbers.
// User labels stay out of the program.
export function starterSketch(board, parts) {
  const includes = new Set(),
    globals = [],
    setup = [],
    loop = [];
  const number = (pin) => {
    if (!board.digital.includes(pin) && !board.adc.includes(pin))
      throw Error("Invalid pin");
    return String(pin);
  };
  const dial = parts.find((p) => p.type === "pot");
  const button = parts.find((p) => p.type === "button");
  const sensor = parts.some((p) => p.type === "dht22");
  const output = (pin) => setup.push("pinMode(" + number(pin) + ", OUTPUT);");
  const report = (name, expr) =>
    loop.push(
      'Serial.print("' + name + ' = ");',
      "Serial.println(" + expr + ");",
    );
  setup.push("Serial.begin(" + (board.id === "uno" ? 9600 : 115200) + ");");
  if (dial && board.id !== "uno") setup.push("analogReadResolution(12);");
  globals.push("int stepIndex = 0;");
  loop.push(
    button
      ? "bool active = digitalRead(" + number(button.pin) + ") == LOW;"
      : "bool active = stepIndex % 2 == 0;",
  );
  parts.forEach((p, i) => {
    const pin = p.pin == null ? null : number(p.pin),
      name = "device" + (i + 1);
    switch (p.type) {
      case "button":
        setup.push("pinMode(" + pin + ", INPUT_PULLUP);");
        report("Button " + pin, "digitalRead(" + pin + ") == LOW");
        break;
      case "led":
        output(p.pin);
        loop.push("digitalWrite(" + pin + ", active);");
        break;
      case "rgb":
        p.pins.forEach((channel, k) => {
          output(channel);
          loop.push(
            "digitalWrite(" +
              number(channel) +
              ", stepIndex % 3 == " +
              k +
              ");",
          );
        });
        break;
      case "pot":
      case "ldr":
        report(p.type === "ldr" ? "Light " + pin : "Dial " + pin, "analogRead(" + pin + ")");
        break;
      case "pir":
        setup.push("pinMode(" + pin + ", INPUT);");
        report("Motion " + pin, "digitalRead(" + pin + ")");
        break;
      case "relay":
        output(p.pin);
        loop.push("digitalWrite(" + pin + ", active);");
        break;
      case "neopixel":
        includes.add("Adafruit_NeoPixel");
        globals.push("Adafruit_NeoPixel " + name + "(8, " + pin + ");");
        setup.push(name + ".begin();");
        loop.push(
          name + ".clear();",
          name + ".setPixelColor(stepIndex % 8, 0, 180, 255);",
          name + ".show();",
        );
        break;
      case "tft":
        includes.add("SPI");
        includes.add("Adafruit_ILI9341");
        globals.push(
          "Adafruit_ILI9341 " +
            name +
            "(" +
            number(p.csPin ?? board.spi.cs) +
            ", " +
            number(p.dcPin ?? board.spi.dc) +
            ", " +
            number(p.rstPin ?? board.spi.rst) +
            ");",
        );
        setup.push("SPI.begin();", name + ".begin();", name + ".fillScreen(0x001F);");
        loop.push(
          name + ".fillRect(16, 40, 260, 44, 0x03EF);",
          name + ".setCursor(24, 54);",
          name + '.print("Step ");',
          name + ".println(stepIndex);",
        );
        break;
      case "oled":
        includes.add("Wire");
        includes.add("Adafruit_SSD1306");
        globals.push("Adafruit_SSD1306 " + name + "(128, 64);");
        setup.push("Wire.begin();", name + ".begin();");
        loop.push(
          name + ".clearDisplay();",
          name + ".setCursor(0, 0);",
          name + '.println("Codnivo OLED");',
          name + '.print("Step ");',
          name + ".println(stepIndex);",
          name + ".display();",
        );
        break;
      case "bme280":
        includes.add("Wire");
        includes.add("Adafruit_BME280");
        globals.push("Adafruit_BME280 " + name + ";");
        setup.push("Wire.begin();", name + ".begin(0x76);");
        report("BME Temp C", name + ".readTemperature()");
        report("BME RH %", name + ".readHumidity()");
        report("BME hPa", name + ".readPressure() / 100.0");
        break;
      case "max7219":
        includes.add("SPI");
        output(p.csPin ?? board.spi.cs);
        setup.push("SPI.begin();");
        loop.push(
          "digitalWrite(" + number(p.csPin ?? board.spi.cs) + ", LOW);",
          "SPI.transfer((stepIndex % 8) + 1);",
          "SPI.transfer(0xFF >> (stepIndex % 4));",
          "digitalWrite(" + number(p.csPin ?? board.spi.cs) + ", HIGH);",
        );
        break;
      case "touch":
        report("Touch " + pin, "touchRead(" + pin + ")");
        break;
      case "servo":
        includes.add(board.id === "esp32" ? "ESP32Servo" : "Servo");
        globals.push("Servo " + name + ";");
        setup.push(name + ".attach(" + pin + ");");
        loop.push(
          name +
            ".write(" +
            (dial
              ? "map(analogRead(" +
                number(dial.pin) +
                "), 0, " +
                board.max +
                ", 0, 180)"
              : "(stepIndex % 5) * 45") +
            ");",
        );
        break;
      case "buzzer":
        output(p.pin);
        loop.push("if (active) tone(" + pin + ", 880, 80);");
        break;
      case "ultrasonic": {
        const trig = number(p.trigPin),
          echo = number(p.echoPin);
        output(p.trigPin);
        setup.push("pinMode(" + echo + ", INPUT);");
        loop.push(
          "digitalWrite(" + trig + ", LOW);",
          "delayMicroseconds(2);",
          "digitalWrite(" + trig + ", HIGH);",
          "delayMicroseconds(10);",
          "digitalWrite(" + trig + ", LOW);",
        );
        loop.push("unsigned long " + name + "Us = pulseIn(" + echo + ", HIGH, 30000);",
          "if (" + name + "Us == 0) { Serial.println(\"No echo\"); } else {");
        report("Distance cm", name + "Us / 58.82");
        loop.push("}");
        break;
      }
      case "dht22":
        includes.add("DHT");
        globals.push("DHT " + name + "(" + pin + ", DHT22);");
        setup.push(name + ".begin();");
        report("Temperature C", name + ".readTemperature()");
        report("Humidity %", name + ".readHumidity()");
        break;
      case "lcd":
        includes.add("Wire");
        includes.add("LiquidCrystal_I2C");
        globals.push("LiquidCrystal_I2C screen(0x27, 16, 2);");
        setup.push(
          "screen.init();",
          "screen.backlight();",
          'screen.print("Codnivo");',
        );
        loop.push(
          "screen.setCursor(0, 1);",
          'screen.print("Step ");',
          "screen.print(stepIndex);",
          'screen.print("  ");',
        );
        break;
    }
  });
  loop.push(
    "stepIndex = (stepIndex + 1) % 30;",
    "delay(" + (sensor ? 2000 : button || dial ? 150 : 500) + ");",
  );
  return [
    "// Codnivo simulator · " + board.name,
    ...Array.from(includes, (i) => "#include <" + i + ".h>"),
    ...globals,
    "",
    "void setup() {",
    ...setup.map((s) => "  " + s),
    "}",
    "",
    "void loop() {",
    ...loop.map((s) => "  " + s),
    "}",
  ].join("\n");
}
