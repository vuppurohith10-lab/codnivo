import { pinName, signals } from "./boards.js";
import { protection } from "./circuit.js";
import { inspectCircuit } from "./circuit-builder.js";

const PART_CURRENT_MA = {
  led: 12,
  rgb: 36,
  button: 0.5,
  pot: 0.5,
  ldr: 0.5,
  touch: 0.2,
  servo: 250,
  buzzer: 20,
  lcd: 25,
  oled: 20,
  tft: 65,
  ultrasonic: 15,
  dht22: 2.5,
  bme280: 1,
  pir: 65,
  relay: 75,
  neopixel: 160,
  max7219: 120,
};

const PART_LABELS = {
  led: "LED",
  rgb: "RGB LED",
  button: "Pushbutton",
  pot: "Potentiometer",
  ldr: "LDR Light Sensor",
  touch: "Capacitive Touch",
  servo: "Micro Servo (SG90)",
  buzzer: "Piezo Buzzer",
  lcd: "LCD1602 I2C Display",
  oled: "SSD1306 OLED (128×64)",
  tft: "ILI9341 TFT LCD (SPI)",
  ultrasonic: "HC-SR04 Ultrasonic",
  dht22: "DHT22 Temp/Humidity",
  bme280: "BME280 Pressure/Temp",
  pir: "PIR Motion (HC-SR501)",
  relay: "5V Relay Module",
  neopixel: "WS2812B Strip (8 LED)",
  max7219: "MAX7219 8×8 Matrix",
};

const BOARD_BASE_MA = {
  uno: 45,
  esp32: 110,
  pico: 25,
  stm32: 35,
};

const BOARD_LIMIT_MA = {
  uno: 400,
  esp32: 500,
  pico: 300,
  stm32: 350,
};

