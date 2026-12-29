import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

// A small exploded package illustration. Repeated contacts share one draw.
export function mountChip(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "low-power",
  });
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-4, 4, 3, -3, 0.1, 50);
  camera.position.set(0, 8, 12);
  camera.lookAt(0, 0, 0);
  const board = new T.Group(),
    carrier = new T.Group(),
    lid = new T.Group();
  board.add(carrier, lid);
  scene.add(board);
  scene.add(new T.HemisphereLight(0xd9efff, 0x6c7ec7, 1.65));
  for (const [x, y, z, c, p] of [
    [4, 7, 1, 0xfff1da, 2.4],
    [-4, 2, -5, 0x87dfff, 3.6],
    [-3, 1, 5, 0x78aaff, 1.25],
  ]) {
    const light = new T.DirectionalLight(c, p);
    light.position.set(x, y, z);
    scene.add(light);
  }
  const material = (color, metalness = 0.2, roughness = 0.36) =>
    new T.MeshStandardMaterial({ color, metalness, roughness });
  const gold = material(0xffb13b, 0.54, 0.24),
    navy = material(0x101a39),
    silicon = material(0x126ab7),
    silver = material(0xbad8fc, 0.48, 0.23);
  const box = (parent, w, h, d, mat, y, r = 0.04) => {
    const m = new T.Mesh(new RoundedBoxGeometry(w, h, d, 2, r), mat);
    m.position.y = y;
    parent.add(m);
    return m;
  };
  function batch(parent, geo, mat, poses) {
    const mesh = new T.InstancedMesh(geo, mat, poses.length),
      stamp = new T.Object3D();
    poses.forEach(([x, y, z, a = 0], i) => {
      stamp.position.set(x, y, z);
      stamp.rotation.y = a;
      stamp.updateMatrix();
      mesh.setMatrixAt(i, stamp.matrix);
    });
    parent.add(mesh);
  }
  const pins = [],
    pads = [],
    chips = [],
    bands = [],
    diodes = [];
  for (let side = 0; side < 4; side++) {
    const angle = (side * Math.PI) / 2;
    function along(x, y, z) {
      return [
        x * Math.cos(angle) + z * Math.sin(angle),
        y,
        z * Math.cos(angle) - x * Math.sin(angle),
        angle,
      ];
    }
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
  box(board, 5.22, 0.24, 5.22, material(0x115ea3), 0, 0.1);
  box(board, 5.18, 0.045, 5.18, gold, -0.066, 0.021);
  batch(board, new T.BoxGeometry(0.115, 0.038, 0.55), gold, pads);
  batch(carrier, new T.BoxGeometry(0.097, 0.115, 0.426), gold, pins);
  batch(board, new T.BoxGeometry(0.31, 0.16, 0.205), navy, chips);
  batch(board, new T.BoxGeometry(0.069, 0.166, 0.213), silver, bands);
  batch(
    board,
    new T.BoxGeometry(0.21, 0.185, 0.18),
    new T.MeshBasicMaterial({ color: 0x59ffce }),
    diodes,
  );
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
  box(lid, 2.66, 0.25, 2.66, material(0xf25b1c), 0, 0.11);
  box(lid, 2.54, 0.05, 2.54, material(0xff893d), 0.114, 0.023);
  function paint(parent, size, y, draw) {
    const source = document.createElement("canvas");
    source.width = source.height = 768;
    const ctx = source.getContext("2d");
    draw(ctx);
    const map = new T.CanvasTexture(source);
    map.colorSpace = T.SRGBColorSpace;
    const m = new T.Mesh(
      new T.PlaneGeometry(size, size),
      new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    );
    m.position.y = y;
    m.rotation.x = -Math.PI / 2;
    parent.add(m);
  }
  paint(board, 5.08, 0.122, (c) => {
    c.fillStyle = "#134490";
    c.fillRect(0, 0, 768, 768);
    c.translate(384, 384);
    for (let s = 0; s < 4; s++) {
      c.rotate(Math.PI / 2);
      for (let i = -6; i <= 6; i++) {
        let x = i * 31.5;
        c.strokeStyle = i % 3 ? "#3897c5" : "#50f1d7";
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(x, 255);
        c.lineTo(x, 288);
        c.lineTo(x + 13, 301);
        c.lineTo(x + 13, 365);
        c.stroke();
        c.fillStyle = "#ffcf73";
        c.beginPath();
        c.arc(x + 13, 365, 4, 0, Math.PI * 2);
        c.fill();
      }
    }
  });
  paint(carrier, 2.61, 0.21, (c) => {
    c.fillStyle = "#0f234a";
    c.fillRect(0, 0, 768, 768);
    for (let x = 0; x < 6; x++)
      for (let z = 0; z < 6; z++) {
        c.fillStyle = ["#277dd4", "#77c3ef", "#344ba1", "#35e4cc"][
          (x + z * z) % 4
        ];
        c.fillRect(14 + x * 125, 14 + z * 125, 112, 112);
        c.fillStyle = "#193873";
        for (let j = 0; j < 9; j++)
          c.fillRect(21 + x * 125, 24 + z * 125 + j * 11, 88, 3);
      }
  });
  paint(lid, 2.45, 0.142, (c) => {
    c.fillStyle = "#531d19";
    c.textAlign = "center";
    c.font = "bold 120px system-ui";
    c.fillText("Codnivo", 384, 440);
    c.font = "bold 46px monospace";
    c.fillText("S E R I E S   0 1", 384, 534);
    c.font = "bold 130px monospace";
    c.fillText("</>", 384, 267);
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
    const dt = Math.min(55, t - last);
    last = t;
    const delta = target - gap;
    gap = reduce.matches ? target : gap + delta * (1 - Math.exp(-dt / 115));
    board.rotation.y += (yaw - board.rotation.y) * 0.24;
    board.rotation.x += (pitch - board.rotation.x) * 0.24;
    board.position.y = -0.32 - 0.51 * gap;
    carrier.position.y = 0.292 + 0.72 * gap;
    lid.position.y = 0.634 + 1.74 * gap;
    renderer.render(scene, camera);
    canvas.dataset.drawn = "true";
    if (
      Math.abs(target - gap) +
        Math.abs(yaw - board.rotation.y) +
        Math.abs(pitch - board.rotation.x) >
      0.002
    )
      schedule();
  }
  function size() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const half = Math.max(3.3, (3.97 * h) / w);
    camera.left = (-half * w) / h;
    camera.right = -camera.left;
    camera.top = half;
    camera.bottom = -half;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(1.65, devicePixelRatio, 940 / w));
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
  const bounds = new ResizeObserver(size),
    observer = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      schedule();
    });
  bounds.observe(canvas);
  observer.observe(canvas);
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
