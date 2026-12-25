// Each bus allocation feeds the wiring diagram, model, validators and Python worker.
export const MAX_PARTS = 20;
export const catalog = {
  led: {
    name: "LED",
    bus: "GPIO",
    hint: "Digital or PWM output",
    api: "gpiozero",
    color: "#f34f67",
  },
  button: {
    name: "Push button",
    bus: "GPIO",
    hint: "Active-low input",
    api: "gpiozero",
    color: "#3475f2",
  },
  bme: {
    name: "BME280",
    bus: "I²C",
    hint: "Weather sensor",
    api: "smbus2 · adafruit_bme280",
    address: [0x76, 0x77],
    color: "#188775",
  },
  oled: {
    name: "SSD1306",
    bus: "I²C",
    hint: "128 × 64 OLED",
    api: "adafruit_ssd1306 · Pillow",
    address: [0x3c, 0x3d],
    color: "#187fbe",
  },
  lux: {
    name: "BH1750",
    bus: "I²C",
    hint: "Light sensor",
    api: "smbus · adafruit_bh1750",
    address: [0x23, 0x5c],
    color: "#d18616",
  },
  adc: {
    name: "MCP3008",
    bus: "SPI",
    hint: "8-channel ADC",
    api: "spidev · adafruit_mcp3xxx",
    color: "#8157d6",
  },
  matrix: {
    name: "MAX7219",
    bus: "SPI",
    hint: "8 × 8 LED matrix",
    api: "spidev",
    color: "#df4261",
  },
  imu: {
    name: "MPU6050",
    bus: "I²C",
    hint: "Acceleration and gyroscope",
    api: "mpu6050 · adafruit_mpu6050",
    address: [0x68, 0x69],
    color: "#655dc1",
  },
  lcd: {
    name: "LCD 16×2",
    bus: "I²C",
    hint: "Character display",
    api: "RPLCD.i2c",
    address: [0x27, 0x3f],
    color: "#178c65",
  },
  servo: {
    name: "SG90 servo",
    bus: "GPIO",
    hint: "PWM position control",
    api: "gpiozero · AngularServo",
    color: "#3172cd",
  },
  buzzer: {
    name: "Piezo buzzer",
    bus: "GPIO",
    hint: "Active buzzer",
    api: "gpiozero · Buzzer",
    color: "#a66021",
  },
  ultrasonic: {
    name: "HC-SR04",
    bus: "GPIO",
    hint: "Ultrasonic rangefinder",
    api: "gpiozero · DistanceSensor",
    color: "#177782",
  },
  tft: {
    name: "ILI9341 TFT LCD",
    bus: "SPI",
    hint: "320 × 240 color display",
    api: "adafruit_rgb_display · Pillow",
    color: "#1957c2",
  },
  pir: {
    name: "HC-SR501 PIR",
    bus: "GPIO",
    hint: "Motion sensor",
    api: "gpiozero · MotionSensor",
    color: "#26876c",
  },
  relay: {
    name: "Relay module",
    bus: "GPIO",
    hint: "Active-high switch",
    api: "gpiozero · OutputDevice",
    color: "#3867c2",
  },
  dht: {
    name: "DHT22",
    bus: "GPIO",
    hint: "Temperature and humidity",
    api: "adafruit_dht",
    color: "#158aa2",
  },
  ring: {
    name: "NeoPixel ring",
    bus: "GPIO",
    hint: "12 WS2812B RGB LEDs",
    api: "neopixel",
    color: "#ad4384",
  },
  camera: {
    name: "Pi Camera",
    bus: "CSI",
    hint: "System camera or virtual scene",
    api: "picamera2 · picamera · cv2",
    color: "#136db8",
  },
};
export const cameras = ["Camera Module 2", "Camera Module 3", "HQ Camera"];
export const sensorFields = {
  bme: [
    ["Temperature", "°C", -20, 60, 0.5, 24.5],
    ["Humidity", "%", 0, 100, 1, 55],
    ["Pressure", "hPa", 850, 1080, 1, 1013],
  ],
  lux: [["Light", "lx", 0, 50000, 1, 480]],
  adc: Array.from({ length: 8 }, (_, i) => [
    "Channel " + i,
    "",
    0,
    1023,
    1,
    i ? 0 : 640,
  ]),
  camera: [
    ["Brightness", "%", 20, 180, 1, 100],
    ["Zoom", "×", 1, 3, 0.1, 1],
    ["Confidence", "%", 10, 95, 1, 55],
  ],
  imu: [
    ...["X", "Y", "Z"].map((a, i) => [
      "Acceleration " + a,
      " g",
      -2,
      2,
      0.01,
      i === 2 ? 1 : 0,
    ]),
    ...["X", "Y", "Z"].map((a) => ["Rotation " + a, " °/s", -250, 250, 1, 0]),
  ],
  pir: [["Motion", "", 0, 1, 1, 0]],
  dht: [
    ["DHT temperature", "°C", -40, 80, 0.1, 22],
    ["DHT humidity", "%", 0, 100, 0.5, 48],
  ],
  ultrasonic: [["Distance", " cm", 2, 400, 1, 42]],
};
export const isGPIO = (p) => p.kind === "led" || p.kind === "button";
export const usesPin = (p) => catalog[p.kind].bus === "GPIO";
export const hex = (n) => "0x" + n.toString(16).toUpperCase().padStart(2, "0");
export const nameOf = (p) =>
  p.kind === "led"
    ? p.color + " LED"
    : p.kind === "camera"
      ? p.model
      : catalog[p.kind].name;
