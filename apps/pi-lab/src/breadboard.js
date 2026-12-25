import * as T from "three";
import {
  V,
  batch,
  box,
  cyl,
  mat,
  mesh,
  print,
  tube,
  texture,
} from "./geometry";
import { colors, pins } from "./circuits";
import { headerPos } from "./board";

export const breadCenter = [13, -62];
const [bx, bz] = breadCenter;
const top = 5;
function breadArt(c) {
  c.fillStyle = "#cfd2d5";
  c.fillRect(0, 0, 60, 40);
  c.textAlign = "center";
  c.font = "bold 1.12px Arial";
  for (let col = 0; col <= 20; col++) {
    const x = 30 + (col - 10) * 2.54;
    c.fillStyle = "#627081";
    c.fillText(col + 1, x, 17.88);
    c.fillText(col + 1, x, 27.96);
    for (let row = 0; row < 11; row++) {
      const z =
        row === 0 ? 2.42 : row < 6 ? row * 2.54 + 5.56 : row * 2.54 + 8.1;
      const d = 1.54;
      c.fillStyle = "#969fa3";
      c.fillRect(x - d / 2, z - d / 2, d, d);
      c.fillStyle = "#63676a";
      c.fillRect(x - d / 2, z - d / 2, d, 0.32);
      c.fillStyle = "#32343b";
      c.fillRect(x - 0.424, z - 0.424, 0.848, 0.848);
      c.fillStyle = "#e4e6e6";
      c.fillRect(x - d / 2, z + 0.55, d, 0.25);
    }
  }
  for (const x of [1.68, 58.32]) {
    c.fillStyle = "#354765";
    for (let i = 0; i < 10; i++)
      c.fillText("JIHGFEDCBA"[i], x, 8.55 + i * 2.54 + (i >= 5 ? 2.54 : 0));
    c.fillStyle = "#487ac8";
    c.font = "bold 2.31px Arial";
    c.fillText("−", x, 3.22);
    c.font = "bold 1.12px Arial";
  }
  c.fillStyle = "#3473ce";
  c.fillRect(3.5, 4.25, 53, 0.31);
  c.fillStyle = "#b6bdc6";
  c.fillRect(0, 5.48, 60, 0.25);
  c.fillRect(0, 20.04, 60, 2.6);
  c.fillStyle = "#9199a4";
  c.fillRect(0, 20.04, 60, 0.52);
}

