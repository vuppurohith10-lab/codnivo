import {
  catalog,
  MAX_PARTS,
  nameOf,
  validate,
  cleanSettings,
  createPart,
  exampleCode,
  isGPIO,
  usesPin,
  cameras,
} from "./devices.js";
// Physical pins 1..40, in pairs from the left of the J8 header (USB on the right).
export const pins = [
  "3V3",
  "5V",
  2,
  "5V",
  3,
  "GND",
  4,
  14,
  "GND",
  15,
  17,
  18,
  27,
  "GND",
  22,
  23,
  "3V3",
  24,
  10,
  "GND",
  9,
  25,
  11,
  8,
  "GND",
  7,
  0,
  1,
  5,
  "GND",
  6,
  12,
  13,
  "GND",
  19,
  16,
  26,
  20,
  "GND",
  21,
];
export const gpio = pins
  .filter((p) => Number.isInteger(p))
  .sort((a, b) => a - b);
export const colors = {
  Red: "#f02e37",
  Yellow: "#ffbb04",
  Green: "#0abb63",
  Blue: "#2285ff",
  White: "#ecf3ff",
};
export const partName = nameOf;
export const examples = [
  {
    name: "Traffic light",
    description: "Sequence three LEDs in a loop",
    parts: [
      { kind: "led", pin: 17, color: "Red" },
      { kind: "led", pin: 27, color: "Yellow" },
      { kind: "led", pin: 22, color: "Green" },
    ],
    code: `from gpiozero import LED
from time import sleep

# Set up the traffic lights
red = LED(17)
yellow = LED(27)
green = LED(22)

while True:
    for light, duration in [
        (red, 3),
        (green, 3),
        (yellow, 1)
    ]:
        light.on()
        print(f"{light.pin} is ON")
        sleep(duration)
        light.off()
`,
  },
  {
    name: "Blink an LED",
    description: "Switch a single output on and off",
    parts: [{ kind: "led", pin: 17, color: "Red" }],
    code: `from gpiozero import LED
from time import sleep

led = LED(17)

while True:
    led.on()
    print("LED on")
    sleep(1)
    led.off()
    print("LED off")
    sleep(1)
`,
  },
  {
    name: "Button input",
    description: "Hold a push button to light an LED",
    parts: [
      { kind: "button", pin: 2 },
      { kind: "led", pin: 17, color: "Green" },
    ],
    code: `from gpiozero import Button, LED
from time import sleep

button = Button(2)
led = LED(17)
print("Press the button on the board")

while True:
    button.wait_for_press()
    led.on()
    print("Pressed")
    button.wait_for_release()
    led.off()
    print("Released")
    sleep(0.01)
`,
  },
  {
    name: "LED fade",
    description: "Vary brightness with PWM",
    parts: [{ kind: "led", pin: 18, color: "Blue" }],
    code: `from gpiozero import PWMLED
from time import sleep

led = PWMLED(18)

while True:
    print("Fading in")
    for step in range(51):
        led.value = step / 50
        sleep(0.03)

    print("Fading out")
    for step in range(50, -1, -1):
        led.value = step / 50
        sleep(0.03)
`,
  },
  {
    name: "Live Pi screen",
    description: "Draw live status on the HDMI display",
    parts: [
      { kind: "led", pin: 17, color: "Red" },
      { kind: "led", pin: 27, color: "Yellow" },
      { kind: "led", pin: 22, color: "Green" },
    ],
    code: `from gpiozero import LED
from time import sleep
import screen

leds = [
    ("RED", LED(17), "#ef4444"),
    ("YELLOW", LED(27), "#fbbf24"),
    ("GREEN", LED(22), "#22c55e"),
]

step = 0
while True:
    name, led, color = leds[step % 3]
    for _, other, _ in leds:
        other.off()
    led.on()

    screen.clear("#090f1d")
    screen.text(500, 46, "CODNIVO LIVE SIGNAL", "#f8fafc", 40, "center", True)
    screen.text(500, 102, f"ACTIVE: {name} ({led.pin})", color, 26, "center", True)

    for i, (label, item, col) in enumerate(leds):
        cx = 260 + i * 240
        active = item.is_lit
        screen.circle(cx, 285, 68, col if active else "#1e293b")
        screen.text(cx, 385, label, col if active else "#64748b", 22, "center", True)

    screen.rect(120, 470, 760, 46, "#162235")
    screen.rect(120, 470, 253 * ((step % 3) + 1), 46, color)
    screen.text(500, 535, f"Cycle #{step + 1}", "#94a3b8", 22, "center")
    print(f"Screen updated -> {name} ON")
    step += 1
    sleep(1.2)
`,
  },
  {
    name: "RPi.GPIO basics",
    description: "Use physical header numbers",
    parts: [{ kind: "led", pin: 17, color: "Yellow" }],
    code: `import RPi.GPIO as GPIO
from time import sleep

# Physical pin 11 is GPIO 17
GPIO.setmode(GPIO.BOARD)
GPIO.setup(11, GPIO.OUT)

for count in range(5):
    print("Flash", count + 1)
    GPIO.output(11, GPIO.HIGH)
    sleep(0.5)
    GPIO.output(11, GPIO.LOW)
    sleep(0.5)

GPIO.cleanup()
print("Finished")
`,
  },
];

