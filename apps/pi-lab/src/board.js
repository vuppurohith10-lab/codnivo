import * as T from "three";
import { batch, box, cyl, mat, mesh, print, texture } from "./geometry";

const holes = [
  [3.5, 3.5],
  [61.5, 3.5],
  [3.5, 52.5],
  [61.5, 52.5],
];
const silk = "#f6ffef";
export function headerPos(physical) {
  return [
    -34.13 + Math.floor((physical - 1) / 2) * 2.54,
    physical % 2 ? -23.23 : -25.77,
  ];
}

function berry(c, x, y, s) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.strokeStyle = silk;
  c.fillStyle = silk;
  c.lineWidth = 0.28;
  for (const dir of [-1, 1]) {
    c.beginPath();
    c.moveTo(0, -2);
    c.bezierCurveTo(dir * 0.1, -3.6, dir * 1.6, -4, dir * 3, -3.6);
    c.bezierCurveTo(dir * 2.8, -2, dir * 1, -1.5, 0, -2);
    c.fill();
  }
  for (const [a, b, w, h, angle] of [
    [0, -1, 1, 0.68, 0],
    [-1.65, -0.55, 0.8, 1.1, 0.55],
    [1.65, -0.55, 0.8, 1.1, -0.55],
    [0, 0.8, 1.2, 1.1, 0],
    [-2.17, 1.28, 0.55, 0.95, -0.3],
    [2.17, 1.28, 0.55, 0.95, 0.3],
    [-1.12, 2.73, 0.63, 1.13, -0.84],
    [1.12, 2.73, 0.63, 1.13, 0.84],
    [0, 3.74, 0.51, 0.25, 0],
  ]) {
    c.beginPath();
    c.ellipse(a, b, w, h, angle, 0, Math.PI * 2);
    c.stroke();
  }
  c.restore();
}
function artwork(c) {
  c.fillStyle = "#007248";
  c.fillRect(0, 0, 85, 56);
  // Vias, buses and traces underneath the components.
  let seed = 92;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  c.lineWidth = 0.085;
  for (let i = 0; i < 380; i++) {
    const x = rnd() * 85,
      z = rnd() * 56;
    const a = (rnd() - 0.5) * 9,
      b = rnd() * 6;
    c.strokeStyle = i % 3 === 0 ? "#0b8550" : "#005f3a";
    c.beginPath();
    c.moveTo(x, z);
    c.lineTo(x + a, z);
    c.lineTo(x + a + b, z + b);
    c.lineTo(x + a + b, z + b * 2);
    c.stroke();
    c.fillStyle = "#005744";
    c.beginPath();
    c.arc(x, z, 0.12, 0, Math.PI * 2);
    c.fill();
  }
  for (const [x, z] of holes) {
    c.beginPath();
    c.arc(x, z, 3, 0, Math.PI * 2);
    c.fillStyle = "#fbce67";
    c.fill();
    c.strokeStyle = "#fff6b5";
    c.lineWidth = 0.18;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      c.beginPath();
      c.arc(x + 2.2 * Math.sin(a), z + 2.2 * Math.cos(a), 0.23, 0, Math.PI * 2);
      c.stroke();
    }
  }
  // Contact shadows printed under surface-mounted parts.
  c.save();
  c.shadowBlur = 14;
  c.shadowColor = "#00160eed";
  c.shadowOffsetX = 6;
  c.shadowOffsetY = -3;
  c.fillStyle = "#003726";
  for (const rect of [
    [6.9, 0.97, 50.6, 5],
    [21.75, 10.9, 15.64, 15.7],
    [23, 31.55, 8, 11.92],
    [44.6, 12.6, 9.89, 9.82],
    [2.51, 15.76, 12.16, 11.64],
    [37.55, 28.5, 6.58, 9.1],
    [69, 3, 15, 46],
    [50, 44, 6, 12],
    [7, 49, 8, 7],
    [22, 51, 7.91, 5],
    [36, 51, 7.37, 5],
  ])
    c.fillRect(...rect);
  c.restore();
  c.lineWidth = 0.16;
  c.strokeStyle = silk;
  for (const rect of [
    [6.8, 0.54, 51.35, 5.9],
    [20.9, 10.4, 17.1, 17.3],
    [22.5, 30.6, 9, 13.65],
    [44.2, 12, 11.1, 11.3],
    [2.1, 15.3, 13, 12.8],
    [37.1, 27.8, 7.9, 10.3],
  ])
    c.strokeRect(...rect);
  c.fillStyle = silk;
  c.font = "bold 1.6px Arial";
  c.fillText("Raspberry Pi 4 Model B", 8, 8.55);
  c.font = "bold 1.24px Arial";
  c.fillText("© Raspberry Pi 2018", 8, 10.3);
  c.fillText("GPIO", 45, 8.35);
  c.fillText("J8", 55, 8.35);
  for (const [x, z, t] of [
    [7.1, 45, "PWR IN"],
    [21.8, 46.65, "HDMI0"],
    [35.4, 46.65, "HDMI1"],
    [51, 43, "A/V"],
    [64.8, 6.3, "PoE"],
    [0.5, 9, "ACT"],
    [0.5, 12.6, "PWR"],
    [50, 35, "USB"],
    [33, 31, "U3"],
  ]) {
    c.font = "bold 1.12px Arial";
    c.fillText(t, x, z);
  }
  for (const [x, z, t] of [
    [6.9, 39, "DISPLAY"],
    [43.6, 53.5, "CAMERA"],
  ]) {
    c.save();
    c.translate(x, z);
    c.rotate(-Math.PI / 2);
    c.fillText(t, 0, 0);
    c.restore();
  }
  berry(c, 38.9, 19.1, 1.18);
  c.font = "bold 3.1px Arial";
  c.fillText("CE", 57, 15);
  c.font = "bold 1.15px Arial";
  for (const [x, y, t] of [
    [12.5, 14.3, "WLAN"],
    [58, 18, "FCC"],
    [16, 32, "C31"],
    [60.5, 30, "U7"],
    [49.2, 40, "R24"],
    [34, 43, "D4"],
  ])
    c.fillText(t, x, y);
}

