// Text input stays editable, including incomplete values. Only valid readings
// replace a previous result.
export function word16(text, base) {
  const pattern = { 2: /^[01]+$/, 10: /^\d+$/, 16: /^[0-9A-Fa-f]+$/ }[base];
  if (!pattern || !pattern.test(text)) return null;
  const value = parseInt(text, base);
  return value <= 65535 ? value : null;
}

export function divider(volts, upper, lower, grounded) {
  if (!grounded)
    return {
      error:
        "The output is floating. Connect the supply return to the reference ground.",
    };
  if (
    ![volts, upper, lower].every(
      (v) => /^\d+(?:\.\d+)?$/.test(v) && Number.isFinite(+v),
    ) ||
    +volts > 24 ||
    +upper < 1 ||
    +lower < 1 ||
    +upper > 1e7 ||
    +lower > 1e7
  )
    return { error: "Use 0–24 V and 1–10,000,000 Ω per resistor." };
  const amps = +volts / (+upper + +lower);
  return { voltage: amps * +lower, milliamps: amps * 1000 };
}
