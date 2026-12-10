import { T, Kit, col, mix, clamp, lerp, smooth, M } from './core.js';
import { icons, icon, spinParts, thumbnails, glyphs, vehicles, train } from './models.js';
import { places } from './places.js';
import { scenes } from './tour/meta.js';

const $ = (s) => document.querySelector(s), canvas = $('#map');
let R; try { R = new T.WebGLRenderer({ canvas, antialias: true }); } catch { document.body.classList.add('nogl'); throw new Error('WebGL unavailable'); }
R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.12; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.setPixelRatio(Math.min(devicePixelRatio, 1.75));
const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.5, 300), isl = new T.Group(); scene.add(isl);
scene.add(new T.HemisphereLight('#ffffff', '#7fa8b8', 1.7)); const sun = new T.DirectionalLight('#fff3dc', 2.6); sun.position.set(-16, 24, -8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 70 }); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03; scene.add(sun);
const W = 455, H = 760, SC = 20, toX = (px) => (px - W / 2) / SC, toZ = (py) => (py - H / 2) / SC;
const ll2 = ([lon, lat]) => [((((lon + 180) / 360 * 512 - 426) * 256 - 100) / 2), ((((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * 512 - 218) * 256 - 140) / 2)];

/* ---- island from the height map ---- */
const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data/map.png'; });
const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g2 = cv.getContext('2d', { willReadFrequently: true }); g2.drawImage(im, 0, 0); const px = g2.getImageData(0, 0, W, H).data;
const ht = new Float32Array(W * H), sd = new Float32Array(W * H); for (let i = 0; i < W * H; i++) { ht[i] = (px[i * 4] * 256 + px[i * 4 + 1]) / 8; sd[i] = (px[i * 4 + 2] - 128) / 2; }
const hy = (m) => Math.pow(Math.max(0, m) / 3900, 0.8) * 1.75;
const sample = (x, y) => { const xi = clamp(Math.floor(x), 0, W - 2), yi = clamp(Math.floor(y), 0, H - 2), u = x - xi, v = y - yi, k = yi * W + xi; return lerp(lerp(ht[k], ht[k + 1], u), lerp(ht[k + W], ht[k + W + 1], u), v); };
const at = (p, q) => new T.Vector3(toX(p), hy(sample(p, q)), toZ(q));
{
  const pos = new Float32Array(W * H * 3), cl = new Float32Array(W * H * 3), idx = [], A = col('#1fa596'), B = col('#48c4ae'), C = col('#7fc39c'), D = col('#b5d8b6'), P = col('#cfc4d8'), q = new T.Color();
  for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++, k++) { const m = ht[k]; pos[k * 3] = toX(i); pos[k * 3 + 1] = hy(m); pos[k * 3 + 2] = toZ(j); const edge = smooth(0, 9, sd[k]); if (m < 260) q.copy(B).lerp(A, edge).lerp(col('#2cb3a0'), smooth(60, 260, m) * 0.6); else if (m < 2500) q.copy(C).lerp(D, smooth(260, 2200, m)); else q.copy(D).lerp(P, smooth(2500, 2800, m)); cl[k * 3] = q.r; cl[k * 3 + 1] = q.g; cl[k * 3 + 2] = q.b; }
  for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) { const k = j * W + i; if (Math.max(sd[k], sd[k + 1], sd[k + W], sd[k + W + 1]) > -0.1) idx.push(k, k + W, k + 1, k + 1, k + W, k + W + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(cl, 3)); g.setAttribute('sdf', new T.BufferAttribute(sd, 1)); g.setIndex(idx); g.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }); mat.onBeforeCompile = (s) => { s.vertexShader = 'attribute float sdf; varying float vS;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vS=sdf;'); s.fragmentShader = 'varying float vS;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n if(vS<0.) discard; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.94,.86),smoothstep(1.4,.2,vS)*.5);'); };
  const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; isl.add(m);
}
const sdf = new T.CanvasTexture(cv); sdf.minFilter = sdf.magFilter = T.LinearFilter; sdf.generateMipmaps = false;
// coloured slabs under the island, cut out with the distance field: land edge, navy plinth, coral halo
const slab = (y, d, c, shade = 0) => { const m = new T.Mesh(new T.PlaneGeometry(W / SC, H / SC).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: { t: { value: sdf }, d: { value: d }, c: { value: col(c) } }, vertexShader: 'varying vec2 u; void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform sampler2D t; uniform float d; uniform vec3 c; varying vec2 u; void main(){ float s=0.; for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++) s+=texture2D(t,u+vec2(float(i),float(j))*vec2(1./455.,1./760.)).b; s=(s*10.2-128.)/2.; if(s<-d) discard; gl_FragColor=vec4(c*(1.+${shade.toFixed(2)}*smoothstep(-d,-d+14.,s)),1.); #include <tonemapping_fragment>\n #include <colorspace_fragment>\n}`.replace('#include <tone', '\n#include <tone') })); m.position.y = y; isl.add(m); return m; };
for (let i = 0; i < 6; i++) slab(-0.02 - i * 0.03, 0, '#14705f'); for (let i = 0; i < 14; i++) slab(-0.2 - i * 0.035, 9, i ? '#1a2434' : '#253449'); slab(-0.95, 40, '#ff6a38', -0.1);
// pale sea with slow sun-rays
const rays = { uT: { value: 0 } }; { const m = new T.Mesh(new T.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: rays, vertexShader: 'varying vec2 p; void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 p; uniform float uT; void main(){ float a=(atan(p.y,p.x)+uT*.012)/6.2831853*7.; float k=step(.5,fract(a)); vec3 c=mix(vec3(.43,.65,.82),vec3(.49,.70,.85),k); float f=fract(a*1.); c*=mix(1.,.985,f); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' })); m.position.y = -1; scene.add(m); }
/* ---- glowing railways ---- */
const rails = await (await fetch('data/rails.json')).json(); let main = null;
{ const k = new Kit(); for (const l of rails.lines) { const pts = []; for (let i = 0; i < l.p.length; i += 2) { const v = at(l.p[i], l.p[i + 1]); let m = v.y; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) m = Math.max(m, hy(sample(l.p[i] + a, l.p[i + 1] + b))); pts.push([v.x, m + 0.05, v.z]); } const r = l.k === 'a' ? 0.022 : 0.034; k.tube(pts, r, '#ffffff', { seg: pts.length * 3, rs: 5, glow: 1.6 }); if (l.k === 't' && (!main || pts.length > main.length)) main = pts; } const g = k.build(); isl.add(g); }
const path = new T.CatmullRomCurve3(main.map((p) => new T.Vector3(...p))), cars = [0, 1, 2].map((i) => { const c = icon((k) => train(k, { cars: 1, body: i ? '#ffffff' : '#ff7647' }), 0.34); isl.add(c); return c; });

