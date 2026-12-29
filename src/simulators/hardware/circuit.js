import { boards, signals, pinName } from "./boards.js";

export const onboard = (b, p) =>
  (b.id === "stm32" && p.type === "button" && p.pin === 45 && p.id === "b1") ||
  (p.type === "led" && p.pin === b.led &&
    (b.id === "pico" || (b.id === "stm32" && p.id === "ld2") || /onboard/i.test(p.label)));
export const groundColor = 0x202634,
  supplyColor = 0xe13335;
const colors = [0xe08a12, 0x8058ea, 0x00a487, 0x147ee7, 0xd856a2, 0x009ac2];
// Keep shared bus signals recognizable across devices and their wiring guides.
const signalColors = {
  DIN: 0x147ee7, MOSI: 0x147ee7, SCK: 0xe08a12, CS: 0x8058ea,
  DC: 0x00a487, RST: 0xd856a2, SDA: 0x009ac2, SCL: 0x8058ea,
  TRIG: 0xe08a12, ECHO: 0x147ee7,
};
const types = {
  led: "led",
  rgb: "rgb-led",
  button: "pushbutton",
  buzzer: "buzzer",
  servo: "servo",
  pot: "potentiometer",
  touch: "touch-pad",
  ultrasonic: "hc-sr04",
  lcd: "lcd1602",
  tft: "ili9341-tft",
  oled: "ssd1306-oled",
  bme280: "bme280",
  pir: "hc-sr501",
  relay: "relay",
  ldr: "ldr",
  neopixel: "ws2812b",
  max7219: "max7219",
  dht22: "dht22",
};
const terminals = {
  led: ["A", "C"],
  rgb: ["R", "G", "B", "COM"],
  button: ["1.l", "2.l"],
  buzzer: ["2", "1"],
  servo: ["PWM", "GND", "V+"],
  pot: ["SIG", "GND", "VCC"],
  ldr: ["SIG", "GND", "VCC"],
  pir: ["OUT", "GND", "VCC"],
  relay: ["IN", "GND", "VCC"],
  neopixel: ["DIN", "GND", "VCC"],
  touch: ["PAD"],
  ultrasonic: ["TRIG", "ECHO", "GND", "VCC"],
  lcd: ["SDA", "SCL", "GND", "VCC"],
  oled: ["SDA", "SCL", "GND", "VCC"],
  bme280: ["SDA", "SCL", "GND", "VCC"],
  tft: ["MOSI", "SCK", "CS", "DC", "RST", "GND", "VCC"],
  max7219: ["DIN", "SCK", "CS", "GND", "VCC"],
  dht22: ["DATA", "GND", "VCC"],
};
export function wiring(b, p) {
  if (onboard(b, p)) return [];
  const keys = terminals[p.type],
    logic = b.volts === 5 ? "5V" : "3V3";
  const pins = Object.values(signals(b, p));
  // Passive touch electrode is a single conductor. Never short it to ground.
  if (p.type !== "touch") pins.push("GND");
  if (["pot", "dht22", "lcd", "oled", "bme280", "tft", "pir", "relay", "ldr"].includes(p.type))
    pins.push(logic);
  if (["servo", "ultrasonic", "neopixel", "max7219"].includes(p.type))
    pins.push("EXT 5V");
  return pins.map((pin, j) => {
    const kind =
      pin === "GND"
        ? "ground"
        : pin === logic || pin === "EXT 5V"
          ? "power"
          : "signal";
    const terminal = keys[j];
    const color =
      kind === "ground"
        ? groundColor
        : kind === "power"
          ? supplyColor
          : p.type === "rgb"
            ? [0xe24f9a, 0x12aa63, 0x2481f0][j]
            : signalColors[terminal] ?? colors[
                (Number(String(pin).replace(/^A/, "")) + j) % colors.length
              ];
    return { terminal, pin, name: pinName(b, pin), kind, color };
  });
}
export function protection(b, p) {
  if (onboard(b, p)) return p.type === "button" ? "Onboard B1 · internal trace" : "Onboard LED · internal trace";
  switch (p.type) {
    case "led":
      return "330 Ω in series";
    case "rgb":
      return "330 Ω per channel · common cathode";
    case "ultrasonic":
      return b.volts === 5 ? "5 V sensor" : "ECHO divider · 2 × 10 kΩ";
    case "dht22":
      return "10 kΩ data pull-up";
    case "button":
      return "Active low · use INPUT_PULLUP";
    case "lcd":
      return b.volts === 5
        ? "5 V I²C module"
        : "3.3 V-compatible LCD and I²C pull-ups";
    case "servo":
      return "External 5 V · common ground";
    case "touch":
      return "Bare electrode · signal only";
    case "pot":
      return "10 kΩ · centre wiper to ADC";
    case "ldr":
      return "10 kΩ voltage divider · analog ADC";
    case "tft":
      return b.volts === 5 ? "Use 3.3 V level shifter on SPI data" : "SPI 3.3 V logic · 320×240";
    case "oled":
      return "I²C address 0x3C · 128×64 monochrome";
    case "bme280":
      return "I²C address 0x76 · 3.3 V / regulated module";
    case "pir":
      return "HC-SR501 · 3.3 V HIGH output when motion detected";
    case "relay":
      return "Optocoupled switch · drive coil safely";
    case "neopixel":
      return "330–470 Ω DIN resistor · 5 V supply";
    case "max7219":
      return "SPI 3-wire LED matrix · 5 V supply";
    case "buzzer":
      return "Passive piezo";
  }
}

