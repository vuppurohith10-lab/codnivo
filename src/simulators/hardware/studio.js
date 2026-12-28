import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

// One scene shared by the welcome page and course banner. The keycaps are instanced.
export function mount(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "low-power",
  });
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-4, 4, 3, -3, 0.1, 60);
  camera.position.set(0, 3, 14);
  camera.lookAt(0, 0, 0);
  const group = new T.Group();
  scene.add(group);
  const cream = 0xffead1,
    peach = 0xd79b7c,
    ink = 0x292039,
    black = 0x130f23,
    orange = 0xff5817,
    lilac = 0xaea0ff;
  function mesh(geometry, material, x, y, z, owner = group) {
    const m = new T.Mesh(geometry, material);
    m.position.set(x, y, z);
    owner.add(m);
    return m;
  }
  function coat(color, shine = 30) {
    return new T.MeshPhongMaterial({
      color,
      shininess: shine,
      specular: 0x42404a,
    });
  }
  const glow = (color) => new T.MeshBasicMaterial({ color });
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
        10,
        false,
      ),
      coat(c),
      0,
      0,
      0,
    );
  }
  scene.add(new T.HemisphereLight(0xfff0ee, 0x9f728e, 1.55));
  function light(x, y, z, color, intensity) {
    const lamp = new T.DirectionalLight(color, intensity);
    lamp.position.set(x, y, z);
    scene.add(lamp);
  }
  light(4, 6, 5, 0xfff2cb, 2.1);
  light(-5, 1, 2, 0xff9173, 0.9);
  light(-3, 4, -5, 0xbcaaff, 2.7);
  // Shell, gasket and the raised CRT bezel
  box(3.17, 2.94, 2.24, 0.36, 0, 0.21, -0.3, peach);
  box(3.24, 2.97, 1.64, 0.34, 0, 0.24, -0.04, cream);
  box(3.26, 2.98, 0.15, 0.07, 0, 0.24, 0.61, peach);
  box(3.33, 3.04, 0.68, 0.28, 0, 0.24, 0.95, cream);
  box(2.91, 2.26, 0.25, 0.12, 0, 0.4, 1.26, 0xc68669);
  box(2.81, 2.16, 0.28, 0.138, 0, 0.41, 1.315, ink);
  box(2.65, 2.01, 0.34, 0.17, 0, 0.41, 1.33, coat(black, 12));
  // Canvas texture for the curved display
  const screen = document.createElement("canvas");
  screen.width = 640;
  screen.height = 450;
  const c = screen.getContext("2d"),
    tex = new T.CanvasTexture(screen);
  tex.colorSpace = T.SRGBColorSpace;
  const plane = new T.PlaneGeometry(2.47, 1.81, 22, 16),
    pos = plane.attributes.position;
  for (let i = 0; i < pos.count; i++)
    pos.setZ(i, 0.083 - 0.044 * pos.getX(i) ** 2 - 0.063 * pos.getY(i) ** 2);
  mesh(
    plane,
    new T.MeshBasicMaterial({ map: tex, transparent: true }),
    0,
    0.43,
    1.53,
  );
  function face(blink) {
    c.clearRect(0, 0, 640, 450);
    c.save();
    c.beginPath();
    c.roundRect(0, 0, 640, 450, 68);
    c.clip();
    const gradient = c.createRadialGradient(310, 210, 10, 310, 210, 380);
    gradient.addColorStop(0, "#363555");
    gradient.addColorStop(1, "#09091b");
    c.fillStyle = gradient;
    c.fillRect(0, 0, 640, 450);
    const pill = (x, y, w, h, color) => {
      c.fillStyle = color;
      c.beginPath();
      c.roundRect(x, y, w, h, 18);
      c.fill();
    };
    c.shadowColor = "#6dfffb";
    c.shadowBlur = 26;
    for (const x of [205, 394])
      pill(x, blink ? 222 : 154, 42, blink ? 11 : 92, "#96fff5");
    c.strokeStyle = "#96fff5";
    c.lineWidth = 15;
    c.lineCap = "round";
    c.beginPath();
    c.arc(320, 249, 51, 0.18 * Math.PI, 0.82 * Math.PI);
    c.stroke();
    c.shadowColor = "#ff654d";
    for (const x of [155, 431]) pill(x, 263, 54, 17, "#ff857d");
    c.shadowBlur = 0;
    c.fillStyle = "#ffffff0a";
    for (let y = 0; y < 450; y += 6) c.fillRect(0, y, 640, 2);
    c.fillStyle = "#ffffff0c";
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(490, 0);
    c.lineTo(0, 190);
    c.fill();
    c.restore();
    tex.needsUpdate = true;
  }
  face(false);
  box(0.88, 0.1, 0.05, 0.022, 0.83, -0.96, 1.29, ink);
  box(0.17, 0.07, 0.05, 0.022, -1.16, -0.96, 1.29, glow(0xff5415));
  for (let i = 0; i < 5; i++)
    box(0.055, 0.17, 0.04, 0.02, -0.87 + i * 0.1, -0.96, 1.29, peach);
  box(2.78, 0.31, 1.88, 0.108, 0, -1.37, 0.12, ink);
  box(3.3, 0.32, 2.22, 0.15, 0, -1.57, 0.12, 0xff8549);
  for (let side of [-1, 1]) {
    for (let i = 0; i < 7; i++)
      box(
        0.027,
        0.38,
        0.058,
        0.012,
        side * 1.62,
        -0.71,
        0.4 - i * 0.15,
        0x815555,
      );
    box(0.36, 1.34, 1.31, 0.17, side * 1.72, 0.2, 0.08, ink);
    box(0.49, 1.19, 1.2, 0.24, side * 1.93, 0.2, 0.08, orange);
    box(0.07, 0.72, 0.76, 0.034, side * 2.16, 0.2, 0.08, 0xff9654);
    box(0.15, 0.75, 0.34, 0.07, side * 1.89, 0.99, 0.06, ink);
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
  tube(
    arch.slice(1, 6).map(([x, y, z]) => [x, y - 0.14, z]),
    0.115,
    ink,
  );
  const keyboard = new T.Group();
  keyboard.position.set(-0.08, -1.5, 2.27);
  keyboard.rotation.x = 0.14;
  group.add(keyboard);
  box(3.48, 0.24, 1.39, 0.11, 0, 0, 0, peach, keyboard);
  box(3.46, 0.14, 1.36, 0.07, 0, 0.108, 0, cream, keyboard);
  box(3.2, 0.05, 1.14, 0.025, 0, 0.178, 0, ink, keyboard);
  const keys = new T.InstancedMesh(
    new RoundedBoxGeometry(0.266, 0.14, 0.22, 2, 0.045),
    coat(0xffffff),
    35,
  );
  keyboard.add(keys);
  let idx = 0;
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 10; i++) {
      if (j === 3 && i >= 2 && i < 7) continue;
      keys.setMatrixAt(
        idx,
        new T.Matrix4().makeTranslation(
          (i - 4.5) * 0.313,
          0.25,
          (j - 1.5) * 0.28,
        ),
      );
      keys.setColorAt(
        idx++,
        new T.Color(
          (i === 0 && j === 0) || (i === 9 && j >= 2)
            ? orange
            : j === 3 || i === 0 || i === 9
              ? lilac
              : cream,
        ),
      );
    }
  box(1.51, 0.14, 0.22, 0.045, -0.157, 0.25, 0.42, orange, keyboard);
  tube(
    [
      [1.47, -1.44, 0.38],
      [2.46, -1.55, 0.73],
      [2.4, -1.6, 1.74],
      [1.58, -1.5, 2.04],
    ],
    0.045,
    ink,
  );
  // Floating syntax keys, with vector linework on the surfaces.
  const tokens = [];
  function badge(text, x, y, z, color, angle) {
    const g = new T.Group();
    scene.add(g);
    g.position.set(x, y, z);
    g.rotation.set(0.12, -0.32, angle);
    box(0.99, 0.84, 0.32, 0.16, 0, 0, 0, color, g);
    const icon = document.createElement("canvas");
    icon.width = 256;
    icon.height = 200;
    const ctx = icon.getContext("2d");
    ctx.font = "bold 134px monospace";
    ctx.fillStyle = color === cream ? "#352345" : "#fff7e7";
    ctx.textAlign = "center";
    ctx.fillText(text, 128, 143);
    const map = new T.CanvasTexture(icon);
    map.colorSpace = T.SRGBColorSpace;
    mesh(
      new T.PlaneGeometry(0.99, 0.78),
      new T.MeshBasicMaterial({ map, transparent: true }),
      0,
      0,
      0.164,
      g,
    );
    tokens.push({ g, y, angle });
  }
  badge("{}", -2.57, 1.63, 0.71, orange, 0.24);
  badge("</>", 2.57, 1.16, 0.91, 0x8874ed, -0.21);
  badge("#", -2.8, -0.46, -0.15, cream, -0.17);
  for (const [x, y, z, r, col] of [
    [2.92, -0.77, 0.5, 0.18, orange],
    [-1.9, 2.4, -1, 0.102, cream],
    [2.28, 2.31, 0, 0.11, lilac],
    [-2.63, -1.28, 0.9, 0.11, lilac],
  ]) {
    mesh(new T.SphereGeometry(r, 18, 12), coat(col), x, y, z, scene);
  }
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let raf = 0,
    active = false,
    tx = 0,
    ty = 0,
    last = -100,
    blinking = false,
    start = performance.now(),
    awakeUntil = start + 3800,
    running = true;
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const half = Math.max(2.93, (3.64 * h) / w);
    camera.top = half;
    camera.bottom = -half;
    camera.right = (half * w) / h;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(w < 600 ? 1.25 : 1.65, devicePixelRatio, 1024 / w));
    renderer.setSize(w, h, false);
    draw(performance.now(), true);
  }
  function draw(ms, force = false) {
    // Wind down after the greeting. Pointer movement only wakes the tilt.
    const t = reduced.matches ? 0 : Math.min(3.75, (ms - start) * 0.001);
    const envelope = Math.max(0, Math.min(1, 3.75 - t));
    if (!force && ms - last < 1000 / (canvas.clientWidth < 760 ? 30 : 45) - 1) return;
    const ease = force ? 1 : 1 - Math.exp(-Math.min(ms - last, 50) / 98);
    last = ms;
    group.rotation.y +=
      (-0.34 + tx * 0.35 + Math.sin(t * 0.7) * 0.068 * envelope - group.rotation.y) *
      ease;
    group.rotation.x +=
      (0.05 + ty * 0.19 - group.rotation.x) * ease;
    group.position.y = 0.04 + Math.sin(t * 1.75) * 0.105 * envelope;
    tokens.forEach(({ g, y, angle }, i) => {
      g.position.y = y + Math.sin(t * 1.5 + i) * 0.14 * envelope;
      g.rotation.z = angle + 0.08 * Math.sin(t + i) * envelope;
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
    if (!running || !active || document.hidden || reduced.matches) return;
    draw(t);
    if (t < awakeUntil) raf = requestAnimationFrame(frame);
  }
  function resume() {
    if (!running || !active || document.hidden) return;
    if (reduced.matches) {
      tx = ty = 0;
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
    wake();
  }
  function wake() {
    awakeUntil = Math.max(awakeUntil, performance.now() + 650);
    resume();
  }
  function leave() {
    if (!tx && !ty) return;
    tx = ty = 0;
    wake();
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
