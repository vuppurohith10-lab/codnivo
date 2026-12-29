import { circuit } from "../../simulators/hardware/circuit.js";
import {guides} from "../../simulators/hardware/component-guides.js";
// Verified Beginner-to-Advanced Raspberry Pi Pico (RP2040) Curriculum
// Dual-Core ARM Cortex-M0+ • 133 MHz • 3.3V Logic • 264 KB SRAM • 2 MB Flash
// References: Official Raspberry Pi Docs (raspberrypi.com), arduino-pico (Earle Philhower),

const PICO = (label, path = "") => [
  "arduino-pico Docs · " + label,
  "https://arduino-pico.readthedocs.io/en/latest/" + path,
];
const RPI = (label, path = "microcontrollers/") => [
  "Raspberry Pi Docs · " + label,
  "https://www.raspberrypi.com/documentation/" + path,
];

export const picoStages = [
  [
    "Pi Pico basics",
    "Meet the dual-core RP2040 microcontroller and blink GP25.",
  ],
  ["GPIO & buttons", "Switch external LEDs and detect a button press."],
  [
    "12-bit ADC & PWM",
    "Read GP26–GP28 analog voltages, die temperature, and fade LEDs.",
  ],
  [
    "Displays & sensors",
    "Wire LCD1602 (GP4/GP5), piezo buzzer, DHT22, HC-SR04 & servo.",
  ],
  [
    "Interrupts & systems",
    "Use millis(), IRQ pins, Flash EEPROM, Serial CLI & state machines.",
  ],
  [
    "RP2040 Capstone",
    "Build a Smart Desk Monitor combining sensors, controls and display.",
  ],
];

export const picoModuleDefs = [
  {
    name: "Pico essentials",
    goal: "Explore the RP2040 specs, 3.3V pins, and onboard GP25 LED.",
    stage: 0,
    ids: [0, 1],
  },
  {
    name: "GPIO & buttons",
    goal: "Drive external LEDs and read INPUT_PULLUP switches.",
    stage: 1,
    ids: [2, 3],
  },
  {
    name: "12-bit ADC & temp",
    goal: "Read a dial from 0 to 4095 and measure the chip temperature.",
    stage: 2,
    ids: [4, 5],
  },
  {
    name: "PWM & RGB mixing",
    goal: "Use RP2040 hardware PWM to dim LEDs and blend RGB colors.",
    stage: 2,
    ids: [6, 7],
  },
  {
    name: "I2C LCD & sound",
    goal: "Print live data on LCD1602 (GP4/GP5) and generate buzzer tones.",
    stage: 3,
    ids: [8, 9],
  },
  {
    name: "Sensors & servo",
    goal: "Read DHT22, measure HC-SR04 distance and position a servo.",
    stage: 3,
    ids: [10, 11, 12],
  },
  {
    name: "Timing & interrupts",
    goal: "Schedule tasks with millis() and react instantly via IRQ.",
    stage: 4,
    ids: [13, 14],
  },
  {
    name: "Flash & low-level",
    goal: "Save boot counts to Flash EEPROM and use bitwise patterns.",
    stage: 4,
    ids: [15, 16],
  },
  {
    name: "Serial & state machine",
    goal: "Build a Serial command controller and crossing state machine.",
    stage: 4,
    ids: [17, 18],
  },
  {
    name: "Capstone desk monitor",
    goal: "Combine DHT22, chip temp, dial, button, RGB and LCD.",
    stage: 5,
    ids: [19],
  },
  {
    name: "OLED, TFT LCD & NeoPixels",
    goal: "Share I²C GP4/GP5 and SPI0 GP16–GP21 across SSD1306, BME280, ILI9341, MAX7219, and WS2812B.",
    stage: 5,
    ids: [20, 21, 22],
  },
  {
    name: "RP2040 Multicore & PIO",
    goal: "Split work across dual Cortex-M0+ cores and explore deterministic PIO state machines.",
    stage: 5,
    ids: [23, 24],
  },
];

