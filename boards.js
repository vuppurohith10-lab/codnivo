// Header order runs from the USB end, with the board seen from above.
const range = (n) => Array.from({ length: n }, (_, i) => i);
export const boards = {
  uno: {
    id: "uno",
    name: "Arduino Uno R3",
    chip: "ATmega328P",
    volts: 5,
    max: 1023,
    led: 13,
    digital: range(14),
    adc: range(6).map((i) => "A" + i),
    i2c: ["A4", "A5"],
    outputs: [10, 8, 9, 7, 2, 3, 4],
    prefix: "D",
    headers: [
      [
        "SCL",
        "SDA",
        "AREF",
        "GND",
        13,
        12,
        11,
        10,
        9,
        8,
        7,
        6,
        5,
        4,
        3,
        2,
        1,
        0,
      ],
      [
        "NC",
        "IO",
        "RST",
        "3V3",
        "5V",
        "GND",
        "GND",
        "VIN",
        "A0",
        "A1",
        "A2",
        "A3",
        "A4",
        "A5",
      ],
    ],
    docs: "https://docs.arduino.cc/hardware/uno-rev3/",
  },
  esp32: {
    id: "esp32",
    name: "ESP32 DevKit V1",
    chip: "ESP32-WROOM-32",
    led: 2,
    volts: 3.3,
    max: 4095,
    digital: [
      0, 1, 2, 3, 4, 5, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 23, 25, 26, 27,
      32, 33, 34, 35, 36, 39,
    ],
    adc: [34, 35, 32, 33, 36, 39, 4, 0, 2, 15, 13, 12, 14, 27, 25, 26],
    inputOnly: [34, 35, 36, 39],
    i2c: [21, 22],
    outputs: [18, 19, 23, 27, 13, 25, 26],
    prefix: "GPIO",
    headers: [
      ["3V3", "GND", 15, 2, 4, 16, 17, 5, 18, 19, 21, 3, 1, 22, 23],
      ["VIN", "GND", 13, 12, 14, 27, 26, 25, 33, 32, 35, 34, 39, 36, "EN"],
    ],
    docs: "https://docs.espressif.com/projects/arduino-esp32/en/latest/api/gpio.html",
  },
  pico: {
    id: "pico",
    name: "Raspberry Pi Pico",
    chip: "RP2040",
    volts: 3.3,
    max: 4095,
    led: 25,
    digital: [...range(23), 25, 26, 27, 28],
    adc: [26, 27, 28],
    i2c: [4, 5],
    outputs: [15, 14, 16, 17, 18, 20, 21],
    prefix: "GP",
    headers: [
      [
        "VBUS",
        "VSYS",
        "GND",
        "EN",
        "3V3",
        "REF",
        28,
        "AGND",
        27,
        26,
        "RUN",
        22,
        "GND",
        21,
        20,
        19,
        18,
        "GND",
        17,
        16,
      ],
      [
        0,
        1,
        "GND",
        2,
        3,
        4,
        5,
        "GND",
        6,
        7,
        8,
        9,
        "GND",
        10,
        11,
        12,
        13,
        "GND",
        14,
        15,
      ],
    ],
    docs: "https://datasheets.raspberrypi.com/pico/pico-datasheet.pdf",
  },
};
export const pinName = (board, pin) =>
  typeof pin === "number" ? board.prefix + pin : pin;
