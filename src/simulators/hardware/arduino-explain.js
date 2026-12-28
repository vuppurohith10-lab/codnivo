// Plain-English line-by-line & block explainer for Arduino Uno R3 sketches.
// Works dynamically on both starter lessons and student-edited sketches.

const rules = [
  { re: /HAL_GPIO_TogglePin\s*\(/, explain: () => "Toggles the STM32 GPIO output pin between 0V (LOW) and 3.3V (HIGH)." },
  { re: /HAL_GPIO_WritePin\s*\(/, explain: () => "Drives an STM32 GPIO pin explicitly to SET (3.3V) or RESET (0V)." },
  { re: /HAL_GPIO_ReadPin\s*\(/, explain: () => "Reads the logic level of an STM32 input pin (B1 PC13 reads LOW when pressed)." },
  { re: /HAL_Delay\s*\(\s*([^)]+)\s*\)/, explain: (m) => `Pauses STM32 execution for ${m[1].trim()} ms using the Cortex-M4 SysTick timer.` },
  { re: /HAL_ADC_GetValue\s*\(/, explain: () => "Reads a 12-bit analog conversion (0–4095 for 0–3.3V) from ADC1 (PA0)." },
  { re: /HAL_ADC_Start_DMA\s*\(/, explain: () => "Starts background DMA transfers from ADC1 straight into RAM with zero CPU wait." },
  { re: /HAL_UART_Transmit(?:_DMA)?\s*\(/, explain: () => "Sends telemetry text over USART2 (PA2/PA3) through the ST-LINK virtual COM port." },
  { re: /__HAL_TIM_SET_COMPARE\s*\(/, explain: () => "Updates the hardware timer CCR compare register to adjust PWM duty cycle or servo pulse." },
  { re: /HAL_IWDG_Refresh\s*\(/, explain: () => "Feeds the Independent Watchdog timer to prevent an automatic safety reset." },
  { re: /HAL_FLASH_Program\s*\(/, explain: () => "Writes persistent data (such as a boot counter) into internal non-volatile Flash." },
  { re: /lcd_print\s*\(/, explain: () => "Prints text directly onto the 16×2 I2C1 LCD (PB8 SCL / PB9 SDA)." },
  { re: /\bprintf\s*\(/, explain: () => "Formats and streams a message to the Serial / USART2 Monitor." },
  {
    re: /analogReadTemp\s*\(\s*\)/,
    explain: () =>
      `Reads the RP2040 chip's built-in internal temperature sensor in °C (no external sensor needed).`,
  },
  {
    re: /analogWriteRange\s*\(\s*([^)]+)\s*\)/,
    explain: (m) =>
      `Sets the top value for analogWrite() PWM brightness (0 to ${m[1].trim()}).`,
  },
  {
    re: /rp2040\.(?:getFreeHeap|f_cpu)\s*\(\s*\)/,
    explain: () =>
      `Reads the Pico clock in Hz with f_cpu() or the number of free heap bytes with getFreeHeap().`,
  },
  {
    re: /Wire\.set(?:SDA|SCL)\s*\(\s*([^)]+)\s*\)/,
    explain: (m) =>
      `Selects Pi Pico GPIO ${m[1].trim()} for the I2C display/sensor bus.`,
  },
  {
    re: /ledcAttach\s*\(\s*([^,]+)\s*,\s*([^,]+)\s*,\s*([^)]+)\s*\)/,
    explain: (m) =>
      `Configures ESP32 hardware PWM on GPIO ${m[1].trim()} at ${m[2].trim()} Hz with ${m[3].trim()}-bit resolution.`,
  },
  {
    re: /ledcWrite\s*\(\s*([^,]+)\s*,\s*([^)]+)\s*\)/,
    explain: (m) =>
      `Sets the ESP32 LEDC PWM duty cycle on GPIO ${m[1].trim()} to ${m[2].trim()} to adjust brightness or speed.`,
  },
  {
    re: /touchRead\s*\(\s*([^)]+)\s*\)/,
    explain: (m) =>
      `Measures the built-in capacitive touch sensor on pin ${m[1].trim()} — the number drops sharply when touched.`,
  },
  {
    re: /analogReadResolution\s*\(\s*([^)]+)\s*\)/,
    explain: (m) =>
      `Sets analog reading resolution to ${m[1].trim()} bits (12-bit gives 0 to 4095 on ESP32).`,
  },
  {
    re: /WiFi\.begin\s*\(/,
    explain: () =>
      `Starts connecting the ESP32 to the configured Wi-Fi network in Station (STA) mode.`,
  },
  {
    re: /WiFi\.softAP\s*\(/,
    explain: () =>
      `Broadcasts a Wi-Fi Access Point directly from the ESP32 so phones or laptops can connect to it.`,
  },
  {
    re: /WiFi\.localIP\s*\(\s*\)/,
    explain: () =>
      `Returns the IP address assigned to the ESP32 by the Wi-Fi router.`,
  },
  {
    re: /WiFi\.RSSI\s*\(\s*\)/,
    explain: () =>
      `Measures the Wi-Fi signal strength in dBm (numbers closer to 0 mean a stronger signal).`,
  },
  {
    re: /EEPROM\.begin\s*\(\s*([^)]+)\s*\)/,
    explain: (m) =>
      `Prepares ${m[1].trim()} bytes of flash-backed EEPROM storage.`,
  },
  {
    re: /EEPROM\.commit\s*\(\s*\)/,
    explain: () =>
      `Permanently saves pending EEPROM changes to Flash so they survive power loss.`,
  },
  {
    re: /esp_sleep_enable_timer_wakeup\s*\(\s*([^)]+)\s*\)/,
    explain: (m) =>
      `Sets the ESP32 deep-sleep wake-up timer to ${m[1].trim()} microseconds.`,
  },
  {
    re: /esp_deep_sleep_start\s*\(\s*\)/,
    explain: () =>
      `Puts the ESP32 into ultra-low-power deep sleep until the wake-up timer fires.`,
  },
  {
    re: /ESP\.get(?:ChipModel|CpuFreqMHz|FreeHeap|FlashChipSize)\s*\(\s*\)/,
    explain: () =>
      `Reads hardware diagnostics (chip model, clock speed, free RAM, or flash size) from the ESP32.`,
  },
  {
    re: /^\s*#\s*include\s*[<"]([^>"]+)[>"]/,
    explain: (m) =>
      `Loads the ${m[1].replace(/\.h$/, "")} helper library so this sketch can use its ready-made commands.`,
  },
  {
    re: /^\s*#\s*define\s+(\w+)\s+(.+)/,
    explain: (m) =>
      `Gives the easy name "${m[1]}" to the value ${m[2].trim()} so the code is easier to read and change.`,
  },
  {
    re: /^\s*void\s+setup\s*\(\s*\)/,
    explain: () =>
      `Starts setup(): everything inside these curly braces runs one time when the Arduino turns on or resets.`,
  },
  {
    re: /^\s*void\s+loop\s*\(\s*\)/,
    explain: () =>
      `Starts loop(): everything inside these curly braces repeats over and over forever.`,
  },
  {
    re: /^\s*Serial\.begin\s*\(\s*(\d+)\s*\)/,
    explain: (m) =>
      `Opens the USB Serial Monitor connection at ${m[1]} bits per second so the board can send text messages to your screen.`,
  },
  {
    re: /^\s*Serial\.println\s*\((.*)\)\s*;/,
    explain: (m) =>
      `Prints ${m[1].trim() || "a blank line"} to the Serial Monitor and moves to a new line.`,
  },
  {
    re: /^\s*Serial\.print\s*\((.*)\)\s*;/,
    explain: (m) =>
      `Prints ${m[1].trim()} to the Serial Monitor and stays on the same line.`,
  },
  {
    re: /^\s*Serial\.read(?:StringUntil|String)?\s*\(/,
    explain: () =>
      `Reads text or a command that you typed into the Serial Monitor.`,
  },
  {
    re: /Serial\.available\s*\(\s*\)/,
    explain: () =>
      `Checks whether any new message is waiting in the Serial Monitor input buffer.`,
  },
  {
    re: /^\s*pinMode\s*\(\s*([^,]+)\s*,\s*INPUT_PULLUP\s*\)\s*;/,
    explain: (m) =>
      `Sets pin ${m[1].trim()} as an input with the board's built-in resistor turned on (reads HIGH until a button pulls it to GND/LOW).`,
  },
  {
    re: /^\s*pinMode\s*\(\s*([^,]+)\s*,\s*(OUTPUT|INPUT)\s*\)\s*;/,
    explain: (m) =>
      m[2] === "OUTPUT"
        ? `Tells the Arduino that pin ${m[1].trim()} will send electricity out (for example, to an LED or buzzer).`
        : `Tells the Arduino that pin ${m[1].trim()} will listen for an incoming signal (like a button or sensor).`,
  },
  {
    re: /^\s*digitalWrite\s*\(\s*([^,]+)\s*,\s*HIGH\s*\)\s*;/,
    explain: (m) =>
      `Sends 5V (HIGH / ON) to pin ${m[1].trim()}.`,
  },
  {
    re: /^\s*digitalWrite\s*\(\s*([^,]+)\s*,\s*LOW\s*\)\s*;/,
    explain: (m) =>
      `Sends 0V (LOW / OFF) to pin ${m[1].trim()}.`,
  },
  {
    re: /^\s*digitalWrite\s*\(\s*([^,]+)\s*,\s*([^)]+)\s*\)\s*;/,
    explain: (m) =>
      `Turns pin ${m[1].trim()} ON or OFF based on the value of ${m[2].trim()}.`,
  },
  {
    re: /digitalRead\s*\(\s*([^)]+)\s*\)/,
    explain: (m) =>
      `Checks if pin ${m[1].trim()} is currently receiving 5V (HIGH) or 0V (LOW).`,
  },
  {
    re: /^\s*analogWrite\s*\(\s*([^,]+)\s*,\s*([^)]+)\s*\)\s*;/,
    explain: (m) =>
      `Uses fast PWM switching on pin ${m[1].trim()} with brightness/power level ${m[2].trim()} (0 = off, 255 = full).`,
  },
  {
    re: /analogRead\s*\(\s*([^)]+)\s*\)/,
    explain: (m) =>
      `Measures the voltage on analog pin ${m[1].trim()} and converts it into a number from 0 (0V) to 1023 (5V).`,
  },
  {
    re: /^\s*delay\s*\(\s*([^)]+)\s*\)\s*;/,
    explain: (m) => {
      const n = Number(m[1]);
      return Number.isFinite(n)
        ? `Pauses the board for ${n} milliseconds (${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 2)} s). Nothing else runs during this wait.`
        : `Pauses the board for ${m[1].trim()} milliseconds before continuing.`;
    },
  },
  {
    re: /delayMicroseconds\s*\(\s*([^)]+)\s*\)/,
    explain: (m) =>
      `Makes a super-tiny pause of ${m[1].trim()} microseconds (millionths of a second), often used for sensor trigger pulses.`,
  },
  {
    re: /millis\s*\(\s*\)/,
    explain: () =>
      `Gets how many milliseconds the Arduino has been running, so you can time tasks without freezing the board with delay().`,
  },
  {
    re: /\bmap\s*\(/,
    explain: () =>
      `Rescales a number from one range to another (for example, turning 0–1023 from a knob into 0–180 degrees for a servo).`,
  },
  {
    re: /\btone\s*\(\s*([^,]+)\s*,\s*([^,)]+)/,
    explain: (m) =>
      `Plays a musical note or beep at ${m[2].trim()} Hz on buzzer pin ${m[1].trim()}.`,
  },
  {
    re: /\bnoTone\s*\(\s*([^)]+)\s*\)/,
    explain: (m) => `Stops playing sound on pin ${m[1].trim()}.`,
  },
  {
    re: /\.attach\s*\(\s*([^)]+)\s*\)/,
    explain: (m) =>
      `Connects the servo motor object to PWM control pin ${m[1].trim()}.`,
  },
  {
    re: /\.write\s*\(\s*([^)]+)\s*\)/,
    explain: (m) =>
      `Moves the servo motor to angle ${m[1].trim()} degrees (or writes a value to the component).`,
  },
  {
    re: /lcd\.(?:init|begin)\s*\(/,
    explain: () => `Wakes up and prepares the 16×2 LCD screen so it can display text.`,
  },
  {
    re: /lcd\.setCursor\s*\(\s*([^,]+)\s*,\s*([^)]+)\s*\)/,
    explain: (m) =>
      `Moves the LCD text cursor to column ${m[1].trim()}, row ${m[2].trim()} (counting starts at 0).`,
  },
  {
    re: /lcd\.print\s*\((.*)\)\s*;/,
    explain: (m) => `Shows ${m[1].trim()} on the LCD screen at the current cursor spot.`,
  },
  {
    re: /lcd\.clear\s*\(\s*\)/,
    explain: () => `Wipes all text off the LCD screen.`,
  },
  {
    re: /pulseIn\s*\(\s*([^,]+)/,
    explain: (m) =>
      `Times how long an echo pulse stays HIGH on pin ${m[1].trim()} — used by the ultrasonic sensor to calculate distance.`,
  },
  {
    re: /dht\.readTemperature|dht\.readHumidity/,
    explain: () =>
      `Reads the latest temperature or humidity value measured by the DHT sensor.`,
  },
  {
    re: /attachInterrupt\s*\(/,
    explain: () =>
      `Watches a pin in the background so a button or sensor triggers an instant reaction (ISR), even while loop() is busy.`,
  },
  {
    re: /EEPROM\.(?:update|write|put)\s*\(/,
    explain: () =>
      `Saves data inside permanent EEPROM memory so the value is still there after power is turned off.`,
  },
  {
    re: /EEPROM\.(?:read|get)\s*\(/,
    explain: () =>
      `Reads a saved value back from permanent EEPROM memory when the board restarts.`,
  },
  {
    re: /^\s*(?:const\s+)?(?:unsigned\s+)?(?:int|long|short|float|double|bool|boolean|byte|char)\s+(\w+)\s*=\s*([^;]+);/,
    explain: (m) =>
      `Creates a named box (variable) called "${m[1]}" and stores ${m[2].trim()} inside it.`,
  },
  {
    re: /^\s*if\s*\((.*)\)/,
    explain: (m) =>
      `Checks a condition: only run the next block if (${m[1].trim()}) is true.`,
  },
  {
    re: /^\s*else\s+if\s*\((.*)\)/,
    explain: (m) =>
      `Otherwise, check if (${m[1].trim()}) is true and run this block instead.`,
  },
  {
    re: /^\s*else\b/,
    explain: () =>
      `Otherwise (if none of the checks above were true), run this backup block.`,
  },
  {
    re: /^\s*for\s*\((.*)\)/,
    explain: () =>
      `Starts a counting loop that repeats a block of code a set number of times.`,
  },
  {
    re: /^\s*while\s*\((.*)\)/,
    explain: (m) =>
      `Keeps repeating this block for as long as (${m[1].trim()}) stays true.`,
  },
  {
    re: /^\s*switch\s*\((.*)\)/,
    explain: (m) =>
      `Picks one matching path based on the current value of ${m[1].trim()}.`,
  },
  {
    re: /^\s*return\b/,
    explain: () => `Finishes the current function and sends back its result.`,
  },
];

export function explainArduinoCode(source, board = "uno") {
  const lines = String(source || "").split("\n");
  const steps = [];
  let inBlockComment = false;

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const trimmed = raw.trim();
    if (!trimmed) continue;
    if (inBlockComment) {
      if (trimmed.includes("*/")) inBlockComment = false;
      continue;
    }
    if (trimmed.startsWith("/*")) {
      if (!trimmed.includes("*/")) inBlockComment = true;
      continue;
    }
    if (trimmed.startsWith("//") || trimmed === "{" || trimmed === "}") continue;

    // Strip trailing inline comment for matching while keeping display concise.
    const clean = trimmed.replace(/\/\/.*$/, "").trim();
    if (!clean) continue;

    for (const rule of rules) {
      const match = clean.match(rule.re);
      if (match) {
        steps.push({
          line: i + 1,
          code: clean.length > 68 ? clean.slice(0, 65) + "…" : clean,
          text: rule.explain(match),
        });
        break;
      }
    }
    if (steps.length >= 16) break;
  }

  const hasSetup = /\bvoid\s+setup\s*\(/.test(source);
  const hasLoop = /\bvoid\s+loop\s*\(/.test(source);
  const usesMillis = /\bmillis\s*\(/.test(source);
  const usesDelay = /\bdelay\s*\(/.test(source);
  const usesWifi = /\bWiFi\./.test(source);
  const usesSleep = /\besp_deep_sleep_start\s*\(/.test(source);
  const usesSerial = /\bSerial\./.test(source);

  const flowParts = [];
  if (hasSetup) flowParts.push("runs setup() once at power-on");
  if (hasLoop) flowParts.push("repeats loop() endlessly");
  if (usesWifi) flowParts.push("uses built-in ESP32 Wi-Fi");
  if (usesSleep) flowParts.push("enters ultra-low-power deep sleep");
  if (usesMillis) flowParts.push("uses non-blocking millis() timing");
  else if (usesDelay) flowParts.push("uses delay() pauses between actions");
  if (usesSerial) flowParts.push("prints live info to the Serial Monitor");

  const boardLabel =
    board === "esp32"
      ? "ESP32 DevKit V1"
      : board === "pico"
        ? "Raspberry Pi Pico (RP2040)"
        : "Arduino Uno R3";
  const overview = flowParts.length
    ? `In simple words: this ${boardLabel} sketch ${flowParts.join(", ")}.`
    : `In simple words: this sketch runs on the ${boardLabel} pin by pin from top to bottom.`;

  return { overview, steps };
}
