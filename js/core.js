// Shared 3D toolkit: noise, geometry builder, plants, sky, water, weather, birds.
import * as T from '../vendor/three/three.min.js';
export { T };

/* ---------- shared uniforms & maths ---------- */
export const U = { time: { value: 0 }, wind: { value: 1 } };
export const rng = (seed) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi;
  const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return lerp(lerp(hash(xi, yi), hash(xi + 1, yi), a), lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), a), b);
}
export function fbm(x, y, o = 4) { let s = 0, a = 0.5; for (let i = 0; i < o; i++) { s += a * noise(x, y); x = x * 2.03 + 17; y = y * 2.03 + 9; a *= 0.5; } return s; }
export const col = (c) => (c && c.isColor ? c : new T.Color(c));
export const mix = (a, b, t) => col(a).clone().lerp(col(b), t);

/* ---------- Kit: merges many little shapes into one or two meshes ---------- */
const m4 = new T.Matrix4(), q4 = new T.Quaternion(), e4 = new T.Euler(), v1 = new T.Vector3(), v2 = new T.Vector3();
export class Kit {
  constructor() { this.parts = { std: [], glow: [], metal: [] }; this.stack = [new T.Matrix4()]; }
  get top() { return this.stack[this.stack.length - 1]; }
  // run fn inside a local transform
  at(x, y, z, ry, fn, s = 1, rx = 0, rz = 0) {
    const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), Array.isArray(s) ? new T.Vector3(...s) : new T.Vector3(s, s, s));
    this.stack.push(this.top.clone().multiply(m)); fn(this); this.stack.pop(); return this;
  }
  geo(g, color, o = {}) {
    g = g.index ? g.toNonIndexed() : g.clone();
    if (!o.keepNormals) g.computeVertexNormals();
    if (o.smooth) { g.deleteAttribute('normal'); g = smoothNormals(g); }
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k);
    const { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1 } = o;
    m4.compose(v1.set(x, y, z), q4.setFromEuler(e4.set(rx, ry, rz)), Array.isArray(s) ? v2.set(...s) : v2.set(s, s, s));
    g.applyMatrix4(m4.premultiply(this.top));
    if (!g.attributes.color) {
      const c = col(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
      const k = o.glow > 0 ? o.glow : 1;
      for (let i = 0; i < n; i++) { a[i * 3] = c.r * k; a[i * 3 + 1] = c.g * k; a[i * 3 + 2] = c.b * k; }
      g.setAttribute('color', new T.BufferAttribute(a, 3));
    }
    this.parts[o.glow ? 'glow' : o.metal ? 'metal' : 'std'].push(g);
    return this;
  }
  // y is always the BOTTOM of the shape
  box(w, h, d, c, x = 0, y = 0, z = 0, o = {}) { return this.geo(new T.BoxGeometry(w, h, d), c, { x, y: y + h / 2, z, ...o }); }
  cyl(r, h, c, x = 0, y = 0, z = 0, o = {}) { return this.geo(new T.CylinderGeometry(o.rt ?? r, r, h, o.seg || 12, 1), c, { x, y: y + h / 2, z, keepNormals: (o.seg || 12) > 8, ...o }); }
  cone(r, h, c, x = 0, y = 0, z = 0, o = {}) { return this.geo(new T.ConeGeometry(r, h, o.seg || 12), c, { x, y: y + h / 2, z, keepNormals: (o.seg || 12) > 8, ...o }); }
  ball(r, c, x = 0, y = 0, z = 0, o = {}) { return this.geo(new T.SphereGeometry(r, o.seg || 16, o.vseg || 12), c, { x, y, z, keepNormals: true, ...o }); }
  rock(r, c, x = 0, y = 0, z = 0, o = {}) {
    const g = new T.IcosahedronGeometry(r, 2), p = g.attributes.position, sd = o.seed || x * 3.1 + z * 7.7;
    for (let i = 0; i < p.count; i++) { v1.fromBufferAttribute(p, i); const k = 0.72 + 0.55 * noise(v1.x / r * 1.4 + sd, v1.y / r * 1.4 + v1.z / r * 1.7 + sd); p.setXYZ(i, v1.x * k, v1.y * k, v1.z * k); }
    return this.geo(g, c, { x, y, z, smooth: 1, ...o });
  }
  torus(R, r, c, x = 0, y = 0, z = 0, o = {}) { return this.geo(new T.TorusGeometry(R, r, o.ts || 8, o.seg || 24, o.arc || Math.PI * 2), c, { x, y, z, keepNormals: true, ...o }); }
  tube(pts, r, c, o = {}) { const cv = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)), !!o.closed); return this.geo(new T.TubeGeometry(cv, o.seg || pts.length * 5, r, o.rs || 6, !!o.closed), c, { keepNormals: true, ...o }); }
  beam(a, b, r, c, o = {}) {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), L = d.length();
    const g = new T.CylinderGeometry(o.r2 ?? r, r, L, o.seg || 6);
    g.applyMatrix4(new T.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), new T.Vector3(1, 1, 1)));
    return this.geo(g, c, o);
  }
  shape(pts, depth, c, o = {}) { const s = new T.Shape(pts.map((p) => new T.Vector2(...p))); return this.geo(new T.ExtrudeGeometry(s, { depth, bevelEnabled: false }), c, o); }
  lathe(pts, c, o = {}) { return this.geo(new T.LatheGeometry(pts.map((p) => new T.Vector2(...p)), o.seg || 24), c, { keepNormals: true, ...o }); }

  /* Curved East-Asian roof. outer/inner = [halfW, halfD]; sides>4 → polygon with radius outer[0] */
  roof(o) {
    const { w = 4, d = 4, rw = 1, rd = 0, h = 1.2, y = 0, up = 0.35, n = 4, color = '#d98a2b', trim = '#b8352a', cols = 10, rows = 6, curve = 1.6, x = 0, z = 0, ridge = true, under = '#7a2a1c' } = o;
    const corner = (hw, hd) => n === 4 ? [[hw, hd], [-hw, hd], [-hw, -hd], [hw, -hd]] : Array.from({ length: n }, (_, i) => { const a = (i + 0.5) / n * Math.PI * 2; return [Math.cos(a) * hw, Math.sin(a) * hd]; });
    const A = corner(w / 2, d / 2), B = corner(rw / 2, rd / 2), pos = [], cl = [], c1 = col(color), c2 = c1.clone().multiplyScalar(0.72);
    const P = (i, u, t) => {
      const a = A[i], b = A[(i + 1) % n], c = B[i], e = B[(i + 1) % n], k = Math.abs(2 * u - 1);
      const ox = lerp(a[0], b[0], u), oz = lerp(a[1], b[1], u), ix = lerp(c[0], e[0], u), iz = lerp(c[1], e[1], u);
      return [x + lerp(ox, ix, t), y + h * Math.pow(t, curve) + up * Math.pow(k, 4) * Math.pow(1 - t, 2), z + lerp(oz, iz, t)];
    };
    for (let i = 0; i < n; i++) for (let a = 0; a < cols; a++) for (let b = 0; b < rows; b++) {
      const u0 = a / cols, u1 = (a + 1) / cols, t0 = b / rows, t1 = (b + 1) / rows;
      const q = [P(i, u0, t0), P(i, u0, t1), P(i, u1, t1), P(i, u0, t0), P(i, u1, t1), P(i, u1, t0)], cc = a % 2 ? c1 : c2;
      for (const p of q) { pos.push(...p); cl.push(cc.r, cc.g, cc.b); }
      // underside
      const cu = col(under); for (const p of [q[0], q[2], q[1], q[3], q[5], q[4]]) { pos.push(p[0], p[1] - 0.06 * h, p[2]); cl.push(cu.r, cu.g, cu.b); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cl, 3));
    this.geo(g, color, {});
    if (ridge) {
      const r = Math.max(0.035 * h, 0.012 * w);
      for (let i = 0; i < n; i++) { const pts = []; for (let b = 0; b <= 5; b++) pts.push(P(i, 0, b / 5)); pts[0][1] += r * 2; this.tube(pts, r, trim, { seg: 8, rs: 5 }); }
      for (let i = 0; i < n; i++) { const pts = []; for (let b = 0; b <= 8; b++) pts.push(P(i, b / 8, 0)); this.tube(pts, r * 0.8, trim, { seg: 10, rs: 4 }); }
      if (n === 4 && rw > 0.2) this.tube([[x - rw / 2 - r, y + h + r * 3, z], [x - rw / 4, y + h + r, z], [x + rw / 4, y + h + r, z], [x + rw / 2 + r, y + h + r * 3, z]], r * 1.5, trim, { seg: 10 });
    }
    return this;
  }
  build(o = {}) {
    const grp = new T.Group();
    const mk = (arr, mat) => { if (!arr.length) return; const g = T.mergeGeometries(arr, false); const m = new T.Mesh(g, mat); m.castShadow = mat !== M.glow && o.shadow !== false; m.receiveShadow = mat !== M.glow; grp.add(m); };
    mk(this.parts.std, o.mat || M.std); mk(this.parts.metal, M.metal); mk(this.parts.glow, M.glow);
    return grp;
  }
}
function smoothNormals(g) { // weld by position to average normals
  const p = g.attributes.position, map = new Map(), N = []; g.computeVertexNormals(); const n = g.attributes.normal;
  const key = (i) => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
  for (let i = 0; i < p.count; i++) { const k = key(i); let v = map.get(k); if (!v) map.set(k, v = new T.Vector3()); v.add(v1.fromBufferAttribute(n, i)); }
  for (let i = 0; i < p.count; i++) { v1.copy(map.get(key(i))).normalize(); n.setXYZ(i, v1.x, v1.y, v1.z); } return g;
}
export const M = {
  std: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, side: T.DoubleSide }),
  metal: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.6, side: T.DoubleSide }),
  glow: Object.assign(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: true }), { onBeforeCompile(s) { s.vertexShader = 'varying vec3 vGl;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGl=position;'); s.fragmentShader = 'varying vec3 vGl;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n { vec3 q=vGl*2.3; diffuseColor.rgb*=.82+.26*sin(q.x+sin(q.y*1.7+q.z))*sin(q.y*1.3+q.z*.7+1.); }'); } }),
};