export const picoLessons = [
  {
    id: 0,
    title: "Meet the Raspberry Pi Pico",
    heading: "Dual-core RP2040 microcontroller essentials",
    example: "Check the clock and free memory",
    detail:
      "Click Start below. Read the clock speed and memory in the Serial Monitor. The simulator uses sample values.",
    plain:
      "A Pico is a tiny computer that can read a sensor and control a light. These labs use the original non-wireless Pico. Its RP2040 chip has two cores and 264 KB of working memory. The board stores programs in 2 MB of flash. The 26 general-purpose pins are GP0–GP22 and GP26–GP28. A sketch runs setup() once, then repeats loop().",
    keywords: {
      RP2040: "Raspberry Pi's dual-core ARM Cortex-M0+ microcontroller chip.",
      "3.3V Logic":
        "Pico GPIOs run strictly at 3.3V — never connect 5V directly.",
      "rp2040.getFreeHeap()":
        "Reports the number of free bytes for dynamic allocation.",
    },
    code: `// Raspberry Pi Pico (RP2040) - Essentials
void setup() {
  Serial.begin(115200);
  Serial.println("=== Raspberry Pi Pico Ready ===");
  Serial.print("CPU MHz: ");
  Serial.println(rp2040.f_cpu() / 1000000);
  Serial.print("Free Heap (bytes): ");
  Serial.println(rp2040.getFreeHeap());
}

void loop() {
  delay(2000);
}`,
    parts: [],
    expected:
      "=== Raspberry Pi Pico Ready ===\nCPU MHz: 133\nFree Heap (bytes): 238592",
    exercise: "Add a custom welcome banner printing your project name.",
    reference: RPI("RP2040 & Pico", "microcontrollers/pico-series.html"),
    q: [
      "Which microcontroller chip powers the original Raspberry Pi Pico?",
      "RP2040",
      "ATmega328P",
      "ESP32-WROOM",
      "The original Pi Pico uses Raspberry Pi's dual-core ARM Cortex-M0+ RP2040 chip.",
    ],
  },
  {
    id: 1,
    title: "Blink the onboard LED (GP25)",
    heading: "First hardware output on Pi Pico",
    example: "Toggle built-in green LED on GP25",
    detail: "LED_BUILTIN maps to GP25 on the standard Raspberry Pi Pico.",
    plain:
      "The green light on the original Pico connects to GP25. The name LED_BUILTIN stands for this pin. Set it to OUTPUT so the Pico can control it. HIGH turns the light on and LOW turns it off. Two waits of 500 milliseconds make one full blink every second.",
    keywords: {
      GP25: "Digital pin connected to the onboard green LED on standard Pi Pico.",
      LED_BUILTIN: "Built-in constant equal to 25 on non-W Raspberry Pi Pico.",
    },
    code: `const int LED = LED_BUILTIN; // GP25 on the original Pico

void setup() {
  pinMode(LED, OUTPUT);
  Serial.begin(115200);
  Serial.println("Blinking GP25...");
}

void loop() {
  digitalWrite(LED, HIGH);
  Serial.println("LED ON (3.3V)");
  delay(500);
  digitalWrite(LED, LOW);
  Serial.println("LED OFF (0V)");
  delay(500);
}`,
    parts: [
      {
        type: "led",
        id: "led1",
        pin: 25,
        color: "green",
        label: "Onboard LED (GP25)",
      },
    ],
    expected: "Green GP25 LED blinks ON/OFF every 500 ms.",
    exercise:
      "Create a quick double-blink pattern followed by a 1000 ms pause.",
    reference: PICO("Digital I/O", "digital.html"),
    q: [
      "Which GPIO pin controls the onboard green LED on a standard Pi Pico?",
      "GP25",
      "GP2",
      "Pin 13",
      "Standard Raspberry Pi Pico connects its green LED to GP25 (Uno uses 13, ESP32 uses 2).",
    ],
  },
  {
    id: 2,
    title: "External LEDs on GP14 & GP15",
    heading: "Control multiple 3.3V outputs",
    example: "Alternating traffic indicator LEDs",
    detail:
      "Use 220–330 Ω series resistors on external LEDs wired to 3.3V GPIOs.",
    plain:
      "A door indicator can show green for open and red for closed. Use GP14 for the green LED and GP15 for the red one. Wire each pin through its own 330 Ω resistor to the long leg of an LED. Connect the short leg to ground. The resistor limits the current.",
    keywords: {
      "GP14 / GP15":
        "Convenient general-purpose pins near the bottom-left edge.",
      "Current limit":
        "Use a 220–330 Ω resistor to protect both the LED and RP2040 pin.",
    },
    code: `const int GREEN = 14;
const int RED = 15;

void setup() {
  pinMode(GREEN, OUTPUT);
  pinMode(RED, OUTPUT);
  Serial.begin(115200);
}

void loop() {
  digitalWrite(GREEN, HIGH);
  digitalWrite(RED, LOW);
  Serial.println("GREEN (GP14) ON");
  delay(650);
  digitalWrite(GREEN, LOW);
  digitalWrite(RED, HIGH);
  Serial.println("RED (GP15) ON");
  delay(650);
}`,
    parts: [
      {
        type: "led",
        id: "lg",
        pin: 14,
        color: "green",
        label: "Green LED (GP14)",
      },
      { type: "led", id: "lr", pin: 15, color: "red", label: "Red LED (GP15)" },
    ],
    expected: "Green (GP14) and Red (GP15) take turns lighting every 650 ms.",
    exercise:
      "Make green stay on for two seconds and red for one second. Change the two delay values and run the sketch again.",
    reference: guides["pi-pico"],
    q: [
      "What voltage does digitalWrite(14, HIGH) output on a Raspberry Pi Pico?",
      "3.3V",
      "5V",
      "9V",
      "RP2040 GPIOs operate strictly at 3.3V logic.",
    ],
  },
  {
    id: 3,
    title: "Pushbutton with INPUT_PULLUP",
    heading: "Reliable edge-triggered toggling",
    example: "Button on GP16 flips LED on GP15",
    detail:
      "Wire the button between GP16 and GND with no external resistor needed.",
    plain:
      "Calling pinMode(16, INPUT_PULLUP) activates the RP2040's internal pull-up resistor so GP16 reads HIGH when idle and LOW when pressed. Detecting the HIGH → LOW transition flips your LED cleanly once per click.",
    keywords: {
      INPUT_PULLUP:
        "Internal resistor pulling an unpressed button pin to 3.3V (HIGH).",
      "Falling edge": "The moment a button drops from HIGH to LOW on press.",
    },
    code: `const int BTN = 16;
const int LED = 15;
int lastBtn = HIGH;
int ledOn = LOW;

void setup() {
  pinMode(BTN, INPUT_PULLUP);
  pinMode(LED, OUTPUT);
  Serial.begin(115200);
  Serial.println("Press GP16 button to toggle GP15 LED.");
}

void loop() {
  int now = digitalRead(BTN);
  if (lastBtn == HIGH && now == LOW) {
    ledOn = !ledOn;
    digitalWrite(LED, ledOn);
    Serial.println(ledOn ? "LED ON" : "LED OFF");
    delay(40);
  }
  lastBtn = now;
  delay(20);
}`,
    parts: [
      {
        type: "button",
        id: "btn1",
        pin: 16,
        color: "blue",
        label: "Button (GP16)",
      },
      { type: "led", id: "led1", pin: 15, color: "red", label: "LED (GP15)" },
    ],
    expected: "Each press of GP16 toggles the red LED cleanly.",
    exercise: "Print the total click count beside LED ON / LED OFF.",
    reference: PICO("Digital I/O", "digital.html"),
    q: [
      "Why do we check (lastBtn == HIGH && now == LOW) instead of just (now == LOW)?",
      "So one press toggles the LED once instead of repeating rapidly",
      "To make the Pico run faster",
      "Because GP16 cannot read HIGH",
      "Edge detection reacts only at the start of each press.",
    ],
  },
  {
    id: 4,
    title: "12-bit ADC analog reading (GP26)",
    heading: "Measure 0–3.3V across 4096 steps",
    example: "Potentiometer on A0 / GP26",
    detail:
      "Pi Pico has three user-accessible ADC pins: GP26 (A0), GP27 (A1), GP28 (A2).",
    plain:
      "Think of a volume knob. As you turn it, the voltage on GP26 changes. The analog-to-digital converter (ADC) measures that voltage. With analogReadResolution(12), 0 V gives about 0 and 3.3 V gives about 4095. Turn the knob halfway and look for a reading near 2048.",
    keywords: {
      "GP26 / GP27 / GP28":
        "The three user analog input pins (A0, A1, A2) on Pi Pico.",
      "12-bit ADC": "Converts 0–3.3V into integers from 0 to 4095.",
    },
    code: `const int POT = 26; // A0 / ADC0

void setup() {
  Serial.begin(115200);
  analogReadResolution(12);
}

void loop() {
  int raw = analogRead(POT);
  float volts = (raw / 4095.0) * 3.3;
  Serial.print("Raw: ");
  Serial.print(raw);
  Serial.print(" / 4095 | ");
  Serial.print(volts);
  Serial.println(" V");
  delay(400);
}`,
    parts: [
      {
        type: "pot",
        id: "pot1",
        pin: 26,
        label: "Dial A0 (GP26)",
        value: 2048,
      },
    ],
    expected:
      "Slide the dial to watch raw values move 0–4095 and voltage track 0–3.3V.",
    exercise:
      "Print the dial percentage (0–100%) using map(raw, 0, 4095, 0, 100).",
    reference: PICO("Analog I/O", "analog.html"),
    q: [
      "How many user-exposed ADC pins does a Raspberry Pi Pico provide?",
      "3 (GP26, GP27, GP28)",
      "6 (A0–A5)",
      "14 (GP0–GP13)",
      "Three pins—GP26 (A0), GP27 (A1), and GP28 (A2)—connect to the external ADC channels.",
    ],
  },
  {
    id: 5,
    title: "Built-in RP2040 temperature sensor",
    heading: "Read chip temperature without external parts",
    example: "Live internal die temperature via analogReadTemp()",
    detail: "The thermometer inside the RP2040 uses ADC channel 4.",
    plain:
      "The Pico can measure how warm its own chip is. Call analogReadTemp() to get an estimate in degrees Celsius. The chip can get warmer than the room as it works. Use a separate sensor like the DHT22 to measure room temperature.",
    keywords: {
      "analogReadTemp()":
        "Returns the RP2040 internal silicon temperature in °C.",
      ADC4: "Internal analog channel dedicated to the on-chip thermometer.",
    },
    code: `void setup() {
  Serial.begin(115200);
  Serial.println("Reading RP2040 on-chip temperature...");
}

void loop() {
  float c = analogReadTemp();
  float f = (c * 9.0 / 5.0) + 32.0;
  Serial.print("Chip Temp: ");
  Serial.print(c);
  Serial.print(" C  (");
  Serial.print(f);
  Serial.println(" F)");
  delay(800);
}`,
    parts: [],
    expected:
      "Prints the simulated RP2040 die temperature in both Celsius and Fahrenheit.",
    exercise:
      "Print a warning when the chip is warmer than 25 °C. Change the limit to 35 °C and run it again.",
    reference: PICO("analogReadTemp()", "analog.html"),
    q: [
      "Which function reads the RP2040's built-in internal temperature sensor?",
      "analogReadTemp()",
      "digitalTemp()",
      "tempBegin()",
      "arduino-pico provides analogReadTemp() to sample internal ADC channel 4 in °C.",
    ],
  },
  {
    id: 6,
    title: "Hardware PWM dimming",
    heading: "Every Pico GPIO supports PWM!",
    example: "Smoothly breathe an LED on GP15",
    detail:
      "Call analogWriteRange(255) and analogWrite(pin, duty) on any GPIO.",
    plain:
      "A night light can fade up slowly. PWM switches an LED on and off faster than your eyes can follow. The longer it stays on in each cycle, the brighter it looks. With a range of 255, write 0 for off, 128 for about half the time on and 255 for fully on. Every exposed Pico GPIO supports PWM.",
    keywords: {
      "PWM slices":
        "8 independent hardware PWM generators spanning every Pico GPIO.",
      "analogWriteRange()":
        "Sets the maximum duty cycle value (e.g., 255 for 8-bit).",
    },
    code: `const int LED = 15;

void setup() {
  pinMode(LED, OUTPUT);
  analogWriteRange(255);
  Serial.begin(115200);
}

void loop() {
  for (int b = 0; b <= 255; b += 15) {
    analogWrite(LED, b);
    delay(45);
  }
  for (int b = 255; b >= 0; b -= 15) {
    analogWrite(LED, b);
    delay(45);
  }
}`,
    parts: [
      {
        type: "led",
        id: "led1",
        pin: 15,
        color: "yellow",
        label: "PWM LED (GP15)",
      },
    ],
    expected: "Yellow LED breathes smoothly from dark to full brightness.",
    exercise: "Try analogWriteRange(1023) and adjust the loop accordingly.",
    reference: PICO("Analog PWM", "analog.html"),
    q: [
      "How does Pi Pico's PWM pin availability compare to Arduino Uno R3?",
      "Every user GPIO on Pico supports PWM",
      "Pico has only 2 PWM pins",
      "Pico has no hardware PWM",
      "RP2040 routes hardware PWM slices to every exposed GPIO pin.",
    ],
  },
  {
    id: 7,
    title: "RGB LED color mixing",
    heading: "Blend status colors on GP11, GP12 & GP13",
    example: "Cycle emerald, sky blue, amber & magenta",
    detail:
      "Watch the red, green and blue channels change as each color appears.",
    plain:
      "An RGB LED integrates red, green, and blue emitters in one package. Using analogWrite() on GP11, GP12, and GP13, you can mix smooth status colors—like emerald for OK, cyan for active, and red for alerts.",
    keywords: {
      "RGB mixing":
        "Varying R, G, and B brightness from 0 to 255 creates custom colors.",
      "Common cathode": "Common leg wired to GND so 255 is full brightness.",
    },
    code: `const int R = 11, G = 12, B = 13;

void showColor(int r, int g, int b) {
  analogWrite(R, r);
  analogWrite(G, g);
  analogWrite(B, b);
}

void setup() {
  pinMode(R, OUTPUT);
  pinMode(G, OUTPUT);
  pinMode(B, OUTPUT);
  Serial.begin(115200);
}

void loop() {
  showColor(0, 220, 140); Serial.println("Emerald"); delay(700);
  showColor(0, 180, 255); Serial.println("Sky"); delay(700);
  showColor(255, 170, 0); Serial.println("Amber"); delay(700);
  showColor(230, 50, 180); Serial.println("Magenta"); delay(700);
}`,
    parts: [
      {
        type: "rgb",
        id: "rgb1",
        pins: [11, 12, 13],
        label: "RGB LED (11,12,13)",
      },
    ],
    expected: "RGB LED smoothly steps through Emerald → Sky → Amber → Magenta.",
    exercise: "Add a cool white color (220, 235, 255).",
    reference: guides["rgb-led"],
    q: [
      "What color appears when R=0, G=255, B=255 on a common-cathode RGB LED?",
      "Cyan",
      "Red",
      "Black",
      "Mixing full green and full blue light produces bright cyan.",
    ],
  },
  {
    id: 8,
    title: "I2C LCD1602 display (GP4/GP5)",
    heading: "Two-wire text output on Pico I2C0",
    example: "Print live uptime counter on LCD1602",
    detail: "Default I2C0 pins on Pi Pico are GP4 (SDA) and GP5 (SCL).",
    plain:
      "A small screen can show how long a device has been running. This screen holds 16 characters on each of two rows. The Pico sends the text on GP4 (SDA). GP5 (SCL) keeps the two devices in step. The address 0x27 tells the Pico which screen to speak to.",
    keywords: {
      "GP4 (SDA)": "Default I2C0 serial data line on Raspberry Pi Pico.",
      "GP5 (SCL)": "Default I2C0 serial clock line on Raspberry Pi Pico.",
    },
    code: `#include <Wire.h>
#include <LiquidCrystal_I2C.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);
int sec = 0;

void setup() {
  Wire.setSDA(4);
  Wire.setSCL(5);
  lcd.init();
  lcd.backlight();
  lcd.setCursor(0, 0);
  lcd.print("Pi Pico I2C OK  ");
}

void loop() {
  lcd.setCursor(0, 1);
  lcd.print("Uptime: ");
  lcd.print(sec);
  lcd.print("s     ");
  delay(1000);
  sec++;
}`,
    parts: [{ type: "lcd", id: "lcd1", label: "LCD1602 I2C (GP4/GP5)" }],
    expected:
      "LCD row 1 displays Pi Pico I2C OK and row 2 increments uptime seconds.",
    exercise: "Show your project title on row 0.",
    reference: PICO("Wire I2C", "wire.html"),
    q: [
      "Which pins default to I2C0 SDA and SCL on Raspberry Pi Pico?",
      "GP4 (SDA) and GP5 (SCL)",
      "A4 and A5",
      "GP21 and GP22",
      "Pi Pico maps default I2C0 (Wire) to GP4 (SDA) and GP5 (SCL).",
    ],
  },
  {
    id: 9,
    title: "Piezo alert timing",
    heading: "Generate crisp alert tones on GP18",
    example: "A short reminder every two seconds",
    detail:
      "Watch the buzzer indicator and Serial Monitor. The simulator shows the signal visually.",
    plain:
      "A kitchen timer needs a short alert when time is up. A passive piezo responds to a signal that switches on and off quickly. The frequency controls the pitch. The last argument tells the board when to stop the signal.",
    keywords: {
      "tone()": "Generates a square wave pitch in Hertz on a buzzer pin.",
      Duration: "Optional third parameter in milliseconds.",
    },
    code: `const int BUZZER = 18;

void setup() {
  pinMode(BUZZER, OUTPUT);
  Serial.begin(115200);
}

void loop() {
  Serial.println("Reminder");
  tone(BUZZER, 1000, 250);
  delay(2000);
}`,
    parts: [{ type: "buzzer", id: "bz1", pin: 18, label: "Buzzer (GP18)" }],
    expected: "The indicator shows a 250 ms pulse every two seconds.",
    exercise:
      "Change the pulse duration to 500 ms. Keep the two-second interval.",
    reference: guides["buzzer"],
    q: [
      "How long does tone(18, 1000, 250) keep the signal active?",
      "250 milliseconds",
      "18 seconds",
      "1000 milliseconds",
      "The third argument sets the duration in milliseconds. The first two set the pin and the frequency.",
    ],
  },
  {
    id: 10,
    title: "DHT22 climate sensor",
    heading: "Digital temperature & humidity on GP2",
    example: "Stream room climate readings over Serial",
    detail: "Wire DHT22 data directly to GP2 and validate reads with isnan().",
    plain:
      "A greenhouse monitor can warn you when the air is too damp. The DHT22 measures temperature in degrees Celsius and humidity as a percentage. Wait at least two seconds between samples. If a reading fails, isnan() helps you skip it instead of showing a bad value.",
    keywords: {
      DHT22: "Digital temperature (-40 to 80 °C) and humidity (0–100%) sensor.",
      "isnan()": "Detects failed/NaN readings cleanly.",
    },
    code: `#include <DHT.h>
#define DHTPIN 2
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
    Serial.print("Temp: "); Serial.print(t);
    Serial.print(" C | Hum: "); Serial.print(h);
    Serial.println(" %");
  }
  delay(2100);
}`,
    parts: [
      {
        type: "dht22",
        id: "dht1",
        pin: 2,
        label: "DHT22 (GP2)",
        temp: 24,
        humidity: 56,
      },
    ],
    expected: "Move the Temp and Hum sliders to see live Serial telemetry.",
    exercise: 'Print "HUMID" whenever h is above 70%.',
    reference: guides["dht22"],
    q: [
      "Why should you check isnan(t) on a DHT22 reading?",
      "To ignore occasional failed/invalid sensor reads",
      "To switch between 3.3V and 5V",
      "To enable PWM",
      "DHT sensors occasionally return NaN during startup or loose signal timing.",
    ],
  },
  {
    id: 11,
    title: "HC-SR04 ultrasonic ranger",
    heading: "Measure distance using sound echo timing",
    example: "TRIG=GP3, ECHO=GP6 distance alert",
    detail:
      "On real hardware, use a voltage divider on 5V ECHO for Pico's 3.3V GP6.",
    plain:
      "A parking sensor sends a short burst of sound and waits for the echo. The longer the wait, the farther away the object is. GP3 triggers the sensor. GP6 measures the return pulse. Multiply its length in microseconds by 0.0343 and divide by two for the one-way distance in centimeters.",
    keywords: {
      "TRIG / ECHO":
        "TRIG starts an ultrasonic burst; ECHO stays HIGH for round-trip time.",
      "Voltage divider":
        "Two equal resistors reduce a 5 V echo to about 2.5 V.",
    },
    code: `const int TRIG = 3, ECHO = 6, LED = 15;

void setup() {
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  pinMode(LED, OUTPUT);
  Serial.begin(115200);
}

void loop() {
  digitalWrite(TRIG, LOW); delayMicroseconds(2);
  digitalWrite(TRIG, HIGH); delayMicroseconds(10);
  digitalWrite(TRIG, LOW);

  unsigned long us = pulseIn(ECHO, HIGH, 30000);
  if (us == 0) {
    Serial.println("No echo");
    digitalWrite(LED, LOW);
    delay(400);
    return;
  }
  int cm = us * 0.0343 / 2;
  Serial.print("Distance: "); Serial.print(cm); Serial.println(" cm");
  digitalWrite(LED, cm < 45 ? HIGH : LOW);
  delay(400);
}`,
    parts: [
      {
        type: "ultrasonic",
        id: "us1",
        trigPin: 3,
        echoPin: 6,
        label: "HC-SR04 (GP3/GP6)",
        distance: 75,
      },
      {
        type: "led",
        id: "led1",
        pin: 15,
        color: "red",
        label: "Warning (GP15)",
      },
    ],
    expected: "Slide distance under 45 cm to turn GP15 red LED HIGH.",
    exercise: "Trigger warning at 60 cm instead of 45 cm.",
    reference: guides["hc-sr04"],
    q: [
      "Why do we divide the sound travel distance by 2?",
      "The sound wave travels out AND back",
      "Pi Pico runs at half speed",
      "To convert mm to cm",
      "Echo time includes both the outgoing trip to the object and the return reflection.",
    ],
  },
  {
    id: 12,
    title: "Servo motor positioning",
    heading: "Aim a servo from GP26 (0–4095)",
    example: "Smooth 0–180° dial-controlled servo on GP16",
    detail: "Map Pico's 12-bit analog input (0–4095) cleanly to servo degrees.",
    plain:
      "A motor can turn a pointer on a dial. The sketch reads a knob on GP26 and converts its range of 0 to 4095 into angles from 0 to 180 degrees. The servo receives commands on GP16. Check the safe travel of your servo before attaching a load.",
    keywords: {
      "Servo.attach(16)": "Assigns PWM servo control pulses to GP16.",
      "map(raw,0,4095,0,180)":
        "Converts 12-bit dial readings into angle degrees.",
    },
    code: `#include <Servo.h>

Servo pointer;
const int POT = 26;

void setup() {
  analogReadResolution(12);
  pointer.attach(16);
  Serial.begin(115200);
}

void loop() {
  int raw = analogRead(POT);
  int angle = map(raw, 0, 4095, 0, 180);
  pointer.write(angle);
  Serial.print("Servo angle: ");
  Serial.println(angle);
  delay(120);
}`,
    parts: [
      {
        type: "pot",
        id: "pot1",
        pin: 26,
        label: "Dial A0 (GP26)",
        value: 2048,
      },
      { type: "servo", id: "sv1", pin: 16, label: "Servo (GP16)" },
    ],
    expected: "Rotate the dial to move the servo horn cleanly from 0° to 180°.",
    exercise: "Reverse the motion using map(raw, 0, 4095, 180, 0).",
    reference: guides["servo"],
    q: [
      "What angle does map(raw, 0, 4095, 0, 180) give when raw is 4095?",
      "180",
      "90",
      "255",
      "The top of the input range (4095) maps straight to the top of the output range (180°).",
    ],
  },
  {
    id: 13,
    title: "Non-blocking millis() scheduler",
    heading: "Run multiple timers cleanly together",
    example: "Fast GP25 heartbeat + slow GP14 status blink",
    detail: "Replace blocking delay() with timestamp subtraction.",
    plain:
      "Two lights can blink at different speeds. Each light remembers the last time it changed. Subtract that time from millis() to find how long it has waited. Change the light when its interval has passed. The other light keeps running while the first one waits.",
    keywords: {
      "unsigned long": "Safe 32-bit integer type for millis() timestamps.",
      "Non-blocking": "Checks elapsed time without halting loop().",
    },
    code: `const int FAST = 25, SLOW = 14;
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
    tFast = now; sFast = !sFast; digitalWrite(FAST, sFast);
  }
  if (now - tSlow >= 1200) {
    tSlow = now; sSlow = !sSlow; digitalWrite(SLOW, sSlow);
    Serial.println("Slow tick!");
  }
  delay(10);
}`,
    parts: [
      { type: "led", id: "l1", pin: 25, color: "green", label: "Fast (GP25)" },
      { type: "led", id: "l2", pin: 14, color: "blue", label: "Slow (GP14)" },
    ],
    expected: "GP25 blinks every 300 ms while GP14 toggles every 1200 ms.",
    exercise: "Slow GP14 down to 2000 ms.",
    reference: PICO("Timing", "index.html"),
    q: [
      "Why should you write (now - last >= interval) instead of delay()?",
      "Other tasks and inputs stay responsive",
      "It halves power draw to 0 mA",
      "delay() does not work on RP2040",
      "Checking elapsed time avoids freezing the CPU between events.",
    ],
  },
  {
    id: 14,
    title: "GPIO hardware interrupts",
    heading: "Instant edge response on any Pico pin",
    example: "Interrupt click counter on GP16",
    detail: "Attach an ISR to any digital GPIO with digitalPinToInterrupt().",
    plain:
      "A button press can be shorter than one trip through loop(). An interrupt lets the Pico respond to the falling edge on GP16. The short function onClick() only updates the count. The main loop prints the result. A real switch may bounce, so one press can produce several edges.",
    keywords: {
      "attachInterrupt()":
        "Runs a callback immediately when a pin edge occurs.",
      volatile: "Prevents the compiler from caching a stale ISR variable.",
    },
    code: `const int BTN = 16;
volatile int clicks = 0;
int lastShown = -1;

void onClick() {
  clicks++;
}

void setup() {
  pinMode(BTN, INPUT_PULLUP);
  Serial.begin(115200);
  attachInterrupt(digitalPinToInterrupt(BTN), onClick, FALLING);
}

void loop() {
  if (clicks != lastShown) {
    lastShown = clicks;
    Serial.print("IRQ count: ");
    Serial.println(lastShown);
  }
  delay(20);
}`,
    parts: [
      {
        type: "button",
        id: "btn1",
        pin: 16,
        color: "yellow",
        label: "IRQ Button (GP16)",
      },
    ],
    expected:
      "Clicking GP16 immediately triggers the ISR and updates the printed count.",
    exercise: "Toggle GP25 inside loop() every time IRQ count becomes even.",
    reference: PICO("Interrupts", "digital.html"),
    q: [
      "Which keyword must mark a global variable modified inside an ISR and read in loop()?",
      "volatile",
      "static",
      "const",
      "volatile tells the compiler the variable can change asynchronously outside loop().",
    ],
  },
  {
    id: 15,
    title: "Flash EEPROM persistence",
    heading: "Keep settings alive after reboot",
    example: "Persistent reboot counter using EEPROM.commit()",
    detail: "RP2040 has no separate EEPROM chip — it emulates EEPROM in Flash.",
    plain:
      "A device can remember how many times it started. The Pico stores this value in a reserved part of flash memory. EEPROM.begin(256) opens a working copy. Write the new count, then call EEPROM.commit() to keep it after a restart. Save only when needed because flash wears out with repeated writes.",
    keywords: {
      "EEPROM.begin(n)": "Reserves n bytes in Flash for emulated EEPROM.",
      "EEPROM.commit()": "Writes pending edits permanently into Flash.",
    },
    code: `#include <EEPROM.h>

void setup() {
  Serial.begin(115200);
  EEPROM.begin(256);
  int count = EEPROM.read(0) + 1;
  if (count > 250) count = 1;
  EEPROM.write(0, count);
  EEPROM.commit();
  Serial.print("Pico boot count saved: ");
  Serial.println(count);
}

void loop() {
  delay(1000);
}`,
    parts: [],
    expected:
      "Stop and Start again to see your boot count increment persistently!",
    exercise:
      "Store a second value at address 1 before calling commit(). Use a number from 0 to 255.",
    reference: PICO("EEPROM", "eeprom.html"),
    q: [
      "Where does arduino-pico store EEPROM data physically?",
      "Inside a reserved Flash memory sector",
      "Inside the USB cable",
      "Inside an external SD card",
      "RP2040 lacks built-in hardware EEPROM, so the library commits data into Flash.",
    ],
  },
  {
    id: 16,
    title: "Bitwise LED bargraph",
    heading: "Drive 4 LEDs from a single binary number",
    example: "4-bit binary counter on GP10–GP13",
    detail:
      "Use bitRead(counter, bit) to unpack bits straight onto hardware pins.",
    plain:
      "Four lights can display a number from 0 to 15. Give them the values 1, 2, 4 and 8. A lit LED means its value counts. For example, 5 lights up the first and third LEDs because 1 + 4 = 5. bitRead() checks each position in the number.",
    keywords: {
      "bitRead(x, n)": "Returns bit n (0 or 1) from integer x.",
      "4-bit binary": "Counts from 0000 (0) up to 1111 (15).",
    },
    code: `int leds[4] = {10, 11, 12, 13};
int n = 0;

void setup() {
  for (int i = 0; i < 4; i++) pinMode(leds[i], OUTPUT);
  Serial.begin(115200);
}

void loop() {
  Serial.print("Decimal: "); Serial.print(n);
  Serial.print(" | Binary: "); Serial.println(n, BIN);
  for (int i = 0; i < 4; i++) {
    digitalWrite(leds[i], bitRead(n, i));
  }
  n = (n + 1) % 16;
  delay(600);
}`,
    parts: [
      { type: "led", id: "b0", pin: 10, color: "green", label: "Bit 0 (GP10)" },
      {
        type: "led",
        id: "b1",
        pin: 11,
        color: "yellow",
        label: "Bit 1 (GP11)",
      },
      { type: "led", id: "b2", pin: 12, color: "blue", label: "Bit 2 (GP12)" },
      { type: "led", id: "b3", pin: 13, color: "red", label: "Bit 3 (GP13)" },
    ],
    expected: "LEDs count in binary from 0000 (0) through 1111 (15).",
    exercise: "Speed up the binary counter to 250 ms per step.",
    reference: RPI("RP2040 Datasheet", "microcontrollers/rp2040.html"),
    q: [
      "Which LEDs light up for decimal 5 (binary 0101)?",
      "Bit 0 and Bit 2",
      "Bit 1 and Bit 3",
      "All four LEDs",
      "5 = 4 + 1 = (1<<2) | (1<<0), so Bit 0 and Bit 2 turn ON.",
    ],
  },
  {
    id: 17,
    title: "Serial command controller",
    heading: "Control Pico hardware by typing commands",
    example: "Send '1' ON, '0' OFF, '?' status",
    detail: "Type a command in the Serial Monitor and send it to the Pico.",
    plain:
      "Check Serial.available() > 0 before calling Serial.read(). Responding to single-letter commands like '1', '0', and '?' lets you toggle pins and inspect live state straight from the Serial Monitor.",
    keywords: {
      "Serial.available()":
        "Returns number of unread bytes waiting in the RX buffer.",
      "Serial.read()": "Pops the next incoming character from Serial.",
    },
    code: `const int LED = 25;
int state = 0;

void setup() {
  pinMode(LED, OUTPUT);
  Serial.begin(115200);
  Serial.println("Type 1=ON, 0=OFF, ?=Status");
}

void loop() {
  if (Serial.available() > 0) {
    char cmd = Serial.read();
    if (cmd == '1') { state = 1; digitalWrite(LED, HIGH); Serial.println("ON"); }
    else if (cmd == '0') { state = 0; digitalWrite(LED, LOW); Serial.println("OFF"); }
    else if (cmd == '?') { Serial.println(state ? "Status: ON" : "Status: OFF"); }
  }
  delay(20);
}`,
    parts: [
      { type: "led", id: "led1", pin: 25, color: "green", label: "LED (GP25)" },
    ],
    expected: "Send 1 to light GP25, 0 to turn it off, ? to check status.",
    exercise: "Add command 't' to toggle the LED.",
    reference: PICO("USB Serial", "serial.html"),
    q: [
      "What happens if you call Serial.read() when Serial.available() is 0?",
      "It returns -1",
      "It crashes the Pico",
      "It turns off GP25",
      "An empty Serial buffer causes Serial.read() to return -1 immediately.",
    ],
  },
  {
    id: 18,
    title: "Pedestrian crossing state machine",
    heading: "Structured finite state machine logic",
    example: "GO → YELLOW → STOP/WALK state transitions",
    detail: "Keep modes unambiguous using one integer state variable.",
    plain:
      "A model crossing has three steps. In GO, the green LED is on. Press the button and the yellow LED comes on. After 1.2 seconds, red tells cars to stop for the WALK phase. After another 2.5 seconds, the model goes back to GO. One variable records the current step.",
    keywords: {
      FSM: "Finite State Machine: clear, predictable embedded control logic.",
      Transition: "Condition moving the controller from one state to the next.",
    },
    code: `const int GRN = 14, YEL = 13, RED = 15, BTN = 16;
int st = 0;
unsigned long entered = 0;

void showState(int s) {
  digitalWrite(GRN, s == 0 ? HIGH : LOW);
  digitalWrite(YEL, s == 1 ? HIGH : LOW);
  digitalWrite(RED, s == 2 ? HIGH : LOW);
}

void setup() {
  pinMode(GRN, OUTPUT); pinMode(YEL, OUTPUT); pinMode(RED, OUTPUT);
  pinMode(BTN, INPUT_PULLUP);
  Serial.begin(115200);
  showState(0);
  Serial.println("State: GO (press GP16 to cross)");
}

void loop() {
  unsigned long now = millis();
  if (st == 0 && digitalRead(BTN) == LOW) {
    st = 1; entered = now; showState(1); Serial.println("State: YELLOW");
  } else if (st == 1 && now - entered >= 1200) {
    st = 2; entered = now; showState(2); Serial.println("State: WALK");
  } else if (st == 2 && now - entered >= 2500) {
    st = 0; entered = now; showState(0); Serial.println("State: GO");
  }
  delay(20);
}`,
    parts: [
      {
        type: "button",
        id: "btn1",
        pin: 16,
        color: "yellow",
        label: "Cross (GP16)",
      },
      { type: "led", id: "g", pin: 14, color: "green", label: "Go (GP14)" },
      {
        type: "led",
        id: "y",
        pin: 13,
        color: "yellow",
        label: "Yellow (GP13)",
      },
      {
        type: "led",
        id: "r",
        pin: 15,
        color: "red",
        label: "Stop/Walk (GP15)",
      },
    ],
    expected: "Press GP16 to cycle smoothly GO → YELLOW → WALK → GO.",
    exercise: "Shorten WALK duration to 1500 ms.",
    reference: RPI("Pico Series Docs", "microcontrollers/pico-series.html"),
    q: [
      "What makes a finite state machine safer than separate booleans?",
      "Only one valid mode can be active at a time",
      "It doubles SRAM",
      "It raises logic voltage to 5V",
      "Mutual exclusion prevents impossible states like GO and STOP both being active.",
    ],
  },
  {
    id: 19,
    title: "Capstone · Pico Smart Desk Monitor",
    heading: "Room & RP2040 die temperature dashboard",
    example: "DHT22 + GP26 limit dial + button + RGB + LCD",
    detail: "Switch between Room Climate and RP2040 Chip Temp views live.",
    plain:
      "Build a monitor for your desk. Turn the dial to set a temperature limit between 18 and 40 °C. When the room reaches that limit, the light turns red and the screen shows a warning. Press the button to see the chip temperature. The warning still uses the room temperature.",
    keywords: {
      "Dual-view UI":
        "Button toggles live LCD screen between Room and Chip telemetry.",
      "System integration":
        "Coordinates I2C, ADC, DHT22, PWM RGB and Serial cleanly.",
    },
    code: `#include <DHT.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>

#define DHTPIN 2
#define DHTTYPE DHT22
DHT dht(DHTPIN, DHTTYPE);
LiquidCrystal_I2C lcd(0x27, 16, 2);

const int BTN = 16, POT = 26;
const int R = 11, G = 12, B = 13;
int view = 0, lastBtn = HIGH;
float t = 0, h = 0;
unsigned long lastSample = 0;
int firstSample = 1;

void setRgb(int r, int g, int b) {
  analogWrite(R, r); analogWrite(G, g); analogWrite(B, b);
}

void setup() {
  Serial.begin(115200);
  analogReadResolution(12);
  pinMode(BTN, INPUT_PULLUP);
  pinMode(R, OUTPUT); pinMode(G, OUTPUT); pinMode(B, OUTPUT);
  dht.begin();
  Wire.setSDA(4); Wire.setSCL(5);
  lcd.init(); lcd.backlight();
  Serial.println("Pico Desk Monitor Ready!");
}

void loop() {
  int b = digitalRead(BTN);
  if (lastBtn == HIGH && b == LOW) { view = !view; delay(40); }
  lastBtn = b;

  unsigned long now = millis();
  if (firstSample || now - lastSample >= 2100) {
    firstSample = 0;
    lastSample = now;
    t = dht.readTemperature();
    h = dht.readHumidity();
  }
  if (isnan(t) || isnan(h)) {
    lcd.setCursor(0, 0);
    lcd.print("Check sensor    ");
    lcd.setCursor(0, 1);
    lcd.print("                ");
    setRgb(255, 100, 0);
    delay(50);
    return;
  }
  float die = analogReadTemp();
  int limit = map(analogRead(POT), 0, 4095, 18, 40);
  int alert = (t >= limit);

  lcd.setCursor(0, 0);
  if (view == 0) {
    lcd.print("T:"); lcd.print(t, 1); lcd.print("C H:"); lcd.print(h, 0); lcd.print("%    ");
  } else {
    lcd.print("Chip: "); lcd.print(die, 1); lcd.print("C      ");
  }
  lcd.setCursor(0, 1);
  lcd.print(alert ? "ALERT: WARM!    " : "Lim:");
  if (!alert) { lcd.print(limit); lcd.print("C OK       "); }

  if (alert) setRgb(255, 40, 40);
  else if (view == 1) setRgb(0, 190, 255);
  else setRgb(20, 220, 120);
  delay(50);
}`,
    parts: [
      {
        type: "dht22",
        id: "dht1",
        pin: 2,
        label: "DHT22 (GP2)",
        temp: 25,
        humidity: 55,
      },
      {
        type: "pot",
        id: "pot1",
        pin: 26,
        label: "Alert Limit (GP26)",
        value: 2200,
      },
      {
        type: "button",
        id: "btn1",
        pin: 16,
        color: "green",
        label: "View (GP16)",
      },
      {
        type: "rgb",
        id: "rgb1",
        pins: [11, 12, 13],
        label: "Status RGB (11,12,13)",
      },
      { type: "lcd", id: "lcd1", label: "LCD1602 (GP4/GP5)" },
    ],
    expected:
      "Set the temperature above the dial limit. Within about two seconds the alert turns red. Press GP16 to see the chip temperature.",
    exercise:
      "Change the dial range from 18–40 °C to 20–30 °C. Try both ends of the dial and check when the light turns red.",
    reference: PICO("Overview", ""),
    q: [
      "What happens when you press the GP16 View button in this capstone?",
      "LCD switches between Room climate and RP2040 die temp",
      "Pico erases Flash",
      "ADC resets to 8-bit",
      "Pressing GP16 flips the view variable between DHT22 room stats and analogReadTemp().",
    ],
  },
  {
    id: 20,
    title: "SSD1306 OLED & BME280 (I²C)",
    heading: "Share GP4 (SDA) and GP5 (SCL) cleanly",
    example: "Live weather stats from BME280 (0x76) on OLED (0x3C)",
    detail: "Run two I²C peripherals concurrently on RP2040 I2C0 at 3.3V.",
    plain:
      "The Pico maps I2C0 neatly to GP4 (SDA) and GP5 (SCL) at 3.3V. Connect both the BME280 weather sensor (0x76) and the SSD1306 OLED screen (0x3C) to the same pair of pins and display temperature, humidity, and pressure together.",
    keywords: {
      "GP4 / GP5": "Hardware I2C0 SDA and SCL pins used throughout Codnivo Pico labs.",
      BME280: "Precision I²C sensor measuring temperature, humidity, and hPa pressure.",
      "SSD1306": "128×64 monochrome OLED controlled via I²C address 0x3C.",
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
  Serial.println("Pico OLED + BME280 Ready");
}

void loop() {
  float t = bme.readTemperature();
  float h = bme.readHumidity();
  float p = bme.readPressure() / 100.0;
  oled.clearDisplay();
  oled.setCursor(0, 0);
  oled.println("Pico Weather");
  oled.print("T: "); oled.print(t); oled.println(" C");
  oled.print("H: "); oled.print(h); oled.println(" %");
  oled.print("P: "); oled.print(p); oled.println(" hPa");
  oled.display();
  delay(1000);
}`,
    parts: [
      { type: "oled", id: "oled1", label: "SSD1306 OLED (GP4/GP5)" },
      { type: "bme280", id: "bme1", label: "BME280 (0x76)", temp: 23, humidity: 50, pressure: 1013 },
    ],
    expected: "OLED displays live temperature, humidity, and barometric pressure on GP4/GP5.",
    exercise: "Add a Serial.println(p) call to log pressure readings over USB.",
    reference: PICO("Wire (I2C)", "wire.html"),
    q: [
      "Which Pico pins carry hardware I2C0 SDA and SCL in these labs?",
      "GP4 (SDA) and GP5 (SCL)",
      "GP26 and GP27",
      "GP25 and RUN",
      "GP4 and GP5 are the default I2C0 SDA/SCL pins on the RP2040 Pico.",
    ],
  },
  {
    id: 21,
    title: "ILI9341 SPI TFT LCD",
    heading: "Fast 320×240 color display on RP2040 SPI0",
    example: "MOSI GP19, SCK GP18, CS GP17, DC GP20, RST GP21",
    detail: "Render crisp telemetry bars driven by the 12-bit GP26 analog input.",
    plain:
      "RP2040 hardware SPI0 uses GP19 (TX/MOSI), GP18 (SCK), and GP17 (CSn), paired with GP20 (DC) and GP21 (RST) to command an ILI9341 color TFT display at high refresh rates without taxing the CPU.",
    keywords: {
      SPI0: "RP2040 high-speed serial peripheral (GP16–GP19).",
      "12-bit ADC": "GP26 reads analog voltages from 0 to 4095.",
      "ILI9341": "320×240 16-bit color TFT display driver.",
    },
    code: `#include <SPI.h>
#include <Adafruit_ILI9341.h>
Adafruit_ILI9341 tft(17, 20, 21);

void setup() {
  analogReadResolution(12);
  SPI.begin();
  tft.begin();
  tft.fillScreen(0x001F);
  tft.setCursor(16, 24);
  tft.println("RP2040 Pi Pico");
  tft.setCursor(16, 60);
  tft.println("SPI0 TFT Ready");
  Serial.begin(115200);
}

void loop() {
  int val = analogRead(26);
  tft.fillRect(16, 110, 280, 44, 0x03EF);
  tft.setCursor(26, 124);
  tft.print("GP26: ");
  tft.println(val);
  delay(250);
}`,
    parts: [
      { type: "tft", id: "tft1", label: "ILI9341 TFT LCD", csPin: 17, dcPin: 20, rstPin: 21 },
      { type: "ldr", id: "ldr1", pin: 26, label: "LDR Sensor (GP26)", value: 2100 },
    ],
    expected: "TFT displays RP2040 header and live 12-bit LDR reading from GP26.",
    exercise: "Try changing the bar color from 0x03EF to 0x07E0 (emerald green).",
    reference: PICO("SPI", "spi.html"),
    q: [
      "Which Pico pin acts as SPI0 MOSI (TX) for the ILI9341 TFT LCD?",
      "GP19",
      "GP4",
      "GP25",
      "Default SPI0 TX/MOSI sits on GP19 alongside SCK (GP18) and CSn (GP17).",
    ],
  },
  {
    id: 22,
    title: "MAX7219 Matrix & NeoPixels",
    heading: "Combine SPI LED scanning with WS2812B strips",
    example: "Drive an 8×8 matrix (CS GP17) and 8-LED NeoPixel strip (GP15)",
    detail: "Run two distinct LED architectures simultaneously from one Pico.",
    plain:
      "Hardware SPI shifts bytes into a MAX7219 8×8 matrix over GP17/18/19, while a single PIO-friendly wire on GP15 pushes exact color frames down a WS2812B NeoPixel chain — letting you build compact status tickers and ambient indicators together.",
    keywords: {
      MAX7219: "SPI-driven 8×8 LED matrix chip (64 LEDs via 3 pins).",
      WS2812B: "Single-wire individually addressable RGB LED chain.",
      "CS GP17": "SPI0 chip-select line framing each MAX7219 transfer.",
    },
    code: `#include <SPI.h>
#include <Adafruit_NeoPixel.h>
Adafruit_NeoPixel strip(8, 15);
const int CS = 17;
int stepIdx = 0;

void setup() {
  SPI.begin();
  pinMode(CS, OUTPUT);
  digitalWrite(CS, HIGH);
  strip.begin();
  Serial.begin(115200);
}

void loop() {
  digitalWrite(CS, LOW);
  SPI.transfer((stepIdx % 8) + 1);
  SPI.transfer(0xFF >> (stepIdx % 4));
  digitalWrite(CS, HIGH);

  strip.clear();
  strip.setPixelColor(stepIdx % 8, 0, 220, 140);
  strip.show();
  stepIdx++;
  delay(220);
}`,
    parts: [
      { type: "max7219", id: "mx1", label: "MAX7219 8x8 (GP17)", csPin: 17 },
      { type: "neopixel", id: "np1", pin: 15, label: "NeoPixel Strip (GP15)" },
    ],
    expected: "The 8×8 matrix scans rows in sync with a green NeoPixel chasing along the strip.",
    exercise: "Add a second trailing cyan pixel on (stepIdx + 1) % 8.",
    reference: RPI("Pico Datasheet", "microcontrollers/pico-series.html"),
    q: [
      "What makes WS2812B NeoPixels well-suited for the RP2040 microcontroller?",
      "Strict timing can be offloaded cleanly to RP2040 PIO state machines",
      "They run directly on 120V AC",
      "They use I²C address 0x76",
      "RP2040 PIO handles sub-microsecond WS2812B waveforms without stalling the main ARM cores.",
    ],
  },
  {
    id: 23,
    title: "Dual-Core RP2040 (Core 0 & Core 1)",
    heading: "Parallel loops with arduino-pico setup1() / loop1()",
    example: "Separate status heartbeat from sensor sampling",
    detail: "Understand how Core 0 and Core 1 run independent workloads concurrently.",
    plain:
      "The RP2040 packs two ARM Cortex-M0+ cores running at 133 MHz. In arduino-pico, simply defining setup1() and loop1() launches code on Core 1 while setup()/loop() stays on Core 0. Here a non-blocking dual-loop scheduler previews that parallel heartbeat & telemetry split right in the browser.",
    keywords: {
      "setup1() / loop1()": "arduino-pico entry points executed independently on Core 1.",
      "Mutex / FIFO": "Use rp2040.fifo or locks when sharing variables across cores.",
      "Cortex-M0+": "32-bit dual-core ARM processor inside the RP2040 chip.",
    },
    code: `const int LED = 25;
unsigned long lastBlink = 0, lastLog = 0;
int state = LOW, samples = 0;

void core1Heartbeat() {
  state = !state;
  digitalWrite(LED, state);
}

void core0Sample() {
  samples++;
  Serial.print("[Core 0] Sample #");
  Serial.print(samples);
  Serial.print(" Die=");
  Serial.print(analogReadTemp(), 1);
  Serial.println("C");
}

void setup() {
  pinMode(LED, OUTPUT);
  Serial.begin(115200);
  Serial.println("RP2040 Dual-Core Pattern Ready");
}

void loop() {
  unsigned long now = millis();
  if (now - lastBlink >= 300) { lastBlink = now; core1Heartbeat(); }
  if (now - lastLog >= 900) { lastLog = now; core0Sample(); }
}`,
    parts: [{ type: "led", id: "led1", pin: 25, color: "green", label: "GP25 LED" }],
    expected: "GP25 blinks every 300 ms independently of 900 ms die-temperature logging.",
    exercise: "On a real Pico, move core1Heartbeat() into setup1() and loop1() in arduino-pico.",
    reference: PICO("Multicore", "multicore.html"),
    q: [
      "Which functions launch code on the second RP2040 core in arduino-pico?",
      "setup1() and loop1()",
      "main2() and run2()",
      "coreB()",
      "The arduino-pico core automatically schedules setup1() and loop1() on Core 1.",
    ],
  },
  {
    id: 24,
    title: "Programmable I/O (PIO) Basics",
    heading: "Deterministic custom hardware timing on RP2040",
    example: "Cycle-accurate pulse generation concept & timing log",
    detail: "Discover how 8 PIO state machines emulate protocols like NeoPixel, I2S & VGA.",
    plain:
      "RP2040's standout feature is Programmable I/O (PIO): 2 PIO blocks with 4 state machines each (8 total). Tiny 9-instruction assembly programs execute deterministically in exact clock cycles independent of interrupts — letting Pico generate rock-solid WS2812B LED, DPI video, or custom serial signals.",
    keywords: {
      "PIO State Machine": "Tiny independent hardware co-processor executing deterministic I/O instructions.",
      "8 state machines": "Two PIO blocks × four state machines available on every RP2040.",
      "Zero jitter": "Exact cycle timing unaffected by main CPU interrupts or loops.",
    },
    code: `const int OUT_PIN = 15;
int cycle = 0;

void setup() {
  pinMode(OUT_PIN, OUTPUT);
  Serial.begin(115200);
  Serial.println("PIO Timing Concept (SM0 on GP15)");
  Serial.println("9 instructions: out, jmp, set, pull, push, wait, in, mov, irq");
}

void loop() {
  cycle++;
  digitalWrite(OUT_PIN, HIGH);
  delay(150);
  digitalWrite(OUT_PIN, LOW);
  delay(150);
  Serial.print("SM0 deterministic pulse #");
  Serial.println(cycle);
}`,
    parts: [{ type: "led", id: "led1", pin: 15, color: "cyan", label: "PIO Out (GP15)" }],
    expected: "GP15 pulses cleanly while Serial lists the 9 RP2040 PIO opcodes.",
    exercise: "Read Raspberry Pi's PIO guide to see how WS2812B runs in 4 PIO instructions.",
    reference: PICO("PIO Programs", "pio.html"),
    q: [
      "How many independent PIO state machines does the RP2040 chip include?",
      "8 (two PIO blocks × 4 state machines)",
      "1 shared timer",
      "32 CPU cores",
      "Every RP2040 provides 2 PIO blocks containing 4 deterministic state machines each (8 total).",
    ],
  },
];

export const picoModules = picoModuleDefs.map((m, idx) => ({
  ...m,
  index: idx,
  items: m.ids.map((id) => picoLessons[id]),
}));

export function buildPicoCircuitDiagram(lesson) {
  return circuit("pico", lesson);
}