export function port(p) {
  if (usesPin(p))
    return "GPIO " + p.pin + (p.trigger != null ? " / " + p.trigger : "");
  if (p.kind === "camera") return "CSI · CAM0";
  return p.address != null ? "I²C · " + hex(p.address) : "SPI0 · CE" + p.ce;
}
export const slots = (p) =>
  p.kind === "camera"
    ? []
    : p.kind === "ultrasonic"
      ? [
          ["ECHO", p.pin],
          ["TRIG", p.trigger],
        ]
      : usesPin(p)
        ? [["SIG", p.pin]]
        : p.address != null
          ? [
              ["SDA", 2],
              ["SCL", 3],
            ]
          : [
              ["CLK", 11],
              ["MOSI", 10],
              ...(p.kind === "adc" ? [["MISO", 9]] : []),
              ...(p.kind === "tft"
                ? [
                    ["DC", p.dc],
                    ["RST", p.rst],
                  ]
                : []),
              ["CE" + p.ce, 8 - p.ce],
            ];
export function connections(p) {
  if (p.kind === "camera") return [["Ribbon", "CSI"]];
  return [
    ...slots(p),
    ...(!isGPIO(p) && p.kind !== "buzzer"
      ? [
          [
            "VCC",
            [
              "matrix",
              "servo",
              "ultrasonic",
              "lcd",
              "pir",
              "ring",
              "relay",
            ].includes(p.kind)
              ? "5V"
              : "3V3",
          ],
        ]
      : []),
    ["GND", "GND"],
  ];
}
export const primaryPin = (p) => slots(p).at(-1)?.[1];
export function validate(parts) {
  const busy = new Map(),
    used = new Set();
  if (parts.length > MAX_PARTS)
    return "Maximum circuit size is " + MAX_PARTS + " parts.";
  if (parts.filter(isGPIO).length > 5)
    return "The breadboard holds five LEDs or buttons. Remove one to free a slot.";
  for (const p of parts) {
    const { bus, name, address } = catalog[p.kind];
    if (!isGPIO(p)) {
      if (used.has(p.kind)) return name + " is already connected.";
      used.add(p.kind);
      if (address && !address.includes(p.address))
        return "Select a supported I²C address.";
      if (bus === "SPI" && ![0, 1].includes(p.ce)) return "Choose CE0 or CE1.";
      if (bus === "CSI" && !cameras.includes(p.model))
        return "Choose a camera module.";
    }
    for (const [label, n] of slots(p)) {
      if (!Number.isInteger(n) || n < 0 || n > 27) return "Choose a GPIO pin.";
      const other = busy.get(n);
      if (
        other &&
        (bus === "GPIO" ||
          other.bus !== bus ||
          other.label !== label ||
          !["CLK", "MOSI", "MISO", "SCL", "SDA"].includes(label))
      )
        return (
          (label.startsWith("CE") ? label + " on " : "") +
          "GPIO " +
          n +
          " is used by " +
          other.name +
          "."
        );
      busy.set(n, { bus, name, label });
    }
  }
  return "";
}
export function createPart(kind, parts, pin) {
  const spec = catalog[kind];
  if (spec.address) return { kind, address: spec.address[0] };
  if (spec.bus === "SPI") {
    const used = new Set(parts.flatMap((p) => slots(p).map((row) => row[1])));
    const ce = used.has(8) ? 1 : 0;
    if (kind === "tft") {
      const [dc, rst] = [
        25, 24, 23, 22, 27, 17, 4, 5, 6, 12, 13, 16, 18, 19, 20, 21, 26, 14, 15,
      ].filter((n) => !used.has(n));
      return { kind, ce, dc, rst };
    }
    return { kind, ce };
  }
  if (spec.bus === "CSI") return { kind, model: cameras[1] };
  const used = parts.flatMap((p) => slots(p).map((row) => row[1]));
  const candidates = [
    17, 27, 22, 23, 24, 25, 4, 5, 6, 12, 13, 16, 18, 19, 20, 21, 26, 14, 15, 2,
    3, 7, 8, 9, 10, 11,
  ].filter((n) => !used.includes(n));
  const free = kind === "ring" && candidates.includes(18) ? 18 : candidates[0];
  if (kind === "ultrasonic") {
    const echo = pin ?? free;
    return { kind, pin: echo, trigger: candidates.find((n) => n !== echo) };
  }
  return {
    kind,
    pin: pin ?? free,
    ...(kind === "led" ? { color: "Blue" } : {}),
  };
}