/* ---------- canvas textures ---------- */
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
export { canvasTex };
const cache = {};
export const tex = {
  leaf: () => cache.leaf ||= canvasTex(256, 256, (g) => {
    const r = rng(7); g.fillStyle = 'rgba(160,170,150,0)'; g.clearRect(0, 0, 256, 256);
    for (let i = 0; i < 70; i++) {
      const a = r() * 6.28, d = Math.sqrt(r()) * 92, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, s = 15 + r() * 11, l = 150 + r() * 105 | 0;
      g.save(); g.translate(x, y); g.rotate(a + (r() - 0.5) * 1.8); g.fillStyle = `rgb(${l},${l},${l - 12})`;
      g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * 0.62, s, 0); g.quadraticCurveTo(0, s * 0.62, -s, 0); g.fill(); g.restore();
    }
  }),
  needle: () => cache.needle ||= canvasTex(256, 256, (g) => {
    const r = rng(9); g.clearRect(0, 0, 256, 256); g.lineCap = 'round';
    for (let k = 0; k < 9; k++) { const a = -0.9 + k * 0.225, bx = 128, by = 18; g.strokeStyle = '#8a8a7a'; g.lineWidth = 4;
      for (let i = 0; i < 42; i++) { const d = i * 5.2, x = bx + Math.sin(a) * d, y = by + Math.cos(a * 0.8) * d + d * d * 0.0007, l = 130 + r() * 120 | 0; g.strokeStyle = `rgb(${l},${l},${l - 10})`; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 30, y + 10 + r() * 14); g.stroke(); } }
  }),
  puff: () => cache.puff ||= canvasTex(256, 256, (g) => {
    const im = g.createImageData(256, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const d = Math.hypot(x - 128, y - 128) / 128, n = fbm(x / 34, y / 34, 5); const a = clamp(1 - d) ** 1.25 * smooth(0.22, 0.72, n + (1 - d) * 0.35); const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = a * 255; } g.putImageData(im, 0, 0);
  }),
  halo: () => cache.halo ||= canvasTex(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.2, 'rgba(255,255,255,.45)'); q.addColorStop(0.5, 'rgba(255,255,255,.12)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }),
  normals: () => { if (cache.nrm) return cache.nrm; const N = 256, h = new Float32Array(N * N), r = rng(3), waves = [];
    for (let i = 0; i < 46; i++) { const f = 2 + (r() * r() * 22), a = r() * 6.28; waves.push([Math.round(Math.cos(a) * f), Math.round(Math.sin(a) * f), r() * 6.28, 1 / (1 + f * 0.75)]); }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s = 0; for (const [a, b, p, k] of waves) s += k * Math.sin((a * x + b * y) / N * 6.2832 + p); h[y * N + x] = s; }
    const d = new Uint8Array(N * N * 4); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N], dy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x], l = Math.hypot(dx, dy, 0.55), i = (y * N + x) * 4; d[i] = 127 - dx / l * 127; d[i + 1] = 127 - dy / l * 127; d[i + 2] = 127 + 0.55 / l * 127; d[i + 3] = 255; }
    const t = new T.DataTexture(d, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return cache.nrm = t; },
};