function preset(name, description, kinds, code) {
  const parts = [];
  for (const kind of kinds) parts.push(createPart(kind, parts));
  return { name, description, parts, code: code || exampleCode(parts) };
}
// Keep the programs visible and editable. Each example uses the same drivers
// as a project assembled manually in the circuit builder.
const tftSetup = `import board, digitalio
from adafruit_rgb_display import ili9341
from PIL import Image, ImageOps

tft = ili9341.ILI9341(board.SPI(),
    cs=digitalio.DigitalInOut(board.CE0),
    dc=digitalio.DigitalInOut(board.D25),
    rst=digitalio.DigitalInOut(board.D24),
    rotation=90)`;

function visionProject(name, description, modules, setup, body) {
  return preset(
    name,
    description,
    ["camera", ...modules],
    `import cv2
from time import sleep
${setup}

camera = cv2.VideoCapture(0)
while True:
    ok, frame = camera.read()
    if not ok:
        break
    ${body.replaceAll("\n", "\n    ")}
    cv2.imshow("Pi Camera", frame)
    sleep(0.06)
camera.release()
`,
  );
}

export const cameraProjects = [
  visionProject(
    "Live object detection",
    "NanoDet · 80 classes + TFT LCD",
    ["tft"],
    `from codnivo_vision import ObjectDetector, draw
${tftSetup}

detector = ObjectDetector()`,
    `objects = detector.detect(frame)
draw(frame, objects)
rgb = Image.fromarray(frame[:, :, ::-1])
tft.image(ImageOps.pad(rgb, (320, 240)))
print([obj.label for obj in objects])`,
  ),
  visionProject(
    "Face detection",
    "YuNet · live boxes and GPIO LED",
    ["led"],
    `from codnivo_vision import FaceDetector, draw
from gpiozero import LED

light = LED(17)
detector = FaceDetector()`,
    `faces = detector.detect(frame)
light.value = bool(faces)
draw(frame, faces)
print("Faces", len(faces))`,
  ),
  visionProject(
    "Face blur",
    "YuNet · blur detected faces",
    [],
    `from codnivo_vision import FaceDetector

detector = FaceDetector()`,
    `for face in detector.detect(frame):
    x, y = max(face.x,0), max(face.y,0)
    roi = frame[y:y+face.h, x:x+face.w]
    if roi.size:
        roi[:] = cv2.GaussianBlur(
            roi, (41,41), 15)
print("Frame processed")`,
  ),
  visionProject(
    "Motion alarm",
    "OpenCV · frame changes and buzzer",
    ["buzzer"],
    `from gpiozero import Buzzer

alarm = Buzzer(17)
previous = None`,
    `gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
gray = cv2.GaussianBlur(gray, (7,7), 0)
if previous is not None:
    delta = cv2.absdiff(gray, previous)
    _, mask = cv2.threshold(
        delta, 24, 255, cv2.THRESH_BINARY)
    alarm.value = cv2.countNonZero(mask) > 300
    if alarm.value:
        cv2.putText(frame, "MOTION", (16,36),
            0, 0.8, (20,45,255), 2)
    print("Motion", bool(alarm.value))
previous = gray`,
  ),
  visionProject(
    "Color tracking",
    "OpenCV · red object and servo",
    ["servo"],
    `from gpiozero import AngularServo

servo = AngularServo(17)`,
    `hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
mask = cv2.inRange(hsv,(0,95,90),(10,255,255))
mask |= cv2.inRange(hsv,(170,95,90),(179,255,255))
contours, _ = cv2.findContours(
    mask, cv2.RETR_EXTERNAL,
    cv2.CHAIN_APPROX_SIMPLE)
if contours:
    blob = max(contours,key=cv2.contourArea)
    if cv2.contourArea(blob) > 80:
        x,y,w,h = cv2.boundingRect(blob)
        servo.angle = (x+w/2)*180/frame.shape[1]-90
        cv2.rectangle(frame, (x,y),
            (x+w,y+h), (0,255,255), 2)
print("Servo", round(servo.angle))`,
  ),
  visionProject(
    "QR scanner",
    "OpenCV · read QR codes locally",
    [],
    `decoder = cv2.QRCodeDetector()
last = None`,
    `text, corners, _ = decoder.detectAndDecode(frame)
if corners is not None:
    cv2.polylines(frame, [corners.astype("int32")],
        True, (0,255,120), 3)
if text != last:
    print("QR", text or "Waiting for a code")
    last = text`,
  ),
  visionProject(
    "TFT camera monitor",
    "CSI → SPI · 320 × 240 live color",
    ["tft"],
    tftSetup,
    `rgb = Image.fromarray(frame[:, :, ::-1])
tft.image(ImageOps.pad(rgb,(320,240)))`,
  ),
  preset(
    "PIR camera trap",
    "Motion trigger · save a JPEG",
    ["camera", "pir"],
    `from picamera2 import Picamera2
from gpiozero import MotionSensor

pir = MotionSensor(17)
while True:
    print("Waiting for motion")
    pir.wait_for_motion()
    with Picamera2() as cam:
        cam.start()
        cam.capture_file("motion.jpg")
    print("Motion captured")
    pir.wait_for_no_motion()
`,
  ),
];
export const labExamples = [
  ...cameraProjects,
  preset(
    "Climate display",
    "DHT22 · temperature and humidity on TFT",
    ["dht", "tft"],
    `import adafruit_dht
from time import sleep
from PIL import ImageDraw
${tftSetup}

dht = adafruit_dht.DHT22(board.D17)
while True:
    image = Image.new("RGB",(320,240),"#0c2034")
    pen = ImageDraw.Draw(image)
    pen.text((20,22),"WEATHER STATION",fill="#70d3ff",font_size=20)
    pen.text((18,68),f"{dht.temperature:.1f} °C",fill="white",font_size=49)
    pen.text((20,155),f"Humidity  {dht.humidity:.0f}%",fill="#65ebc7",font_size=28)
    tft.image(image)
    print(dht.temperature, "°C")
    sleep(2)
`,
  ),
  preset("Motion switch", "PIR sensor · relay control", ["pir", "relay"]),
  preset("Pixel chase", "NeoPixel ring · 12 RGB LEDs", ["ring"]),
  preset(
    "Weather station",
    "I²C · BME280 and OLED",
    ["bme", "oled"],
    `import board
import adafruit_ssd1306
from adafruit_bme280 import basic
from time import sleep

bus = board.I2C()
sensor = basic.Adafruit_BME280_I2C(
    bus, address=0x76)
oled = adafruit_ssd1306.SSD1306_I2C(
    128, 64, bus, addr=0x3C)

while True:
    temp = sensor.temperature
    rh = sensor.humidity
    print(f"{temp:.1f} C   {rh:.0f}% RH")
    oled.fill(0)
    oled.text("WEATHER STATION", 4, 4, 1)
    oled.hline(4, 17, 120, 1)
    oled.text(f"Temp   {temp:.1f} C", 4, 24, 1)
    oled.text(f"RH     {rh:.0f} %", 4, 37, 1)
    oled.fill_rect(4, 52, int(1.2*rh), 6, 1)
    oled.show()
    sleep(0.3)
`,
  ),
  preset("Light meter", "I²C · BH1750 raw bytes", ["lux"]),
  preset(
    "Matrix level meter",
    "SPI · MCP3008 and MAX7219",
    ["adc", "matrix"],
    `import spidev
from time import sleep

adc = spidev.SpiDev()
adc.open(0, 0)
matrix = spidev.SpiDev()
matrix.open(0, 1)
adc.max_speed_hz = 1000000
matrix.max_speed_hz = 1000000
matrix.xfer2([0x0C, 1])
matrix.xfer2([0x0B, 7])
matrix.xfer2([0x0A, 10])

while True:
    data = adc.xfer2([1, 0x80, 0])
    n = ((data[1] & 3) << 8) | data[2]
    print("Channel 0 =", n)
    height = round(8 * n / 1023)
    for i in range(8):
        matrix.xfer2([8-i, 255 if i < height else 0])
    sleep(0.25)
`,
  ),
  preset(
    "Camera preview",
    "CSI · System camera and JPEG capture",
    ["camera"],
    `from picamera2 import Picamera2
from time import sleep

with Picamera2() as cam:
    cam.start()
    cam.capture_file("snapshot.jpg")
    frame = cam.capture_array()
    print("Camera frame", frame.shape)

    while True:
        frame = cam.capture_array()
        sleep(0.06)
`,
  ),
  preset(
    "Edge detection",
    "CSI · OpenCV and NumPy",
    ["camera"],
    `from picamera2 import Picamera2
import cv2
from time import sleep

camera = Picamera2()
camera.configure(
    camera.create_preview_configuration(
        main={"size": (640, 360),
              "format": "RGB888"}))
camera.start()

while True:
    frame = camera.capture_array()
    gray = cv2.cvtColor(
        frame, cv2.COLOR_BGR2GRAY)
    edges = cv2.Canny(gray, 60, 130)
    cv2.imshow("Edges", edges)
    print("Edge pixels:", cv2.countNonZero(edges))
    sleep(0.25)
`,
  ),
  preset(
    "Motion tracker",
    "I²C · MPU6050 and LCD",
    ["imu", "lcd"],
    `from mpu6050 import mpu6050
from RPLCD.i2c import CharLCD
from time import sleep

imu = mpu6050(0x68)
lcd = CharLCD("PCF8574", 0x27, cols=16, rows=2)
while True:
    a = imu.get_accel_data(g=True)
    rot = imu.get_gyro_data()
    print("Acceleration", a)
    lcd.cursor_pos = (0, 0)
    lcd.write_string(f"X {a['x']:+.2f} Y {a['y']:+.2f}")
    lcd.cursor_pos = (1, 0)
    lcd.write_string(f"Gyro Z {rot['z']:+6.1f}")
    sleep(0.2)
`,
  ),
  preset(
    "Parking assist",
    "GPIO · Sonar, servo and buzzer",
    ["ultrasonic", "servo", "buzzer"],
    `from gpiozero import DistanceSensor, AngularServo, Buzzer
from time import sleep

sensor = DistanceSensor(echo=17, trigger=27, max_distance=4)
motor = AngularServo(22)
alarm = Buzzer(23)
while True:
    cm = round(sensor.distance * 100)
    motor.angle = min(90, cm - 90)
    alarm.value = cm < 25
    print("Distance", cm, "cm")
    sleep(0.2)
`,
  ),
  preset("Full workbench", "I²C, SPI, CSI and GPIO together", [
    "led",
    "button",
    "bme",
    "oled",
    "lux",
    "adc",
    "matrix",
    "camera",
  ]),
];
examples.splice(1, 0, ...labExamples);
export function parseProject(text) {
  const { code, parts, settings } = JSON.parse(text);
  if (
    typeof code !== "string" ||
    !Array.isArray(parts) ||
    parts.length > MAX_PARTS
  )
    throw Error("Invalid circuit");
  const safe = parts.map((p) => {
    // Import the pin-based module format of early Pi Lab projects.
    if (
      p &&
      Object.hasOwn(p, "pin") &&
      !Object.hasOwn(p, "address") &&
      !Object.hasOwn(p, "ce") &&
      !Object.hasOwn(p, "model")
    ) {
      const kind =
        { bme280: "bme", mpu6050: "imu", pot: "adc" }[p.kind] || p.kind;
      if (catalog[kind]?.address)
        p = { kind, address: catalog[kind].address[0] };
      else if (kind === "camera") p = { kind, model: cameras[1] };
      else if (kind === "matrix" || kind === "adc")
        p = { kind, ce: kind === "matrix" ? 0 : 1 };
      else if (kind === "ultrasonic" && p.trigger == null)
        p = { ...p, trigger: p.pin === 23 ? 24 : 23 };
    }
    if (!p || typeof p.kind !== "string" || !Object.hasOwn(catalog, p.kind))
      throw Error("Unknown component");
    const { kind, pin, color, address, ce, model, dc, rst } = p;
    if (
      kind === "led" &&
      (typeof color !== "string" || !Object.hasOwn(colors, color))
    )
      throw Error("Invalid color");
    if (usesPin(p))
      return kind === "led"
        ? { kind, pin, color }
        : kind === "ultrasonic"
          ? { kind, pin, trigger: p.trigger }
          : { kind, pin };
    if (kind === "tft") return { kind, ce, dc, rst };
    if (catalog[kind].address) return { kind, address };
    return kind === "camera" ? { kind, model } : { kind, ce };
  });
  const reason = validate(safe);
  if (reason) throw Error(reason);
  return { code, parts: safe, settings: cleanSettings(settings) };
}
