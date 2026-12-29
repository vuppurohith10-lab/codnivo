import { PMREMGenerator } from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

let software;
export function detectSoftwareGl() {
  return software ??= probeRenderer();
}

function probeRenderer() {
  try {
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

// Reuse reflections for the lifetime of a workbench renderer, across circuit edits.
export function studioEnvironment(renderer, shared) {
  if (detectSoftwareGl()) return null;
  if (shared?.environment) return shared.environment;
  const generator = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  try {
    const target = generator.fromScene(room, 0.04);
    if (shared) shared.environment = target;
    return target;
  } finally {
    room.dispose();
    generator.dispose();
  }
}