/* ---------- foliage ---------- */
function windPatch(mat, { amp = 0.06, flutter = 0.03, gust = 0, sphereNormals = false } = {}) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTime = U.time;
    s.vertexShader = 'uniform float uTime;\nattribute float sway;\nvarying float vGust;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 wO = modelMatrix * vec4(0.,0.,0.,1.);
      #ifdef USE_INSTANCING
        wO = modelMatrix * instanceMatrix * vec4(0.,0.,0.,1.);
      #endif
      float ph = wO.x*.13 + wO.z*.17;
      float g1 = sin(uTime*1.1+ph) + .5*sin(uTime*2.3+ph*2.7);
      float gw = sin(wO.x*.11 + wO.z*.16 + uTime*1.7)*.5+.5; gw = gw*gw*(.55+.45*sin(wO.x*.031-wO.z*.02+uTime*.6));
      vGust = gw;
      transformed.x += sway*(g1*${amp.toFixed(3)} + gw*${gust.toFixed(3)});
      transformed.z += sway*(sin(uTime*.9+ph*1.4)*${(amp * 0.7).toFixed(3)} + gw*${(gust * 0.4).toFixed(3)});
      transformed += ${flutter.toFixed(3)}*min(sway,1.)*vec3(sin(uTime*4.1+position.y*5.+ph*9.),sin(uTime*5.3+position.x*6.+ph*5.),sin(uTime*4.7+position.z*6.));`);
    s.fragmentShader = 'varying float vGust;\n' + s.fragmentShader;
    if (gust > 0) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= .86+.34*vGust;');
    if (sphereNormals) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.; vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;');
  };
  mat.customProgramCacheKey = () => `wind${amp}${flutter}${gust}${sphereNormals}`;
  return mat;
}
let FM;
export const foliageMats = () => FM ||= {
  leaf: windPatch(new T.MeshLambertMaterial({ map: tex.leaf(), alphaTest: 0.5, side: T.DoubleSide, vertexColors: true }), { sphereNormals: true }),
  needle: windPatch(new T.MeshLambertMaterial({ map: tex.needle(), alphaTest: 0.45, side: T.DoubleSide, vertexColors: true }), { amp: 0.035, sphereNormals: true }),
  frond: windPatch(new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }), { amp: 0.09, flutter: 0.02 }),
  wood: windPatch(new T.MeshLambertMaterial({ vertexColors: true }), { flutter: 0 }),
  grass: windPatch(new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }), { amp: 0.05, flutter: 0.015, gust: 0.3, sphereNormals: true }),
};
function bufGeo(a) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(a.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(a.n, 3)); if (a.uv) g.setAttribute('uv', new T.Float32BufferAttribute(a.uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(a.c, 3)); g.setAttribute('sway', new T.Float32BufferAttribute(a.s, 1)); return g; }
// leaf cards scattered over ellipsoid blobs: [x,y,z,rx,ry,count]
function cards(blobs, size, seed, { droop = 0, dark = 0.45 } = {}) {
  const r = rng(seed), a = { p: [], n: [], uv: [], c: [], s: [] }, X = new T.Vector3(), Y = new T.Vector3(), C = new T.Vector3(), N = new T.Vector3(), Q = new T.Quaternion(), E = new T.Euler();
  for (const [bx, by, bz, rx, ry, cnt] of blobs) for (let i = 0; i < cnt; i++) {
    const th = r() * 6.283, ph = Math.acos(1 - 2 * r()), d = 0.55 + 0.45 * Math.cbrt(r());
    N.set(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)); C.set(bx + N.x * rx * d, by + N.y * ry * d, bz + N.z * rx * d);
    const sz = size * (0.75 + r() * 0.5); Q.setFromEuler(E.set(droop ? -0.5 + r() * 0.6 : (r() - 0.5) * 3, th + (r() - 0.5), droop ? 0 : (r() - 0.5) * 3, 'YXZ'));
    X.set(sz, 0, 0).applyQuaternion(Q); Y.set(0, sz, 0).applyQuaternion(Q); if (droop) C.y -= sz * 0.4;
    const sh = clamp(dark + (1 - dark) * (0.5 + 0.5 * N.y) * (0.5 + 0.5 * d) + (r() - 0.5) * 0.12, 0.2, 1.1);
    const nn = N.clone(); nn.y += 0.35; nn.normalize();
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { a.p.push(C.x + X.x * (u - 0.5) * 2 + Y.x * (v - 0.5) * 2, C.y + X.y * (u - 0.5) * 2 + Y.y * (v - 0.5) * 2, C.z + X.z * (u - 0.5) * 2 + Y.z * (v - 0.5) * 2); a.n.push(nn.x, nn.y, nn.z); a.uv.push(u, v); a.c.push(sh, sh, sh); a.s.push(Math.max(0.15, C.y * 0.22)); }
  }
  return bufGeo(a);
}
function trunk(segs, colr = '#5b4636') { // segs: [[x,y,z,r],...] lists of polylines
  const k = new Kit(); for (const s of segs) for (let i = 0; i < s.length - 1; i++) k.beam(s[i].slice(0, 3), s[i + 1].slice(0, 3), s[i][3], mix(colr, '#2c2019', 0.25), { r2: s[i + 1][3], seg: 7, keepNormals: true });
  const g = T.mergeGeometries(k.parts.std), p = g.attributes.position, s = new Float32Array(p.count); for (let i = 0; i < p.count; i++) s[i] = Math.max(0, p.getY(i) * 0.08); g.setAttribute('sway', new T.BufferAttribute(s, 1)); return g;
}
function frondGeo({ count = 16, len = 2.2, w = 0.5, y = 5, droop = 1.1, seed = 1, col1 = '#3d6b2c', col2 = '#8fae4b', bx = 0 }) {
  const r = rng(seed), a = { p: [], n: [], c: [], s: [] }, c1 = col(col1), c2 = col(col2);
  for (let i = 0; i < count; i++) { const az = i / count * 6.283 + r() * 0.4, el = 0.15 + r() * 1.0, L = len * (0.8 + r() * 0.35), n = 7; let x = 0, yy = 0, ang = el; const pts = []; for (let j = 0; j <= n; j++) { pts.push([x, yy]); x += Math.cos(ang) * L / n; yy += Math.sin(ang) * L / n; ang -= droop * 2 / n * (0.7 + j * 0.12); }
    const ca = Math.cos(az), sa = Math.sin(az);
    for (let j = 0; j < n; j++) for (const side of [1, -1]) { // feathery leaflets
      for (let f = 0; f < 2; f++) { const t = (j + f * 0.5) / n, q = lerp(pts[j][0], pts[j + 1][0], f * 0.5), qy = lerp(pts[j][1], pts[j + 1][1], f * 0.5), ww = w * Math.sin(Math.PI * (0.15 + t * 0.8)) * 1.3, nx = lerp(pts[j][0], pts[j + 1][0], f * 0.5 + 0.35), ny = lerp(pts[j][1], pts[j + 1][1], f * 0.5 + 0.35); const tipx = q + L * 0.12, tipy = qy - ww * 0.45;
        const V = [[q, qy, 0], [nx, ny, 0], [tipx, tipy, side * ww]]; const cc = c1.clone().lerp(c2, t * 0.8 + r() * 0.2);
        for (const [vx, vy, vz] of V) { a.p.push(bx + vx * ca - vz * sa, y + vy, vx * sa + vz * ca); const nn = new T.Vector3(ca * 0.4, 0.9, sa * 0.4).normalize(); a.n.push(nn.x, nn.y, nn.z); a.c.push(cc.r, cc.g, cc.b); a.s.push(0.5 + vx * 0.5); } } } }
  return bufGeo(a);
}
const PL = {};
export const plants = {
  // each → [{geo, mat}], 1 unit ≈ 1 m
  broad: () => PL.broad ||= [{ geo: trunk([[[0, -0.5, 0, 0.32], [0.1, 1.6, 0, 0.24], [0.3, 3.2, 0.1, 0.16]], [[0.1, 1.8, 0, 0.16], [-1.1, 3.4, 0.3, 0.07]], [[0.15, 2, 0, 0.14], [0.9, 3.4, -0.7, 0.06]]]), mat: 'wood' }, { geo: cards([[0.2, 4.6, 0, 1.7, 1.4, 70], [-1.2, 3.9, 0.4, 1.3, 1, 40], [1.2, 3.9, -0.6, 1.3, 1, 40], [0, 3.8, 1, 1.2, 0.9, 30]], 0.6, 11), mat: 'leaf', tint: true }],
  round: () => PL.round ||= [{ geo: trunk([[[0, -0.5, 0, 0.26], [0, 2, 0, 0.17], [0, 3, 0, 0.1]]]), mat: 'wood' }, { geo: cards([[0, 3.8, 0, 1.6, 1.7, 86], [0.6, 2.9, 0.5, 1.1, 0.9, 26]], 0.58, 5), mat: 'leaf', tint: true }],
  banyan: () => PL.banyan ||= [{ geo: trunk([[[0, -0.5, 0, 0.7], [0, 2, 0, 0.5], [0.4, 3.5, 0, 0.35]], [[0, 1.6, 0, 0.35], [-2, 3.8, 0.5, 0.16]], [[0, 1.8, 0, 0.35], [2, 3.9, -0.6, 0.16]], [[1.4, 3.4, 0, 0.06], [1.5, 0, 0, 0.05]], [[-1.4, 3.3, 0.3, 0.06], [-1.3, 0, 0.3, 0.05]], [[0, 2, 0, 0.3], [0.6, 4, 1.9, 0.12]]]), mat: 'wood' }, { geo: cards([[0, 5.4, 0, 2.6, 1.3, 50], [-2.3, 4.5, 0.6, 1.8, 1, 30], [2.3, 4.6, -0.6, 1.8, 1, 30], [0.5, 4.5, 2, 1.7, 0.9, 26], [0, 4.5, -1.9, 1.7, 0.9, 22]], 0.68, 21), mat: 'leaf', tint: true }],
  cypress: () => PL.cypress ||= [{ geo: trunk([[[0, -1, 0, 0.6], [0, 1, 0, 0.42], [0, 8, 0, 0.27], [0, 15.5, 0, 0.06]]], '#6b4632'), mat: 'wood' }, { geo: cards([[0, 15, 0, 0.5, 1.2, 10], [0, 13, 0, 1.1, 1, 16], [0, 11, 0, 1.6, 1, 20], [0, 9, 0, 2.0, 0.9, 22], [0, 7.2, 0, 2.2, 0.7, 18], [0, 5.6, 0, 2.1, 0.5, 10]], 1.05, 31, { droop: 1, dark: 0.35 }), mat: 'needle', tint: true }],
  bush: () => PL.bush ||= [{ geo: cards([[0, 0.8, 0, 1.2, 0.85, 44]], 0.46, 41, { dark: 0.35 }), mat: 'leaf', tint: true }],
  canopy: () => PL.canopy ||= [{ geo: cards([[0, 1.6, 0, 2.4, 2.0, 13]], 1.75, 43, { dark: 0.3 }), mat: 'leaf', tint: true }],
  palm: () => PL.palm ||= [{ geo: trunk([[[0, -0.5, 0, 0.26], [0.3, 1.8, 0, 0.17], [0.45, 3.6, 0, 0.14], [0.4, 5.6, 0, 0.12]]], '#8a7358'), mat: 'wood' }, { geo: frondGeo({ y: 5.6, bx: 0.4, count: 17, len: 2.7, w: 0.55 }), mat: 'frond', tint: true }],
  betel: () => PL.betel ||= [{ geo: trunk([[[0, -0.5, 0, 0.13], [0.05, 4, 0, 0.1], [0, 8.6, 0, 0.08]]], '#a39a86'), mat: 'wood' }, { geo: frondGeo({ y: 8.5, count: 10, len: 1.7, w: 0.42, seed: 5, droop: 0.9, col1: '#2f5f2a', col2: '#78a043' }), mat: 'frond', tint: true }],
  pine: () => PL.pine ||= [{ geo: trunk([[[0, -0.5, 0, 0.22], [0.3, 1.6, 0, 0.16], [0, 3, 0.1, 0.12], [0.5, 4.4, 0, 0.05]], [[0.2, 2, 0, 0.1], [-1.2, 2.8, 0, 0.04]]], '#4c392e'), mat: 'wood' }, { geo: cards([[0.5, 4.6, 0, 1.3, 0.4, 16], [-1.3, 3, 0, 0.9, 0.3, 10], [1, 3.5, 0.3, 1, 0.35, 12]], 0.55, 61), mat: 'leaf', tint: true }],
  grass: () => PL.grass ||= [{ geo: tuft(8, 0.5, 0.35, 3), mat: 'grass', tint: true }],
  rice: () => PL.rice ||= [{ geo: tuft(15, 0.85, 0.5, 4, true), mat: 'grass', tint: true }],
  reed: () => PL.reed ||= [{ geo: tuft(9, 1.7, 0.4, 6, true), mat: 'grass', tint: true }],
};
function tuft(n, h, w, seed, heads) {
  const r = rng(seed), a = { p: [], n: [], c: [], s: [] };
  for (let i = 0; i < n; i++) { const x = (r() - 0.5) * w, z = (r() - 0.5) * w, an = r() * 6.28, hh = h * (0.7 + r() * 0.5), b = 0.016 + h * 0.012, lx = Math.cos(an) * hh * 0.3, lz = Math.sin(an) * hh * 0.3, px = -Math.sin(an) * b, pz = Math.cos(an) * b;
    const B1 = [x - px, 0, z - pz], B2 = [x + px, 0, z + pz], m1 = [x + lx * 0.4 - px * 0.8, hh * 0.6, z + lz * 0.4 - pz * 0.8], m2 = [x + lx * 0.4 + px * 0.8, hh * 0.6, z + lz * 0.4 + pz * 0.8], t = [x + lx, hh, z + lz];
    const put = (v) => { a.p.push(...v); a.n.push(0, 1, 0); const k = v[1] / h; const s = 0.5 + 0.5 * k; a.c.push(s * (heads && k > 0.75 ? 1.3 : 1), s, s * (heads && k > 0.75 ? 0.6 : 0.9)); a.s.push(k * h); };
    [B1, B2, m1, B2, m2, m1, m1, m2, t].forEach(put); }
  return bufGeo(a);
}
// list: [{x,y,z,s,r,c}]
export function scatter(kind, list, o = {}) {
  const g = new T.Group(), mats = foliageMats(), d = new T.Object3D(), white = new T.Color(1, 1, 1);
  if (!list.length) return g;
  for (const part of plants[kind]()) {
    const m = new T.InstancedMesh(part.geo, mats[part.mat], list.length);
    list.forEach((p, i) => { d.position.set(p.x, p.y, p.z); d.rotation.set(0, p.r || 0, 0); const s = p.s || 1; d.scale.set(s, s * (p.sy || 1), s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.setColorAt(i, part.tint && p.c ? p.c : white); });
    m.castShadow = o.shadow !== false; m.receiveShadow = o.receive !== false; m.frustumCulled = false; g.add(m);
  }
  return g;
}

/* ---------- terrain & ridges ---------- */
export function terrain({ x0, x1, z0, z1, nx, nz, height, color, pow = 1, mat }) {
  const pos = new Float32Array((nx + 1) * (nz + 1) * 3), c = new Float32Array(pos.length), idx = [];
  for (let j = 0, k = 0; j <= nz; j++) for (let i = 0; i <= nx; i++, k += 3) { const x = lerp(x0, x1, i / nx), z = lerp(z0, z1, Math.pow(j / nz, pow)); pos[k] = x; pos[k + 1] = height(x, z); pos[k + 2] = z; }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; z1 < z0 ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal; for (let k = 0; k < pos.length; k += 3) { const q = color(pos[k], pos[k + 2], pos[k + 1], n.array[k + 1]); c[k] = q.r; c[k + 1] = q.g; c[k + 2] = q.b; }
  g.setAttribute('color', new T.BufferAttribute(c, 3));
  const m = new T.Mesh(g, mat || new T.MeshLambertMaterial({ vertexColors: true })); m.receiveShadow = true; return m;
}
// painted mountain silhouette with mist at its feet
export function ridge({ x0 = -1400, x1 = 2200, z = -700, base = 0, h = 160, color = '#5f7f90', mist = '#cfe0e6', seed = 1, freq = 0.004, n = 420, rough = 1, shape }) {
  const p = [], c = [], idx = [], cm = col(mist), cc = col(color);
  for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n); const f = fbm(x * freq + seed * 31, seed * 7, 5) * 1.05 + (Math.abs(fbm(x * freq * 4 + seed * 11, 3, 3) - 0.45)) * 0.22 * rough; const top = base + h * (shape ? shape(x, f) : f);
    for (let j = 0; j <= 5; j++) { const t = j / 5; p.push(x, lerp(base - 30, top, t), z); const q = cm.clone().lerp(cc, smooth(0.05, 1, t)); c.push(q.r, q.g, q.b); }
    if (i < n) for (let j = 0; j < 5; j++) { const a = i * 6 + j, b = a + 6; idx.push(a, b, a + 1, b, b + 1, a + 1); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(idx);
  const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, fog: false, side: T.DoubleSide })); m.frustumCulled = false; return m;
}

/* ---------- sky ---------- */
export function makeSky() {
  const u = { uTime: U.time, top: { value: new T.Color() }, hor: { value: new T.Color() }, low: { value: new T.Color() }, sunDir: { value: new T.Vector3(0, 1, 0) }, sunCol: { value: new T.Color() }, sunSize: { value: 1 }, stars: { value: 0 }, cloud: { value: 0.5 }, cLit: { value: new T.Color() }, cDark: { value: new T.Color() }, moon: { value: 0 } };
  const m = new T.Mesh(new T.SphereGeometry(3000, 48, 32), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: true, fog: false, uniforms: u,
    vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 d; uniform float uTime,stars,cloud,sunSize,moon; uniform vec3 top,hor,low,sunDir,sunCol,cLit,cDark;
    float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
    float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n2(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
    void main(){ vec3 v=normalize(d); float e=max(v.y,0.); vec3 c=mix(hor,top,1.-exp(-e*3.6)); if(v.y<0.) c=mix(hor,low,smoothstep(0.,-.25,v.y));
      float sd=max(dot(v,normalize(sunDir)),0.); c+=sunCol*(pow(sd,6.)*.22+pow(sd,40.)*.35);
      float disc=smoothstep(1.-.0009*sunSize,1.-.0006*sunSize,sd); c+=sunCol*disc*(moon>.5?1.3:4.);
      vec2 sp=vec2(atan(v.x,-v.z),asin(clamp(v.y,-1.,1.)));
      if(stars>0.){vec2 g=sp*90.;vec2 id=floor(g);float r=h2(id);vec2 o=fract(g)-.5-vec2(h2(id+3.)-.5,h2(id+7.)-.5)*.7;float tw=.6+.4*sin(uTime*(1.+r*3.)+r*40.);c+=stars*step(.86,r)*smoothstep(.11,.0,length(o))*tw*(r-.8)*7.*smoothstep(.0,.2,v.y);
        float mw=fb(vec2(sp.x*2.+sp.y*1.2,sp.y*3.-sp.x*.9)); float band=exp(-pow((sp.y-.65-sp.x*.35)*3.,2.)); c+=stars*band*mw*mw*vec3(.16,.17,.28);}
      if(cloud>0.){ vec2 q=vec2(sp.x*2.6+uTime*.006,sp.y*8.); float w=fb(q*1.1+fb(q*.7+uTime*.004)*1.3); float m=smoothstep(.78-cloud*.42,.95-cloud*.3,w+.12*exp(-abs(sp.y-.22)*7.))*smoothstep(-.01,.07,v.y)*smoothstep(1.3,.5,sp.y);
        float lit=clamp((w-fb((q+vec2(.12,.22))*1.1+fb(q*.7+uTime*.004)*1.3))*3.2+.5,0.,1.); vec3 cc=mix(cDark,cLit,lit); cc+=sunCol*pow(sd,8.)*.35; c=mix(c,cc,m*.88);}
      gl_FragColor=vec4(c,1.);} ` }));
  m.renderOrder = -10; m.frustumCulled = false; m.userData.u = u; return m;
}

