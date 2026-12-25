import * as T from "three";
import { box, cyl, mat, mesh, tube, texture } from "./geometry";
import { SCREEN_W, SCREEN_H, renderPiScreen } from "./piScreen";

export const DESK_Y = -4.1;
export const MONITOR_POS = [-18, DESK_Y, -108];
export const MONITOR_ROT_Y = 0.24;
export const MONITOR_TILT = -0.1;
export const SCREEN_WORLD_W = 160;
export const SCREEN_WORLD_H = (SCREEN_WORLD_W * SCREEN_H) / SCREEN_W; // ~93.75
export const SCREEN_CENTER_Y = 74;

function oakTexture() {
  return texture(
    256,
    256,
    (c) => {
      c.fillStyle = "#c8a986";
      c.fillRect(0, 0, 256, 256);
      let s = 41;
      const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      // Subtle horizontal plank tones and wood grain streaks
      for (let p = 0; p < 6; p++) {
        const y0 = p * (256 / 6);
        const h = 256 / 6;
        const delta = Math.round((rnd() - 0.5) * 18);
        c.fillStyle = `rgb(${198 + delta}, ${166 + delta}, ${130 + delta})`;
        c.fillRect(0, y0, 256, h);
        c.fillStyle = "rgba(86, 56, 30, 0.16)";
        c.fillRect(0, y0, 256, 1.1);
      }
      for (let i = 0; i < 420; i++) {
        const y = rnd() * 256;
        const x = rnd() * 256;
        const w = 18 + rnd() * 90;
        const alpha = 0.03 + rnd() * 0.07;
        c.fillStyle = i % 2 === 0 ? `rgba(110, 74, 42, ${alpha})` : `rgba(242, 222, 192, ${alpha * 0.8})`;
        c.fillRect(x, y, w, 0.8 + rnd() * 1.1);
      }
    },
    3,
  );
}

function esdMatTexture() {
  return texture(
    320,
    236,
    (c) => {
      // Matte slate-teal electronics cutting mat
      c.fillStyle = "#26333a";
      c.fillRect(0, 0, 320, 236);

      // Subtle anti-static micro-noise
      let s = 17;
      const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 900; i++) {
        c.fillStyle = i % 2 ? "rgba(255,255,255,0.015)" : "rgba(0,0,0,0.025)";
        c.fillRect(rnd() * 320, rnd() * 236, 1.2, 1.2);
      }

      // Outer border
      c.strokeStyle = "rgba(182, 210, 218, 0.34)";
      c.lineWidth = 0.8;
      c.strokeRect(10, 10, 300, 216);

      // 10 mm metric grid
      c.strokeStyle = "rgba(182, 210, 218, 0.12)";
      c.lineWidth = 0.35;
      for (let x = 10; x <= 310; x += 10) {
        c.beginPath();
        c.moveTo(x, 10);
        c.lineTo(x, 226);
        c.stroke();
      }
      for (let y = 10; y <= 226; y += 10) {
        c.beginPath();
        c.moveTo(10, y);
        c.lineTo(310, y);
        c.stroke();
      }

      // 50 mm major lines
      c.strokeStyle = "rgba(182, 210, 218, 0.25)";
      c.lineWidth = 0.55;
      for (let x = 10; x <= 310; x += 50) {
        c.beginPath();
        c.moveTo(x, 10);
        c.lineTo(x, 226);
        c.stroke();
      }
      for (let y = 10; y <= 226; y += 50) {
        c.beginPath();
        c.moveTo(10, y);
        c.lineTo(310, y);
        c.stroke();
      }

      // Ruler numbers
      c.fillStyle = "rgba(202, 224, 232, 0.42)";
      c.font = "600 3.4px monospace";
      c.textAlign = "center";
      for (let i = 0; i <= 30; i += 5) {
        c.fillText(String(i), 10 + i * 10, 221.5);
        c.fillText(String(i), 10 + i * 10, 15.5);
      }
      c.textAlign = "left";
      for (let i = 0; i <= 20; i += 5) {
        c.fillText(String(i), 12.2, 216 - i * 10);
      }

      // Subtle corner markings
      c.fillStyle = "rgba(202, 224, 232, 0.36)";
      c.font = "bold 4.2px Arial";
      c.fillText("CODNIVO LAB · ESD WORKBENCH MAT", 206, 214);
      c.font = "400 2.8px monospace";
      c.fillText("ANTI-STATIC · 320 × 236 MM", 206, 219);
    },
    4,
  );
}

