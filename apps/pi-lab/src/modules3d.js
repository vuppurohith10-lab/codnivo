import * as T from "three";
import { V, batch, box, cyl, mat, mesh, print, plane, tube } from "./geometry";
import { headerPos } from "./board";
import { connections, catalog } from "./devices";
import { pins } from "./circuits";
import { drawDisplay } from "./raster";

export const location = {
  tft: [-100, 64, 66, 50],
  pir: [118, 34, 27, 24],
  relay: [120, -6, 35, 25],
  dht: [-89, -73, 23, 26],
  ring: [118, -50, 38, 38],
  imu: [-92, -12, 24, 21],
  lcd: [-79, 20, 56, 26],
  servo: [79, 37, 29, 25],
  ultrasonic: [-38, 55, 46, 23],
  buzzer: [0, 56, 18, 18],
  oled: [-50, -60, 38, 27],
  bme: [-57, -13, 22, 21],
  lux: [-95, -45, 23, 21],
  adc: [68, -49, 36, 29],
  matrix: [74, -5, 39, 39],
  camera: [40, 55, 29, 26],
};
const insulation = {
  DC: 0x6d33d3,
  RST: 0x53d9db,
  SIG: 0xff8721,
  ECHO: 0x388cff,
  TRIG: 0x47cbed,
  SCL: 0x26aef8,
  SDA: 0xffbd25,
  VCC: 0xe43d4c,
  GND: 0x161c29,
  MOSI: 0x27bd74,
  MISO: 0xdb69ff,
  CE0: 0x4683ff,
  CE1: 0xf560b9,
  CLK: 0xf29628,
};

