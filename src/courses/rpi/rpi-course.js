// Beginner-to-Advanced Raspberry Pi 4 (BCM2711 · 40-pin GPIO · I2C · SPI · CSI) Curriculum
// Mirrors Codnivo's Arduino Uno R3, ESP32 DevKit V1 & Pi Pico 6-stage progression.
// Pairs with Codnivo's integrated 3D Raspberry Pi Simulator (/pi-lab/, Stress test removed).

const RPI = (label, path = "computers/raspberry-pi.html") => [
  "Raspberry Pi Docs · " + label,
  "https://www.raspberrypi.com/documentation/" + path,
];
const GZ = (label, path = "") => [
  "GPIO Zero Docs · " + label,
  "https://gpiozero.readthedocs.io/en/stable/" + path,
];
const CP = (label, path = "") => [
  "CircuitPython / Adafruit · " + label,
  "https://docs.circuitpython.org/" + path,
];
const CV = (label, path = "") => [
  "OpenCV Docs · " + label,
  "https://docs.opencv.org/4.x/" + path,
];

export const rpiStages = [
  [
    "Pi 4 & GPIO basics",
    "Meet the quad-core BCM2711 Linux computer, compare BCM vs BOARD pins, and wire LEDs and buttons.",
  ],
  [
    "PWM, sound & HDMI screen",
    "Fade LEDs with PWM, animate NeoPixel rings, draw on the HDMI screen, and drive buzzers and servos.",
  ],
  [
    "Sensors & actuators",
    "Measure ultrasonic distance, PIR motion, DHT22 climate, BME280, BH1750 light lux, and MPU6050 IMU.",
  ],
  [
    "I²C & SPI displays",
    "Share I²C bus 1 and SPI0 across OLED, LCD1602, MCP3008 ADC, MAX7219 matrix, and ILI9341 TFT LCD.",
  ],
  [
    "Pi Camera & OpenCV",
    "Capture CSI camera frames, detect edges, scan QR codes, track colors, and trigger motion alarms.",
  ],
  [
    "Edge AI & workbench",
    "Run local NanoDet object & YuNet face detection and unite every bus in a full Pi 4 capstone.",
  ],
];

export const rpiModuleDefs = [
  {
    name: "Pi 4 essentials",
    goal: "Understand BCM2711 specs, 3.3V safety, BCM vs BOARD numbering, and blink your first LED.",
    stage: 0,
    ids: [0, 1, 2],
  },
  {
    name: "Traffic lights & buttons",
    goal: "Sequence multi-LED outputs and read push buttons with internal pull-ups.",
    stage: 0,
    ids: [3, 4],
  },
  {
    name: "PWM fading & NeoPixels",
    goal: "Dim LEDs smoothly with PWMLED and animate 12-LED WS2812B RGB rings.",
    stage: 1,
    ids: [5, 6],
  },
  {
    name: "HDMI screen, sound & servo",
    goal: "Draw live dashboards on HDMI, pulse piezo buzzers, and position an SG90 servo.",
    stage: 1,
    ids: [7, 8, 9],
  },
  {
    name: "Distance, PIR & relay",
    goal: "Measure HC-SR04 range safely with a 3.3V divider and switch isolated relays on motion.",
    stage: 2,
    ids: [10, 11],
  },
  {
    name: "Climate & I²C sensors",
    goal: "Read DHT22, BME280, BH1750 light lux, and MPU6050 IMU across I²C bus 1.",
    stage: 2,
    ids: [12, 13, 14, 15],
  },
  {
    name: "I²C OLED & LCD1602",
    goal: "Share GPIO 2 (SDA) and GPIO 3 (SCL) to render live telemetry on OLED and LCD screens.",
    stage: 3,
    ids: [16, 17],
  },
  {
    name: "SPI0 ADC & LED matrix",
    goal: "Add 10-bit analog inputs via MCP3008 (CE0) and share SPI0 with MAX7219 (CE1).",
    stage: 3,
    ids: [18, 19],
  },
  {
    name: "SPI ILI9341 TFT LCD",
    goal: "Push 16-bit RGB565 color dashboards to a 320×240 TFT LCD over SPI0.",
    stage: 3,
    ids: [20],
  },
  {
    name: "CSI camera & OpenCV",
    goal: "Capture Pi Camera frames, detect edges, scan QR codes, and track colored objects.",
    stage: 4,
    ids: [21, 22, 23],
  },
  {
    name: "On-device AI Vision",
    goal: "Run local NanoDet object detection and YuNet face detection directly in Python.",
    stage: 5,
    ids: [24],
  },
  {
    name: "Full Pi 4 workbench",
    goal: "Combine GPIO, I²C, SPI, CSI camera, and displays into one unified Raspberry Pi station.",
    stage: 5,
    ids: [25],
  },
];

