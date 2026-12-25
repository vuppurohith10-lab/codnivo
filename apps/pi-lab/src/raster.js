export function drawDisplay(canvas, kind, bytes) {
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#07131c";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (kind === "tft") {
    if (bytes?.length === 320 * 240 * 4)
      ctx.putImageData(
        new ImageData(
          new Uint8ClampedArray(
            bytes.buffer,
            bytes.byteOffset,
            bytes.byteLength,
          ),
          320,
          240,
        ),
        0,
        0,
      );
  } else if (kind === "ring") {
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      const color = bytes?.slice(i * 3, i * 3 + 3);
      ctx.fillStyle = color?.some(Boolean)
        ? "rgb(" + color.join(",") + ")"
        : "#283445";
      ctx.beginPath();
      ctx.arc(80 + 59 * Math.sin(a), 80 - 59 * Math.cos(a), 11, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === "lcd") {
    ctx.fillStyle = bytes ? "#86e49d" : "#32735e";
    ctx.fillRect(0, 0, 400, 120);
    for (let i = 0; i < 32; i++) {
      const x = (i % 16) * 24 + 9,
        y = (i >> 4) * 54 + 7;
      ctx.fillStyle = "#122b2420";
      ctx.fillRect(x, y, 22, 51);
      ctx.fillStyle = "#103d32";
      ctx.font = "bold 35px monospace";
      ctx.fillText(String.fromCharCode(bytes?.[i] || 32), x, y + 37);
    }
  } else if (kind === "oled") {
    ctx.fillStyle = "#56f5ff";
    for (let i = 0; i < (bytes?.length || 0); i++) {
      for (let b = 0; b < 8; b++)
        if (bytes[i] & (1 << b)) ctx.fillRect(i % 128, (i >> 7) * 8 + b, 1, 1);
    }
  } else {
    const intensity = bytes ? bytes[8] / 15 : 0;
    for (let i = 0; i < 64; i++) {
      const on = bytes?.[i >> 3] & (128 >> (i % 8));
      ctx.shadowColor = "#ff3040";
      ctx.shadowBlur = on ? 3 + intensity * 8 : 0;
      ctx.fillStyle = on
        ? "rgb(" + Math.round(140 + intensity * 115) + ",43,53)"
        : "#35232e";
      ctx.beginPath();
      ctx.arc((i % 8) * 20 + 10, (i >> 3) * 20 + 10, 7.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  }
}