/* ---------- ocean (cheap analytic) and mirror water ---------- */
const FOGU = () => T.UniformsUtils.clone(T.UniformsLib.fog);
export function ocean({ x0, x1, z0, z1, nx = 80, nz = 60, y = 0, deep = '#0e4f70', shallow = '#2fb3b0', sky = '#bcdcec', sun = [0.3, 0.4, -1], sunCol = '#fff2d8', depth, foam = 1, scale = 1, glitter = 1 }) {
  const pos = [], dp = [], idx = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(x0, x1, i / nx), z = lerp(z0, z1, Math.pow(j / nz, 1.6)); pos.push(x, y, z); dp.push(depth ? clamp(y - depth(x, z), -2, 60) : 60); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('dep', new T.Float32BufferAttribute(dp, 1)); g.setIndex(idx);
  const u = { ...FOGU(), uTime: U.time, deep: { value: col(deep) }, shal: { value: col(shallow) }, skyc: { value: col(sky) }, sun: { value: new T.Vector3(...sun).normalize() }, sunc: { value: col(sunCol) }, nm: { value: tex.normals() }, foam: { value: foam }, sc: { value: scale }, gl: { value: glitter } };
  const m = new T.Mesh(g, new T.ShaderMaterial({ fog: true, uniforms: u, side: T.DoubleSide,
    vertexShader: `attribute float dep; varying float vD; varying vec3 wp; #include <fog_pars_vertex>
      void main(){ vD=dep; vec4 w=modelMatrix*vec4(position,1.); wp=w.xyz; vec4 mvPosition=viewMatrix*w; gl_Position=projectionMatrix*mvPosition; #include <fog_vertex>
      }`.replace(/#include/g, '\n#include').replace(/>\s/g, '>\n'),
    fragmentShader: `uniform float uTime,foam,sc,gl; uniform vec3 deep,shal,skyc,sun,sunc; uniform sampler2D nm; varying float vD; varying vec3 wp;
#include <fog_pars_fragment>
      vec3 N(vec2 p){ return texture2D(nm,p).xyz*2.-1.; }
      void main(){ vec2 p=wp.xz*sc; vec3 a=N(p*.013+uTime*vec2(.006,.011))+N(p*.047-uTime*vec2(.013,.009))*.9+N(p*.17+uTime*vec2(.02,-.03))*.45; 
        vec3 v=cameraPosition-wp; float dist=length(v); v/=dist; vec3 n=normalize(vec3(a.x,3.4+dist*.006,a.y));
        float fr=.04+.96*pow(1.-max(dot(n,v),0.),5.); float shallow=exp(-max(vD,0.)*.16); vec3 c=mix(deep,shal,shallow*.9); c=mix(c,skyc,clamp(fr,0.,.82));
        vec3 hv=normalize(v+sun); c+=sunc*gl*(pow(max(dot(normalize(vec3(a.x,2.1,a.y)),hv),0.),220.)*2.6+pow(max(dot(n,hv),0.),30.)*.12);
        float nz=N(wp.xz*.06+uTime*.01).x*.5+.5; float w=vD+sin(uTime*.7+wp.x*.06)*.5; float f=smoothstep(1.3,.1,w+nz*.7); float lin=smoothstep(.16,0.,abs(fract(w*.22-uTime*.06)-.5)-.0)*smoothstep(9.,1.,vD)*smoothstep(.45,.7,nz); 
        c=mix(c,vec3(1.),clamp(f*.9+lin*.55,0.,1.)*foam*step(-1.9,vD)); c=mix(c,vec3(1.),foam*.28*smoothstep(.9,1.25,a.x*a.y*1.4+.2)*smoothstep(400.,40.,dist));
        gl_FragColor=vec4(c,1.);
#include <fog_fragment>
      }` })); m.frustumCulled = false; return m;
}
export function mirror({ w, d, x = 0, y = 0, z = 0, color = '#1c4a44', sun = [0, 1, -1], sunCol = '#ffffff', distort = 2.2, size = 1, res = 640, alpha = 1 }) {
  const m = new T.Water(new T.PlaneGeometry(w, d), { textureWidth: res, textureHeight: res, waterNormals: tex.normals(), sunDirection: new T.Vector3(...sun).normalize(), sunColor: col(sunCol), waterColor: col(color), distortionScale: distort, fog: true, alpha });
  m.material.uniforms.size.value = size; m.material.uniforms.time = U.slow; m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.frustumCulled = false; return m;
}
U.slow = { value: 0 };

/* ---------- soft sprites: mist, steam, clouds, halos ---------- */
export function puffs(list, { color = '#ffffff', opacity = 0.5, rise = 0, speed = 0.1, drift = 0.6, add = false, map, grow = 0, flat = 1, fog = true, near = 4, flicker = 0 } = {}) {
  const g = new T.InstancedBufferGeometry(); g.index = new T.PlaneGeometry(1, 1).index; const pl = new T.PlaneGeometry(1, 1); g.setAttribute('position', pl.attributes.position); g.setAttribute('uv', pl.attributes.uv);
  const off = new Float32Array(list.length * 4), ex = new Float32Array(list.length * 4), r = rng(list.length + 3);
  list.forEach((p, i) => { off.set([p.x, p.y, p.z, p.s || 1], i * 4); const c = col(p.c || color); ex.set([r(), c.r, c.g, c.b], i * 4); });
  g.setAttribute('off', new T.InstancedBufferAttribute(off, 4)); g.setAttribute('ex', new T.InstancedBufferAttribute(ex, 4)); g.instanceCount = list.length;
  const u = { ...FOGU(), uTime: U.time, mp: { value: map || tex.puff() }, op: { value: opacity } };
  const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, fog, uniforms: u, blending: add ? T.AdditiveBlending : T.NormalBlending,
    vertexShader: `attribute vec4 off,ex; uniform float uTime; varying vec2 vUv; varying vec3 vC; varying float vA;
#include <fog_pars_vertex>
      void main(){ vUv=uv; vC=ex.yzw; float k=${rise ? `fract(uTime*${speed.toFixed(3)}+ex.x)` : '0.'}; vec3 o=off.xyz; o.y+=k*${rise.toFixed(2)}; o.x+=sin(uTime*.23+ex.x*20.+k*3.)*${drift.toFixed(2)}; 
      float s=off.w*(1.+k*${grow.toFixed(2)}); float an=${add ? '0.' : 'ex.x*6.28+uTime*.02*(ex.x-.5)'}; mat2 R=mat2(cos(an),-sin(an),sin(an),cos(an)); vec4 mvPosition=viewMatrix*modelMatrix*vec4(o,1.); vA=${rise ? 'smoothstep(0.,.15,k)*smoothstep(1.,.35,k)' : '1.'}*smoothstep(0.,${near.toFixed(1)},-mvPosition.z); ${flicker ? `vA*=1.-${flicker.toFixed(2)}*(.5+.5*sin(uTime*(3.+ex.x*5.)+ex.x*50.));` : ''}
      mvPosition.xy+=R*position.xy*s*vec2(1.,${flat.toFixed(2)}); gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D mp; uniform float op; varying vec2 vUv; varying vec3 vC; varying float vA;
#include <fog_pars_fragment>
      void main(){ float a=texture2D(mp,vUv).a; gl_FragColor=vec4(vC,a*op*vA);
#include <fog_fragment>
      }` })); m.frustumCulled = false; m.renderOrder = 5; m.userData.u = u; return m;
}
export const halos = (list, o = {}) => puffs(list, { add: true, map: tex.halo(), opacity: 0.55, drift: 0, fog: false, near: 0.5, ...o });

