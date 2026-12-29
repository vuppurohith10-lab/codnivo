import { circuit } from "../../simulators/hardware/circuit.js";
import {guides} from "../../simulators/hardware/component-guides.js";
// Verified Beginner-to-Advanced ESP32 DevKit V1 Curriculum (Dual-Core, 240 MHz, 3.3V, Wi-Fi & BLE)
// References: Official Espressif ESP32 Arduino Core Docs (docs.espressif.com)

const ESP = (label, path = "") => [
  "Espressif Docs · " + label,
  "https://docs.espressif.com/projects/arduino-esp32/en/latest/" + path,
];

export const esp32Stages = [
  ["ESP32 basics", "Meet the 3.3V dual-core ESP32 DevKit V1 and blink GPIO 2."],
  ["GPIO & safe pins", "Wire external LEDs and pull-up buttons on safe GPIOs."],
  ["12-bit ADC, PWM & touch", "Read 0–4095 analog signals, fade with ledcWrite, and sense touch."],
  ["Sensors & display", "Drive I2C LCD1602, buzzer, DHT22, HC-SR04 and servo motors."],
  ["Interrupts & power", "Use millis(), hardware interrupts, Flash storage and deep sleep."],
  ["Wi-Fi & IoT hub", "Connect to Wi-Fi, launch an AP, and build a live IoT station."],
];

export const esp32ModuleDefs = [
  { name: "ESP32 essentials", goal: "Understand the ESP32-WROOM-32 chip, 3.3V logic and onboard LED.", stage: 0, ids: [0, 1] },
  { name: "GPIO & safe pins", goal: "Control external LEDs and read buttons on ESP32 safe GPIOs.", stage: 1, ids: [2, 3] },
  { name: "12-bit ADC & LEDC PWM", goal: "Read 0–4095 voltages and dim LEDs smoothly with LEDC.", stage: 2, ids: [4, 5] },
  { name: "Touch sensor & RGB", goal: "Use built-in capacitive touch pins and mix RGB PWM colors.", stage: 2, ids: [6, 7] },
  { name: "I2C LCD & sound", goal: "Print telemetry on LCD1602 (GPIO 21/22) and beep with a buzzer.", stage: 3, ids: [8, 9] },
  { name: "Sensors & servo", goal: "Read DHT22, measure HC-SR04 distance and move a servo.", stage: 3, ids: [10, 11, 12] },
  { name: "Timing & interrupts", goal: "Write non-blocking millis() loops and handle GPIO interrupts.", stage: 4, ids: [13, 14] },
  { name: "Flash & deep sleep", goal: "Persist data in Flash/EEPROM and wake ESP32 on a timer.", stage: 4, ids: [15, 16] },
  { name: "Wi-Fi & networking", goal: "Connect in Station mode and broadcast a SoftAP hotspot.", stage: 5, ids: [17, 18] },
  { name: "Capstone IoT dashboard", goal: "Combine DHT22, button, dial, RGB LED, LCD and Wi-Fi telemetry.", stage: 5, ids: [19] },
  { name: "OLED, TFT LCD & NeoPixels", goal: "Wire SSD1306 OLED, BME280, ILI9341 SPI TFT, NeoPixels and PIR relay on 3.3V GPIOs.", stage: 5, ids: [20, 21, 22] },
  { name: "BLE, MQTT & FreeRTOS tasks", goal: "Format BLE advertising packets, MQTT/HTTP JSON telemetry, and dual-core FreeRTOS tasks.", stage: 5, ids: [23, 24, 25] },
];

