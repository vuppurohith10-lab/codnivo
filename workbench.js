import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { signals } from "./boards.js";

const ink = 0x18202e,
  rubber = 0x303948,
  steel = 0xcdd8e4,
  gold = 0xffbf54,
  ivory = 0xf7faff;
const palette = {
  red: 0xf23840,
  blue: 0x2685ff,
  yellow: 0xffba1c,
  green: 0x12cd80,
};
const wireColors = [
  0xff8934, 0x7a5cff, 0x00aa92, 0xf0416d, 0x2e87ff, 0xe356c3, 0xdba519,
];
const vec = (...xyz) => new T.Vector3(...xyz);

function surface(width, height, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  paint(ctx);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 2;
  return map;
}

export function mountBench(canvas, board, parts, interact, failed) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "low-power",
  });
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-8, 8, 5, -5, 0.1, 120);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.minZoom = 0.65;
  controls.maxZoom = 3.5;
  controls.maxPolarAngle = 1.36;
  controls.minPolarAngle = 0.025;
  const key = new T.DirectionalLight(0xfffaf0, 2.15);
  key.position.set(-6, 13, 4);
  const rim = new T.DirectionalLight(0xbce3ff, 1.15);
  rim.position.set(3, 5, -9);
  scene.add(key, rim, new T.HemisphereLight(0xffffff, 0x869ab1, 1.75));
  const grid = new T.GridHelper(100, 200, 0xb5c8da, 0xc5d5e5);
  grid.material.transparent = true;
  grid.material.opacity = 0.57;
  scene.add(grid);
  const batch = new Map(),
    updates = [],
    sockets = new Map(),
    pickable = [],
    cables = new T.Group();
  scene.add(cables);
  const cube = new T.BoxGeometry(),
    round = new T.CylinderGeometry(1, 1, 1, 24);
  // Static details share one draw per shape, including header sockets and chip leads.
  function fixed(geometry, x, y, z, w, h, d, color) {
    if (!batch.has(geometry)) batch.set(geometry, []);
    batch
      .get(geometry)
      .push([
        new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z),
        new T.Color(color),
      ]);
  }
  const box = (...args) => fixed(cube, ...args);
  const cylinder = (x, y, z, r, h, color) =>
    fixed(round, x, y, z, r, h, r, color);
  function mesh(geo, mat, x, y, z, owner = scene) {
    const m = new T.Mesh(geo, mat);
    m.position.set(x, y, z);
    owner.add(m);
    return m;
  }
  const paint = (color) =>
    new T.MeshPhongMaterial({ color, shininess: 38, specular: 0x424656 });
  function caseBox(x, y, z, w, h, d, c, r = 0.09) {
    return mesh(new RoundedBoxGeometry(w, h, d, 2, r), paint(c), x, y, z);
  }
  function decal(x, y, z, w, d, map, opacity = 1) {
    const m = mesh(
      new T.PlaneGeometry(w, d),
      new T.MeshBasicMaterial({
        map,
        transparent: true,
        opacity,
        depthWrite: false,
      }),
      x,
      y,
      z,
    );
    m.rotation.x = -Math.PI / 2;
    return m;
  }
  const shade = surface(256, 256, (c) => {
    c.fillStyle = "#203959";
    c.filter = "blur(14px)";
    c.fillRect(32, 32, 192, 192);
  });
  const shadow = (x, z, w, d, y = 0.015) =>
    decal(
      x + 0.08,
      y,
      z + 0.13,
      (w + 0.25) * 1.33,
      (d + 0.25) * 1.33,
      shade,
      0.31,
    );
  function label(x, y, z, w, d, text, color = "#f5ffff") {
    return decal(
      x,
      y,
      z,
      w,
      d,
      surface(512, Math.max(48, Math.round((512 * d) / w)), (c) => {
        const scale = c.canvas.height / 96;
        c.scale(scale, scale);
        c.fillStyle = color;
        c.textAlign = "center";
        c.font = "bold 70px monospace";
        c.fillText(text, 256 / scale, 74, 496 / scale);
      }),
    );
  }
  const uno = board.id === "uno",
    esp = board.id === "esp32";
  const busy = parts.length > 4,
    alone = !parts.length;
  const bx = alone ? 0 : busy ? -2.8 : -2.45;
  const bw = uno ? 6.85 : 6.5,
    bd = uno ? 5.28 : esp ? 3.36 : 2.84;
  const pcb = uno ? 0x007fa1 : esp ? 0x1d2536 : 0x087c56;
  shadow(bx, 0, bw, bd);
  caseBox(bx, 0.32, 0, bw, 0.23, bd, pcb, 0.11);
  const top = 0.445;
  const pinRows = board.headers.map((row, side) =>
    row.map((pin, i) => {
      const gap = uno && i >= (side ? 8 : 10) ? 0.19 : 0;
      const x =
        bx +
        bw / 2 -
        0.39 -
        (row.length - 1 - i) * (uno ? 0.288 : esp ? 0.406 : 0.301) +
        gap -
        (uno ? 0.19 : 0);
      const z = (side ? 1 : -1) * (bd / 2 - 0.26);
      if (uno) {
        box(x, 0.76, z, 0.286, 0.62, 0.345, ink);
        box(x, 1.075, z, 0.146, 0.013, 0.15, 0x68798a);
        box(x, 1.087, z, 0.107, 0.015, 0.107, 0x09121d);
      } else {
        cylinder(x, 0.46, z, 0.112, 0.04, gold);
        cylinder(x, 0.49, z, 0.066, 0.035, ink);
        box(x, 0.13, z, 0.066, 0.26, 0.066, gold);
      }
      sockets.set(pin, vec(x, uno ? 1.11 : 0.5, z));
      return { x, z, pin };
    }),
  );
  // Silk screen printed on the top face of each PCB.
  decal(
    bx,
    top,
    0,
    bw,
    bd,
    surface(1024, Math.round((1024 * bd) / bw), (c) => {
      c.scale(1024 / bw, 1024 / bw);
      c.translate(bw / 2, bd / 2);
      c.lineWidth = 0.014;
      for (const row of pinRows)
        for (const { x, z, pin } of row) {
          const X = x - bx,
            Z = z - Math.sign(z) * 0.39;
          c.strokeStyle = "#9eeeff35";
          c.beginPath();
          c.moveTo(X, z);
          c.lineTo(X, Z * 0.68);
          c.lineTo(X * 0.74, Z * 0.32);
          c.stroke();
          c.save();
          c.translate(X, Z);
          c.rotate(-Math.PI / 2);
          c.font = "bold .136px monospace";
          c.textAlign = "center";
          c.fillStyle = "#e8fffc";
          c.fillText(pin, 0, 0.048, 0.38);
          c.restore();
        }
      if (uno) {
        c.fillStyle = "#e8ffff";
        c.textAlign = "center";
        c.font = "bold .42px sans-serif";
        c.fillText("UNO", 1.6, -0.64);
        c.font = "bold .15px monospace";
        c.fillText("REV 3", 1.6, -0.36);
        c.font = "bold .14px monospace";
        c.fillText("DIGITAL   ~ PWM", 1, -1.62);
        c.fillText("ANALOG IN", 2.1, 1.6);
        c.fillText("POWER", -0.28, 1.6);
        c.lineWidth = 0.065;
        c.strokeStyle = "#e9ffff";
        c.beginPath();
        for (let i = 0; i < 100; i++) {
          const t = (i * Math.PI) / 49;
          c.lineTo(0.08 + 0.72 * Math.cos(t), -0.82 + 0.32 * Math.sin(2 * t));
        }
        c.stroke();
        c.font = "bold .24px sans-serif";
        c.fillText("−      +", 0.08, -0.74);
      }
    }),
  );
  function chip(x, z, w, d, count) {
    caseBox(x, 0.635, z, w, 0.32, d, ink, 0.045);
    for (let i = 0; i < count; i++)
      for (const side of [-1, 1])
        box(
          x + ((i - (count - 1) / 2) * w) / count,
          0.55,
          z + (side * d) / 2,
          0.078,
          0.13,
          0.27,
          steel,
        );
    cylinder(x - w * 0.39, 0.8, z - d * 0.25, 0.047, 0.01, 0x596477);
  }
  const usb = bx - bw / 2 + 0.22;
  const uz = uno ? -0.94 : 0;
  caseBox(
    usb,
    0.45 + (uno ? 0.5 : 0.19),
    uz,
    uno ? 1.34 : 0.98,
    uno ? 1 : 0.39,
    uno ? 1.18 : 0.99,
    steel,
    0.08,
  );
  box(
    usb - (uno ? 0.675 : 0.5),
    uno ? 0.95 : 0.64,
    uz,
    0.04,
    uno ? 0.71 : 0.24,
    uno ? 0.92 : 0.76,
    ink,
  );
  box(
    usb - (uno ? 0.7 : 0.53),
    uno ? 0.99 : 0.66,
    uz,
    0.03,
    uno ? 0.29 : 0.073,
    uno ? 0.62 : 0.59,
    ivory,
  );
  for (const i of [-1, 1])
    box(usb, uno ? 1.46 : 0.65 + 0.2, uz + i * 0.22, 0.25, 0.01, 0.14, rubber);
  function switchCap(x, z, color) {
    box(x, 0.55, z, 0.5, 0.2, 0.48, steel);
    cylinder(x, 0.75, z, 0.165, 0.22, color);
  }
  if (uno) {
    chip(bx + 1.14, 0.81, 3.43, 0.71, 14);
    label(bx + 1.14, 0.81, 0.81, 2.08, 0.245, "ATMEGA328P");
    chip(bx - 1.88, -0.8, 0.7, 0.65, 5);
    switchCap(bx - 2.96, -2.16, 0xef3341);
    caseBox(bx - 2.96, 0.88, 1.65, 1.28, 0.93, 0.91, ink);
    for (const [r, dx, c] of [
      [0.41, -0.65, ink],
      [0.29, -0.67, 0x050a12],
      [0.09, -0.69, steel],
    ]) {
      mesh(
        new T.CylinderGeometry(r, r, 0.11, 28),
        paint(c),
        bx - 2.96 + dx,
        0.91,
        1.65,
      ).rotation.z = Math.PI / 2;
    }
    for (const x of [-1.92, -1.33]) {
      cylinder(bx + x, 0.86, 1.12, 0.245, 0.84, rubber);
      cylinder(bx + x, 1.29, 1.12, 0.23, 0.04, steel);
      box(bx + x, 1.32, 1.12, 0.39, 0.01, 0.022, ink);
    }
    caseBox(bx - 1.08, 0.58, 0.15, 0.77, 0.25, 0.31, steel);
    for (let i = 0; i < 6; i++)
      box(
        bx + 2.94 + (i % 2) * 0.2,
        0.73,
        -0.48 + Math.floor(i / 2) * 0.22,
        0.08,
        0.56,
        0.08,
        gold,
      );
    for (const [x, z] of [
      [-3.12, -1.77],
      [-3.11, 2.32],
      [2.35, -1.84],
      [2.35, 1.83],
    ]) {
      cylinder(bx + x, 0.45, z, 0.162, 0.031, steel);
      cylinder(bx + x, 0.47, z, 0.114, 0.028, ink);
    }
  } else if (esp) {
    caseBox(bx + 1.34, 0.65, 0, 2.31, 0.42, 1.86, steel);
    label(bx + 1.34, 0.875, 0, 1.95, 0.26, "ESP32-WROOM-32", "#23324a");
    box(bx + 2.85, 0.5, 0, 0.75, 0.09, 1.81, ink);
    for (let i = 0; i < 7; i++) {
      box(bx + 2.85, 0.56, -0.72 + i * 0.23, 0.47, 0.025, 0.044, gold);
      if (i < 6)
        box(
          bx + 2.85 + (i % 2 ? -0.21 : 0.21),
          0.56,
          -0.605 + i * 0.23,
          0.044,
          0.025,
          0.24,
          gold,
        );
    }
    chip(bx - 1.67, 0, 0.72, 0.69, 5);
    for (const side of [-1, 1]) switchCap(bx - 2.88, side * 0.84, ink);
  } else {
    chip(bx, 0, 1.07, 1.07, 10);
    label(bx, 0.804, 0, 0.86, 0.19, "RP2040");
    chip(bx + 1.86, 0, 0.58, 0.53, 4);
    switchCap(bx - 1.8, 0, ivory);
    label(bx + 1.31, 0.46, 0.56, 1.22, 0.175, "PICO");
  }
  for (let i = 0; i < 15; i++) {
    const x = bx + (uno ? -2.25 : -1.12) + (i % 5) * 0.19,
      z = (uno ? 0.08 : -0.41) + Math.floor(i / 5) * 0.24;
    if (!uno && !esp && x > bx - 0.7) continue;
    box(x, 0.49, z, 0.095, 0.082, 0.183, steel);
    box(x, 0.5, z, 0.1, 0.094, 0.11, i % 3 ? rubber : 0xc99869);
  }
  function indicator(x, z, color, read) {
    box(x, 0.48, z, 0.308, 0.068, 0.179, steel);
    const light = mesh(
      new T.BoxGeometry(0.19, 0.09, 0.155),
      new T.MeshBasicMaterial(),
      x,
      0.54,
      z,
    );
    updates.push((s) =>
      light.material.color.setHex(read(s) ? color : 0x626f67),
    );
  }
  if (board.led != null)
    indicator(
      bx + (uno ? -1.18 : -2.47),
      uno ? -1.5 : -0.69,
      esp ? 0x259aff : uno ? 0xffdf22 : 0x24ff64,
      (s) => s.pins[board.led].digital,
    );
  if (uno || esp)
    indicator(
      bx + (uno ? 2.5 : -2.32),
      uno ? 0.01 : 0.72,
      0x68ff7e,
      () => true,
    );
  if (uno) {
    indicator(bx - 1.19, -1.16, 0xffb635, (s) => s.tx);
    indicator(bx - 1.19, -0.86, 0xffb635, (s) => s.rx);
  }
  if (esp)
    indicator(
      bx - 2.15,
      -0.7,
      0x00deff,
      (s) => s.wifi.connected || !!s.wifi.ap,
    );
  const ordered = [...parts].sort(
    (a, b) => Number(a.type === "lcd") - Number(b.type === "lcd"),
  );
  const count = ordered.length;
  const regular = ordered.filter((p) => p.type !== "lcd").length;
  const rows = Math.ceil(regular / 2) + (count - regular);
  const rowGap = rows >= 3 ? 2.17 : 3.04;
  ordered.forEach((part, i) => {
    const wide = part.type === "lcd" || (i === regular - 1 && regular % 2);
    const x = wide ? 3.88 : i % 2 ? 5.19 : 2.57;
    const row =
      part.type === "lcd"
        ? Math.ceil(regular / 2) + i - regular
        : Math.floor(i / 2);
    const z = (row - (rows - 1) / 2) * rowGap;
    const w = part.type === "lcd" ? 4.55 : 2.2,
      d = rows >= 3 ? 1.93 : 2.32;
    shadow(x, z, w, d);
    const base = caseBox(x, 0.15, z, w, 0.27, d, ivory, 0.13);
    base.userData.part = part;
    pickable.push(base);
    const pins = Object.entries(signals(board, part));
    pins.forEach(([terminal, pin], j) => {
      const from = sockets.get(pin);
      if (!from) return;
      const color =
        part.type === "rgb"
          ? [0xff4455, 0x18cf82, 0x3089ff][j]
          : wireColors[(i + j) % wireColors.length];
      const end = vec(
        x - w / 2 + 0.15,
        0.42,
        z + (j - (pins.length - 1) / 2) * 0.28,
      );
      const level = 1.48 + i * 0.095 + j * 0.12;
      const edge = Math.sign(from.z) * (bd / 2 + 0.1);
      const route = [
        from,
        vec(from.x, level, edge),
        vec(Math.max(from.x + 0.42, 1.05), level, edge),
        vec(end.x - 0.32, 0.82, end.z),
        end,
      ];
      if (i % 2 && !wide) {
        const lane = z + (row === 0 ? -1 : 1) * (d / 2 + 0.08);
        route.splice(
          3,
          0,
          vec(1.4, level, lane),
          vec(end.x - 0.45, 1.03, lane),
        );
      }
      mesh(
        new T.TubeGeometry(new T.CatmullRomCurve3(route), 42, 0.043, 7, false),
        paint(color),
        0,
        0,
        0,
        cables,
      );
      for (const pos of [from, end]) {
        cylinder(pos.x, pos.y + 0.054, pos.z, 0.078, 0.19, ink);
        cylinder(pos.x, pos.y + 0.167, pos.z, 0.058, 0.05, color);
      }
    });
    const tag = pins
      .map(([, p]) => (typeof p === "number" ? board.prefix + p : p))
      .join("/");
    const tagZ = z + d / 2 - 0.2;
    label(
      x,
      0.296,
      tagZ,
      Math.min(w - 0.2, 0.155 * tag.length + 0.12),
      0.285,
      tag,
      "#304663",
    );
    const cz = z - 0.12;
    const col = palette[part.color] || palette.red;
    if (part.type === "button") {
      caseBox(x, 0.48, cz, 1.21, 0.36, 1.19, ink);
      box(x, 0.7, cz, 1.11, 0.11, 1.11, steel);
      for (let k = 0; k < 4; k++)
        cylinder(
          x + (k % 2 ? -0.45 : 0.45),
          0.78,
          cz + (k < 2 ? -0.45 : 0.45),
          0.075,
          0.06,
          ink,
        );
      cylinder(x, 0.8, cz, 0.44, 0.14, ink);
      const cap = mesh(
        new T.CylinderGeometry(0.35, 0.364, 0.4, 32),
        paint(col),
        x,
        1,
        cz,
      );
      cap.userData.part = part;
      pickable.push(cap);
      updates.push(
        (s) => (cap.position.y = s.pins[part.pin]?.pressed ? 0.87 : 1),
      );
    } else if (part.type === "led" || part.type === "rgb") {
      for (const side of [-1, 1])
        cylinder(x + side * 0.14, 0.56, cz, 0.037, 0.52, steel);
      const mat = paint(col);
      const dome = mesh(
        new T.SphereGeometry(0.415, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2),
        mat,
        x,
        1.15,
        cz,
      );
      mesh(new T.CylinderGeometry(0.415, 0.415, 0.44, 28), mat, x, 0.93, cz);
      mesh(new T.CylinderGeometry(0.475, 0.475, 0.105, 28), mat, x, 0.73, cz);
      dome.userData.part = part;
      pickable.push(dome);
      const glow = decal(
        x,
        0.3,
        cz,
        1.75,
        1.7,
        surface(96, 96, (c) => {
          const grad = c.createRadialGradient(48, 48, 0, 48, 48, 48);
          grad.addColorStop(0, "#fff");
          grad.addColorStop(1, "#fff0");
          c.fillStyle = grad;
          c.fillRect(0, 0, 96, 96);
        }),
      );
      updates.push((s) => {
        const level = (p) => (s.pins[p]?.pwm || 0) / 255;
        const rgb = part.pins ? part.pins.map(level) : null;
        const power = rgb ? Math.max(...rgb) : level(part.pin);
        if (rgb) mat.color.setRGB(...rgb);
        else mat.color.setHex(col);
        glow.material.color.copy(mat.color);
        glow.material.opacity = power * 0.85;
        mat.emissive.copy(mat.color).multiplyScalar(power * 1.5);
        mat.color.multiplyScalar(0.22 + 0.52 * power);
      });
    } else if (part.type === "pot") {
      cylinder(x, 0.44, cz, 0.7, 0.28, 0x215baf);
      cylinder(x, 0.65, cz, 0.64, 0.16, steel);
      cylinder(x, 0.94, cz, 0.56, 0.57, ink);
      const knob = mesh(
        new T.CylinderGeometry(0.5, 0.52, 0.11, 36),
        paint(rubber),
        x,
        1.25,
        cz,
      );
      mesh(
        new T.BoxGeometry(0.077, 0.045, 0.39),
        paint(0xffae27),
        0,
        0.06,
        -0.28,
        knob,
      );
      knob.userData.part = part;
      pickable.push(knob);
      updates.push(
        (s) =>
          (knob.rotation.y = (0.5 - s.analog[part.pin] / board.max) * 4.72),
      );
    } else if (part.type === "servo") {
      caseBox(x, 0.81, cz, 1.53, 1.05, 1, 0x1262d7);
      box(x, 1.13, cz, 1.92, 0.12, 1, 0x207fff);
      cylinder(x, 1.395, cz, 0.51, 0.19, 0x124cad);
      const horn = mesh(
        new T.CylinderGeometry(0.23, 0.23, 0.22, 24),
        paint(ivory),
        x,
        1.6,
        cz,
      );
      mesh(
        new RoundedBoxGeometry(0.295, 0.15, 1.44, 1, 0.065),
        paint(ivory),
        0,
        0,
        -0.21,
        horn,
      );
      cylinder(x, 1.73, cz, 0.086, 0.05, steel);
      for (let k = 0; k < 4; k++)
        mesh(
          new T.CylinderGeometry(0.045, 0.045, 0.012, 8),
          paint(rubber),
          0,
          0.079,
          -0.33 - 0.155 * k,
          horn,
        );
      updates.push(
        (s) =>
          (horn.rotation.y =
            (((s.servos[part.pin] ?? 90) - 90) * Math.PI) / 180),
      );
    } else if (part.type === "lcd") {
      caseBox(x, 0.43, cz, 4, 0.27, 1.41, 0x148263);
      caseBox(x, 0.64, cz, 3.78, 0.22, 1.21, ink);
      const display = decal(
        x,
        0.758,
        cz,
        3.49,
        1.01,
        surface(512, 140, () => {}),
      );
      let previous;
      updates.push((s) => {
        const rows = s.lcd?.rows || ["CODNIVO", "LCD  16 x 2"];
        const key = String(s.lcd?.backlight) + rows.join("\n");
        if (previous === key) return;
        previous = key;
        const map = display.material.map,
          c = map.image.getContext("2d");
        c.fillStyle = s.lcd?.backlight === false ? "#2a3748" : "#164cc7";
        c.fillRect(0, 0, 512, 140);
        c.font = "bold 50px monospace";
        c.fillStyle = "#ccfffc";
        rows
          .slice(0, 2)
          .forEach((line, i) => c.fillText(line, 12, 56 + i * 62, 488));
        map.needsUpdate = true;
      });
    } else if (part.type === "buzzer") {
      cylinder(x, 0.74, cz, 0.66, 0.85, ink);
      cylinder(x, 1.18, cz, 0.48, 0.03, rubber);
      const light = mesh(
        new T.CylinderGeometry(0.21, 0.21, 0.05, 24),
        paint(ink),
        x,
        1.2,
        cz,
      );
      updates.push((s) =>
        light.material.color.setHex(
          s.tone.active && s.tone.pin === part.pin ? gold : ink,
        ),
      );
    } else if (part.type === "ultrasonic") {
      caseBox(x, 0.45, cz, 1.89, 0.25, 1.13, 0x125bcc);
      for (const side of [-1, 1]) {
        cylinder(x + side * 0.45, 0.89, cz, 0.395, 0.68, steel);
        cylinder(x + side * 0.45, 1.24, cz, 0.321, 0.035, ink);
        cylinder(x + side * 0.45, 1.265, cz, 0.23, 0.022, 0x576473);
      }
    } else if (part.type === "touch") {
      caseBox(x, 0.48, cz, 1.42, 0.32, 1.39, 0x384ab6);
      const pad = mesh(
        new T.CylinderGeometry(0.56, 0.56, 0.1, 32),
        paint(gold),
        x,
        0.7,
        cz,
      );
      pad.userData.part = part;
      pickable.push(pad);
      cylinder(x, 0.76, cz, 0.39, 0.03, 0xbd7824);
      cylinder(x, 0.8, cz, 0.34, 0.05, gold);
      updates.push((s) =>
        pad.material.color.setHex(s.touch[part.pin] < 35 ? 0x16ff98 : gold),
      );
    } else if (part.type === "dht22") {
      caseBox(x, 0.72, cz, 1.15, 0.79, 1.34, 0xe4f2fc);
      for (let k = 0; k < 6; k++)
        for (const side of [-1, 1])
          box(
            x + 0.24 * side,
            1.122,
            cz - 0.45 + k * 0.174,
            0.38,
            0.017,
            0.067,
            0x385067,
          );
    }
  });
  for (const [geometry, items] of batch) {
    const m = new T.InstancedMesh(geometry, paint(0xffffff), items.length);
    items.forEach(([matrix, color], i) => {
      m.setMatrixAt(i, matrix);
      m.setColorAt(i, color);
    });
    scene.add(m);
  }
  batch.clear();
  let visible = false,
    raf = 0,
    disposed = false,
    previousState;
  function invalidate() {
    if (raf || disposed || !visible || document.hidden) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      if (!visible || disposed || document.hidden) return;
      renderer.render(scene, camera);
      canvas.dataset.ready = "true";
    });
  }
  function view(top = false) {
    camera.zoom = 1;
    camera.position.set(top ? 0 : -3, 18, top ? 0.1 : 10);
    controls.target.set(0, 0.64, 0);
    controls.update();
    camera.updateProjectionMatrix();
    invalidate();
  }
  view();
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const half = Math.max(
      ((alone ? 4.7 : 7.78) * h) / w,
      rows >= 4 ? rows * 1.14 + 0.98 : alone ? 3.54 : 4.4,
    );
    camera.top = half;
    camera.bottom = -half;
    camera.right = (half * w) / h;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, w < 550 ? 1.5 : 1.75, 1450 / w, 1050 / h),
    );
    renderer.setSize(w, h, false);
    invalidate();
  }
  const size = new ResizeObserver(resize);
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    invalidate();
  });
  size.observe(canvas);
  visibility.observe(canvas);
  controls.addEventListener("change", invalidate);
  document.addEventListener("visibilitychange", invalidate);
  const ray = new T.Raycaster();
  let drag;
  function down(event) {
    if (!event.isPrimary || event.button !== 0) return;
    const b = canvas.getBoundingClientRect();
    ray.setFromCamera(
      {
        x: ((event.clientX - b.left) / b.width) * 2 - 1,
        y: 1 - ((event.clientY - b.top) / b.height) * 2,
      },
      camera,
    );
    const part = ray.intersectObjects(pickable, false)[0]?.object.userData.part;
    if (!["touch", "button", "pot"].includes(part?.type)) return;
    drag = {
      part,
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      value: previousState.analog[part.pin],
    };
    controls.enabled = false;
    canvas.setPointerCapture(event.pointerId);
    if (part.type !== "pot") interact(part, true);
  }
  function move(e) {
    if (drag?.id === e.pointerId && drag.part.type === "pot")
      interact(
        drag.part,
        drag.value +
          (board.max * (e.clientX - drag.x + drag.y - e.clientY)) / 160,
      );
  }
  function up(e) {
    if (drag?.id !== e.pointerId) return;
    if (drag.part.type !== "pot") interact(drag.part, false);
    controls.enabled = true;
    drag = null;
  }
  // Intercept direct component manipulation before OrbitControls starts a gesture.
  const events = {
    pointerdown: down,
    pointermove: move,
    pointerup: up,
    pointercancel: up,
    lostpointercapture: up,
    webglcontextlost: failed,
  };
  for (const [name, fn] of Object.entries(events))
    canvas.addEventListener(name, fn, true);
  resize();
  return {
    view,
    zoom(factor) {
      camera.zoom = T.MathUtils.clamp(
        camera.zoom * factor,
        controls.minZoom,
        controls.maxZoom,
      );
      camera.updateProjectionMatrix();
      invalidate();
    },
    wires(show) {
      cables.visible = show;
      invalidate();
    },
    update(s) {
      const key = JSON.stringify([
        s.pins,
        s.servos,
        s.lcd,
        s.analog,
        s.tone,
        s.touch,
        s.wifi,
        s.tx,
        s.rx,
      ]);
      if (previousState?.key === key) return;
      previousState = { key, analog: s.analog };
      updates.forEach((fn) => fn(s));
      invalidate();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      size.disconnect();
      visibility.disconnect();
      controls.dispose();
      document.removeEventListener("visibilitychange", invalidate);
      for (const [name, fn] of Object.entries(events))
        canvas.removeEventListener(name, fn, true);
      scene.traverse((m) => {
        m.geometry?.dispose();
        m.material?.map?.dispose();
        m.material?.dispose();
        if (m.isInstancedMesh) m.dispose();
      });
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
