import { colors, pins, partName } from "./circuits";

export const SCREEN_W = 1024;
export const SCREEN_H = 600;

export const WALLPAPERS = {
  dawn: {
    name: "Dawn",
    sky: ["#3d6eb5", "#86a7d4", "#f0c9a8", "#f7e2c7"],
    far: "#546b8f",
    mid: "#3b5073",
    near: "#243550",
    glow: "rgba(255, 224, 178, 0.35)",
  },
  dusk: {
    name: "Dusk",
    sky: ["#131c36", "#2a3b68", "#6d5284", "#c87a7a"],
    far: "#282b4d",
    mid: "#1b213c",
    near: "#10162b",
    glow: "rgba(235, 134, 138, 0.25)",
  },
  slate: {
    name: "Lab Slate",
    sky: ["#0d1522", "#132136", "#1a304c", "#1e3d59"],
    far: "#152538",
    mid: "#101d2e",
    near: "#0a131f",
    glow: "rgba(56, 189, 248, 0.16)",
  },
  berry: {
    name: "Berry",
    sky: ["#3a0c2e", "#6d1444", "#a82452", "#d95b52"],
    far: "#531236",
    mid: "#390c27",
    near: "#220818",
    glow: "rgba(255, 150, 170, 0.24)",
  },
};

export const MENU_ITEMS = [
  { id: "app:desktop", label: "Desktop View", sub: "Terminal + GPIO side by side" },
  { id: "app:terminal", label: "LXTerminal", sub: "Interactive shell & Python output" },
  { id: "app:gpio", label: "GPIO Control", sub: "Monitor & toggle attached parts" },
  { id: "app:canvas", label: "Display Output", sub: "Python screen graphics buffer" },
  { id: "run", label: "Run / Stop main.py", sub: "Toggle live Python execution" },
  { id: "clear", label: "Clear Terminal", sub: "Clear screen console buffer" },
  { id: "reboot", label: "Reboot Pi", sub: "Restart Raspberry Pi OS display" },
];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawBerryLogo(ctx, cx, cy, size, color = "#e11d48") {
  ctx.save();
  ctx.translate(cx, cy);
  const s = size / 12;
  ctx.scale(s, s);
  ctx.fillStyle = "#22c55e";
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, -2.1);
    ctx.bezierCurveTo(dir * 0.2, -4.4, dir * 2.1, -4.9, dir * 3.8, -4.1);
    ctx.bezierCurveTo(dir * 3.4, -2.1, dir * 1.4, -1.4, 0, -2.1);
    ctx.fill();
  }
  ctx.fillStyle = color;
  for (const [x, y, r] of [
    [0, -1, 1.3],
    [-1.7, -0.4, 1.15],
    [1.7, -0.4, 1.15],
    [0, 1.1, 1.35],
    [-2.1, 1.4, 1.1],
    [2.1, 1.4, 1.1],
    [-1.2, 3.0, 1.2],
    [1.2, 3.0, 1.2],
    [0, 4.0, 0.95],
  ]) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawWallpaper(ctx, w, h, themeKey) {
  const theme = WALLPAPERS[themeKey] || WALLPAPERS.dawn;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, theme.sky[0]);
  g.addColorStop(0.45, theme.sky[1]);
  g.addColorStop(0.76, theme.sky[2]);
  g.addColorStop(1, theme.sky[3]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  const glow = ctx.createRadialGradient(w * 0.72, h * 0.42, 10, w * 0.72, h * 0.42, 360);
  glow.addColorStop(0, theme.glow);
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // Subtle mountain silhouettes inspired by Raspberry Pi OS Bookworm.
  const ridge = (points, fill) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (const [px, py] of points) ctx.lineTo(px * w, py * h);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  };
  ridge(
    [
      [0, 0.73],
      [0.14, 0.56],
      [0.27, 0.68],
      [0.44, 0.5],
      [0.62, 0.67],
      [0.79, 0.48],
      [0.92, 0.62],
      [1, 0.57],
    ],
    theme.far,
  );
  ridge(
    [
      [0, 0.84],
      [0.18, 0.66],
      [0.35, 0.79],
      [0.54, 0.62],
      [0.72, 0.78],
      [0.88, 0.67],
      [1, 0.76],
    ],
    theme.mid,
  );
  ridge(
    [
      [0, 0.92],
      [0.22, 0.77],
      [0.48, 0.89],
      [0.68, 0.75],
      [0.86, 0.86],
      [1, 0.82],
    ],
    theme.near,
  );

  // Subtle grid sheen on dark slate theme
  if (themeKey === "slate") {
    ctx.strokeStyle = "rgba(125, 211, 252, 0.05)";
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  }
}