export const rpiLessons = [
  {
    id: 0,
    title: "Meet Raspberry Pi 4 Model B",
    heading: "Quad-core BCM2711 Linux computer with a 40-pin 3.3V header",
    example: "Inspect the 40-pin header and blink BCM GPIO 17",
    detail:
      "Launch the 3D Raspberry Pi simulator below, load Blink an LED, and click Run to watch GPIO 17 pulse.",
    plain:
      "Unlike microcontrollers such as Arduino Uno, ESP32, and Pi Pico, a Raspberry Pi 4 Model B is a full single-board computer (SBC) running Linux on a quad-core ARM Cortex-A72 (BCM2711) processor. Its 40-pin J8 header exposes 3.3V digital GPIO, hardware PWM, I²C bus 1 (GPIO 2/3), SPI0 (GPIO 7–11), and UART — plus a dedicated CSI camera ribbon port. Every GPIO pin is strictly 3.3V and NOT 5V tolerant.",
    keywords: {
      BCM2711: "The quad-core 64-bit ARM Cortex-A72 SoC powering Raspberry Pi 4 Model B.",
      "BCM numbering": "Broadcom chip pin names (e.g., GPIO 17) used by gpiozero and CircuitPython.",
      "3.3V logic": "Pi GPIO pins operate at 3.3V — direct 5V inputs can permanently damage the SoC.",
      gpiozero: "Official beginner-friendly Python library for LEDs, buttons, servos, and sensors.",
    },
    code: `from gpiozero import LED
from time import sleep

status = LED(17)
print("Raspberry Pi 4 · BCM2711 GPIO 17 ready!")

for cycle in range(3):
    status.on()
    print(f"Cycle {cycle + 1}: LED ON (3.3V)")
    sleep(0.5)
    status.off()
    print(f"Cycle {cycle + 1}: LED OFF (0V)")
    sleep(0.5)`,
    parts: ["led"],
    expected:
      "Raspberry Pi 4 · BCM2711 GPIO 17 ready!\nCycle 1: LED ON (3.3V)\nCycle 1: LED OFF (0V)",
    exercise: "Change the loop from range(3) to range(5) and shorten sleep(0.5) to sleep(0.25).",
    simExample: "Blink an LED",
    reference: RPI(
      "Hardware & GPIO",
      "computers/raspberry-pi.html#gpio-and-the-40-pin-header",
    ),
    q: [
      "What logic voltage do Raspberry Pi 4 GPIO pins safely tolerate?",
      "3.3V logic",
      "5V logic",
      "12V logic",
      "Raspberry Pi 4 GPIOs strictly use 3.3V logic and have no 5V tolerance.",
    ],
  },
  {
    id: 1,
    title: "Blink an LED with gpiozero",
    heading: "Switch a single 3.3V output continuously",
    example: "Toggle an external LED on GPIO 17 every second",
    detail:
      "Load Blink an LED inside the simulator below and trace how while True repeats forever.",
    plain:
      "Blinking an LED proves your wiring, resistor, and Python runtime all agree. Create an LED(17) object once at the top of your script, then alternate led.on() and led.off() inside a while True loop with sleep(1) pauses. On real hardware, always connect a 330 Ω resistor in series between GPIO 17 and the LED anode, with the shorter cathode leg wired to GND.",
    keywords: {
      "LED(17)": "Configures BCM GPIO 17 (physical pin 11) as a digital output.",
      "330 Ω resistor": "Limits LED current safely so the Pi pin stays within its current budget.",
      "sleep(1)": "Pauses Python execution for 1 second between state changes.",
    },
    code: `from gpiozero import LED
from time import sleep

led = LED(17)

while True:
    led.on()
    print("LED on")
    sleep(1)
    led.off()
    print("LED off")
    sleep(1)`,
    parts: ["led"],
    expected: "LED on\nLED off\nLED on\nLED off",
    exercise: "Turn the blink into a fast heartbeat: 0.15 s ON, 0.85 s OFF.",
    simExample: "Blink an LED",
    reference: GZ("LED Recipes", "recipes.html#led"),
    q: [
      "Why must you place a 330 Ω resistor in series with an external LED?",
      "To limit current and protect both the LED and GPIO pin",
      "To boost 3.3V up to 5V",
      "To invert HIGH and LOW signals",
      "An LED draws excessive current without a resistor, risking damage to the LED or Pi pin.",
    ],
  },
  {
    id: 2,
    title: "RPi.GPIO & BOARD numbering",
    heading: "Compare physical header pins against BCM numbers",
    example: "Flash physical pin 11 (BCM GPIO 17) five times",
    detail:
      "Load RPi.GPIO basics in the simulator and notice how GPIO.BOARD uses physical pin 11 instead of 17.",
    plain:
      "Older tutorials and industrial scripts often use RPi.GPIO instead of gpiozero. RPi.GPIO lets you pick GPIO.BCM (Broadcom chip numbers like 17) or GPIO.BOARD (physical left-to-right header positions like pin 11). Never mix both modes in the same script, and always finish with GPIO.cleanup() so pins return safely to high-impedance inputs.",
    keywords: {
      "GPIO.BOARD": "Numbers pins by their physical 1–40 position on the J8 header (pin 11 = GPIO 17).",
      "GPIO.BCM": "Numbers pins by Broadcom signal name (matches gpiozero and Pinout.xyz).",
      "GPIO.cleanup()": "Resets configured GPIO pins cleanly when a script exits.",
    },
    code: `import RPi.GPIO as GPIO
from time import sleep

# Physical pin 11 corresponds to BCM GPIO 17
GPIO.setmode(GPIO.BOARD)
GPIO.setup(11, GPIO.OUT)

for count in range(5):
    print("Flash", count + 1)
    GPIO.output(11, GPIO.HIGH)
    sleep(0.5)
    GPIO.output(11, GPIO.LOW)
    sleep(0.5)

GPIO.cleanup()
print("Finished")`,
    parts: ["led"],
    expected: "Flash 1\nFlash 2\nFlash 3\nFlash 4\nFlash 5\nFinished",
    exercise: "Switch GPIO.setmode(GPIO.BOARD) to GPIO.BCM and update pin 11 to 17.",
    simExample: "RPi.GPIO basics",
    reference: RPI("Python GPIO Libraries", "computers/raspberry-pi.html#gpio-and-the-40-pin-header"),
    q: [
      "Physical pin 11 on the Raspberry Pi 4 header equals which BCM GPIO?",
      "BCM GPIO 17",
      "BCM GPIO 11",
      "BCM GPIO 2",
      "Physical pin 11 maps to BCM GPIO 17; BCM GPIO 11 sits on physical pin 23 (SPI0 SCLK).",
    ],
  },
  {
    id: 3,
    title: "Traffic light sequence",
    heading: "Coordinate multiple GPIO outputs cleanly with tuples",
    example: "Cycle Red (17), Green (22), and Yellow (27) LEDs",
    detail:
      "Load Traffic light in the simulator below and watch all three LEDs sequence across GPIO 17, 27, and 22.",
    plain:
      "Real control systems coordinate several outputs in timed phases. Instead of duplicating on()/sleep()/off() blocks, store each (LED, duration) pair inside a list and iterate through it with a for loop. That pattern scales easily to pedestrian crossings, status towers, and multi-relay panels.",
    keywords: {
      "tuple list": "Pairs each LED object with its exact phase duration in seconds.",
      "active-high": "Driving a pin HIGH (3.3V) turns the LED ON.",
    },
    code: `from gpiozero import LED
from time import sleep

red = LED(17)
yellow = LED(27)
green = LED(22)

while True:
    for light, duration in [(red, 3), (green, 3), (yellow, 1)]:
        light.on()
        print(f"{light.pin} is ON")
        sleep(duration)
        light.off()`,
    parts: ["led"],
    expected: "GPIO17 is ON\nGPIO22 is ON\nGPIO27 is ON",
    exercise: "Add a short yellow warning phase between red and green as well.",
    simExample: "Traffic light",
    reference: GZ("LED Recipes", "recipes.html#led"),
    q: [
      "Why store (light, duration) pairs in a list?",
      "To avoid repeating nearly identical on/sleep/off code for each LED",
      "Because Python cannot blink more than one LED otherwise",
      "To double the GPIO output current",
      "Data-driven loops keep timing sequences compact and easy to update.",
    ],
  },
  {
    id: 4,
    title: "Push button & internal pull-up",
    heading: "React cleanly to tactile switches using wait_for_press()",
    example: "Light the green LED while a button on GPIO 2 is held",
    detail:
      "Load Button input in the simulator and hold down the virtual push button on the breadboard.",
    plain:
      "An unconnected input pin floats randomly and triggers false readings from nearby wires. gpiozero's Button class automatically activates the Pi's internal pull-up resistor, holding the pin cleanly at 3.3V until the button connects it to GND. Using wait_for_press() and wait_for_release() keeps CPU usage low compared to tight polling loops.",
    keywords: {
      "pull-up resistor": "Internal resistor keeping an idle button input safely at 3.3V (HIGH).",
      "wait_for_press()": "Blocks efficiently until the button pulls the GPIO pin LOW.",
      "wait_for_release()": "Waits until the user lets go of the button before continuing.",
    },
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
    sleep(0.01)`,
    parts: ["button", "led"],
    expected: "Press the button on the board\nPressed\nReleased",
    exercise: "Swap the logic to toggle the LED ON and OFF on each separate button press.",
    simExample: "Button input",
    reference: GZ("Button API", "recipes.html#button"),
    q: [
      "What problem does an internal pull-up resistor eliminate on button inputs?",
      "Floating random HIGH/LOW noise readings when the button is unpressed",
      "CPU thermal throttling",
      "SD card read errors",
      "Pull-up resistors anchor idle inputs to a known 3.3V logic state.",
    ],
  },
  {
    id: 5,
    title: "PWM LED fading",
    heading: "Control smooth analog-like brightness with PWMLED",
    example: "Fade a blue LED in and out on GPIO 18",
    detail:
      "Load LED fade in the simulator and watch the blue LED ramp smoothly from 0% to 100%.",
    plain:
      "Digital pins can only output 0V or 3.3V — never 1.6V directly. Pulse-Width Modulation (PWM) switches the pin rapidly ON and OFF, varying the percentage of time it stays HIGH (duty cycle). gpiozero's PWMLED accepts values between 0.0 (off) and 1.0 (full brightness). GPIO 12, 13, 18, and 19 support hardware PWM on Raspberry Pi 4.",
    keywords: {
      "PWM": "Pulse-Width Modulation — varies ON duration to simulate smooth brightness or speed.",
      "duty cycle": "Fraction of each PWM cycle spent HIGH, mapped from 0.0 to 1.0 in gpiozero.",
      "GPIO 18": "Primary hardware PWM0 pin on Raspberry Pi 4 (physical pin 12).",
    },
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
        sleep(0.03)`,
    parts: ["led"],
    expected: "Fading in\nFading out\nFading in",
    exercise: "Square the duty cycle ((step / 50) ** 2) so fading looks perceptually smoother to human eyes.",
    simExample: "LED fade",
    reference: GZ("PWMLED API", "recipes.html#led-with-variable-brightness"),
    q: [
      "What value sets a gpiozero PWMLED to half brightness?",
      "0.5",
      "128",
      "50",
      "gpiozero normalizes PWMLED.value between 0.0 (off) and 1.0 (100% duty cycle).",
    ],
  },
  {
    id: 6,
    title: "WS2812B NeoPixel 12-LED ring",
    heading: "Animate addressable RGB LEDs over a single data pin",
    example: "Spin a cyan and amber chase around a 12-pixel ring",
    detail:
      "Load Pixel chase inside the simulator to watch all 12 individually addressable RGB pixels animate.",
    plain:
      "WS2812B NeoPixels pack red, green, and blue emitters plus a tiny driver chip inside every LED. Chaining them requires only 5V power, GND, and ONE signal wire (DIN). Set auto_write=False so every pixel updates in memory first, then call pixels.show() once per frame to push crisp flicker-free animations.",
    keywords: {
      "WS2812B": "Individually addressable RGB LEDs daisy-chained on one data line.",
      "auto_write=False": "Batches pixel updates until pixels.show() latches the whole frame at once.",
      "RGB tuple": "(red, green, blue) intensity triple from 0 to 255.",
    },
    code: `import board, neopixel
from time import sleep

pixels = neopixel.NeoPixel(board.D18, 12, auto_write=False)

for step in range(24):
    pixels.fill((0, 0, 0))
    pixels[step % 12] = (0, 140, 255)
    pixels[(step + 4) % 12] = (255, 160, 0)
    pixels.show()
    sleep(0.12)`,
    parts: ["neopixel"],
    expected: "12-LED ring animates chasing cyan and amber dots",
    exercise: "Add a third magenta pixel at (step + 8) % 12 for a tri-color spinner.",
    simExample: "Pixel chase",
    reference: CP("NeoPixel Library", "projects/neopixel/en/latest/"),
    q: [
      "How many GPIO data pins are required to control 12 chained WS2812B NeoPixels?",
      "1 single data pin",
      "12 pins (one per LED)",
      "36 pins (one per R, G, B channel)",
      "WS2812B LEDs forward serialized RGB packets down a single DIN wire.",
    ],
  },
  {
    id: 7,
    title: "Live HDMI status screen",
    heading: "Combine GPIO hardware with a live Linux display dashboard",
    example: "Mirror traffic-signal states onto the simulated HDMI monitor",
    detail:
      "Load Live Pi screen in the simulator to watch both the 3D LEDs and HDMI status panel update together.",
    plain:
      "A Raspberry Pi's biggest advantage over tiny microcontrollers is its HDMI display output. In Codnivo's simulator, the built-in screen module lets Python clear the frame, draw rectangles, circles, progress bars, and crisp status labels right alongside live GPIO outputs — mirroring how kiosk dashboards work on a real Pi.",
    keywords: {
      "screen.clear()": "Fills the HDMI framebuffer with a background color before drawing the next frame.",
      "screen.circle()": "Draws filled indicator lamps synced with item.is_lit.",
      "is_lit": "Boolean gpiozero property reporting whether an LED is currently ON.",
    },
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
    screen.text(500, 56, "CODNIVO LIVE SIGNAL", "#f8fafc", 38, "center", True)
    screen.text(500, 110, f"ACTIVE: {name}", color, 26, "center", True)
    for i, (label, item, col) in enumerate(leds):
        screen.circle(260 + i * 240, 290, 66, col if item.is_lit else "#1e293b")
        screen.text(260 + i * 240, 390, label, col if item.is_lit else "#64748b", 22, "center", True)
    print(f"Screen updated -> {name} ON")
    step += 1
    sleep(1.2)`,
    parts: ["led"],
    expected: "Screen updated -> RED ON\nScreen updated -> YELLOW ON\nScreen updated -> GREEN ON",
    exercise: "Add a progress bar rectangle along y=470 that grows with (step % 3) + 1.",
    simExample: "Live Pi screen",
    reference: RPI("Raspberry Pi OS & Display", "computers/os.html"),
    q: [
      "What does led.is_lit return inside gpiozero?",
      "True when the LED is currently ON, False otherwise",
      "The physical pin number",
      "The LED color name",
      "is_lit exposes live boolean output state so UI screens stay synced with hardware.",
    ],
  },
  {
    id: 8,
    title: "Piezo buzzer alerts",
    heading: "Generate pulsed warning beeps from a digital GPIO pin",
    example: "Sound three crisp alert beeps on GPIO 23",
    detail:
      "Load Parking assist in the simulator to test the buzzer together with ultrasonic distance thresholds.",
    plain:
      "An active piezo buzzer contains its own internal tone oscillator — simply pull its GPIO pin HIGH to beep and LOW to silence it. Short rhythmic pulses grab attention without draining power or stalling your program.",
    keywords: {
      Buzzer: "gpiozero output wrapper with on(), off(), and beep() methods.",
      "active buzzer": "Produces a fixed tone immediately whenever powered HIGH.",
    },
    code: `from gpiozero import Buzzer
from time import sleep

alarm = Buzzer(23)

for pulse in range(3):
    alarm.on()
    print(f"BEEP #{pulse + 1}")
    sleep(0.2)
    alarm.off()
    sleep(0.2)`,
    parts: ["buzzer"],
    expected: "BEEP #1\nBEEP #2\nBEEP #3",
    exercise: "Change the loop to emit a fast double-beep pattern followed by a 0.6 s pause.",
    simExample: "Parking assist",
    reference: GZ("Buzzer API", "api_output.html#buzzer"),
    q: [
      "How does an active piezo buzzer produce repeated alert beeps?",
      "Toggle the GPIO pin ON and OFF with short delays",
      "Feed it an analog input voltage",
      "Leave the pin permanently LOW",
      "Active buzzers sound automatically while driven HIGH and stop when driven LOW.",
    ],
  },
  {
    id: 9,
    title: "SG90 Servo motor control",
    heading: "Hold accurate angular positions using 50 Hz PWM",
    example: "Sweep an SG90 servo from -90° to 0° to +90°",
    detail:
      "Load Parking assist in the simulator to watch the 3D servo horn rotate smoothly as distance changes.",
    plain:
      "Hobby servos like the SG90 listen for a 50 Hz pulse every 20 ms. A 1.0 ms pulse moves to minimum angle, 1.5 ms centers the shaft, and 2.0 ms moves to maximum. gpiozero's AngularServo lets you command readable degree angles directly. On real hardware, power servos from a separate 5V supply sharing GND with the Pi so motor spikes do not brown out Linux.",
    keywords: {
      AngularServo: "gpiozero class mapping pulse widths directly to readable degree angles.",
      "50 Hz PWM": "Standard servo frame rate sending one control pulse every 20 ms.",
      "shared GND": "Connects external servo power ground to Raspberry Pi GND as a common reference.",
    },
    code: `from gpiozero import AngularServo
from time import sleep

motor = AngularServo(22)

for angle in (-90, -45, 0, 45, 90, 0):
    motor.angle = angle
    print(f"Servo -> {angle}°")
    sleep(0.5)`,
    parts: ["servo"],
    expected: "Servo -> -90°\nServo -> -45°\nServo -> 0°\nServo -> 45°\nServo -> 90°\nServo -> 0°",
    exercise: "Reverse the sweep gently back down from 90° to -90° in 30° steps.",
    simExample: "Parking assist",
    reference: GZ("Servo API", "recipes.html#servo"),
    q: [
      "Why should servos on a real Raspberry Pi use a separate 5V power supply with shared GND?",
      "Servo current spikes can reset or brown out the Pi",
      "Because Pi GPIO pins output AC electricity",
      "To convert degrees into Fahrenheit",
      "Motors draw burst current that can sag the Pi's 5V rail unless isolated with a common ground.",
    ],
  },
  {
    id: 10,
    title: "HC-SR04 ultrasonic distance",
    heading: "Time ultrasonic echoes safely with a 5V-to-3.3V divider",
    example: "Build a live parking distance sensor with servo and alarm",
    detail:
      "Load Parking assist in the simulator and slide the obstacle distance below 25 cm to trigger the buzzer.",
    plain:
      "The HC-SR04 triggers a 40 kHz sound burst on TRIG and raises ECHO HIGH until the reflection returns. Distance equals (echo time × speed of sound) / 2. Critical Pi safety rule: HC-SR04 ECHO outputs 5V! Always pass ECHO through a two-resistor voltage divider (e.g., 1 kΩ + 2 kΩ) to bring it safely down to ~3.3V before connecting to GPIO 17.",
    keywords: {
      "DistanceSensor": "gpiozero helper converting ultrasonic echo time directly into meters (0–4 m).",
      "voltage divider": "Two resistors dropping 5V ECHO safely to ~3.3V for Pi GPIO protection.",
    },
    code: `from gpiozero import DistanceSensor, AngularServo, Buzzer
from time import sleep

sensor = DistanceSensor(echo=17, trigger=27, max_distance=4)
motor = AngularServo(22)
alarm = Buzzer(23)

while True:
    cm = round(sensor.distance * 100)
    motor.angle = max(-90, min(90, cm - 90))
    alarm.value = cm < 25
    print("Distance", cm, "cm")
    sleep(0.2)`,
    parts: ["ultrasonic", "servo", "buzzer"],
    expected: "Distance 62 cm\nDistance 24 cm",
    exercise: "Add a second warning zone that pulses the alarm at 50 cm and stays ON below 20 cm.",
    simExample: "Parking assist",
    reference: GZ("Distance Sensor", "recipes.html#distance-sensor"),
    q: [
      "Why is a resistor voltage divider mandatory on HC-SR04 ECHO with Raspberry Pi?",
      "ECHO outputs 5V while Pi GPIOs only tolerate 3.3V",
      "Sound waves cannot travel through 3.3V wires",
      "To amplify the buzzer volume",
      "Connecting a 5V ECHO signal straight to a Pi GPIO can permanently damage the chip.",
    ],
  },
  {
    id: 11,
    title: "PIR motion & relay switch",
    heading: "Detect body heat movement and switch isolated loads",
    example: "Energize a relay module whenever the PIR sensor triggers",
    detail:
      "Load Motion switch in the simulator and toggle the virtual PIR sensor to watch the relay indicator switch.",
    plain:
      "Passive Infrared (PIR) sensors like the HC-SR501 spot changes in infrared heat moving across their Fresnel lens and output a clean 3.3V HIGH pulse. Feeding that logic signal into a relay module keeps the delicate Pi GPIOs electrically isolated from higher-current lamps, fans, or locks.",
    keywords: {
      "PIR": "Passive Infrared sensor detecting moving warm bodies.",
      "relay": "Electrically controlled switch isolating Pi logic from high-power loads.",
      "OutputDevice": "gpiozero wrapper for relays, solenoids, and generic digital loads.",
    },
    code: `from gpiozero import MotionSensor, OutputDevice
from time import sleep

pir = MotionSensor(4)
relay = OutputDevice(17, active_high=True)

while True:
    if pir.motion_detected:
        relay.on()
        print("Motion detected -> Relay ON")
    else:
        relay.off()
        print("Idle -> Relay OFF")
    sleep(0.3)`,
    parts: ["pir", "relay"],
    expected: "Idle -> Relay OFF\nMotion detected -> Relay ON",
    exercise: "Keep the relay latched ON for 3 extra seconds after motion stops.",
    simExample: "Motion switch",
    reference: GZ("Motion Sensor", "recipes.html#motion-sensor"),
    q: [
      "What is the primary safety benefit of driving a lamp through a relay module?",
      "Electrical isolation between 3.3V Pi GPIOs and higher-current loads",
      "Increasing the PIR detection range to 100 m",
      "Providing built-in Wi-Fi",
      "Relays separate low-voltage control pins from the switched power circuit.",
    ],
  },
  {
    id: 12,
    title: "DHT22 temperature & humidity",
    heading: "Poll single-wire calibrated environmental data safely",
    example: "Read °C and %RH every 2 seconds and draw on a TFT LCD",
    detail:
      "Load Climate display inside the simulator and drag the temperature and humidity sliders live.",
    plain:
      "DHT22 sensors send factory-calibrated temperature and relative humidity over a single digital data wire. Because timing is strict under Linux, occasional checksum retries are normal — wrap reads in try/except RuntimeError and respect the sensor's minimum 2-second interval between conversions.",
    keywords: {
      "adafruit_dht": "CircuitPython library reading DHT11 and DHT22 sensors on Raspberry Pi.",
      "2-second interval": "DHT22 needs ~2 s between measurements for valid readings.",
    },
    code: `import board, adafruit_dht
from time import sleep

dht = adafruit_dht.DHT22(board.D17)

while True:
    try:
        print(f"Temp: {dht.temperature:.1f} °C | RH: {dht.humidity:.0f}%")
    except RuntimeError as err:
        print("Retrying:", err)
    sleep(2.0)`,
    parts: ["dht22"],
    expected: "Temp: 24.5 °C | RH: 52%",
    exercise: "Print a heat advisory warning whenever dht.temperature exceeds 30 °C.",
    simExample: "Climate display",
    reference: CP("DHT22 Library", "projects/dht/en/latest/"),
    q: [
      "What is the minimum safe polling interval for a DHT22 sensor?",
      "2 seconds",
      "10 milliseconds",
      "100 times per second",
      "Polling DHT22 faster than once every 2 seconds produces stale or failed reads.",
    ],
  },
  {
    id: 13,
    title: "I²C BME280 climate sensor",
    heading: "Read temperature, humidity & pressure on I²C bus 1",
    example: "Sample BME280 at address 0x76 over GPIO 2 (SDA) / GPIO 3 (SCL)",
    detail:
      "Load Weather station in the simulator to tweak ambient climate sliders and see live readings.",
    plain:
      "I²C lets many sensors and screens share just TWO wires — SDA (GPIO 2) carries data and SCL (GPIO 3) carries the clock. Each device listens exclusively to its own 7-bit address (BME280 uses 0x76 or 0x77). Compared with DHT22, BME280 responds faster, adds barometric pressure (hPa), and shares the bus cleanly with OLEDs and light sensors.",
    keywords: {
      "I²C bus 1": "Two-wire shared serial bus on BCM GPIO 2 (SDA) and GPIO 3 (SCL).",
      "0x76": "Default 7-bit I²C address for BME280 environmental breakouts.",
      "hPa": "Hectopascals — standard unit for barometric air pressure (~1013 hPa at sea level).",
    },
    code: `import board
from adafruit_bme280 import basic as adafruit_bme280
from time import sleep

bus = board.I2C()
sensor = adafruit_bme280.Adafruit_BME280_I2C(bus, address=0x76)

while True:
    print(f"{sensor.temperature:.1f} C | {sensor.humidity:.0f}% RH | {sensor.pressure:.1f} hPa")
    sleep(1.0)`,
    parts: ["i2c", "bme280"],
    expected: "23.4 C | 48% RH | 1013.2 hPa",
    exercise: "Log a rough weather trend: 'Storm watch' if pressure drops below 1000 hPa.",
    simExample: "Weather station",
    reference: CP("BME280 Guide", "projects/bme280/en/latest/"),
    q: [
      "Which BCM GPIO pins carry I²C bus 1 on Raspberry Pi 4?",
      "GPIO 2 (SDA) and GPIO 3 (SCL)",
      "GPIO 10 and GPIO 11",
      "GPIO 17 and GPIO 27",
      "SDA1 sits on BCM GPIO 2 (pin 3) and SCL1 sits on BCM GPIO 3 (pin 5).",
    ],
  },
  {
    id: 14,
    title: "I²C BH1750 ambient light meter",
    heading: "Decode raw 2-byte I²C lux measurements from 0x23",
    example: "Read raw ambient light bytes via smbus2 and convert to lux",
    detail:
      "Load Light meter inside the simulator and vary the brightness slider to inspect real lux values.",
    plain:
      "Unlike analog photoresistors (LDRs), the BH1750 returns calibrated digital lux directly over I²C at address 0x23 — no MCP3008 ADC required! Reading its two raw bytes and dividing by 1.2 gives direct SI illuminance in lux, great for auto-dimming displays or smart blinds.",
    keywords: {
      "0x23": "Default I²C address of the BH1750 ambient light sensor.",
      "lux": "SI unit measuring light intensity falling on a surface.",
      "smbus2": "Low-level Python library sending raw I²C read/write byte transactions.",
    },
    code: `from smbus2 import SMBus
from time import sleep

ADDR = 0x23
with SMBus(1) as bus:
    bus.write_byte(ADDR, 0x10)  # Continuous high-res mode
    sleep(0.2)
    while True:
        high, low = bus.read_i2c_block_data(ADDR, 0x10, 2)
        lux = ((high << 8) | low) / 1.2
        print(f"Ambient light: {lux:.1f} lux")
        sleep(0.5)`,
    parts: ["i2c"],
    expected: "Ambient light: 320.8 lux",
    exercise: "Print 'DIM' below 80 lux, 'INDOOR' up to 500 lux, and 'BRIGHT' above 500 lux.",
    simExample: "Light meter",
    reference: RPI("I²C Bus Docs", "computers/raspberry-pi.html#i2c"),
    q: [
      "What unit does the BH1750 I²C sensor measure directly?",
      "Lux (ambient light illuminance)",
      "Barometric pressure (hPa)",
      "Angular velocity (°/s)",
      "BH1750 outputs calibrated 16-bit light intensity readings convertible directly to lux.",
    ],
  },
  {
    id: 15,
    title: "I²C MPU6050 IMU tilt tracker",
    heading: "Combine 3-axis accelerometer and gyroscope data on 0x68",
    example: "Stream X/Y acceleration and Z rotation onto an LCD1602",
    detail:
      "Load Motion tracker in the simulator and drag the IMU tilt sliders to watch live telemetry.",
    plain:
      "An Inertial Measurement Unit (IMU) pairs an accelerometer (measuring gravity & linear tilt in g) with a gyroscope (measuring spin rate in °/s). The MPU6050 listens at I²C address 0x68, sharing the exact same two wires as your LCD1602 display (0x27).",
    keywords: {
      "IMU": "Inertial Measurement Unit combining accelerometer and gyroscope axes.",
      "0x68": "Default I²C address for MPU6050 motion sensors.",
    },
    code: `from mpu6050 import mpu6050
from RPLCD.i2c import CharLCD
from time import sleep

imu = mpu6050(0x68)
lcd = CharLCD("PCF8574", 0x27, cols=16, rows=2)

while True:
    a = imu.get_accel_data(g=True)
    rot = imu.get_gyro_data()
    lcd.cursor_pos = (0, 0)
    lcd.write_string(f"X {a['x']:+.2f} Y {a['y']:+.2f}")
    lcd.cursor_pos = (1, 0)
    lcd.write_string(f"Gyro Z {rot['z']:+6.1f}")
    print("Accel", a)
    sleep(0.2)`,
    parts: ["i2c", "lcd"],
    expected: "X +0.02 Y -0.05\nGyro Z   +0.0",
    exercise: "Print 'TILT ALERT' when abs(a['x']) > 0.5 or abs(a['y']) > 0.5.",
    simExample: "Motion tracker",
    reference: CP("MPU6050 Library", "projects/mpu6050/en/latest/"),
    q: [
      "Which two sensors are combined inside an MPU6050 IMU?",
      "3-axis accelerometer and 3-axis gyroscope",
      "Humidity sensor and microphone",
      "Ultrasonic transducer and GPS",
      "MPU6050 tracks both linear acceleration/tilt and angular rotation speed.",
    ],
  },
  {
    id: 16,
    title: "I²C SSD1306 OLED (128×64)",
    heading: "Draw crisp pixel UI dashboards sharing I²C with BME280",
    example: "Render temperature, humidity, and a live progress bar on 0x3C",
    detail:
      "Load Weather station in the simulator to watch BME280 (0x76) feed the SSD1306 OLED (0x3C) live.",
    plain:
      "SSD1306 OLED screens light individual organic pixels without a backlight, giving razor-sharp contrast even at small sizes. Both BME280 (0x76) and SSD1306 (0x3C) sit side-by-side on GPIO 2/3. Always finish drawing commands with oled.show() to flush the framebuffer out over I²C.",
    keywords: {
      "0x3C": "Standard I²C address for 128×64 SSD1306 monochrome OLED modules.",
      "oled.show()": "Transfers your drawn pixel buffer to the physical OLED screen.",
    },
    code: `import board, adafruit_ssd1306
from adafruit_bme280 import basic
from time import sleep

bus = board.I2C()
sensor = basic.Adafruit_BME280_I2C(bus, address=0x76)
oled = adafruit_ssd1306.SSD1306_I2C(128, 64, bus, addr=0x3C)

while True:
    temp, rh = sensor.temperature, sensor.humidity
    oled.fill(0)
    oled.text("WEATHER STATION", 4, 4, 1)
    oled.hline(4, 17, 120, 1)
    oled.text(f"Temp   {temp:.1f} C", 4, 24, 1)
    oled.text(f"RH     {rh:.0f} %", 4, 37, 1)
    oled.fill_rect(4, 52, int(1.2 * rh), 6, 1)
    oled.show()
    sleep(0.3)`,
    parts: ["i2c", "oled", "bme280"],
    expected: "128×64 OLED renders Temp, RH, and humidity bar graph",
    exercise: "Add a pressure line reading sensor.pressure in hPa.",
    simExample: "Weather station",
    reference: CP("SSD1306 OLED", "projects/ssd1306/en/latest/"),
    q: [
      "What happens if you forget to call oled.show() after oled.text()?",
      "Changes stay in memory and never appear on the physical screen",
      "The Pi immediately reboots",
      "The I²C address switches to 0x27",
      "SSD1306 buffers drawing commands locally until oled.show() flushes the frame over I²C.",
    ],
  },
  {
    id: 17,
    title: "I²C LCD1602 character display",
    heading: "Print crisp two-row status menus with RPLCD",
    example: "Write live 16×2 telemetry strings to PCF8574 address 0x27",
    detail:
      "Load Motion tracker in the simulator to watch both rows of the 16×2 LCD update every 200 ms.",
    plain:
      "Classic HD44780 LCD1602 modules display 2 lines × 16 characters with an inexpensive PCF8574 I²C backpack (0x27). Remember on real Pi hardware: many LCD backpacks run at 5V, so add a bidirectional I²C level shifter between SDA/SCL and the 3.3V Pi header.",
    keywords: {
      "PCF8574": "I²C expander backpack turning parallel LCD wires into 2 I²C wires.",
      "0x27": "Most common I²C address for LCD1602 backpacks (sometimes 0x3F).",
      "level shifter": "Protects 3.3V Pi SDA/SCL pins when connected to 5V I²C peripherals.",
    },
    code: `from RPLCD.i2c import CharLCD
from time import sleep

lcd = CharLCD("PCF8574", 0x27, cols=16, rows=2)
count = 0

while True:
    lcd.cursor_pos = (0, 0)
    lcd.write_string("Codnivo Pi 4 OK ")
    lcd.cursor_pos = (1, 0)
    lcd.write_string(f"Count: {count:<9d}")
    count += 1
    sleep(0.5)`,
    parts: ["i2c", "lcd"],
    expected: "Row 0: Codnivo Pi 4 OK\nRow 1: Count: 0",
    exercise: "Use fixed width padding so leftover digits never remain on row 1.",
    simExample: "Motion tracker",
    reference: RPI("I²C Bus Docs", "computers/raspberry-pi.html#i2c"),
    q: [
      "What hardware precaution matters when wiring a 5V LCD1602 I²C backpack to a real Pi 4?",
      "Use a bidirectional 3.3V ↔ 5V I²C level shifter on SDA and SCL",
      "Remove the GND wire",
      "Connect SDA directly to 5V",
      "5V pull-up resistors on LCD backpacks can exceed the Pi's 3.3V GPIO limit.",
    ],
  },
  {
    id: 18,
    title: "SPI MCP3008 8-channel ADC",
    heading: "Add 10-bit analog sensor inputs over high-speed SPI0",
    example: "Read potentiometer channel 0 via spidev on CE0",
    detail:
      "Load Matrix level meter in the simulator and turn the analog dial to watch Channel 0 swing 0–1023.",
    plain:
      "Unlike Arduino Uno, ESP32, and Pi Pico, Raspberry Pi 4 has NO built-in analog-to-digital converter (ADC). An MCP3008 chip bridges that gap: it samples 8 analog inputs (0–3.3V) with 10-bit resolution (0–1023) and streams them back over SPI0 (MOSI GPIO 10, MISO GPIO 9, SCLK GPIO 11, CE0 GPIO 8). Power MCP3008 from 3.3V so MISO returns safe 3.3V logic.",
    keywords: {
      "SPI0": "Full-duplex 4-wire bus: MOSI (10), MISO (9), SCLK (11), CE0 (8)/CE1 (7).",
      "MCP3008": "External 8-channel, 10-bit SPI analog-to-digital converter IC.",
      "spidev": "Linux Python driver sending raw SPI byte transfers via /dev/spidev0.x.",
    },
    code: `import spidev
from time import sleep

adc = spidev.SpiDev()
adc.open(0, 0)  # SPI0, CE0 (GPIO 8)
adc.max_speed_hz = 1000000

while True:
    data = adc.xfer2([1, 0x80, 0])  # Single-ended CH0
    value = ((data[1] & 3) << 8) | data[2]
    volts = (value / 1023) * 3.3
    print(f"CH0 raw = {value} ({volts:.2f} V)")
    sleep(0.25)`,
    parts: ["spi", "adc"],
    expected: "CH0 raw = 512 (1.65 V)",
    exercise: "Switch byte 1 from 0x80 to 0x90 to sample analog channel 1 instead.",
    simExample: "Matrix level meter",
    reference: GZ("MCP3008 Guide", "recipes.html#potentiometer"),
    q: [
      "Why does a Raspberry Pi 4 need an MCP3008 chip to read a potentiometer?",
      "Raspberry Pi 4 has no built-in analog-to-digital converter (ADC)",
      "Potentiometers only work over HDMI",
      "SPI pins run at 12V",
      "Pi 4 GPIOs are strictly digital, so an external SPI ADC converts analog voltage into numbers.",
    ],
  },
  {
    id: 19,
    title: "SPI MAX7219 8×8 LED matrix",
    heading: "Share SPI0 cleanly between MCP3008 (CE0) and MAX7219 (CE1)",
    example: "Draw a live bar graph on the 8×8 matrix driven by the ADC dial",
    detail:
      "Load Matrix level meter in the simulator to watch CE0 and CE1 cooperate on the shared SPI0 bus!",
    plain:
      "SPI peripherals share MOSI, MISO, and SCLK while each chip gets its own Chip Enable (CE/CS) pin. Pulling CE0 LOW talks solely to the MCP3008 ADC; pulling CE1 LOW talks solely to the MAX7219 LED matrix driver. Initializing registers 0x0C (shutdown off), 0x0B (scan all 8 rows), and 0x0A (brightness) prepares the matrix for crisp animations.",
    keywords: {
      "CE0 / CE1": "Chip-Enable lines selecting which single SPI peripheral is active.",
      "0x0C / 0x0B": "MAX7219 control registers enabling normal operation and 8-row scanning.",
    },
    code: `import spidev
from time import sleep

adc = spidev.SpiDev(); adc.open(0, 0); adc.max_speed_hz = 1000000
matrix = spidev.SpiDev(); matrix.open(0, 1); matrix.max_speed_hz = 1000000
matrix.xfer2([0x0C, 1]); matrix.xfer2([0x0B, 7]); matrix.xfer2([0x0A, 10])

while True:
    data = adc.xfer2([1, 0x80, 0])
    n = ((data[1] & 3) << 8) | data[2]
    height = round(8 * n / 1023)
    for i in range(8):
        matrix.xfer2([8 - i, 255 if i < height else 0])
    sleep(0.25)`,
    parts: ["spi", "adc", "matrix"],
    expected: "8×8 LED bar graph rises and falls with the MCP3008 dial",
    exercise: "Swap 255 for 0xAA on odd rows to draw a striped meter pattern.",
    simExample: "Matrix level meter",
    reference: RPI("SPI Hardware Bus", "computers/raspberry-pi.html#spi"),
    q: [
      "How do two SPI devices share MOSI, MISO, and SCLK without colliding?",
      "Each device uses its own Chip Enable (CE/CS) line",
      "Each device has a 7-bit I²C address",
      "They take turns every 10 seconds automatically",
      "Only the SPI peripheral whose CS/CE pin is driven LOW listens and responds.",
    ],
  },
  {
    id: 20,
    title: "SPI ILI9341 TFT LCD (320×240)",
    heading: "Push 16-bit RGB565 color dashboards with Pillow over SPI0",
    example: "Render a live DHT22 color weather panel onto the 320×240 TFT",
    detail:
      "Load Climate display in the simulator to watch Pillow graphics update on the 3D color TFT LCD.",
    plain:
      "The ILI9341 drives 320×240 RGB565 color pixels over SPI0 using MOSI, SCLK, CE0, plus two extra control lines: DC (Data/Command) tells the chip whether incoming bytes are register instructions or pixel colors, and RST resets the panel cleanly on boot. Pair Pillow's ImageDraw with tft.image(image) to build crisp handheld GUIs.",
    keywords: {
      "RGB565": "16-bit color encoding (5 red, 6 green, 5 blue bits per pixel).",
      "DC pin": "Data/Command line separating display commands from raw pixel bytes.",
      "Pillow": "Python Imaging Library used to draw text, cards, and gauges off-screen.",
    },
    code: `import board, digitalio, adafruit_dht
from adafruit_rgb_display import ili9341
from PIL import Image, ImageDraw
from time import sleep

tft = ili9341.ILI9341(
    board.SPI(),
    cs=digitalio.DigitalInOut(board.CE0),
    dc=digitalio.DigitalInOut(board.D25),
    rst=digitalio.DigitalInOut(board.D24),
    rotation=90,
)
dht = adafruit_dht.DHT22(board.D17)

while True:
    img = Image.new("RGB", (320, 240), "#0c2034")
    pen = ImageDraw.Draw(img)
    pen.text((20, 22), "WEATHER STATION", fill="#70d3ff", font_size=20)
    pen.text((18, 68), f"{dht.temperature:.1f} °C", fill="white", font_size=49)
    pen.text((20, 155), f"Humidity  {dht.humidity:.0f}%", fill="#65ebc7", font_size=28)
    tft.image(img)
    sleep(2)`,
    parts: ["spi", "tft", "dht22"],
    expected: "320×240 color TFT renders WEATHER STATION, temperature & humidity",
    exercise: "Add a rounded colored alert bar along the bottom when humidity > 65%.",
    simExample: "Climate display",
    reference: CP("ILI9341 TFT Guide", "projects/rgb_display/en/latest/"),
    q: [
      "What is the role of the DC pin on an ILI9341 SPI TFT display?",
      "Selects whether incoming SPI bytes are commands or pixel data",
      "Adjusts backlight brightness via PWM",
      "Reads touchscreen coordinates",
      "DC (Data/Command) toggles the ILI9341 between register instructions and framebuffer bytes.",
    ],
  },
  {
    id: 21,
    title: "Pi Camera preview & capture",
    heading: "Capture CSI frames and save snapshots with Picamera2",
    example: "Grab a JPEG snapshot and inspect NumPy frame dimensions",
    detail:
      "Load Camera preview in the simulator (use Virtual scene or Sample photo under Camera source if you have no webcam).",
    plain:
      "Raspberry Pi Camera modules attach straight to the high-bandwidth CSI ribbon connector rather than USB. Picamera2 captures frames directly as NumPy arrays (height × width × channels), making it effortless to save JPEGs or feed images directly into OpenCV and machine learning models.",
    keywords: {
      "CSI port": "Camera Serial Interface ribbon connector feeding raw frames directly to the Pi GPU/ISP.",
      "Picamera2": "Modern official Python library for Raspberry Pi Camera capture.",
      "frame.shape": "NumPy tuple (height, width, channels) describing every captured image.",
    },
    code: `from picamera2 import Picamera2
from time import sleep

with Picamera2() as cam:
    cam.start()
    cam.capture_file("snapshot.jpg")
    frame = cam.capture_array()
    print("Camera frame", frame.shape)
    while True:
        frame = cam.capture_array()
        sleep(0.06)`,
    parts: ["camera"],
    expected: "Camera frame (360, 640, 3)",
    exercise: "Check PIR camera trap in the simulator to trigger JPEG snapshots only on motion!",
    simExample: "Camera preview",
    reference: RPI("Camera Software", "computers/camera_software.html"),
    q: [
      "Which dedicated connector attaches a Raspberry Pi Camera module directly to Pi 4?",
      "CSI ribbon connector",
      "3.5mm audio jack",
      "GPIO pin 2",
      "Pi Camera modules plug into the CSI ribbon port for low-latency frame capture.",
    ],
  },
  {
    id: 22,
    title: "OpenCV Canny edges & QR scanner",
    heading: "Filter live camera frames with NumPy and OpenCV 4",
    example: "Run Canny edge detection and count live edge pixels",
    detail:
      "Load Edge detection (or QR scanner) inside the simulator to inspect real-time processed frames!",
    plain:
      "OpenCV converts color frames into grayscale, spots sharp brightness gradients with Canny edge detection, and even decodes QR codes with cv2.QRCodeDetector() — completely offline without cloud APIs. Converting to grayscale first cuts memory and computation to one third.",
    keywords: {
      "cv2.Canny()": "Finds crisp object outlines using low and high gradient thresholds.",
      "BGR2GRAY": "Converts 3-channel color images into single-channel grayscale intensity.",
      "QRCodeDetector": "Built-in OpenCV decoder returning text and corner polygon points.",
    },
    code: `from picamera2 import Picamera2
import cv2
from time import sleep

camera = Picamera2()
camera.configure(
    camera.create_preview_configuration(main={"size": (640, 360), "format": "RGB888"})
)
camera.start()

while True:
    frame = camera.capture_array()
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    edges = cv2.Canny(gray, 60, 130)
    cv2.imshow("Edges", edges)
    print("Edge pixels:", cv2.countNonZero(edges))
    sleep(0.25)`,
    parts: ["camera"],
    expected: "Edge pixels: 4820",
    exercise: "Raise the Canny thresholds to (100, 200) and compare how many edge pixels remain.",
    simExample: "Edge detection",
    reference: CV("Canny Edge Detection", "da/d22/tutorial_py_canny.html"),
    q: [
      "Why do OpenCV pipelines usually convert frames to grayscale before Canny edge detection?",
      "Grayscale keeps intensity gradients while cutting data to one channel for speed",
      "Color images cannot be stored in RAM",
      "To flip the camera upside down",
      "Edge detection evaluates brightness changes, so a single grayscale channel is faster and cleaner.",
    ],
  },
  {
    id: 23,
    title: "Motion alarm & color tracking",
    heading: "Link OpenCV visual detection directly to servos and buzzers",
    example: "Track red objects in HSV space and aim an SG90 servo toward them",
    detail:
      "Load Color tracking (or Motion alarm) in the simulator to watch computer vision drive real 3D actuators.",
    plain:
      "Closing the loop between camera pixels and GPIO actuators turns a Pi into an intelligent robot. HSV color space separates Hue (color) from Brightness, making red object tracking reliable even as room lighting shifts. Computing the largest contour's center X lets you steer a pan servo directly toward the target.",
    keywords: {
      "HSV": "Hue, Saturation, Value color space — far better than RGB for color tracking.",
      "findContours": "Extracts connected outline blobs from a binary threshold mask.",
    },
    code: `import cv2
from gpiozero import AngularServo
from time import sleep

servo = AngularServo(17)
camera = cv2.VideoCapture(0)

while True:
    ok, frame = camera.read()
    if not ok:
        break
    hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
    mask = cv2.inRange(hsv, (0, 95, 90), (10, 255, 255))
    mask |= cv2.inRange(hsv, (170, 95, 90), (179, 255, 255))
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if contours:
        blob = max(contours, key=cv2.contourArea)
        if cv2.contourArea(blob) > 80:
            x, y, w, h = cv2.boundingRect(blob)
            servo.angle = (x + w / 2) * 180 / frame.shape[1] - 90
            cv2.rectangle(frame, (x, y), (x + w, y + h), (0, 255, 255), 2)
    cv2.imshow("Pi Camera", frame)
    sleep(0.06)`,
    parts: ["camera", "servo"],
    expected: "Servo angle tracks horizontal center of the largest red object",
    exercise: "Try Motion alarm next to swap the servo for a piezo buzzer triggered by cv2.absdiff.",
    simExample: "Color tracking",
    reference: CV("Changing Colorspaces", "df/d9d/tutorial_py_colorspaces.html"),
    q: [
      "Why is HSV preferred over raw RGB when tracking a colored object on camera?",
      "Hue stays stable even when room brightness changes",
      "HSV uses 10× more pins",
      "RGB cannot represent red",
      "Separating Hue from Value prevents shadows from breaking your color mask.",
    ],
  },
  {
    id: 24,
    title: "NanoDet & YuNet AI detection",
    heading: "Run local ONNX object & face detection with zero cloud uploads",
    example: "Detect 80 object classes and stream annotated frames to the TFT LCD",
    detail:
      "Load Live object detection (or Face detection / Face blur) in the simulator to test local ONNX AI!",
    plain:
      "Codnivo's integrated Raspberry Pi simulator bundles quantized ONNX vision models directly in the browser: NanoDet detects 80 everyday object classes, while YuNet localizes faces (great for LED alerts or privacy face-blur). Processing stays 100% local — frames never leave your machine.",
    keywords: {
      "NanoDet": "Lightweight 80-class anchor-free object detector built for edge CPUs.",
      "YuNet": "Fast compact face detector well suited for Raspberry Pi pipelines.",
      "ONNX": "Portable neural network runtime format enabling fast local CPU inference.",
    },
    code: `import cv2, board, digitalio
from adafruit_rgb_display import ili9341
from PIL import Image, ImageOps
from codnivo_vision import ObjectDetector, draw
from time import sleep

tft = ili9341.ILI9341(
    board.SPI(),
    cs=digitalio.DigitalInOut(board.CE0),
    dc=digitalio.DigitalInOut(board.D25),
    rst=digitalio.DigitalInOut(board.D24),
    rotation=90,
)
detector = ObjectDetector()
camera = cv2.VideoCapture(0)

while True:
    ok, frame = camera.read()
    if not ok:
        break
    objects = detector.detect(frame)
    draw(frame, objects)
    rgb = Image.fromarray(frame[:, :, ::-1])
    tft.image(ImageOps.pad(rgb, (320, 240)))
    print([obj.label for obj in objects])
    sleep(0.06)`,
    parts: ["camera", "spi", "tft"],
    expected: "['person', 'cup'] — annotated frame mirrored on 320×240 TFT",
    exercise: "Try Face detection and Face blur in the simulator to experiment with YuNet privacy masks.",
    simExample: "Live object detection",
    reference: RPI("Camera Software", "computers/camera_software.html"),
    q: [
      "What is a key privacy benefit of running NanoDet/YuNet locally on Raspberry Pi?",
      "Camera frames stay on the device with zero cloud upload latency or leaks",
      "It requires a credit card per frame",
      "It eliminates the need for a camera lens",
      "Local edge inference keeps video private and works completely offline.",
    ],
  },
  {
    id: 25,
    title: "Full Pi 4 workbench capstone",
    heading: "Unite GPIO, I²C, SPI, CSI camera, and displays on one board",
    example: "Orchestrate LED, button, BME280, OLED, BH1750, MCP3008, MAX7219 & camera",
    detail:
      "Load Full workbench in the simulator to verify every single bus cooperating cleanly without pin conflicts!",
    plain:
      "Production embedded Linux projects integrate multiple buses simultaneously. On Raspberry Pi 4, I²C bus 1 (GPIO 2/3) carries BME280 (0x76), BH1750 (0x23), and SSD1306 (0x3C) together; SPI0 (GPIO 7–11) shares MCP3008 (CE0) and MAX7219 (CE1); GPIO handles user LEDs and buttons; and CSI feeds the Pi Camera. Designing clean pin budgets prevents collisions before you plug in a single jumper wire.",
    keywords: {
      "pin budget": "Upfront map ensuring no two peripherals fight over the same GPIO, CS, or I²C address.",
      "multi-bus": "Running GPIO, I²C, SPI, and CSI peripherals simultaneously inside one script.",
    },
    code: `import board, spidev, adafruit_ssd1306
from adafruit_bme280 import basic
from gpiozero import LED, Button
from picamera2 import Picamera2
from time import sleep

led = LED(17)
button = Button(2)
bus = board.I2C()
bme = basic.Adafruit_BME280_I2C(bus, address=0x76)
oled = adafruit_ssd1306.SSD1306_I2C(128, 64, bus, addr=0x3C)
adc = spidev.SpiDev(); adc.open(0, 0); adc.max_speed_hz = 1000000

with Picamera2() as cam:
    cam.start()
    while True:
        led.value = button.is_pressed
        raw = adc.xfer2([1, 0x80, 0])
        adc_val = ((raw[1] & 3) << 8) | raw[2]
        oled.fill(0)
        oled.text("PI 4 WORKBENCH", 4, 2, 1)
        oled.text(f"T:{bme.temperature:.1f}C H:{bme.humidity:.0f}%", 4, 20, 1)
        oled.text(f"ADC:{adc_val:4d}", 4, 38, 1)
        oled.show()
        print(f"T={bme.temperature:.1f}C RH={bme.humidity:.0f}% ADC={adc_val}")
        sleep(0.5)`,
    parts: ["led", "button", "i2c", "bme280", "oled", "spi", "adc", "matrix", "camera"],
    expected: "T=23.4C RH=48% ADC=512 (OLED & camera running together)",
    exercise: "Add a PIR motion check from Lab 11 to trigger cam.capture_file('event.jpg') automatically!",
    simExample: "Full workbench",
    reference: RPI("Raspberry Pi Hardware", "computers/raspberry-pi.html"),
    q: [
      "What single planning habit prevents wiring conflicts across GPIO, I²C, and SPI projects?",
      "Creating a pin & bus address budget before wiring",
      "Connecting every wire to 5V",
      "Using the same I²C address for every sensor",
      "A pin budget tracks every BCM GPIO, SPI CE pin, and 7-bit I²C address upfront.",
    ],
  },
];

export const rpiModules = rpiModuleDefs.map((mod, index) => ({
  ...mod,
  index,
  items: mod.ids.map((id) => rpiLessons[id]),
}));