/* falling bits: rain, leaves, petals, fireflies */
export function rain({ n = 1800, box = [60, 24, 50], len = 0.9, color = '#b9cde0', opacity = 0.28, wind = 0.12 }) {
  const p = [], q = [], r = rng(5); for (let i = 0; i < n; i++) { const x = (r() - 0.5) * box[0], y = r() * box[1], z = -2 - r() * box[2], s = 0.8 + r() * 0.6; p.push(x, y, z, x, y, z); q.push(0, s, 1, s); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('q', new T.Float32BufferAttribute(q, 2));
  const m = new T.LineSegments(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.time, c: { value: col(color) } }, vertexShader: `attribute vec2 q; uniform float uTime; varying float a; void main(){ vec3 o=position; float y=mod(o.y-uTime*15.*q.y,${box[1].toFixed(1)})-${(box[1] * 0.45).toFixed(1)}; o.y=y+q.x*${len.toFixed(2)}; o.x+=(y+q.x*${len.toFixed(2)})*-${wind.toFixed(2)}; a=1.-q.x*.8; gl_Position=projectionMatrix*modelViewMatrix*vec4(o,1.);}`, fragmentShader: `uniform vec3 c; varying float a; void main(){ gl_FragColor=vec4(c,a*${opacity.toFixed(2)}); }` })); m.frustumCulled = false; return m;
}
export function flakes({ n = 60, box = [30, 12, 30], size = 0.12, colors = ['#e2622e', '#e9a13b'], fall = 0.6, glow = false }) {
  const pl = new T.PlaneGeometry(1, 0.7), g = new T.InstancedBufferGeometry(); g.index = pl.index; g.setAttribute('position', pl.attributes.position); const a = [], c = [], r = rng(13);
  for (let i = 0; i < n; i++) { a.push((r() - 0.5) * box[0], r() * box[1], -1 - r() * box[2], r()); const k = col(colors[i % colors.length]); c.push(k.r * (glow ? 2.5 : 1), k.g * (glow ? 2.5 : 1), k.b * (glow ? 2.5 : 1)); }
  g.setAttribute('a', new T.InstancedBufferAttribute(new Float32Array(a), 4)); g.setAttribute('cc', new T.InstancedBufferAttribute(new Float32Array(c), 3)); g.instanceCount = n;
  const m = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, transparent: glow, uniforms: { uTime: U.time }, vertexShader: `attribute vec4 a; attribute vec3 cc; uniform float uTime; varying vec3 c; varying float k; void main(){ c=cc; k=${glow ? '.4+.6*sin(uTime*2.+a.w*40.)' : '1.'}; float t=uTime+a.w*50.; vec3 o=a.xyz; o.y=mod(o.y-t*${fall.toFixed(2)}*(.6+a.w),${box[1].toFixed(1)}); o.x+=sin(t*.9+a.w*9.)*1.2; o.z+=cos(t*.7+a.w*5.)*.8; float s=${size.toFixed(3)}; vec3 p=position*s; float b=t*2.2; p=vec3(p.x*cos(b),p.y*cos(b*.8)+p.x*sin(b)*.5,p.y*sin(b*.8)+p.x*sin(b)); gl_Position=projectionMatrix*modelViewMatrix*vec4(o+p,1.);}`, fragmentShader: 'varying vec3 c; varying float k; void main(){ gl_FragColor=vec4(c,clamp(k,0.,1.)); }' })); m.frustumCulled = false; return m;
}

