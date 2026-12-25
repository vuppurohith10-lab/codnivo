import { signals } from "./boards.js";
import { onboard, wiring } from "./circuit.js";

export function inspectCircuit(board, parts) {
  const pins = new Set(),
    issues = [];
  let links = 0,
    grounds = 0;
  for (const part of parts) {
    const internal = onboard(board, part);
    for (const pin of Object.values(signals(board, part))) {
      if (!internal && !board.headers.some((row) => row.includes(pin)))
        issues.push("Unavailable pin " + pin);
      if (pins.has(String(pin))) issues.push("Shared signal pin " + pin);
      pins.add(String(pin));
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
        report("Dial " + pin, "analogRead(" + pin + ")");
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
        report("Distance cm", "pulseIn(" + echo + ", HIGH) / 58.82");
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