export function buildWorkbenchEnvironment() {
  const g = new T.Group();
  const woodMap = oakTexture();
  woodMap.wrapS = woodMap.wrapT = T.RepeatWrapping;
  woodMap.repeat.set(3.5, 3.5);

  // Large natural oak desk surface
  const desk = new T.Mesh(
    new T.PlaneGeometry(1400, 1200),
    mat(0xffffff, 0.02, 0.72, { map: woodMap }),
  );
  desk.rotation.x = -Math.PI / 2;
  desk.position.set(0, DESK_Y - 0.85, -80);
  desk.receiveShadow = true;
  g.add(desk);

  // Subtle back wall studio panel so low horizon looks like a real room desk
  const wall = new T.Mesh(
    new T.PlaneGeometry(1400, 420),
    mat(0xe7edf4, 0, 0.94),
  );
  wall.position.set(0, DESK_Y + 208, -330);
  wall.receiveShadow = true;
  g.add(wall);

  // Baseboard trim
  const trim = new T.Mesh(
    new T.BoxGeometry(1400, 12, 3),
    mat(0xd2dae4, 0, 0.8),
  );
  trim.position.set(0, DESK_Y + 5.2, -328.5);
  g.add(trim);

  // Matte beveled ESD cutting mat resting cleanly on the oak desk
  const matEdge = box(g, mat(0x1b262c, 0, 0.85), -8, DESK_Y - 0.42, -38, 322, 0.84, 238, 0.4);
  matEdge.castShadow = true;
  matEdge.receiveShadow = true;
  const matTop = new T.Mesh(
    new T.PlaneGeometry(320, 236),
    mat(0xffffff, 0, 0.86, { map: esdMatTexture() }),
  );
  matTop.rotation.x = -Math.PI / 2;
  matTop.position.set(-8, DESK_Y + 0.015, -38);
  matTop.receiveShadow = true;
  g.add(matTop);

  // Small rubber organizer tray with subtle shadow on the far left of the mat (gives real scale)
  const trayMat = mat(0x1f252c, 0.05, 0.72);
  box(g, trayMat, -126, DESK_Y + 1.2, 22, 34, 2.4, 22, 0.8);
  box(g, mat(0x14181d, 0, 0.9), -126, DESK_Y + 2.1, 22, 29, 0.9, 17, 0.4);
  // Couple tiny spare colored LEDs inside the tray
  for (const [dx, c] of [
    [-7, 0xef4444],
    [0, 0xfbbf24],
    [7, 0x10b981],
  ]) {
    const led = cyl(g, mat(c, 0.1, 0.25), -126 + dx, DESK_Y + 3.1, 22, 1.8, 2.5, 16);
    led.rotation.z = Math.PI / 2;
  }

  return g;
}