/* ---- attractions ---- */
const pins = places.map((p) => { const [x, y] = ll2(p.ll), root = at(x, y), g = icon(icons[p.id], p.s * 0.78), base = new T.Vector3(root.x + p.off[0], 0, root.z + p.off[1]); const bx = base.x * SC + W / 2, bz = base.z * SC + H / 2; base.y = (bx > 0 && bz > 0 && bx < W && bz < H ? hy(sample(bx, bz)) : 0) + 0.28; const k = new Kit(); k.cyl(p.s * 0.36, 0.09, '#fbf7ef', 0, -0.09, 0, { seg: 32 }); k.cyl(p.s * 0.39, 0.05, '#ff7647', 0, -0.14, 0, { seg: 32 }); const holder = new T.Group(); holder.add(k.build(), g); holder.position.copy(base); isl.add(holder);
  const s = new Kit(); s.beam([root.x, root.y + 0.02, root.z], [base.x, base.y - 0.14, base.z], 0.018, '#1d2b3e'); s.ball(0.06, '#ff7647', root.x, root.y + 0.03, root.z); isl.add(s.build({ shadow: false }));
  const b = document.createElement('button'); b.className = 'pin'; b.textContent = p.short || p.name; b.onclick = () => open(p.id); b.onpointerenter = () => (pin.hover = 1); b.onpointerleave = () => (pin.hover = 0); $('#labels').append(b); const pin = { p, holder, b, hover: 0, h: 0, root }; holder.traverse((o) => { o.userData.pin = pin; }); return pin; });
places.forEach((p, i) => { pins[i].idx = i; });