const csvCell = (val) => {
  const raw = String(val ?? "");
  const s = /^\s*[=+@-]/.test(raw) ? "'" + raw : raw;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/**
 * Pure engineering diagnostics for the active hardware circuit.
 * Evaluates pin assignments, live electrical state, logic-level safety,
 * bus sharing, and estimated current budget.
 */
export function analyzeCircuit(board, parts = [], snap = null) {
  const safeBoard = board || { id: "uno", name: "Board", volts: 5, max: 1023, i2c: [], spi: {} };
  const refV = Number(safeBoard.volts) || 5;
  const maxAdc = Number(snap?.maxAdc ?? safeBoard.max) || 1023;
  const baseMa = BOARD_BASE_MA[safeBoard.id] ?? 45;
  const limitMa = BOARD_LIMIT_MA[safeBoard.id] ?? 400;
  const inputOnlySet = new Set((safeBoard.inputOnly || []).map(String));

  const inspected = inspectCircuit(safeBoard, parts);
  const findings = [];

  for (const issue of inspected.issues) {
    if (issue.startsWith("I²C address")) {
      findings.push({ severity: "error", code: "I2C_ADDRESS", title: issue,
        detail: "Two modules respond to this address.",
        fix: "Remove one duplicate. Each simulated module type uses a fixed address." });
      continue;
    }
    findings.push({
      severity: "error",
      code: "PIN_CONFLICT",
      title: issue,
      detail: "Multiple peripherals contend for the same signal or a pin is not broken out on the header.",
      fix: "Reassign one component to an unused GPIO pin in the circuit editor.",
    });
  }

  const pinOwners = new Map();
  let partsMa = 0;
  let hasLed = false;
  let hasI2c = false;
  let hasSpi = false;
  let hasHighCurrent = false;

  for (const part of parts) {
    partsMa += PART_CURRENT_MA[part.type] ?? 5;
    if (part.type === "led" || part.type === "rgb") hasLed = true;
    if (part.type === "lcd" || part.type === "oled" || part.type === "bme280") hasI2c = true;
    if (part.type === "tft" || part.type === "max7219") hasSpi = true;
    if (part.type === "servo" || part.type === "neopixel" || part.type === "relay") {
      hasHighCurrent = true;
    }

    const sigs = signals(safeBoard, part);
    for (const [role, pin] of Object.entries(sigs)) {
      const key = String(pin);
      if (!pinOwners.has(key)) pinOwners.set(key, []);
      pinOwners.get(key).push({
        partLabel: part.label || PART_LABELS[part.type] || part.type,
        role,
        partType: part.type,
      });

      if (
        refV < 4 &&
        part.type === "ultrasonic" &&
        role === "ECHO"
      ) {
        findings.push({
          severity: "warn",
          code: "LOGIC_LEVEL_5V",
          title: `5 V ECHO signal on ${refV} V pin (${pinName(safeBoard, pin)})`,
          detail: `HC-SR04 outputs 5 V logic on ECHO, which can damage ${safeBoard.name} GPIOs.`,
          fix: "Add a 1 kΩ / 2 kΩ resistor divider (or bidirectional level shifter) on ECHO to drop it to 3.3 V.",
        });
      }

      if (
        inputOnlySet.has(key) &&
        ["led", "rgb", "servo", "buzzer", "relay", "neopixel"].includes(part.type)
      ) {
        findings.push({
          severity: "error",
          code: "INPUT_ONLY_GPIO",
          title: `${pinName(safeBoard, pin)} is input-only`,
          detail: `${part.label || part.type} requires an output-capable GPIO, but ${pinName(safeBoard, pin)} cannot drive outputs.`,
          fix: "Move this output device to an output-capable GPIO (for example GPIO 18, 19, 23, 25, or 26).",
        });
      }
    }
  }

  const totalMa = Math.round((baseMa + partsMa) * 10) / 10;
  const overloaded = totalMa > limitMa;

  if (overloaded) {
    findings.push({
      severity: "error",
      code: "RAIL_BUDGET",
      title: `Estimated load ${totalMa} mA exceeds ${limitMa} mA rail budget`,
      detail: "Driving servos, LED strips, or relays directly from the onboard regulator causes brownouts and resets.",
      fix: "Use a regulated external 5 V supply with its GND tied directly to the board GND.",
    });
  } else if (hasHighCurrent) {
    findings.push({
      severity: "info",
      code: "EXT_POWER_ADVISORY",
      title: "High-current actuator or strip present",
      detail: "Inductive loads (relays, servos) and WS2812B strips draw sharp transient spikes.",
      fix: "Add a 470 µF–1000 µF bulk capacitor across 5 V/GND and a flyback diode for raw relay coils.",
    });
  }

  if (hasLed) {
    const rOhm = refV <= 3.5 ? "150–220 Ω" : "220–330 Ω";
    findings.push({
      severity: "info",
      code: "LED_RESISTOR",
      title: `Series resistor check (${rOhm})`,
      detail: "Every LED channel requires a current-limiting resistor to protect GPIO drivers.",
      fix: `Keep ${rOhm} in series with each LED anode or cathode on real hardware.`,
    });
  }

  if (hasI2c) {
    const [sda, scl] = safeBoard.i2c || [];
    findings.push({
      severity: "info",
      code: "I2C_PULLUPS",
      title: `Shared I²C bus (${pinName(safeBoard, sda)} / ${pinName(safeBoard, scl)})`,
      detail: "Multiple I²C devices share SDA and SCL safely as long as their 7-bit addresses differ (e.g. 0x27, 0x3C, 0x76).",
      fix: "Ensure 4.7 kΩ pull-ups to the board logic rail and verify addresses with an I²C scanner sketch.",
    });
  }

  if (hasSpi && safeBoard.spi) {
    findings.push({
      severity: "info",
      code: "SPI_CS",
      title: "SPI bus chip-select discipline",
      detail: "Devices share MOSI/MISO/SCK while each peripheral requires its own dedicated CS pin.",
      fix: "Keep inactive CS lines pulled HIGH before clocking data on the bus.",
    });
  }

  // Deduplicate findings by code+title
  const seen = new Set();
  const uniqueFindings = findings.filter((f) => {
    const k = `${f.code}:${f.title}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });

  // Build live pin matrix rows
  const allKeys = new Set([
    ...pinOwners.keys(),
    ...Object.keys(snap?.pins || {}),
    ...Object.keys(snap?.analog || {}).filter(k => safeBoard.id === "uno" || !k.startsWith("A")),
  ]);

  const rows = [];
  for (const key of allKeys) {
    const owners = pinOwners.get(key) || [];
    const pinState = snap?.pins?.[key];
    const hasAnalog = Object.hasOwn(snap?.analog || {}, key);
    const analogVal = hasAnalog ? adcReading(safeBoard.id, snap.analog[key], maxAdc) : null;
    const isPwm = !!pinState?.isPwm;
    const pwm = isPwm ? Number(pinState.pwm ?? 0) : 0;
    const digital = pinState ? Number(pinState.digital ?? 0) : 0;
    const dutyPct = isPwm ? Math.round((pwm / 255) * 100) : digital ? 100 : 0;
    const volts = hasAnalog
      ? Number(((analogVal / maxAdc) * refV).toFixed(2))
      : isPwm
        ? Number(((pwm / 255) * refV).toFixed(2))
        : digital
          ? Number(refV.toFixed(2))
          : 0;

    // Skip completely idle unassigned pins to keep the matrix focused
    if (!owners.length && !hasAnalog && (!pinState || (pinState.mode === "INPUT" && !digital))) {
      continue;
    }

    const numKey = /^\d+$/.test(key) ? Number(key) : key;
    rows.push({
      pin: key,
      label: pinName(safeBoard, numKey),
      mode: hasAnalog ? "ADC" : pinState?.mode || (owners.length ? "ASSIGNED" : "INPUT"),
      digital,
      isPwm,
      pwm,
      dutyPct,
      volts,
      analog: analogVal,
      maxAdc,
      partLabel: owners.map((o) => `${o.partLabel} (${o.role})`).join(", ") || "Board / Sketch",
      role: owners[0]?.role || (hasAnalog ? "ADC" : "IO"),
    });
  }

  rows.sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }));

  const errors = uniqueFindings.filter((f) => f.severity === "error").length;
  const warnings = uniqueFindings.filter((f) => f.severity === "warn").length;
  const infos = uniqueFindings.filter((f) => f.severity === "info").length;

  return {
    rows,
    findings: uniqueFindings,
    powerSummary: {
      baseMa,
      partsMa: Math.round(partsMa * 10) / 10,
      totalMa,
      limitMa,
      railLabel: `${refV} V logic · USB 5 V input`,
      overloaded,
    },
    summary: {
      usedPins: pinOwners.size,
      errors,
      warnings,
      infos,
      links: inspected.links,
      grounds: inspected.grounds,
    },
  };
}

/**
 * Generates an RFC-4180 CSV Bill of Materials for the current circuit.
 */
export function buildBomCsv(board, parts = []) {
  const safeBoard = board || { id: "uno", name: "Board", volts: 5 };
  const header = "Qty,Item,Pins,Supply,Est_Current_mA,Engineering_Note";
  const rows = [
    [
      1,
      `${safeBoard.name} (${safeBoard.chip || "MCU"})`,
      "Core Board",
      `${safeBoard.volts} V`,
      BOARD_BASE_MA[safeBoard.id] ?? 45,
      "Main microcontroller development board",
    ],
  ];

  for (const part of parts) {
    const sigs = signals(safeBoard, part);
    const pinStr = Object.entries(sigs)
      .map(([k, p]) => `${k}=${pinName(safeBoard, p)}`)
      .join("; ");
    const supply = ["servo", "lcd", "relay", "neopixel", "ultrasonic"].includes(part.type)
      ? "5 V"
      : `${safeBoard.volts} V`;
    rows.push([
      1,
      part.label || PART_LABELS[part.type] || part.type,
      pinStr,
      supply,
      PART_CURRENT_MA[part.type] ?? 5,
      protection(safeBoard, part),
    ]);
  }

  return [header, ...rows.map((r) => r.map(csvCell).join(","))].join("\r\n");
}

// Pico and ESP32 retain 12-bit inputs while analogRead uses the sketch's resolution.
export function adcReading(boardId, value, maxAdc) {
  const raw = ["pico", "esp32", "stm32"].includes(boardId) ? Math.round(value * maxAdc / 4095) : Math.round(value * maxAdc / 1023);
  return Math.max(0, Math.min(raw, maxAdc));
}
