import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { detectSoftwareGl, studioEnvironment } from "./lighting.js";


// High-craft exploded silicon package with RoomEnvironment reflections,
// physical anodized heatspreader, iridescent die, and instanced SMD array.
export function mountChip(canvas) {
  const isSoftwareGl = detectSoftwareGl();
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: !isSoftwareGl,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-4, 4, 3, -3, 0.1, 50);
  camera.position.set(0, 8, 12);
  camera.lookAt(0, 0, 0);

  const environment = studioEnvironment(renderer);
  scene.environment = environment?.texture ?? null;

  const board = new T.Group(),
    carrier = new T.Group(),
    lid = new T.Group();
  board.add(carrier, lid);
  scene.add(board);

  // Balanced studio lighting with warm key / cool rim contrast
  scene.add(new T.HemisphereLight(0xe5f2ff, 0x2a3b68, 1.45));
  for (const [x, y, z, c, p] of [
    [4.5, 7.5, 2, 0xfff0d4, 2.5],
    [-4.5, 2.5, -5, 0x67e8f9, 3.8],
    [-3, 1.5, 5, 0x60a5fa, 1.45],
  ]) {
    const light = new T.DirectionalLight(c, p);
    light.position.set(x, y, z);
    scene.add(light);
  }

  const material = (color, metalness = 0.2, roughness = 0.34, clearcoat = 0.2) =>
    new T.MeshPhysicalMaterial({ color, metalness, roughness, clearcoat, clearcoatRoughness: 0.2 });

  const gold = material(0xf7b749, 0.92, 0.18, 0.35),
    navy = material(0x111a34, 0.18, 0.48, 0.12),
    silicon = new T.MeshPhysicalMaterial({
      color: 0x0f5ca8,
      metalness: 0.72,
      roughness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      iridescence: isSoftwareGl ? 0 : 0.65,
    }),
    silver = material(0xd2e1f5, 0.88, 0.18, 0.3),
    pcbMat = material(0x0b4f8c, 0.16, 0.3, 0.48),
    lidMat = material(0xf05318, 0.35, 0.22, 0.7),
    lidTopMat = material(0xff8438, 0.28, 0.24, 0.6);

  const box = (parent, w, h, d, mat, y, r = 0.04) => {
    const m = new T.Mesh(new RoundedBoxGeometry(w, h, d, 2, r), mat);
    m.position.y = y;
    parent.add(m);
    return m;
  };
  function batch(parent, geo, mat, poses) {
    const mesh = new T.InstancedMesh(geo, mat, poses.length);
    const stamp = new T.Object3D();
    poses.forEach(([x, y, z, a = 0], i) => {
      stamp.position.set(x, y, z);
      stamp.rotation.y = a;
      stamp.updateMatrix();
      mesh.setMatrixAt(i, stamp.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    parent.add(mesh);
  }

  const pins = [],
    pads = [],
    chips = [],
    bands = [],
    diodes = [];
  for (let side = 0; side < 4; side++) {
    const angle = (side * Math.PI) / 2;
    const along = (x, y, z) => [
      x * Math.cos(angle) + z * Math.sin(angle),
      y,
      z * Math.cos(angle) - x * Math.sin(angle),
      angle,
    ];
    for (let i = -6; i <= 6; i++) {
      pads.push(along(i * 0.214, 0.13, 1.68));
      pins.push(along(i * 0.214, -0.105, 1.59));
    }
    for (let i = -2; i <= 2; i++) {
      chips.push(along(i * 0.52, 0.19, 2.15));
      for (const offset of [-0.119, 0.119])
        bands.push(along(i * 0.52 + offset, 0.193, 2.15));
    }
    diodes.push(along(-1.73, 0.21, 2.15));
  }

  box(board, 5.22, 0.24, 5.22, pcbMat, 0, 0.1);
  box(board, 5.18, 0.045, 5.18, gold, -0.066, 0.021);
  batch(board, new T.BoxGeometry(0.115, 0.038, 0.55), gold, pads);
  batch(carrier, new T.BoxGeometry(0.097, 0.115, 0.426), gold, pins);
  batch(board, new T.BoxGeometry(0.31, 0.16, 0.205), navy, chips);
  batch(board, new T.BoxGeometry(0.069, 0.166, 0.213), silver, bands);
  batch(
    board,
    new T.BoxGeometry(0.21, 0.185, 0.18),
    new T.MeshStandardMaterial({
      color: 0x38f9d7,
      emissive: 0x16d8b8,
      emissiveIntensity: 1.35,
      roughness: 0.2,
    }),
    diodes,
  );

  // Subtle corner brass mounting standoffs
  const corners = [
    [-2.2, 0, -2.2],
    [2.2, 0, -2.2],
    [-2.2, 0, 2.2],
    [2.2, 0, 2.2],
  ];
  for (const [r, y, mat] of [
    [0.19, 0.145, gold],
    [0.115, 0.167, navy],
  ])
    batch(
      board,
      new T.CylinderGeometry(r, r, 0.028, 24),
      mat,
      corners.map(([x, , z]) => [x, y, z]),
    );

  box(carrier, 3.08, 0.29, 3.08, navy, 0, 0.085);
  box(carrier, 2.83, 0.037, 2.83, gold, 0.15, 0.018);
  box(carrier, 2.74, 0.056, 2.74, silicon, 0.179, 0.02);
  box(lid, 2.66, 0.25, 2.66, lidMat, 0, 0.11);
  box(lid, 2.54, 0.05, 2.54, lidTopMat, 0.114, 0.023);

  function paint(parent, size, y, draw) {
    const source = document.createElement("canvas");
    source.width = source.height = 768;
    const ctx = source.getContext("2d");
    draw(ctx);
    const map = new T.CanvasTexture(source);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    const m = new T.Mesh(
      new T.PlaneGeometry(size, size),
      new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    );
    m.position.y = y;
    m.rotation.x = -Math.PI / 2;
    parent.add(m);
  }
  paint(board, 5.08, 0.122, (c) => {
    c.fillStyle = "#0e3a7e";
    c.fillRect(0, 0, 768, 768);
    c.translate(384, 384);
    for (let s = 0; s < 4; s++) {
      c.rotate(Math.PI / 2);
      for (let i = -6; i <= 6; i++) {
        const x = i * 31.5;
        c.strokeStyle = i % 3 ? "#38a3dc" : "#50f7dc";
        c.lineWidth = 3.5;
        c.beginPath();
        c.moveTo(x, 255);
        c.lineTo(x, 288);
        c.lineTo(x + 13, 301);
        c.lineTo(x + 13, 365);
        c.stroke();
        c.fillStyle = "#ffd373";
        c.beginPath();
        c.arc(x + 13, 365, 4.5, 0, Math.PI * 2);
        c.fill();
      }
    }
  });
  paint(carrier, 2.61, 0.21, (c) => {
    c.fillStyle = "#09183a";
    c.fillRect(0, 0, 768, 768);
    for (let x = 0; x < 6; x++)
      for (let z = 0; z < 6; z++) {
        c.fillStyle = ["#1d7de0", "#68cdfa", "#2a4eb5", "#2be8cc"][
          (x + z * z) % 4
        ];
        c.fillRect(14 + x * 125, 14 + z * 125, 112, 112);
        c.fillStyle = "#10285a";
        for (let j = 0; j < 9; j++)
          c.fillRect(21 + x * 125, 24 + z * 125 + j * 11, 88, 3);
      }
  });
  paint(lid, 2.45, 0.142, (c) => {
    c.fillStyle = "#4d1712";
    c.textAlign = "center";
    c.font = "bold 124px system-ui";
    c.fillText("Codnivo", 384, 435);
    c.font = "bold 44px monospace";
    c.fillText("INDUSTRY  LAB", 384, 526);
    c.font = "bold 132px monospace";
    c.fillText("</>", 384, 265);
    c.beginPath();
    c.arc(64, 704, 18, 0, Math.PI * 2);
    c.fill();
  });

  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let yaw = -0.57,
    pitch = 0,
    gap = 1,
    target = 1,
    raf = 0,
    last = 0,
    visible = false;

  function schedule() {
    if (visible && !document.hidden && !raf) raf = requestAnimationFrame(frame);
  }
  function frame(t) {
    raf = 0;
    if (!visible || document.hidden) return;
    const dt = Math.min(55, Math.max(1, t - (last || t - 16)));
    last = t;
    const delta = target - gap;
    gap = reduce.matches || isSoftwareGl ? target : gap + delta * (1 - Math.exp(-dt / 115));
    const lerp = isSoftwareGl ? 1 : 0.24;
    board.rotation.y += (yaw - board.rotation.y) * lerp;
    board.rotation.x += (pitch - board.rotation.x) * lerp;
    board.position.y = -0.32 - 0.51 * gap;
    carrier.position.y = 0.292 + 0.72 * gap;
    lid.position.y = 0.634 + 1.74 * gap;
    renderer.render(scene, camera);
    canvas.dataset.drawn = "true";
    if (
      !isSoftwareGl &&
      Math.abs(target - gap) +
        Math.abs(yaw - board.rotation.y) +
        Math.abs(pitch - board.rotation.x) >
        0.002
    )
      schedule();
  }
  function size() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    const half = Math.max(3.3, (3.97 * h) / w);
    camera.left = (-half * w) / h;
    camera.right = -camera.left;
    camera.top = half;
    camera.bottom = -half;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(2, devicePixelRatio, 1080 / w),
    );
    renderer.setSize(w, h, false);
    schedule();
  }
  function move(e) {
    if (reduce.matches || e.pointerType === "touch") return;
    const b = canvas.getBoundingClientRect();
    yaw = -0.57 + ((e.clientX - b.left - b.width / 2) / b.width) * 0.86;
    pitch = ((e.clientY - b.top - b.height / 2) / b.height) * 0.36;
    schedule();
  }
  function leave() {
    yaw = -0.57;
    pitch = 0;
    schedule();
  }
  board.rotation.y = yaw;
  const host = canvas.parentElement || canvas;
  const bounds = new ResizeObserver(size);
  const observer = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    schedule();
  });
  bounds.observe(host);
  observer.observe(host);
  visible = true;
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerleave", leave);
  document.addEventListener("visibilitychange", schedule);
  size();

  return {
    expand(on) {
      target = Number(on);
      schedule();
    },
    dispose() {
      cancelAnimationFrame(raf);
      bounds.disconnect();
      observer.disconnect();
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerleave", leave);
      document.removeEventListener("visibilitychange", schedule);
      environment?.dispose();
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