/* ---------- birds ---------- */
let birdG; const birdMats = {};
function birdGeo() { if (birdG) return birdG; const p = [], w = [], tri = (a, b, c, wa) => { p.push(...a, ...b, ...c); w.push(...wa); };
  for (const s of [1, -1]) { tri([0, 0, -0.16], [s * 0.45, 0, -0.12], [0, 0, 0.2], [0, 0.45, 0]); tri([s * 0.45, 0, -0.12], [s * 0.5, 0, 0.1], [0, 0, 0.2], [0.45, 0.5, 0]); tri([s * 0.45, 0, -0.12], [s * 1.0, 0, 0.16], [s * 0.5, 0, 0.1], [0.45, 1, 0.5]); }
  tri([0, 0.05, -0.5], [0.07, 0, 0], [-0.07, 0, 0], [0, 0, 0]); tri([0.07, 0, 0], [0, 0.02, 0.5], [-0.07, 0, 0], [0, 0, 0]); tri([0, 0.1, 0], [0, 0, -0.5], [0, 0, 0.4], [0, 0, 0]);
  birdG = new T.BufferGeometry(); birdG.setAttribute('position', new T.Float32BufferAttribute(p, 3)); birdG.setAttribute('wing', new T.Float32BufferAttribute(w, 1)); return birdG; }