export function buildMonitorAndCables() {
  const group = new T.Group();
  const standMetal = mat(0x262d36, 0.58, 0.36);
  const bezelDark = mat(0x151920, 0.18, 0.34);
  const trimAluminum = mat(0x647080, 0.75, 0.28);
  const cableMat = mat(0x171a21, 0.08, 0.62);
  const plugMat = mat(0x232833, 0.15, 0.45);
  const metalPlug = mat(0xb8bec6, 0.78, 0.28);

  // Monitor assembly root rotated toward the viewer
  const monitor = new T.Group();
  monitor.position.set(...MONITOR_POS);
  monitor.rotation.y = MONITOR_ROT_Y;
  group.add(monitor);

  // Weighted brushed-aluminum desk base
  box(monitor, standMetal, 0, 1.6, 0, 74, 3.2, 46, 1.4);
  box(monitor, trimAluminum, 0, 3.25, 0, 70, 0.25, 42, 0.8);

  // Vertical angled support column behind display
  const neck = box(monitor, standMetal, 0, 42, -11, 14, 82, 6, 1.8);
  neck.rotation.x = 0.09;
  box(monitor, trimAluminum, 0, 72, -6.5, 36, 22, 3, 1.2);

  // Tilted display head pivot
  const head = new T.Group();
  head.position.set(0, SCREEN_CENTER_Y - DESK_Y, 0);
  head.rotation.x = MONITOR_TILT;
  monitor.add(head);

  const bezelW = SCREEN_WORLD_W + 10;
  const bezelH = SCREEN_WORLD_H + 13;
  // Back shell & outer aluminum frame
  box(head, bezelDark, 0, 0, -4.6, bezelW, bezelH, 8.6, 2.2);
  box(head, trimAluminum, 0, 0, -0.35, bezelW + 0.6, bezelH + 0.6, 0.9, 2.0);
  // Front glass bezel face
  box(head, bezelDark, 0, 0, 0.15, bezelW - 0.6, bezelH - 0.6, 0.6, 1.6);

  // Subtle rear cooling vents and port bay
  for (let i = -4; i <= 4; i++) {
    box(head, mat(0x0b0e12, 0, 0.9), i * 8, 28, -9.0, 5, 0.9, 0.4);
  }
  // Tiny subtle Raspberry logo plaque on lower chin
  const chinText = new T.Mesh(
    new T.PlaneGeometry(34, 4.2),
    mat(0xffffff, 0, 0.4, {
      map: texture(
        170,
        22,
        (c) => {
          c.fillStyle = "rgba(0,0,0,0)";
          c.fillRect(0, 0, 170, 22);
          c.fillStyle = "#94a3b8";
          c.font = "600 10px Arial";
          c.textAlign = "center";
          c.textBaseline = "middle";
          c.fillText("RASPBERRY PI · HDMI", 85, 11);
        },
        2,
      ),
      transparent: true,
    }),
  );
  chinText.position.set(0, -bezelH / 2 + 3.4, 0.52);
  head.add(chinText);

  // Monitor power LED indicator (green when ON, amber when OFF)
  const powerLedMat = mat(0x22c55e, 0, 0.3, {
    emissive: 0x22c55e,
    emissiveIntensity: 1.6,
  });
  const powerLed = box(head, powerLedMat, bezelW / 2 - 12, -bezelH / 2 + 3.4, 0.55, 4.2, 1.4, 0.6, 0.2);

  // Live offscreen canvas -> CanvasTexture for the real Pi OS display
  const screenCanvas = document.createElement("canvas");
  screenCanvas.width = SCREEN_W;
  screenCanvas.height = SCREEN_H;
  const screenCtx = screenCanvas.getContext("2d");
  const screenTexture = new T.CanvasTexture(screenCanvas);
  screenTexture.colorSpace = T.SRGBColorSpace;
  screenTexture.anisotropy = 8;

  // Anti-glare matte IPS LCD panel so there is no specular hotspot glare dot.
  const screenMat = new T.MeshStandardMaterial({
    map: screenTexture,
    emissiveMap: screenTexture,
    emissive: new T.Color(0xffffff),
    emissiveIntensity: 0.85,
    roughness: 0.96,
    metalness: 0.0,
    envMapIntensity: 0.06,
  });
  const screenMesh = new T.Mesh(
    new T.PlaneGeometry(SCREEN_WORLD_W, SCREEN_WORLD_H),
    screenMat,
  );
  screenMesh.position.set(0, 1.5, 0.58);
  screenMesh.receiveShadow = false;
  screenMesh.castShadow = false;
  head.add(screenMesh);

  // Real physical micro-HDMI0 cable from Pi's HDMI0 port (-16.5, 1.605, 29.2) to monitor rear
  // Pi HDMI0 port plug
  box(group, metalPlug, -16.5, 1.6, 29.8, 6.2, 2.5, 2.2, 0.2);
  box(group, plugMat, -16.5, 1.6, 33.4, 8.6, 5.2, 6.4, 0.9);
  tube(
    group,
    cableMat,
    [
      [-16.5, 1.6, 36.2],
      [-16.5, -0.8, 45.5],
      [-32, -2.5, 48],
      [-58, -2.6, 26],
      [-76, -2.5, -18],
      [-74, -2.4, -68],
      [-54, 1.8, -108],
      [-36, 24, -120],
      [-26, 48, -118],
    ],
    1.15,
    60,
  );

  // Real USB-C power cable from Pi's PWR IN port (-31.3, 1.68, 29.2) exiting left edge
  box(group, metalPlug, -31.3, 1.68, 29.8, 7.6, 2.8, 2.4, 0.5);
  box(group, plugMat, -31.3, 1.68, 33.8, 9.8, 5.4, 7.2, 1.1);
  tube(
    group,
    cableMat,
    [
      [-31.3, 1.68, 37.2],
      [-32.5, -0.9, 49.5],
      [-48, -2.5, 58],
      [-82, -2.7, 56],
      [-126, -2.7, 68],
      [-172, -2.7, 74],
    ],
    1.22,
    40,
  );

  return {
    group,
    monitor,
    head,
    screenMesh,
    powerLed,
    getFocusCameraPose() {
      group.updateMatrixWorld(true);
      const center = new T.Vector3();
      screenMesh.getWorldPosition(center);
      const normal = new T.Vector3(0, 0, 1).applyQuaternion(
        screenMesh.getWorldQuaternion(new T.Quaternion()),
      );
      return {
        target: center,
        position: center.clone().addScaledVector(normal, 185),
      };
    },
    updateScreen(screenState) {
      renderPiScreen(screenCtx, screenState);
      screenTexture.needsUpdate = true;
      const on = !!screenState.power;
      const brightness = on ? 0.42 + ((screenState.brightness ?? 100) / 100) * 0.46 : 0.0;
      screenMat.emissiveIntensity = brightness;
      powerLedMat.color.setHex(on ? 0x22c55e : 0xf59e0b);
      powerLedMat.emissive.setHex(on ? 0x22c55e : 0xf59e0b);
      powerLedMat.emissiveIntensity = on ? 1.8 : 0.7;
    },
  };
}
