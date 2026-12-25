// Plain-English Python explainer tailored for Raspberry Pi 4 (BCM2711 · GPIO · I2C · SPI · CSI · AI Vision).
// Returns { overview, steps: [{ line, code, text }] } matching explainArduinoCode() for consistent course UI.
import { explainPythonCode } from "../python/python-explain.js";

function hardwareHint(text) {
  if (/GPIO\.setmode\(GPIO\.BOARD\)/.test(text))
    return "Uses physical header pin numbers (1–40) instead of Broadcom BCM GPIO numbers.";
  if (/GPIO\.setmode\(GPIO\.BCM\)/.test(text))
    return "Uses Broadcom BCM chip GPIO numbers — matching gpiozero and Pinout.xyz.";
  if (/GPIO\.cleanup\(/.test(text))
    return "Resets all configured pins safely back to inputs when the script finishes.";
  const led = text.match(/LED\(\s*(\d+)/);
  if (led)
    return `Configures BCM GPIO ${led[1]} as a 3.3V digital LED output (use a 330 Ω resistor on real hardware).`;
  const pwm = text.match(/PWMLED\(\s*(\d+)/);
  if (pwm)
    return `Configures BCM GPIO ${pwm[1]} as a PWM output accepting brightness values from 0.0 to 1.0.`;
  const btn = text.match(/Button\(\s*(\d+)/);
  if (btn)
    return `Sets BCM GPIO ${btn[1]} as an input with the Pi's internal pull-up resistor enabled.`;
  if (/Buzzer\(\s*(\d+)/.test(text))
    return `Controls an active piezo buzzer on BCM GPIO ${text.match(/Buzzer\(\s*(\d+)/)[1]}.`;
  if (/(Angular)?Servo\(\s*(\d+)/.test(text))
    return `Drives a 50 Hz PWM servo motor signal on BCM GPIO ${text.match(/(?:Angular)?Servo\(\s*(\d+)/)[1]}.`;
  if (/DistanceSensor\(/.test(text))
    return "Sets up HC-SR04 ultrasonic TRIG/ECHO timing (drop real 5V ECHO down to 3.3V with a divider!).";
  if (/MotionSensor\(/.test(text))
    return "Listens to a 3.3V PIR infrared motion sensor trigger line.";
  if (/OutputDevice\(/.test(text))
    return "Drives a digital load such as a relay module to keep high currents isolated from the Pi.";
  if (/adafruit_dht\.DHT22/.test(text))
    return "Reads calibrated temperature and humidity over a single wire (wait ~2 s between reads).";
  if (/board\.I2C\(\)|busio\.I2C|SMBus\(1\)/.test(text))
    return "Opens I²C bus 1 on GPIO 2 (SDA) and GPIO 3 (SCL) so multiple devices share 2 wires.";
  if (/Adafruit_BME280_I2C/.test(text))
    return "Connects to the BME280 climate sensor (temp, humidity, pressure) at I²C address 0x76.";
  if (/SSD1306_I2C/.test(text))
    return "Initializes the 128×64 monochrome OLED screen at I²C address 0x3C.";
  if (/CharLCD\(/.test(text))
    return "Connects to a 16×2 character LCD through its PCF8574 I²C backpack (0x27).";
  if (/mpu6050\(/.test(text))
    return "Initializes the MPU6050 3-axis accelerometer + gyroscope IMU at I²C address 0x68.";
  if (/spidev\.SpiDev/.test(text))
    return "Opens Linux SPI0 controller (MOSI 10, MISO 9, SCLK 11) with CE0 (GPIO 8) or CE1 (GPIO 7).";
  if (/ili9341\.ILI9341/.test(text))
    return "Initializes the 320×240 RGB565 color TFT LCD display over SPI0 with DC & RST lines.";
  if (/NeoPixel\(/.test(text))
    return "Drives an addressable WS2812B RGB LED ring/strip over one single data wire.";
  if (/screen\.(clear|text|circle|rect)/.test(text))
    return "Draws live graphics directly onto the simulator's HDMI status screen.";
  if (/Picamera2\(|cv2\.VideoCapture/.test(text))
    return "Opens the Pi Camera CSI stream (use Virtual scene or Sample photo if you have no webcam).";
  if (/cv2\.(Canny|findContours|inRange|QRCodeDetector)/.test(text))
    return "Processes each camera frame locally with OpenCV computer vision.";
  if (/ObjectDetector|FaceDetector|codnivo_vision/.test(text))
    return "Runs local ONNX AI inference (NanoDet objects or YuNet faces) with zero cloud uploads.";
  return null;
}

export function explainRpiCode(code) {
  const source = String(code ?? "");
  const lines = source.split(/\r?\n/);
  const base = explainPythonCode(source);
  const byLine = new Map();

  for (const item of base) {
    byLine.set(item.line, {
      line: item.line,
      code: item.code,
      text: item.why || item.text || "",
    });
  }
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const hint = hardwareHint(trimmed);
    if (hint) byLine.set(i + 1, { line: i + 1, code: trimmed, text: hint });
  }

  const steps = [...byLine.values()]
    .filter((s) => s.text)
    .sort((a, b) => a.line - b.line)
    .slice(0, 18);

  const topics = [];
  if (/gpiozero|RPi\.GPIO/.test(source)) topics.push("GPIO control");
  if (/PWMLED|Servo/.test(source)) topics.push("PWM timing");
  if (/I2C|SMBus|BME280|SSD1306|CharLCD|mpu6050/.test(source)) topics.push("I²C bus 1");
  if (/spidev|ili9341/.test(source)) topics.push("SPI0");
  if (/NeoPixel/.test(source)) topics.push("WS2812B LEDs");
  if (/Picamera2|cv2\.|codnivo_vision/.test(source)) topics.push("camera & vision");

  const overview = topics.length
    ? `This Raspberry Pi 4 Python script combines ${topics.join(", ")}. Read each line below to see how hardware pins, buses, and loops work together safely at 3.3V.`
    : "This Raspberry Pi 4 Python script runs directly on Linux. Walk through each step below to see what every line controls.";

  return { overview, steps };
}
