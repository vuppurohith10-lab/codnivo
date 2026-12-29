import * as T from "three";
import { groundColor, supplyColor } from "./circuit.js";
import { deck, drawBreadboard, pitch, strip } from "./breadboard.js";

const v = (...p) => new T.Vector3(...p);
const steel = 0xc4c8ca,
  black = 0x131921;

// Feed the same cable batches and animation paths used by the scope filters.
export function populateBreadboard(
  layout,
  sockets,
  {
    box,
    cylinder,
    caseBox,
    fixed,
    shadow,
    decal,
    surface,
    label,
    framing,
    loom,
    pulsePaths,
    boardDepth,
  },
) {
  const { boards, positions, logic } = layout;
  if (!boards.length) return;
  function piece(kind, geometry, color) {
    const rgb = new T.Color(color);
    const colors = new Float32Array(geometry.attributes.position.count * 3);
    for (let k = 0; k < colors.length; k += 3) rgb.toArray(colors, k);
    geometry.setAttribute("color", new T.BufferAttribute(colors, 3));
    if (!loom.has(kind)) loom.set(kind, []);
    loom.get(kind).push(geometry);
  }
  // Stripped short links lie low over the power bus. Long jumpers have
  // crimp housings, vertical strain relief and a smooth arch at both ends.
  function jumper(from, to, kind, color, bends = []) {
    const long = bends.length > 0;
    const lift = (p, h) => v(p.x, p.y + h, p.z);
    const distance = from.distanceTo(to);
    const sleeve = long ? 0.34 : -0.025;
    if (long) {
      for (const p of [from, to]) {
        piece(
          kind,
          new T.BoxGeometry(0.174, 0.32, 0.174).translate(p.x, p.y + 0.16, p.z),
          black,
        );
        piece(
          kind,
          new T.CylinderGeometry(0.055, 0.073, 0.09, 8).translate(
            p.x,
            p.y + 0.344,
            p.z,
          ),
          color,
        );
      }
    }
    const middle = long
      ? bends
      : [
          lift(from.clone().lerp(to, 0.25), 0.16 + distance * 0.075),
          lift(from.clone().lerp(to, 0.75), 0.16 + distance * 0.075),
        ];
    const relief = long ? 0.57 : 0.11;
    const path = new T.CatmullRomCurve3([
      lift(from, sleeve),
      lift(from, relief),
      ...middle,
      lift(to, relief),
      lift(to, sleeve),
    ]);
    framing.push(...middle);
    if (kind !== "ground") pulsePaths.push({ path, kind });
    piece(
      kind,
      new T.TubeGeometry(path, long ? 54 : 18, long ? 0.052 : 0.032, 8),
      color,
    );
  }
  function fromBoard(from, to, wire, lane) {
    if (!from) return;
    const side = Math.sign(from.z);
    const edge = side * (boardDepth / 2 + 0.24 + lane * 0.075);
    const level = Math.max(1.92, from.y + 0.98) + lane * 0.116;
    const run = to.x - from.x;
    const bends = [
      v(from.x + Math.min(0.52, run * 0.15), level, edge),
      v(from.x + run * 0.47, level + 0.33, edge * 0.6 + to.z * 0.4),
      v(to.x - Math.min(0.72, run * 0.14), level - 0.1, to.z),
    ];
    jumper(from, to, wire.kind, wire.color, bends);
  }

  const axial = new T.CylinderGeometry(1, 1, 1, 16).rotateZ(Math.PI / 2);
  function resistor(x1, x2, z, kilo = false) {
    const x = (x1 + x2) / 2,
      y = deck + 0.155;
    for (const end of [x1, x2])
      cylinder(end, deck + 0.075, z, 0.021, 0.17, steel);
    const section = (offset, length, radius, color) =>
      fixed(axial, x + offset, y, z, length, radius, radius, color);
    section(0, Math.abs(x2 - x1), 0.022, steel);
    const body = Math.min(0.66, Math.abs(x2 - x1) * 0.74);
    section(0, body, 0.092, 0xd5b480);
    for (const s of [-1, 1])
      section(body * 0.38 * s, body * 0.22, 0.106, 0xd5b480);
    const bands = kilo
      ? [0x723824, 0x191611, 0xdf6418, 0xc19741]
      : [0xf56b09, 0xf56b09, 0x713119, 0xc19741];
    bands.forEach((band, i) =>
      section(
        body * [-0.36, -0.14, 0.065, 0.36][i],
        body * 0.078,
        i === 0 || i === 3 ? 0.11 : 0.096,
        band,
      ),
    );
  }
  const taps = new Map();
  function tap(plate, side, pin, column) {
    const key = [plate.index, side, pin].join("/");
    if (!taps.has(key)) taps.set(key, { plate, side, pin });
    return v(plate.colX(column), deck, plate.railZ(side, pin));
  }
  for (const plate of boards) {
    const { x, center, width, depth } = plate;
    shadow(x, center, width, depth);
    caseBox(x, 0.26, center, width, 0.49, depth, 0xb8bdc3, 0.065);
    for (const side of [-1, 1]) {
      const half = (depth - 0.27) / 2;
      const z = center + side * (0.135 + half / 2);
      caseBox(x, 0.543, z, width, 0.146, half, 0xe9eaeb, 0.044).receiveShadow =
        true;
      box(
        x,
        0.545,
        center + side * 0.127,
        width - 0.07,
        0.074,
        0.018,
        0x8f969d,
      );
      for (const u of [-0.36, 0, 0.36])
        box(
          x + width * u,
          0.295,
          center + (side * depth) / 2,
          0.245,
          0.37,
          0.158,
          0xd6d9db,
        );
    }
    box(x, 0.503, center, width - 0.03, 0.012, 0.24, 0x959ca3);
    for (const side of [-1, 1]) {
      const legend = label(
        x,
        deck + 0.003,
        center + side * (depth / 2 - 0.057),
        2.6,
        0.106,
        plate.rails.join("    /    "),
        "#253d55",
      );
      legend.renderOrder = 1;
    }
    const art = surface(Math.round(width * 153), Math.round(depth * 153), (c) =>
      drawBreadboard(c, plate),
    );
    decal(x, deck, center, width, depth, art);
  }
  const trunks = new Map();
  let order = 0;
  for (const { plate, pins, part, side, z } of positions.values()) {
    const { center, colX } = plate;
    const legZ = (row) => center + side * strip(row);
    for (const [j, wire] of pins.entries()) {
      const { pin, col, lead, kind, color } = wire;
      const end = v(colX(col), deck, legZ(4));
      if (kind !== "signal") {
        jumper(tap(plate, side, pin, col), end, kind, color);
      } else if (trunks.has(pin)) {
        // Daisy-chain shared I²C/SPI lines through a second hole on the
        // preceding strip, rather than inserting two plugs in a GPIO socket.
        const source = trunks.get(pin);
        const peak = source.clone().lerp(end, 0.5);
        peak.y = 2.16 + j * 0.14;
        jumper(source, end, kind, color, [peak]);
      } else {
        fromBoard(sockets.get(pin), end, wire, order++ % 6);
      }
      if (kind === "signal") trunks.set(pin, v(colX(col), deck, legZ(3)));
      if (lead !== col && part.type !== "ultrasonic")
        resistor(colX(col), colX(lead), legZ(part.type === "rgb" ? [0, 2, 3][j] : 3));
      if (part.type !== "led" && part.type !== "rgb") {
        const px = colX(lead);
        cylinder(px, deck + 0.114, z, 0.033, 0.246, steel);
        box(px, deck + 0.123, z, 0.156, 0.09, 0.14, black);
      }
    }
    if (part.type === "dht22" || part.type === "ldr") {
      const supply = pins[part.type === "ldr" ? 1 : 2];
      resistor(colX(pins[0].lead), colX(supply.lead), legZ(3), true);
    }
    if (part.type === "ultrasonic" && logic === "3V3") {
      const echo = pins[1];
      const split = echo.col;
      resistor(colX(split), colX(echo.lead), legZ(3), true);
      resistor(colX(split), colX(pins[2].lead), legZ(2), true);
    }
  }

  // Connect only banks in use. Reserve the end columns for supply feeds and
  // the cross-bank returns so they never share a hole with a component.
  const aux = boards[0].rails.includes("EXT 5V");
  if (aux) {
    const p = boards[0];
    const x = p.colX(p.cols - 1),
      z = p.center;
    caseBox(x, deck + 0.264, z, 0.62, 0.52, 0.92, 0x127057, 0.04);
    for (const sign of [-1, 1]) {
      cylinder(x, deck + 0.54, z + sign * 0.216, 0.149, 0.042, steel);
      box(x, deck + 0.564, z + sign * 0.216, 0.205, 0.012, 0.035, black);
      if (sign < 0) box(x, deck + 0.564, z - 0.216, 0.035, 0.012, 0.205, black);
      const pin = sign < 0 ? "EXT 5V" : "GND";
      const landing = tap(p, sign, pin, p.cols - 1);
      jumper(
        v(x + 0.1, deck + 0.19, z + sign * 0.35),
        landing,
        sign < 0 ? "power" : "ground",
        sign < 0 ? supplyColor : groundColor,
        [v(x + 0.38, deck + 0.89, z + sign * 1.2)],
      );
    }
    label(x, deck + 0.534, z, 0.51, 0.118, "EXT 5V");
  }
  for (const pin of boards[0].rails) {
    const groups = [...taps.values()]
      .filter((t) => t.pin === pin)
      .sort((a, b) => a.plate.center - b.plate.center || a.side - b.side);
    if (!groups.length) continue;
    const color = pin === "GND" ? groundColor : supplyColor;
    const kind = pin === "GND" ? "ground" : "power";
    const source = sockets.get(pin);
    if (source?.z > 0) groups.reverse();
    const rail = (group, column) => tap(group.plate, group.side, pin, column);
    if (source)
      fromBoard(
        source,
        rail(groups[0], 0),
        { color, kind },
        pin === "GND" ? 0 : 2,
      );
    for (let i = 1; i < groups.length; i++) {
      const a = rail(groups[i - 1], 1),
        b = rail(groups[i], 0);
      const lane = 0.66 + boards[0].rails.indexOf(pin) * 0.13;
      jumper(a, b, kind, color, [
        v(lane, 1.39, a.z * 0.76 + b.z * 0.24),
        v(lane, 1.39, b.z * 0.76 + a.z * 0.24),
      ]);
    }
  }
}