function pcb(g) {
  const outline = new T.Shape();
  outline.moveTo(-39.5, -28);
  outline.lineTo(39.5, -28);
  outline.quadraticCurveTo(42.5, -28, 42.5, -25);
  outline.lineTo(42.5, 25);
  outline.quadraticCurveTo(42.5, 28, 39.5, 28);
  outline.lineTo(-39.5, 28);
  outline.quadraticCurveTo(-42.5, 28, -42.5, 25);
  outline.lineTo(-42.5, -25);
  outline.quadraticCurveTo(-42.5, -28, -39.5, -28);
  for (const [x, z] of holes) {
    const h = new T.Path();
    h.absarc(x - 42.5, 28 - z, 1.46, 0, Math.PI * 2, false);
    outline.holes.push(h);
  }
  const shape = new T.ExtrudeGeometry(outline, {
    depth: 1.55,
    bevelEnabled: false,
  });
  const edge = mat(0x086541);
  mesh(g, shape, edge, 0, -1.56, 0).rotation.x = -Math.PI / 2;
  const top = new T.ShapeGeometry(outline);
  const uv = top.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, uv.getX(i) / 85 + 0.5, uv.getY(i) / 56 + 0.5);
  mesh(
    g,
    top,
    mat(0xffffff, 0.08, 0.53, { map: texture(85, 56, artwork) }),
  ).rotation.x = -Math.PI / 2;
}

