import { circuit } from "../../simulators/hardware/circuit.js";
import {guides} from "../../simulators/hardware/component-guides.js";
// Verified Beginner-to-Advanced Arduino Uno R3 Curriculum (ATmega328P, 5V, 16 MHz)
// References: Official Arduino Language Reference & Built-in Examples (docs.arduino.cc)

const ARD = (label, path) => [
  "Arduino Docs · " + label,
  "https://docs.arduino.cc/" + path,
];

export const arduinoStages = [
  ["Getting started", "Understand the Uno R3 board, setup(), loop() and digital outputs."],
  ["Analog & control", "Dim LEDs with PWM, read potentiometers, debounce buttons and read Serial input."],
  ["Sound, light & motion", "Drive buzzers, RGB LEDs, servo motors and 16x2 I2C LCD displays."],
  ["Sensors & functions", "Measure distance and temperature, organize arrays and stop using blocking delay()."],
  ["Embedded architecture", "Build multi-tasking schedulers, state machines, interrupts and EEPROM storage."],
  ["Applied stations", "Combine sensors, actuators and displays into complete Arduino projects."],
];

export const arduinoModuleDefs = [
  { name: "Arduino basics", goal: "Meet the Uno R3 and blink your first onboard LED.", stage: 0, ids: [0, 1, 2] },
  { name: "Digital I/O & Serial", goal: "Wire external LEDs, buttons and talk over Serial.", stage: 0, ids: [3, 4, 5] },
  { name: "PWM & analog signals", goal: "Smoothly fade LEDs and read voltages from A0-A5.", stage: 1, ids: [6, 7, 8] },
  { name: "Logic & interactive input", goal: "Control traffic lights, toggle states and accept Serial commands.", stage: 1, ids: [9, 10, 11] },
  { name: "Sound & RGB light", goal: "Generate tones and mix custom colors with PWM.", stage: 2, ids: [12, 13, 14] },
  { name: "Motion & display", goal: "Position servo motors and print live values on LCD1602.", stage: 2, ids: [15, 16, 17] },
  { name: "Real-world sensors", goal: "Measure distance with HC-SR04 and climate with DHT22.", stage: 3, ids: [18, 19, 20] },
  { name: "Functions & arrays", goal: "Animate LED arrays and write non-blocking millis() code.", stage: 3, ids: [21, 22] },
  { name: "Timing & interrupts", goal: "Schedule tasks, build state machines and react with attachInterrupt.", stage: 4, ids: [23, 24, 25] },
  { name: "Memory & low-level bits", goal: "Save data in EEPROM and inspect bits & port registers.", stage: 4, ids: [26, 27] },
  { name: "Smart station projects", goal: "Build a parking assistant and climate monitor.", stage: 5, ids: [28, 30] },
  { name: "Capstone dashboard", goal: "Combine button, pot, servo, RGB LED, LCD and Serial into one Uno project.", stage: 5, ids: [29] },
  { name: "I²C OLED, BME280 & automation", goal: "Draw crisp graphics on SSD1306 OLED, read BME280 pressure, and wire LDR/PIR relays.", stage: 5, ids: [31, 32, 33] },
  { name: "SPI TFT LCD, NeoPixels & MAX7219", goal: "Drive high-speed SPI displays, addressable WS2812B strips, and 8×8 LED matrices.", stage: 5, ids: [34, 35, 36] },
];

