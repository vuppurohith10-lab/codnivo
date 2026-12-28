// Zero-eval STM32 Nucleo-F401RE HAL simulator (Cortex-M4 @ 84 MHz, 3.3V logic).
export function createStm32State(overrides = {}) {
  return {
    pins: { PA5: 0, PA8: 0, PA9: 0, PA10: 1, PC13: 1, PB4: 0, PC7: 0, PB0: 0, PB10: 0 },
    pwm: { PA5: 0, PB4: 0, PC7: 0, PB0: 0, PB6: 0, PB10: 0 },
    adcPa0: overrides.adcPa0 ?? 2048,
    tempC: overrides.tempC ?? 25.0,
    humidity: overrides.humidity ?? 52,
    distanceCm: overrides.distanceCm ?? 45,
    servoDeg: 90,
    buzzerHz: 0,
    lcd: ["STM32F401RE Ready", "84MHz HAL Sim   "],
    uart: [],
    dmaCount: 0,
    iwdgOk: true,
    flashBoots: 1,
    extiCount: 0,
    ...overrides,
  };
}

export function simulateStm32Step(prev, code, inputs = {}) {
  const s = {
    ...prev,
    pins: { ...prev.pins, ...(inputs.pins || {}) },
    pwm: { ...prev.pwm },
    lcd: [...prev.lcd],
    uart: [...prev.uart],
    adcPa0: inputs.adcPa0 ?? prev.adcPa0,
    tempC: inputs.tempC ?? prev.tempC,
    humidity: inputs.humidity ?? prev.humidity,
    distanceCm: inputs.distanceCm ?? prev.distanceCm,
  };
  const src = String(code || "");
  const emit = (msg) => s.uart.push(String(msg));

  // Detect HAL operations across lesson labs safely (zero eval)
  if (/HAL_GPIO_TogglePin\s*\(\s*GPIOA\s*,\s*GPIO_PIN_5/.test(src)) {
    s.pins.PA5 = s.pins.PA5 ? 0 : 1;
    emit(`LD2 (PA5) -> ${s.pins.PA5 ? "HIGH (3.3V)" : "LOW (0V)"}`);
  }
  if (/GPIO_PIN_8/.test(src) && /HAL_GPIO_WritePin|HAL_GPIO_TogglePin/.test(src)) {
    s.pins.PA8 = s.pins.PA8 ? 0 : 1;
  }
  if (/GPIO_PIN_9/.test(src) && /HAL_GPIO_WritePin|HAL_GPIO_TogglePin/.test(src)) {
    s.pins.PA9 = s.pins.PA8 ? 0 : 1;
  }
  if (/GPIOC\s*,\s*GPIO_PIN_13/.test(src)) {
    const pressed = s.pins.PC13 === 0;
    s.pins.PA5 = pressed ? 1 : 0;
    emit(`B1 (PC13) = ${pressed ? "PRESSED (LOW)" : "RELEASED (HIGH)"} -> PA5=${s.pins.PA5}`);
  }
  if (/USART2|HAL_UART_Transmit|printf\s*\(/.test(src)) {
    const lit = [...src.matchAll(/printf\s*\(\s*"([^"]*)"/g)].map((m) => m[1]);
    if (lit.length) emit(lit[0].replace(/\\r?\\n/g, "").replace(/%d/g, String(s.adcPa0)).replace(/%\.1f/g, s.tempC.toFixed(1)));
  }
  if (/HAL_ADC_GetValue/.test(src)) {
    const v = ((s.adcPa0 / 4095) * 3.3).toFixed(2);
    emit(`ADC1 PA0 = ${s.adcPa0} / 4095 (${v} V)`);
  }
  if (/TEMP|Internal\s*temp|ADC_CHANNEL_TEMPSENSOR/i.test(src)) {
    emit(`Internal Die Temp = ${s.tempC.toFixed(1)} C`);
  }
  if (/TIM_CHANNEL_1|__HAL_TIM_SET_COMPARE/.test(src)) {
    s.pwm.PA5 = Math.round((s.adcPa0 / 4095) * 100);
    s.pwm.PB4 = Math.round((s.adcPa0 / 4095) * 255);
    s.pwm.PC7 = 255 - s.pwm.PB4;
    s.pwm.PB0 = 140;
  }
  if (/PB10|buzzer|BUZZER/i.test(src)) {
    s.buzzerHz = s.distanceCm < 25 || s.tempC >= 32 ? 1000 : 440;
    s.pins.PB10 = 1;
  }
  if (/PB6|servo|SERVO/i.test(src)) {
    s.servoDeg = Math.round((s.adcPa0 / 4095) * 180);
    s.pwm.PB6 = s.servoDeg;
    emit(`TIM4 PB6 50Hz PWM -> Servo ${s.servoDeg} deg`);
  }
  if (/PB8|LCD1602|lcd_print/i.test(src)) {
    const alert = s.tempC >= 32 || s.distanceCm < 20;
    s.lcd = [
      `T:${s.tempC.toFixed(1)}C H:${s.humidity}%  `.slice(0, 16),
      alert ? "ALERT: CHECK!   " : `D:${s.distanceCm}cm S:${s.servoDeg}d  `.slice(0, 16),
    ];
  }
  if (/EXTI|HAL_GPIO_EXTI_Callback/.test(src)) {
    s.extiCount += 1;
    emit(`EXTI15_10 IRQ #${s.extiCount} handled (non-blocking)`);
  }
  if (/HAL_ADC_Start_DMA|HAL_UART_Transmit_DMA/.test(src)) {
    s.dmaCount += 1;
    emit(`DMA2 stream #${s.dmaCount}: PA0=${s.adcPa0} moved without CPU stall`);
  }
  if (/HAL_IWDG_Refresh|IWDG/.test(src)) {
    s.iwdgOk = true;
    emit("IWDG watchdog refreshed — MCU healthy (SLEEP wake ready)");
  }
  if (/HAL_FLASH_Program|FLASH_TYPEERASE_SECTORS/.test(src)) {
    s.flashBoots += 1;
    emit(`Flash Sector 7 boot counter updated -> #${s.flashBoots}`);
  }
  if (s.uart.length > 14) s.uart = s.uart.slice(-14);
  return s;
}