export function buildPi() {
  const g = new T.Group();
  const metal = mat(0xc1c5c9, 0.73, 0.28);
  const darkMetal = mat(0x68727a, 0.69, 0.42);
  const shield = mat(0x97a2a7, 0.71, 0.33);
  const pin = mat(0xffc24d, 0.65, 0.28);
  const black = mat(0x171920),
    chip = mat(0x25282c),
    voidMat = mat(0x080c10),
    ceramic = mat(0xbea77e, 0.1);
  const white = mat(0xedead9),
    blue = mat(0x0361c5);
  pcb(g);
  // Two rows of square, gold plated GPIO pins.
  box(g, black, -10, 1.25, -24.5, 50.8, 2.5, 5.08, 0.31);
  for (let i = 1; i <= 40; i++) {
    const [x, z] = headerPos(i);
    box(g, pin, x, 3.15, z, 0.67, 10.8, 0.67, 0.08);
    box(g, metal, x, -1.71, z, 1.45, 0.4, 1.45, 0.09);
    box(g, chip, x, 2.55, z, 2.36, 0.24, 2.36, 0.1);
  }
  for (const x of [22.7, 25.24])
    for (const z of [-25, -22.46]) {
      box(g, black, x, 1, z, 2.5, 2, 2.5, 0.1);
      box(g, pin, x, 2.85, z, 0.63, 10, 0.63);
    }
  // USB-A connectors, open at the I/O edge with separate tongues and spring clips.
  for (const z of [-18, -0.08]) {
    box(g, metal, 34.9, 8.05, z, 16.8, 15.9, 13.3, 0.38);
    box(g, darkMetal, 43.31, 8, z, 1.3, 15.65, 13.23, 0.2);
    box(g, metal, 44, 8, z, 0.25, 15.86, 13.42, 0.12);
    for (const y of [4.2, 11.7]) {
      box(g, voidMat, 44.18, y, z, 0.15, 6.03, 12.45, 0.06);
      box(g, z < -1 ? black : blue, 44.33, y + 0.77, z, 0.38, 1.64, 11.5, 0.12);
      for (let i = 0; i < 4; i++)
        box(g, pin, 44.36, y - 0.05, z - 3.6 + i * 2.4, 0.27, 0.22, 0.85);
      for (const k of [-1, 1])
        box(g, darkMetal, 44.27, y - 2.8, z + k * 3.1, 0.2, 0.6, 2.1);
    }
    for (const side of [-1, 1]) {
      for (const y of [4.2, 11.7]) {
        box(g, darkMetal, 37, y, z + side * 6.67, 6, 1.7, 0.11, 0.05);
        box(g, metal, 36.5, y, z + side * 6.77, 4.75, 1.2, 0.21, 0.09);
      }
      for (const x of [32, 39]) {
        box(g, darkMetal, x, 16.02, z + side * 2.9, 4.5, 0.1, 2, 0.05);
        box(g, metal, x - 0.34, 16.1, z + side * 2.9, 3.6, 0.1, 1.51);
      }
    }
    box(g, metal, 43.35, 16, z, 1.05, 0.26, 13.56, 0.1);
  }
  // RJ45 with the keyed cut-out, contacts, and link indicators.
  box(g, metal, 33.86, 6.95, 17.74, 20.65, 13.8, 16.1, 0.4);
  box(g, darkMetal, 44.18, 6.96, 17.74, 0.22, 13.4, 15.7, 0.08);
  box(g, voidMat, 44.32, 7.4, 17.74, 0.15, 8.1, 12.3);
  box(g, voidMat, 44.34, 2.97, 17.74, 0.16, 3.14, 6);
  for (let i = 0; i < 8; i++)
    box(g, pin, 44.42, 10.2, 14.1 + 1.04 * i, 0.12, 1.89, 0.43);
  for (const k of [-1, 1]) {
    box(
      g,
      k < 0 ? mat(0xe6b224) : mat(0x86ab35),
      44.41,
      1.9,
      17.74 + 5.55 * k,
      0.2,
      1.53,
      2.4,
      0.1,
    );
    box(g, darkMetal, 41.8, 13.87, 17.74 + 6.7 * k, 2, 0.1, 1.12);
    box(g, darkMetal, 31, 13.87, 17.74 + 6.7 * k, 3.1, 0.1, 0.61);
    box(g, darkMetal, 33.86, 6, 17.74 + 8.05 * k, 20.3, 0.08, 0.04);
    box(g, darkMetal, 28.8, 8.13, 17.74 + 8.05 * k, 2.1, 1.29, 0.15);
  }
  box(g, metal, 43.6, 13.9, 17.74, 1.1, 0.2, 15.86, 0.1);
  // USB-C and the pair of micro-HDMI sockets.
  for (const [x, w, h, d] of [
    [-31.3, 9.18, 3.35, 7.4],
    [-16.5, 7.81, 3.21, 5.75],
    [-3, 7.81, 3.21, 5.75],
  ]) {
    const r = x < -20 ? 1.58 : 0.54;
    box(g, metal, x, h / 2, 29.2 - d / 2, w, h, d, r * 0.7);
    box(g, metal, x, h / 2, 29.11, w, h, 0.43, 0.21);
    box(g, voidMat, x, h / 2, 29.33, w - 0.84, h - 0.62, 0.34, 0.15);
    box(
      g,
      x < -20 ? chip : ceramic,
      x,
      h / 2,
      29.57,
      w - 2.3,
      0.67,
      0.16,
      0.05,
    );
    for (let i = -4; i <= 4; i++)
      box(g, pin, x + i * 0.52, h / 2 + 0.26, 29.67, 0.24, 0.13, 0.13);
    for (const side of [-1, 1])
      box(g, darkMetal, x + side * w * 0.32, h, 26, 0.82, 0.09, 1.15);
  }
  box(g, black, 11.5, 3, 22.32, 7, 6, 12.25, 0.28);
  for (const [z, r, d, m] of [
    [29.4, 3.05, 3.45, black],
    [31.16, 2.28, 0.12, darkMetal],
    [31.26, 1.89, 0.17, voidMat],
  ]) {
    cyl(g, m, 11.5, 3, z, r, d).rotation.x = Math.PI / 2;
  }
  // ZIF ribbon sockets and exposed contact strips.
  for (const [x, z] of [
    [-39, 0],
    [3, 17.91],
  ]) {
    box(g, white, x, 1.9, z, 2.7, 3.8, 17.6, 0.13);
    box(g, black, x + 0.31, 4.2, z, 2.46, 1.03, 19, 0.16);
    box(g, darkMetal, x - 0.67, 4.73, z, 0.49, 0.14, 16.2);
    for (let i = -7; i <= 7; i++)
      box(g, metal, x + 1.6, 0.36, z + i, 1.21, 0.5, 0.46);
  }
  // SoC, LPDDR4, USB controller, Ethernet controller, and wireless shield.
  box(g, black, -13, 1, -9, 15.9, 2, 15.9, 0.4);
  box(g, shield, -13, 2.11, -9, 14.75, 1, 14.75, 0.46);
  print(g, -13, 2.64, -9, 14.5, 14.5, (c) => {
    c.fillStyle = "#596569";
    c.textAlign = "center";
    c.font = "bold 1.95px Arial";
    c.fillText("BROADCOM", 7.25, 4.51);
    c.font = "1.04px monospace";
    for (const [i, t] of ["BCM2711B0", "IFEBG", "TA2319 P30", "ARM"].entries())
      c.fillText(t, 7.25, 6.72 + 1.45 * i);
    c.fillRect(1.26, 12.6, 0.75, 0.75);
  });
  for (const [x, z, w, d, label] of [
    [-15.5, 9.43, 8, 12.04, "MICRON"],
    [7, -10.44, 10, 10, "VIA"],
    [-1.58, 5.02, 6.66, 9.42, "BROADCOM"],
    [-30, 7, 5, 5, "MXL"],
  ]) {
    box(g, chip, x, 0.81, z, w, 1.62, d, 0.19);
    print(g, x, 1.64, z, w, d, (c) => {
      c.fillStyle = "#a0a4a7";
      c.font = "bold 1.06px Arial";
      c.textAlign = "center";
      c.fillText(label, w / 2, d * 0.41);
      c.font = ".71px monospace";
      c.fillText(label === "VIA" ? "VL805-Q6" : "D9WHZ", w / 2, d * 0.62);
      c.fillRect(0.57, d - 0.93, 0.38, 0.38);
    });
  }
  box(g, metal, -33.96, 1, -6.37, 12.45, 2, 11.76, 0.68);
  print(g, -33.96, 2.05, -6.37, 12, 11, (c) => {
    c.filter = "brightness(45%)";
    berry(c, 6, 5.5, 0.99);
  });
  box(g, black, -39, -2.53, 0, 14.9, 1.9, 13.6, 0.29);
  box(g, metal, -37, -3.6, 0, 13.5, 0.44, 14, 0.13);
  // Groups of decoupling capacitors, passive parts and surface mount ICs.
  const passive = (x, z, turned, i) => {
    const w = turned ? 0.65 : 1.51,
      d = turned ? 1.51 : 0.65;
    box(g, metal, x, 0.31, z, w, 0.62, d);
    box(
      g,
      i % 3 === 0 ? chip : ceramic,
      x,
      0.39,
      z,
      w * (turned ? 1.04 : 0.62),
      0.63,
      d * (turned ? 0.62 : 1.04),
    );
  };
  for (const [x, z, n, t] of [
    [-24.1, -15, 13, 0],
    [-2.46, -18, 13, 1],
    [-6, 1.1, 4, 0],
    [-6.13, 10.45, 7, 0],
    [-22.12, 2, 12, 0],
    [-20.4, 17.33, 8, 1],
    [4, -3.2, 9, 1],
    [15, -8.41, 8, 0],
    [9, 9, 11, 1],
    [11, 11.25, 9, 1],
    [19.2, -18.11, 7, 0],
    [22, -9.51, 14, 0],
    [16.31, 16, 7, 0],
    [-33.2, 13.4, 6, 1],
    [-25.25, 4.52, 6, 0],
    [-27, 16.63, 4, 0],
    [-35, 2.09, 4, 1],
    [-36, 9.2, 4, 0],
    [-31, -17.2, 4, 1],
    [5.57, -19.3, 6, 1],
    [20, 17, 4, 0],
    [18, 3.54, 5, 0],
    [6.02, 13.7, 4, 0],
  ]) {
    for (let i = 0; i < n; i++)
      passive(x + (t ? i * 1.07 : 0), z + (t ? 0 : i * 1.07), t, i);
  }
  for (const [x, z] of [
    [-33, 3.6],
    [-28, 12],
    [-32, 10.88],
    [-24, 15.73],
    [-30, 17],
    [-34.4, 16.4],
    [20, -13.74],
    [12, 5.82],
    [7.4, 5],
    [15.7, -16.4],
    [-9, 9],
    [-10.34, 17],
    [20, 12],
  ]) {
    box(g, darkMetal, x, 0.93, z, 2.81, 1.86, 2.75, 0.22);
    box(g, chip, x, 1.86, z, 2.38, 0.14, 2.44);
  }
  // Brass hex mounting standoffs grounding the Pi onto the workbench mat.
  const brass = mat(0xc7a354, 0.78, 0.3);
  for (const [hx, hz] of holes) {
    cyl(g, brass, hx - 42.5, -2.83, hz - 28, 2.3, 2.54, 6);
    cyl(g, brass, hx - 42.5, 0.25, hz - 28, 1.9, 0.45, 12);
  }
  let actLed, pwrLed;
  for (const z of [-20, -16.66]) {
    box(g, metal, -41.38, 0.36, z, 1.9, 0.72, 1.24);
    const led = box(
      g,
      mat(z === -20 ? 0x81c84a : 0xf33c31, 0, 0.4, {
        emissive: z === -20 ? 0x294311 : 0xff2b1f,
        emissiveIntensity: z === -20 ? 0.35 : 1.4,
      }),
      -41.4,
      0.8,
      z,
      1.53,
      0.66,
      0.89,
    );
    led.userData.dynamic = true;
    if (z === -20) actLed = led;
    else pwrLed = led;
  }
  g.userData.actLed = actLed;
  g.userData.pwrLed = pwrLed;
  batch(g);
  return g;
}
