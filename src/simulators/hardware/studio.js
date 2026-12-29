import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { detectSoftwareGl, studioEnvironment } from "./lighting.js";


// Upgraded hero 3D workstation scene with RoomEnvironment PBR reflections,
// ACESFilmic tone mapping, orbital accent ring, and micro-particle depth.
export function mount(canvas) {
  const isSoftwareGl = detectSoftwareGl();
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: !isSoftwareGl,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-4, 4, 3, -3, 0.1, 60);
  camera.position.set(0, 3, 14);
  camera.lookAt(0, 0, 0);

  // Studio environment reflections for metallic/clearcoat realism
  const environment = studioEnvironment(renderer);
  scene.environment = environment?.texture ?? null;

  const group = new T.Group();
  scene.add(group);

  const cream = 0xffead1,
    peach = 0xd79b7c,
    ink = 0x20253a,
    black = 0x0d1020,
    orange = 0xff5817,
    lilac = 0x9b8dff,
    teal = 0x38e2d0;

  function mesh(geometry, material, x, y, z, owner = group) {
    const m = new T.Mesh(geometry, material);
    m.position.set(x, y, z);
    owner.add(m);
    return m;
  }
  function coat(color, { roughness = 0.36, metalness = 0.08, clearcoat = 0.25 } = {}) {
    return new T.MeshPhysicalMaterial({
      color,
      roughness,
      metalness,
      clearcoat,
      clearcoatRoughness: 0.22,
    });
  }
  const metal = (color, roughness = 0.22) =>
    new T.MeshPhysicalMaterial({
      color,
      metalness: 0.88,
      roughness,
      clearcoat: 0.4,
      clearcoatRoughness: 0.14,
    });
  const glow = (color) =>
    new T.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    });

  function box(w, h, d, r, x, y, z, c, parent) {
    return mesh(
      new RoundedBoxGeometry(w, h, d, w < 0.3 ? 1 : 2, r),
      typeof c === "number" ? coat(c) : c,
      x,
      y,
      z,
      parent,
    );
  }
  function tube(points, r, c) {
    return mesh(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
        48,
        r,
        12,
        false,
      ),
      typeof c === "number" ? coat(c, { roughness: 0.3, metalness: 0.1, clearcoat: 0.55 }) : c,
      0,
      0,
      0,
    );
  }

  // Balanced 3-point warm/cool studio rig
  scene.add(new T.HemisphereLight(0xeef6ff, 0x26324f, 1.3));
  function light(x, y, z, color, intensity) {
    const lamp = new T.DirectionalLight(color, intensity);
    lamp.position.set(x, y, z);
    scene.add(lamp);
  }
  light(4.5, 6.5, 5.5, 0xfff3d6, 2.2);
  light(-5, 1.5, 2.5, 0x7bdfff, 1.15);
  light(-3, 4.5, -5.5, 0xa89bff, 2.6);

  // Soft grounded contact shadow beneath the console
  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = 256;
  shadowCanvas.height = 256;
  const sctx = shadowCanvas.getContext("2d");
  const grad = sctx.createRadialGradient(128, 128, 22, 128, 128, 118);
  grad.addColorStop(0, "rgba(6, 12, 28, 0.58)");
  grad.addColorStop(0.55, "rgba(12, 24, 52, 0.24)");
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, 256, 256);
  const shadowTex = new T.CanvasTexture(shadowCanvas);
  const shadowPlane = new T.Mesh(
    new T.PlaneGeometry(7.2, 4.4),
    new T.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.set(0, -1.78, 0.4);
  scene.add(shadowPlane);

  // Precision orbital halo ring
  const ringMat = new T.MeshBasicMaterial({
    color: teal,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const orbitRing = new T.Mesh(new T.TorusGeometry(2.85, 0.02, 12, 96), ringMat);
  orbitRing.rotation.x = Math.PI / 2;
  orbitRing.position.set(0, -1.74, 0.35);
  scene.add(orbitRing);

  const outerRing = new T.Mesh(
    new T.TorusGeometry(3.22, 0.012, 8, 96),
    new T.MeshBasicMaterial({ color: 0x6ea8ff, transparent: true, opacity: 0.26, depthWrite: false }),
  );
  outerRing.rotation.x = Math.PI / 2;
  outerRing.position.set(0, -1.74, 0.35);
  scene.add(outerRing);

  // Shell, gasket and raised glossy CRT bezel
  box(3.17, 2.94, 2.24, 0.36, 0, 0.21, -0.3, coat(peach, { roughness: 0.56, clearcoat: 0.08 }));
  box(3.24, 2.97, 1.64, 0.34, 0, 0.24, -0.04, coat(cream, { roughness: 0.42, clearcoat: 0.28 }));
  box(3.26, 2.98, 0.15, 0.07, 0, 0.24, 0.61, metal(0xe4b08f, 0.28));
  box(3.33, 3.04, 0.68, 0.28, 0, 0.24, 0.95, coat(cream, { roughness: 0.36, clearcoat: 0.35 }));
  box(2.91, 2.26, 0.25, 0.12, 0, 0.4, 1.26, coat(0xc68669, { roughness: 0.52 }));
  box(2.81, 2.16, 0.28, 0.138, 0, 0.41, 1.315, coat(ink, { roughness: 0.35, metalness: 0.2 }));
  box(2.65, 2.01, 0.34, 0.17, 0, 0.41, 1.33, coat(black, { roughness: 0.08, metalness: 0.1, clearcoat: 1.0 }));

  // Curved glass display texture
  const screen = document.createElement("canvas");
  screen.width = 640;
  screen.height = 450;
  const c = screen.getContext("2d");
  const tex = new T.CanvasTexture(screen);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const plane = new T.PlaneGeometry(2.47, 1.81, 22, 16);
  const pos = plane.attributes.position;
  for (let i = 0; i < pos.count; i++)
    pos.setZ(i, 0.083 - 0.044 * pos.getX(i) ** 2 - 0.063 * pos.getY(i) ** 2);
  mesh(plane, new T.MeshBasicMaterial({ map: tex, transparent: true }), 0, 0.43, 1.53);

  function face(blink) {
    c.clearRect(0, 0, 640, 450);
    c.save();
    c.beginPath();
    c.roundRect(0, 0, 640, 450, 68);
    c.clip();
    const gradient = c.createRadialGradient(310, 200, 12, 310, 210, 390);
    gradient.addColorStop(0, "#1c3354");
    gradient.addColorStop(0.55, "#0d1629");
    gradient.addColorStop(1, "#050712");
    c.fillStyle = gradient;
    c.fillRect(0, 0, 640, 450);

    // Subtle oscilloscope sine trace along bottom edge of CRT
    c.strokeStyle = "rgba(56, 226, 208, 0.25)";
    c.lineWidth = 3;
    c.beginPath();
    for (let x = 24; x < 616; x += 6) {
      const y = 378 + Math.sin(x * 0.045) * 18;
      if (x === 24) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();

    const pill = (x, y, w, h, color) => {
      c.fillStyle = color;
      c.beginPath();
      c.roundRect(x, y, w, h, 18);
      c.fill();
    };
    c.shadowColor = "#6dfffb";
    c.shadowBlur = 28;
    for (const x of [205, 394])
      pill(x, blink ? 222 : 152, 42, blink ? 11 : 94, "#96fff5");
    c.strokeStyle = "#96fff5";
    c.lineWidth = 15;
    c.lineCap = "round";
    c.beginPath();
    c.arc(320, 249, 51, 0.18 * Math.PI, 0.82 * Math.PI);
    c.stroke();
    c.shadowColor = "#ff654d";
    for (const x of [155, 431]) pill(x, 263, 54, 17, "#ff857d");
    c.shadowBlur = 0;

    // Fine CRT scanlines & diagonal glass reflection sheen
    c.fillStyle = "#ffffff08";
    for (let y = 0; y < 450; y += 6) c.fillRect(0, y, 640, 2);
    const sheen = c.createLinearGradient(0, 0, 380, 260);
    sheen.addColorStop(0, "rgba(255,255,255,0.12)");
    sheen.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = sheen;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(480, 0);
    c.lineTo(0, 210);
    c.fill();
    c.restore();
    tex.needsUpdate = true;
  }
  face(false);

  // Front speaker slot, power LED, vents
  box(0.88, 0.1, 0.05, 0.022, 0.83, -0.96, 1.29, coat(ink, { roughness: 0.55 }));
  box(0.17, 0.07, 0.05, 0.022, -1.16, -0.96, 1.29, glow(0x38e2d0));
  for (let i = 0; i < 5; i++)
    box(0.055, 0.17, 0.04, 0.02, -0.87 + i * 0.1, -0.96, 1.29, metal(0xdf9f80, 0.34));
  box(2.78, 0.31, 1.88, 0.108, 0, -1.37, 0.12, coat(ink, { roughness: 0.45, metalness: 0.25 }));
  box(3.3, 0.32, 2.22, 0.15, 0, -1.57, 0.12, coat(0xff8549, { roughness: 0.32, clearcoat: 0.45 }));

  // Metallic headphones with anodized accents
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++)
      box(0.027, 0.38, 0.058, 0.012, side * 1.62, -0.71, 0.4 - i * 0.15, metal(0x886262, 0.32));
    box(0.36, 1.34, 1.31, 0.17, side * 1.72, 0.2, 0.08, coat(ink, { roughness: 0.65 }));
    box(0.49, 1.19, 1.2, 0.24, side * 1.93, 0.2, 0.08, coat(orange, { roughness: 0.26, clearcoat: 0.6 }));
    box(0.07, 0.72, 0.76, 0.034, side * 2.16, 0.2, 0.08, metal(0xffa466, 0.2));
    box(0.15, 0.75, 0.34, 0.07, side * 1.89, 0.99, 0.06, metal(0x3a435c, 0.24));
  }
  const arch = [
    [-1.89, 1.03, 0.05],
    [-1.69, 1.87, 0.05],
    [-1.06, 2.28, 0.05],
    [0, 2.39, 0.05],
    [1.06, 2.28, 0.05],
    [1.69, 1.87, 0.05],
    [1.89, 1.03, 0.05],
  ];
  tube(arch, 0.158, orange);
  tube(arch.slice(1, 6).map(([x, y, z]) => [x, y - 0.14, z]), 0.115, ink);

  // Mechanical keyboard
  const keyboard = new T.Group();
  keyboard.position.set(-0.08, -1.5, 2.27);
  keyboard.rotation.x = 0.14;
  group.add(keyboard);
  box(3.48, 0.24, 1.39, 0.11, 0, 0, 0, coat(peach, { roughness: 0.54 }), keyboard);
  box(3.46, 0.14, 1.36, 0.07, 0, 0.108, 0, metal(0xe8d9c8, 0.38), keyboard);
  box(3.2, 0.05, 1.14, 0.025, 0, 0.178, 0, coat(ink, { roughness: 0.65 }), keyboard);
  const keys = new T.InstancedMesh(
    new RoundedBoxGeometry(0.266, 0.14, 0.22, 2, 0.045),
    coat(0xffffff, { roughness: 0.38, clearcoat: 0.25 }),
    35,
  );
  keyboard.add(keys);
  let idx = 0;
  const _m4 = new T.Matrix4();
  const _col = new T.Color();
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 10; i++) {
      if (j === 3 && i >= 2 && i < 7) continue;
      _m4.makeTranslation((i - 4.5) * 0.313, 0.25, (j - 1.5) * 0.28);
      keys.setMatrixAt(idx, _m4);
      _col.set(
        (i === 0 && j === 0) || (i === 9 && j >= 2)
          ? orange
          : j === 3 || i === 0 || i === 9
            ? lilac
            : cream,
      );
      keys.setColorAt(idx++, _col);
    }
  keys.instanceMatrix.needsUpdate = true;
  if (keys.instanceColor) keys.instanceColor.needsUpdate = true;
  keys.computeBoundingSphere();

  box(1.51, 0.14, 0.22, 0.045, -0.157, 0.25, 0.42, coat(orange, { roughness: 0.28, clearcoat: 0.55 }), keyboard);
  tube(
    [
      [1.47, -1.44, 0.38],
      [2.46, -1.55, 0.73],
      [2.4, -1.6, 1.74],
      [1.58, -1.5, 2.04],
    ],
    0.045,
    coat(ink, { roughness: 0.72 }),
  );

  // Floating syntax keycaps with crisp anodized edges
  const tokens = [];
  function badge(text, x, y, z, color, angle) {
    const g = new T.Group();
    scene.add(g);
    g.position.set(x, y, z);
    g.rotation.set(0.12, -0.32, angle);
    box(0.99, 0.84, 0.32, 0.16, 0, 0, 0, coat(color, { roughness: 0.24, metalness: 0.15, clearcoat: 0.7 }), g);
    const icon = document.createElement("canvas");
    icon.width = 256;
    icon.height = 200;
    const ctx = icon.getContext("2d");
    ctx.font = "bold 130px monospace";
    ctx.fillStyle = color === cream ? "#241e38" : "#fff7e7";
    ctx.textAlign = "center";
    ctx.fillText(text, 128, 142);
    const map = new T.CanvasTexture(icon);
    map.colorSpace = T.SRGBColorSpace;
    mesh(
      new T.PlaneGeometry(0.99, 0.78),
      new T.MeshBasicMaterial({ map, transparent: true }),
      0,
      0,
      0.166,
      g,
    );
    tokens.push({ g, y, angle });
  }
  badge("{}", -2.57, 1.63, 0.71, orange, 0.24);
  badge("</>", 2.57, 1.16, 0.91, 0x7261f0, -0.21);
  badge("0x", -2.8, -0.46, -0.15, cream, -0.17);

  // Subtle orbiting spatial micro-nodes (metallic spheres + teal nodes)
  for (const [x, y, z, r, col, isMetal] of [
    [2.92, -0.77, 0.5, 0.18, orange, false],
    [-1.9, 2.4, -1, 0.105, teal, false],
    [2.28, 2.31, 0, 0.12, 0xc9d7f0, true],
    [-2.63, -1.28, 0.9, 0.11, lilac, false],
    [3.1, 0.15, -0.6, 0.085, teal, false],
  ]) {
    mesh(
      new T.SphereGeometry(r, 20, 14),
      isMetal ? metal(col, 0.16) : coat(col, { roughness: 0.22, clearcoat: 0.7 }),
      x,
      y,
      z,
      scene,
    );
  }

  // Ambient floating data points
  const ptsCount = 48;
  const ptsPos = new Float32Array(ptsCount * 3);
  for (let i = 0; i < ptsCount; i++) {
    const a = (i / ptsCount) * Math.PI * 2;
    const rad = 2.6 + ((i * 37) % 100) / 70;
    ptsPos[i * 3] = Math.cos(a) * rad;
    ptsPos[i * 3 + 1] = -1.3 + ((i * 19) % 100) / 28;
    ptsPos[i * 3 + 2] = Math.sin(a) * rad * 0.75;
  }
  const ptsGeo = new T.BufferGeometry();
  ptsGeo.setAttribute("position", new T.BufferAttribute(ptsPos, 3));
  const dust = new T.Points(
    ptsGeo,
    new T.PointsMaterial({ color: teal, size: 0.075, transparent: true, opacity: 0.65, sizeAttenuation: false }),
  );
  scene.add(dust);

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let raf = 0,
    active = false,
    tx = 0,
    ty = 0,
    last = -100,
    blinking = false,
    start = performance.now(),
    awakeUntil = start + (isSoftwareGl ? 600 : 4200),
    running = true;

  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    const half = Math.max(2.93, (3.64 * h) / w);
    camera.top = half;
    camera.bottom = -half;
    camera.right = (half * w) / h;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(w < 600 ? 1.25 : 2, devicePixelRatio, 1280 / w),
    );
    renderer.setSize(w, h, false);
    draw(performance.now(), true);
  }

  function draw(ms, force = false) {
    const t = reduced.matches || isSoftwareGl ? 0 : Math.min(4.2, (ms - start) * 0.001);
    const envelope = Math.max(0, Math.min(1, 4.2 - t));
    if (!force && ms - last < 1000 / (canvas.clientWidth < 760 ? 30 : 45) - 1) return;
    const ease = force ? 1 : 1 - Math.exp(-Math.min(Math.max(1, ms - last), 50) / 98);
    last = ms;
    group.rotation.y +=
      (-0.32 + tx * 0.36 + Math.sin(t * 0.72) * 0.068 * envelope - group.rotation.y) * ease;
    group.rotation.x += (0.05 + ty * 0.18 - group.rotation.x) * ease;
    group.position.y = 0.04 + Math.sin(t * 1.75) * 0.1 * envelope;
    dust.rotation.y = t * 0.08;
    tokens.forEach(({ g, y, angle }, i) => {
      g.position.y = y + Math.sin(t * 1.45 + i * 1.1) * 0.14 * envelope;
      g.rotation.z = angle + 0.075 * Math.sin(t + i) * envelope;
    });
    const blink = t > 1.6 && t < 1.76;
    if (blinking !== blink) {
      blinking = blink;
      face(blinking);
    }
    renderer.render(scene, camera);
    if (!canvas.dataset.drawn) canvas.dataset.drawn = "true";
  }

  function frame(t) {
    raf = 0;
    if (!running || !active || document.hidden || reduced.matches || isSoftwareGl) return;
    draw(t);
    if (t < awakeUntil) raf = requestAnimationFrame(frame);
  }
  function resume() {
    if (!running || !active || document.hidden) return;
    if (reduced.matches || isSoftwareGl) {
      draw(performance.now(), true);
      return;
    }
    if (!raf) raf = requestAnimationFrame(frame);
  }
  const view = new IntersectionObserver(([entry]) => {
    active = entry.isIntersecting;
    resume();
  });
  const size = new ResizeObserver(resize);
  view.observe(canvas);
  size.observe(canvas);

  function move(e) {
    if (reduced.matches || e.pointerType === "touch") return;
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    tx = ((e.clientX - r.left) / r.width) * 2 - 1;
    ty = ((e.clientY - r.top) / r.height) * 2 - 1;
    if (isSoftwareGl) {
      draw(performance.now(), true);
      return;
    }
    awakeUntil = Math.max(awakeUntil, performance.now() + 700);
    resume();
  }
  function leave() {
    if (!tx && !ty) return;
    tx = ty = 0;
    if (isSoftwareGl) {
      draw(performance.now(), true);
      return;
    }
    awakeUntil = Math.max(awakeUntil, performance.now() + 700);
    resume();
  }

  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerleave", leave);
  canvas.addEventListener("pointercancel", leave);
  document.addEventListener("visibilitychange", resume);
  reduced.addEventListener("change", resume);
  resize();

  return () => {
    running = false;
    cancelAnimationFrame(raf);
    size.disconnect();
    view.disconnect();
    document.removeEventListener("visibilitychange", resume);
    reduced.removeEventListener("change", resume);
    canvas.removeEventListener("pointermove", move);
    canvas.removeEventListener("pointerleave", leave);
    canvas.removeEventListener("pointercancel", leave);
    environment?.dispose();
    shadowTex?.dispose();
    scene.traverse((o) => {
      o.geometry?.dispose();
      o.material?.map?.dispose();
      o.material?.dispose();
      if (o.isInstancedMesh) o.dispose();
    });
    renderer.dispose();
    renderer.forceContextLoss();
  };
}
