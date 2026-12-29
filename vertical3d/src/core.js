// Shared helpers: seeded random, easing, toon materials, ink outline, canvas textures.
import * as THREE from 'three';
export { THREE };

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const easeIO = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
export const step01 = (t, at, dur = 0.3) => smooth((t - at) / dur);
export const pulse = (t, a, b, f = 0.2) => step01(t, a, f) * (1 - step01(t, b - f, f));
export const wob = (t, s = 0) => Math.sin(t * 1.3 + s) * 0.6 + Math.sin(t * 2.17 + s * 1.7) * 0.4;

export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const P = (() => { const r = rng(77), p = []; for (let i = 0; i < 256; i++) p.push(r()); return p; })();
const h2 = (x, y) => P[(P[(x & 255)] * 255 + y * 57 + 1024 * 57 & 255) | 0];
export function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return lerp(lerp(h2(xi, yi), h2(xi + 1, yi), u), lerp(h2(xi, yi + 1), h2(xi + 1, yi + 1), u), v);
}
export const fbm = (x, y, o = 4) => { let s = 0, a = 0.5, n = 0; for (let i = 0; i < o; i++) { s += a * noise(x, y); n += a; x = x * 2.03 + 17; y = y * 2.03 + 9; a *= 0.5; } return s / n; };

// ---------- toon ramp ----------
const rampTex = (() => {
  const n = 128, d = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const x = i / (n - 1);
    const v = smooth((x - 0.46) / 0.13) * 0.8 + 0.2 * smooth((x - 0.5) / 0.5);
    d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = Math.round(v * 255); d[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, 1); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
})();
export function toon(color = '#ffffff', o = {}) {
  return new THREE.MeshToonMaterial({ color, gradientMap: rampTex, ...o });
}
export const flat = (color, o = {}) => new THREE.MeshBasicMaterial({ color, ...o });

