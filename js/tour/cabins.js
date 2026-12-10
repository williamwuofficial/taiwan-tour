// What you sit inside: train, bus, car, boat, café, hot spring. Eye is at the origin looking toward −z.
import { T, Kit, rng, puffs, setLayer, col, mix } from '../core.js';
import { lantern } from '../models.js';

function wall(k, { hw, hh, r, cx = 0, cy = 0, W = 8, H = 4, z = -1.3, d = 0.08, color, rim, extra = [] }) {
  const s = new T.Shape([[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]].map((p) => new T.Vector2(...p)));
  const hole = (x) => { const p = new T.Path(), a = x - hw, b = x + hw, c = cy - hh, e = cy + hh; p.moveTo(a + r, c); p.lineTo(b - r, c); p.quadraticCurveTo(b, c, b, c + r); p.lineTo(b, e - r); p.quadraticCurveTo(b, e, b - r, e); p.lineTo(a + r, e); p.quadraticCurveTo(a, e, a, e - r); p.lineTo(a, c + r); p.quadraticCurveTo(a, c, a + r, c); return p; };
  for (const x of [cx, ...extra]) { const h = hole(x); s.holes.push(h); const pts = h.getPoints(8).map((p) => [p.x, p.y, z + d]); k.tube(pts, 0.022, rim, { closed: true, seg: 160 }); k.tube(pts.map(([a, b, c]) => [a, b, c - d - 0.01]), 0.03, mix(rim, '#000', 0.5), { closed: true, seg: 160 }); }
  k.geo(new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 10 }), color, { z });
}
function curtain(color, x, w, h, y, z, seed) {
  const g = new T.PlaneGeometry(w, h, 40, 10), p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w, v = p.getY(i) / h, f = Math.sin(u * 30 + seed) * 0.5 + Math.sin(u * 47 + seed * 2) * 0.25, pinch = 1 - 0.35 * Math.exp(-((v + 0.22) ** 2) * 30); p.setX(i, u * w * pinch); p.setZ(i, f * 0.03); const q = col(color).clone().multiplyScalar(0.75 + f * 0.3); c.push(q.r, q.g, q.b); }
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); const m = new T.Mesh(g, CM); m.position.set(x, y, z); m.userData.swing = { z: 0.012, f: 1.3 }; return m;
}
const CM = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: T.DoubleSide });
export const cabinMat = CM;
function cup(k, x, y, z, c = '#e8ece4', tea = '#a8692c') { k.lathe([[0.02, 0], [0.032, 0.005], [0.045, 0.05], [0.05, 0.09], [0.046, 0.09], [0.04, 0.05], [0, 0.02]], c, { x, y, z }); k.cyl(0.044, 0.004, tea, x, y + 0.07, z, { seg: 18 }); }
function fin(k, ...more) { const g = k.build({ mat: CM, shadow: false }); g.traverse((o) => { o.receiveShadow = false; }); more.forEach((m) => m && g.add(m)); return setLayer(g, 1); }