function drawWindowFrame(ctx, x, y, w, h, title, accent = "#38bdf8", badge = "") {
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.35)";
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = "rgba(14, 20, 31, 0.95)";
  ctx.fill();
  ctx.restore();

  roundRect(ctx, x, y, w, h, 10);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Title bar
  ctx.save();
  roundRect(ctx, x, y, w, 34, [10, 10, 0, 0]);
  ctx.fillStyle = "#1f293b";
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = "#334155";
  ctx.fillRect(x, y + 34, w, 1);

  // Traffic dots
  for (const [i, col] of ["#f87171", "#fbbf24", "#34d399"].entries()) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(x + 18 + i * 16, y + 17, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#e2e8f0";
  ctx.font = '600 13px "Inter Variable", Inter, sans-serif';
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText(title, x + 68, y + 17);

  if (badge) {
    ctx.font = '600 11px "JetBrains Mono", monospace';
    const bw = ctx.measureText(badge).width + 16;
    roundRect(ctx, x + w - bw - 10, y + 8, bw, 18, 9);
    ctx.fillStyle = accent + "28";
    ctx.fill();
    ctx.strokeStyle = accent + "88";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.textAlign = "center";
    ctx.fillText(badge, x + w - bw / 2 - 10, y + 17.5);
  }
}

function drawTerminalWindow(ctx, x, y, w, h, state) {
  const running = state.status === "Running" || state.status === "Starting";
  drawWindowFrame(
    ctx,
    x,
    y,
    w,
    h,
    "pi@raspberrypi: ~/codnivo",
    running ? "#34d399" : state.status === "Error" ? "#f87171" : "#60a5fa",
    state.status.toUpperCase(),
  );

  const padX = x + 16;
  const contentTop = y + 48;
  const contentBottom = y + h - 38;
  const lineH = 20;
  const maxLines = Math.max(4, Math.floor((contentBottom - contentTop) / lineH));

  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 6, y + 36, w - 12, h - 42);
  ctx.clip();

  ctx.font = '400 13.5px "JetBrains Mono", monospace';
  ctx.textAlign = "left";
  ctx.textBaseline = "top";

  const lines = state.terminalLines || [];
  const visible = lines.slice(-maxLines);
  visible.forEach((entry, i) => {
    const ly = contentTop + i * lineH;
    const text = entry.text || "";
    ctx.fillStyle =
      entry.type === "error"
        ? "#fb7185"
        : entry.type === "command"
          ? "#34d399"
          : entry.type === "prompt"
            ? "#38bdf8"
            : entry.type === "info"
              ? "#94a3b8"
              : "#e2e8f0";
    // Trim overly long lines for crisp fit inside the window.
    const maxChars = Math.floor((w - 32) / 8.2);
    ctx.fillText(text.length > maxChars ? text.slice(0, maxChars - 1) + "…" : text, padX, ly);
  });

  // Live prompt row
  const py = y + h - 28;
  ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
  ctx.fillRect(x + 1, py - 6, w - 2, 32);
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(x + 1, py - 6, w - 2, 1);

  const promptPrefix = "pi@codnivo:~ $ ";
  ctx.fillStyle = "#4ade80";
  ctx.fillText(promptPrefix, padX, py);
  const px = padX + ctx.measureText(promptPrefix).width;
  const typed = state.inputBuffer || "";
  ctx.fillStyle = "#f8fafc";
  ctx.fillText(typed, px, py);

  const blink = Math.floor((state.time || 0) * 2) % 2 === 0;
  if (blink) {
    const cx = px + ctx.measureText(typed).width + 2;
    ctx.fillStyle = "#7dd3fc";
    ctx.fillRect(cx, py, 8, 15);
  }
  ctx.restore();
}