/* ---- camera ---- */
const ctl = new T.OrbitControls(cam, canvas); Object.assign(ctl, { enableDamping: true, dampingFactor: 0.07, minDistance: 8, maxDistance: 90, minPolarAngle: 0.25, maxPolarAngle: 1.15, rotateSpeed: 0.6, screenSpacePanning: false }); ctl.mouseButtons = { LEFT: T.MOUSE.PAN, MIDDLE: T.MOUSE.DOLLY, RIGHT: T.MOUSE.ROTATE }; ctl.touches = { ONE: T.TOUCH.PAN, TWO: T.TOUCH.DOLLY_ROTATE };
let fly = null; const wide = () => innerWidth / innerHeight > 1.05;
function home(instant) { isl.rotation.y = wide() ? -0.62 : 0; isl.updateMatrixWorld(); const a = innerWidth / innerHeight, d = wide() ? Math.max(48, 82 / a) : Math.max(58, 47 / a); goTo(new T.Vector3(wide() ? -1 : 0, 0, wide() ? 2.4 : 1), new T.Vector3(0, d * 0.82, d * 0.6), instant); }
function goTo(target, offset, instant) { const pos = target.clone().add(offset); if (instant) { ctl.target.copy(target); cam.position.copy(pos); ctl.update(); } else fly = { t: 0, a: cam.position.clone(), b: pos, c: ctl.target.clone(), d: target.clone() }; }
ctl.addEventListener('start', () => { fly = null; }); const REG = { North: [121.6, 25.02, 13], Central: [120.78, 23.9, 17], South: [120.55, 22.5, 18], East: [121.45, 23.6, 27] };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
$('#regions').innerHTML = ['All', ...Object.keys(REG)].map((r) => `<button data-r="${r}" aria-pressed="${r === 'All'}">${r === 'All' ? 'All Taiwan' : r}</button>`).join('');
$('#regions').onclick = (e) => { const r = e.target.dataset.r; if (!r) return; close(); region(r); };
function region(r) { document.body.classList.toggle('zoomed', r !== 'All'); for (const b of $('#regions').children) b.setAttribute('aria-pressed', b.dataset.r === r); if (r === 'All') return home(calm); const [lo, la, d] = REG[r], v = at(...ll2([lo, la])); isl.localToWorld(v); const k = wide() ? 1 : 1.5; goTo(v, new T.Vector3(0, d * k * 0.8, d * k * 0.75), calm); }

/* ---- detail panel ---- */
const img = thumbnails({ ...vehicles, close: { fn: glyphs.close, rx: 0.1, ry: -0.35 } }, 120); $('#shut').innerHTML = `<img src="${img.close}" alt="">`; $('#shut').onclick = () => close(true);
let sel = null, back = null; const spinR = new T.WebGLRenderer({ canvas: $('#spin'), alpha: true, antialias: true }); spinR.setPixelRatio(Math.min(devicePixelRatio, 2)); spinR.setSize(250, 250, false); spinR.toneMapping = T.ACESFilmicToneMapping; spinR.toneMappingExposure = 1.1; const sS = new T.Scene(), sC = new T.PerspectiveCamera(24, 1, 0.1, 30); sC.position.set(0, 1.7, 5); sC.lookAt(0, 0, 0); sS.add(new T.HemisphereLight('#fff', '#6a7f95', 1.9)); { const l = new T.DirectionalLight('#fff3dc', 2.8); l.position.set(2, 4, 4); sS.add(l); } let model = null;
const tourName = (id) => scenes.find((s) => s.id === id);
function open(id, push = true) {
  const i = places.findIndex((p) => p.id === id); if (i < 0) return; if (!sel) back = document.activeElement; sel = pins[i]; const p = places[i]; pins.forEach((q) => q.b.classList.toggle('on', q === sel)); const t = p.tour && tourName(p.tour), n = places[(i + 1) % places.length], v = places[(i - 1 + places.length) % places.length];
  $('#body').innerHTML = `<h2 id="ttl" tabindex="-1">${p.name}</h2><p class="zh" lang="zh-Hant">${p.zh}</p><p class="lead">${p.lead}</p>${p.warn ? `<p class="warn">${p.warn}</p>` : ''}<h3>What you can see</h3><ul>${p.see.map((s) => `<li>${s}</li>`).join('')}</ul><h3>Getting there</h3><p>${p.go}</p>${p.fact ? `<p class="fact">${p.fact}</p>` : ''}${t ? `<a class="ride" href="index.html#${t.id}"><img src="${img[t.by]}" alt="">See it on the tour</a>` : ''}<div class="step"><button data-go="${v.id}">Previous: ${v.short || v.name}</button><button data-go="${n.id}">Next: ${n.short || n.name}</button></div>`;
  $('#panel').scrollTop = 0; document.body.classList.add('open'); if (model) sS.remove(model); model = icon(icons[id], 1.75, false); sS.add(model); $('#ttl').focus({ preventScroll: true }); document.title = `${p.name} · Explore Taiwan`; if (push) history.replaceState(null, '', '#' + id);
  const w = new T.Vector3(); sel.holder.getWorldPosition(w); const d = 12.5, sx = wide() ? Math.min(430, innerWidth) / innerWidth * d * 0.27 * cam.aspect : 0; goTo(new T.Vector3(w.x + sx, 0, w.z + (wide() ? 0 : 2.6)), new T.Vector3(0, d * 0.72, d * 0.72), calm);
}
function close(focus) { if (!sel) return; sel = null; pins.forEach((q) => q.b.classList.remove('on')); document.body.classList.remove('open'); document.title = 'Explore Taiwan · Taiwan Tour'; history.replaceState(null, '', location.pathname); if (focus) { region('All'); back?.focus?.(); } }
$('#body').onclick = (e) => { const g = e.target.dataset.go; if (g) open(g); }; addEventListener('keydown', (e) => { if (e.key === 'Escape') close(true); });
// clicking the 3D models
const ray = new T.Raycaster(), m2 = new T.Vector2(); let down = null; const hit = (e) => { m2.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(m2, cam); const h = ray.intersectObjects(pins.map((p) => p.holder), true)[0]; return h?.object.userData.pin; };
canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; }); canvas.addEventListener('pointerup', (e) => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) { const p = hit(e); if (p) open(p.p.id); } down = null; }); let hov = null, hovT = 0; canvas.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'touch' || performance.now() - hovT < 60) return; hovT = performance.now(); const p = hit(e); if (hov && hov !== p) hov.hover = 0; hov = p; if (p) p.hover = 1; canvas.style.cursor = p ? 'pointer' : ''; });

