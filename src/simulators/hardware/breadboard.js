import { onboard, wiring } from "./circuit.js";

// Coordinates are shared by the breadboard artwork, component leads, wire
// endpoints and the builder's connection list. Each column has two isolated
// five-hole strips, A–E and F–J. Power rails run across the full width.
export const pitch = 0.28;
export const deck = 0.62;
export const inner = 0.49;
export const railStart = 2.12;
export const strip = (row) => inner + row * pitch;
const slots = { lcd: 16, tft: 11, rgb: 9, neopixel: 11, ultrasonic: 8 };
const capacity = 30;

export function layoutBreadboard(board, parts, includeEmpty = false) {
  const logic = board.volts === 5 ? "5V" : "3V3";
  const rails = ["GND", logic];
  const banks = includeEmpty
    ? [
        { used: 0, entries: [] },
        { used: 0, entries: [] },
      ]
    : [];
  const entries = parts
    .filter((p) => !onboard(board, p))
    .map((part) => ({
      part,
      links: wiring(board, part),
      width: slots[part.type] || 7,
    }));
  if (entries.some((e) => e.links.some((w) => w.pin === "EXT 5V")))
    rails.push("EXT 5V");
  // Allocate a pair of banks at a time. Keep the requested side on edits and
  // extend the breadboard instead of stacking parts in the same sockets.
  // Fit large displays first; restore the user's order within each bank.
  entries.forEach((entry, i) => (entry.order = i));
  entries.sort((a, b) => b.width - a.width);
  for (const entry of entries) {
    const forced = entry.part.bank;
    const signal = entry.links.find((w) => w.kind === "signal");
    const preferred = board.headers[0].includes(signal?.pin) ? -1 : 1;
    let bank = 0;
    for (; ; bank += 2) {
      if (!banks[bank])
        banks.push({ used: 0, entries: [] }, { used: 0, entries: [] });
      const a = banks[bank].used,
        b = banks[bank + 1].used;
      const side =
        forced === 1 || forced === -1
          ? forced
          : a === b
            ? preferred
            : a < b
              ? -1
              : 1;
      const target = banks[bank + Number(side === 1)];
      if (target.used + entry.width > capacity) continue;
      target.entries.push(entry);
      target.used += entry.width;
      break;
    }
  }
  const cols = Math.max(14, ...banks.map((b) => b.used)) + 4;
  const width = (cols + 2) * pitch;
  const depth = (railStart + (rails.length - 1) * pitch + 0.33) * 2;
  const boards = [];
  const positions = new Map();
  for (let i = 0; i < banks.length; i += 2) {
    const index = i / 2;
    const center = (index - (banks.length / 2 - 1) / 2) * (depth + 0.28);
    const x = 0.62 + width / 2;
    const colX = (col) => x + (col - (cols - 1) / 2) * pitch;
    const railZ = (side, pin) =>
      center + side * (railStart + rails.indexOf(pin) * pitch);
    const plate = { index, x, center, colX, railZ, cols, rails, width, depth };
    boards.push(plate);
    for (const side of [-1, 1]) {
      const bank = banks[i + Number(side === 1)];
      bank.entries.sort((a, b) => a.order - b.order);
      let left = Math.floor((cols - bank.used) / 2);
      for (const { part, links, width: span } of bank.entries) {
        const mid = left + Math.floor(span / 2);
        const led = part.type === "led";
        const rgb = part.type === "rgb";
        const first = led
          ? mid + 1
          : rgb
            ? mid
            : mid - Math.floor(links.length / 2);
        const pins = links.map((link, j) => {
          const lead = first + j;
          const series = (led || rgb || part.type === "neopixel") && link.kind === "signal";
          const divider =
            part.type === "ultrasonic" && board.volts !== 5 && j === 1;
          const col = lead - (series ? 4 : divider ? 2 : 0);
          return {
            ...link,
            lead,
            col,
            socket: (side > 0 ? "A" : "J") + (col + 1),
          };
        });
        positions.set(part.id, {
          part,
          plate,
          side,
          pins,
          first,
          x: colX(first + (links.length - 1) / 2),
          z: center + side * strip(1),
          left,
          span,
        });
        left += span;
      }
    }
  }
  return { boards, positions, logic };
}

// One texture per board, not a separate mesh or draw call for every hole.
export function drawBreadboard(c, plate) {
  const { width, depth, cols, rails, colX, x, railZ, center } = plate;
  c.scale(c.canvas.width / width, c.canvas.height / depth);
  c.translate(width / 2, depth / 2);
  c.textAlign = "center";
  c.textBaseline = "middle";
  function socket(x, z) {
    c.fillStyle = "#ffffff";
    c.fillRect(x - 0.086, z - 0.068, 0.172, 0.17);
    c.fillStyle = "#9ca5ad";
    c.fillRect(x - 0.086, z - 0.086, 0.172, 0.168);
    c.fillStyle = "#596370";
    c.fillRect(x - 0.082, z - 0.082, 0.164, 0.041);
    c.fillStyle = "#252b32";
    c.fillRect(x - 0.05, z - 0.048, 0.1, 0.099);
    c.fillStyle = "#b7a379";
    c.fillRect(x - 0.033, z + 0.02, 0.066, 0.012);
  }
  for (const side of [-1, 1]) {
    for (let row = 0; row < 5; row++) {
      const z = side * strip(row);
      for (let n = 0; n < cols; n++) socket(colX(n) - x, z);
      c.fillStyle = "#34455c";
      c.font = "bold .155px sans-serif";
      for (const end of [-1, 1])
        c.fillText(
          (side > 0 ? "EDCBA" : "FGHIJ")[row],
          end * (width / 2 - 0.21),
          z,
        );
    }
    c.font = "bold .123px sans-serif";
    for (let n = 0; n < cols; n++) {
      c.fillStyle = n % 5 === 4 ? "#124fac" : "#475569";
      c.fillText(n + 1, colX(n) - x, side * 0.275);
    }
    c.fillStyle = "#97a1ae";
    c.fillRect(-width / 2, side * 1.86, width, 0.018);
    for (const [i, pin] of rails.entries()) {
      const z = railZ(side, pin) - center;
      for (let n = 0; n < cols; n++) socket(colX(n) - x, z);
      c.fillStyle = ["#175ab8", "#d21d32", "#b74c09"][i];
      c.fillRect(-width / 2 + 0.34, z + side * 0.127, width - 0.68, 0.032);
      c.font = "bold .21px sans-serif";
      for (const end of [-1, 1])
        c.fillText(i ? "+" : "−", end * (width / 2 - 0.18), z);
    }
  }
}