function birdMat(color) { return birdMats[color] ||= new T.ShaderMaterial({ side: T.DoubleSide, fog: true, uniforms: { ...FOGU(), uTime: U.time, c: { value: col(color) } }, vertexShader: `attribute float wing; uniform float uTime; varying float k;
#include <fog_pars_vertex>
 void main(){ float id=float(gl_InstanceID); vec3 o=position; float gl=smoothstep(-.3,.5,sin(uTime*.5+id*2.1)); float f=sin(uTime*(8.+mod(id,3.))+id*1.7)*mix(.25,1.,gl); o.y+=f*wing*.62; o.x*=1.-.18*abs(f)*wing; k=.78+.22*f*wing; vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(o,1.); gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`, fragmentShader: `uniform vec3 c; varying float k;
#include <fog_pars_fragment>
 void main(){ gl_FragColor=vec4(c*k,1.);
#include <fog_fragment>
}` }); }
const bo = new T.Object3D();
// flock crosses the view again and again, relative to the camera – keeps going while paused
export function flock({ n = 9, color = '#ffffff', size = 1, y = 12, z = -50, span = 140, period = 26, phase = 0, dir = 1, climb = 8, spread = 7 }) {
  const m = new T.InstancedMesh(birdGeo(), birdMat(color), n), r = rng(n * 7 + y | 0); m.frustumCulled = false; const off = Array.from({ length: n }, (_, i) => [-Math.abs(i - n / 2) * spread * 0.35 + (r() - 0.5) * spread, (r() - 0.5) * spread * 0.5, (i - n / 2) * spread * 0.3 + (r() - 0.5) * spread * 0.5, r()]);
  m.userData.tick = (t, cam) => { const u = (((t + phase) / period) % 1 + 1) % 1, x = (u - 0.5) * span * dir; for (let i = 0; i < n; i++) { const o = off[i], w = t * 0.6 + o[3] * 20; bo.position.set(cam.x + x + o[0] * dir + Math.sin(w) * 1.5, y + u * climb + o[1] + Math.sin(w * 1.3) * 0.8, z + o[2] + Math.sin(u * 5 + o[3]) * 4); bo.rotation.set(0.1, -Math.PI / 2 * dir + Math.sin(u * 5) * 0.2, Math.sin(w) * 0.25); bo.scale.setScalar(size * (0.85 + o[3] * 0.3)); bo.updateMatrix(); m.setMatrixAt(i, bo.matrix); } m.instanceMatrix.needsUpdate = true; };
  return m;
}
// perched birds that lift off and fly away in turn. spots: [[x,y,z],...]
export function takeoff({ spots, color = '#fff', size = 0.8, period = 16, dir = 1 }) {
  const m = new T.InstancedMesh(birdGeo(), birdMat(color), spots.length); m.frustumCulled = false;
  m.userData.tick = (t) => { spots.forEach((s, i) => { const grp = Math.floor(i / 3), u = ((t / period + grp * 0.37 + (i % 3) * 0.012) % 1) * period, f = Math.max(0, u - 5), k = Math.min(1, f / 1.5); const fold = k < 0.02 ? 0.35 : 1; bo.position.set(s[0] + dir * f * f * 0.55 + Math.sin(f + i) * k, s[1] + 0.3 + f * 1.5 * k + Math.sin(f * 2) * 0.2 * k, s[2] - f * f * 0.28); bo.rotation.set(k * 0.35, -Math.PI / 2 * dir + 0.45 * dir + i * 0.3 * (1 - k), 0); const fade = clamp((period - u) / 2) * clamp(u / 1.2); bo.scale.set(size * fold * fade, size * fade, size * fade); bo.updateMatrix(); m.setMatrixAt(i, bo.matrix); }); m.instanceMatrix.needsUpdate = true; };
  return m;
}