export const cabins = {
  train() {
    const k = new Kit(), wallC = '#d9cdb6', trim = '#8a5a38';
    wall(k, { hw: 1.02, hh: 0.49, r: 0.14, cy: 0.06, color: wallC, rim: '#b9bec2', extra: [2.45, -2.45], W: 9 });
    k.box(9, 0.26, 0.05, trim, 0, -0.86, -1.22); k.box(9, 0.03, 0.16, '#6e4529', 0, -0.5, -1.18); k.box(9, 0.05, 0.3, '#c9bfa9', 0, 0.68, -1.15); k.beam([-4, 0.64, -0.95], [4, 0.64, -0.95], 0.014, '#c9cdd0', { metal: true });
    // fold-down table with bento and tea
    k.box(0.78, 0.028, 0.36, '#9a6840', 0.46, -0.5, -1.0); k.box(0.78, 0.04, 0.02, '#6e4529', 0.46, -0.51, -0.82); k.beam([0.46, -0.5, -0.95], [0.46, -0.85, -1.2], 0.018, '#8a8f94');
    k.box(0.27, 0.05, 0.18, '#e2c392', 0.34, -0.472, -0.98, { ry: 0.15 }); k.box(0.25, 0.012, 0.16, '#f4efe2', 0.34, -0.426, -0.98, { ry: 0.15 }); k.box(0.12, 0.022, 0.11, '#8a4a22', 0.375, -0.418, -0.99, { ry: 0.3 }); k.ball(0.028, '#f1d9a0', 0.27, -0.412, -0.95); k.ball(0.016, '#f2a52c', 0.27, -0.392, -0.945); k.box(0.07, 0.015, 0.06, '#5d9a4a', 0.26, -0.416, -1.02); k.beam([0.2, -0.46, -0.86], [0.5, -0.46, -0.84], 0.005, '#b07a42');
    cup(k, 0.72, -0.472, -0.98);
    const seat = (x, f) => { k.box(0.12, 0.95, 0.5, '#2f5a86', x, -1.0, -0.82, { rz: f * 0.12 }); k.box(0.13, 0.2, 0.42, '#f2eee2', x + f * -0.1, -0.22, -0.82, { rz: f * 0.12 }); k.box(0.5, 0.14, 0.55, '#2f5a86', x - f * -0.3, -0.98, -0.82); };
    seat(-1.16, 1); seat(1.2, -1);
    const st = puffs([0, 1, 2, 3].map((i) => ({ x: 0.72 + (i % 2) * 0.01, y: -0.39, z: -0.98, s: 0.07 })), { opacity: 0.3, rise: 0.22, speed: 0.22, drift: 0.015, grow: 1.2, fog: false, near: 0.1 });
    return fin(k, curtain('#3f6f9a', -0.97, 0.3, 1.06, 0.1, -1.16, 1), curtain('#3f6f9a', 1.06, 0.22, 1.06, 0.1, -1.16, 5), st);
  },
  bus() {
    const k = new Kit(); wall(k, { hw: 1.06, hh: 0.54, r: 0.09, cy: 0.1, color: '#c9d2c9', rim: '#22262a', extra: [2.4, -2.4], W: 9 });
    k.box(9, 0.05, 0.12, '#5c6660', 0, -0.49, -1.2); k.beam([-4, 0.56, -0.9], [4, 0.56, -0.9], 0.015, '#d7dadd', { metal: true }); k.beam([-0.98, -1.2, -0.95], [-0.98, 1, -0.95], 0.018, '#e7c344');
    for (const x of [0.98]) { k.box(0.5, 0.62, 0.13, '#c9583f', x + 0.15, -1.02, -0.78); k.at(x, -0.4, -0.85, 0, () => { k.box(0.13, 0.6, 0.48, '#c9583f', 0, -0.35, 0); k.box(0.15, 0.2, 0.36, '#f1eadb', 0, 0.08, 0); k.ball(0.1, '#c9583f', 0, 0.26, 0, { s: [0.7, 0.6, 2.2] }); }, 1, 0, 0.08); }
    k.box(0.3, 0.2, 0.02, '#3a6ea5', 0.7, -0.75, -1.2); const g = fin(k);
    for (const x of [-0.55, -0.05, 0.45]) { const q = new Kit(); q.box(0.025, 0.16, 0.012, '#3a3f44', 0, -0.16, 0); q.torus(0.06, 0.012, '#f2b93b', 0, -0.215, 0); const m = fin(q); m.position.set(x, 0.56, -0.9); m.userData.swing = { x: 0.05, z: 0.1, f: 2.1 + x }; g.add(m); }
    return setLayer(g, 1);
  },
  car() { // passenger seat on the right-hand side, car moves toward −x
    const k = new Kit(), dark = '#2a2d33'; // door
    const s = new T.Shape([[-2.2, -1.4], [2.2, -1.4], [2.2, 1.2], [-2.2, 1.2]].map((p) => new T.Vector2(...p))); const h = new T.Path([[-1.0, -0.42], [1.1, -0.36], [1.04, 0.36], [0.85, 0.53], [-0.28, 0.55], [-0.5, 0.44]].map((p) => new T.Vector2(...p))); s.holes.push(h);
    const w = new T.Path([[-2.15, -0.5], [-1.16, -0.46], [-0.62, 0.5], [-2.15, 0.5]].map((p) => new T.Vector2(...p))); s.holes.push(w); k.geo(new T.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: false }), dark, { z: -1.2 });
    for (const q of [h, w]) k.tube(q.getPoints(2).map((p) => [p.x, p.y, -1.13]), 0.02, '#0f1013', { closed: true, seg: 140 });
    k.box(2.3, 0.1, 0.2, '#50392c', 0.1, -0.62, -1.08); k.box(0.5, 0.05, 0.1, '#15171a', 0.3, -0.5, -1.02); k.box(0.14, 0.03, 0.06, '#c8ccd0', -0.5, -0.46, -1.08, { metal: true });
    // dashboard corner & mirror outside
    k.box(0.9, 0.3, 1.2, '#1f2226', -1.45, -0.86, -0.75); k.box(0.9, 0.05, 1.25, '#3b2c24', -1.42, -0.56, -0.75); k.cyl(0.09, 0.06, '#0f1013', -1.15, -0.62, -0.75, { rz: -1.2 }); k.at(-0.83, -0.36, -1.42, 0.5, () => { k.ball(0.17, '#f0b429', 0, 0.02, -0.02, { s: [1.15, 0.75, 0.5] }); k.box(0.3, 0.19, 0.01, '#9cc2d8', 0, -0.07, 0.075, { metal: true }); });
    const g = fin(k); const q = new Kit(); q.cyl(0.004, 0.2, '#b3231b', 0, -0.2, 0); q.box(0.1, 0.1, 0.02, '#d8382a', 0, -0.3, 0, { rz: Math.PI / 4 }); q.cyl(0.018, 0.13, '#d8382a', 0, -0.47, 0, { rt: 0.008 }); q.ball(0.016, '#e8c04a', 0, -0.33, 0); const m = fin(q); m.position.set(-0.66, 0.6, -1.0); m.userData.swing = { x: 0.1, z: 0.14, f: 2.3 }; g.add(m); return setLayer(g, 1);
  },
  boat() {
    const k = new Kit(), W = '#8a5a36'; for (const x of [-1.22, 1.22]) k.box(0.1, 2.6, 0.1, '#a5402c', x, -1.6, -1.3); k.box(7, 0.16, 0.18, W, 0, 0.6, -1.3); k.box(7, 0.06, 1.6, '#6b4328', 0, 0.74, -0.6); for (let i = 0; i < 24; i++) k.box(0.14, 0.12, 0.02, i % 2 ? '#e8ddc4' : '#c23a2c', -3.45 + i * 0.3, 0.5, -1.22);
    k.box(7, 0.07, 0.12, W, 0, -0.5, -1.3); k.box(7, 0.05, 0.06, W, 0, -0.95, -1.3); for (let i = 0; i < 24; i++) k.cyl(0.02, 0.45, '#c9a066', -3.45 + i * 0.3, -0.93, -1.3, { seg: 6 }); k.box(7, 0.1, 2, '#74492b', 0, -1.45, -0.6); const g = fin(k);
    for (const x of [-0.82, 0, 0.82]) { const q = new Kit(); q.cyl(0.004, 0.1, '#222', 0, -0.1, 0); lantern(q, 0, -0.21, 0, 0.085, 1.5); const m = fin(q); m.position.set(x, 0.6, -1.3); m.userData.swing = { z: 0.1, x: 0.07, f: 1.1 + Math.abs(x) * 0.1 }; g.add(m); }
    return setLayer(g, 1);
  },
  cafe() {
    const k = new Kit(), W = '#6a3f26', D = '#4a2a1a'; k.box(7, 0.1, 0.24, W, 0, -0.52, -1.3); k.box(7, 0.5, 0.14, D, 0, -1.02, -1.3); k.box(7, 0.14, 0.14, W, 0, 0.58, -1.3); k.box(7, 1, 0.1, '#3d2417', 0, 0.72, -1.3); for (const x of [-1.2, 1.2]) k.box(0.1, 1.4, 0.12, W, x, -0.6, -1.3);
    for (const s of [-1, 1]) k.at(s * 1.17, 0.03, -1.3, s * -0.95, () => { k.box(0.04, 1.0, 0.04, W, 0, -0.5, 0); k.at(-s * 0.35, 0, 0, 0, () => { for (const y of [-0.48, 0.44]) k.box(0.7, 0.04, 0.035, W, 0, y, 0); for (const x of [-0.33, 0.33]) k.box(0.04, 0.96, 0.035, W, x, -0.48, 0); for (const x of [-0.16, 0, 0.16]) k.box(0.014, 0.92, 0.02, '#8a5836', x, -0.46, 0); for (const y of [-0.25, 0, 0.22]) k.box(0.66, 0.014, 0.02, '#8a5836', 0, y, 0); }); });
    k.box(2.4, 0.05, 0.7, '#7d4b2b', 0, -0.62, -0.72); k.box(2.4, 0.06, 0.03, D, 0, -0.64, -0.37); // table
    k.box(0.52, 0.03, 0.26, '#3b2317', 0.06, -0.57, -0.82); k.lathe([[0.04, 0], [0.08, 0.015], [0.092, 0.055], [0.075, 0.1], [0.03, 0.115], [0.026, 0.125], [0, 0.13]], '#8a4530', { x: 0.17, y: -0.54, z: -0.84 }); k.ball(0.014, '#8a4530', 0.17, -0.405, -0.84); k.beam([0.09, -0.5, -0.84], [0.035, -0.43, -0.83], 0.014, '#8a4530', { r2: 0.009 }); k.torus(0.04, 0.009, '#8a4530', 0.265, -0.485, -0.84); cup(k, -0.06, -0.54, -0.78); cup(k, -0.17, -0.54, -0.87); k.cyl(0.09, 0.01, '#e9e4d6', -0.48, -0.57, -0.78); for (const [x, c] of [[-0.52, '#e5a24a'], [-0.45, '#8fa656'], [-0.49, '#d76a5a']]) k.ball(0.03, c, x, -0.54, -0.78 + (x + 0.48) * 0.6, { s: [1, 0.7, 1] });
    const g = fin(k); const q = new Kit(); // the cat
    const O = '#d9883a', wh = '#f6efe2'; q.ball(0.13, O, 0, 0.1, 0, { s: [1.35, 0.9, 0.85] }); q.ball(0.075, O, -0.15, 0.19, 0.02); q.ball(0.04, wh, -0.18, 0.165, 0.065, { s: [1, 0.7, 0.7] }); for (const z of [-0.035, 0.055]) q.cone(0.028, 0.06, O, -0.15, 0.24, z, { seg: 4 }); q.ball(0.05, wh, -0.12, 0.03, 0.07, { s: [1.5, 0.6, 0.7] }); for (let i = 0; i < 4; i++) q.box(0.02, 0.005, 0.2, '#a85f1f', -0.04 + i * 0.05, 0.2 - i * i * 0.003, 0, { rx: 0 }); const cat = fin(q); cat.position.set(0.82, -0.42, -1.3); cat.userData.breathe = 1; g.add(cat);
    const tq = new Kit(); tq.tube([[0, 0, 0], [0.06, -0.06, 0.03], [0.07, -0.18, 0.05], [0.12, -0.23, 0.05]], 0.022, O); const tail = fin(tq); tail.position.set(0.98, -0.36, -1.24); tail.userData.swing = { z: 0.35, f: 1.4, always: 1 }; g.add(tail);
    for (const x of [-0.75, -0.25, 0.25, 0.75]) { const l = new Kit(); l.cyl(0.004, 0.12, '#222', 0, -0.12, 0); lantern(l, 0, -0.26, 0, 0.12, 1.7); const m = fin(l); m.position.set(x, 0.72, -1.75); m.userData.swing = { z: 0.09, x: 0.06, f: 1.2 + x * 0.1, always: 1 }; g.add(m); }
    g.add(puffs([...Array(6)].map((_, i) => ({ x: i < 3 ? -0.06 : 0.04, y: -0.44, z: -0.8, s: 0.1 })), { opacity: 0.32, rise: 0.34, speed: 0.17, drift: 0.025, grow: 1.3, fog: false, near: 0.1 })); return setLayer(g, 1);
  },
  spa() {
    const k = new Kit(), W = '#7a4a2a'; k.box(7, 0.16, 0.18, W, 0, 0.6, -1.5); k.box(7, 0.8, 0.1, '#3d2417', 0, 0.75, -1.45); k.box(0.13, 3, 0.13, W, -1.28, -1.8, -1.45); const r = rng(4);
    for (let i = 0; i < 9; i++) { const x = -1.6 + i * 0.4; k.rock(0.17 + r() * 0.07, mix('#4c4b49', '#77736c', r()), x, -0.8 - r() * 0.04, -1.15 - r() * 0.12, { seed: i, s: [1.25, 0.6, 1] }); } k.box(7, 0.06, 1, '#5f3c24', 0, -0.95, -0.5); for (let i = 0; i < 12; i++) k.box(0.01, 0.065, 1, '#3a2416', -2.4 + i * 0.4, -0.95, -0.5);
    k.at(0.72, -0.72, -1.0, 0.3, () => { k.cyl(0.14, 0.14, '#c08a50', 0, 0, 0, { rt: 0.16, seg: 20 }); for (const y of [0.03, 0.1]) k.torus(0.152, 0.008, '#7b5a30', 0, y, 0, { rx: Math.PI / 2 }); k.cyl(0.14, 0.005, '#8fd0d0', 0, 0.12, 0); k.beam([0.1, 0.12, 0.05], [0.3, 0.26, 0.12], 0.012, '#c08a50'); });
    k.box(0.24, 0.05, 0.15, '#f3efe6', -0.78, -0.72, -1.02, { ry: 0.2 }); k.box(0.22, 0.045, 0.14, '#e8a0a0', -0.78, -0.67, -1.02, { ry: 0.12 }); const g = fin(k);
    for (let i = 0; i < 5; i++) { const q = new Kit(); q.box(0.4, 0.13, 0.012, i % 2 ? '#3f74a8' : '#e8e0cf', 0, -0.13, 0); const m = fin(q); m.position.set(-0.9 + i * 0.42, 0.62, -1.5); m.userData.swing = { x: 0.12, f: 1 + i * 0.07, always: 1 }; g.add(m); } return setLayer(g, 1);
  },
};
export function tickCabin(g, t, moving) { g.traverse((o) => { const s = o.userData.swing; if (s) { const a = s.always ? 1 : 0.25 + 0.75 * moving; if (s.z) o.rotation.z = Math.sin(t * s.f) * s.z * a; if (s.x) o.rotation.x = Math.sin(t * s.f * 0.83 + 1) * s.x * a; } if (o.userData.breathe) o.scale.y = 1 + Math.sin(t * 1.6) * 0.02; }); }