function drawGpioWindow(ctx, x, y, w, h, state, interactive = false) {
  const parts = state.parts || [];
  const levels = state.levels || {};
  const pressed = state.pressed || {};

  drawWindowFrame(
    ctx,
    x,
    y,
    w,
    h,
    "GPIO Monitor",
    "#38bdf8",
    `${parts.length} PARTS`,
  );

  // Connected component cards inside the Pi screen
  let cy = y + 50;
  const cardGap = 10;
  const cardH = interactive ? 62 : 52;
  const maxVisible = Math.min(parts.length, interactive ? 5 : 4);

  if (!parts.length) {
    ctx.fillStyle = "#94a3b8";
    ctx.font = '500 13px "Inter Variable", Inter, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("No components connected", x + w / 2, y + 120);
  }

  for (let i = 0; i < maxVisible; i++) {
    const p = parts[i];
    const isBtn = p.kind === "button";
    const val = isBtn ? (pressed[p.pin] ? 1 : 0) : levels[p.pin]?.value || 0;
    const col = isBtn ? "#3b82f6" : colors[p.color] || "#22c55e";
    const cx = x + 14;
    const cw = w - 28;

    roundRect(ctx, cx, cy, cw, cardH, 8);
    ctx.fillStyle = val ? "rgba(30, 41, 59, 0.96)" : "rgba(15, 23, 42, 0.85)";
    ctx.fill();
    ctx.strokeStyle = val ? col : "rgba(148, 163, 184, 0.22)";
    ctx.lineWidth = val ? 1.8 : 1;
    ctx.stroke();

    // Glowing indicator orb
    ctx.save();
    if (val > 0) {
      ctx.shadowColor = col;
      ctx.shadowBlur = 16;
    }
    ctx.fillStyle = val > 0 ? col : "#334155";
    ctx.beginPath();
    ctx.arc(cx + 24, cy + cardH / 2, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = "#f1f5f9";
    ctx.font = '600 13.5px "Inter Variable", Inter, sans-serif';
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(partName(p), cx + 44, cy + cardH / 2 - 9);

    ctx.fillStyle = "#94a3b8";
    ctx.font = '400 11.5px "JetBrains Mono", monospace';
    ctx.fillText(
      `GPIO ${p.pin} · Pin ${pins.indexOf(p.pin) + 1}`,
      cx + 44,
      cy + cardH / 2 + 10,
    );

    const statusLabel = isBtn
      ? val
        ? "HELD"
        : "PRESS"
      : val >= 0.99
        ? "HIGH"
        : val <= 0.01
          ? "LOW"
          : `${Math.round(val * 100)}%`;

    const bw = 62;
    roundRect(ctx, cx + cw - bw - 10, cy + (cardH - 24) / 2, bw, 24, 6);
    ctx.fillStyle = val ? col : "rgba(51, 65, 85, 0.7)";
    ctx.fill();
    ctx.fillStyle = val ? (p.color === "White" || p.color === "Yellow" ? "#0f172a" : "#ffffff") : "#cbd5e1";
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    ctx.fillText(statusLabel, cx + cw - bw / 2 - 10, cy + cardH / 2 + 0.5);

    cy += cardH + cardGap;
  }

  // Live 40-pin mini bar along the bottom of the GPIO window
  const barY = y + h - 78;
  ctx.fillStyle = "#94a3b8";
  ctx.font = '600 10.5px "JetBrains Mono", monospace';
  ctx.textAlign = "left";
  ctx.fillText("J8 HEADER (40 PINS)", x + 14, barY - 12);

  const cols = 20;
  const usableW = w - 28;
  const stepX = usableW / cols;
  for (let i = 0; i < 40; i++) {
    const pin = pins[i];
    const colIdx = Math.floor(i / 2);
    const rowIdx = i % 2 === 0 ? 1 : 0;
    const px = x + 14 + colIdx * stepX + stepX / 2;
    const py = barY + 12 + rowIdx * 20;
    const lv = typeof pin === "number" ? levels[pin]?.value || 0 : 0;
    const attached = parts.find((p) => p.pin === pin);
    let fill = "#475569";
    if (pin === "3V3") fill = "#f59e0b";
    else if (pin === "5V") fill = "#ef4444";
    else if (pin === "GND") fill = "#1e293b";
    else if (attached) fill = lv ? colors[attached.color] || "#38bdf8" : "#64748b";
    else if (lv) fill = "#22c55e";

    ctx.save();
    if (lv > 0.05) {
      ctx.shadowColor = fill;
      ctx.shadowBlur = 10;
    }
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(px, py, Math.min(6, stepX * 0.34), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = lv ? "#ffffff" : "rgba(255,255,255,0.22)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Footer hint
  ctx.fillStyle = "#64748b";
  ctx.font = '400 10.5px "Inter Variable", Inter, sans-serif';
  ctx.textAlign = "left";
  ctx.fillText(
    "Click a component card to toggle pin or press button",
    x + 14,
    y + h - 18,
  );
}

function drawCanvasWindow(ctx, x, y, w, h, state) {
  drawWindowFrame(ctx, x, y, w, h, "HDMI Display Buffer (screen)", "#a78bfa", "1024×600");

  const innerX = x + 12;
  const innerY = y + 44;
  const innerW = w - 24;
  const innerH = h - 56;
  ctx.fillStyle = "#090d16";
  roundRect(ctx, innerX, innerY, innerW, innerH, 6);
  ctx.fill();

  const cmds = state.screenCommands || [];
  ctx.save();
  ctx.beginPath();
  ctx.rect(innerX, innerY, innerW, innerH);
  ctx.clip();

  if (cmds.length) {
    // Map normalized 0..1000 x 0..600 coordinates into window
    const sx = innerW / 1000;
    const sy = innerH / 600;
    for (const cmd of cmds) {
      if (cmd.op === "clear") {
        ctx.fillStyle = cmd.color || "#090d16";
        ctx.fillRect(innerX, innerY, innerW, innerH);
      } else if (cmd.op === "rect") {
        ctx.fillStyle = cmd.color || "#38bdf8";
        ctx.fillRect(innerX + cmd.x * sx, innerY + cmd.y * sy, cmd.w * sx, cmd.h * sy);
      } else if (cmd.op === "circle") {
        ctx.fillStyle = cmd.color || "#22c55e";
        ctx.beginPath();
        ctx.arc(innerX + cmd.x * sx, innerY + cmd.y * sy, Math.max(0,cmd.r * sx), 0, Math.PI * 2);
        ctx.fill();
      } else if (cmd.op === "line") {
        ctx.strokeStyle = cmd.color || "#e2e8f0";
        ctx.lineWidth = Math.max(1, (cmd.width || 2) * sx);
        ctx.beginPath();
        ctx.moveTo(innerX + cmd.x1 * sx, innerY + cmd.y1 * sy);
        ctx.lineTo(innerX + cmd.x2 * sx, innerY + cmd.y2 * sy);
        ctx.stroke();
      } else if (cmd.op === "text") {
        ctx.fillStyle = cmd.color || "#f8fafc";
        ctx.font = `${cmd.bold ? "700" : "500"} ${Math.max(11, Math.round((cmd.size || 24) * sy))}px "JetBrains Mono", monospace`;
        ctx.textAlign = cmd.align || "left";
        ctx.textBaseline = "top";
        ctx.fillText(String(cmd.text ?? ""), innerX + cmd.x * sx, innerY + cmd.y * sy);
      }
    }
  } else {
    // Crisp live live-telemetry screen when no custom draw commands exist.
    const cx = innerX + innerW / 2;
    const cy = innerY + innerH / 2;
    ctx.fillStyle = "#1e293b";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    drawBerryLogo(ctx, cx, cy - 72, 54, "#e11d48");

    ctx.fillStyle = "#f1f5f9";
    ctx.font = '700 22px "Inter Variable", Inter, sans-serif';
    ctx.fillText("Raspberry Pi 4 Model B · Live HDMI Output", cx, cy - 12);

    ctx.fillStyle = "#94a3b8";
    ctx.font = '400 13.5px "JetBrains Mono", monospace';
    ctx.fillText("Use  import screen  in main.py to draw live graphics here", cx, cy + 20);

    // Live LED bar preview on framebuffer
    const parts = state.parts || [];
    const totalW = parts.length * 76;
    parts.forEach((p, idx) => {
      const val = p.kind === "button" ? (state.pressed?.[p.pin] ? 1 : 0) : state.levels?.[p.pin]?.value || 0;
      const col = p.kind === "button" ? "#3b82f6" : colors[p.color] || "#22c55e";
      const px = cx - totalW / 2 + idx * 76 + 38;
      const py = cy + 78;
      ctx.save();
      if (val) {
        ctx.shadowColor = col;
        ctx.shadowBlur = 22;
      }
      ctx.fillStyle = val ? col : "#1e293b";
      ctx.beginPath();
      ctx.arc(px, py, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = val ? "#fff" : "#475569";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = "#cbd5e1";
      ctx.font = '600 10.5px "JetBrains Mono", monospace';
      ctx.fillText(`G${p.pin}`, px, py + 30);
    });
  }
  ctx.restore();
}

function drawTaskbar(ctx, w, state) {
  const h = 38;
  ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.fillRect(0, h - 1, w, 1);

  // Start menu button
  if (state.menuOpen) {
    roundRect(ctx, 4, 4, 42, 30, 6);
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.fill();
  }
  drawBerryLogo(ctx, 25, 19, 20);

  // App launcher buttons
  const apps = [
    { id: "desktop", label: "Desktop", x: 56 },
    { id: "terminal", label: "Terminal", x: 140 },
    { id: "gpio", label: "GPIO", x: 230 },
    { id: "canvas", label: "Display", x: 300 },
  ];
  ctx.font = '600 12px "Inter Variable", Inter, sans-serif';
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  for (const app of apps) {
    const active = state.app === app.id;
    const bw = app.id === "terminal" ? 82 : app.id === "desktop" ? 76 : 64;
    roundRect(ctx, app.x, 5, bw, 28, 6);
    ctx.fillStyle = active ? "rgba(59, 130, 246, 0.35)" : "rgba(255, 255, 255, 0.06)";
    ctx.fill();
    if (active) {
      ctx.strokeStyle = "rgba(96, 165, 250, 0.8)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.fillStyle = active ? "#ffffff" : "#cbd5e1";
    ctx.fillText(app.label, app.x + bw / 2, 19.5);
  }

  // Right status controls
  const running = state.status === "Running" || state.status === "Starting";
  roundRect(ctx, 704, 5, 92, 28, 14);
  ctx.fillStyle = running ? "rgba(220, 38, 38, 0.9)" : "rgba(37, 99, 235, 0.9)";
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.font = '600 12px "Inter Variable", Inter, sans-serif';
  ctx.fillText(running ? "■ Stop" : "▶ Run", 750, 19.5);

  // CPU / temp readout
  const temp = running ? (46 + Math.sin((state.time || 0) * 1.1) * 1.8).toFixed(0) : "38";
  ctx.fillStyle = "#cbd5e1";
  ctx.font = '500 11.5px "JetBrains Mono", monospace';
  ctx.textAlign = "right";
  ctx.fillText(`${temp}°C`, 858, 19.5);

  // Tiny Wi-Fi bars
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(872 + i * 5, 22 - i * 4, 3, 5 + i * 4);
  }

  // Live clock
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  ctx.fillStyle = "#f8fafc";
  ctx.font = '600 12.5px "JetBrains Mono", monospace';
  ctx.textAlign = "center";
  ctx.fillText(`${hh}:${mm}`, 934, 19.5);

  // Power button
  roundRect(ctx, 976, 5, 38, 28, 6);
  ctx.fillStyle = "rgba(248, 113, 113, 0.16)";
  ctx.fill();
  ctx.strokeStyle = "#f87171";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(995, 20, 6.5, -Math.PI * 0.25, Math.PI * 1.25);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(995, 11.5);
  ctx.lineTo(995, 18.5);
  ctx.stroke();
}

function drawDesktopIcons(ctx) {
  const icons = [
    { label: "main.py", y: 66, color: "#60a5fa", glyph: "PY" },
    { label: "Terminal", y: 150, color: "#34d399", glyph: ">_" },
    { label: "GPIO", y: 234, color: "#fbbf24", glyph: "IO" },
    { label: "Display", y: 318, color: "#c084fc", glyph: "HD" },
  ];
  for (const ic of icons) {
    roundRect(ctx, 18, ic.y, 44, 44, 10);
    ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
    ctx.fill();
    ctx.strokeStyle = ic.color + "aa";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = ic.color;
    ctx.font = '700 15px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(ic.glyph, 40, ic.y + 22);

    ctx.fillStyle = "#f8fafc";
    ctx.shadowColor = "rgba(0,0,0,0.85)";
    ctx.shadowBlur = 4;
    ctx.font = '600 11px "Inter Variable", Inter, sans-serif';
    ctx.fillText(ic.label, 40, ic.y + 58);
    ctx.shadowBlur = 0;
  }
}

function drawStartMenu(ctx) {
  const x = 8,
    y = 44,
    w = 264,
    h = MENU_ITEMS.length * 46 + 18;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = 24;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = "rgba(15, 23, 42, 0.96)";
  ctx.fill();
  ctx.restore();
  roundRect(ctx, x, y, w, h, 10);
  ctx.strokeStyle = "rgba(255,255,255,0.16)";
  ctx.lineWidth = 1;
  ctx.stroke();

  MENU_ITEMS.forEach((item, i) => {
    const iy = y + 10 + i * 46;
    if (i === 4 || i === 6) {
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.fillRect(x + 12, iy - 2, w - 24, 1);
    }
    ctx.fillStyle = "#f1f5f9";
    ctx.font = '600 13px "Inter Variable", Inter, sans-serif';
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(item.label, x + 16, iy + 6);
    ctx.fillStyle = "#94a3b8";
    ctx.font = '400 11px "Inter Variable", Inter, sans-serif';
    ctx.fillText(item.sub, x + 16, iy + 24);
  });
}

function drawBootScreen(ctx, w, h, progress) {
  ctx.fillStyle = "#06080c";
  ctx.fillRect(0, 0, w, h);

  // Classic 4 raspberries along top left of boot console
  for (let i = 0; i < 4; i++) {
    drawBerryLogo(ctx, 42 + i * 42, 42, 26);
  }

  const lines = [
    "[    0.000000] Booting Linux on physical CPU 0x0000000000 [0x410fd083]",
    "[    0.421004] Machine model: Raspberry Pi 4 Model B Rev 1.5",
    "[    1.104821] bcm2835-gpio fe200000.gpio: initialized 40-pin J8 header",
    "[    1.882012] vc4-drm gpu: bound HDMI-A-1 (1024x600 @ 60Hz)",
    "[    2.309412] codnivo-sim: Pyodide runtime attached to virtual GPIO",
    "[  OK  ] Started Light Display Manager.",
    "[  OK  ] Reached target Graphical Interface.",
  ];
  const showCount = Math.min(lines.length, Math.max(1, Math.floor(progress * (lines.length + 1))));
  ctx.font = '400 13.5px "JetBrains Mono", monospace';
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  for (let i = 0; i < showCount; i++) {
    const l = lines[i];
    ctx.fillStyle = l.startsWith("[  OK") ? "#4ade80" : "#cbd5e1";
    ctx.fillText(l, 28, 92 + i * 24);
  }

  // Progress bar at bottom
  const bw = 340;
  const bx = (w - bw) / 2;
  const by = h - 76;
  roundRect(ctx, bx, by, bw, 8, 4);
  ctx.fillStyle = "#1e293b";
  ctx.fill();
  roundRect(ctx, bx, by, bw * Math.min(1, progress), 8, 4);
  ctx.fillStyle = "#38bdf8";
  ctx.fill();
  ctx.fillStyle = "#94a3b8";
  ctx.font = '500 12px "Inter Variable", Inter, sans-serif';
  ctx.textAlign = "center";
  ctx.fillText("Starting Raspberry Pi OS Desktop…", w / 2, by + 22);
}

function drawPointer(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 17);
  ctx.lineTo(4.5, 13);
  ctx.lineTo(8.5, 19);
  ctx.lineTo(11, 17.5);
  ctx.lineTo(7, 11.5);
  ctx.lineTo(12.5, 11.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function renderPiScreen(ctx, state) {
  const w = SCREEN_W;
  const h = SCREEN_H;
  ctx.clearRect(0, 0, w, h);

  if (!state.power) {
    const off = ctx.createLinearGradient(0, 0, w, h);
    off.addColorStop(0, "#0b0f14");
    off.addColorStop(0.5, "#05070a");
    off.addColorStop(1, "#0d1218");
    ctx.fillStyle = off;
    ctx.fillRect(0, 0, w, h);
    // Faint glass sheen reflection
    ctx.fillStyle = "rgba(255,255,255,0.025)";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w * 0.48, 0);
    ctx.lineTo(w * 0.16, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(148,163,184,0.22)";
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("NO SIGNAL · PRESS POWER", w / 2, h / 2);
    return;
  }

  if (state.bootProgress != null && state.bootProgress < 1) {
    drawBootScreen(ctx, w, h, state.bootProgress);
    return;
  }

  drawWallpaper(ctx, w, h, state.wallpaper);
  drawTaskbar(ctx, w, state);

  const app = state.app || "desktop";
  if (app === "desktop") {
    drawDesktopIcons(ctx);
    // Auto-show HDMI framebuffer preview if Python emitted draw commands.
    if (state.frame){
      drawWindowFrame(ctx,88,56,918,520,"Camera · CSI preview","#58ccf2","CAM0")
      const scale=Math.min(890/state.frame.width,452/state.frame.height)
      const dw=state.frame.width*scale,dh=state.frame.height*scale
      ctx.drawImage(state.frame,547-dw/2,335-dh/2,dw,dh)
    } else if (state.screenCommands?.length) {
      drawTerminalWindow(ctx, 88, 56, 460, 520, state);
      drawCanvasWindow(ctx, 562, 56, 444, 520, state);
    } else {
      drawTerminalWindow(ctx, 88, 56, 540, 520, state);
      drawGpioWindow(ctx, 642, 56, 364, 520, state, false);
    }
  } else if (app === "terminal") {
    drawTerminalWindow(ctx, 20, 52, w - 40, h - 68, state);
  } else if (app === "gpio") {
    drawGpioWindow(ctx, 20, 52, w - 40, h - 68, state, true);
  } else if (app === "canvas") {
    drawCanvasWindow(ctx, 20, 52, w - 40, h - 68, state);
  }

  if (state.menuOpen) drawStartMenu(ctx);

  // Subtle brightness dimming
  const b = state.brightness ?? 100;
  if (b < 100) {
    ctx.fillStyle = `rgba(0,0,0,${((100 - b) / 100) * 0.72})`;
    ctx.fillRect(0, 0, w, h);
  }

  // Subtle screen glass reflection stripe
  const gloss = ctx.createLinearGradient(0, 0, w * 0.7, h * 0.7);
  gloss.addColorStop(0, "rgba(255,255,255,0.04)");
  gloss.addColorStop(0.35, "rgba(255,255,255,0)");
  gloss.addColorStop(1, "rgba(0,0,0,0.04)");
  ctx.fillStyle = gloss;
  ctx.fillRect(0, 0, w, h);

  if (state.pointer?.visible) {
    drawPointer(ctx, state.pointer.x, state.pointer.y);
  }
}

export function hitTestPiScreen(x, y, state) {
  if (!state.power) {
    return { action: "power" };
  }
  if (state.menuOpen) {
    const mx = 8,
      my = 44,
      mw = 264,
      mh = MENU_ITEMS.length * 46 + 18;
    if (x >= mx && x <= mx + mw && y >= my && y <= my + mh) {
      const idx = Math.floor((y - (my + 10)) / 46);
      if (idx >= 0 && idx < MENU_ITEMS.length) {
        return { action: MENU_ITEMS[idx].id };
      }
    }
    return { action: "closeMenu" };
  }
  // Taskbar
  if (y <= 38) {
    if (x <= 50) return { action: "menu" };
    if (x >= 56 && x <= 132) return { action: "app:desktop" };
    if (x >= 140 && x <= 222) return { action: "app:terminal" };
    if (x >= 230 && x <= 294) return { action: "app:gpio" };
    if (x >= 300 && x <= 364) return { action: "app:canvas" };
    if (x >= 704 && x <= 796) return { action: "run" };
    if (x >= 976) return { action: "power" };
    return null;
  }
  // Desktop left icons
  if ((state.app || "desktop") === "desktop" && x >= 12 && x <= 72) {
    if (y >= 62 && y <= 130) return { action: "run" };
    if (y >= 146 && y <= 214) return { action: "app:terminal" };
    if (y >= 230 && y <= 298) return { action: "app:gpio" };
    if (y >= 314 && y <= 382) return { action: "app:canvas" };
  }
  // Component cards in GPIO panel
  const parts = state.parts || [];
  if (state.app === "desktop" && !state.frame && !state.screenCommands?.length && x >= 656 && x <= 992) {
    const startY = 106;
    const cardH = 52;
    const gap = 10;
    const idx = Math.floor((y - startY) / (cardH + gap));
    if (idx >= 0 && idx < Math.min(parts.length, 4)) {
      const p = parts[idx];
      return { action: p.kind === "button" ? `btn:${p.pin}` : `pin:${p.pin}` };
    }
  }
  if (state.app === "gpio" && x >= 34 && x <= 990) {
    const startY = 102;
    const cardH = 62;
    const gap = 10;
    const idx = Math.floor((y - startY) / (cardH + gap));
    if (idx >= 0 && idx < Math.min(parts.length, 5)) {
      const p = parts[idx];
      return { action: p.kind === "button" ? `btn:${p.pin}` : `pin:${p.pin}` };
    }
  }
  // Click anywhere inside the terminal area to focus interactive screen panel
  if (
    (state.app === "desktop" && x >= 88 && x <= 628 && y >= 56 && y <= 576) ||
    state.app === "terminal"
  ) {
    return { action: "focusTerminal" };
  }
  return null;
}