function addLed(g, x, z, color, silver) {
  const tint = new T.Color(colors[color]);
  const m = mat(tint.clone().multiplyScalar(0.8), 0.2, 0.21, {
    emissive: tint,
    emissiveIntensity: 0.08,
  });
  for (const shift of [0, -2.54])
    cyl(g, silver, x + shift, top + 2.26, z, 0.27, 4.63, 10);
  const center = x - 1.27;
  cyl(g, m, center, top + 4.1, z, 3.8, 1.05, 40);
  const body = cyl(g, m, center, top + 6.78, z, 3.32, 5.15, 40);
  mesh(
    g,
    new T.SphereGeometry(3.32, 40, 16, 0, 2 * Math.PI, 0, Math.PI / 2),
    m,
    center,
    top + 9.34,
    z,
  );
  const glowCanvas = texture(
    2,
    2,
    (c) => {
      const fill = c.createRadialGradient(1, 1, 0, 1, 1, 1);
      fill.addColorStop(0, "#ffffffff");
      fill.addColorStop(0.27, "#ffffff8c");
      fill.addColorStop(0.7, "#ffffff24");
      fill.addColorStop(1, "#ffffff00");
      c.fillStyle = fill;
      c.fillRect(0, 0, 2, 2);
    },
    64,
  );
  const glow = new T.Sprite(
    new T.SpriteMaterial({
      map: glowCanvas,
      transparent: true,
      color: tint,
      opacity: 0,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  glow.position.set(center, top + 8.58, z);
  glow.scale.set(23, 23, 1);
  // A small diffuser sits inside the dome. The wider halo is tinted by the LED.
  const core = new T.Sprite(
    new T.SpriteMaterial({
      map: glowCanvas,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      depthTest: false,
    }),
  );
  core.position.copy(glow.position);
  core.position.y += 1.1;
  core.scale.set(8.5, 8.5, 1);
  core.renderOrder = 1;
  // Real local light pool cast by the LED onto the breadboard and nearby wires.
  const pool = new T.PointLight(tint, 0, 42, 1.7);
  pool.position.set(center, top + 10.2, z);
  g.add(glow, core, pool);
  return {
    center: body.position.clone(),
    set(level) {
      m.emissiveIntensity = 0.015 + level * 1.35;
      m.emissive.copy(tint).lerp(new T.Color(0xffffff), level * 0.08);
      glow.material.opacity = level * 0.86;
      glow.visible = level > 0;
      core.material.opacity = level * 0.88;
      core.visible = level > 0;
      // Keep the light always visible so toggling LEDs never recompiles Three.js shaders.
      pool.intensity = level * 58;
    },
  };
}

function addButton(g, x, z, black, silver, blue) {
  box(g, black, x, top + 1.46, z, 8.4, 3, 8, 0.5);
  box(g, silver, x, top + 3.1, z, 8.24, 0.38, 7.82, 0.29);
  for (const dx of [-3.18, 3.18])
    for (const dz of [-2.9, 2.9])
      cyl(g, black, x + dx, top + 3.35, z + dz, 0.58, 0.37);
  const button = cyl(g, blue, x, top + 4.84, z, 2.74, 3.48, 36);
  button.userData.dynamic = true;
  return {
    center: button.position.clone(),
    set(held) {
      button.position.y = top + 4.84 - 1.11 * held;
    },
  };
}

export function buildCircuit(parts) {
  const group = new T.Group();
  const devices = [];
  if (!parts.length) return { group, devices };
  const plastic = mat(0xc6c9cd, 0, 0.76);
  const black = mat(0x1b2026, 0.04, 0.5);
  const silver = mat(0xb7bac0, 0.69, 0.32);
  const blue = mat(0x1372fa, 0.16, 0.32);
  const body = mat(0xb49564, 0.09, 0.51);
  const sleeves = [mat(0xf06819), mat(0x221c18), mat(0xbba049, 0.46)];
  box(group, plastic, bx, 0.58, bz, 60, 8.8, 40, 0.91);
  print(group, bx, top, bz, 59.88, 39.88, breadArt);
  for (let i = 0; i < 3; i++)
    box(
      group,
      plastic,
      bx + [-17, 0, 17][i],
      0.58,
      bz + 20.2,
      2,
      6.6,
      1.09,
      0.19,
    );
  const jumper = (physical, landingX, landingZ, h, m) => {
    const [x, z] = headerPos(physical);
    box(group, black, x, 8.04, z, 2.32, 10.75, 2.32, 0.23);
    box(group, black, landingX, top + 2.4, landingZ, 2.06, 4.68, 2.06, 0.18);
    const dz = landingZ - z,
      dx = landingX - x;
    return tube(
      group,
      m,
      [
        [x, 13.31, z],
        [x, 16.31, z - 1],
        [x + dx * 0.15, h - 1.48, z + dz * 0.29],
        [x + dx * 0.52, h, z + dz * 0.57],
        [landingX - dx * 0.12, h - 3, z + dz * 0.91],
        [landingX, 13.56, landingZ],
        [landingX, top + 4.3, landingZ],
      ],
      0.78,
      44,
    ).geometry.parameters.path;
  };
  jumper(6, bx - 25.4, bz - 17.58, 23, black);
  for (const [i, part] of parts.entries()) {
    const offset = Math.round(
      (i - (parts.length - 1) / 2) * (parts.length > 3 ? 4 : 6),
    );
    const x = bx + offset * 2.54;
    const z = bz - 9.36;
    const led = part.kind === "led";
    const wire = led ? mat(colors[part.color], 0.04, 0.37) : blue;
    if (led) {
      // The resistor straddles the center gap. The cathode goes to the blue rail.
      const rz = bz + 1.37;
      tube(
        group,
        silver,
        [
          [x, top, rz - 5.95],
          [x, top + 1.33, rz - 5.95],
          [x, top + 1.95, rz - 5.54],
          [x, top + 1.95, rz + 5.54],
          [x, top + 1.33, rz + 7.05],
          [x, top, rz + 7.05],
        ],
        0.209,
        24,
      );
      const resistor = (z, r, d, m) => {
        cyl(group, m, x, top + 1.95, rz + z, r, d).rotation.x = Math.PI / 2;
      };
      resistor(0, 1.04, 6.65, body);
      for (const dir of [-1, 1]) resistor(dir * 2.41, 1.19, 1.75, body);
      for (const [band, index] of [
        [-2.22, 0],
        [-0.74, 0],
        [0.64, 1],
        [2.46, 2],
      ])
        resistor(band, Math.abs(band) > 1 ? 1.21 : 1.065, 0.48, sleeves[index]);
      devices.push(addLed(group, x, z, part.color, silver));
    } else {
      tube(
        group,
        silver,
        [
          [x, top, z + 3],
          [x, top + 1, z + 5],
          [x, top + 1, bz + 6.32],
          [x, top, bz + 8.42],
        ],
        0.27,
      );
      devices.push(addButton(group, x - 1.27, z, black, silver, blue));
    }
    tube(
      group,
      black,
      [
        [x - 2.54, top, z - 2.54],
        [x - 2.54, top + 1.46, z - 3.33],
        [x - 2.54, top + 1.52, bz - 16.4],
        [x - 2.54, top, bz - 17.58],
      ],
      0.42,
      16,
    );
    devices.at(-1).wire = jumper(pins.indexOf(part.pin) + 1, x, bz + 13.5, 25.5 - i * 0.86, wire);
  }
  batch(group);
  return { group, devices };
}
