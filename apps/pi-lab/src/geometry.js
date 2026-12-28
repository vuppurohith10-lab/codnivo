import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const V = (x, y, z) => new T.Vector3(x, y, z);
export const mat = (color, metalness = 0, roughness = 0.65, options = {}) =>
  // Tint specular highlights on metal without baking a reflection map for every scene.
  new T.MeshPhongMaterial({
    color,
    specular: new T.Color(0x252832).lerp(new T.Color(color), metalness * 0.8),
    shininess: Math.max(5, 100 * (1 - roughness) ** 2),
    ...options,
  });

export function texture(w, h, draw, scale = 24) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const c = canvas.getContext("2d");
  c.scale(canvas.width / w, canvas.height / h);
  draw(c);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function mesh(group, geometry, material, x = 0, y = 0, z = 0) {
  const obj = new T.Mesh(geometry, material);
  obj.position.set(x, y, z);
  obj.castShadow = obj.receiveShadow = true;
  group.add(obj);
  return obj;
}

export function box(g, m, x, y, z, w, h, d, r = 0) {
  return mesh(
    g,
    // Sub-millimetre bevels on GPIO pads and tiny IC legs are smaller
    // than a pixel at board scale. Use square edges on those parts.
    r >= 0.15 ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d),
    m,
    x,
    y,
    z,
  );
}
export function cyl(g, m, x, y, z, r, h, n = 24) {
  return mesh(g, new T.CylinderGeometry(r, r, h, n), m, x, y, z);
}
export function tube(g, m, points, r = 0.5, segments = 36) {
  const path = new T.CatmullRomCurve3(points.map((p) => V(...p)));
  return mesh(g, new T.TubeGeometry(path, segments, r, 10, false), m);
}
export function plane(g, m, x, y, z, w, d) {
  const a = mesh(g, new T.PlaneGeometry(w, d), m, x, y, z);
  a.rotation.x = -Math.PI / 2;
  a.castShadow = false;
  return a;
}
export function print(g, x, y, z, w, d, draw, scale) {
  const m = mat(0xffffff, 0, 0.65, {
    map: texture(w, d, draw, scale),
    transparent: true,
    depthWrite: false,
  });
  return plane(g, m, x, y, z, w, d);
}
// Merge static parts by material. Hundreds of pads and pins become a few draw calls.
export function batch(g) {
  const groups = new Map();
  for (const o of [...g.children]) {
    if (!o.isMesh || o.material.transparent || o.userData.dynamic) continue;
    o.updateMatrix();
    const geos = groups.get(o.material) ?? [];
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
    geos.push(geo.applyMatrix4(o.matrix));
    groups.set(o.material, geos);
    g.remove(o);
    o.geometry.dispose();
  }
  for (const [m, geos] of groups) mesh(g, mergeGeometries(geos), m);
}
export function dispose(g) {
  g.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) {
      o.material.map?.dispose();
      o.material.dispose();
    }
  });
  g.clear();
}