function ribbon(g, x, z) {
  const path = new T.CatmullRomCurve3(
    [
      [3, 4.7, 18],
      [3, 15, 18],
      [10, 16, 29],
      [16, 7.3, 44],
      [x - 12, 1.3, z],
      [x - 7, 1, z],
    ].map((a) => V(...a)),
  );
  const points = [],
    indices = [];
  for (let i = 0; i <= 44; i++) {
    const p = path.getPointAt(i / 44);
    const n = path.getTangentAt(i / 44);
    const side = V(-n.z, 0, n.x).normalize();
    if (i < 9) side.lerp(V(0, 0, 1), 1 - i / 9).normalize();
    for (const d of [-7, 7])
      points.push(...p.clone().addScaledVector(side, d).toArray());
    const j = i * 2;
    if (i > 0) indices.push(j - 2, j - 1, j, j, j - 1, j + 1);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const cable = mesh(g, geo, mat(0xd3e1f8, 0.11, 0.35, { side: T.DoubleSide }));
  cable.userData.dynamic = true;
  box(g, mat(0x155ccf), x - 11, 1.53, z, 6, 0.19, 14);
}

export function addModule(root, p, shared) {
  const g = new T.Group();
  const [x, z, w, d] = location[p.kind];
  root.add(g);
  const pcb = mat(
    p.kind === "camera"
      ? 0x008758
      : p.kind === "bme"
        ? 0x703bb4
        : p.kind === "matrix"
          ? 0x1e273e
          : 0x134bba,
  );
  const metal = mat(0xcbd0d7, 0.73, 0.27),
    gold = mat(0xffbe55, 0.45, 0.32),
    black = mat(0x181d24),
    dark = mat(0x050818);
  if (p.kind === "ring") cyl(g, black, x, -0.7, z, 19, 1.45, 48);
  else
    box(g, p.kind === "tft" ? mat(0xb82d35) : pcb, x, -0.7, z, w, 1.45, d, 1);
  if (p.kind !== "ring")
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const a = x + sx * (w / 2 - 2.3),
          b = z + sz * (d / 2 - 2.25);
        cyl(g, metal, a, -2.77, b, 1.37, 2.67, 12);
        cyl(g, gold, a, 0.08, b, 1.49, 0.16, 16);
        cyl(g, black, a, 0.19, b, 0.87, 0.16, 16);
      }
  const left = x < 0;
  const side = left ? 1 : -1;
  const device = {
    center: V(x, 4, z),
    radius: Math.min(w, d) * 0.5,
    set: () => {},
  };
  function label(text, cz, size = 2.2) {
    print(
      g,
      x,
      0.16,
      cz,
      w - 5,
      3,
      (c) => {
        c.font = "bold " + size + "px monospace";
        c.textAlign = "center";
        c.fillStyle = "white";
        c.fillText(text, (w - 5) / 2, 2.4);
      },
      16,
    );
  }
  if (p.kind === "camera") {
    ribbon(g, x, z);
    box(g, black, x - 7, 1, z, 2, 2.4, 16, 0.28);
    box(g, dark, x + 2, 2.1, z, 13, 4, 13, 0.7);
    for (const [r, y, h, m] of [
      [7, 4.5, 1.4, black],
      [6, 6, 2.7, dark],
      [5.6, 7.7, 0.8, metal],
      [5, 8.16, 0.6, black],
      [3.95, 8.53, 0.4, mat(0x172243, 0.48, 0.09)],
      [2.65, 8.8, 0.3, mat(0x10284a, 0.32, 0.08)],
    ]) {
      cyl(g, m, x + 2, y, z, p.model === "HQ Camera" ? r * 1.2 : r, h, 36);
    }
    cyl(g, mat(0xafd3ff), x + 3.38, 9, z - 1.1, 0.68, 0.18);
    label("RPI · CSI", z + 9.7, 1.6);
    const light = mat(0xcb1b30, 0.1, 0.3, {
      emissive: 0xff1010,
      emissiveIntensity: 0,
    });
    cyl(g, light, x + 11, 0.68, z + 6, 1, 1.25);
    device.set = (frame) => {
      light.emissiveIntensity = frame?.length ? 2 : 0;
    };
  } else {
    const lines = connections(p);
    lines.forEach(([label, n], i) => {
      const px = x + side * (w / 2 - 2.2),
        pz = z + (i - (lines.length - 1) / 2) * 2.54;
      box(g, black, px, 2.4, pz, 2.26, 4.6, 2.33, 0.18);
      const pin = pins.indexOf(n) + 1;
      const [hx, hz] = headerPos(pin);
      const signal = mat(insulation[label], 0.06, 0.4);
      const key = String(pin);
      const start = shared.get(key) || [hx, 12.7, hz];
      if (!shared.has(key)) {
        box(g, black, hx, 8, hz, 2.28, 9.5, 2.28, 0.15);
        shared.set(key, [hx, 16.5, hz]);
      }
      const y = 18 + i * 0.95;
      const routeZ = p.kind === "matrix" || p.kind === "bme" ? -20 : -33;
      const lead=tube(
        g,
        signal,
        [
          start,
          [hx, y, hz],
          [hx + (px - hx) * 0.41, y + 2, routeZ + i * 1.5],
          [px + side * 6, y - 1, pz],
          [px, 9, pz],
          [px, 4.6, pz],
        ],
        0.53,
        30,
      );
      if (["SIG","SDA","TRIG",p.kind==="adc"?"MISO":"MOSI"].includes(label))
        device.wire=lead.geometry.parameters.path;
    });
    if (p.kind === "ring") {
      const lamps = Array.from({ length: 12 }, (_, i) => {
        const a = (i * Math.PI) / 6,
          px = x + 13 * Math.sin(a),
          pz = z - 13 * Math.cos(a);
        const tint = mat(0x4a5359, 0.1, 0.32, { emissiveIntensity: 1.6 });
        box(g, mat(0xe3ded3), px, 0.9, pz, 4.6, 1.6, 4.6, 0.3).rotation.y = -a;
        cyl(g, tint, px, 1.8, pz, 1.88, 0.55, 16);
        return tint;
      });
      label("WS2812B", z + 1, 2);
      device.set = (bytes) =>
        lamps.forEach((m, i) =>
          m.emissive.setRGB(
            (bytes?.[i * 3] || 0) / 255,
            (bytes?.[i * 3 + 1] || 0) / 255,
            (bytes?.[i * 3 + 2] || 0) / 255,
            T.SRGBColorSpace,
          ),
        );
    } else if (p.kind === "dht") {
      const shell = mat(0xf7f4eb);
      box(g, shell, x - 1, 3, z - 1, 13, 6, 17, 0.8);
      for (let j = -3; j <= 3; j++)
        for (const dx of [-3, 3])
          box(g, black, x - 1 + dx, 6.05, z - 1 + j * 2, 5, 0.11, 0.88);
      label("DHT22", z + 10);
    } else if (p.kind === "pir" || p.kind === "relay") {
      if (p.kind === "pir") {
        const lens = mat(0xf6f8ff, 0.04, 0.45, { flatShading: true });
        cyl(g, lens, x + 1, 2, z, 9, 4, 26);
        mesh(
          g,
          new T.SphereGeometry(9, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2),
          lens,
          x + 1,
          4,
          z,
        );
      } else {
        box(g, mat(0x0669d0), x, 6, z, 17, 12, 16, 0.6);
        box(g, mat(0x00905a), x + 12, 4, z, 6, 8, 16, 0.4);
        for (const dz of [-5, 0, 5]) {
          cyl(g, metal, x + 12, 8, z + dz, 1.8, 0.7, 16);
          box(g, black, x + 12, 8.4, z + dz, 2.5, 0.15, 0.44);
        }
        label("RELAY", z + 10);
      }
      const light = mat(0x275d47, 0.05, 0.3, {
        emissive: 0x22ee8d,
        emissiveIntensity: 0,
      });
      cyl(g, light, x - w / 2 + 6, 1, z + 7, 1.2, 2);
      device.set = (on) => {
        light.emissiveIntensity = on ? 2 : 0;
      };
    } else if (p.kind === "servo") {
      box(g, mat(0x075ed5, 0.18, 0.29), x + 1, 6, z, 19, 12, 13, 1);
      box(g, mat(0x226de1), x + 1, 9, z, 26, 1, 13, 0.4);
      cyl(g, metal, x + 3, 12.5, z, 4, 1.4, 24);
      const arm = new T.Group();
      g.add(arm);
      arm.position.set(x + 3, 14, z);
      const nylon = mat(0xf3f5ed);
      cyl(arm, nylon, 0, 0, 0, 3, 2, 24);
      box(arm, nylon, 0, 0, -5, 4, 1.55, 12, 0.7);
      cyl(arm, metal, 0, 1.24, 0, 1.35, 0.67, 16);
      for (const dz of [-5, -7, -9]) cyl(arm, dark, 0, 0.81, dz, 0.6, 0.1, 12);
      device.center.y = 11;
      device.set = (duty) => {
        arm.rotation.y =
          Math.PI *
          Math.min(0.5, Math.max(-0.5, ((duty || 0.075) - 0.075) * 20));
      };
    } else if (p.kind === "buzzer") {
      cyl(g, black, x, 4, z, 6, 8, 32);
      const led = mat(0xeeb54b, 0.1, 0.32, {
        emissive: 0xff8800,
        emissiveIntensity: 0,
      });
      cyl(g, led, x, 8.1, z, 3.5, 0.23, 30);
      cyl(g, dark, x, 8.3, z, 2.35, 0.26, 30);
      device.set = (on) => {
        led.emissiveIntensity = on ? 2 : 0;
      };
    } else if (p.kind === "ultrasonic") {
      for (const dx of [-10, 10]) {
        cyl(g, metal, x + dx, 5.2, z, 7.5, 10.4, 36);
        cyl(g, black, x + dx, 10.45, z, 6.65, 0.24, 36);
        for (let j = -5; j <= 5; j++)
          box(
            g,
            metal,
            x + dx,
            10.59,
            z + j,
            2 * Math.sqrt(39 - j * j),
            0.15,
            0.24,
          );
      }
      device.center.y = 9;
      label("HC-SR04", z + 9.3, 1.65);
    } else if (["matrix", "oled", "lcd", "tft"].includes(p.kind)) {
      const oled = p.kind === "oled";
      const cx = x - side * 1.5;
      const lcd = p.kind === "lcd";
      const tft = p.kind === "tft";
      const sw = tft ? 54 : lcd ? 45 : 29,
        sh = tft ? 40.5 : oled ? 14.5 : lcd ? 15 : 29;
      box(g, dark, cx, 1.7, z, sw + 2.5, 3.3, sh + 2.5, 0.55);
      const canvas = document.createElement("canvas");
      canvas.width = tft ? 320 : oled ? 128 : lcd ? 400 : 160;
      canvas.height = tft ? 240 : oled ? 64 : lcd ? 120 : 160;
      const map = new T.CanvasTexture(canvas);
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 4;
      const m = new T.MeshBasicMaterial({ map, toneMapped: false });
      const display = plane(g, m, cx, 3.41, z, sw, sh);
      display.userData.dynamic = true;
      device.set = (bytes) => {
        drawDisplay(canvas, p.kind, bytes);
        map.needsUpdate = true;
      };
      device.set();
      label(
        tft
          ? "ILI9341 · TFT 320 × 240"
          : oled
            ? "SSD1306 · I2C"
            : lcd
              ? "1602 · I2C"
              : "MAX7219 · SPI",
        z + d / 2 - 2.1,
        1.65,
      );
    } else {
      const adc = p.kind === "adc";
      const cx = x - side * 1.2;
      const cz = z - 1;
      box(
        g,
        adc || p.kind === "imu" ? black : metal,
        cx,
        1.69,
        cz,
        adc ? 21 : 7,
        3.32,
        adc ? 8 : 7,
        0.46,
      );
      if (adc) {
        for (let i = -3.5; i <= 3.5; i++) {
          for (const dir of [-1, 1])
            box(g, metal, cx + i * 2.54, 0.75, cz + dir * 4.41, 1, 1.49, 2);
          cyl(g, gold, cx + i * 2.54, 0.91, cz - 8.2, 0.94, 1.75, 12);
        }
      } else {
        cyl(g, black, cx, 3.43, cz, p.kind === "bme" ? 0.81 : 2.3, 0.23);
        if (p.kind === "lux")
          box(g, mat(0xffec9d), cx, 3.67, cz, 2.75, 0.3, 2.75, 0.11);
        for (const h of [-2, 1, 4])
          box(g, metal, cx - 5.4, 0.42, cz + h, 1.53, 0.8, 1);
      }
      label(catalog[p.kind].name, z + d / 2 - 2.6, 2.2);
    }
  }
  batch(g);
  return device;
}