/* ---- loop ---- */
function resize() { R.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); } let wasWide = wide(); addEventListener('resize', () => { resize(); if (wide() !== wasWide) { wasWide = wide(); home(true); } }); resize(); home(true);
const v = new T.Vector3(), tmp = new T.Vector3(); let last = performance.now(), T0 = 0; const boxes = [];
function labels() { // project, then hide labels that would collide; nearest first, selected always wins
  boxes.length = 0; const order = pins.map((p) => { p.holder.getWorldPosition(v); v.y -= 0.2; p.dist = v.distanceTo(cam.position); v.project(cam); p.sx = (v.x * 0.5 + 0.5) * innerWidth; p.sy = (-v.y * 0.5 + 0.5) * innerHeight; p.vis = v.z < 1; return p; }).sort((a, b) => (b === sel) - (a === sel) || b.hover - a.hover || a.dist - b.dist);
  for (const p of order) { p.w ||= p.b.offsetWidth; p.bh ||= p.b.offsetHeight; const x = p.sx - p.w / 2, y = p.sy + 5, r = [x, y, x + p.w, y + p.bh]; const ok = p.vis && x > -p.w && x < innerWidth && y > 0 && y < innerHeight && !boxes.some((q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]); if (ok) boxes.push(r); p.b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; p.b.style.opacity = ok ? 1 : 0; p.b.style.pointerEvents = ok ? 'auto' : 'none'; p.b.style.zIndex = p === sel || p.hover ? 3 : 1; }
}
function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(0.06, (now - last) / 1000); last = now; T0 += dt; rays.uT.value = T0;
  if (fly) { fly.t = Math.min(1, fly.t + dt / 1.25); const k = fly.t < 0.5 ? 4 * fly.t ** 3 : 1 - (-2 * fly.t + 2) ** 3 / 2; cam.position.lerpVectors(fly.a, fly.b, k); ctl.target.lerpVectors(fly.c, fly.d, k); if (fly.t === 1) fly = null; }
  ctl.target.x = clamp(ctl.target.x, -18, 18); ctl.target.z = clamp(ctl.target.z, -20, 20); ctl.update();
  for (const p of pins) { p.h = lerp(p.h, p.hover || p === sel ? 1 : 0, 1 - Math.exp(-dt * 9)); p.holder.children[1].position.y = p.h * 0.18 + (calm ? 0 : Math.sin(T0 * 1.4 + p.idx) * 0.02); p.holder.scale.setScalar((1 + p.h * 0.22) * clamp(cam.position.distanceTo(ctl.target) / 27, 1, 1.75)); p.holder.rotation.y = -isl.rotation.y + (calm ? 0 : Math.sin(T0 * 0.5 + p.idx * 1.3) * 0.22) - 0.35; spinParts(p.holder, dt); }
  cars.forEach((c, i) => { const u = ((T0 * 0.006 - i * 0.0022) % 1 + 1) % 1; path.getPointAt(u, c.position); path.getTangentAt(u, tmp); c.position.y += 0.02; c.rotation.y = -Math.atan2(tmp.z, tmp.x); });
  R.render(scene, cam); labels(); if (model && sel) { model.rotation.y = calm ? -0.5 : T0 * 0.55; spinParts(model, dt); spinR.render(sS, sC); }
}
document.querySelector('link[rel=icon]').href = img.train; R.compile(scene, cam); requestAnimationFrame(loop); document.body.classList.add('ready'); if (location.hash) open(location.hash.slice(1), false); addEventListener('hashchange', () => open(location.hash.slice(1), false)); window.explore = { open, close, region };