export function circuit(id, lesson) {
  const b = boards[id],
    root = id === "esp32" ? "esp" : id;
  const parts = [],
    connections = [];
  let count = 0,
    passive = 0,
    ext = false;
  function add(type, id, attrs = {}, left = 470, top = count++ * 236) {
    parts.push({ type, id, attrs, left, top });
  }
  add(
    { uno: "arduino-uno", esp32: "esp32-devkit-v1", pico: "pi-pico", stm32: "stm32-nucleo-f401re" }[id],
    root,
    {},
    0,
    0,
  );
  const ground = root + ":GND.1";
  function resistor(key, value, a, z, color) {
    add("resistor", key, { value: String(value) }, 240, passive++ * 78);
    connections.push([a, key + ":1", color], [key + ":2", z, color]);
  }
  for (const p of lesson.parts || []) {
    if (onboard(b, p)) continue;
    const attrs = p.color ? { color: p.color } : {};
    if (p.type === "lcd")
      Object.assign(attrs, { pins: "i2c", voltage: b.volts });
    if (p.type === "pot") attrs.value = "10000";
    if (p.type === "buzzer") attrs.mode = "smooth";
    add(types[p.type], p.id, attrs);
    for (const { terminal, pin, name, kind, color } of wiring(b, p)) {
      const src =
        kind === "ground"
          ? ground
          : pin === "EXT 5V"
            ? "supply:5V"
            : root + ":" + (id === "pico" || id === "stm32" ? name : pin);
      const end = p.id + ":" + terminal,
        tint =
          kind === "power"
            ? "red"
            : kind === "ground"
              ? "black"
              : "#" + color.toString(16).padStart(6, "0");
      if (pin === "EXT 5V" && !ext) {
        ext = true;
        add("dc-supply", "supply", { voltage: 5 }, 0, 400);
        connections.push(["supply:GND", ground, "black"]);
      }
      if (kind === "signal" && ["led", "rgb", "neopixel"].includes(p.type))
        resistor(p.id + "R" + terminal, 330, src, end, tint);
      else if (terminal === "ECHO" && b.volts < 5) {
        resistor(p.id + "Echo1", 10000, end, src, tint);
        resistor(p.id + "Echo2", 10000, src, ground, "black");
      } else connections.push([src, end, tint]);
      if (terminal === "DATA")
        resistor(
          p.id + "Pullup",
          10000,
          root + (b.volts === 5 ? ":5V" : ":3V3"),
          end,
          "red",
        );
    }
  }
  return {
    version: 1,
    editor: "codnivo-" + id + "-sim",
    parts,
    connections:
      id === "pico" ? connections.map((c) => [...c, []]) : connections,
  };
}