export const esp32Lessons = [
  {
    id: 0,
    title: "Meet the ESP32 DevKit V1",
    heading: "Dual-core 3.3V Wi-Fi & BLE microcontroller",
    example: "Chip info & Serial greeting at 115200 baud",
    detail: "Inspect chip model, CPU speed, free heap RAM and flash size over Serial.",
    plain:
      "The ESP32 DevKit V1 is a fast 3.3V microcontroller with two 240 MHz Xtensa cores, built-in 2.4 GHz Wi-Fi, Bluetooth Low Energy, 520 KB SRAM, and 4 MB Flash. Unlike the 5V Arduino Uno, ESP32 pins operate strictly at 3.3V and Serial typically runs at 115200 baud.",
    keywords: {
      "3.3V Logic": "ESP32 GPIO pins use 3.3V — never connect 5V directly to a GPIO input.",
      "115200 baud": "Standard fast Serial Monitor speed used on ESP32 boards.",
      "ESP.getFreeHeap()": "Reports remaining available RAM in bytes.",
    },
    code: `// ESP32 DevKit V1 - Chip Overview
void setup() {
  Serial.begin(115200);
  Serial.println("=== ESP32 DevKit V1 Ready ===");
  Serial.print("Chip: ");
  Serial.println(ESP.getChipModel());
  Serial.print("CPU MHz: ");
  Serial.println(ESP.getCpuFreqMHz());
  Serial.print("Free Heap (bytes): ");
  Serial.println(ESP.getFreeHeap());
}

void loop() {
  delay(2000);
}`,
    parts: [],
    expected: "=== ESP32 DevKit V1 Ready ===\nChip: ESP32-D0WDQ6\nCPU MHz: 240\nFree Heap (bytes): 284160",
    exercise: "Print ESP.getFlashChipSize() on a new line to check total flash bytes.",
    reference: ESP("ESP32 API", "api/esp.html"),
    q: ["What logic voltage do ESP32 GPIO pins safely use?", "3.3V", "5V", "12V", "The ESP32 runs at 3.3V logic; feeding 5V directly into a GPIO input can damage the chip."],
  },
  {
    id: 1,
    title: "Blink the onboard LED (GPIO 2)",
    heading: "Your first hardware output on ESP32",
    example: "Toggle built-in blue LED on GPIO 2",
    detail: "Most ESP32 DevKit V1 boards wire the onboard blue LED to GPIO 2.",
    plain:
      "On an Arduino Uno the built-in LED is on pin 13. On most ESP32 DevKit V1 boards it sits on GPIO 2 (LED_BUILTIN). Configure pin 2 as OUTPUT in setup(), then toggle it between HIGH (3.3V) and LOW (0V) inside loop().",
    keywords: {
      "GPIO 2": "Onboard blue status LED pin on most ESP32 DevKit boards.",
      pinMode: "Configures a GPIO pin as OUTPUT, INPUT, or INPUT_PULLUP.",
      digitalWrite: "Switches an output pin between HIGH (3.3V) and LOW (0V).",
    },
    code: `const int LED = 2; // Onboard blue LED

void setup() {
  pinMode(LED, OUTPUT);
  Serial.begin(115200);
  Serial.println("Blinking GPIO 2...");
}

void loop() {
  digitalWrite(LED, HIGH);
  Serial.println("LED ON (3.3V)");
  delay(500);
  digitalWrite(LED, LOW);
  Serial.println("LED OFF (0V)");
  delay(500);
}`,
    parts: [{ type: "led", id: "led1", pin: 2, color: "blue", label: "Onboard LED (GPIO 2)" }],
    expected: "Blue LED on GPIO 2 blinks ON/OFF every half second.",
    exercise: "Speed up the blink to 200 ms ON and 800 ms OFF for a heartbeat pattern.",
    reference: ESP("GPIO API", "api/gpio.html"),
    q: ["Which pin usually drives the built-in blue LED on an ESP32 DevKit V1?", "GPIO 2", "GPIO 34", "Pin 13", "Most ESP32 DevKit V1 boards connect the onboard blue LED to GPIO 2 (GPIO 34 is input-only)."],
  },
  {
    id: 2,
    title: "External LED on safe GPIOs",
    heading: "Avoiding input-only & strapping pins",
    example: "Alternating green and red LEDs on GPIO 25 & 26",
    detail: "Choose safe general-purpose pins like GPIO 18, 19, 23, 25, 26, 27, 32, 33.",
    plain:
      "Not every ESP32 pin behaves the same! GPIOs 34, 35, 36, and 39 are input-only (no OUTPUT or internal pull-up). GPIOs 25 and 26 are great general-purpose output pins—always add a 220–330 Ω resistor in series with an external LED.",
    keywords: {
      "Input-only pins": "GPIO 34, 35, 36 and 39 can only read inputs, never drive LEDs.",
      "Safe output pins": "GPIO 18, 19, 23, 25, 26, 27, 32 and 33 are clean general-purpose I/O.",
      "Current limit": "Keep external LEDs below ~12–20 mA using a series resistor.",
    },
    code: `const int GREEN = 25;
const int RED = 26;

void setup() {
  pinMode(GREEN, OUTPUT);
  pinMode(RED, OUTPUT);
  Serial.begin(115200);
}

void loop() {
  digitalWrite(GREEN, HIGH);
  digitalWrite(RED, LOW);
  Serial.println("GO - GPIO 25 HIGH");
  delay(700);
  digitalWrite(GREEN, LOW);
  digitalWrite(RED, HIGH);
  Serial.println("STOP - GPIO 26 HIGH");
  delay(700);
}`,
    parts: [
      { type: "led", id: "lg", pin: 25, color: "green", label: "Green LED (GPIO 25)" },
      { type: "led", id: "lr", pin: 26, color: "red", label: "Red LED (GPIO 26)" },
    ],
    expected: "Green (GPIO 25) and Red (GPIO 26) alternate every 700 ms.",
    exercise: "Turn both LEDs ON together for 250 ms between transitions.",
    reference: guides["esp32-devkit-c-v4"],
    q: ["Which group of ESP32 pins is strictly input-only?", "GPIO 34, 35, 36, 39", "GPIO 25, 26, 27", "GPIO 21, 22", "Pins 34–39 on the classic ESP32 lack output drivers and internal pull-up resistors."],
  },
  {
    id: 3,
    title: "Pushbutton with INPUT_PULLUP",
    heading: "Clean digital input without extra resistors",
    example: "Button on GPIO 15 toggles status LED on GPIO 26",
    detail: "INPUT_PULLUP keeps GPIO 15 HIGH until pressed down to GND (LOW).",
    plain:
      "Using INPUT_PULLUP activates the ESP32's internal pull-up resistor so the button reads HIGH normally and LOW when pressed to GND. Check when the reading drops from HIGH to LOW (falling edge) to toggle an LED reliably.",
    keywords: {
      INPUT_PULLUP: "Turns on the built-in pull-up resistor (active-LOW button).",
      "Edge detection": "Acting once when a button transitions from unpressed to pressed.",
      Debounce: "A brief pause (~40 ms) that ignores tiny mechanical switch bounces.",
    },
    code: `const int BTN = 15;
const int LED = 26;
int lastBtn = HIGH;
int ledState = LOW;

void setup() {
  pinMode(BTN, INPUT_PULLUP);
  pinMode(LED, OUTPUT);
  Serial.begin(115200);
  Serial.println("Press GPIO 15 button to toggle LED.");
}

void loop() {
  int nowBtn = digitalRead(BTN);
  if (lastBtn == HIGH && nowBtn == LOW) {
    ledState = !ledState;
    digitalWrite(LED, ledState);
    Serial.println(ledState ? "LED toggled ON" : "LED toggled OFF");
    delay(40);
  }
  lastBtn = nowBtn;
  delay(20);
}`,
    parts: [
      { type: "button", id: "btn1", pin: 15, color: "blue", label: "Button (GPIO 15)" },
      { type: "led", id: "led1", pin: 26, color: "red", label: "Status LED (GPIO 26)" },
    ],
    expected: "Each press of the GPIO 15 button flips the red LED ON/OFF.",
    exercise: "Count total button presses and print the count over Serial.",
    reference: ESP("GPIO API", "api/gpio.html"),
    q: ["What does digitalRead() return when an INPUT_PULLUP button is pressed to GND?", "LOW (0)", "HIGH (1)", "4095", "Pressing the button connects the pin straight to GND (0V), so digitalRead() reads LOW."],
  },
  {
    id: 4,
    title: "12-bit ADC analog reading",
    heading: "Measure 0–3.3V as numbers from 0 to 4095",
    example: "Read potentiometer on GPIO 34 (ADC1)",
    detail: "ESP32's 12-bit ADC gives 4x finer resolution than Arduino Uno's 10-bit ADC.",
    plain:
      "Arduino Uno reads analog voltage from 0 to 1023 (10-bit). ESP32 uses a 12-bit ADC, returning 0 to 4095 across 0–3.3V! Always prefer ADC1 pins (GPIO 32–39) when using Wi-Fi, because ADC2 pins are shared with the Wi-Fi radio.",
    keywords: {
      "12-bit ADC": "4096 distinct steps from 0 (0V) to 4095 (3.3V).",
      "ADC1 vs ADC2": "Use ADC1 (GPIO 32–39) when Wi-Fi is active.",
      "analogRead()": "Reads the voltage at an analog-capable GPIO pin.",
    },
    code: `const int POT = 34; // ADC1 input-only pin

void setup() {
  Serial.begin(115200);
  analogReadResolution(12);
}

void loop() {
  int raw = analogRead(POT);
  float volts = (raw / 4095.0) * 3.3;
  Serial.print("Raw: ");
  Serial.print(raw);
  Serial.print(" / 4095  |  Voltage: ");
  Serial.print(volts);
  Serial.println(" V");
  delay(400);
}`,
    parts: [{ type: "pot", id: "pot1", pin: 34, label: "Dial (GPIO 34 / ADC1)", value: 2048 }],
    expected: "Slide the dial from 0 to 4095 and watch voltage smoothly track 0.00V to 3.30V.",
    exercise: "Print the percentage (0–100%) using map(raw, 0, 4095, 0, 100).",
    reference: ESP("ADC API", "api/adc.html"),
    q: ["Why should you pick ADC1 pins (GPIO 32–39) when Wi-Fi is turned on?", "ADC2 is shared with the Wi-Fi driver", "ADC1 outputs 5V", "ADC2 only supports buttons", "On ESP32, ADC2 hardware is used by Wi-Fi, so ADC1 pins stay reliable during networking."],
  },
  {
    id: 5,
    title: "Smooth dimming with LEDC PWM",
    heading: "ESP32 hardware PWM channels",
    example: "Fade LED on GPIO 25 using ledcAttach & ledcWrite",
    detail: "ESP32's LEDC peripheral supports custom frequency and bit resolution.",
    plain:
      "ESP32 has a dedicated LED Control (LEDC) PWM engine supporting flexible frequency and resolution on nearly any output GPIO. With the modern Arduino-ESP32 v3 API, call ledcAttach(pin, 5000, 8) once in setup() and ledcWrite(pin, duty) (0–255) to fade smoothly.",
    keywords: {
      LEDC: "ESP32's hardware LED Control PWM peripheral (16 channels).",
      "ledcAttach()": "Configures a GPIO pin with PWM frequency and resolution.",
      "ledcWrite()": "Sets the PWM duty cycle (brightness) for the attached pin.",
    },
    code: `const int LED = 25;

void setup() {
  ledcAttach(LED, 5000, 8); // 5 kHz, 8-bit (0-255)
  Serial.begin(115200);
}

void loop() {
  for (int b = 0; b <= 255; b += 15) {
    ledcWrite(LED, b);
    delay(45);
  }
  for (int b = 255; b >= 0; b -= 15) {
    ledcWrite(LED, b);
    delay(45);
  }
}`,
    parts: [{ type: "led", id: "led1", pin: 25, color: "yellow", label: "PWM LED (GPIO 25)" }],
    expected: "Yellow LED smoothly breathes bright and dim using LEDC PWM.",
    exercise: "Try changing the step size from 15 to 5 for an even smoother fade.",
    reference: ESP("LEDC PWM", "api/ledc.html"),
    q: ["With 8-bit LEDC resolution, what range of duty values does ledcWrite() accept?", "0 to 255", "0 to 100", "0 to 4095", "An 8-bit resolution gives 2^8 = 256 levels: 0 (off) through 255 (full brightness)."],
  },
  {
    id: 6,
    title: "Built-in capacitive touch pin",
    heading: "Touch buttons with just a bare wire",
    example: "touchRead(T0 / GPIO 4) triggers onboard LED",
    detail: "Touching GPIO 4 lowers the capacitance reading below a threshold.",
    plain:
      "The ESP32 includes 10 built-in capacitive touch sensors—no physical switch needed! Calling touchRead(4) returns a baseline value (~65–80 untouched). When your finger touches the pad or wire, the number drops sharply below 35.",
    keywords: {
      "touchRead(pin)": "Measures capacitance on T0–T9; values drop when touched.",
      "T0 (GPIO 4)": "First capacitive touch pin built into classic ESP32.",
      Threshold: "A cutoff number (e.g., < 35) separating untouched vs touched.",
    },
    code: `const int TOUCH_PIN = 4; // T0
const int LED = 2;
const int THRESHOLD = 35;

void setup() {
  pinMode(LED, OUTPUT);
  Serial.begin(115200);
  Serial.println("Slide touch value below 35 to simulate a finger touch!");
}

void loop() {
  int val = touchRead(TOUCH_PIN);
  Serial.print("Touch reading: ");
  Serial.println(val);
  if (val < THRESHOLD) {
    digitalWrite(LED, HIGH);
  } else {
    digitalWrite(LED, LOW);
  }
  delay(200);
}`,
    parts: [
      { type: "touch", id: "tch1", pin: 4, label: "Touch Pad T0 (GPIO 4)", value: 68 },
      { type: "led", id: "led1", pin: 2, color: "blue", label: "Touch LED (GPIO 2)" },
    ],
    expected: "Slide the Touch Pad below 35 to light GPIO 2 instantly.",
    exercise: "Raise THRESHOLD to 50 and test how sensitivity changes.",
    reference: ESP("Touch API", "api/touch.html"),
    q: ["What happens to touchRead() on an ESP32 when a finger touches the wire?", "The reading drops sharply", "The reading jumps to 4095", "The chip reboots", "Finger capacitance lowers the oscillation count, so touchRead() returns a smaller number."],
  },
  {
    id: 7,
    title: "RGB color mixing with LEDC",
    heading: "Mix red, green & blue on 3 PWM pins",
    example: "Cycle cyan, violet, amber and coral hues",
    detail: "Attach three safe GPIO pins (25, 26, 27) with LEDC PWM channels.",
    plain:
      "An RGB LED packages three tiny diodes (Red, Green, Blue) into one dome. Drive each leg with ledcWrite() on GPIOs 25, 26, and 27 to blend thousands of custom status colors—great for showing Wi-Fi or sensor states.",
    keywords: {
      "RGB channels": "Three separate PWM values (0–255) mixed into one visible color.",
      "Common cathode": "Shared leg connects to GND; 255 means maximum brightness.",
    },
    code: `const int R = 25, G = 26, B = 27;

void setColor(int r, int g, int b) {
  ledcWrite(R, r);
  ledcWrite(G, g);
  ledcWrite(B, b);
}

void setup() {
  ledcAttach(R, 5000, 8);
  ledcAttach(G, 5000, 8);
  ledcAttach(B, 5000, 8);
  Serial.begin(115200);
}

void loop() {
  setColor(0, 220, 255); Serial.println("Color: Cyan"); delay(700);
  setColor(160, 40, 255); Serial.println("Color: Violet"); delay(700);
  setColor(255, 160, 0); Serial.println("Color: Amber"); delay(700);
  setColor(255, 60, 90); Serial.println("Color: Coral"); delay(700);
}`,
    parts: [{ type: "rgb", id: "rgb1", pins: [25, 26, 27], label: "RGB LED (25,26,27)" }],
    expected: "RGB dome smoothly cycles Cyan → Violet → Amber → Coral.",
    exercise: "Add a pure white step setColor(255, 255, 255).",
    reference: guides["rgb-led"],
    q: ["How many PWM pins are needed to mix colors on an RGB LED?", "3 pins (R, G, and B)", "1 pin", "6 pins", "Each color channel—Red, Green, and Blue—needs its own PWM output to vary brightness independently."],
  },
  {
    id: 8,
    title: "I2C LCD1602 display",
    heading: "Wire a 16×2 screen with only 2 data pins",
    example: "Show ESP32 uptime on SDA=GPIO21, SCL=GPIO22",
    detail: "On ESP32, the default I2C pins are GPIO 21 (SDA) and GPIO 22 (SCL).",
    plain:
      "I2C lets your ESP32 talk to displays and sensors over just two wires: SDA (data) and SCL (clock). Whereas Arduino Uno puts I2C on A4/A5, ESP32 defaults to GPIO 21 (SDA) and GPIO 22 (SCL).",
    keywords: {
      "GPIO 21 (SDA)": "Default ESP32 I2C serial data line.",
      "GPIO 22 (SCL)": "Default ESP32 I2C serial clock line.",
      "0x27": "Most common I2C address for 16×2 LCD backpack modules.",
    },
    code: `#include <Wire.h>
#include <LiquidCrystal_I2C.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);
int sec = 0;

void setup() {
  lcd.init();
  lcd.backlight();
  Serial.begin(115200);
  lcd.setCursor(0, 0);
  lcd.print("ESP32 I2C Ready ");
}

void loop() {
  sec++;
  lcd.setCursor(0, 1);
  lcd.print("Uptime: ");
  lcd.print(sec);
  lcd.print("s     ");
  delay(1000);
}`,
    parts: [{ type: "lcd", id: "lcd1", label: "LCD1602 I2C (21/22)" }],
    expected: "Row 1 shows ESP32 I2C Ready and row 2 counts uptime seconds.",
    exercise: "Display your own name on row 0 instead of ESP32 I2C Ready.",
    reference: guides["lcd1602"],
    q: ["What are the default I2C pins on a classic ESP32 DevKit?", "GPIO 21 (SDA) and GPIO 22 (SCL)", "A4 and A5", "GPIO 0 and GPIO 1", "Classic ESP32 Arduino Core maps Wire I2C by default to GPIO 21 (SDA) and GPIO 22 (SCL)."],
  },
  {
    id: 9,
    title: "Piezo buzzer tones",
    heading: "Audio feedback & alert chimes",
    example: "Three-note Wi-Fi connected chime on GPIO 18",
    detail: "tone() produces audible pitches on a passive piezo buzzer.",
    plain:
      "Acoustic feedback helps headless IoT devices communicate status without a screen. Call tone(pin, frequencyHz, durationMs) on GPIO 18 to play simple alert beeps or boot chimes, and noTone(pin) to silence continuous notes.",
    keywords: {
      "tone()": "Plays a square wave at the chosen frequency (Hz).",
      "noTone()": "Stops sound output on the buzzer pin.",
    },
    code: `const int BUZZER = 18;

void setup() {
  pinMode(BUZZER, OUTPUT);
  Serial.begin(115200);
  Serial.println("Playing boot chime...");
}

void loop() {
  tone(BUZZER, 523, 180); delay(240);
  tone(BUZZER, 659, 180); delay(240);
  tone(BUZZER, 784, 240); delay(1400);
}`,
    parts: [{ type: "buzzer", id: "bz1", pin: 18, label: "Buzzer (GPIO 18)" }],
    expected: "Plays a rising C5 → E5 → G5 chime (enable audio button to hear it).",
    exercise: "Reverse the notes to play a falling alert melody.",
    reference: guides["buzzer"],
    q: ["What unit is the frequency argument in tone(pin, freq, dur)?", "Hertz (Hz)", "Volts", "Bytes", "Frequency is measured in Hertz (cycles per second); e.g. 523 Hz is note C5."],
  },
  {
    id: 10,
    title: "DHT22 climate telemetry",
    heading: "Digital temperature & humidity sensing",
    example: "Read DHT22 on GPIO 4 & log JSON over Serial",
    detail: "Formatting sensor data as JSON prepares it for Wi-Fi / MQTT dashboards.",
    plain:
      "IoT nodes rarely just print plain text—they bundle readings into compact JSON like {\"temp\":26,\"hum\":58} so servers and mobile dashboards can parse them easily. Always check isnan() to skip occasional bad reads from the DHT22.",
    keywords: {
      JSON: "Lightweight key-value text format used across IoT APIs and MQTT.",
      "DHT22": "Digital sensor reporting °C temperature and % humidity on one data wire.",
    },
    code: `#include <DHT.h>
#define DHTPIN 4
#define DHTTYPE DHT22
DHT dht(DHTPIN, DHTTYPE);

void setup() {
  dht.begin();
  Serial.begin(115200);
}

void loop() {
  float t = dht.readTemperature();
  float h = dht.readHumidity();
  if (!isnan(t) && !isnan(h)) {
    Serial.print("{\\"temp\\":");
    Serial.print(t);
    Serial.print(",\\"hum\\":");
    Serial.print(h);
    Serial.println("}");
  }
  delay(1000);
}`,
    parts: [{ type: "dht22", id: "dht1", pin: 4, label: "DHT22 (GPIO 4)", temp: 25, humidity: 58 }],
    expected: "Serial Monitor prints live JSON packets like {\"temp\":25.00,\"hum\":58.00}.",
    exercise: "Add a comfort status field such as \"ok\" or \"warm\" above 30 C.",
    reference: guides["dht22"],
    q: ["Why do IoT devices often format sensor readings as JSON?", "Servers and apps can parse key-value data easily", "JSON lowers voltage to 3.3V", "It makes DHT22 faster", "JSON is a universal structured text format understood by web APIs, dashboards, and databases."],
  },
  {
    id: 11,
    title: "HC-SR04 ultrasonic distance",
    heading: "Measure distance using sound echoes",
    example: "TRIG=GPIO 5, ECHO=GPIO 18 distance alert",
    detail: "Note: on real 3.3V hardware, use a voltage divider on the 5V ECHO pin!",
    plain:
      "The HC-SR04 emits a tiny 10 µs ultrasonic pulse on TRIG and measures how long ECHO stays HIGH. Divide echo microseconds × 0.0343 by 2 to get centimeters. On real ESP32 hardware, step the 5V ECHO signal down to 3.3V with two resistors.",
    keywords: {
      "Voltage divider": "Two resistors that safely drop 5V ECHO down to 3.3V for ESP32.",
      "pulseIn()": "Measures echo pulse width in microseconds.",
    },
    code: `const int TRIG = 5, ECHO = 18, LED = 26;

void setup() {
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  pinMode(LED, OUTPUT);
  Serial.begin(115200);
}

void loop() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);

  unsigned long us = pulseIn(ECHO, HIGH, 30000);
  if (us == 0) {
    Serial.println("No echo");
    digitalWrite(LED, LOW);
    delay(400);
    return;
  }
  int cm = us * 0.0343 / 2;
  Serial.print("Distance: ");
  Serial.print(cm);
  Serial.println(" cm");
  digitalWrite(LED, cm < 45 ? HIGH : LOW);
  delay(400);
}`,
    parts: [
      { type: "ultrasonic", id: "us1", trigPin: 5, echoPin: 18, label: "HC-SR04 (5/18)", distance: 70 },
      { type: "led", id: "led1", pin: 26, color: "red", label: "Alert (GPIO 26)" },
    ],
    expected: "Slide distance under 45 cm to light the red alert LED on GPIO 26.",
    exercise: "Change the alert threshold to 60 cm.",
    reference: guides["hc-sr04"],
    q: ["What extra protection does a real 5V HC-SR04 ECHO pin need with a 3.3V ESP32?", "A voltage divider to drop 5V to 3.3V", "A crystal oscillator", "An extra Wi-Fi antenna", "ESP32 GPIOs are not 5V-tolerant, so a resistor divider protects ECHO from over-voltage."],
  },
  {
    id: 12,
    title: "Servo motor control",
    heading: "Map a 12-bit dial (0–4095) to 0–180°",
    example: "Dial on GPIO 34 positions servo on GPIO 13",
    detail: "Rescale 0–4095 cleanly into 0–180° using map().",
    plain:
      "Connect a potentiometer to ADC1 (GPIO 34) and a servo signal line to GPIO 13. Because ESP32 analogRead() returns 0–4095, pass (raw, 0, 4095, 0, 180) into map() to aim the servo smoothly across its full arc.",
    keywords: {
      "Servo.write()": "Commands the servo horn to rotate to an angle from 0° to 180°.",
      "map()": "Converts the 0–4095 dial range into 0–180 degrees.",
    },
    code: `#include <Servo.h>

Servo gate;
const int POT = 34;

void setup() {
  gate.attach(13);
  Serial.begin(115200);
}

void loop() {
  int raw = analogRead(POT);
  int angle = map(raw, 0, 4095, 0, 180);
  gate.write(angle);
  Serial.print("Angle: ");
  Serial.println(angle);
  delay(120);
}`,
    parts: [
      { type: "pot", id: "pot1", pin: 34, label: "Dial (GPIO 34)", value: 2048 },
      { type: "servo", id: "sv1", pin: 13, label: "Servo (GPIO 13)" },
    ],
    expected: "Rotate the dial to sweep the servo arm smoothly between 0° and 180°.",
    exercise: "Restrict the gate swing to 30°–150° using map(raw, 0, 4095, 30, 150).",
    reference: guides["servo"],
    q: ["Which map() input range matches ESP32's default 12-bit analogRead()?", "0 to 4095", "0 to 255", "0 to 1023", "ESP32 defaults to 12-bit ADC resolution, producing readings between 0 and 4095."],
  },
  {
    id: 13,
    title: "Non-blocking millis() scheduler",
    heading: "Run two LEDs at different speeds together",
    example: "Fast heartbeat + slow telemetry tick without delay()",
    detail: "millis() lets IoT nodes keep Wi-Fi alive while timing tasks.",
    plain:
      "Calling delay(2000) pauses your loop and makes buttons or network replies feel sluggish. Checking (millis() - last >= interval) runs multiple jobs independently at full responsiveness.",
    keywords: {
      "millis()": "Elapsed milliseconds since boot (unsigned long).",
      "Non-blocking": "Never stalls loop(), keeping buttons and Wi-Fi responsive.",
    },
    code: `const int FAST = 2, SLOW = 25;
unsigned long tFast = 0, tSlow = 0;
int sFast = 0, sSlow = 0;

void setup() {
  pinMode(FAST, OUTPUT);
  pinMode(SLOW, OUTPUT);
  Serial.begin(115200);
}

void loop() {
  unsigned long now = millis();
  if (now - tFast >= 300) {
    tFast = now;
    sFast = !sFast;
    digitalWrite(FAST, sFast);
  }
  if (now - tSlow >= 1200) {
    tSlow = now;
    sSlow = !sSlow;
    digitalWrite(SLOW, sSlow);
    Serial.println("Slow telemetry tick");
  }
  delay(10);
}`,
    parts: [
      { type: "led", id: "l1", pin: 2, color: "blue", label: "Fast (GPIO 2)" },
      { type: "led", id: "l2", pin: 25, color: "green", label: "Slow (GPIO 25)" },
    ],
    expected: "Blue LED blinks fast (300 ms) while Green blinks slowly (1200 ms).",
    exercise: "Add a third Serial log every 3000 ms using a new timestamp variable.",
    reference: ESP("Time API", "api/index.html"),
    q: ["What data type should store millis() timestamps?", "unsigned long", "int", "char", "unsigned long holds up to ~49.7 days of milliseconds, avoiding overflow bugs."],
  },
  {
    id: 14,
    title: "GPIO hardware interrupts",
    heading: "Instant event response on almost any GPIO",
    example: "Interrupt button counter on GPIO 15",
    detail: "Unlike Uno (D2/D3 only), ESP32 supports interrupts on almost all GPIOs!",
    plain:
      "While Arduino Uno limits external interrupts to D2 and D3, the ESP32 supports attachInterrupt() on virtually every input GPIO. Keep Interrupt Service Routines tiny, mark shared variables volatile, and do Serial printing inside loop().",
    keywords: {
      "attachInterrupt()": "Calls an ISR immediately when a GPIO edge occurs.",
      "volatile": "Ensures loop() always reads the newest value changed by an ISR.",
    },
    code: `const int BTN = 15;
volatile int hits = 0;
int shown = -1;

void onEdge() {
  hits++;
}

void setup() {
  pinMode(BTN, INPUT_PULLUP);
  Serial.begin(115200);
  attachInterrupt(digitalPinToInterrupt(BTN), onEdge, FALLING);
  Serial.println("Click GPIO 15 button to trigger interrupt!");
}

void loop() {
  if (hits != shown) {
    shown = hits;
    Serial.print("Interrupt hits: ");
    Serial.println(shown);
  }
  delay(20);
}`,
    parts: [{ type: "button", id: "btn1", pin: 15, color: "yellow", label: "IRQ Button (GPIO 15)" }],
    expected: "Every press fires an interrupt immediately and prints the updated count.",
    exercise: "Reset hits back to 0 when it reaches 10.",
    reference: ESP("GPIO Interrupts", "api/gpio.html"),
    q: ["Why should an ISR update a volatile counter instead of printing long text?", "ISRs must stay ultra-short and never block", "Serial only works on Uno", "volatile increases baud rate", "Short ISRs avoid starving Wi-Fi, timers, and other interrupts on the chip."],
  },
  {
    id: 15,
    title: "Persistent Flash / EEPROM storage",
    heading: "Remember boot count across power resets",
    example: "EEPROM.begin(64) + EEPROM.commit() counter",
    detail: "On ESP32, EEPROM lives in Flash — call EEPROM.commit() to save!",
    plain:
      "ESP32 emulates EEPROM inside Flash memory. Always call EEPROM.begin(size) in setup(), and remember to call EEPROM.commit() after EEPROM.write() or EEPROM.update() so your settings actually survive a reboot or power cut.",
    keywords: {
      "EEPROM.begin(n)": "Allocates n bytes of Flash-backed EEPROM buffer on ESP32.",
      "EEPROM.commit()": "Flushes changes permanently into Flash memory.",
    },
    code: `#include <EEPROM.h>

void setup() {
  Serial.begin(115200);
  EEPROM.begin(64);
  int boots = EEPROM.read(0) + 1;
  if (boots > 250) boots = 1;
  EEPROM.write(0, boots);
  EEPROM.commit();
  Serial.print("Boot count saved in Flash: ");
  Serial.println(boots);
}

void loop() {
  delay(1000);
}`,
    parts: [],
    expected: "Stop and Start the simulator again to see Boot count increment persistently!",
    exercise: "Reset the boot counter back to 0 when it exceeds 10.",
    reference: ESP("EEPROM / Preferences", "api/eeprom.html"),
    q: ["Which extra call is mandatory on ESP32 to persist EEPROM.write() to Flash?", "EEPROM.commit()", "EEPROM.flushPins()", "WiFi.save()", "Without EEPROM.commit(), ESP32 changes remain only in RAM and are lost on reboot."],
  },
  {
    id: 16,
    title: "Deep sleep & timer wake-up",
    heading: "Save battery on remote IoT sensors",
    example: "Report heap, set timer wake-up, enter deep sleep",
    detail: "Battery nodes sleep most of the time and wake briefly to send readings.",
    plain:
      "Wi-Fi draws substantial power when left active continuously. ESP32 deep sleep powers down the CPU and radio down to microamps, waking automatically via esp_sleep_enable_timer_wakeup(microseconds) for periodic sensor readings.",
    keywords: {
      "Deep sleep": "Ultra-low-power mode shutting down CPU and Wi-Fi until wake-up.",
      "Timer wake-up": "Schedules wake-up time in microseconds (1s = 1,000,000 µs).",
    },
    code: `void setup() {
  Serial.begin(115200);
  Serial.println("Awake! Sending quick sensor check...");
  Serial.print("Chip: ");
  Serial.println(ESP.getChipModel());
  delay(500);

  // Wake up after 5 seconds (5,000,000 microseconds)
  esp_sleep_enable_timer_wakeup(5000000);
  esp_deep_sleep_start();
}

void loop() {
  // Never reached during deep sleep
}`,
    parts: [],
    expected: "Prints wake message and calls esp_deep_sleep_start() for 5000 ms.",
    exercise: "Change the sleep timer to 10 seconds (10000000 microseconds).",
    reference: ESP("Deep Sleep", "api/deepsleep.html"),
    q: ["What unit does esp_sleep_enable_timer_wakeup() expect?", "Microseconds", "Seconds", "Minutes", "1 second equals 1,000,000 microseconds (5e6 µs = 5 seconds)."],
  },
  {
    id: 17,
    title: "Connect to Wi-Fi (STA mode)",
    heading: "Join your home or lab Wi-Fi network",
    example: "WiFi.begin() & print local IP and signal strength",
    detail: "Station (STA) mode connects ESP32 to an existing router.",
    plain:
      "In Station (STA) mode, the ESP32 acts just like a laptop joining a router. Call WiFi.mode(WIFI_STA) and WiFi.begin(ssid, password), poll until WiFi.status() == WL_CONNECTED, then read WiFi.localIP() and WiFi.RSSI() (signal dBm).",
    keywords: {
      "WIFI_STA": "Station mode — ESP32 joins an existing Wi-Fi router.",
      "WL_CONNECTED": "Status constant (3) meaning Wi-Fi joined successfully.",
      "RSSI": "Signal strength in dBm (e.g., -54 dBm is strong).",
    },
    code: `#include <WiFi.h>

const char* SSID = "Codnivo-Lab";
const char* PASS = "demo-pass";

void setup() {
  Serial.begin(115200);
  WiFi.mode(WIFI_STA);
  Serial.print("Connecting to ");
  Serial.println(SSID);
  WiFi.begin(SSID, PASS);

  int retries = 0;
  while (WiFi.status() != WL_CONNECTED && retries < 10) {
    retries++;
    Serial.print(".");
    delay(300);
  }
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("Offline. Check the network and restart.");
    return;
  }
  Serial.println("Connected!");
  Serial.print("IP Address: ");
  Serial.println(WiFi.localIP());
  Serial.print("Signal RSSI: ");
  Serial.print(WiFi.RSSI());
  Serial.println(" dBm");
}

void loop() {
  delay(1000);
}`,
    parts: [{ type: "led", id: "wifi_led", pin: 2, color: "blue", label: "Wi-Fi OK (GPIO 2)" }],
    expected: "Connects to Codnivo-Lab and prints IP 192.168.1.42 and RSSI -54 dBm.",
    exercise: "Enable Simulate Wi-Fi outage before Start. Check that the sketch stops waiting after ten attempts. Restore the network and restart.",
    reference: ESP("WiFi STA API", "api/wifi.html"),
    q: ["Which Wi-Fi mode lets the ESP32 connect to your home router?", "WIFI_STA (Station mode)", "WIFI_OFF", "WIFI_SLEEP", "Station (STA) mode lets ESP32 act as a Wi-Fi client on an existing router."],
  },
  {
    id: 18,
    title: "Create a Wi-Fi hotspot (SoftAP)",
    heading: "Host your own local IoT configuration network",
    example: "Broadcast Codnivo-ESP32 access point",
    detail: "SoftAP mode is great for initial Wi-Fi setup when no router is nearby.",
    plain:
      "In Access Point (SoftAP) mode, the ESP32 creates its own Wi-Fi network so your phone or laptop can connect directly to it—usually at IP 192.168.4.1—to configure room sensors or local dashboards without internet.",
    keywords: {
      "WiFi.softAP()": "Starts a Wi-Fi access point hosted directly by the ESP32.",
      "192.168.4.1": "Default gateway IP address for an ESP32 SoftAP network.",
    },
    code: `#include <WiFi.h>

void setup() {
  Serial.begin(115200);
  WiFi.mode(WIFI_AP);
  WiFi.softAP("Codnivo-ESP32", "12345678");
  Serial.println("Access Point Started!");
  Serial.print("Connect phone to: Codnivo-ESP32");
  Serial.println();
  Serial.print("Open browser at http://");
  Serial.println(WiFi.softAPIP());
}

void loop() {
  delay(1000);
}`,
    parts: [],
    expected: "Prints Access Point Started! and SoftAP IP http://192.168.4.1.",
    exercise: "Change the SoftAP name to your own room sensor name.",
    reference: ESP("WiFi SoftAP API", "api/wifi.html"),
    q: ["What is the default IP address of an ESP32 SoftAP network?", "192.168.4.1", "8.8.8.8", "127.0.0.1", "Espressif configures the SoftAP DHCP server with default IP 192.168.4.1."],
  },
  {
    id: 19,
    title: "Capstone · ESP32 Smart IoT Hub",
    heading: "Sensors, controls, display & Wi-Fi JSON telemetry",
    example: "Complete connected room monitoring station",
    detail: "Unites DHT22, mode button, dial, RGB LED, LCD1602 and Wi-Fi telemetry.",
    plain:
      "Your ESP32 capstone builds a realistic IoT hub: it connects over Wi-Fi, reads DHT22 climate data on GPIO 4 plus a target threshold dial on GPIO 34, updates the I2C LCD (GPIO 21/22), sets an RGB status color (GPIO 25/26/27), toggles Auto/Manual mode via GPIO 15, and streams JSON telemetry over Serial.",
    keywords: {
      "IoT Hub": "Combines sensing, local display/control, and networked telemetry.",
      "Target threshold": "Adjustable limit set live from the GPIO 34 potentiometer.",
    },
    code: `#include <WiFi.h>
#include <DHT.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>

#define DHTPIN 4
#define DHTTYPE DHT22
DHT dht(DHTPIN, DHTTYPE);
LiquidCrystal_I2C lcd(0x27, 16, 2);

const int BTN = 15, POT = 34;
const int R = 25, G = 26, B = 27;
int mode = 0, lastBtn = HIGH;

void setRgb(int r, int g, int b) {
  ledcWrite(R, r);
  ledcWrite(G, g);
  ledcWrite(B, b);
}

void setup() {
  Serial.begin(115200);
  pinMode(BTN, INPUT_PULLUP);
  ledcAttach(R, 5000, 8);
  ledcAttach(G, 5000, 8);
  ledcAttach(B, 5000, 8);
  dht.begin();
  lcd.init();
  lcd.backlight();
  WiFi.begin("Codnivo-IoT", "demo-pass");
  Serial.print("WiFi IP: ");
  Serial.println(WiFi.localIP());
}

void loop() {
  int b = digitalRead(BTN);
  if (lastBtn == HIGH && b == LOW) {
    mode = !mode;
    delay(40);
  }
  lastBtn = b;

  float t = dht.readTemperature();
  float h = dht.readHumidity();
  int limit = map(analogRead(POT), 0, 4095, 18, 40);
  int alert = (t >= limit);

  lcd.setCursor(0, 0);
  lcd.print("T:"); lcd.print(t);
  lcd.print("C Lim:"); lcd.print(limit); lcd.print("  ");
  lcd.setCursor(0, 1);
  lcd.print(alert ? "ALERT: WARM!    " : mode ? "MODE: AUTO OK   " : "MODE: MONITOR   ");

  if (alert) setRgb(255, 40, 40);
  else if (mode) setRgb(40, 220, 255);
  else setRgb(30, 220, 120);

  Serial.print("{\\"t\\":"); Serial.print(t);
  Serial.print(",\\"h\\":"); Serial.print(h);
  Serial.print(",\\"limit\\":"); Serial.print(limit);
  Serial.print(",\\"alert\\":"); Serial.print(alert);
  Serial.println("}");
  delay(500);
}`,
    parts: [
      { type: "dht22", id: "dht1", pin: 4, label: "DHT22 (GPIO 4)", temp: 27, humidity: 54 },
      { type: "pot", id: "pot1", pin: 34, label: "Alert Limit (GPIO 34)", value: 2200 },
      { type: "button", id: "btn1", pin: 15, color: "green", label: "Mode (GPIO 15)" },
      { type: "rgb", id: "rgb1", pins: [25, 26, 27], label: "Status RGB (25,26,27)" },
      { type: "lcd", id: "lcd1", label: "LCD1602 (21/22)" },
    ],
    expected: "Adjust DHT22 temp above the dial limit to trigger ALERT: WARM! and red RGB status.",
    exercise: "Add a buzzer on GPIO 18 that chirps when alert == 1.",
    reference: ESP("ESP32 Arduino Docs", ""),
    q: ["What happens on the LCD and RGB LED when temperature meets or exceeds the dial limit?", "LCD shows ALERT: WARM! and RGB turns red", "Wi-Fi disconnects", "The ESP32 enters deep sleep", "Crossing the user-set limit triggers the red alert RGB color and updates row 2 to ALERT: WARM!."],
  },
  {
    id: 20,
    title: "SSD1306 OLED & BME280 (I²C)",
    heading: "Compact 3.3V weather telemetry display",
    example: "Share GPIO 21 (SDA) and GPIO 22 (SCL) across OLED & BME280",
    detail: "Read temperature, humidity, and pressure from 0x76 and render on 0x3C.",
    plain:
      "ESP32's default I²C pins are GPIO 21 (SDA) and GPIO 22 (SCL) — both natively 3.3V, matching modern OLED and BME280 modules directly with zero level shifters needed. One bus carries live atmospheric telemetry straight to your screen.",
    keywords: {
      "GPIO 21 / 22": "Default hardware I²C SDA (21) and SCL (22) pins on ESP32 DevKit V1.",
      "0x76 / 0x3C": "Non-conflicting 7-bit I²C addresses for BME280 and SSD1306.",
      "Wire.begin()": "Starts the I²C bus on GPIO 21/22.",
    },
    code: `#include <Wire.h>
#include <Adafruit_SSD1306.h>
#include <Adafruit_BME280.h>
Adafruit_SSD1306 oled(128, 64);
Adafruit_BME280 bme;

void setup() {
  Wire.begin();
  oled.begin();
  bme.begin(0x76);
  Serial.begin(115200);
  Serial.println("ESP32 I2C OLED + BME280 Ready");
}

void loop() {
  float t = bme.readTemperature();
  float h = bme.readHumidity();
  float p = bme.readPressure() / 100.0;
  oled.clearDisplay();
  oled.setCursor(0, 0);
  oled.println("ESP32 Weather");
  oled.print("T: "); oled.print(t); oled.println(" C");
  oled.print("H: "); oled.print(h); oled.println(" %");
  oled.print("P: "); oled.print(p); oled.println(" hPa");
  oled.display();
  delay(1000);
}`,
    parts: [
      { type: "oled", id: "oled1", label: "SSD1306 OLED (21/22)" },
      { type: "bme280", id: "bme1", label: "BME280 (0x76)", temp: 25, humidity: 50, pressure: 1012 },
    ],
    expected: "OLED displays live temperature, humidity, and pressure from BME280.",
    exercise: "Add Serial.println(t) to mirror temperature over USB at 115200 baud.",
    reference: ESP("I2C API", "api/i2c.html"),
    q: ["Which pins are the default I²C SDA and SCL on ESP32 DevKit V1?", "GPIO 21 (SDA) and GPIO 22 (SCL)", "GPIO 34 and GPIO 35", "A4 and A5", "ESP32 maps default Wire I²C to GPIO 21 (SDA) and GPIO 22 (SCL)."],
  },
  {
    id: 21,
    title: "ILI9341 SPI TFT LCD",
    heading: "VSPI full-color dashboard panel",
    example: "MOSI 23, SCK 18, CS 5, DC 16, RST 17",
    detail: "Render color UI panels on a 320×240 ILI9341 TFT using ESP32 VSPI.",
    plain:
      "ESP32's VSPI bus routes MOSI to GPIO 23, MISO to GPIO 19, SCK to GPIO 18, and CS to GPIO 5. Combined with DC (16) and RST (17), you can drive a vivid 320×240 color display fast enough for live sensor gauges.",
    keywords: {
      VSPI: "Default high-speed SPI peripheral on ESP32 (23/19/18/5).",
      "12-bit LDR": "Reads light intensity from 0 to 4095 on GPIO 34.",
      "tft.fillRect()": "Redraws only the dynamic value area to avoid screen flicker.",
    },
    code: `#include <SPI.h>
#include <Adafruit_ILI9341.h>
Adafruit_ILI9341 tft(5, 16, 17);

void setup() {
  analogReadResolution(12);
  SPI.begin();
  tft.begin();
  tft.fillScreen(0x001F);
  tft.setCursor(16, 24);
  tft.println("ESP32 VSPI TFT");
  tft.setCursor(16, 60);
  tft.println("320x240 Color Panel");
  Serial.begin(115200);
}

void loop() {
  int light = analogRead(34);
  tft.fillRect(16, 110, 280, 44, 0x03EF);
  tft.setCursor(26, 124);
  tft.print("LDR 12-bit: ");
  tft.println(light);
  delay(250);
}`,
    parts: [
      { type: "tft", id: "tft1", label: "ILI9341 TFT LCD", csPin: 5, dcPin: 16, rstPin: 17 },
      { type: "ldr", id: "ldr1", pin: 34, label: "LDR Sensor (GPIO 34)", value: 2400 },
    ],
    expected: "TFT renders the ESP32 header and live 12-bit LDR value bar.",
    exercise: "Switch fillScreen to 0x0000 (black) for a dark instrument panel.",
    reference: ESP("SPI API", "api/spi.html"),
    q: ["What are the default VSPI MOSI and SCK pins on ESP32 DevKit V1?", "GPIO 23 (MOSI) and GPIO 18 (SCK)", "GPIO 21 and GPIO 22", "GPIO 11 and GPIO 13", "ESP32 VSPI defaults to MOSI=23, MISO=19, SCK=18, and CS=5."],
  },
  {
    id: 22,
    title: "WS2812B NeoPixel & PIR Relay",
    heading: "Smart motion-reactive room lighting",
    example: "Trigger addressable strip and relay on motion",
    detail: "Combine a PIR detector (GPIO 15), WS2812B strip (GPIO 25), and relay (GPIO 26).",
    plain:
      "Smart lighting controllers combine motion detection with expressive LED strips and relay switching. Notice how PIR uses INPUT on GPIO 15 while NeoPixels and the relay sit on safe output pins GPIO 25 and 26 — keeping input-only pins free for sensors.",
    keywords: {
      "PIR + Relay": "Turn real AC/DC loads on when occupancy is detected.",
      "WS2812B": "Addressable RGB strip driven smoothly from a single safe GPIO.",
      "GPIO 25 / 26": "General-purpose ESP32 output pins with no boot-strapping quirks.",
    },
    code: `#include <Adafruit_NeoPixel.h>
Adafruit_NeoPixel strip(8, 25);
const int PIR = 15;
const int RELAY = 26;

void setup() {
  pinMode(PIR, INPUT);
  pinMode(RELAY, OUTPUT);
  strip.begin();
  Serial.begin(115200);
}

void loop() {
  int motion = digitalRead(PIR);
  digitalWrite(RELAY, motion);
  strip.clear();
  for (int i = 0; i < 8; i++) {
    if (motion) strip.setPixelColor(i, 0, 210, 180);
    else strip.setPixelColor(i, 12, 18, 35);
  }
  strip.show();
  Serial.println(motion ? "Motion: Relay + Strip ON" : "Idle: Dim standby");
  delay(250);
}`,
    parts: [
      { type: "pir", id: "pir1", pin: 15, label: "PIR Motion (GPIO 15)" },
      { type: "relay", id: "rel1", pin: 26, label: "Relay (GPIO 26)" },
      { type: "neopixel", id: "np1", pin: 25, label: "NeoPixel (GPIO 25)" },
    ],
    expected: "Trigger PIR motion to energize the relay and light the 8-LED strip teal.",
    exercise: "Use red pixels (255, 60, 40) when motion is active.",
    reference: ESP("GPIO API", "api/gpio.html"),
    q: ["Why avoid placing the NeoPixel or relay output on GPIO 34–39?", "GPIO 34–39 are input-only pins", "They only run at 5V", "They disable Wi-Fi permanently", "On ESP32, GPIO 34, 35, 36, and 39 lack output drivers and cannot drive LEDs or relays."],
  },
  {
    id: 23,
    title: "BLE Advertising & Telemetry",
    heading: "Low-power Bluetooth broadcasting basics",
    example: "Broadcast service UUID & DHT22 reading packet",
    detail: "Structure a compact BLE GATT telemetry advertisement for phones.",
    plain:
      "Bluetooth Low Energy (BLE) lets phones read ESP32 sensor data directly without a Wi-Fi router or heavy power drain. A peripheral advertises a Service UUID and publishes values in Characteristics (read/notify) using tiny byte payloads (under 31 bytes per advertisement).",
    keywords: {
      "GATT Service": "Groups related BLE Characteristics under a 128-bit or 16-bit UUID.",
      Characteristic: "Individual readable/notifiable data slot (e.g., Temperature).",
      "BLE Advertising": "Periodic radio beacon announcing device name and service UUID.",
    },
    code: `#include <DHT.h>
DHT dht(4, DHT22);
const char* DEVICE = "Codnivo-ESP32-BLE";
const char* SVC_UUID = "0x181A"; // Environmental Sensing

void setup() {
  Serial.begin(115200);
  dht.begin();
  Serial.print("BLE Advertising as: ");
  Serial.println(DEVICE);
  Serial.print("Service UUID: ");
  Serial.println(SVC_UUID);
}

void loop() {
  float t = dht.readTemperature();
  float h = dht.readHumidity();
  Serial.print("[BLE Notify 0x2A6E] Temp=");
  Serial.print(t);
  Serial.print("C | [0x2A6F] Hum=");
  Serial.print(h);
  Serial.println("%");
  delay(1200);
}`,
    parts: [
      { type: "dht22", id: "dht1", pin: 4, label: "DHT22 (GPIO 4)", temp: 24, humidity: 56 },
    ],
    expected: "Serial displays BLE Environmental Sensing UUID (0x181A) and Notify payloads.",
    exercise: "Check Bluetooth SIG docs for the Battery Service UUID (0x180F).",
    reference: ESP("BLE Library", "api/ble.html"),
    q: ["What standard 16-bit BLE Service UUID represents Environmental Sensing?", "0x181A", "0x00FF", "0x2700", "Bluetooth SIG reserves 0x181A for Environmental Sensing, 0x2A6E for Temperature, and 0x2A6F for Humidity."],
  },
  {
    id: 24,
    title: "HTTP / MQTT JSON Telemetry",
    heading: "Ship structured sensor data to dashboards",
    example: "Publish MQTT-style topic + JSON payload over Wi-Fi",
    detail: "Connect with WiFi.begin() and format clean JSON telemetry frames.",
    plain:
      "Real IoT fleets decouple sensors from web apps with MQTT topics (like codnivo/node1/telemetry) or HTTP POST JSON requests. Keeping keys short, units explicit, and reconnect logic non-blocking keeps memory stable on long-running ESP32 nodes.",
    keywords: {
      MQTT: "Lightweight publish/subscribe broker protocol designed for IoT devices.",
      "JSON payload": "Structured key-value text easily parsed by web and mobile dashboards.",
      "Topic hierarchy": "Slash-separated routing path like codnivo/lab1/env.",
    },
    code: `#include <WiFi.h>
#include <DHT.h>
DHT dht(4, DHT22);
int seq = 0;

void setup() {
  Serial.begin(115200);
  dht.begin();
  WiFi.begin("Codnivo-IoT", "demo-pass");
  Serial.print("Connected IP: ");
  Serial.println(WiFi.localIP());
}

void loop() {
  seq++;
  float t = dht.readTemperature();
  float h = dht.readHumidity();
  Serial.print("PUB codnivo/esp32/telemetry ");
  Serial.print("{\\"seq\\":"); Serial.print(seq);
  Serial.print(",\\"temp\\":"); Serial.print(t);
  Serial.print(",\\"rh\\":"); Serial.print(h);
  Serial.println("}");
  delay(1000);
}`,
    parts: [
      { type: "dht22", id: "dht1", pin: 4, label: "DHT22 (GPIO 4)", temp: 26, humidity: 48 },
    ],
    expected: "Wi-Fi connects and publishes sequential JSON payloads every second.",
    exercise: "Add a WiFi.RSSI() or chip uptime field (millis() / 1000) to the JSON frame.",
    reference: ESP("Wi-Fi API", "api/wifi.html"),
    q: ["Why is MQTT preferred over polling HTTP for battery-powered ESP32 sensors?", "Lightweight pub/sub header overhead and instant push delivery", "MQTT bypasses Wi-Fi encryption", "MQTT only works on Arduino Uno", "MQTT uses tiny binary packets over persistent TCP connections, saving RAM, bandwidth, and battery."],
  },
  {
    id: 25,
    title: "Dual-Core FreeRTOS Tasks",
    heading: "Split UI & sensor work across Core 0 and Core 1",
    example: "Heartbeat scheduler pattern mirroring xTaskCreatePinnedToCore",
    detail: "Learn how ESP-IDF schedules Wi-Fi on Core 0 and Arduino loop() on Core 1.",
    plain:
      "Because ESP32 has two 240 MHz cores running FreeRTOS, Espressif reserves Core 0 for Wi-Fi/BLE radio tasks while your Arduino loop() runs on Core 1. Using non-blocking millis() slices or pinned tasks (xTaskCreatePinnedToCore) keeps blinking, buttons, and networking responsive simultaneously.",
    keywords: {
      FreeRTOS: "Real-time operating system built into ESP32 Arduino Core.",
      "Core 0 vs Core 1": "Core 0 services Wi-Fi/BLE stacks; Core 1 runs Arduino setup()/loop().",
      "xTaskCreatePinnedToCore": "Espressif API that launches an independent task on a chosen CPU core.",
    },
    code: `const int LED = 2;
unsigned long lastCore0 = 0, lastCore1 = 0;
int ledState = LOW;
int netBeats = 0;

void core0Telemetry() {
  netBeats++;
  Serial.print("[Core 0 · WiFi Task] beat #");
  Serial.println(netBeats);
}

void core1Blink() {
  ledState = !ledState;
  digitalWrite(LED, ledState);
  Serial.print("[Core 1 · Loop Task] LED=");
  Serial.println(ledState ? "ON" : "OFF");
}

void setup() {
  pinMode(LED, OUTPUT);
  Serial.begin(115200);
  Serial.println("Dual-Core FreeRTOS Scheduler Demo");
}

void loop() {
  unsigned long now = millis();
  if (now - lastCore1 >= 400) {
    lastCore1 = now;
    core1Blink();
  }
  if (now - lastCore0 >= 1000) {
    lastCore0 = now;
    core0Telemetry();
  }
}`,
    parts: [{ type: "led", id: "led1", pin: 2, color: "blue", label: "Core 1 LED (GPIO 2)" }],
    expected: "Core 1 toggles GPIO 2 every 400 ms while Core 0 logs telemetry beats every 1000 ms.",
    exercise: "Shorten the Core 0 telemetry interval to 600 ms without slowing down the LED blink.",
    reference: ESP("FreeRTOS", "tutorials/preferences.html"),
    q: ["By default, which CPU core runs Arduino setup() and loop() on an ESP32?", "Core 1 (while Wi-Fi/BLE uses Core 0)", "Core 3", "It only has one core", "ESP32 pins the Arduino sketch to Core 1 so the wireless stacks stay smooth on Core 0."],
  },
];

export const esp32Modules = esp32ModuleDefs.map((m, idx) => ({
  ...m,
  index: idx,
  items: m.ids.map((id) => esp32Lessons[id]),
}));

export function buildEsp32CircuitDiagram(lesson) {
  return circuit("esp32", lesson);
}