/* ---------- city blocks with lit windows ---------- */
export function windowMat({ lit = 0.5, warm = '#ffc877', cool = '#bfe0ff', glass = '#36465a', power = 1.4, cw = 2.4, ch = 3.2 } = {}) {
  const m = new T.MeshLambertMaterial({ vertexColors: false }); m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { lit: { value: lit }, warm: { value: col(warm) }, cool: { value: col(cool) }, glass: { value: col(glass) } });
    s.vertexShader = 'varying vec3 vWP; varying vec3 vWN; varying vec3 vIO;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n mat4 iMx=modelMatrix;\n#ifdef USE_INSTANCING\n iMx=modelMatrix*instanceMatrix;\n#endif\n vWP=(iMx*vec4(position,1.)).xyz; vWN=normalize(mat3(iMx)*normal); vIO=(iMx*vec4(0.,0.,0.,1.)).xyz;');
    s.fragmentShader = 'varying vec3 vWP; varying vec3 vWN; varying vec3 vIO; uniform float lit; uniform vec3 warm,cool,glass; float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if(abs(vWN.y)<.5){ float uu=abs(vWN.x)>.5?vWP.z:vWP.x; float sd=hh(floor(vIO.xz)); vec2 cell=vec2(${cw.toFixed(2)}*(.8+sd*.6),${ch.toFixed(2)}); vec2 g=vec2(uu,vWP.y)/cell; vec2 id=floor(g),f=fract(g); float w=step(.16,f.x)*step(f.x,sd>.6?.98:.84)*step(.28,f.y)*step(f.y,.82);
        float fw=fwidth(g.x)+fwidth(g.y); w=mix(w,.4,smoothstep(.5,1.4,fw)); diffuseColor.rgb=mix(diffuseColor.rgb,glass,w*.75); float r=hh(id+floor(vIO.xz)); float on=step(r,lit); totalEmissiveRadiance+=w*on*mix(warm,cool,step(.8,hh(id*1.7+3.)))*(.35+.9*hh(id+9.))*${power.toFixed(2)}; }`);
  }; m.customProgramCacheKey = () => `win${lit}${power}${cw}${ch}`; return m;
}
const BOX = new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
export function blocks(list, mat) { const m = new T.InstancedMesh(BOX, mat, list.length), d = new T.Object3D(); list.forEach((b, i) => { d.position.set(b.x, b.y || 0, b.z); d.scale.set(b.w, b.h, b.d); d.rotation.y = b.r || 0; d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.setColorAt(i, col(b.c)); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m; }

export function setLayer(o, l) { o.traverse((c) => c.layers.set(l)); return o; }
export function dispose(o) { const keep = new Set([...Object.values(M), ...Object.values(FM || {})]); const pg = new Set(Object.values(PL).flat().map((p) => p.geo)); o.traverse((c) => { if (c.geometry && !pg.has(c.geometry) && c.geometry !== BOX && c.geometry !== birdG) c.geometry.dispose(); const ms = c.material ? [].concat(c.material) : []; for (const m of ms) { if (m.userData.keep || keep.has(m) || Object.values(birdMats).includes(m)) continue; const rt = m.uniforms?.mirrorSampler?.value; if (rt?.dispose) rt.dispose(); m.dispose(); } if (c.isInstancedMesh) c.dispose(); }); }