export function signals(board, p) {
  if (p.type === "lcd") return { SDA: board.i2c[0], SCL: board.i2c[1] };
  if (p.type === "rgb") return { R: p.pins[0], G: p.pins[1], B: p.pins[2] };
  if (p.type === "ultrasonic") return { TRIG: p.trigPin, ECHO: p.echoPin };
  return { SIG: p.pin };
}
export const projects = {
  servo: "Servo dial",
  blink: "Blink",
  traffic: "Traffic light",
  climate: "Climate monitor",
  parking: "Parking sensor",
  playground: "Desk dashboard",
};
export function makeProject(board, id) {
  const [red, green, servo, buzz, btn, trig, echo] = board.outputs;
  const pot = board.adc[0],
    max = board.max;
  const led = (pin, color) => ({
    type: "led",
    id: color,
    pin,
    color,
    label: color[0].toUpperCase() + color.slice(1) + " LED",
  });
  const button = {
    type: "button",
    id: "button",
    pin: btn,
    label: "Pushbutton",
    color: "red",
  };
  const dial = {
    type: "pot",
    id: "dial",
    pin: pot,
    label: "Dial",
    value: Math.round(max * 0.38),
  };
  const arm = { type: "servo", id: "arm", pin: servo, label: "Servo" };
  const buzzer = { type: "buzzer", id: "buzz", pin: buzz, label: "Buzzer" };
  const lcd = { type: "lcd", id: "lcd", label: "LCD1602" };
  const redLed = led(red, "red"),
    greenLed = led(green, "green");
  const includes =
    board.id === "esp32" ? "#include <ESP32Servo.h>" : "#include <Servo.h>";
  const resolution = board.id === "uno" ? "" : "\n  analogReadResolution(12);";
  let parts, code;
  switch (id) {
    case "blink":
      parts = [redLed];
      code = `const int LED = ${red};
void setup() {
  pinMode(LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  digitalWrite(LED, HIGH);
  Serial.println("On");
  delay(500);
  digitalWrite(LED, LOW);
  Serial.println("Off");
  delay(500);
}`;
      break;
    case "traffic":
      parts = [redLed, led(servo, "yellow"), greenLed];
      code = `const int RED = ${red}, AMBER = ${servo}, GREEN = ${green};

void setup() {
  pinMode(RED, OUTPUT);
  pinMode(AMBER, OUTPUT);
  pinMode(GREEN, OUTPUT);
}

void light(int pin, int ms) {
  digitalWrite(pin, HIGH);
  delay(ms);
  digitalWrite(pin, LOW);
}

void loop() {
  light(RED, 1800);
  light(GREEN, 1800);
  light(AMBER, 600);
}`;
      break;
    case "climate":
      parts = [
        { type: "dht22", id: "sensor", label: "DHT22", pin: btn },
        redLed,
        lcd,
      ];
      code = `#include <DHT.h>
#include <LiquidCrystal_I2C.h>
DHT sensor(${btn}, DHT22);
LiquidCrystal_I2C lcd(0x27, 16, 2);

void setup() {
  sensor.begin();
  lcd.init();
  lcd.backlight();
  pinMode(${red}, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  float t = sensor.readTemperature();
  float h = sensor.readHumidity();
  digitalWrite(${red}, t > 30);
  Serial.println(t);
  lcd.setCursor(0, 0);
  lcd.print("Temp ");
  lcd.print(t);
  lcd.print(" C   ");
  lcd.setCursor(0, 1);
  lcd.print("RH   ");
  lcd.print(h);
  lcd.print(" %   ");
  delay(2000);
}`;
      break;
    case "parking":
      parts = [
        {
          type: "ultrasonic",
          id: "range",
          label: "HC-SR04",
          trigPin: trig,
          echoPin: echo,
        },
        redLed,
        buzzer,
      ];
      code = `const int TRIG = ${trig}, ECHO = ${echo};
const int LED = ${red}, BUZZER = ${buzz};

void setup() {
  Serial.begin(9600);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  pinMode(LED, OUTPUT);
  pinMode(BUZZER, OUTPUT);
}

void loop() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  int cm = pulseIn(ECHO, HIGH) / 58.82;
  Serial.println(cm);
  digitalWrite(LED, cm < 30);
  if (cm < 30) tone(BUZZER, 880, 80);
  delay(250);
}`;
      break;
    case "servo":
      parts = [dial, arm, greenLed, button];
      code = `${includes}
Servo arm;
const int DIAL = ${pot}, BTN = ${btn};
const int LED = ${green};

void setup() {${resolution}
  pinMode(BTN, INPUT_PULLUP);
  pinMode(LED, OUTPUT);
  arm.attach(${servo});
  Serial.begin(9600);
}

void loop() {
  int raw = analogRead(DIAL);
  int angle = map(raw, 0, ${max}, 0, 180);
  // Hold the button to center the arm.
  bool held = digitalRead(BTN) == LOW;
  if (held) angle = 90;
  arm.write(angle);
  digitalWrite(LED, held);
  Serial.println(angle);
  delay(100);
}`;
      break;
    case "playground":
      parts = [redLed, greenLed, button, dial, arm, buzzer, lcd];
      code = `${includes}
#include <Wire.h>
#include <LiquidCrystal_I2C.h>

Servo arm;
LiquidCrystal_I2C lcd(0x27, 16, 2);

const int BTN = ${btn}, POT = ${pot};
const int LED_G = ${green}, LED_R = ${red}, BUZZER = ${buzz};

void setup() {${resolution}
  pinMode(BTN, INPUT_PULLUP);
  pinMode(LED_G, OUTPUT);
  pinMode(LED_R, OUTPUT);
  pinMode(BUZZER, OUTPUT);
  arm.attach(${servo});
  lcd.init();
  lcd.backlight();
  Serial.begin(9600);
  Serial.println("${board.name} Playground Ready!");
}

void loop() {
  int raw = analogRead(POT);
  int angle = map(raw, 0, ${max}, 0, 180);
  int pressed = (digitalRead(BTN) == LOW);
  arm.write(angle);
  digitalWrite(LED_G, pressed ? LOW : HIGH);
  digitalWrite(LED_R, pressed ? HIGH : LOW);
  if (pressed) tone(BUZZER, 660, 80);

  lcd.setCursor(0, 0);
  lcd.print("Angle: ");
  lcd.print(angle);
  lcd.print(" deg    ");
  lcd.setCursor(0, 1);
  lcd.print(pressed ? "BTN: PRESSED    " : "Pot: ");
  if (!pressed) {
    lcd.print(raw);
    lcd.print("        ");
  }
  delay(120);
}`;
      break;
  }
  return { id, parts, code, title: projects[id] };
}
