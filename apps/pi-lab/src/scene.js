import * as T from "three";
import { shaderWarmup } from "./shaderWarmup";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { buildPi, headerPos } from "./board";
import { buildCircuit } from "./breadboard";
import { buildMonitorAndCables, buildWorkbenchEnvironment } from "./monitor";
import { SCREEN_W, SCREEN_H, hitTestPiScreen } from "./piScreen";
import {cameraPose,glide,componentMotion} from "./benchMotion";
import { V, dispose } from "./geometry";
import { isGPIO, port, usesPin } from "./devices";
import { addModule, location } from "./modules3d";
import { pins, partName } from "./circuits";

export function createScene(
  canvas,
  {
    onZoom = () => {},
    onHover = () => {},
    onComponent,
    onInput,
    onPin,
    onAxes = () => {},
    onScreenAction,
    preview = false,
  },
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  const gl = renderer.getContext();
  const debug = gl.getExtension("WEBGL_debug_renderer_info");
  const software =
    debug &&
    /swiftshader|llvmpipe|software/i.test(
      gl.getParameter(debug.UNMASKED_RENDERER_WEBGL),
    );
  const warmup = shaderWarmup(renderer);
  let inView = false, disposed = false;
  let compileNext = true;
  const frames = [];
  let monitorDirty = true;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;

  const scene = new T.Scene();
  const studio = new T.Group();
  scene.fog = new T.Fog(0xe5ecf3, 460, 1080);

  // Perspective camera for real-world 3D depth; Orthographic camera for exact Top plan view.
  const perspCam = new T.PerspectiveCamera(36, 1.6, 2, 1600);
  const orthoCam = new T.OrthographicCamera(-100, 100, 100, -100, 1, 900);
  let activeCam = perspCam;

  const controls = new OrbitControls(activeCam, canvas);
  controls.maxPolarAngle = Math.PI * 0.488;
  controls.minPolarAngle = 0.08;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  controls.enableDamping = !reduced.matches;
  controls.dampingFactor = 0.14;
  controls.enablePan = true;
  controls.screenSpacePanning = true;
  controls.zoomSpeed = 0.9;
  controls.rotateSpeed = 0.72;
  controls.minZoom = 0.47;
  controls.maxZoom = 3.6;
  controls.minDistance = 75;
  controls.maxDistance = 540;

  // Warm key daylight coming from upper front-left
  const key = new T.DirectionalLight(0xfff8ef, 2.05);
  key.position.set(-140, 220, 150);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(software || preview || canvas.clientWidth < 600 ? 1024 : 2048);
  Object.assign(key.shadow.camera, {
    left: -200,
    right: 200,
    bottom: -200,
    top: 200,
    near: 20,
    far: 700,
  });
  key.shadow.normalBias = 0.14;
  key.shadow.radius = 3.2;
  key.shadow.bias = -0.0002;
  scene.add(key);

  // Cool sky/ambient fill from overhead and soft rim light
  scene.add(new T.HemisphereLight(0xf3f7ff, 0x8d765c, 1.18));
  const rim = new T.DirectionalLight(0xddeaff, 0.65);
  rim.position.set(160, 110, -140);
  scene.add(rim);

  const pi = buildPi();
  scene.add(pi, studio);
  let workbench, monitorRig;
  const floor = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShadowMaterial({ opacity: 0.075, color: 0x163252 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -4.12;
  floor.receiveShadow = true;
  studio.add(floor);
  const setDesk = (visible) => {
    studio.visible = !visible;
    if (visible && !monitorRig) {
      workbench = buildWorkbenchEnvironment();
      monitorRig = buildMonitorAndCables();
      scene.add(workbench, monitorRig.group);
      compileNext = true;
    }
    if (monitorRig) monitorRig.group.visible = workbench.visible = visible;
    scene.background = visible ? new T.Color(0xe5ecf3) : null;
    renderer.shadowMap.needsUpdate = true;
    monitorDirty = true;
  };
  const contacts = new T.Group();
  studio.add(contacts);
  function shadow(x, z, w, d) {
    const c = document.createElement("canvas");
    c.width = (w + 36) * 4;
    c.height = (d + 36) * 4;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#0a2140";
    ctx.shadowColor = "#0a2140";
    ctx.shadowOffsetX = 2000;
    for (const [blur, alpha] of [
      [13, 0.34],
      [35, 0.23],
    ]) {
      ctx.shadowBlur = blur;
      ctx.globalAlpha = alpha;
      ctx.fillRect(-2000 + 72, 72, w * 4, d * 4);
    }
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    const obj = new T.Mesh(
      new T.PlaneGeometry(w + 36, d + 36),
      new T.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    obj.position.set(x + 0.7, -4.09, z - 0.3);
    obj.rotation.x = -Math.PI / 2;
    contacts.add(obj);
  }

  const ring = new T.Mesh(
    new T.TorusGeometry(1.24, 0.2, 8, 24),
    new T.MeshBasicMaterial({ color: 0x3b82f6, depthTest: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.visible = false;
  ring.renderOrder = 100;
  scene.add(ring);

  const raycaster = new T.Raycaster();
  const ndc = new T.Vector2();

  let overhead = false,
    focusedScreen = false,
    parts = [],
    circuit,
    width = 0,
    height = 0,
    raf = 0,
    down,
    held,
    savedZoom = -1,
    basePerspDist = 300,
    lastScreenState = null,
    simRunning = false,
    anim = null,
    signals = true,
    motions = [],
    lastEventId = 0,
    cursor = null,
    lastScreenTick = 0,
    pointerOnScreen = { visible: false, x: 512, y: 300 };

  const getHeroPose = () => {
    const aspect = Math.max(0.7, width / Math.max(1, height));
    const pull =
      (aspect < 1.25 ? 1.22 : aspect < 1.5 ? 1.08 : 1) *
      (parts.some((p) => p.kind === "camera") ? 1.16 : 1.04);
    return {
      target: V(-5, 29, -50),
      position: V(109 * pull, 132 * pull, 231 * pull),
    };
  };

  const applyCameraProjection = () => {
    if (!(width && height)) return;
    const aspect = width / height;
    perspCam.aspect = aspect;
    perspCam.updateProjectionMatrix();

    const span = parts.some((p) => !isGPIO(p))
      ? Math.max(205, 302 / aspect)
      : parts.length
        ? Math.max(133, 145 / aspect)
        : Math.max(87, 118 / aspect);
    orthoCam.top = span / 2;
    orthoCam.bottom = -span / 2;
    orthoCam.left = (-span * aspect) / 2;
    orthoCam.right = (span * aspect) / 2;
    orthoCam.updateProjectionMatrix();
  };

  const currentZoomPercent = () => {
    if (overhead) return Math.round(orthoCam.zoom * 100);
    const dist = perspCam.position.distanceTo(controls.target);
    return Math.round(
      T.MathUtils.clamp((basePerspDist / Math.max(1, dist)) * 100, 40, 400),
    );
  };

  const updatePiStatusLeds = (t) => {
    const { actLed, pwrLed } = pi.userData;
    if (pwrLed) {
      const on = lastScreenState ? lastScreenState.power : true;
      pwrLed.material.emissiveIntensity = on ? 1.45 : 0.45;
    }
    if (actLed) {
      if (reduced.matches) {
        actLed.material.emissive.setHex(simRunning?0x6bff4d:0x1e3814);
        actLed.material.emissiveIntensity=simRunning?1.5:0.22;
      } else if (simRunning) {
        const pulse = Math.sin(t * 14) > 0.1 || Math.sin(t * 31) > 0.65;
        actLed.material.emissive.setHex(pulse ? 0x6bff4d : 0x1d4010);
        actLed.material.emissiveIntensity = pulse ? 1.6 : 0.18;
      } else {
        const heartbeat = Math.sin(t * 2.2) > 0.92;
        actLed.material.emissive.setHex(heartbeat ? 0x52ff38 : 0x1e3814);
        actLed.material.emissiveIntensity = heartbeat ? 0.95 : 0.22;
      }
    }
  };

  const redrawMonitor = (nowSec) => {
    if (!lastScreenState) return;
    monitorRig.updateScreen({
      ...lastScreenState,
      time: nowSec,
      pointer: pointerOnScreen,
    });
  };

  // If several frames queue behind a drag, shade fewer pixels until the
  // gesture ends. CSS size and pointer coordinates stay unchanged.
  let fullRatio = 1, misses = 0, windowStart = 0, restoreTimer;
  function registerMiss(ts) {
    if (!down || renderer.getPixelRatio() < fullRatio) return;
    if (ts - windowStart > 500) {
      windowStart = ts;
      misses = 0;
    }
    if (++misses === 3) renderer.setPixelRatio(fullRatio * 0.78);
  }
  function restoreResolution() {
    misses = 0;
    if (disposed || renderer.getPixelRatio() === fullRatio) return;
    renderer.setPixelRatio(fullRatio);
    schedule();
  }
  const lastAxes = new T.Quaternion(0, 0, 0, 0);
  const loop = (ts) => {
    raf = 0;
    if (disposed || !inView || document.hidden || !canvas.clientWidth || gl.isContextLost()) return;
    if (compileNext) {
      compileNext = false;
      warmup.start(scene, activeCam);
    }
    if (warmup.waiting()) {
      schedule();
      return;
    }
    // Let Chrome present the previous frame while the next one is drawn.
    // Keep the queue bounded when the GPU cannot keep up with input.
    while (frames.length) {
      if (gl.clientWaitSync(frames[0], 0, 0) === gl.TIMEOUT_EXPIRED) {
        if (frames.length >= (software ? 1 : 2)) {
          registerMiss(ts);
          schedule();
          return;
        }
        break;
      }
      gl.deleteSync(frames.shift());
    }
    const nowSec = ts * 0.001;
    let keepGoing = false;

    let settled=false;
    if (anim) {
      if(anim.update(reduced.matches?Infinity:ts))keepGoing=true;
      else {
        cancelGlide();
        settled=true;
      }
    }
    for(const motion of motions){
      if(motion.draw(ts,reduced.matches,signals&&simRunning))keepGoing=true;
    }

    const damped = controls.update();
    if (damped) keepGoing = true;
    if(settled && cursor && !down) hover(pick(cursor));

    updatePiStatusLeds(nowSec);

    // Refresh monitor texture smoothly on boot splash (~12fps) or every ~500ms for cursor/clock.
    const booting =
      lastScreenState?.bootProgress != null && lastScreenState.bootProgress < 1;
    if (
      monitorRig?.group.visible &&
      (monitorDirty ||
        (booting && ts - lastScreenTick > 80) ||
        ts - lastScreenTick > 1000)
    ) {
      monitorDirty = false;
      redrawMonitor(nowSec);
      lastScreenTick = ts;
    }

    renderer.render(scene, activeCam);
    if (!canvas.dataset.ready) canvas.dataset.ready = "true";
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (fence) frames.push(fence);
    if (!lastAxes.equals(activeCam.quaternion)) {
      const inverse = lastAxes.copy(activeCam.quaternion).clone().invert();
      onAxes([V(1, 0, 0), V(0, 1, 0), V(0, 0, 1)].map(v => v.applyQuaternion(inverse)));
    }
    const z = currentZoomPercent();
    if (savedZoom !== z) onZoom((savedZoom = z));

    if (keepGoing || (booting && deskMode)) {
      schedule();
    }
  };

  const schedule = () => {
    if (!raf && !disposed && inView && !document.hidden) raf = requestAnimationFrame(loop);
  };

  const visibility = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    schedule();
  });
  visibility.observe(canvas);
  document.addEventListener("visibilitychange", schedule);
  const idleTimer = setInterval(
    () => {
      if (!preview && inView && !raf && canvas.clientWidth && !document.hidden)
        schedule();
    },
    software ? 10000 : 3000,
  );

  controls.addEventListener("change", schedule);
  function cancelGlide(){
    anim=null;
    delete canvas.dataset.moving;
  }
  const poseNow=()=>cameraPose(activeCam,controls.target);
  function moveFrom(from,duration){
    cancelGlide();
    if(from && !reduced.matches && canvas.clientWidth){
      anim=glide(activeCam,controls.target,from,duration);
      canvas.dataset.moving="true";
    }
    controls.update();
    schedule();
  }
  const motionPreference=()=>{
    controls.enableDamping=!reduced.matches;
    schedule();
  };
  reduced.addEventListener("change",motionPreference);
  controls.addEventListener("start",cancelGlide);

  const resize = () => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!(w && h)) return;
    if (w !== width || h !== height) {
      // Avoid supersampling low-DPI screens or rendering a phone at 3x DPR.
      fullRatio = Math.min(devicePixelRatio, software ? 1 : w < 600 ? 1.5 : 1.75,
        1600 / w, 1200 / h);
      if (renderer.getPixelRatio() !== fullRatio) renderer.setPixelRatio(fullRatio);
      renderer.setSize(w, h, false);
      width = w;
      height = h;
    }
    applyCameraProjection();
    schedule();
  };

  // Frame the projected bounds, including elevated jumper wires and tall devices.
  const fitBoard = () => {
    const extra = parts.some((p) => !isGPIO(p));
    const dir = (extra ? V(0.32, 1.42, 1) : V(0.92, 1.19, 1)).normalize();
    const right = V()
      .crossVectors(V(0, 1, 0), dir)
      .normalize();
    const up = V().crossVectors(dir, right);
    const points = [];
    const bounds = (x, z, w, d, lo, hi) => {
      for (const i of [-1, 1])
        for (const j of [-1, 1])
          for (const h of [lo, hi])
            points.push(V(x + (i * w) / 2, h, z + (j * d) / 2));
    };
    bounds(0, 0, 89, 59, -4, 3);
    bounds(35, -2, 20, 53, 0, 16);
    if (parts.some(isGPIO)) {
      bounds(13, -62, 60, 40, -4, 6);
      bounds(13, -70, 45, 9, 6, 18);
      bounds(0, -39, 60, 9, 13, 26);
    }
    for (const p of parts) if (!isGPIO(p)) bounds(...location[p.kind], -4, 14);
    const range = (axis) => {
      const vals = points.map((v) => v.dot(axis));
      return (Math.max(...vals) + Math.min(...vals)) / 2;
    };
    const target = right
      .clone()
      .multiplyScalar(range(right))
      .addScaledVector(up, range(up))
      .addScaledVector(dir, range(dir));
    const aspect = width / Math.max(1, height);
    const slope = Math.tan(T.MathUtils.degToRad(perspCam.fov / 2));
    const safeX = 0.87,
      safeY = height < 400 ? 0.75 : 0.82;
    let dist = 110;
    for (const point of points) {
      const v = point.clone().sub(target);
      dist = Math.max(
        dist,
        v.dot(dir) +
          Math.max(
            Math.abs(v.dot(right)) / (aspect * safeX),
            Math.abs(v.dot(up)) / safeY,
          ) /
            slope,
      );
    }
    target.addScaledVector(up, -dist * slope * 0.055);
    return { target, position: target.clone().addScaledVector(dir, dist) };
  };
  let deskMode = false;
  const reset = (top = false, desk = false, smooth = true) => {
    const from=smooth && width && height ? poseNow() : null;
    deskMode = desk;
    setDesk(desk);
    resize();
    cancelGlide();
    overhead = top;
    focusedScreen = false;
    activeCam = top ? orthoCam : perspCam;
    controls.object = activeCam;
    controls.enableRotate = !top;

    if (top) {
      // Exact overhead plan view matching breadboard millimeter coordinates.
      controls.minPolarAngle = 0.00001;
      const target = parts.some((p) => !isGPIO(p))
        ? V(-4, 4, -9)
        : parts.length
          ? V(0, 4, -25)
          : V(0, 3, 0);
      controls.target.copy(target);
      orthoCam.position.copy(target).add(V(0, 232, 0.01));
      orthoCam.zoom = 1;
      orthoCam.updateProjectionMatrix();
      controls.maxPolarAngle = Math.PI * 0.5;
      // Hide monitor head only during Top ortho so it never blocks shadows/panning
      if (monitorRig) monitorRig.head.visible = true;
    } else {
      controls.minPolarAngle = 0.08;
      const pose = desk ? getHeroPose() : fitBoard();
      controls.maxPolarAngle = Math.PI * 0.488;
      controls.target.copy(pose.target);
      perspCam.position.copy(pose.position);
      perspCam.zoom = 1;
      perspCam.updateProjectionMatrix();
      basePerspDist = pose.position.distanceTo(pose.target);
      if (monitorRig) monitorRig.head.visible = true;
    }
    moveFrom(from,desk?480:380);
    savedZoom = -1;
    resize();
  };

  const focusScreen = () => {
    const from=poseNow();
    if (!deskMode) reset(false, true,false);
    overhead = false;
    focusedScreen = true;
    activeCam = perspCam;
    controls.object = perspCam;
    controls.enableRotate = true;
    controls.maxPolarAngle = Math.PI * 0.488;
    const pose = monitorRig.getFocusCameraPose();
    // Adjust pullback slightly on narrow viewports so the whole monitor fits cleanly.
    const aspect = Math.max(0.65, width / Math.max(1, height));
    if (aspect < 1.35) {
      const dir = pose.position.clone().sub(pose.target).normalize();
      pose.position
        .copy(pose.target)
        .addScaledVector(dir, 185 * (1.35 / aspect));
    }
    controls.target.copy(pose.target);
    perspCam.position.copy(pose.position);
    moveFrom(from,510);
  };

  const resizer = new ResizeObserver(() => {
    const refit =
      width !== canvas.clientWidth || height !== canvas.clientHeight;
    resize();
    if (
      refit &&
      !focusedScreen &&
      canvas.clientWidth &&
      (savedZoom === 100 || savedZoom < 0)
    )
      reset(overhead, deskMode,false);
  });
  resizer.observe(canvas);

  const setParts = (next) => {
    const initial=!circuit;
    if (circuit) {
      scene.remove(circuit.group);
      dispose(circuit.group);
    }
    dispose(contacts);
    // Limit the transparent shadow pass to the area occupied by the
    // circuit and its light projection. The desk has a separate surface.
    const peripherals = next.some(p => !isGPIO(p));
    const breadboard = next.some(isGPIO);
    floor.scale.set(peripherals ? 356 : 155, peripherals ? 254 : breadboard ? 178 : 104, 1);
    floor.position.z = peripherals ? 0 : breadboard ? -40 : -8;
    shadow(0, 0, 85, 56);
    if (next.some(isGPIO)) shadow(13, -62, 60, 40);
    for (const p of next) if (!isGPIO(p)) shadow(...location[p.kind]);
    const cameraChanged =
      next.map((p) => p.kind).join() !== parts.map((p) => p.kind).join();
    const reframe =
      cameraChanged ||
      !!parts.length !== !!next.length ||
      next.some((p) => !isGPIO(p)) !== parts.some((p) => !isGPIO(p));
    parts = next;
    circuit = buildCircuit(next.filter(isGPIO));
    if (software)
      circuit.group.traverse((obj) => {
        if (obj.isPointLight) obj.visible = false;
      });
    const inputs = circuit.devices.slice();
    const shared = new Map();
    circuit.devices = next.map((p) =>
      isGPIO(p) ? inputs.shift() : addModule(circuit.group, p, shared),
    );
    motions=circuit.devices.map((device,i)=> componentMotion(circuit.group,device,parts[i]));
    scene.add(circuit.group);
    compileNext = true;
    renderer.shadowMap.needsUpdate = true;
    if (reframe && overhead) reset(true,false,!initial);
    else if (reframe && !focusedScreen) reset(false, deskMode,!initial);
    if(initial && !preview && !reduced.matches){
      const from=poseNow();
      from.eye.theta-=.14;
      from.eye.radius*=1.09;
      moveFrom(from,520);
    }
    schedule();
  };

  const screenRaycast = (e) => {
    if (!monitorRig?.group.visible || overhead || !monitorRig.head.visible)
      return null;
    const rect = canvas.getBoundingClientRect();
    ndc.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -(((e.clientY - rect.top) / rect.height) * 2 - 1),
    );
    raycaster.setFromCamera(ndc, activeCam);
    const hits = raycaster.intersectObject(monitorRig.screenMesh, false);
    if (!hits.length || !hits[0].uv) return null;
    const uv = hits[0].uv;
    return {
      sx: Math.round(uv.x * SCREEN_W),
      sy: Math.round((1 - uv.y) * SCREEN_H),
    };
  };

  const project = (v) => {
    const p = v.clone().project(activeCam);
    return [((1 + p.x) * width) / 2, ((1 - p.y) * height) / 2];
  };

  const pick = (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left,
      y = e.clientY - rect.top;

    // In 3D view, allow direct mouse hover/click on the live HDMI monitor screen
    const scr = screenRaycast(e);
    if (scr) {
      const hit = lastScreenState
        ? hitTestPiScreen(scr.sx, scr.sy, lastScreenState)
        : null;
      return {
        screen: true,
        sx: scr.sx,
        sy: scr.sy,
        hit,
        x,
        y,
        label: hit
          ? "Pi Screen · Click to control"
          : focusedScreen
            ? "Live Raspberry Pi OS Screen"
            : "Click to interact with Pi Screen",
      };
    }

    const dist = (v) => {
      const [u, w] = project(v);
      return Math.hypot(u - x, w - y);
    };

    const scale = overhead
      ? (width / (orthoCam.right - orthoCam.left)) * orthoCam.zoom
      : height /
        (2 *
          Math.tan(T.MathUtils.degToRad(perspCam.fov / 2)) *
          perspCam.position.distanceTo(controls.target));

    for (let i = 0; i < (circuit?.devices?.length || 0); i++) {
      const device = circuit.devices[i];
      if (dist(device.center) < Math.max(11, scale * (device.radius || 5)))
        return {
          i,
          x,
          y,
          label: partName(parts[i]) + " · " + port(parts[i]),
        };
    }

    let nearest = Math.max(7, scale * 1.45),
      result;
    for (let k = 0; k < 40; k++) {
      const [a, b] = headerPos(k + 1);
      const v = V(a, 8.54, b);
      const d = dist(v);
      if (d < nearest) {
        nearest = d;
        const pin = pins[k];
        result = {
          k,
          x,
          y,
          v,
          label:
            "Pin " +
            (k + 1) +
            " · " +
            (typeof pin === "number" ? "GPIO " : "") +
            pin,
        };
      }
    }
    return result;
  };

  const hover = (item) => {
    if (item?.screen) {
      pointerOnScreen = { visible: true, x: item.sx, y: item.sy };
      monitorDirty = true;
    } else if (pointerOnScreen.visible) {
      pointerOnScreen = { ...pointerOnScreen, visible: false };
      monitorDirty = true;
    }
    canvas.style.cursor = item ? "pointer" : down ? "grabbing" : "grab";
    onHover(item?.screen && focusedScreen ? null : item);
    if (item?.screen) schedule();
    if (!ring.visible && !item?.v) return;
    ring.visible = !!item?.v;
    if (ring.visible) ring.position.copy(item.v);
    schedule();
  };

  const start = (e) => {
    clearTimeout(restoreTimer);
    down = [e.clientX, e.clientY];
    const item = pick(e);
    if (!preview && item?.i !== undefined && parts[item.i].kind === "button") {
      held = parts[item.i].pin;
      onInput(held, true);
      canvas.setPointerCapture(e.pointerId);
      controls.enabled = false;
    }
    hover(null);
  };

  const move = (e) => {
    cursor={clientX:e.clientX,clientY:e.clientY};
    if (!down) hover(pick(e));
  };

  const release = (e) => {
    if (held != null) {
      onInput(held, false);
      held = null;
      controls.enabled = true;
    } else if (
      down &&
      e.type === "pointerup" &&
      Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 5
    ) {
      const item = pick(e);
      if (item?.screen) {
        if (item.hit?.action) onScreenAction?.(item.hit.action);
        else if (!focusedScreen) focusScreen();
      } else if (item?.i !== undefined) {
        onComponent(item.i);
      } else if (item?.k !== undefined) {
        onPin(item.k);
      }
    }
    down = null;
    clearTimeout(restoreTimer);
    restoreTimer = setTimeout(restoreResolution, 160);
    hover(null);
  };

  const events = {
    pointerdown: start,
    pointermove: move,
    pointerup: release,
    pointercancel: release,
    pointerleave: () => {cursor=null;hover(null)},
  };
  for (const [event, fn] of Object.entries(events))
    canvas.addEventListener(event, fn, true);

  reset(false,false,false);
  renderer.shadowMap.needsUpdate = true;

  return {
    setParts,
    reset,
    focusScreen,
    desk: () => reset(false, true),
    setSignals(enabled){
      signals=enabled;
      schedule();
    },
    zoom(factor) {
      const from=poseNow();
      if(anim?.zoom)anim.update(Infinity);
      cancelGlide();
      if (overhead) {
        orthoCam.zoom = factor
          ? T.MathUtils.clamp(
              orthoCam.zoom * factor,
              controls.minZoom,
              controls.maxZoom,
            )
          : 1;
        orthoCam.updateProjectionMatrix();
      } else if (!factor) {
        const dir = perspCam.position.clone().sub(controls.target).normalize();
        perspCam.position
          .copy(controls.target)
          .addScaledVector(dir, basePerspDist);
      } else {
        const offset = perspCam.position.clone().sub(controls.target);
        const nextDist = T.MathUtils.clamp(
          offset.length() / factor,
          controls.minDistance,
          controls.maxDistance,
        );
        offset.setLength(nextDist);
        perspCam.position.copy(controls.target).add(offset);
      }
      moveFrom(from,200);
      if(anim)anim.zoom=true;
      savedZoom=-1;
    },
    update(levels, pressed, displays = {},activity,active=false) {
      const total=activity?.total??0;
      const changes=total>lastEventId?activity.traffic.filter(row=>row.id>lastEventId):[];
      lastEventId=total;
      motions.forEach((motion,i)=>{
        const p=parts[i];
        const next=!usesPin(p)||p.kind==="ring" ? displays[p.kind] :
          p.kind==="button"?pressed[p.pin]:levels[p.pin]?.value||0;
        motion.receive(next,changes,signals&&!reduced.matches&&canvas.clientWidth>0,active);
      });
      schedule();
    },
    setScreenState(next) {
      lastScreenState = next;
      simRunning = next.status === "Running" || next.status === "Starting";
      monitorDirty = true;
      if (deskMode) schedule();
    },
    destroy() {
      disposed = true;
      visibility.disconnect();
      document.removeEventListener("visibilitychange", schedule);
      delete canvas.dataset.ready;
      for (const fence of frames) gl.deleteSync(fence);
      clearInterval(idleTimer);
      clearTimeout(restoreTimer);
      reduced.removeEventListener("change",motionPreference);
      resizer.disconnect();
      for (const [event, fn] of Object.entries(events))
        canvas.removeEventListener(event, fn, true);
      cancelAnimationFrame(raf);
      controls.dispose();
      dispose(scene);
      key.shadow.dispose();
      renderer.dispose();
    },
  };
}
