// Plain-English explainer for STM32 HAL C code.
const RULES = [
  [/HAL_GPIO_TogglePin/, "Flips a GPIO output pin between LOW (0V) and HIGH (3.3V) in one call."],
  [/HAL_GPIO_WritePin/, "Drives a GPIO pin explicitly to GPIO_PIN_SET (3.3V) or GPIO_PIN_RESET (0V)."],
  [/HAL_GPIO_ReadPin/, "Reads a digital pin level (note Nucleo B1 PC13 reads LOW when pressed)."],
  [/HAL_Delay/, "Waits for milliseconds using the ARM Cortex-M4 SysTick timer."],
  [/HAL_UART_Transmit|printf/, "Streams debug text over USART2 (PA2 TX / PA3 RX) through ST-LINK VCP."],
  [/HAL_ADC_GetValue/, "Returns the 12-bit ADC sample (0–4095) from PA0 or internal sensor."],
  [/__HAL_TIM_SET_COMPARE/, "Updates hardware timer compare register to adjust PWM duty cycle."],
  [/HAL_I2C_Master_Transmit|lcd_print/, "Sends bytes over I2C1 (PB8 SCL / PB9 SDA) to the LCD1602 backpack."],
  [/HAL_GPIO_EXTI_Callback/, "Interrupt callback fired immediately by NVIC on button edges."],
  [/DMA/, "Transfers ADC/UART bytes directly in RAM without stalling the Cortex-M4 CPU."],
  [/HAL_IWDG_Refresh/, "Resets the independent watchdog timer before it triggers a recovery reboot."],
  [/HAL_FLASH_Program/, "Writes persistent bytes (like a boot counter) into non-volatile Flash."],
];

export function explainStm32Code(code = "") {
  const steps = [];
  for (const raw of String(code).split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("//")) continue;
    const hit = RULES.find(([re]) => re.test(line));
    if (hit) steps.push({ line, text: hit[1] });
    if (steps.length >= 8) break;
  }
  return {
    overview: "Simulated STM32F401RE Nucleo-64 HAL execution (84 MHz ARM Cortex-M4, 3.3V logic).",
    steps: steps.length ? steps : [{ line: "main()", text: "Runs HAL initialization once, then enters while (1)." }],
  };
}