export const defaults = Object.fromEntries(
  Object.entries(sensorFields).map(([kind, fields]) => [
    kind,
    fields.map((f) => f[5]),
  ]),
);
export function cleanSettings(value = {}) {
  return Object.fromEntries(
    Object.entries(sensorFields).map(([kind, fields]) => [
      kind,
      fields.map((f, i) => {
        const n = value?.[kind]?.[i];
        return Number.isFinite(n) && n >= f[2] && n <= f[3]
          ? Number((Math.round(n / f[4]) * f[4]).toFixed(2))
          : f[5];
      }),
    ]),
  );
}

export function exampleCode(parts) {
  const imports = new Set(),
    setup = [],
    body = [];
  parts.forEach(({ kind, pin, ce, address, trigger, dc, rst }) => {
    switch (kind) {
      case "led":
        imports.add("from gpiozero import LED");
        setup.push("led" + pin + " = LED(" + pin + ")");
        body.push("led" + pin + ".toggle()");
        break;
      case "button":
        imports.add("from gpiozero import Button");
        setup.push("button" + pin + " = Button(" + pin + ")");
        body.push('print("Button ' + pin + '", button' + pin + ".is_pressed)");
        break;
      case "bme":
        imports.add("import board\nfrom adafruit_bme280 import basic");
        setup.push(
          "weather = basic.Adafruit_BME280_I2C(\n    board.I2C(), address=" +
            hex(address) +
            ")",
        );
        body.push(
          'print(f"{weather.temperature:.1f} °C",\n      f"{weather.humidity:.0f}% RH",\n      f"{weather.pressure:.1f} hPa")',
        );
        break;
      case "lux":
        imports.add("from smbus2 import SMBus");
        setup.push("bus = SMBus(1)");
        body.push(
          "hi, lo = bus.read_i2c_block_data(\n    " +
            hex(address) +
            ", 0x10, 2)",
          'print(round((hi * 256 + lo) / 1.2), "lux")',
        );
        break;
      case "oled":
        imports.add("import board\nimport adafruit_ssd1306");
        setup.push(
          "display = adafruit_ssd1306.SSD1306_I2C(\n    128, 64, board.I2C(), addr=" +
            hex(address) +
            ")",
        );
        body.push(
          "display.fill(0)",
          'display.text("CODNIVO", 8, 7, 1)',
          'display.text(f"Frame {step}", 8, 25, 1)',
          "display.fill_rect(8, 48, 1 + step % 112, 6, 1)",
          "display.show()",
        );
        break;
      case "adc":
        imports.add("import spidev");
        setup.push(
          "adc = spidev.SpiDev()",
          "adc.open(0, " + ce + ")",
          "adc.max_speed_hz = 1000000",
        );
        body.push(
          "data = adc.xfer2([1, 0x80, 0])",
          "value = ((data[1] & 3) << 8) | data[2]",
          'print("A0", value)',
        );
        break;
      case "matrix":
        imports.add("import spidev");
        setup.push(
          "matrix = spidev.SpiDev()",
          "matrix.open(0, " + ce + ")",
          "matrix.max_speed_hz = 1000000",
          "matrix.xfer2([0x0C, 1])",
          "matrix.xfer2([0x0B, 7])",
          "matrix.xfer2([0x0A, 8])",
        );
        body.push(
          "for row in range(8):\n    col = (row + step) % 8\n    matrix.xfer2([row + 1, 1 << col])",
        );
        break;
      case "servo":
        imports.add("from gpiozero import AngularServo");
        setup.push(
          "motor = AngularServo(" + pin + ", min_angle=-90, max_angle=90)",
        );
        body.push("motor.angle = step * 30 % 181 - 90");
        break;
      case "buzzer":
        imports.add("from gpiozero import Buzzer");
        setup.push("alarm = Buzzer(" + pin + ")");
        body.push("alarm.toggle()");
        break;
      case "ultrasonic":
        imports.add("from gpiozero import DistanceSensor");
        setup.push(
          "sonar = DistanceSensor(echo=" +
            pin +
            ", trigger=" +
            trigger +
            ", max_distance=4)",
        );
        body.push('print(round(sonar.distance * 100), "cm")');
        break;
      case "imu":
        imports.add("from mpu6050 import mpu6050");
        setup.push("imu = mpu6050(" + hex(address) + ")");
        body.push("print(imu.get_accel_data())");
        break;
      case "lcd":
        imports.add("from RPLCD.i2c import CharLCD");
        setup.push(
          'lcd = CharLCD("PCF8574", ' + hex(address) + ", cols=16, rows=2)",
        );
        body.push(
          "lcd.cursor_pos = (0, 0)",
          'lcd.write_string(f"Step {step}")',
        );
        break;
      case "tft":
        imports.add(
          "import board, digitalio\nfrom adafruit_rgb_display import ili9341\nfrom PIL import Image, ImageDraw, ImageOps",
        );
        setup.push(`tft = ili9341.ILI9341(board.SPI(),
    cs=digitalio.DigitalInOut(board.CE${ce}),
    dc=digitalio.DigitalInOut(board.D${dc}),
    rst=digitalio.DigitalInOut(board.D${rst}),
    rotation=90)`);
        if (!parts.some((p) => p.kind === "camera")) {
          body.push(
            'canvas = Image.new("RGB", (320,240), "#0b1836")',
            "pen = ImageDraw.Draw(canvas)",
            'pen.text((18,18), "CODNIVO  /  PI 4", fill="#74dbff", font_size=22)',
            'pen.text((18,70), f"Frame {step}", fill="white", font_size=30)',
            'pen.rectangle((18,160,18+step*10%280,180), fill="#52e9b4")',
            "tft.image(canvas)",
          );
        }
        break;
      case "pir":
        imports.add("from gpiozero import MotionSensor");
        setup.push("pir = MotionSensor(" + pin + ")");
        body.push('print("Motion", pir.motion_detected)');
        break;
      case "relay":
        imports.add("from gpiozero import OutputDevice");
        setup.push("relay = OutputDevice(" + pin + ")");
        body.push(
          parts.some((p) => p.kind === "pir")
            ? "relay.value = pir.motion_detected"
            : "relay.toggle()",
        );
        break;
      case "dht":
        imports.add("import board, adafruit_dht");
        setup.push("dht = adafruit_dht.DHT22(board.D" + pin + ")");
        body.push('print(dht.temperature, "°C", dht.humidity, "% RH")');
        break;
      case "ring":
        imports.add("import board, neopixel");
        setup.push(
          "ring = neopixel.NeoPixel(board.D" + pin + ", 12, auto_write=False)",
        );
        body.push(
          "ring.fill((0, 5, 32))",
          "ring[step % 12] = (20, 255, 180)",
          "ring.show()",
        );
        break;
      case "camera":
        imports.add("from picamera2 import Picamera2");
        setup.push(
          "cam = Picamera2()",
          "cam.start()",
          'cam.capture_file("snapshot.jpg")',
        );
        body.push(
          "frame = cam.capture_array()",
          'print("Camera frame", frame.shape)',
        );
    }
  });
  if (
    parts.some((p) => p.kind === "camera") &&
    parts.some((p) => p.kind === "tft")
  )
    body.push(
      "rgb = Image.fromarray(frame[:, :, ::-1])",
      "tft.image(ImageOps.pad(rgb, (320,240)))",
    );
  if (!parts.length) return 'print("Circuit ready")\n';
  const lines = [...new Set([...imports].join("\n").split("\n"))];
  return (
    lines.join("\n") +
    "\nfrom time import sleep\n\n" +
    setup.join("\n") +
    "\n\nstep = 0\nwhile True:\n    " +
    body.join("\n").replaceAll("\n", "\n    ") +
    "\n    step += 1\n    sleep(0.5)\n"
  );
}

export const inputSlot = (kind, i) =>
  32 + Object.keys(sensorFields).indexOf(kind) * 8 + i;
