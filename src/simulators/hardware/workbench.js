import * as T from "three";
import { shaderWarmup } from "../../../apps/pi-lab/src/shaderWarmup.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { detectSoftwareGl } from "./lighting.js";
import { mat as piMaterial } from "../../../apps/pi-lab/src/geometry.js";
import { wiring, groundColor, supplyColor } from "./circuit.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";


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
const vec = (...xyz) => new T.Vector3(...xyz);

function surface(width, height, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  paint(ctx);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function mountBench(canvas, board, parts, interact, failed, shared) {
  const isSoftwareGl = detectSoftwareGl();
  const renderer =
    shared?.current ??
    new T.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
  if (shared) shared.current = renderer;
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  const scene = new T.Scene();
  const orbit = new T.PerspectiveCamera(36, 1, 0.1, 240);
  const plan = new T.OrthographicCamera(-8, 8, 5, -5, 0.1, 240);
  let camera = orbit;
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = true;
  controls.zoomToCursor = true;
  controls.panSpeed = 0.7;
  controls.minZoom = 0.65;
  controls.maxZoom = 3.5;
  controls.maxPolarAngle = 1.36;
  controls.minPolarAngle = 0.001;
  controls.rotateSpeed = 0.72;
  const key = new T.DirectionalLight(0xfff8ef, 2.05);
  key.position.set(-14, 22, 15);
  const rim = new T.DirectionalLight(0xddeaff, 0.65);
  rim.position.set(16, 11, -14);
  const hemi = new T.HemisphereLight(0xf3f7ff, 0x8d765c, 1.18);
  scene.add(key, rim, hemi);
  // Only changes to the circuit or its visible layers require a new shadow pass.
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.needsUpdate = true;
  key.castShadow = true;
  key.shadow.mapSize.setScalar(isSoftwareGl || canvas.clientWidth < 600 ? 1024 : 2048);
  const span = Math.max(10, parts.length * 1.5);
  Object.assign(key.shadow.camera, {
    left: -span, right: span, top: span, bottom: -span, near: 1, far: 68,
  });
  key.shadow.normalBias = 0.012;
  key.shadow.bias = -0.0002;
  const floor = new T.Mesh(
    new T.PlaneGeometry(19, span * 1.6),
    new T.ShadowMaterial({ opacity: 0.1, color: 0x163252 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const targets = new Map();
  const batch = new Map(),
    updates = [],
    sockets = new Map(),
    pickable = [],
    cables = new T.Group();
  const peripherals = new T.Group();
  peripherals.add(cables);
  scene.add(peripherals);
  let assembly = scene;
  const cube = new T.BoxGeometry(),
    round = new T.CylinderGeometry(1, 1, 1, 24);
  // Batch static details once per shape for each independently visible assembly.
  function fixed(geometry, x, y, z, w, h, d, color) {
    if (!batch.has(geometry)) batch.set(geometry, []);
    batch
      .get(geometry)
      .push([
        new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z),
        new T.Color(color),
      ]);
  }
  function flushInstances() {
    for (const [geometry, items] of batch) {
      const m = new T.InstancedMesh(geometry, paint(0xffffff), items.length);
      items.forEach(([matrix, color], i) => {
        m.setMatrixAt(i, matrix);
        m.setColorAt(i, color);
      });
      m.castShadow = true;
      assembly.add(m);
    }
    batch.clear();
  }
  const box = (...args) => fixed(cube, ...args);
  const cylinder = (x, y, z, r, h, color) =>
    fixed(round, x, y, z, r, h, r, color);
  function mesh(geo, mat, x, y, z, owner = assembly) {
    const m = new T.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = !!mat.isMeshPhongMaterial;
    owner.add(m);
    return m;
  }
  const paint = (color) => {
    const isMetal = color === steel || color === gold || color === 0x68798a;
    return isMetal ? piMaterial(color, 0.65, 0.25) : piMaterial(color, 0, 0.45);
  };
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
        toneMapped: false,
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
      0.24,
    );
  function label(x, y, z, w, d, text, color = "#f5ffff") {
    return decal(
      x,
      y,
      z,
      w,
      d,
      surface(256, Math.max(32, Math.round((256 * d) / w)), (c) => {
        const scale = c.canvas.height / 96;
        c.scale(scale, scale);
        c.fillStyle = color;
        c.textAlign = "center";
        c.font = "bold 70px monospace";
        c.fillText(text, 128 / scale, 74, 248 / scale);
      }),
    );
  }
  const uno = board.id === "uno",
    esp = board.id === "esp32",
    stm = board.id === "stm32";
  const alone = !parts.length;
  const bx = alone ? 0 : -3.42;
  const bw = uno || stm ? 6.85 : 6.5,
    bd = uno ? 5.28 : stm ? 4.86 : esp ? 3.36 : 2.84;
  const pcb = uno ? 0x006a85 : stm ? 0xf2f3f2 : esp ? 0x20232a : 0x09764a;
  const mounts = uno
    ? [[-3.11, 2.32], [-2.52, -2.36], [2.58, -1.57], [2.76, 1.53]]
    : [-1, 1].flatMap((side) => {
        if (stm) return [[-2.86, side * 1.34], [2.92, side * 1.34]];
        if (esp) return [[-3.114, side * 1.22], [3.09, side * 1.14]];
        return [[-2.812, side * 0.608], [2.812, side * 0.608]];
      });
  // Drill the mounting holes through the laminate, including the Uno's stepped edge.
  const outline = new T.Shape();
  const hw = bw / 2, hd = bd / 2;
  outline.moveTo(-hw + 0.12, -hd);
  if (uno) {
    outline.lineTo(hw - 0.22, -hd);
    outline.lineTo(hw, -hd + 0.22);
    outline.lineTo(hw, hd - 1.06);
    outline.lineTo(hw - 0.2, hd - 0.86);
    outline.lineTo(hw - 0.2, hd);
  } else {
    outline.lineTo(hw - 0.12, -hd);
    outline.quadraticCurveTo(hw, -hd, hw, -hd + 0.12);
    outline.lineTo(hw, hd - 0.12);
    outline.quadraticCurveTo(hw, hd, hw - 0.12, hd);
  }
  outline.lineTo(-hw + 0.12, hd);
  outline.quadraticCurveTo(-hw, hd, -hw, hd - 0.12);
  outline.lineTo(-hw, -hd + 0.12);
  outline.quadraticCurveTo(-hw, -hd, -hw + 0.12, -hd);
  const drill = uno || stm ? 0.112 : 0.078;
  const washer = new T.RingGeometry(drill, drill * 1.54, 24).rotateX(-Math.PI / 2);
  for (const [x, z] of mounts) {
    const hole = new T.Path();
    hole.absarc(x, -z, drill, 0, 2 * Math.PI, true);
    outline.holes.push(hole);
    fixed(washer, bx + x, 0.44, z, 1, 1, 1, uno || stm ? steel : gold);
  }
  const laminate = new T.ExtrudeGeometry(outline, {
    depth: 0.205, bevelEnabled: true, bevelThickness: 0.01,
    bevelSize: 0.008, bevelSegments: 1, curveSegments: 10,
  }).rotateX(-Math.PI / 2);
  shadow(bx, 0, bw, bd);
  mesh(laminate, paint(pcb), bx, 0.22, 0).receiveShadow = true;
  const top = 0.445;
  const pinRows = board.headers.map((row, side) =>
    row.map((pin, i) => {
      const gap = uno && i >= (side ? 8 : 10) ? 0.19 : 0;
      const step = uno ? 0.288 : stm ? (side ? 0.46 : 0.36) : esp ? 0.406 : 0.301;
      const x =
        bx +
        bw / 2 -
        0.39 -
        (row.length - 1 - i) * step +
        gap -
        (uno ? 0.19 : 0);
      const z = (side ? 1 : -1) * (bd / 2 - 0.26);
      if (uno || stm) {
        box(x, 0.76, z, stm ? 0.25 : 0.286, 0.62, 0.345, ink);
        box(x, 1.075, z, 0.146, 0.013, 0.15, 0x68798a);
        box(x, 1.087, z, 0.107, 0.015, 0.107, 0x09121d);
      } else {
        cylinder(x, 0.46, z, 0.112, 0.04, gold);
        cylinder(x, 0.49, z, 0.066, 0.035, ink);
        box(x, 0.13, z, 0.066, 0.26, 0.066, gold);
      }
      sockets.set(pin, vec(x, uno || stm ? 1.11 : 0.5, z));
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
    surface(1536, Math.round((1536 * bd) / bw), (c) => {
      c.scale(1536 / bw, 1536 / bw);
      c.translate(bw / 2, bd / 2);
      c.lineWidth = 0.014;
      for (const row of pinRows)
        for (const { x, z, pin } of row) {
          const X = x - bx;
          const Z = z - Math.sign(z) * (esp ? 0.26 : uno || stm ? 0.42 : 0.29);
          c.strokeStyle = stm ? "#8798ab60" : "#9eeeff42";
          c.beginPath();
          c.moveTo(X, z);
          c.lineTo(X, Z * 0.68);
          c.lineTo(X - Math.sign(X) * Math.abs(Z * 0.36), Z * 0.32);
          c.lineTo(X - Math.sign(X) * Math.abs(Z * 0.36), Z * 0.12);
          c.stroke();
          c.save();
          c.translate(X, Z);
          c.rotate(-Math.PI / 2);
          c.font = "bold .178px monospace";
          c.textAlign = "center";
          c.fillStyle =
            (pin === "GND" || pin === "AGND")
              ? stm ? "#7c5800" : "#fff281"
              : pin === "5V" || pin === "3V3"
                ? stm ? "#9f1239" : "#ffb7a0"
                : stm ? "#0f172a" : "#e8fffc";
          const marking = board.pinNames?.[pin] ?? pin;
          c.fillText(marking, 0, 0.048, esp ? 0.27 : 0.36);
          c.restore();
        }
      // Fine plated vias and parallel escape traces around the processor.
      c.lineWidth = 0.012;
      for (let i = 0; i < 13; i++) {
        const x = -0.85 + i * 0.148,
          z = uno ? 0.22 : 0.62;
        c.beginPath();
        c.moveTo(x, z);
        c.lineTo(x - 0.18, z - 0.18);
        c.lineTo(x - 0.18, z - 0.43);
        c.strokeStyle = "#cbfff442";
        c.stroke();
        c.beginPath();
        c.arc(x, z, 0.023, 0, Math.PI * 2);
        c.fillStyle = "#ede2a8";
        c.fill();
      }
      if (stm) {
        c.strokeStyle = "#79878e";
        c.setLineDash([0.09, 0.055]);
        c.beginPath();
        c.moveTo(-1.36, -1.96);
        c.lineTo(-1.36, 1.96);
        c.stroke();
        c.setLineDash([]);
        c.fillStyle = "#0369a1";
        c.textAlign = "center";
        c.font = "bold .30px sans-serif";
        c.fillText("NUCLEO-F401RE", 1.1, -1.05);
        c.fillStyle = "#334155";
        c.font = "bold .16px monospace";
        c.fillText("STM32 Cortex-M4 · 84 MHz", 1.1, -0.78);
        c.fillText("ST-LINK/V2-1", -1.95, 1.35);
      } else if (uno) {
        c.fillStyle = "#e8ffff";
        c.textAlign = "center";
        c.font = "bold .42px sans-serif";
        c.fillText("UNO", 1.6, -0.64);
        c.font = "bold .15px monospace";
        c.fillText("REV 3", 1.6, -0.36);
        c.font = "bold .14px monospace";
        c.fillText("DIGITAL   ~ PWM", 1, -1.62);
        c.fillText("ANALOG IN", 2.04, 1.6);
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
        c.font = "bold .126px monospace";
        for (const [n, z] of [["L", -1.5], ["TX", -1.16], ["RX", -0.86]])
          c.fillText(n, -0.88, z + 0.04);
        c.fillText("ON", 2.5, -0.22);
        c.strokeStyle = "#ebfffa";
        c.lineWidth = 0.02;
        c.beginPath();
        c.roundRect(1.04, -1.1, 1.1, 0.63, 0.17);
        c.stroke();
      } else {
        c.textAlign = "center";
        c.font = "bold .14px monospace";
        c.fillStyle = "#ecf5f2";
        if (esp) {
          c.fillText("ESP32 DEVKIT V1", -1.03, 0.78);
        } else {
          c.fillText("SWD", 2.68, 0.05);
          c.fillText("Raspberry Pi", 1.39, -0.5, 0.96);
        }
      }
    }),
  );
  function chip(x, z, w, d, count, quad = false) {
    caseBox(x, 0.635, z, w, 0.32, d, ink, 0.045);
    const pitch = w / count;
    for (let i = 0; i < count; i++) {
      const offset = (i - (count - 1) / 2) * pitch;
      for (const side of [-1, 1]) {
        const length = quad ? 0.085 : 0.135;
        const width = Math.min(0.078, pitch * 0.59);
        box(x + offset, 0.52, z + side * d / 2, width, 0.1, length * 2, steel);
        if (quad) box(x + side * w / 2, 0.52, z + offset, length * 2, 0.1, width, steel);
        else box(x + offset, 0.468, z + side * (d / 2 + 0.1), width, 0.055, 0.11, 0x85929b);
      }
    }
    cylinder(x - w * 0.39, 0.8, z - d * 0.29, 0.042, 0.01, 0x596477);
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
    box(x, 0.51, z, 0.54, 0.14, 0.53, rubber);
    box(x, 0.61, z, 0.5, 0.07, 0.48, steel);
    for (const dx of [-0.19, 0.19])
      for (const dz of [-0.18, 0.18]) {
        cylinder(x + dx, 0.648, z + dz, 0.031, 0.016, ink);
        box(x + dx, 0.46, z + dz * 1.5, 0.084, 0.052, 0.13, steel);
      }
    cylinder(x, 0.75, z, 0.165, 0.22, color);
  }
  if (uno) {
    chip(bx + 1.14, 0.81, 3.43, 0.71, 14);
    label(bx + 1.14, 0.81, 0.81, 2.08, 0.245, "ATMEGA328P");
    chip(bx - 1.88, -0.8, 0.7, 0.7, 8, true);
    box(bx + 1.14, 0.485, 0.81, 3.55, 0.09, 0.8, 0x121820);
    box(bx - 2.88, 0.51, 0.33, 0.35, 0.12, 0.64, steel);
    box(bx - 2.88, 0.59, 0.33, 0.42, 0.16, 0.4, ink);
    for (const dz of [-0.14, 0, 0.14]) box(bx - 2.6, 0.5, 0.33 + dz, 0.23, 0.1, 0.06, steel);
    box(bx + 3.04, 0.54, -0.26, 0.47, 0.2, 0.7, ink);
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
  } else if (esp) {
    box(bx + 1.34, 0.512, 0, 2.39, 0.15, 1.94, 0x9b9ea3);
    caseBox(bx + 1.34, 0.65, 0, 2.31, 0.42, 1.86, steel);
    decal(bx + 1.34, 0.865, 0, 2.26, 1.81, surface(512, 410, (c) => {
      const g = c.createLinearGradient(0, 0, 512, 410);
      for (const [pos, tint] of [[0, "#89939b"], [0.34, "#eff0ef"], [0.78, "#bcc2c7"], [1, "#dededf"]])
        g.addColorStop(pos, tint);
      c.fillStyle = g;
      c.beginPath();
      c.roundRect(0, 0, 512, 410, 17);
      c.fill();
      c.fillStyle = "#394451";
      c.font = "bold 32px sans-serif";
      c.fillText("ESPRESSIF", 34, 72);
      c.font = "bold 46px monospace";
      c.fillText("ESP32-WROOM-32", 34, 193, 445);
      c.font = "28px monospace";
      c.fillText("2.4 GHz   Wi-Fi + BT", 34, 246);
      c.strokeStyle = "#69727d";
      c.lineWidth = 3;
      for (let i = 1; i <= 3; i++) {
        c.beginPath();
        c.arc(428, 90, i * 16, -2.35, -0.79);
        c.stroke();
      }
    }));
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
    for (let k = 0; k < 12; k++)
      for (const sign of [-1, 1])
        box(
          bx + 0.344 + k * 0.172,
          0.5,
          sign * 0.942,
          0.092,
          0.095,
          0.137,
          gold,
        );
    box(bx - 0.46, 0.505, 0, 0.46, 0.13, 0.68, steel);
    box(bx - 0.46, 0.594, 0, 0.5, 0.135, 0.47, rubber);
    for (let k = 0; k < 5; k++)
      box(bx - 1.93 + k * 0.117, 0.491, -0.572, 0.065, 0.061, 0.114, steel);
    chip(bx - 1.67, 0, 0.72, 0.72, 7, true);
    for (const side of [-1, 1]) switchCap(bx - 2.88, side * 0.84, ink);
  } else if (stm) {
    // ST-LINK and the target MCU occupy separate sections on the Nucleo.
    switchCap(bx - 0.9, 0.85, 0x2563eb);
    switchCap(bx - 0.9, -0.85, 0x1e293b);
    chip(bx - 1.96, 0, 0.85, 0.85, 12, true);
    label(bx - 1.96, 0.8, 0, 0.72, 0.14, "ST-LINK");
    chip(bx + 0.95, 0.16, 1.25, 1.25, 16, true);
    label(bx + 0.95, 0.8, 0.16, 1.06, 0.19, "STM32F401");
    for (const sign of [-1, 1]) {
      for (let n = 0; n < 6; n++) {
        const x = bx + 0.46 + n * 0.25;
        box(x, 0.46, sign * 1.33, 0.13, 0.045, 0.215, steel);
        box(x, 0.5, sign * 1.33, 0.12, 0.057, 0.11, n % 2 ? 0xab8762 : rubber);
      }
    }
    for (let i = 0; i < 6; i++) {
      box(bx + 2.34, 0.54, -0.62 + i * 0.245, 0.26, 0.18, 0.23, ink);
      box(bx + 2.34, 0.7, -0.62 + i * 0.245, 0.08, 0.24, 0.08, gold);
    }
    label(bx - 0.9, 0.47, 1.23, 0.68, 0.13, "B1 USER", "#163c86");
    label(bx - 0.9, 0.47, -1.23, 0.68, 0.13, "RESET", "#18202e");
    label(bx - 0.1, 0.47, 1.28, 0.52, 0.13, "LD2", "#0b6957");
  } else {
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        box(bx + 0.83 + i * 0.184, 0.48, sign * 0.198, 0.095, 0.074, 0.234, steel);
        box(bx + 0.83 + i * 0.184, 0.505, sign * 0.198, 0.1, 0.107, 0.145, i % 2 ? rubber : 0xab835b);
      }
    }
    for (let i = -1; i <= 1; i++)
      cylinder(bx + 3.06, 0.475, i * 0.284, 0.087, 0.026, steel);
    label(bx - 1.746, 0.469, 0.416, 1.046, 0.123, "BOOTSEL");
    chip(bx, 0, 1.07, 1.07, 14, true);
    label(bx, 0.804, 0, 0.86, 0.19, "RP2040");
    chip(bx + 1.86, 0, 0.58, 0.53, 4);
    switchCap(bx - 1.8, 0, ivory);
    label(bx + 1.23, 0.46, 0.53, 1.22, 0.175, "PICO");
  }
  for (let i = 0; i < 15; i++) {
    const x = bx + (uno ? -2.25 : -1.12) + (i % 5) * 0.19,
      z = (uno ? 0.08 : -0.41) + Math.floor(i / 5) * 0.24;
    if (!uno && x > bx - 0.82) continue;
    box(x, 0.49, z, 0.095, 0.082, 0.183, steel);
    box(x, 0.5, z, 0.1, 0.094, 0.11, i % 3 ? rubber : 0xc99869);
  }
  const halo = surface(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "#fff");
    g.addColorStop(0.3, "#ffffff88");
    g.addColorStop(1, "#ffffff00");
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });
  function indicator(x, z, color, read) {
    box(x, 0.48, z, 0.308, 0.068, 0.179, steel);
    const light = mesh(
      new T.BoxGeometry(0.19, 0.09, 0.155),
      new T.MeshBasicMaterial(),
      x,
      0.54,
      z,
    );
    const flare = decal(x, 0.591, z, 0.76, 0.71, halo, 0.78);
    flare.material.color.setHex(color);
    flare.material.blending = T.AdditiveBlending;
    updates.push((s) => {
      flare.visible = Boolean(read(s));
      light.material.color.setHex(flare.visible ? color : 0x626f67);
    });
  }
  if (board.led != null)
    indicator(
      bx + (uno ? -1.18 : stm ? -0.1 : esp ? -2.47 : -2.35),
      uno ? -1.5 : stm ? 1.03 : esp ? -0.69 : -0.56,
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
  // Keep the base board available for inspection without rebuilding the scene.
  flushInstances();
  assembly = peripherals;
  function showCircuit(show) {
    if (peripherals.visible !== show) renderer.shadowMap.needsUpdate = true;
    peripherals.visible = show;
    canvas.dataset.view = show ? "circuit" : "board";
  }

  // Both display types need a full row, even if added before a smaller part.
  const display = (p) => p.type === "lcd" || p.type === "tft";
  const ordered = [...parts].sort((a, b) => Number(display(a)) - Number(display(b)));
  const count = ordered.length;
  const regular = ordered.filter((p) => !display(p)).length;
  const rows = Math.ceil(regular / 2) + (count - regular);
  const rowGap = rows >= 3 ? 2.43 : 3.04;
  // The strip fans one board return out to separate sockets. The auxiliary
  // input has its own positive rail and shares only the common ground.
  const logic = uno ? "5V" : "3V3";
  const feeds = ["GND", logic, "EXT 5V"].filter((pin) =>
    ordered.some((p) => wiring(board, p).some((t) => t.pin === pin)),
  );
  const railX = (pin) =>
    0.65 + (feeds.indexOf(pin) - (feeds.length - 1) / 2) * 0.277;
  const halfStrip = Math.max(1.52, (rows * rowGap) / 2 - 0.09);
  const framing = [];
  const loom = new Map();
  const pulsePaths = [];
  function jumper(a, b, color, kind, via, rise = 0.43) {
    const up = (p, h) => vec(p.x, p.y + h, p.z);
    for (const v of [a, b]) {
      box(v.x, v.y + 0.092, v.z, 0.15, 0.21, 0.15, ink);
      cylinder(v.x, v.y + 0.219, v.z, 0.064, 0.055, color);
    }
    const path = new T.CatmullRomCurve3([
      up(a, 0.2),
      up(a, rise),
      ...via,
      up(b, 0.45),
      up(b, 0.2),
    ]);
    framing.push(...via);
    if (kind === "signal" || kind === "power") {
      pulsePaths.push({ path, kind, color });
    }
    const geo = new T.TubeGeometry(
      path,
      via.length > 2 ? 56 : 36,
      0.043,
      9,
      false,
    );
    const rgb = new T.Color(color);
    const colors = new Float32Array(geo.attributes.position.count * 3);
    for (let k = 0; k < colors.length; k += 3) rgb.toArray(colors, k);
    geo.setAttribute("color", new T.BufferAttribute(colors, 3));
    if (!loom.has(kind)) loom.set(kind, []);
    loom.get(kind).push(geo);
  }
  if (feeds.length) {
    const rw = feeds.length * 0.277 + 0.09;
    shadow(0.65, 0, rw, halfStrip * 2);
    caseBox(0.65, 0.21, 0, rw, 0.38, halfStrip * 2, 0xf5f3ea, 0.045);
    for (const pin of feeds) {
      const x = railX(pin),
        g = pin === "GND",
        aux = pin === "EXT 5V";
      const color = g ? groundColor : supplyColor;
      box(
        x,
        0.414,
        0,
        0.19,
        0.02,
        halfStrip * 2 - 0.14,
        g ? 0x23364b : aux ? 0xbd3b27 : 0xe43545,
      );
      const mark = label(
        x,
        0.43,
        -halfStrip + 0.26,
        0.43,
        0.164,
        aux ? "EXT" : pin,
      );
      mark.rotation.order = "YXZ";
      mark.rotation.y = Math.PI / 2;
      for (let p = -halfStrip + 0.66; p < halfStrip - 0.46; p += 0.244) {
        box(x, 0.429, p, 0.099, 0.017, 0.105, 0x121823);
      }
      const end = vec(x, 0.48, halfStrip - 0.3);
      if (aux) {
        box(x, 0.55, end.z, 0.206, 0.21, 0.46, 0x16805e);
        for (const dz of [-0.1, 0.1]) {
          cylinder(x, 0.666, end.z + dz, 0.073, 0.046, steel);
          box(x, 0.691, end.z + dz, 0.12, 0.008, 0.017, ink);
          if (dz < 0) box(x, 0.691, end.z + dz, 0.017, 0.008, 0.12, ink);
        }
        // The second screw on the external supply returns to the common strip.
        const negative = vec(x, 0.58, end.z + 0.1);
        const shared = vec(railX("GND"), 0.46, halfStrip - 0.52);
        jumper(negative, shared, groundColor, "ground", [
          vec((x + shared.x) / 2, 1.185, halfStrip - 0.16),
        ]);
      } else {
        const from = sockets.get(pin);
        const sign = Math.sign(from.z);
        end.z = sign > 0 ? halfStrip - 0.26 : -halfStrip + 0.66;
        const lane = sign * (bd / 2 + (g ? 0.28 : 0.55));
        const h = uno || stm ? 1.82 : 1.36;
        jumper(from, end, color, g ? "ground" : "power", [
          vec(from.x + (x - from.x) * 0.26, h + 0.18, lane),
          vec(from.x + (x - from.x) * 0.78, h, lane),
          vec(x - 0.15, 1.22, (lane + end.z) * 0.5),
        ]);
      }
    }
  }
  function moduleFace(x, z, w, d, part, pins, tag) {
    shadow(x, z, w, d);
    const base = caseBox(
      x,
      0.187,
      z,
      w,
      0.19,
      d,
      part.type === "lcd" ? 0x0c624d : 0x0b5264,
      0.055,
    );
    base.receiveShadow = true;
    targets.set(part.id, { x, z, w, d });
    base.userData.part = part;
    pickable.push(base);
    const tex = surface(part.type === "lcd" ? 768 : 384, 320, (c) => {
      c.scale(c.canvas.width / w, 320 / d);
      c.translate(w / 2, d / 2);
      c.lineWidth = 0.017;
      c.strokeStyle = "#78c4c8";
      c.strokeRect(-w / 2 + 0.07, -d / 2 + 0.07, w - 0.14, d - 0.14);
      c.font = "bold .156px monospace";
      c.textAlign = "center";
      c.fillStyle = "#efffff";
      c.fillText(tag, 0, d / 2 - 0.16, w - 0.52);
      for (const [j, link] of pins.entries()) {
        const px = -w / 2 + 0.206,
          pz = (j - (pins.length - 1) / 2) * 0.286;
        c.strokeStyle = link.kind === "ground" ? "#08353e" : "#2f8790";
        c.lineWidth = 0.05;
        c.beginPath();
        c.moveTo(px, pz);
        c.lineTo(px + 0.52, pz);
        c.lineTo(px + 0.72, pz * 0.53);
        c.lineTo(0.13, pz * 0.53);
        c.stroke();
        c.fillStyle = "#fff";
        c.font = "bold .122px monospace";
        c.fillText(
          link.kind === "ground"
            ? "−"
            : link.kind === "power"
              ? "+"
              : link.terminal,
          px + 0.29,
          pz - 0.03,
          0.26,
        );
      }
    });
    decal(x, 0.287, z, w, d, tex);
    for (const side of [-1, 1])
      for (const end of [-1, 1]) {
        const sx = x + side * (w / 2 - 0.146),
          sz = z + end * (d / 2 - 0.146);
        cylinder(sx, 0.146, sz, 0.081, 0.292, gold);
        cylinder(sx, 0.297, sz, 0.087, 0.02, steel);
        cylinder(sx, 0.31, sz, 0.047, 0.01, ink);
      }
  }
  function resistor(x, z, kilo = false) {
    box(x, 0.335, z, 0.176, 0.08, 0.39, steel);
    box(x, 0.374, z, 0.18, 0.082, 0.269, 0x252733);
    const mark = label(x, 0.418, z, 0.208, 0.132, kilo ? "103" : "331");
    mark.rotation.order = "YXZ";
    mark.rotation.y = Math.PI / 2;
  }
  ordered.forEach((part, i) => {
    const wide = display(part) || (i === regular - 1 && regular % 2);
    const cx = wide ? 4.18 : i % 2 ? 5.63 : 2.78;
    const row = display(part)
      ? Math.ceil(regular / 2) + i - regular
      : Math.floor(i / 2);
    const z = (row - (rows - 1) / 2) * rowGap;
    const w = display(part) ? 5.16 : 2.54,
      d = rows >= 3 ? 2.04 : 2.31;
    const x = cx + 0.205,
      cz = z - 0.084;
    const links = wiring(board, part);
    const tag = links
      .filter((t) => t.kind === "signal")
      .map((t) => t.name)
      .join(" / ");
    moduleFace(cx, z, w, d, part, links, tag);
    links.forEach(({ pin, kind, color }, j) => {
      const side = i % 2 && !wide;
      const end = vec(
        cx - w / 2 + 0.206,
        0.476,
        z + (j - (links.length - 1) / 2) * 0.286,
      );
      box(end.x, 0.376, end.z, 0.214, 0.18, 0.278, ink);
      box(end.x, 0.471, end.z, 0.154, 0.012, 0.15, gold);
      const lane = z + (z <= 0 ? -1 : 1) * (d * 0.5 + 0.01 + (j - 1) * 0.098);
      const via = [];
      let from;
      if (kind === "signal") {
        from = sockets.get(pin);
        if (!from) return;
        const edge =
          Math.sign(from.z) * (bd / 2 + 0.31 + j * 0.16 + (i % 3) * 0.11);
        const level = (uno ? 1.84 : 1.52) + i * 0.065 + j * 0.103;
        const run = 0.07 - from.x;
        via.push(vec(from.x + run * 0.22, level, edge));
        if (run > 1.1) via.push(vec(0.07, level - 0.12, edge));
        if (!side)
          via.push(vec(1.09, 1.45 + j * 0.105, (edge + end.z * 2) / 3));
      } else {
        const tap = z + (side ? 0.37 : -0.1);
        from = vec(railX(pin), 0.46, tap);
        cylinder(from.x, 0.434, tap, 0.104, 0.045, gold);
        if (!side)
          via.push(
            vec((from.x + end.x) / 2, 1.07 + j * 0.107, (from.z + end.z) / 2),
          );
      }
      if (side)
        via.push(
          vec(1.41, 1.56 + j * 0.08, lane),
          vec(3.74, 1.39 + j * 0.08, lane),
        );
      jumper(from, end, color, kind, via);
    });
    if (["led", "rgb", "dht22", "ultrasonic"].includes(part.type)) {
      const n =
        part.type === "rgb"
          ? 3
          : part.type === "ultrasonic"
            ? uno
              ? 0
              : 2
            : 1;
      for (let k = 0; k < n; k++)
        resistor(
          x - (part.type === "ultrasonic" ? 0.94 : 0.691),
          cz + (k - (n - 1) / 2) * 0.424,
          part.type === "ultrasonic" || part.type === "dht22",
        );
    }
    const col = palette[part.color] || palette.red;
    const footprint = {
      lcd: [4, 1.4],
      servo: [1.63, 1.1],
      led: [0.95, 0.95],
      rgb: [0.95, 0.95],
      ultrasonic: [1.94, 1.24],
    }[part.type] || [1.4, 1.38];
    shadow(x, cz, ...footprint, 0.294);
    // Plated pads and solder fillets on the carrier.
    for (let k = 0; k < 3; k++) {
      const px = cx + w / 2 - 0.162,
        pz = cz + 0.19 * (k - 1);
      cylinder(px, 0.295, pz, 0.052, 0.015, gold);
      cylinder(px, 0.308, pz, 0.026, 0.013, ink);
    }
    if (part.type === "button") {
      for (const side of [-1, 1])
        for (const row of [-1, 1]) {
          box(
            x + side * 0.65,
            0.32,
            cz + row * 0.38,
            0.273,
            0.063,
            0.122,
            steel,
          );
          box(
            x + side * 0.61,
            0.391,
            cz + row * 0.38,
            0.08,
            0.169,
            0.122,
            steel,
          );
        }
      cylinder(x, 0.774, cz, 0.514, 0.065, 0x89919a);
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
      for (const offset of part.type === "rgb"
        ? [-0.278, -0.092, 0.092, 0.278]
        : [-0.14, 0.14]) {
        cylinder(x + offset, 0.326, cz, 0.078, 0.067, steel);
        cylinder(x + offset, 0.676, cz, 0.032, 0.746, steel);
        box(
          x + offset,
          1.009,
          cz,
          0.143,
          0.23,
          0.171,
          offset > 0 ? steel : gold,
        );
      }
      const mat = paint(col);
      mat.transparent = true;
      mat.opacity = 0.82;
      mat.shininess = 64;
      mat.specular.setHex(0xf5f8ff);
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
        if (rgb && power) mat.color.setRGB(...rgb);
        else if (rgb) mat.color.setHex(0xe0edf2);
        else mat.color.setHex(col);
        glow.material.color.copy(mat.color);
        glow.material.opacity = power * 0.85;
        mat.emissive.copy(mat.color).multiplyScalar(power * 1.5);
        mat.color.multiplyScalar(
          (rgb?.length && !power ? 0.71 : 0.4) + 0.36 * power,
        );
      });
    } else if (part.type === "pot") {
      for (let n = -1; n <= 1; n++) {
        box(x + 0.68, 0.37, cz + n * 0.29, 0.297, 0.14, 0.12, steel);
      }
      for (let n = 0; n < 32; n++) {
        const t = (n * Math.PI) / 16;
        cylinder(
          x + 0.552 * Math.cos(t),
          0.981,
          cz + 0.552 * Math.sin(t),
          0.034,
          0.462,
          0x475467,
        );
      }
      for (let n = -5; n <= 5; n++) {
        const t = n * 0.471;
        cylinder(
          x + 0.766 * Math.sin(t),
          0.305,
          cz - 0.766 * Math.cos(t),
          n % 5 ? 0.022 : 0.045,
          0.018,
          ivory,
        );
      }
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
      for (const side of [-1, 1]) {
        cylinder(x + 0.862 * side, 1.198, cz, 0.082, 0.021, 0x082153);
        for (const end of [-1, 1])
          cylinder(
            x + 0.632 * side,
            1.346,
            cz + end * 0.381,
            0.048,
            0.03,
            steel,
          );
      }
      box(x, 0.54, cz, 1.554, 0.048, 1.022, 0x013886);
      box(x, 1.256, cz, 1.545, 0.03, 1.025, 0x1d4093);
      label(x - 0.598, 1.351, cz, 0.69, 0.151, "SG90").rotateZ(Math.PI / 2);
      for (let j = 0; j < 3; j++)
        box(
          x - 0.865,
          0.429,
          cz + (j - 1) * 0.093,
          0.28,
          0.087,
          0.086,
          [0xffab15, 0xde3435, 0x563124][j],
        );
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
      for (let k = 0; k < 16; k++) {
        cylinder(x - 1.66 + k * 0.194, 0.572, cz - 0.654, 0.047, 0.035, steel);
        cylinder(x - 1.66 + k * 0.194, 0.593, cz - 0.654, 0.022, 0.016, ink);
      }
      for (const side of [-1, 1])
        for (const end of [-1, 1])
          cylinder(
            x + 1.932 * side,
            0.58,
            cz + end * 0.601,
            0.053,
            0.038,
            gold,
          );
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
        c.fillStyle = "#06183f33";
        for (let i = 0; i < 16; i++)
          for (let j = 0; j < 2; j++)
            c.fillRect(12 + i * 30.4, 10 + j * 62, 28, 55);
        c.font = "bold 50px monospace";
        c.fillStyle = "#ccfffc";
        rows
          .slice(0, 2)
          .forEach((line, i) => c.fillText(line, 12, 56 + i * 62, 488));
        map.needsUpdate = true;
      });
    } else if (part.type === "buzzer") {
      cylinder(x, 0.388, cz, 0.708, 0.148, 0x101521);
      cylinder(x, 1.154, cz, 0.644, 0.073, 0x151d27);
      label(x + 0.38, 1.207, cz, 0.162, 0.17, "+");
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
      label(x, 0.534, cz + 0.525, 0.791, 0.17, "HC-SR04");
      caseBox(x + 0.046, 0.45, cz, 1.73, 0.15, 1.31, 0x125bcc);
      for (const side of [-1, 1]) {
        cylinder(x + side * 0.45, 0.872, cz, 0.395, 0.72, steel);
        cylinder(x + side * 0.45, 1.207, cz, 0.413, 0.056, 0xeff3fa);
        label(
          x + side * 0.59,
          0.534,
          cz + 0.525,
          0.128,
          0.154,
          side === 1 ? "R" : "T",
        );
        for (let j = -3; j <= 3; j++) {
          const len = 2 * Math.sqrt(0.29 ** 2 - (j * 0.078) ** 2);
          box(
            x + side * 0.45 + j * 0.078,
            1.285,
            cz,
            0.016,
            0.012,
            len,
            0x93a0ae,
          );
          box(
            x + side * 0.45,
            1.285,
            cz + j * 0.078,
            len,
            0.012,
            0.016,
            0x93a0ae,
          );
        }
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
      for (let k = 0; k < 20; k++) {
        const a = (k * Math.PI) / 10;
        cylinder(
          x + 0.589 * Math.cos(a),
          0.647,
          cz + 0.589 * Math.sin(a),
          0.026,
          0.025,
          gold,
        );
      }
      label(x, 0.829, cz, 0.444, 0.14, "TOUCH", "#462c13");
      updates.push((s) =>
        pad.material.color.setHex(s.touch[part.pin] < 35 ? 0x16ff98 : gold),
      );
    } else if (part.type === "dht22") {
      for (let k = 0; k < 4; k++)
        box(
          x + (k - 1.5) * 0.246,
          0.343,
          cz + 0.67,
          0.074,
          0.089,
          0.291,
          steel,
        );
      caseBox(x, 0.72, cz, 1.106, 0.79, 1.34, 0xe4f2fc);
      for (let side of [-1, 1])
        for (let j = 0; j < 5; j++)
          box(
            x + side * 0.554,
            0.71,
            cz - 0.394 + j * 0.194,
            0.01,
            0.45,
            0.078,
            0x233349,
          );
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
    } else if (part.type === "tft") {
      caseBox(x, 0.44, cz, 4.1, 0.24, 1.5, 0xb91c1c);
      caseBox(x, 0.62, cz, 3.65, 0.2, 1.32, ink);
      const screen = decal(x, 0.728, cz, 3.35, 1.08, surface(320, 200, () => {}));
      let prevTft = "";
      updates.push((s) => {
        const tft = s.tft || { bg: "#081226", ops: [{ k: "text", x: 16, y: 40, t: "ILI9341 TFT SPI" }] };
        const key = tft.bg + JSON.stringify(tft.ops);
        if (key === prevTft) return;
        prevTft = key;
        const map = screen.material.map, c = map.image.getContext("2d");
        c.fillStyle = tft.bg;
        c.fillRect(0, 0, 320, 200);
        for (const op of tft.ops) {
          if (op.k === "rect") {
            c.fillStyle = op.c;
            c.fillRect(op.x, op.y * 0.83, op.w, op.h * 0.83);
          } else {
            c.fillStyle = "#f8fafc";
            c.font = "bold 20px monospace";
            c.fillText(op.t, op.x, op.y * 0.83 + 18, 290);
          }
        }
        map.needsUpdate = true;
      });
    } else if (part.type === "oled") {
      caseBox(x, 0.42, cz, 1.9, 0.2, 1.25, 0x1e3a8a);
      const screen = decal(x, 0.535, cz, 1.65, 0.92, surface(256, 128, () => {}));
      let prevOled = "";
      updates.push((s) => {
        const lines = s.oled?.lines || ["SSD1306 I2C", "128x64 READY"];
        const key = lines.join("\n");
        if (key === prevOled) return;
        prevOled = key;
        const map = screen.material.map, c = map.image.getContext("2d");
        c.fillStyle = "#040b18";
        c.fillRect(0, 0, 256, 128);
        c.fillStyle = "#facc15";
        c.font = "bold 22px monospace";
        if (lines[0]) c.fillText(lines[0], 10, 26, 236);
        c.fillStyle = "#38bdf8";
        lines.slice(1, 5).forEach((ln, idx) => c.fillText(ln, 10, 52 + idx * 22, 236));
        map.needsUpdate = true;
      });
    } else if (part.type === "bme280") {
      caseBox(x, 0.41, cz, 1.15, 0.16, 1.1, 0x6d28d9);
      caseBox(x, 0.55, cz, 0.45, 0.14, 0.45, steel);
      label(x, 0.50, cz + 0.36, 0.72, 0.14, "BME280");
    } else if (part.type === "pir") {
      caseBox(x, 0.42, cz, 1.45, 0.2, 1.35, 0x0f766e);
      mesh(new T.SphereGeometry(0.55, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), paint(0xf8fafc), x, 0.52, cz);
      const indicator = mesh(new T.SphereGeometry(0.08, 12, 12), paint(0x334155), x + 0.5, 0.56, cz + 0.45);
      updates.push((s) => indicator.material.color.setHex((s.pins?.[part.pin]?.digital ?? 0) === 1 ? 0xef4444 : 0x334155));
    } else if (part.type === "relay") {
      caseBox(x, 0.41, cz, 1.6, 0.16, 1.25, 0x1e293b);
      caseBox(x, 0.78, cz, 1.15, 0.65, 0.85, 0x2563eb);
      const led = mesh(new T.SphereGeometry(0.075, 12, 12), paint(0x1f2937), x - 0.52, 0.54, cz + 0.48);
      updates.push((s) => led.material.color.setHex((s.pins?.[part.pin]?.digital ?? 0) === 1 ? 0x22c55e : 0x1f2937));
    } else if (part.type === "ldr") {
      caseBox(x, 0.42, cz, 1.2, 0.16, 0.9, 0x334155);
      cylinder(x, 0.62, cz, 0.34, 0.18, 0xd97706);
      label(x, 0.72, cz, 0.38, 0.12, "LDR", "#451a03");
    } else if (part.type === "neopixel") {
      caseBox(x, 0.42, cz, 2.2, 0.18, 0.52, 0x0f172a);
      const leds = Array.from({ length: 8 }, (_, k) =>
        mesh(new T.BoxGeometry(0.18, 0.1, 0.18), paint(0x1e293b), x - 0.84 + k * 0.24, 0.54, cz),
      );
      updates.push((s) => {
        const px = s.neopixels;
        leds.forEach((m, k) => {
          const [r, g, b] = px?.[k] || [20, 30, 50];
          m.material.color.setRGB(r / 255, g / 255, b / 255);
        });
      });
    } else if (part.type === "max7219") {
      caseBox(x, 0.46, cz, 1.55, 0.28, 1.55, 0x09090b);
      const dots = [];
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          dots.push(
            mesh(
              new T.CylinderGeometry(0.055, 0.055, 0.04, 10),
              paint(0x27272a),
              x - 0.56 + c * 0.16,
              0.62,
              cz - 0.56 + r * 0.16,
            ),
          );
        }
      }
      updates.push((s) => {
        const rows = s.matrix || [];
        for (let r = 0; r < 8; r++) {
          const byte = rows[r] || 0;
          for (let c = 0; c < 8; c++) {
            dots[r * 8 + c].material.color.setHex(((byte >> (7 - c)) & 1) ? 0xef4444 : 0x27272a);
          }
        }
      });
    }
  });
  // Merge the jacket geometry by circuit family, so tracing any rail costs one draw.
  for (const [kind, pieces] of loom) {
    // The Pi's glossy insulation uses Phong on both GPU and software GL.
    // Adding clearcoat to this material would invalidate the fallback shader.
    const material = piMaterial(0xffffff, 0, 0.28, { vertexColors: true });
    const cable = mesh(mergeGeometries(pieces), material, 0, 0, 0, cables);
    cable.name = kind;
    pieces.forEach((g) => g.dispose());
  }
  loom.clear();
  // Instanced animated energy beads showing signal/power flow along wires
  const pulseCount = pulsePaths.length * 2;
  let pulseMesh = null;
  const _pulseMat = new T.Matrix4();
  const _pulsePos = new T.Vector3();
  const _pulseColor = new T.Color();
  if (pulseCount > 0) {
    pulseMesh = new T.InstancedMesh(
      new T.SphereGeometry(0.068, 10, 8),
      new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 }),
      pulseCount,
    );
    pulsePaths.forEach((item, i) => {
      const c = item.kind === "power" ? 0xff7b72 : 0x58f7dc;
      _pulseColor.setHex(c);
      pulseMesh.setColorAt(i * 2, _pulseColor);
      pulseMesh.setColorAt(i * 2 + 1, _pulseColor);
    });
    if (pulseMesh.instanceColor) pulseMesh.instanceColor.needsUpdate = true;
    pulseMesh.frustumCulled = false;
    pulseMesh.visible = false;
    peripherals.add(pulseMesh);
  }
  let flowEnabled = true;
  let flowPhase = 0;
  let simRunning = false;
  let traceFilter = "all";
  let lastFlowTick = 0;
  function updatePulses(now) {
    if (!pulseMesh) return;
    const active = flowEnabled && simRunning && peripherals.visible && cables.visible && !reduced.matches;
    pulseMesh.visible = active;
    if (!active) return;
    const dt = Math.min(0.08, Math.max(0.008, (now - (lastFlowTick || now - 16)) * 0.001));
    lastFlowTick = now;
    flowPhase = (flowPhase + dt * 0.55) % 1;
    pulsePaths.forEach((item, i) => {
      const show = traceFilter === "all" || traceFilter === item.kind;
      for (let b = 0; b < 2; b++) {
        if (!show) {
          _pulseMat.makeScale(0, 0, 0);
        } else {
          const u = (flowPhase + b * 0.5 + i * 0.13) % 1;
          item.path.getPointAt(u, _pulsePos);
          _pulseMat.makeTranslation(_pulsePos.x, _pulsePos.y, _pulsePos.z);
        }
        pulseMesh.setMatrixAt(i * 2 + b, _pulseMat);
      }
    });
    pulseMesh.instanceMatrix.needsUpdate = true;
  }
  flushInstances();
  const selection = decal(
    0,
    0.064,
    0,
    1,
    1,
    surface(256, 256, (c) => {
      c.strokeStyle = "#036bff";
      c.lineWidth = 6;
      c.beginPath();
      c.roundRect(4, 4, 248, 248, 16);
      c.stroke();
    }),
  );
  selection.visible = false;
  let visible = false,
    raf = 0,
    disposed = false,
    previousState;
  const warmup = shaderWarmup(renderer);
  const gl = renderer.getContext();
  const frames = [];
  let firstFrame = true;
  // Shed expensive floor shadows and pixels only during sustained slow drags.
  // Keep the CSS size fixed so raycasting and touch coordinates do not move.
  let orbiting = false, lastDraw = 0, lateFrames = 0;
  function beginOrbit() {
    cancelFlight();
    preset = null;
    orbiting = true;
    lastDraw = lateFrames = 0;
  }
  function endOrbit() {
    orbiting = false;
    if (!floor.visible) {
      floor.visible = true;
      resize();
    }
    lateFrames = 0;
  }
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let flight = null;

  // Project the world axes through the same camera that renders the circuit.
  const axes = canvas.parentElement.querySelectorAll(".benchAxes g");
  const lastOrientation = new T.Quaternion();
  function orientAxes() {
    if (lastOrientation.equals(camera.quaternion)) return;
    lastOrientation.copy(camera.quaternion);
    const view = camera.matrixWorldInverse.elements;
    axes.forEach((group, i) => {
      const x = view[i * 4], y = -view[i * 4 + 1];
      const [line, tip, label] = group.children;
      const radius = Math.hypot(x, y);
      group.style.visibility = radius < 0.15 ? "hidden" : "visible";
      const textRadius = 24 + 10 / Math.max(radius, 0.15);
      line.setAttribute("x2", x * 24);
      line.setAttribute("y2", y * 24);
      tip.setAttribute("cx", x * 24);
      tip.setAttribute("cy", y * 24);
      label.setAttribute("x", x * textRadius);
      label.setAttribute("y", y * textRadius + 4);
    });
  }

  function invalidate() {
    if (raf || disposed || !visible || document.hidden) return;
    raf = requestAnimationFrame((now) => {
      if (!visible || disposed || document.hidden) {
        raf = 0;
        return;
      }
      if (firstFrame) {
        firstFrame = false;
        warmup.start(scene, camera);
      }
      if (warmup.waiting()) {
        raf = 0;
        invalidate();
        return;
      }
      // Match the Pi's bounded GPU queue. Skip stale poses instead of letting
      // input latency accumulate while the previous frames are still in flight.
      while (frames.length) {
        if (gl.clientWaitSync(frames[0], 0, 0) === gl.TIMEOUT_EXPIRED) {
          if (frames.length >= (isSoftwareGl ? 1 : 2)) {
            raf = 0;
            invalidate();
            return;
          }
          break;
        }
        gl.deleteSync(frames.shift());
      }
      // OrbitControls emits change on update. Leave this frame marked as
      // pending until the pose has been applied, avoiding a second render.
      if (orbiting && floor.visible) {
        const delta = now - lastDraw;
        lateFrames = lastDraw && delta > 24 && delta < 160
          ? lateFrames + 1 : Math.max(0, lateFrames - 0.5);
        lastDraw = now;
        if (lateFrames >= 3) {
          floor.visible = false;
          renderer.setPixelRatio(Math.min(renderer.getPixelRatio(), 0.85));
        }
      }
      if (flight) advance(now);
      updatePulses(now);
      raf = 0;
      renderer.render(scene, camera);
      const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (fence) frames.push(fence);
      orientAxes();
      if (!canvas.dataset.ready) canvas.dataset.ready = "true";
      const draws = String(renderer.info.render.calls);
      if (canvas.dataset.draws !== draws) canvas.dataset.draws = draws;
      const animatingFlow = pulseMesh?.visible && !isSoftwareGl && !reduced.matches;
      if (flight || animatingFlow) invalidate();
    });
  }

  function setPose(target, offset, zoom) {
    controls.target.copy(target);
    camera.position.copy(target).add(offset);
    camera.zoom = zoom;
    controls.update();
    camera.updateProjectionMatrix();
    invalidate();
  }

  function advance(now) {
    const { start, from, to, a, b, zoom, endZoom } = flight;
    const progress = reduced.matches ? 1 : T.MathUtils.clamp((now - start) / 285, 0, 1);
    const t = 1 - (1 - progress) ** 3;
    const lerp = (x, y) => T.MathUtils.lerp(x, y, t);
    const offset = new T.Vector3().setFromSphericalCoords(
      lerp(a.radius, b.radius), lerp(a.phi, b.phi), lerp(a.theta, b.theta),
    );
    setPose(from.clone().lerp(to, t), offset, lerp(zoom, endZoom));
    if (progress === 1) flight = null;
  }

  function cancelFlight() {
    flight = null;
  }

  function travel(to, offset, endZoom) {
    const from = controls.target.clone();
    const current = camera.position.clone().sub(from);
    cancelFlight();
    if (reduced.matches || !visible || document.hidden ||
        (from.equals(to) && current.distanceToSquared(offset) < 0.0001 && camera.zoom === endZoom)) {
      setPose(to, offset, endZoom);
      return;
    }
    // Interpolate around the workbench, taking the shorter arc across ±π.
    const a = new T.Spherical().setFromVector3(current);
    const b = new T.Spherical().setFromVector3(offset);
    const angle = b.theta - a.theta;
    b.theta = a.theta + Math.atan2(Math.sin(angle), Math.cos(angle));
    flight = { start: performance.now(), from, to, a, b, zoom: camera.zoom, endZoom };
    invalidate();
  }

  // Fit the actual hardware and wire bends between the two floating toolbars.
  const bounds = (x, z, width, depth, height) => {
    for (const sx of [-1, 1])
      for (const sz of [-1, 1])
        for (const y of [0, height])
          framing.push(vec(x + sx * width / 2, y, z + sz * depth / 2));
  };
  const boardStart = framing.length;
  bounds(bx, 0, bw, bd, uno || stm ? 1.15 : 0.8);
  bounds(usb, uz, uno ? 1.34 : 0.98, uno ? 1.18 : 0.99, uno ? 1.45 : 0.84);
  const boardBounds = framing.slice(boardStart);
  for (const { x, z, w, d } of targets.values()) bounds(x, z, w, d, 1.36);
  if (feeds.length) bounds(0.65, 0, feeds.length * 0.277 + 0.09, halfStrip * 2, 0.5);
  const poses = {
    iso: vec(-0.64, 0.98, 1),
    board: vec(-0.36, 2.18, 1),
    top: vec(0, 1, 0.001),
    front: vec(0, 0.34, 1),
    side: vec(1, 0.39, 0.14),
  };
  let preset = "iso", fitDistance = 20;
  function frame(name, immediate = false) {
    preset = name;
    showCircuit(name !== "board");
    const dir = poses[name].clone().normalize();
    const right = vec(dir.z, 0, -dir.x).normalize();
    const up = dir.clone().cross(right);
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    const top = w <= 680 && !alone && peripherals.visible ? 96 : 54, bottom = 62;
    const usable = Math.max(0.45, 1 - (top + bottom) / h);
    const tan = Math.tan(T.MathUtils.degToRad(orbit.fov / 2));
    const flat = name === "top";
    // Perspective requires extra room for the corners closest to the lens.
    const fitAxis = (axis, slope) => {
      let lo = Infinity, hi = -Infinity;
      for (const point of name === "board" ? boardBounds : framing) {
        const margin = flat ? 0 : point.dot(dir) * slope;
        lo = Math.min(lo, point.dot(axis) - margin);
        hi = Math.max(hi, point.dot(axis) + margin);
      }
      return { center: (hi + lo) / 2, distance: (hi - lo) / (2 * slope) };
    };
    const x = fitAxis(right, tan * orbit.aspect * 0.94);
    const y = fitAxis(up, tan * usable);
    fitDistance = Math.max(x.distance, y.distance) * 1.025;
    const centerDepth = vec(name === "board" ? bx : 0, 0.64, 0).dot(dir);
    if (!flat) fitDistance -= centerDepth;
    const half = fitDistance * tan;
    const target = right.multiplyScalar(x.center).addScaledVector(dir, centerDepth)
      .addScaledVector(up, y.center + ((top - bottom) / h) * half);
    plan.top = half;
    plan.bottom = -half;
    plan.right = half * orbit.aspect;
    plan.left = -plan.right;
    plan.updateProjectionMatrix();
    const next = flat ? plan : orbit;
    if (camera !== next) {
      next.position.copy(camera.position);
      next.quaternion.copy(camera.quaternion);
      camera = controls.object = next;
    }
    controls.minDistance = Math.max(3, fitDistance / 4);
    controls.maxDistance = fitDistance * 2;
    const offset = dir.multiplyScalar(fitDistance);
    if (immediate) {
      cancelFlight();
      setPose(target, offset, 1);
    } else travel(target, offset, 1);
  }

  let previousSize = "";
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    if (previousSize !== w + "x" + h) {
      previousSize = w + "x" + h;
      orbit.aspect = w / h;
      orbit.updateProjectionMatrix();
      plan.right = plan.top * orbit.aspect;
      plan.left = -plan.right;
      plan.updateProjectionMatrix();
      if (preset) frame(preset, true);
    }
    const ratio = Math.min(
      devicePixelRatio,
      w < 550 ? 1.5 : 1.75,
      1450 / w,
      1050 / h,
    );
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
    if (
      canvas.width !== Math.floor(w * ratio) ||
      canvas.height !== Math.floor(h * ratio)
    )
      renderer.setSize(w, h, false);
    invalidate();
  }
  resize();
  const size = new ResizeObserver(resize);
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    invalidate();
  });
  size.observe(canvas);
  visibility.observe(canvas);
  controls.addEventListener("change", invalidate);
  controls.addEventListener("start", beginOrbit);
  controls.addEventListener("end", endOrbit);
  document.addEventListener("visibilitychange", invalidate);
  const ray = new T.Raycaster();
  let drag;
  function down(event) {
    cancelFlight();
    if (!peripherals.visible || !event.isPrimary || event.button !== 0) return;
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
  return {
    focus(id, fallback = "iso") {
      const hit = targets.get(id);
      selection.visible = !!hit;
      if (!hit) {
        frame(fallback);
        delete canvas.dataset.focus;
        return;
      }
      preset = null;
      showCircuit(true);
      canvas.dataset.focus = id;
      selection.scale.set(hit.w + 0.19, hit.d + 0.19, 1);
      selection.position.set(hit.x, 0.064, hit.z);
      const target = vec(hit.x, 0.72, hit.z);
      const height = Math.max(4.8, hit.w * 1.5 / orbit.aspect);
      const offset = vec(-5, 14.28, 11).normalize();
      const distance = height / (2 * Math.tan(T.MathUtils.degToRad(orbit.fov / 2)));
      if (camera === plan) travel(target, offset.multiplyScalar(fitDistance), Math.min(3.5, 2 * plan.top / height));
      else travel(target, offset.multiplyScalar(distance), 1);
    },
    night(active) {
      this.studioMode(active ? "dark" : "light");
    },
    studioMode(mode) {
      if (mode === "dark") {
        key.color.setHex(0xffe7c2);
        key.intensity = 2.0;
        rim.color.setHex(0x52e0ff);
        rim.intensity = 1.9;
        hemi.color.setHex(0xa8c5f0);
        hemi.groundColor.setHex(0x161d2e);
        hemi.intensity = 1.15;
        renderer.toneMappingExposure = 1.05;
      } else if (mode === "blueprint") {
        key.color.setHex(0xe8f4ff);
        key.intensity = 2.1;
        rim.color.setHex(0x38f2dc);
        rim.intensity = 1.85;
        hemi.color.setHex(0x9ed2ff);
        hemi.groundColor.setHex(0x102850);
        hemi.intensity = 1.35;
        renderer.toneMappingExposure = 1.1;
      } else {
        key.color.setHex(0xfff8ef);
        key.intensity = 2.05;
        rim.color.setHex(0xddeaff);
        rim.intensity = 0.65;
        hemi.color.setHex(0xf3f7ff);
        hemi.groundColor.setHex(0x8d765c);
        hemi.intensity = 1.18;
        renderer.toneMappingExposure = 1.04;
      }
      canvas.dataset.studio = mode;
      invalidate();
    },
    flow(on) {
      flowEnabled = !!on;
      if (pulseMesh) pulseMesh.visible = flowEnabled && simRunning && cables.visible;
      invalidate();
    },
    preset(name) {
      selection.visible = false;
      delete canvas.dataset.focus;
      frame(name);
    },
    zoom(factor) {
      cancelFlight();
      preset = null;
      if (camera === orbit) {
        const offset = camera.position.clone().sub(controls.target);
        offset.setLength(T.MathUtils.clamp(offset.length() / factor, controls.minDistance, controls.maxDistance));
        setPose(controls.target, offset, 1);
        return;
      }
      camera.zoom = T.MathUtils.clamp(
        camera.zoom * factor,
        controls.minZoom,
        controls.maxZoom,
      );
      camera.updateProjectionMatrix();
      invalidate();
    },
    wires(show, mode = "all") {
      if (traceFilter !== mode || cables.visible !== show) renderer.shadowMap.needsUpdate = true;
      traceFilter = mode;
      cables.visible = show;
      for (const cable of cables.children)
        cable.visible = mode === "all" || mode === cable.name;
      canvas.dataset.trace = show ? mode : "off";
      invalidate();
    },
    update(s) {
      const wasRunning = simRunning;
      simRunning = !!s.running;
      const key = JSON.stringify([
        s.running,
        s.pins,
        s.servos,
        s.lcd,
        s.tft,
        s.oled,
        s.neopixels,
        s.matrix,
        s.analog,
        s.tone,
        s.touch,
        s.wifi,
        s.tx,
        s.rx,
      ]);
      if (previousState?.key === key && wasRunning === simRunning) return;
      previousState = { key, analog: s.analog };
      updates.forEach((fn) => fn(s));
      invalidate();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      size.disconnect();
      visibility.disconnect();
      controls.removeEventListener("start", beginOrbit);
      controls.removeEventListener("end", endOrbit);
      controls.removeEventListener("change", invalidate);
      controls.dispose();
      document.removeEventListener("visibilitychange", invalidate);
      for (const [name, fn] of Object.entries(events))
        canvas.removeEventListener(name, fn, true);
      for (const fence of frames) gl.deleteSync(fence);
      key.shadow.dispose();
      scene.traverse((m) => {
        m.geometry?.dispose();
        m.material?.map?.dispose();
        m.material?.dispose();
        if (m.isInstancedMesh) m.dispose();
      });
      renderer.renderLists.dispose();
      if (!shared) {
        renderer.dispose();
        renderer.forceContextLoss();
      }
    },
  };
}