// detail: multiply a tiling noise so ground / walls do not look flat up close
export function withDetail(mat, scale = 1.5, amt = 0.25, axes = 'xz') {
  mat.onBeforeCompile = (s) => {
    s.uniforms.dMap = { value: detailTex };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n vWP=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; uniform sampler2D dMap;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        float dt=texture2D(dMap,vWP.${axes}*${(scale * 0.25).toFixed(3)}).r*.6+texture2D(dMap,vWP.${axes}*${(scale * 0.07).toFixed(3)}+.3).r*.4;
        diffuseColor.rgb*=1.+(dt-.5)*${(amt * 2).toFixed(2)};`);
  };
  return mat;
}
export const detailTex = (() => {
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), im = g.createImageData(n, n);
  const per = (x, y, f) => { // tileable value noise
    const X = x * f / n, Y = y * f / n, xi = Math.floor(X), yi = Math.floor(Y), u = smooth(X - xi), v = smooth(Y - yi);
    const q = (a, b) => h2(((a % f) + f) % f + f, ((b % f) + f) % f + f * 3);
    return lerp(lerp(q(xi, yi), q(xi + 1, yi), u), lerp(q(xi, yi + 1), q(xi + 1, yi + 1), u), v);
  };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const v = per(x, y, 8) * 0.35 + per(x, y, 16) * 0.25 + per(x, y, 32) * 0.2 + per(x, y, 64) * 0.2;
    const k = (y * n + x) * 4, b = clamp((v - 0.5) * 1.7 + 0.5) * 255; im.data[k] = im.data[k + 1] = im.data[k + 2] = b; im.data[k + 3] = 255;
  }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
})();

// ---------- ink outline (inverted hull, constant screen thickness) ----------
const olCache = new Map();
export function inkMat(w = 1, color = '#1d1210') {
  const k = w + color; if (olCache.has(k)) return olCache.get(k);
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `
      vec4 mvPosition=vec4(transformed,1.); vec3 on=normal;
      #ifdef USE_INSTANCING
        mvPosition=instanceMatrix*mvPosition; on=mat3(instanceMatrix)*on;
      #endif
      mvPosition=modelViewMatrix*mvPosition; on=normalize(normalMatrix*on);
      float od=clamp(-mvPosition.z,.6,9.);
      mvPosition.xyz+=on*od*${(0.00215 * w).toFixed(6)};
      gl_Position=projectionMatrix*mvPosition;`).replace('#include <common>', '#include <common>\n');
  };
  m.customProgramCacheKey = () => 'ink' + k;
  olCache.set(k, m); return m;
}
export function ink(mesh, w = 1, geo = null) {
  const o = new THREE.Mesh(geo || mesh.geometry, inkMat(w)); o.castShadow = false; o.receiveShadow = false; o.userData.ink = true; mesh.add(o); return mesh;
}
export function mesh(geo, mat, { cast = true, recv = true, outline = 0, pos, rot, scale, parent } = {}) {
  const m = new THREE.Mesh(geo, typeof mat === 'string' ? toon(mat) : mat); m.castShadow = cast; m.receiveShadow = recv;
  if (outline) ink(m, outline);
  if (pos) m.position.set(...pos); if (rot) m.rotation.set(...rot); if (scale) typeof scale === 'number' ? m.scale.setScalar(scale) : m.scale.set(...scale);
  if (parent) parent.add(m); return m;
}

export function canvasTex(w, h, draw, { repeat, srgb = true, aniso = 4 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); } return t;
}

// rounded box
export function rbox(w, h, d, r = 0.05, seg = 2) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2; r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4);
  const a = w - 2 * r, b = h - 2 * r;
  s.moveTo(x + r, y + r); s.lineTo(x + r + a, y + r); s.lineTo(x + r + a, y + r + b); s.lineTo(x + r, y + r + b); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: seg, steps: 1 });
  g.translate(0, 0, -(d - 2 * r) / 2); return g;
}
// merge simple geometries (position/normal/uv/color) into one
export function merge(list) {
  let nv = 0, ni = 0; for (const g of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = new Float32Array(nv * 3).fill(1), idx = new Uint32Array(ni); let v = 0, k = 0;
  for (const g of list) {
    if (!g.attributes.normal) g.computeVertexNormals();
    pos.set(g.attributes.position.array, v * 3); nor.set(g.attributes.normal.array, v * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, v * 2); if (g.attributes.color) col.set(g.attributes.color.array, v * 3);
    if (g.index) for (let i = 0; i < g.index.count; i++) idx[k++] = g.index.getX(i) + v; else for (let i = 0; i < g.attributes.position.count; i++) idx[k++] = i + v;
    v += g.attributes.position.count;
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); o.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); o.setAttribute('color', new THREE.BufferAttribute(col, 3)); o.setIndex(new THREE.BufferAttribute(idx, 1)); return o;
}
const _c = new THREE.Color();
export function paint(g, color, jitter = 0, r = Math.random) { // constant vertex colour
  _c.set(color); const n = g.attributes.position.count, a = new Float32Array(n * 3), j = 1 + (r() - 0.5) * jitter;
  for (let i = 0; i < n; i++) { a[i * 3] = _c.r * j; a[i * 3 + 1] = _c.g * j; a[i * 3 + 2] = _c.b * j; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
export function xf(g, { p = [0, 0, 0], r = [0, 0, 0], s = 1 } = {}) {
  const m = new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), typeof s === 'number' ? V(s, s, s) : V(...s)); return g.applyMatrix4(m);
}
export function instances(geo, mat, list, { cast = true, recv = true, parent } = {}) {
  const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(); let hasC = false;
  list.forEach((q, i) => { o.position.set(...q.p); o.rotation.set(...(q.r || [0, 0, 0])); typeof q.s === 'object' ? o.scale.set(...q.s) : o.scale.setScalar(q.s ?? 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (q.c) { hasC = true; m.setColorAt(i, _c.set(q.c)); } });
  m.castShadow = cast; m.receiveShadow = recv; m.frustumCulled = false; if (hasC) m.instanceColor.needsUpdate = true; if (parent) parent.add(m); return m;
}
// place a unit cylinder (height 1, centred) between two points
const _d = V(), _up = V(0, 1, 0);
export function between(m, a, b, r0 = null) {
  _d.subVectors(b, a); const L = _d.length() || 1e-4; m.position.copy(a).addScaledVector(_d, 0.5); m.quaternion.setFromUnitVectors(_up, _d.multiplyScalar(1 / L)); m.scale.y = L; if (r0 != null) m.scale.x = m.scale.z = r0;
}