export const arduinoLessons = [
  {
    id: 0,
    title: "Meet the Arduino Uno R3",
    heading: "ATmega328P microcontroller essentials",
    example: "Board power-on & Serial greeting",
    detail: "Every Arduino sketch runs on the ATmega328P chip inside the Uno R3.",
    plain:
      "Arduino Uno R3 is a small programmable 5V computer built around the ATmega328P chip running at 16 MHz. It has 14 digital pins (D0-D13, six with PWM marked ~: 3, 5, 6, 9, 10, 11), 6 analog inputs (A0-A5, 10-bit ADC 0-1023) and USB serial communication. Pin 13 also connects to the built-in L LED.",
    keywords: {
      ATmega328P: "The 8-bit microcontroller chip that executes your sketch on Uno R3.",
      "D0-D13": "14 digital pins that read or output 0V (LOW) or 5V (HIGH).",
      "A0-A5": "6 analog input pins converting 0-5V into numbers from 0 to 1023.",
      "LED_BUILTIN": "Built-in constant pointing to digital pin 13 on the Uno R3.",
    },
    code: `// Arduino Uno R3 - First Sketch
void setup() {
  Serial.begin(9600);
  pinMode(LED_BUILTIN, OUTPUT);
  digitalWrite(LED_BUILTIN, HIGH);
  Serial.println("Hello from Arduino Uno R3!");
  Serial.println("LED_BUILTIN (pin 13) is ON.");
}

void loop() {
  // Nothing repeats yet - keep it simple!
}`,
    parts: [],
    expected: "Hello from Arduino Uno R3!\nLED_BUILTIN (pin 13) is ON.",
    exercise: "Change HIGH to LOW and check that the orange L LED on the board stays off.",
    reference: ARD("Uno R3", "hardware/uno-rev3/"),
    q: ["How many analog input pins (10-bit ADC) does the Arduino Uno R3 have?", "6 (A0-A5)", "2 (A0-A1)", "14 (D0-D13)", "The Uno R3 exposes six analog inputs labeled A0 through A5, returning values 0-1023."],
  },
  {
    id: 1,
    title: "setup() and loop()",
    heading: "How every sketch executes",
    example: "Startup banner & heartbeat counter",
    detail: "setup() runs once after power-on or reset; loop() repeats forever.",
    plain:
      "Unlike a normal C program that starts in main() and exits, Arduino programs stay awake forever. setup() runs one time when the board powers up or resets—use it to configure pins and start Serial. Then loop() runs over and over continuously, making it ideal for checking sensors and updating LEDs.",
    keywords: {
      "setup()": "Runs once when the board starts or the Reset button is pressed.",
      "loop()": "Runs repeatedly forever after setup() finishes.",
      "Serial.begin(9600)": "Opens USB serial communication at 9600 bits per second.",
    },
    code: `int count = 0;

void setup() {
  Serial.begin(9600);
  Serial.println("=== Board Started ===");
}

void loop() {
  count++;
  Serial.print("Loop #");
  Serial.println(count);
  delay(800);
}`,
    parts: [],
    expected: "=== Board Started ===\nLoop #1\nLoop #2\nLoop #3",
    exercise: "Change delay(800) to delay(300) and watch the counter speed up.",
    reference: ARD("Sketch structure", "programming/language-reference/structure/sketch/setup/"),
    q: ["How many times does setup() run after powering on the Arduino?", "Once", "Every second", "Forever", "setup() runs a single time on power-up or reset before loop() takes over."],
  },
  {
    id: 2,
    title: "Blink the onboard LED",
    heading: "The Hello World of hardware",
    example: "Blink pin 13 every 500 ms",
    detail: "Switch LED_BUILTIN between HIGH and LOW with delay().",
    plain:
      "Blinking an LED proves your code, wiring and timing all work. First tell the Uno that pin 13 is an OUTPUT inside setup(). Inside loop(), digitalWrite(13, HIGH) sends 5V to turn the LED on, delay(500) waits half a second, and digitalWrite(13, LOW) turns it off.",
    keywords: {
      pinMode: "Configures a pin as INPUT, INPUT_PULLUP or OUTPUT.",
      digitalWrite: "Sets an output pin to HIGH (5V) or LOW (0V).",
      "delay(ms)": "Pauses the sketch for the given number of milliseconds.",
    },
    code: `void setup() {
  pinMode(13, OUTPUT);
}

void loop() {
  digitalWrite(13, HIGH);
  delay(500);
  digitalWrite(13, LOW);
  delay(500);
}`,
    parts: [],
    expected: "Onboard L LED (pin 13) blinks ON and OFF every 0.5 seconds.",
    exercise: "Create a quick double-blink pattern like a camera flash.",
    reference: ARD("Blink example", "built-in-examples/basics/Blink/"),
    q: ["What does digitalWrite(13, HIGH) output on an Arduino Uno R3?", "5V", "0V", "3.3V PWM", "On the 5V Uno R3, HIGH drives an OUTPUT pin to approximately 5 volts."],
  },
  {
    id: 3,
    title: "External LED & resistor",
    heading: "Wire your first breadboard circuit",
    example: "Green LED on pin 8",
    detail: "Always protect an LED with a current-limiting resistor (220-330 ohms).",
    plain:
      "Connecting an LED directly to 5V draws too much current and can burn out both the LED and the Uno pin (20 mA recommended per pin). Place a 220 ohm resistor in series between pin 8 and the LED anode (+, long leg), and connect the cathode (-, flat edge) to GND.",
    keywords: {
      Anode: "The positive longer leg of an LED wired toward the pin/resistor.",
      Cathode: "The negative shorter leg of an LED wired to GND.",
      "220 ohm resistor": "Limits LED current safely below the Uno's 20 mA pin limit.",
    },
    code: `const int LED_PIN = 8;

void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  digitalWrite(LED_PIN, HIGH);
  Serial.println("LED ON");
  delay(700);
  digitalWrite(LED_PIN, LOW);
  Serial.println("LED OFF");
  delay(700);
}`,
    parts: [{ type: "led", id: "led1", pin: 8, color: "green", label: "Green LED" }],
    expected: "LED ON\nLED OFF",
    exercise: "Move LED_PIN to 7 and change the wire or color to watch it blink.",
    reference: guides["led"],
    q: ["Why do we put a 220 ohm resistor in series with an LED?", "To limit current safely", "To raise voltage to 12V", "To invert HIGH and LOW", "Without a resistor, an LED draws excessive current and can damage the LED or microcontroller pin."],
  },
  {
    id: 4,
    title: "Pushbutton & INPUT_PULLUP",
    heading: "Read a button without floating noise",
    example: "Press button on pin 2 to light LED",
    detail: "INPUT_PULLUP enables the Uno's built-in resistor so unpressed reads HIGH.",
    plain:
      "An unconnected input pin picks up stray electrical noise and flips randomly between HIGH and LOW. Setting pinMode(2, INPUT_PULLUP) connects an internal resistor to 5V. When you wire the button between pin 2 and GND, unpressed reads HIGH and pressed reads LOW (active-low).",
    keywords: {
      INPUT_PULLUP: "Turns on the internal pull-up resistor so unpressed pins read HIGH.",
      digitalRead: "Reads HIGH or LOW from a digital input pin.",
      "Active-low": "Button reads LOW when pressed because it connects the pin to GND.",
    },
    code: `const int BTN = 2;
const int LED = 9;

void setup() {
  pinMode(BTN, INPUT_PULLUP);
  pinMode(LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int pressed = (digitalRead(BTN) == LOW);
  digitalWrite(LED, pressed ? HIGH : LOW);
  if (pressed) {
    Serial.println("Button pressed!");
  }
  delay(120);
}`,
    parts: [
      { type: "button", id: "btn1", pin: 2, color: "red", label: "Pushbutton (D2)" },
      { type: "led", id: "led1", pin: 9, color: "red", label: "LED (D9)" },
    ],
    expected: "Click/hold the red button in the simulator to turn on the LED.",
    exercise: "Reverse the logic so the LED stays ON normally and turns OFF while held.",
    reference: ARD("InputPullupSerial", "built-in-examples/digital/InputPullupSerial/"),
    q: ["With INPUT_PULLUP and a button wired to GND, what does digitalRead return when pressed?", "LOW", "HIGH", "512", "Pressing the button connects the pin directly to ground, pulling it LOW."],
  },
  {
    id: 5,
    title: "Serial Monitor debugging",
    heading: "Print sensor logs & status messages",
    example: "Formatted status telemetry at 9600 baud",
    detail: "Use Serial.print() to stay on one line and Serial.println() to add a newline.",
    plain:
      "Microcontrollers have no screen, so the USB Serial Monitor is your window into what the Uno is thinking. Serial.begin(9600) sets the speed in baud (bits per second). Match the baud rate dropdown in your Serial Monitor so characters do not look scrambled.",
    keywords: {
      "Baud rate": "Communication speed in bits per second; both sides must match.",
      "Serial.print": "Writes text or numbers without starting a new line.",
      "Serial.println": "Writes text or numbers followed by a newline.",
    },
    code: `unsigned long ticks = 0;

void setup() {
  Serial.begin(9600);
  Serial.println("Telemetry online @ 9600 baud");
}

void loop() {
  ticks++;
  Serial.print("uptime=");
  Serial.print(millis());
  Serial.print("ms | tick=");
  Serial.println(ticks);
  delay(1000);
}`,
    parts: [],
    expected: "Telemetry online @ 9600 baud\nuptime=0ms | tick=1",
    exercise: "Print the uptime in seconds by dividing millis() by 1000.",
    reference: ARD("Serial", "programming/language-reference/functions/communication/serial/"),
    q: ["What happens if Serial.begin(9600) and the monitor use different baud rates?", "Output looks garbled or unreadable", "The Uno turns off", "Pins switch to analog mode", "Sender and receiver must agree on the bit timing (baud rate) to decode bytes correctly."],
  },
  {
    id: 6,
    title: "PWM LED fading",
    heading: "Simulate analog brightness on ~ pins",
    example: "Breathing amber LED on pin ~9",
    detail: "analogWrite(pin, 0..255) varies the duty cycle rapidly.",
    plain:
      "Digital pins can only output 0V or 5V, so Arduino fakes dimming with Pulse Width Modulation (PWM): turning the pin on and off hundreds of times per second. On Uno R3, PWM works on pins 3, 5, 6, 9, 10 and 11 (marked ~). A value of 0 is off, 127 is half brightness and 255 is full on.",
    keywords: {
      PWM: "Pulse Width Modulation: rapid switching whose average voltage sets brightness.",
      analogWrite: "Writes a duty cycle from 0 (0%) to 255 (100%) on a ~PWM pin.",
      "Duty cycle": "Percentage of each pulse cycle spent HIGH.",
    },
    code: `const int LED = 9; // PWM pin (~)
int brightness = 0;
int step = 15;

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  analogWrite(LED, brightness);
  brightness += step;
  if (brightness <= 0 || brightness >= 255) {
    brightness = constrain(brightness, 0, 255);
    step = -step;
  }
  delay(60);
}`,
    parts: [{ type: "led", id: "led1", pin: 9, color: "yellow", label: "PWM LED (~D9)" }],
    expected: "Yellow LED smoothly fades up and down.",
    exercise: "Try changing step from 15 to 5 for a slower breathing effect.",
    reference: ARD("Fade example", "built-in-examples/basics/Fade/"),
    q: ["Which pins support hardware PWM (analogWrite) on an Arduino Uno R3?", "3, 5, 6, 9, 10, 11", "A0-A5", "0, 1, 2, 4, 7, 8", "Only the six ~-marked pins (3, 5, 6, 9, 10, 11) provide hardware PWM on Uno R3."],
  },
  {
    id: 7,
    title: "Read a potentiometer",
    heading: "10-bit analog input on A0",
    example: "Dial voltage & raw ADC reading",
    detail: "analogRead(A0) returns 0 for 0V up to 1023 for 5V.",
    plain:
      "A potentiometer is a variable voltage divider knob. Wired between 5V and GND, its middle wiper sends 0V to 5V into pin A0. The Uno's 10-bit ADC converts that voltage into an integer from 0 to 1023. Multiply by (5.0 / 1023.0) to recover the actual voltage.",
    keywords: {
      analogRead: "Samples an analog pin and returns 0 to 1023.",
      ADC: "Analog-to-Digital Converter; 10-bit resolution means 1024 steps.",
      Potentiometer: "Adjustable 3-pin knob producing a smooth variable voltage.",
    },
    code: `const int POT = A0;

void setup() {
  Serial.begin(9600);
}

void loop() {
  int raw = analogRead(POT);
  float volts = raw * (5.0 / 1023.0);
  Serial.print("raw=");
  Serial.print(raw);
  Serial.print("  voltage=");
  Serial.print(volts);
  Serial.println(" V");
  delay(350);
}`,
    parts: [{ type: "pot", id: "pot1", pin: "A0", label: "Potentiometer (A0)", value: 512 }],
    expected: "Drag the potentiometer knob to see raw (0-1023) and voltage change live.",
    exercise: "Turn the knob to 512 and confirm the voltage reads about 2.50 V.",
    reference: ARD("AnalogReadSerial", "built-in-examples/basics/AnalogReadSerial/"),
    q: ["What value does analogRead(A0) return when the pin receives 5V?", "1023", "255", "5", "A 10-bit ADC outputs values from 0 (0V) to 2^10 - 1 = 1023 (5V)."],
  },
  {
    id: 8,
    title: "map() and constrain()",
    heading: "Convert sensor ranges cleanly",
    example: "Knob dimmer using map()",
    detail: "Rescale 0-1023 analog input into 0-255 PWM brightness.",
    plain:
      "Sensors rarely output the exact range your actuator needs. analogRead gives 0-1023, while analogWrite expects 0-255. map(value, fromLow, fromHigh, toLow, toHigh) rescales cleanly in one line. Wrap it with constrain(val, 0, 255) to guarantee values never exceed safe bounds.",
    keywords: {
      "map()": "Linearly rescales a number from one range to another.",
      "constrain()": "Clamps a number so it stays between a minimum and maximum.",
      Scaling: "Converting raw ADC units into brightness, percent or angle.",
    },
    code: `const int POT = A0;
const int LED = 9;

void setup() {
  pinMode(LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int raw = analogRead(POT);
  int pwm = constrain(map(raw, 0, 1023, 0, 255), 0, 255);
  analogWrite(LED, pwm);
  Serial.print("raw=");
  Serial.print(raw);
  Serial.print(" -> pwm=");
  Serial.println(pwm);
  delay(200);
}`,
    parts: [
      { type: "pot", id: "pot1", pin: "A0", label: "Dimmer Knob (A0)", value: 380 },
      { type: "led", id: "led1", pin: 9, color: "green", label: "LED (~D9)" },
    ],
    expected: "Slide the knob from 0 to 1023 to dim or brighten the green LED.",
    exercise: "Map the knob to 0-100 and print it as a percentage.",
    reference: ARD("map()", "programming/language-reference/functions/math/map/"),
    q: ["What does map(512, 0, 1023, 0, 100) return approximately?", "50", "512", "100", "512 is right in the middle of 0-1023, so it maps to about 50%."],
  },
  {
    id: 9,
    title: "Traffic light controller",
    heading: "Coordinate multiple digital outputs",
    example: "Red, yellow and green intersection cycle",
    detail: "Only one light should be active at each phase of the sequence.",
    plain:
      "Multi-output projects use clear helper states so you never accidentally leave two conflicting LEDs on. Putting each light on its own pin (red D10, yellow D9, green D8) lets you step cleanly through Red -> Green -> Yellow -> Red just like a real road signal.",
    keywords: {
      "Multiple outputs": "Assigning distinct digital pins to separate LEDs or relays.",
      Sequence: "Ordered timing steps that repeat inside loop().",
      "State clarity": "Explicitly turning off the previous light when switching phases.",
    },
    code: `const int RED = 10;
const int YEL = 9;
const int GRN = 8;

void setup() {
  pinMode(RED, OUTPUT);
  pinMode(YEL, OUTPUT);
  pinMode(GRN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  digitalWrite(RED, HIGH);
  digitalWrite(YEL, LOW);
  digitalWrite(GRN, LOW);
  Serial.println("STOP (Red)");
  delay(1500);

  digitalWrite(RED, LOW);
  digitalWrite(GRN, HIGH);
  Serial.println("GO (Green)");
  delay(1500);

  digitalWrite(GRN, LOW);
  digitalWrite(YEL, HIGH);
  Serial.println("CAUTION (Yellow)");
  delay(700);
}`,
    parts: [
      { type: "led", id: "r", pin: 10, color: "red", label: "Red (D10)" },
      { type: "led", id: "y", pin: 9, color: "yellow", label: "Yellow (D9)" },
      { type: "led", id: "g", pin: 8, color: "green", label: "Green (D8)" },
    ],
    expected: "STOP (Red) -> GO (Green) -> CAUTION (Yellow)",
    exercise: "Add a short Red+Yellow phase before turning Green.",
    reference: ARD("Digital I/O", "programming/language-reference/functions/digital-io/digitalwrite/"),
    q: ["Why should you explicitly write LOW to the previous LED when changing phases?", "So two lights do not stay lit together", "To reduce baud rate", "To reset millis()", "Pins remember their last output state until you explicitly change them."],
  },
  {
    id: 10,
    title: "Button toggle & debouncing",
    heading: "Detect clean single presses",
    example: "Latching room light switch",
    detail: "Track the previous button reading to toggle only on a fresh press.",
    plain:
      "Mechanical buttons bounce rapidly for 5-20 ms when pressed, creating multiple fake clicks. Comparing lastState with currentState catches the exact moment the button transitions from HIGH to LOW (falling edge), and a short debounce delay ignores mechanical chatter.",
    keywords: {
      "Edge detection": "Triggering only when a signal changes from HIGH to LOW.",
      Debounce: "Short wait (20-50 ms) that ignores mechanical switch bounce.",
      Toggle: "Flipping a boolean state with state = !state.",
    },
    code: `const int BTN = 2;
const int LED = 8;
int lastBtn = HIGH;
bool ledOn = false;

void setup() {
  pinMode(BTN, INPUT_PULLUP);
  pinMode(LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int now = digitalRead(BTN);
  if (lastBtn == HIGH && now == LOW) {
    ledOn = !ledOn;
    digitalWrite(LED, ledOn ? HIGH : LOW);
    Serial.println(ledOn ? "Light: ON" : "Light: OFF");
    delay(50); // simple debounce
  }
  lastBtn = now;
  delay(20);
}`,
    parts: [
      { type: "button", id: "btn1", pin: 2, color: "green", label: "Toggle (D2)" },
      { type: "led", id: "led1", pin: 8, color: "blue", label: "Room LED (D8)" },
    ],
    expected: "Each click toggles the blue LED between ON and OFF.",
    exercise: "Count total clicks and print the count each time it toggles.",
    reference: ARD("Debounce", "built-in-examples/digital/Debounce/"),
    q: ["What causes a mechanical pushbutton to register several presses from one click?", "Contact bounce", "PWM frequency", "Serial timeout", "Metal contacts physically vibrate briefly when closing, creating rapid HIGH/LOW spikes."],
  },
  {
    id: 11,
    title: "Serial command controller",
    heading: "Control hardware from your keyboard",
    example: "Type 1 or 0 in Serial Monitor",
    detail: "Serial.available() tells you when a new byte has arrived.",
    plain:
      "Serial works both ways! Check Serial.available() > 0 before calling Serial.read() so your program does not pause waiting for input. Send '1' to turn the LED on, '0' to turn it off, or '?' to print status right from the Serial Monitor input box.",
    keywords: {
      "Serial.available()": "Returns the number of unread bytes waiting in the serial buffer.",
      "Serial.read()": "Reads and removes the next incoming character byte.",
      "Protocol": "Simple agreement on what commands like '1' and '0' mean.",
    },
    code: `const int LED = 9;
bool on = false;

void setup() {
  pinMode(LED, OUTPUT);
  Serial.begin(9600);
  Serial.println("Type 1 (ON), 0 (OFF) or ? (status)");
}

void loop() {
  if (Serial.available() > 0) {
    char cmd = Serial.read();
    if (cmd == '1') {
      on = true;
      digitalWrite(LED, HIGH);
      Serial.println("LED turned ON");
    } else if (cmd == '0') {
      on = false;
      digitalWrite(LED, LOW);
      Serial.println("LED turned OFF");
    } else if (cmd == '?') {
      Serial.println(on ? "Status: ON" : "Status: OFF");
    }
  }
  delay(30);
}`,
    parts: [{ type: "led", id: "led1", pin: 9, color: "green", label: "LED (D9)" }],
    expected: "Send 1, 0, or ? from the Serial input box below the monitor.",
    exercise: "Add a 'b' command that blinks the LED twice.",
    reference: ARD("SerialEvent / Read", "programming/language-reference/functions/communication/serial/read/"),
    q: ["Why should you check Serial.available() > 0 before calling Serial.read()?", "To confirm a byte is waiting to be read", "To clear the EEPROM", "To set pinMode automatically", "Calling Serial.read() on an empty buffer returns -1 instead of real command data."],
  },
  {
    id: 12,
    title: "Piezo buzzer & tone()",
    heading: "Play notes and alert beeps",
    example: "Three-note C-E-G startup chime",
    detail: "tone(pin, freq, duration) plays a square wave in Hertz.",
    plain:
      "A passive piezo buzzer vibrates at the frequency of the electrical signal you send it. tone(8, 262, 250) plays middle C (262 Hz) for 250 ms. Call noTone(8) whenever you want to stop a continuous tone cleanly.",
    keywords: {
      "tone()": "Generates a square wave of a chosen frequency (Hz) on a pin.",
      "noTone()": "Stops the tone signal currently playing on that pin.",
      "Hertz (Hz)": "Vibrations per second; higher Hz produces a higher pitch.",
    },
    code: `const int BUZZER = 8;

void setup() {
  pinMode(BUZZER, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  Serial.println("Playing C-E-G chime...");
  tone(BUZZER, 262, 250);
  delay(320);
  tone(BUZZER, 330, 250);
  delay(320);
  tone(BUZZER, 392, 350);
  delay(1200);
}`,
    parts: [{ type: "buzzer", id: "bz1", pin: 8, label: "Piezo Buzzer (D8)" }],
    expected: "Buzzer pulses visually (and plays audio if Sound is unmuted).",
    exercise: "Add 523 Hz (high C) as a fourth note in the chime.",
    reference: ARD("tone()", "programming/language-reference/functions/advanced-io/tone/"),
    q: ["What unit is the frequency argument in tone(8, 440)?", "Hertz (Hz)", "Milliseconds", "Volts", "440 Hz is the musical pitch A4 (440 cycles per second)."],
  },
  {
    id: 13,
    title: "RGB LED color mixing",
    heading: "Blend red, green and blue with PWM",
    example: "Smooth color cycle on ~D11, ~D10, ~D9",
    detail: "One RGB package holds three tiny LEDs driven by three PWM pins.",
    plain:
      "An RGB LED combines red, green and blue diodes in a single lens. By driving each leg with analogWrite (0-255), you can mix millions of colors: (255, 0, 0) is red, (255, 165, 0) is orange, (0, 255, 255) is cyan and (255, 255, 255) is white.",
    keywords: {
      "RGB LED": "Three LED channels (Red, Green, Blue) inside one component.",
      "Additive mixing": "Combining light channels creates yellow, cyan, purple and white.",
      "Common cathode": "Shared negative leg connected to GND; HIGH turns colors on.",
    },
    code: `const int R = 11, G = 10, B = 9;

void setColor(int r, int g, int b) {
  analogWrite(R, r);
  analogWrite(G, g);
  analogWrite(B, b);
}

void setup() {
  pinMode(R, OUTPUT);
  pinMode(G, OUTPUT);
  pinMode(B, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  Serial.println("Color: Red");
  setColor(255, 0, 0); delay(700);
  Serial.println("Color: Cyan");
  setColor(0, 255, 255); delay(700);
  Serial.println("Color: Orange");
  setColor(255, 110, 0); delay(700);
  Serial.println("Color: Violet");
  setColor(160, 60, 255); delay(700);
}`,
    parts: [{ type: "rgb", id: "rgb1", pins: [11, 10, 9], label: "RGB LED (11,10,9)" }],
    expected: "RGB LED cycles through Red, Cyan, Orange and Violet.",
    exercise: "Add a pure White color step (255, 255, 255).",
    reference: guides["rgb-led"],
    q: ["What color does an RGB LED produce with analogWrite(R,255), analogWrite(G,255), analogWrite(B,0)?", "Yellow", "Magenta", "Cyan", "Red light combined with green light appears yellow in additive color mixing."],
  },
  {
    id: 14,
    title: "Threshold alarm with buzzer",
    heading: "Combine analog input, LED and audio alert",
    example: "Over-temperature knob alarm",
    detail: "Trigger flashing red LED and warning beep above a safe limit.",
    plain:
      "Real embedded systems connect inputs to decisions and outputs. Here, the potentiometer acts as a sensor reading. Whenever the reading crosses 700, the Uno raises an alarm with both a visual red LED and a piezo beep—otherwise it stays quiet and safe.",
    keywords: {
      Threshold: "Cutoff value where system behavior switches from normal to alert.",
      Hysteresis: "Optional gap between alarm-on and alarm-off levels to stop flicker.",
      "Fail-safe": "Clear quiet state when readings are below the danger threshold.",
    },
    code: `const int SENSOR = A0;
const int ALERT_LED = 10;
const int BUZZER = 8;

void setup() {
  pinMode(ALERT_LED, OUTPUT);
  pinMode(BUZZER, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int val = analogRead(SENSOR);
  if (val > 700) {
    digitalWrite(ALERT_LED, HIGH);
    tone(BUZZER, 880, 150);
    Serial.print("ALARM! reading=");
    Serial.println(val);
  } else {
    digitalWrite(ALERT_LED, LOW);
    noTone(BUZZER);
    Serial.print("OK reading=");
    Serial.println(val);
  }
  delay(350);
}`,
    parts: [
      { type: "pot", id: "pot1", pin: "A0", label: "Sensor Level (A0)", value: 450 },
      { type: "led", id: "led1", pin: 10, color: "red", label: "Alert LED (D10)" },
      { type: "buzzer", id: "bz1", pin: 8, label: "Buzzer (D8)" },
    ],
    expected: "Slide the sensor above 700 to trigger the red alert LED and buzzer.",
    exercise: "Lower the threshold to 500 and change the beep pitch to 1200 Hz.",
    reference: ARD("toneMultiple", "built-in-examples/digital/toneMultiple/"),
    q: ["What function immediately silences a continuous buzzer tone on pin 8?", "noTone(8)", "digitalRead(8)", "analogWrite(8, 255)", "noTone(pin) stops the timer square wave driving the buzzer."],
  },
  {
    id: 15,
    title: "Servo motor sweep",
    heading: "Control exact angles (0-180 degrees)",
    example: "Barrier gate sweep on pin 9",
    detail: "The Servo library translates angles into precision control pulses.",
    plain:
      "Hobby servo motors turn to a specific angle and hold it. Include <Servo.h>, attach the servo signal wire to pin 9, and call servo.write(angle) with 0 to 180 degrees. Remember: on Uno R3, using Servo disables analogWrite PWM on pins 9 and 10.",
    keywords: {
      "Servo.h": "Standard Arduino library for hobby servo motors.",
      "attach(pin)": "Connects a Servo object to its control pin.",
      "write(angle)": "Commands the servo horn to move between 0 and 180 degrees.",
    },
    code: `#include <Servo.h>
Servo gate;

void setup() {
  gate.attach(9);
  Serial.begin(9600);
}

void loop() {
  for (int angle = 0; angle <= 180; angle += 30) {
    gate.write(angle);
    Serial.print("Angle: ");
    Serial.println(angle);
    delay(350);
  }
  for (int angle = 180; angle >= 0; angle -= 30) {
    gate.write(angle);
    delay(250);
  }
}`,
    parts: [{ type: "servo", id: "sv1", pin: 9, label: "Servo (D9)" }],
    expected: "Servo horn sweeps smoothly from 0° to 180° and back.",
    exercise: "Park the gate at 90° (half open) after every sweep.",
    reference: ARD("Servo library", "libraries/servo/"),
    q: ["What angle range does servo.write(angle) accept on a standard servo?", "0 to 180 degrees", "0 to 1023", "0 to 255", "Standard hobby servos rotate across 0° to 180°."],
  },
  {
    id: 16,
    title: "Potentiometer-controlled servo",
    heading: "Real-time steering knob",
    example: "Dial on A0 moves servo on D9",
    detail: "Combine analogRead() and map() for live mechanical positioning.",
    plain:
      "Mapping the potentiometer (0-1023) to servo angles (0-180) creates an instant manual controller—like a camera pan dial or robot arm joint. Keeping the delay short (40 ms) makes movement feel responsive.",
    keywords: {
      "map(v,0,1023,0,180)": "Converts 10-bit ADC readings directly into servo degrees.",
      Feedback: "Seeing the servo mirror your input knob in real time.",
    },
    code: `#include <Servo.h>
Servo arm;
const int POT = A0;

void setup() {
  arm.attach(9);
  Serial.begin(9600);
}

void loop() {
  int raw = analogRead(POT);
  int angle = map(raw, 0, 1023, 0, 180);
  arm.write(angle);
  Serial.print("Pot=");
  Serial.print(raw);
  Serial.print(" -> ");
  Serial.print(angle);
  Serial.println(" deg");
  delay(120);
}`,
    parts: [
      { type: "pot", id: "pot1", pin: "A0", label: "Steering Dial (A0)", value: 512 },
      { type: "servo", id: "sv1", pin: 9, label: "Servo Arm (D9)" },
    ],
    expected: "Drag the dial to rotate the servo horn live between 0° and 180°.",
    exercise: "Reverse the mapping to (raw, 0, 1023, 180, 0) so turning right moves left.",
    reference: ARD("Servo Knob", "built-in-examples/"),
    q: ["Which line maps a 0-1023 reading to a 0-180 servo angle?", "map(raw, 0, 1023, 0, 180)", "constrain(raw, 0, 180)", "analogWrite(9, raw)", "map() rescales proportionally across the full 0-180 degree range."],
  },
  {
    id: 17,
    title: "16x2 I2C LCD display",
    heading: "Show live text with just two signal wires",
    example: "Two-line greeting & counter",
    detail: "I2C uses A4 (SDA) and A5 (SCL) on the Arduino Uno R3.",
    plain:
      "A standard 16x2 character LCD shows 16 characters across 2 rows. With an I2C backpack adapter (usually address 0x27), you only need four wires total: VCC (5V), GND, SDA (A4) and SCL (A5). Call lcd.setCursor(col, row) before lcd.print() to position text cleanly.",
    keywords: {
      I2C: "Two-wire bus using SDA (A4) and SCL (A5) on the Uno R3.",
      "0x27": "Common I2C address for PCF8574 LCD backpacks.",
      setCursor: "Moves the print position to (column 0-15, row 0-1).",
    },
    code: `#include <Wire.h>
#include <LiquidCrystal_I2C.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);
int sec = 0;

void setup() {
  lcd.init();
  lcd.backlight();
  lcd.setCursor(0, 0);
  lcd.print("Codnivo Uno R3");
}

void loop() {
  lcd.setCursor(0, 1);
  lcd.print("Uptime: ");
  lcd.print(sec);
  lcd.print("s   ");
  sec++;
  delay(1000);
}`,
    parts: [{ type: "lcd", id: "lcd1", label: "LCD1602 I2C (A4/A5)" }],
    expected: "LCD displays 'Codnivo Uno R3' on line 1 and ticking seconds on line 2.",
    exercise: "Print your own name on the first line using setCursor(0, 0).",
    reference: guides["lcd1602"],
    q: ["Which Uno R3 pins carry hardware I2C signals (SDA and SCL)?", "A4 (SDA) and A5 (SCL)", "D0 and D1", "D9 and D10", "On the Arduino Uno R3, A4 is SDA and A5 is SCL (also duplicated near AREF)."],
  },
  {
    id: 18,
    title: "HC-SR04 ultrasonic sensor",
    heading: "Measure distance using sound echoes",
    example: "Live rangefinder in centimeters",
    detail: "Send a 10 us pulse on TRIG (D3) and measure ECHO (D4) with pulseIn().",
    plain:
      "The HC-SR04 sends a high-frequency ultrasonic chirp and times how long the echo takes to bounce back. Since sound travels about 0.0343 cm per microsecond (there and back), multiply the duration by 0.0343 / 2 (or divide by 58) to get distance in centimeters.",
    keywords: {
      "TRIG / ECHO": "TRIG starts the ping; ECHO stays HIGH during the round-trip time.",
      "pulseIn()": "Measures how many microseconds a pin stays HIGH or LOW.",
      "duration / 58": "Quick formula converting echo microseconds into centimeters.",
    },
    code: `const int TRIG = 3;
const int ECHO = 4;

void setup() {
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  Serial.begin(9600);
}

void loop() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);

  unsigned long duration = pulseIn(ECHO, HIGH, 30000);
  if (duration == 0) {
    Serial.println("No echo");
    delay(400);
    return;
  }
  int cm = duration * 0.034 / 2;
  Serial.print("Distance: ");
  Serial.print(cm);
  Serial.println(" cm");
  delay(400);
}`,
    parts: [{ type: "ultrasonic", id: "us1", trigPin: 3, echoPin: 4, label: "HC-SR04 (D3/D4)", distance: 85 }],
    expected: "Drag the Distance slider (2-400 cm), then simulate a lost echo. Serial should report No echo until the signal returns.",
    exercise: "Print 'TOO CLOSE' whenever cm < 25.",
    reference: guides["hc-sr04"],
    q: ["Why do we divide the sound travel distance by 2 in HC-SR04 calculations?", "The wave travels out to the object and back", "Because Uno runs at 5V", "To convert mm to cm", "Echo time includes both the outbound chirp and the return reflection."],
  },
  {
    id: 19,
    title: "DHT22 temperature & humidity",
    heading: "Read digital climate telemetry",
    example: "Weather sensor on pin 2",
    detail: "Use readTemperature() and readHumidity() from the DHT library.",
    plain:
      "The DHT22 outputs calibrated digital temperature (-40 to 80 °C) and relative humidity (0 to 100%) on a single data pin. Unlike analog sensors, you do not need an ADC pin—wire DATA to D2 and check isnan() to catch bad reads cleanly.",
    keywords: {
      DHT22: "Digital sensor providing accurate temperature and humidity.",
      "isnan()": "Checks if a sensor reading failed (Not a Number).",
      "Single-wire": "Transfers bits over one data line (D2) with precise timing.",
    },
    code: `#include <DHT.h>
#define DHTPIN 2
#define DHTTYPE DHT22
DHT dht(DHTPIN, DHTTYPE);

void setup() {
  dht.begin();
  Serial.begin(9600);
}

void loop() {
  float t = dht.readTemperature();
  float h = dht.readHumidity();
  if (isnan(t) || isnan(h)) {
    Serial.println("DHT read failed!");
  } else {
    Serial.print("Temp: ");
    Serial.print(t);
    Serial.print(" C | Humidity: ");
    Serial.print(h);
    Serial.println(" %");
  }
  delay(800);
}`,
    parts: [{ type: "dht22", id: "dht1", pin: 2, label: "DHT22 (D2)", temp: 26, humidity: 58 }],
    expected: "Adjust Temperature and Humidity sliders to watch live telemetry.",
    exercise: "Print Fahrenheit using (t * 9.0 / 5.0) + 32.",
    reference: guides["dht22"],
    q: ["Why should you check isnan(t) after reading a DHT22 sensor?", "To detect a failed or timed-out read", "To convert Celsius to Kelvin", "To reset the baud rate", "If the sensor fails to reply cleanly, DHT returns NaN instead of valid temperature data."],
  },
  {
    id: 20,
    title: "Automated cooling fan LED",
    heading: "Closed-loop sensor control",
    example: "DHT22 triggers fan indicator above 30 °C",
    detail: "Combine a digital sensor with an output decision automatically.",
    plain:
      "Most real IoT devices run a sense -> decide -> act loop: read the environment, compare to a target setpoint, and switch an actuator. Using a small deadband (turn ON above 30 °C, OFF below 28 °C) prevents rapid clicking near the threshold.",
    keywords: {
      Setpoint: "Target temperature where cooling turns on.",
      Hysteresis: "Using separate ON (30 C) and OFF (28 C) limits to avoid flicker.",
      Actuator: "Output device (fan, relay, LED, servo) driven by your logic.",
    },
    code: `#include <DHT.h>
DHT dht(2, DHT22);
const int FAN_LED = 10;
bool cooling = false;

void setup() {
  dht.begin();
  pinMode(FAN_LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  float t = dht.readTemperature();
  if (t >= 30.0) cooling = true;
  else if (t <= 28.0) cooling = false;

  digitalWrite(FAN_LED, cooling ? HIGH : LOW);
  Serial.print(t);
  Serial.println(cooling ? " C -> Cooling ON" : " C -> Idle");
  delay(600);
}`,
    parts: [
      { type: "dht22", id: "dht1", pin: 2, label: "DHT22 (D2)", temp: 27, humidity: 50 },
      { type: "led", id: "fan", pin: 10, color: "blue", label: "Fan Relay (D10)" },
    ],
    expected: "Raise Temp to 31 °C (ON), then lower to 29 °C (stays ON!), then 27 °C (OFF).",
    exercise: "Raise the ON setpoint to 35 °C and OFF to 32 °C.",
    reference: ARD("If statement", "built-in-examples/control-structures/IfStatementConditional/"),
    q: ["What happens at 29 °C when cooling turns ON at 30 °C and OFF at 28 °C?", "It stays in its previous state", "It always turns ON", "It blinks continuously", "That 2 °C hysteresis band stops the fan from chattering on and off near 30 °C."],
  },
  {
    id: 21,
    title: "LED chaser with arrays",
    heading: "Clean loops instead of copy-pasted pins",
    example: "4-LED scanner across D8-D11",
    detail: "Store pin numbers in an array and animate with a for loop.",
    plain:
      "When controlling four or ten LEDs, repeating pinMode and digitalWrite gets messy fast. Put the pins in an array like int pins[] = {8, 9, 10, 11}; and loop over them once in setup() and once in loop(). Changing a pin only takes one edit.",
    keywords: {
      Array: "Ordered list of pin numbers accessed by index 0..count-1.",
      "for loop": "Walks cleanly through every LED pin in order.",
      Maintainable: "Adding a 5th LED only requires updating the array.",
    },
    code: `int pins[] = {8, 9, 10, 11};
const int COUNT = 4;

void setup() {
  for (int i = 0; i < COUNT; i++) {
    pinMode(pins[i], OUTPUT);
  }
}

void loop() {
  for (int i = 0; i < COUNT; i++) {
    digitalWrite(pins[i], HIGH);
    delay(180);
    digitalWrite(pins[i], LOW);
  }
  for (int i = COUNT - 2; i >= 1; i--) {
    digitalWrite(pins[i], HIGH);
    delay(180);
    digitalWrite(pins[i], LOW);
  }
}`,
    parts: [
      { type: "led", id: "l1", pin: 8, color: "red", label: "D8" },
      { type: "led", id: "l2", pin: 9, color: "yellow", label: "D9" },
      { type: "led", id: "l3", pin: 10, color: "green", label: "D10" },
      { type: "led", id: "l4", pin: 11, color: "blue", label: "D11" },
    ],
    expected: "Four LEDs chase back and forth smoothly like a scanner.",
    exercise: "Speed up the scanner to delay(90).",
    reference: ARD("Arrays example", "built-in-examples/control-structures/Arrays/"),
    q: ["How do you access the first pin in int pins[] = {8, 9, 10, 11};?", "pins[0]", "pins[1]", "pins[4]", "C/Arduino arrays are zero-indexed, so index 0 is 8."],
  },
  {
    id: 22,
    title: "Non-blocking millis()",
    heading: "Blink without freezing your whole board",
    example: "Fast button check + slow LED blink",
    detail: "Replace delay() with timestamp subtraction: millis() - prev >= interval.",
    plain:
      "delay(1000) freezes the entire CPU for one second—buttons feel dead and sensors stop updating. Instead, save the last timestamp in an unsigned long and compare millis() - prev >= interval. Using subtraction handles the 49-day millis() rollover safely!",
    keywords: {
      "millis()": "Returns milliseconds elapsed since the Arduino powered on.",
      "unsigned long": "32-bit nonnegative integer that prevents quick overflow.",
      "Non-blocking": "Lets buttons, Serial and LEDs all stay responsive simultaneously.",
    },
    code: `const int LED = 13;
const int BTN = 2;
unsigned long prev = 0;
bool ledState = false;

void setup() {
  pinMode(LED, OUTPUT);
  pinMode(BTN, INPUT_PULLUP);
  Serial.begin(9600);
}

void loop() {
  unsigned long now = millis();
  if (now - prev >= 600) {
    prev = now;
    ledState = !ledState;
    digitalWrite(LED, ledState ? HIGH : LOW);
  }
  if (digitalRead(BTN) == LOW) {
    Serial.println("Instant button response!");
    delay(150);
  }
}`,
    parts: [{ type: "button", id: "btn1", pin: 2, color: "green", label: "Test BTN (D2)" }],
    expected: "Button prints immediately even while pin 13 blinks every 600 ms.",
    exercise: "Blink at 250 ms without slowing down button detection.",
    reference: ARD("BlinkWithoutDelay", "built-in-examples/digital/BlinkWithoutDelay/"),
    q: ["Why is millis() - prev >= interval preferred over delay(interval)?", "Other tasks keep running responsively", "It uses less flash memory", "It raises PWM voltage", "delay() halts execution; millis() lets loop() continue checking inputs every cycle."],
  },
  {
    id: 23,
    title: "Multi-LED scheduler",
    heading: "Run independent tasks at different rates",
    example: "Red @ 300 ms and Green @ 750 ms",
    detail: "Give each task its own previous timestamp.",
    plain:
      "Once you understand millis(), running two, five or ten independent timers takes zero extra hardware. Track prevRed and prevGreen separately inside loop(). Each task fires right on its own schedule without blocking the others.",
    keywords: {
      "Cooperative multitasking": "Multiple timed jobs sharing loop() politely.",
      "Independent timers": "Separate unsigned long timestamp per task.",
    },
    code: `const int RED = 10;
const int GRN = 8;
unsigned long tRed = 0, tGrn = 0;
bool rOn = false, gOn = false;

void setup() {
  pinMode(RED, OUTPUT);
  pinMode(GRN, OUTPUT);
}

void loop() {
  unsigned long now = millis();
  if (now - tRed >= 300) {
    tRed = now;
    rOn = !rOn;
    digitalWrite(RED, rOn ? HIGH : LOW);
  }
  if (now - tGrn >= 750) {
    tGrn = now;
    gOn = !gOn;
    digitalWrite(GRN, gOn ? HIGH : LOW);
  }
}`,
    parts: [
      { type: "led", id: "r", pin: 10, color: "red", label: "300ms (D10)" },
      { type: "led", id: "g", pin: 8, color: "green", label: "750ms (D8)" },
    ],
    expected: "Red and green LEDs blink completely out of sync on independent schedules.",
    exercise: "Add a yellow LED on pin 9 blinking every 1200 ms.",
    reference: ARD("millis()", "programming/language-reference/functions/time/millis/"),
    q: ["How many timestamps do you need to blink three LEDs at three independent speeds?", "3", "1", "6", "Each independent periodic task needs its own previous-time variable."],
  },
  {
    id: 24,
    title: "Finite state machine (FSM)",
    heading: "Clean mode transitions for real products",
    example: "Pedestrian crossing button controller",
    detail: "Model modes clearly with named states instead of tangled flags.",
    plain:
      "Complex projects become bug-prone when you track five separate booleans. A finite state machine keeps the system in exactly one named state at a time—like CARS_GO, SLOW_DOWN, or WALK—and only switches state on clear events like a button press or timer.",
    keywords: {
      State: "A single well-defined operating mode (e.g. WALK or CARS_GO).",
      Transition: "The rule moving from one state to the next.",
      FSM: "Finite State Machine: structured, predictable embedded logic.",
    },
    code: `const int RED = 10, YEL = 9, GRN = 8, BTN = 2;
int state = 0; // 0=GO, 1=YELLOW, 2=WALK
unsigned long entered = 0;

void showState(int s) {
  digitalWrite(GRN, s == 0 ? HIGH : LOW);
  digitalWrite(YEL, s == 1 ? HIGH : LOW);
  digitalWrite(RED, s == 2 ? HIGH : LOW);
}

void setup() {
  pinMode(RED, OUTPUT);
  pinMode(YEL, OUTPUT);
  pinMode(GRN, OUTPUT);
  pinMode(BTN, INPUT_PULLUP);
  Serial.begin(9600);
  showState(0);
  Serial.println("State: CARS GO (press D2 to cross)");
}

void loop() {
  unsigned long now = millis();
  if (state == 0 && digitalRead(BTN) == LOW) {
    state = 1; entered = now; showState(1);
    Serial.println("State: SLOW DOWN");
  } else if (state == 1 && now - entered >= 1200) {
    state = 2; entered = now; showState(2);
    Serial.println("State: PEDESTRIAN WALK");
  } else if (state == 2 && now - entered >= 2500) {
    state = 0; entered = now; showState(0);
    Serial.println("State: CARS GO");
  }
  delay(20);
}`,
    parts: [
      { type: "button", id: "btn1", pin: 2, color: "yellow", label: "Crosswalk (D2)" },
      { type: "led", id: "r", pin: 10, color: "red", label: "Walk/Stop (D10)" },
      { type: "led", id: "y", pin: 9, color: "yellow", label: "Yellow (D9)" },
      { type: "led", id: "g", pin: 8, color: "green", label: "Cars Go (D8)" },
    ],
    expected: "Cars stay GREEN until you press D2 -> YELLOW -> RED (walk) -> GREEN.",
    exercise: "Log a message when a pedestrian requests crossing.",
    reference: ARD("SwitchCase", "built-in-examples/control-structures/switchCase/"),
    q: ["What is the main advantage of using a finite state machine?", "Exactly one mode is active, avoiding conflicting states", "It doubles clock speed", "It eliminates resistors", "Explicit states prevent impossible combinations like both GO and WALK being active."],
  },
  {
    id: 25,
    title: "External interrupts",
    heading: "React instantaneously on D2 or D3",
    example: "Hardware interrupt pulse counter on INT0",
    detail: "attachInterrupt() runs an ISR the instant a pin edge happens.",
    plain:
      "Even if your loop() is busy with delay() or heavy math, hardware interrupts pause it immediately to run a tiny Interrupt Service Routine (ISR). On Uno R3, only pins D2 (INT0) and D3 (INT1) support attachInterrupt. Mark shared variables volatile and keep ISRs ultra-short (never call delay() inside them!).",
    keywords: {
      attachInterrupt: "Links pin D2 or D3 to an ISR function on RISING/FALLING/CHANGE.",
      ISR: "Interrupt Service Routine; must stay short and fast.",
      volatile: "Tells the compiler a variable may change unexpectedly inside an ISR.",
    },
    code: `const int BTN = 2; // INT0 on Uno R3
volatile int pulses = 0;
int lastShown = -1;

void onPress() {
  pulses++;
}

void setup() {
  pinMode(BTN, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(BTN), onPress, FALLING);
  Serial.begin(9600);
  Serial.println("Interrupt active on pin D2");
}

void loop() {
  if (pulses != lastShown) {
    lastShown = pulses;
    Serial.print("Interrupt count: ");
    Serial.println(pulses);
  }
  delay(80);
}`,
    parts: [{ type: "button", id: "btn1", pin: 2, color: "blue", label: "INT0 Pulse (D2)" }],
    expected: "Every click on D2 increments the counter instantly via ISR.",
    exercise: "Switch FALLING to CHANGE to count both press and release edges.",
    reference: ARD("attachInterrupt()", "programming/language-reference/functions/external-interrupts/attachinterrupt/"),
    q: ["Which Arduino Uno R3 pins support attachInterrupt()?", "D2 and D3", "A0 and A1", "D12 and D13", "The ATmega328P provides external interrupts INT0 on pin 2 and INT1 on pin 3."],
  },
  {
    id: 26,
    title: "Persistent EEPROM storage",
    heading: "Remember values even after power-off",
    example: "Boot counter saved in ATmega328P EEPROM",
    detail: "Uno R3 includes 1 KB of non-volatile EEPROM.",
    plain:
      "Variables in SRAM disappear the moment you unplug USB. EEPROM (1024 bytes on Uno R3) keeps bytes saved without power. Use EEPROM.update() instead of write() on real hardware to reduce wear, since each byte cell handles ~100,000 writes.",
    keywords: {
      EEPROM: "1 KB non-volatile memory inside the Uno R3.",
      "EEPROM.read(addr)": "Reads one byte (0-255) from address 0-1023.",
      "Wear limit": "EEPROM cells are rated for ~100,000 write cycles.",
    },
    code: `#include <EEPROM.h>

void setup() {
  Serial.begin(9600);
  int boots = EEPROM.read(0);
  if (boots >= 255) boots = 0;
  boots++;
  EEPROM.write(0, boots);
  Serial.print("Boot count stored in EEPROM[0]: ");
  Serial.println(boots);
}

void loop() {
  delay(1000);
}`,
    parts: [],
    expected: "Click Reset/Stop & Start again—the stored boot count increases!",
    exercise: "Store a second byte at address 1 representing a device ID.",
    reference: ARD("EEPROM library", "learn/built-in-libraries/eeprom/"),
    q: ["How much EEPROM memory does the Arduino Uno R3 provide?", "1 KB (1024 bytes)", "32 KB", "2 KB", "ATmega328P has 32 KB Flash, 2 KB SRAM and 1 KB EEPROM."],
  },
  {
    id: 27,
    title: "Bitwise flags & AVR ports",
    heading: "Pack 8 outputs into a single byte",
    example: "Bitmask LEDs with bitRead()",
    detail: "Professional embedded firmware packs states and hardware registers into bits.",
    plain:
      "On an 8-bit ATmega328P with only 2 KB of SRAM, storing eight true/false flags in one byte saves memory. Arduino provides helpers like bitRead(), bitSet(), bitClear() and bitWrite()—the same concepts behind AVR port registers (DDRB / PORTB) used for ultra-fast pin switching.",
    keywords: {
      Bitmask: "A single byte whose individual bits control separate flags or pins.",
      "bitRead(x, n)": "Returns bit n (0 = rightmost) from number x.",
      PORTB: "AVR hardware register controlling digital pins D8-D13 at once.",
    },
    code: `int leds[] = {8, 9, 10, 11};
byte patterns[] = {0b0001, 0b0011, 0b0110, 0b1100, 0b1001, 0b1111};
int step = 0;

void setup() {
  for (int i = 0; i < 4; i++) pinMode(leds[i], OUTPUT);
  Serial.begin(9600);
}

void loop() {
  byte p = patterns[step];
  Serial.print("Pattern: ");
  for (int i = 0; i < 4; i++) {
    int on = (p >> i) & 1;
    digitalWrite(leds[i], on ? HIGH : LOW);
    Serial.print(on);
  }
  Serial.println("");
  step = (step + 1) % 6;
  delay(450);
}`,
    parts: [
      { type: "led", id: "b0", pin: 8, color: "red", label: "Bit 0 (D8)" },
      { type: "led", id: "b1", pin: 9, color: "yellow", label: "Bit 1 (D9)" },
      { type: "led", id: "b2", pin: 10, color: "green", label: "Bit 2 (D10)" },
      { type: "led", id: "b3", pin: 11, color: "blue", label: "Bit 3 (D11)" },
    ],
    expected: "Each 4-bit pattern lights the matching LEDs across D8-D11.",
    exercise: "Add 0b1010 and 0b0101 to create an alternating flash.",
    reference: ARD("Bit manipulation", "programming/language-reference/functions/bits-and-bytes/bitread/"),
    q: ["How many boolean flags can fit inside one 8-bit byte?", "8", "1", "16", "Each bit in a byte holds one independent 0/1 flag."],
  },
  {
    id: 28,
    title: "Smart parking sensor",
    heading: "HC-SR04 + LED + Buzzer + LCD1602",
    example: "Reverse parking warning station",
    detail: "Show distance on the LCD and beep faster as an obstacle gets closer.",
    plain:
      "Real car bumpers fuse sensing, decision tiers, visual warning and audio feedback. When distance drops below 40 cm, show STOP on the LCD, turn on the red LED and sound the buzzer; between 40 and 100 cm show CAUTION; farther away stays SAFE.",
    keywords: {
      "Sensor fusion": "Driving multiple outputs (LCD, LED, buzzer) from one reading.",
      "Safety zone": "Distance bands (SAFE, CAUTION, STOP) for human-friendly alerts.",
    },
    code: `#include <Wire.h>
#include <LiquidCrystal_I2C.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);
const int TRIG = 3, ECHO = 4, LED = 10, BUZZER = 8;

void setup() {
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  pinMode(LED, OUTPUT);
  pinMode(BUZZER, OUTPUT);
  lcd.init();
  lcd.backlight();
  Serial.begin(9600);
}

void loop() {
  digitalWrite(TRIG, LOW); delayMicroseconds(2);
  digitalWrite(TRIG, HIGH); delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  unsigned long duration = pulseIn(ECHO, HIGH, 30000);
  if (duration == 0) {
    lcd.setCursor(0, 0);
    lcd.print("No echo         ");
    lcd.setCursor(0, 1);
    lcd.print("Check sensor    ");
    digitalWrite(LED, LOW);
    delay(250);
    return;
  }
  int cm = duration * 0.034 / 2;

  lcd.setCursor(0, 0);
  lcd.print("Dist: ");
  lcd.print(cm);
  lcd.print(" cm     ");

  lcd.setCursor(0, 1);
  if (cm < 40) {
    lcd.print("STATUS: STOP!   ");
    digitalWrite(LED, HIGH);
    tone(BUZZER, 1200, 160);
  } else if (cm < 100) {
    lcd.print("STATUS: CAUTION ");
    digitalWrite(LED, HIGH);
    tone(BUZZER, 660, 80);
  } else {
    lcd.print("STATUS: SAFE    ");
    digitalWrite(LED, LOW);
    noTone(BUZZER);
  }
  delay(350);
}`,
    parts: [
      { type: "ultrasonic", id: "us1", trigPin: 3, echoPin: 4, label: "HC-SR04 (D3/D4)", distance: 72 },
      { type: "lcd", id: "lcd1", label: "LCD1602 (A4/A5)" },
      { type: "led", id: "led1", pin: 10, color: "red", label: "Warning (D10)" },
      { type: "buzzer", id: "bz1", pin: 8, label: "Buzzer (D8)" },
    ],
    expected: "Slide distance under 40 cm to trigger STOP alert, LCD warning and high beep.",
    exercise: "Add a green LED on pin 11 that lights only in the SAFE zone.",
    reference: guides["arduino-uno"],
    q: ["Which band triggers the fastest high-pitch alert in this parking sensor?", "Under 40 cm (STOP)", "40 to 99 cm", "100 cm or more", "Distances below 40 cm drive the 1200 Hz STOP warning and solid red LED."],
  },
  {
    id: 29,
    title: "Capstone · Uno Desk Dashboard",
    heading: "Button, dial, servo, RGB LED & LCD",
    example: "Interactive multi-device embedded system",
    detail: "Switch between Servo Angle and Climate Monitor modes live.",
    plain:
      "Your capstone brings everything together on one Uno R3: an INPUT_PULLUP mode button (D2) switches between Manual Servo mode (A0 dial drives D9 servo and RGB color) and Status Mode (shows uptime and angle on the 16x2 I2C LCD) while logging changes over Serial.",
    keywords: {
      "Mode switching": "One button cycling the whole dashboard between behaviors.",
      "System integration": "Coordinating inputs, outputs, display and Serial cleanly.",
    },
    code: `#include <Servo.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>

Servo dialServo;
LiquidCrystal_I2C lcd(0x27, 16, 2);
const int BTN = 2, POT = A0;
const int R = 11, G = 5, B = 6;
int mode = 0;
int lastBtn = HIGH;

void setup() {
  pinMode(BTN, INPUT_PULLUP);
  pinMode(R, OUTPUT);
  pinMode(G, OUTPUT);
  pinMode(B, OUTPUT);
  dialServo.attach(9);
  lcd.init();
  lcd.backlight();
  Serial.begin(9600);
  Serial.println("Capstone Dashboard Ready!");
}

void loop() {
  int b = digitalRead(BTN);
  if (lastBtn == HIGH && b == LOW) {
    mode = (mode + 1) % 2;
    Serial.println(mode == 0 ? "Mode: SERVO" : "Mode: ALERT");
    delay(60);
  }
  lastBtn = b;

  int raw = analogRead(POT);
  int angle = map(raw, 0, 1023, 0, 180);
  dialServo.write(angle);

  lcd.setCursor(0, 0);
  lcd.print(mode == 0 ? "MODE: SERVO     " : "MODE: COLOR     ");
  lcd.setCursor(0, 1);
  lcd.print("Ang:");
  lcd.print(angle);
  lcd.print(" Raw:");
  lcd.print(raw);
  lcd.print("   ");

  if (mode == 0) {
    analogWrite(R, map(angle, 0, 180, 0, 255));
    analogWrite(G, 180);
    analogWrite(B, map(angle, 0, 180, 255, 0));
  } else {
    analogWrite(R, 255);
    analogWrite(G, angle > 90 ? 200 : 40);
    analogWrite(B, 20);
  }
  delay(100);
}`,
    parts: [
      { type: "button", id: "btn1", pin: 2, color: "green", label: "Mode (D2)" },
      { type: "pot", id: "pot1", pin: "A0", label: "Dial (A0)", value: 420 },
      { type: "servo", id: "sv1", pin: 9, label: "Servo (D9)" },
      { type: "rgb", id: "rgb1", pins: [11, 5, 6], label: "Status RGB (11,5,6)" },
      { type: "lcd", id: "lcd1", label: "LCD1602 (A4/A5)" },
    ],
    expected: "Rotate the dial, press Mode (D2), watch servo, RGB LED, LCD and Serial react together.",
    exercise: "Add a 3rd mode that sweeps the servo automatically without the knob.",
    reference: ARD("Language Reference", "programming/language-reference/"),
    q: ["Why did we move the RGB pins off D9 and D10 in the capstone?", "Servo uses Timer1 on Uno R3", "D5 and D6 are analog inputs", "D9 cannot output LOW", "Attaching a Servo on Uno R3 disables standard PWM on pins 9 and 10; using ~D11, ~D5 and ~D6 keeps all three RGB channels PWM-ready."],
  },
  {
    id: 30,
    title: "Smart climate monitor station",
    heading: "DHT22 telemetry with LCD & comfort alert",
    example: "Room temperature & humidity dashboard",
    detail: "Read DHT22, show live climate readings on LCD1602 and alert when too hot.",
    plain:
      "This station pairs a digital DHT22 sensor (D2) with a 16x2 I2C LCD (A4/A5), a warning LED (D10), and a buzzer (D8). Every cycle it checks temperature and humidity, skips bad NaN reads safely, updates both display rows, and triggers a gentle alert whenever room temperature exceeds 32 C.",
    keywords: {
      "Comfort alert": "Turns an LED and beep ON when temperature passes a threshold.",
      "Telemetry": "Live sensor readings formatted for both LCD and Serial.",
      "DHT22 + LCD": "Digital sensing paired with two-wire I2C output on A4/A5.",
    },
    code: `#include <DHT.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>

#define DHTPIN 2
#define DHTTYPE DHT22
DHT dht(DHTPIN, DHTTYPE);
LiquidCrystal_I2C lcd(0x27, 16, 2);

const int LED = 10;
const int BUZZER = 8;

void setup() {
  dht.begin();
  lcd.init();
  lcd.backlight();
  pinMode(LED, OUTPUT);
  pinMode(BUZZER, OUTPUT);
  Serial.begin(9600);
  Serial.println("Climate Monitor Ready");
}

void loop() {
  float t = dht.readTemperature();
  float h = dht.readHumidity();
  if (isnan(t) || isnan(h)) {
    lcd.setCursor(0, 0);
    lcd.print("Sensor Error    ");
    delay(800);
    return;
  }

  lcd.setCursor(0, 0);
  lcd.print("T:");
  lcd.print(t);
  lcd.print("C H:");
  lcd.print(h);
  lcd.print("%  ");

  lcd.setCursor(0, 1);
  if (t >= 32.0) {
    lcd.print("STATUS: HOT!    ");
    digitalWrite(LED, HIGH);
    tone(BUZZER, 980, 150);
  } else {
    lcd.print("STATUS: COMFORT ");
    digitalWrite(LED, LOW);
    noTone(BUZZER);
  }

  Serial.print("T=");
  Serial.print(t);
  Serial.print("C H=");
  Serial.print(h);
  Serial.println("%");
  delay(800);
}`,
    parts: [
      { type: "dht22", id: "dht1", pin: 2, label: "DHT22 (D2)", temp: 26, humidity: 55 },
      { type: "lcd", id: "lcd1", label: "LCD1602 (A4/A5)" },
      { type: "led", id: "led1", pin: 10, color: "red", label: "Heat Alert (D10)" },
      { type: "buzzer", id: "bz1", pin: 8, label: "Buzzer (D8)" },
    ],
    expected: "Slide DHT22 Temperature to 32 C or above to trigger HOT! on the LCD, red LED and beep.",
    exercise: "Also alert when humidity climbs above 75% using || (OR).",
    reference: guides["dht22"],
    q: ["What happens when the DHT22 reading reaches 32 C in this climate monitor?", "LCD shows HOT! and D10 LED turns HIGH", "The Uno resets automatically", "LCD turns off its backlight", "At 32.0 C or higher, the sketch displays STATUS: HOT!, lights D10 and sounds a short 980 Hz beep."],
  },
  {
    id: 31,
    title: "SSD1306 I²C OLED Display",
    heading: "Two-wire graphics with Wire & I²C",
    example: "Render a live status screen at address 0x3C",
    detail: "Share SDA (A4) and SCL (A5) to draw text on a crisp 128×64 monochrome OLED.",
    plain:
      "Unlike a 16×2 character LCD, an SSD1306 OLED controls 128×64 individual pixels over just two wires: SDA (A4) and SCL (A5). Every I²C device answers to a unique 7-bit address (usually 0x3C for OLEDs), so you can wire multiple sensors and screens to the same two pins.",
    keywords: {
      "I²C (Wire)": "Two-wire serial bus using SDA (data) and SCL (clock) with 7-bit addresses.",
      "0x3C": "Standard I²C bus address for SSD1306 128×64 OLED modules.",
      "oled.display()": "Flushes the frame buffer in RAM out to the OLED screen.",
    },
    code: `#include <Wire.h>
#include <Adafruit_SSD1306.h>
Adafruit_SSD1306 oled(128, 64);

int tick = 0;

void setup() {
  Wire.begin();
  oled.begin();
  Serial.begin(9600);
  Serial.println("SSD1306 OLED Ready (0x3C)");
}

void loop() {
  tick++;
  oled.clearDisplay();
  oled.setCursor(0, 0);
  oled.println("Codnivo Uno R3");
  oled.println("I2C OLED 128x64");
  oled.print("Uptime tick: ");
  oled.println(tick);
  oled.display();
  delay(800);
}`,
    parts: [{ type: "oled", id: "oled1", label: "SSD1306 OLED (A4/A5)" }],
    expected: "SSD1306 OLED displays Codnivo Uno R3 and incrementing uptime ticks.",
    exercise: "Add a second oled.print() line showing your own project status label.",
    reference: ARD("Wire (I2C)", "programming/language-reference/functions/communication/wire/"),
    q: ["Which Arduino Uno R3 pins form the hardware I²C bus (SDA, SCL)?", "A4 (SDA) and A5 (SCL)", "D11 and D13", "D0 and D1", "On Arduino Uno R3, A4 carries I²C data (SDA) and A5 carries the clock (SCL)."],
  },
  {
    id: 32,
    title: "BME280 Weather Sensor (I²C)",
    heading: "Share one I²C bus between sensor and display",
    example: "Read temperature, humidity & barometric pressure",
    detail: "Connect BME280 (0x76) and SSD1306 OLED (0x3C) simultaneously on A4/A5.",
    plain:
      "The Bosch BME280 measures temperature, relative humidity, and atmospheric pressure in hPa from one tiny chip. Because its I²C address (0x76) differs from the OLED (0x3C), both share the exact same A4/A5 wires without conflicting.",
    keywords: {
      BME280: "3-in-1 I²C environmental sensor measuring temp, humidity, and pressure.",
      "0x76": "Default I²C address of most BME280 breakout boards.",
      "hPa": "Hectopascals — standard pressure unit (~1013 hPa at sea level).",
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
  Serial.begin(9600);
  Serial.println("BME280 + OLED Shared I2C Ready");
}

void loop() {
  float t = bme.readTemperature();
  float h = bme.readHumidity();
  float p = bme.readPressure() / 100.0;
  oled.clearDisplay();
  oled.setCursor(0, 0);
  oled.println("BME280 Weather");
  oled.print("T: "); oled.print(t); oled.println(" C");
  oled.print("H: "); oled.print(h); oled.println(" %");
  oled.print("P: "); oled.print(p); oled.println(" hPa");
  oled.display();
  Serial.print("P="); Serial.println(p);
  delay(1000);
}`,
    parts: [
      { type: "oled", id: "oled1", label: "SSD1306 OLED (0x3C)" },
      { type: "bme280", id: "bme1", label: "BME280 (0x76)", temp: 24, humidity: 52, pressure: 1013 },
    ],
    expected: "OLED displays live temperature, humidity, and pressure shared over A4/A5.",
    exercise: "Raise pressure above 1020 hPa in the sensor controls and watch the OLED update.",
    reference: ARD("Wire Library", "learn/communication/wire/"),
    q: ["Why can BME280 and SSD1306 OLED share pins A4 and A5 without conflict?", "They have different 7-bit I²C addresses (0x76 vs 0x3C)", "They run on alternating power rails", "Uno automatically swaps pins", "I²C lets multiple peripherals share SDA/SCL as long as each responds to a unique address."],
  },
  {
    id: 33,
    title: "LDR Night-Light & PIR Relay",
    heading: "Automate real loads safely with light & motion",
    example: "Switch relay when motion occurs in low light",
    detail: "Combine an analog LDR divider with a digital PIR motion sensor and relay.",
    plain:
      "A Light-Dependent Resistor (LDR) lowers its resistance in bright light, turning room brightness into an analog reading (0–1023 on A0). Pair it with a Passive Infrared (PIR) sensor and a relay module to switch lamps or fans automatically without high current touching the Uno pins.",
    keywords: {
      LDR: "Photoresistor whose resistance drops as light intensity increases.",
      "PIR sensor": "Detects infrared heat movement and outputs a digital HIGH pulse.",
      "Relay module": "Electrically isolated switch controlled by a low-current GPIO pin.",
    },
    code: `const int LDR = A0;
const int PIR = 2;
const int RELAY = 8;
const int LED = 10;

void setup() {
  pinMode(PIR, INPUT);
  pinMode(RELAY, OUTPUT);
  pinMode(LED, OUTPUT);
  Serial.begin(9600);
  Serial.println("LDR + PIR Relay Ready");
}

void loop() {
  int light = analogRead(LDR);
  int motion = digitalRead(PIR);
  int on = (motion == HIGH && light < 500);
  digitalWrite(RELAY, on);
  digitalWrite(LED, on);
  Serial.print("Light="); Serial.print(light);
  Serial.print(" Motion="); Serial.print(motion);
  Serial.println(on ? " -> LAMP ON" : " -> LAMP OFF");
  delay(400);
}`,
    parts: [
      { type: "ldr", id: "ldr1", pin: "A0", label: "LDR Sensor (A0)", value: 320 },
      { type: "pir", id: "pir1", pin: 2, label: "PIR Motion (D2)" },
      { type: "relay", id: "relay1", pin: 8, label: "Relay (D8)" },
      { type: "led", id: "led1", pin: 10, color: "yellow", label: "Lamp LED (D10)" },
    ],
    expected: "With LDR below 500 and PIR triggered, the relay and lamp turn ON.",
    exercise: "Lower the threshold from 500 to 300 for darker rooms.",
    reference: ARD("Analog Read", "built-in-examples/analog/AnalogReadSerial/"),
    q: ["Why use a relay module instead of wiring a room lamp straight to an Uno pin?", "It electrically isolates high voltage/current from the 5V pin", "Relays double ADC accuracy", "Relays replace setup()", "An Arduino pin safely delivers ~20 mA at 5V; relays isolate mains or heavy loads."],
  },
  {
    id: 34,
    title: "ILI9341 SPI TFT LCD",
    heading: "High-speed color graphics over SPI",
    example: "Draw color banner and live potentiometer readout",
    detail: "Wire MOSI (11), SCK (13), CS (10), DC (9), and RST (8) to a 320×240 TFT.",
    plain:
      "Serial Peripheral Interface (SPI) transfers data much faster than I²C — ideal for full-color TFT screens. It uses MOSI (data out), SCK (clock), CS (chip select), and DC (data vs command). The ILI9341 renders crisp 16-bit RGB565 colors at 320×240 pixels.",
    keywords: {
      SPI: "Fast synchronous bus using MOSI, MISO, SCK, and a CS pin per device.",
      "DC pin": "Tells the TFT controller whether incoming SPI bytes are commands or pixel data.",
      "RGB565": "16-bit color encoding (5 bits red, 6 green, 5 blue), e.g., 0x001F for blue.",
    },
    code: `#include <SPI.h>
#include <Adafruit_ILI9341.h>
Adafruit_ILI9341 tft(10, 9, 8);

void setup() {
  SPI.begin();
  tft.begin();
  tft.fillScreen(0x001F);
  tft.setCursor(16, 24);
  tft.println("Arduino Uno R3");
  tft.setCursor(16, 62);
  tft.println("ILI9341 SPI TFT");
  Serial.begin(9600);
}

void loop() {
  int val = analogRead(A0);
  tft.fillRect(16, 110, 280, 44, 0x03EF);
  tft.setCursor(26, 124);
  tft.print("A0 Dial: ");
  tft.println(val);
  delay(250);
}`,
    parts: [
      { type: "tft", id: "tft1", label: "ILI9341 TFT LCD", csPin: 10, dcPin: 9, rstPin: 8 },
      { type: "pot", id: "pot1", pin: "A0", label: "Dial (A0)", value: 512 },
    ],
    expected: "TFT displays a blue header and live A0 readout bar updated over SPI.",
    exercise: "Change 0x001F to 0xF800 (bright red) for an alert theme.",
    reference: ARD("SPI Library", "programming/language-reference/functions/communication/spi/"),
    q: ["What does the DC (Data/Command) pin control on an ILI9341 SPI TFT display?", "Whether SPI bytes are display commands or pixel data", "Supply voltage regulation", "Audio volume", "DC separates register commands (LOW) from RGB pixel/text data (HIGH)."],
  },
  {
    id: 35,
    title: "WS2812B NeoPixel Strip",
    heading: "Addressable RGB LEDs on one signal pin",
    example: "Animated dual-color chase on 8 NeoPixels",
    detail: "Control individual RGB colors and brightness using a single data wire (D8).",
    plain:
      "Traditional RGB LEDs need 3 PWM pins each. Addressable WS2812B NeoPixels embed a tiny controller chip inside every LED so one single Arduino pin drives an entire chain of 8, 30, or 100+ independently colored pixels via strict microsecond timing.",
    keywords: {
      WS2812B: "Individually addressable RGB LED with integrated shift/PWM driver.",
      "strip.setPixelColor()": "Stages an RGB color in RAM for a single LED index.",
      "strip.show()": "Transmits the staged color array down the single data wire.",
    },
    code: `#include <Adafruit_NeoPixel.h>
Adafruit_NeoPixel strip(8, 8);
int idx = 0;

void setup() {
  strip.begin();
  Serial.begin(9600);
  Serial.println("NeoPixel Chase Started");
}

void loop() {
  strip.clear();
  strip.setPixelColor(idx, 0, 190, 255);
  strip.setPixelColor((idx + 1) % 8, 255, 110, 40);
  strip.show();
  idx = (idx + 1) % 8;
  delay(180);
}`,
    parts: [
      { type: "neopixel", id: "np1", pin: 8, label: "WS2812B Strip (D8)" },
    ],
    expected: "A bright cyan and amber pair glides smoothly across the 8 NeoPixels.",
    exercise: "Add a third trailing green pixel using (idx + 2) % 8.",
    reference: ARD("PWM & LEDs", "learn/microcontrollers/analog-output/"),
    q: ["How many Arduino digital data pins are needed to drive a chain of 8 WS2812B NeoPixels?", "1 data pin", "24 PWM pins", "8 analog pins", "NeoPixels daisy-chain data internally, needing only one digital signal pin."],
  },
  {
    id: 36,
    title: "MAX7219 8×8 LED Matrix (SPI)",
    heading: "Shift-register SPI scanning for LED matrices",
    example: "Animated row bars via raw SPI.transfer()",
    detail: "Use chip select (D10) and SPI.transfer() to address rows 1–8 directly.",
    plain:
      "The MAX7219 IC drives 64 LEDs in an 8×8 grid over just 3 pins (DIN, SCK, CS). Pulling CS LOW selects the chip, sending a register address byte (row 1–8) followed by an 8-bit pixel mask updates the LEDs, and raising CS latches the frame.",
    keywords: {
      MAX7219: "SPI LED matrix driver IC controlling up to 64 individual LEDs.",
      "SPI.transfer()": "Clocks out one 8-bit byte over MOSI while reading MISO.",
      "CS (Chip Select)": "Active-LOW pin that selects which SPI peripheral listens.",
    },
    code: `#include <SPI.h>
const int CS = 10;
int row = 0;

void setup() {
  SPI.begin();
  pinMode(CS, OUTPUT);
  digitalWrite(CS, HIGH);
  Serial.begin(9600);
  Serial.println("MAX7219 Matrix Ready");
}

void loop() {
  digitalWrite(CS, LOW);
  SPI.transfer(row + 1);
  SPI.transfer(0xFF >> (row % 4));
  digitalWrite(CS, HIGH);
  row = (row + 1) % 8;
  delay(220);
}`,
    parts: [
      { type: "max7219", id: "mx1", label: "MAX7219 8x8 (D10)", csPin: 10 },
    ],
    expected: "Rows light sequentially on the 8×8 LED matrix over hardware SPI.",
    exercise: "Replace 0xFF >> (row % 4) with 0xAA (checkerboard bit pattern).",
    reference: ARD("SPI Transfer", "programming/language-reference/functions/communication/spi/transfer/"),
    q: ["What state must the MAX7219 CS (Chip Select) pin be held in during SPI.transfer()?", "LOW", "HIGH", "Floating INPUT", "SPI Chip Select is active-LOW; raising CS back HIGH latches the transferred command."],
  },
];

export const arduinoModules = arduinoModuleDefs.map((m, idx) => ({
  ...m,
  index: idx,
  items: m.ids.map((id) => arduinoLessons[id]),
}));

export function buildCircuitDiagram(lesson) {
  return circuit("uno", lesson);
}
