import { T, U, clamp, lerp, smooth, dispose } from '../core.js';
import { L, makeSky, gradeShader, air, PANO } from '../cine.js';
import { scenes } from './scenes.js';
import { cabins, tickCabin, cabinMat, cabinPos } from './cabins.js';
import { thumbnails, vehicles, glyphs } from '../models.js';

const $ = (s) => document.querySelector(s), canvas = $('#view');
const FADE = 1.5, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let acc = 0; scenes.forEach((s) => { s.start = acc; acc += s.dur; }); const TOTAL = acc;

/* ---------- renderer ---------- */
let renderer; try { renderer = new T.WebGLRenderer({ canvas, powerPreference: 'high-performance' }); } catch { document.body.classList.add('nogl'); throw new Error('WebGL unavailable'); }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.toneMapping = T.NoToneMapping; renderer.info.autoReset = false;
let quality = Math.min(devicePixelRatio || 1, 1.5);
const world = new T.Scene(), camera = new T.PerspectiveCamera(55, 1, 0.05, 6000), rig = new T.Group(), sky = makeSky(renderer); camera.layers.enable(1); rig.add(camera); world.add(rig, sky); world.fog = new T.Fog('#fff', 100, 1000);
const sun = new T.DirectionalLight('#fff', 2); sun.castShadow = true; sun.shadow.mapSize.set(3072, 3072); Object.assign(sun.shadow.camera, { left: -80, right: 80, top: 60, bottom: -50, near: 1, far: 420 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06; const hemi = new T.HemisphereLight('#fff', '#888', 1.5); world.add(sun, sun.target, hemi);
const lampL = new T.PointLight('#ffb870', 1, 3.2, 1.6); lampL.position.set(0.1, 0.35, -0.35); rig.add(lampL);
const rt = new T.WebGLRenderTarget(2, 2, { type: T.HalfFloatType, samples: 4, depthTexture: new T.DepthTexture(2, 2) }), comp = new T.EffectComposer(renderer, rt); comp.addPass(new T.RenderPass(world, camera)); const bloom = new T.UnrealBloomPass(new T.Vector2(2, 2), 0.3, 0.6, 1); comp.addPass(bloom); const grade = new T.ShaderPass(gradeShader); comp.addPass(grade); const G = grade.uniforms; G.uTime = U.time;
// the sky also lights shiny things
const pm = new T.PMREMGenerator(renderer), skyScene = new T.Scene(); let envRT = null; const skyCopy = new T.Mesh(sky.geometry, sky.material); skyCopy.frustumCulled = false; skyScene.add(skyCopy);
function envMap() { const o = envRT; envRT = pm.fromScene(skyScene, 0, 0.1, 4000); world.environment = envRT.texture; o?.dispose(); }

let baseFov = 55; function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(quality); renderer.setSize(w, h); comp.setPixelRatio(quality); comp.setSize(w, h); camera.aspect = w / h; G.asp.value = w / h; const half = Math.atan(0.98 / 1.28); baseFov = clamp(T.MathUtils.radToDeg(2 * Math.atan(Math.tan(half) / camera.aspect)), 46, 72); }
addEventListener('resize', resize); resize();

/* ---------- scene loading ---------- */
const live = new Map(); let cur = null, busy = false, curEnv = null;
function build(i) { if (live.has(i)) { const e = live.get(i); live.delete(i); live.set(i, e); return e; } const d = scenes[i], b = d.build(); b.cabin = cabins[d.by](); air(b.group); live.set(i, b); while (live.size > 2) { const [k, o] = live.entries().next().value; dispose(o.group); dispose(o.cabin); live.delete(k); } return b; }
const V = (a) => new T.Vector3(...a).normalize();
function applyEnv(e) { curEnv = e; world.fog.color.set(e.fog[0]); world.fog.near = e.fog[1]; world.fog.far = e.fog[2]; sun.color.set(e.sunCol); sun.intensity = e.sunI; sun.userData.dir = V(e.lightDir || e.sunDir); hemi.color.set(e.hs); hemi.groundColor.set(e.hg); hemi.intensity = e.hI; bloom.strength = e.bloom; G.sat.value = e.sat; cabinMat.color.setScalar(e.cabin); cabinMat.envMapIntensity = 0.25; world.environmentIntensity = e.env; lampL.intensity = e.cabinWarm; cover.style.background = e.fade;
  L.sunD.value.copy(sun.userData.dir); L.sunC.value.set(e.sunCol).multiplyScalar(e.sunI / Math.PI); L.hemS.value.set(e.hs).multiplyScalar(e.hI / Math.PI); L.hemG.value.set(e.hg).multiplyScalar(e.hI / Math.PI); L.aSunD.value.copy(V(e.sunDir)); L.aSunC.value.set(e.haze || e.sunCol).multiplyScalar(e.hazeK); L.aH.value.set(e.fogH, 0); }
const cover = $('#cover');
async function enter(i) {
  busy = true; cover.style.opacity = 1; cover.style.background = scenes[i].env.fade; if (cur) { world.remove(cur.group); rig.remove(cur.cabin); cur = null; }
  caption(i); await new Promise((r) => setTimeout(r, 40));
  let b; try { b = build(i); } catch (err) { console.error('scene failed', scenes[i].id, err); busy = false; return; }
  applyEnv(scenes[i].env); await sky.userData.set(scenes[i].env); envMap(); world.add(b.group); rig.add(b.cabin); index = i; place(b, clock - scenes[i].start, 0); try { await renderer.compileAsync(world, camera); } catch {} cur = b; frame(0); await new Promise((r) => setTimeout(r, 30)); look.tx = clamp(look.tx, -wide(), wide()); last = performance.now(); busy = false;
}

/* ---------- time and camera ---------- */
let clock = 0, index = -1, playing = true, last = performance.now(), amb = 0, moving = 1, lastX = 0, camV = 0; const look = { x: 0, y: 0, tx: 0, ty: 0, z: 1, tz: 1, at: 0 }, par = { x: 0, y: 0, tx: 0, ty: 0 };
const at = (t) => { let i = scenes.length - 1; while (i > 0 && scenes[i].start > t) i--; return i; };
function place(b, lt, dt) {
  const c = b.cam(lt, amb); rig.position.set(c.x, c.y, c.z); const by = scenes[index].by, sh = calm || c.still ? 0 : moving, bump = by === 'boat' ? 0.15 : by === 'train' ? 0.7 : 1; if (dt > 0) { const v = (c.x - lastX) / dt; camV = Math.abs(v) < 60 ? lerp(camV, v, 0.3) : 0; } lastX = c.x;
  rig.rotation.set(0, 0, (c.roll || 0) + sh * bump * Math.sin(amb * 2.1) * 0.0028);
  const j = sh * bump * (Math.sin(amb * 11) * 0.0014 + Math.sin(amb * 17.3) * 0.0009 + Math.max(0, Math.sin(amb * 1.9) ** 40) * 0.004);
  b.cabin.position.set(0, j * 1.6, 0); b.cabin.rotation.y = (c.yaw || 0) * 0.6; cabinPos.value.copy(rig.position);
  camera.position.set(par.x * 0.05 + Math.sin(amb * 0.5) * 0.008, j * 0.4 + Math.sin(amb * 0.8) * 0.006, 0); const yaw = (c.yaw || 0) + look.x - par.x * 0.05; camera.rotation.set((c.pitch || 0) + look.y - par.y * 0.025, yaw, 0, 'YXZ');
  const fov = clamp(T.MathUtils.radToDeg(2 * Math.atan(Math.tan(T.MathUtils.degToRad(baseFov / 2)) * look.z)), 18, 84); if (Math.abs(fov - camera.fov) > 0.01 || dt === 0) { camera.fov = fov; camera.updateProjectionMatrix(); }
  G.blur.value = calm ? 0 : camV * 0.013 * camera.projectionMatrix.elements[0] * 0.5 * Math.max(0, Math.cos(yaw)); G.exp.value = curEnv.exp * (c.exp ?? 1);
  sky.position.copy(rig.position); sun.target.position.set(Math.round(c.x * 2) / 2, -2, -34); sun.position.copy(sun.target.position).addScaledVector(sun.userData.dir, 190); sun.target.updateMatrixWorld();
  tickCabin(b.cabin, amb, moving); b.tick(lt, amb, rig.position);
}
function frame(dt) { U.time.value = amb; U.slow.value = amb * 0.55; if (!cur) return; renderer.info.reset(); sky.userData.tick(); place(cur, clock - scenes[index].start, dt); G.tDepth.value = comp.readBuffer.depthTexture; comp.render(dt); }
let slow = 0;
function loop(now) {
  requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now; const dt = clamp(raw, 0, 0.1); amb += dt; moving = lerp(moving, playing ? 1 : 0, 1 - Math.exp(-dt * 2.5));
  const e = 1 - Math.exp(-dt * 7), q = 1 - Math.exp(-dt * 3); if (!drag && now - look.at > 4000) { look.tx *= Math.exp(-dt * 1.6); look.ty *= Math.exp(-dt * 1.6); look.tz = lerp(look.tz, 1, 1 - Math.exp(-dt * 1.6)); } look.x = lerp(look.x, look.tx, e); look.y = lerp(look.y, look.ty, e); look.z = lerp(look.z, look.tz, e); par.x = lerp(par.x, par.tx, q); par.y = lerp(par.y, par.ty, q);
  if (!busy) {
    if (playing && !scrub) clock = (clock + dt * moving) % TOTAL; // eases to a stop on pause
    const i = at(clock); if (i !== index) { enter(i); ui(); return; }
    const s = scenes[i], lt = clock - s.start; cover.style.opacity = scrub ? 0 : (1 - smooth(0, FADE, Math.max(lt, (now - enteredAt) / 1000))) + smooth(s.dur - FADE, s.dur - 0.05, lt);
    frame(dt);
    if (raw > 0.036 && raw < 0.3) slow++; else slow = Math.max(0, slow - 0.5); if (slow > 45 && quality > 0.55) { quality = Math.max(0.55, quality * 0.82); slow = 0; resize(); }
  }
  ui();
}
let enteredAt = 0;

/* ---------- interface ---------- */
const img = thumbnails({ ...vehicles, ...Object.fromEntries(Object.entries(glyphs).map(([k, fn]) => ['g_' + k, { fn, rx: 0.12, ry: -0.35 }])) }, 120);
$('link[rel=icon]').href = img.train; const words = { train: 'By train', bus: 'By bus', car: 'By car', boat: 'By boat', cafe: 'In a teahouse', spa: 'In a hot spring' };
const icon = (id, g, label) => { const b = $(id); b.innerHTML = `<img src="${img['g_' + g]}" alt="">`; b.setAttribute('aria-label', label); b.title = label; };
icon('#full', 'full', 'Full screen'); const track = $('#track'), slider = $('#scrub'); slider.max = TOTAL; slider.step = 0.1;
$('#ticks').innerHTML = scenes.map((s) => `<i style="left:${s.start / TOTAL * 100}%"></i>`).join('');
$('#guide').innerHTML = scenes.map((s, i) => `<li><button data-i="${i}"><img src="${img[s.by]}" alt=""><span>${s.name}<small lang="zh-Hant">${s.zh}</small></span></button></li>`).join('');
let idle, capTimer; function caption(i) { const s = scenes[i]; $('#cap').classList.remove('on'); clearTimeout(capTimer); capTimer = setTimeout(() => { $('#capBy').textContent = `${words[s.by]}, stop ${i + 1} of ${scenes.length}`; $('#capName').textContent = s.name; $('#capZh').textContent = s.zh; $('#capNote').textContent = s.note; $('#cap').classList.add('on'); }, 350); enteredAt = performance.now() + 500; document.title = `${s.name} · Taiwan Tour`; for (const b of $('#guide').querySelectorAll('button')) b.toggleAttribute('aria-current', +b.dataset.i === i); }
const fmt = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`; let shown = '';
function ui() { const k = clock / TOTAL; $('#fill').style.transform = `scaleX(${k})`; $('#head').style.left = k * 100 + '%'; slider.value = clock; const t = fmt(clock); if (t !== shown) { shown = t; $('#time').innerHTML = `${t} <span>/ ${fmt(TOTAL)}</span>`; slider.setAttribute('aria-valuetext', `${scenes[at(clock)].name}, ${t}`); } }
function setPlay(p) { playing = p; icon('#play', p ? 'pause' : 'play', p ? 'Pause' : 'Play'); document.body.classList.toggle('paused', !p); wake(); }
function seek(t) { clock = ((t % TOTAL) + TOTAL) % TOTAL; enteredAt = performance.now() - 600; ui(); }
$('#play').onclick = () => setPlay(!playing); $('#full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.());
const stops = (o) => { document.body.classList.toggle('stops', o); $('#stops').setAttribute('aria-expanded', o); }; $('#stops').onclick = () => stops(!document.body.classList.contains('stops')); $('#guide').onclick = (e) => { const b = e.target.closest('button'); if (b) { seek(scenes[+b.dataset.i].start); stops(false); } };
// the line: drag to any moment
let scrub = false; const tAt = (e) => { const b = track.getBoundingClientRect(); return clamp((e.clientX - b.left) / b.width, 0, 0.9995) * TOTAL; }, tip = $('#tip');
track.addEventListener('pointerdown', (e) => { scrub = true; track.setPointerCapture(e.pointerId); seek(tAt(e)); e.preventDefault(); }); track.addEventListener('pointermove', (e) => { const t = tAt(e); tip.textContent = scenes[at(t)].name; tip.style.left = clamp(t / TOTAL * 100, 4, 96) + '%'; if (scrub) seek(t); }); for (const n of ['pointerup', 'pointercancel']) track.addEventListener(n, () => { scrub = false; });
slider.oninput = () => seek(+slider.value);
// look around and zoom, then settle back to the window
const wide = () => (scenes[index]?.by === 'train' ? 1.75 : 0.75); // how far each cabin is built to either side
let drag = null; const pts = new Map(); let pinch = 0; const touch = () => { look.at = performance.now(); document.body.classList.add('looked'); };
canvas.addEventListener('pointerdown', (e) => { stops(false); pts.set(e.pointerId, e); drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); } });
canvas.addEventListener('pointermove', (e) => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, e); touch(); if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); look.tz = clamp(look.tz * pinch / d, 0.4, 1.25); pinch = d; return; } const f = T.MathUtils.degToRad(camera.fov) / innerHeight; look.tx = clamp(look.tx + (e.clientX - drag.x) * f, -wide(), wide()); look.ty = clamp(look.ty + (e.clientY - drag.y) * f, -wide() * 0.4, wide() * 0.35); drag = { x: e.clientX, y: e.clientY }; });
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, (e) => { pts.delete(e.pointerId); if (!pts.size) drag = null; else { const p = [...pts.values()][0]; drag = { x: p.clientX, y: p.clientY }; } look.at = performance.now(); });
canvas.addEventListener('wheel', (e) => { e.preventDefault(); touch(); look.tz = clamp(look.tz * Math.exp(e.deltaY * 0.001), 0.4, 1.25); }, { passive: false });
addEventListener('pointermove', (e) => { if (e.pointerType === 'touch' || drag) return; par.tx = (e.clientX / innerWidth) * 2 - 1; par.ty = (e.clientY / innerHeight) * 2 - 1; });
addEventListener('keydown', (e) => { if (e.key === 'Escape') stops(false); if (e.target === slider && e.key.startsWith('Arrow')) return; if (e.key === ' ' && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'A') { e.preventDefault(); setPlay(!playing); } else if (e.key === 'ArrowRight') seek(clock + 5); else if (e.key === 'ArrowLeft') seek(clock - 5); });
function wake() { document.body.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => playing && document.body.classList.add('idle'), 6000); } for (const n of ['pointermove', 'pointerdown', 'keydown']) addEventListener(n, wake); wake();
const fromHash = () => { const s = scenes.find((q) => '#' + q.id === location.hash); if (s) seek(s.start); }; addEventListener('hashchange', fromHash);
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); location.reload(); });
setPlay(true); fromHash(); window.tour = { seek, setPlay, scenes, look, info: () => ({ clock, index, quality, tris: renderer.info.render.triangles, calls: renderer.info.render.calls, busy }), shot(i, k = 0.5) { setPlay(false); seek(scenes[i].start + scenes[i].dur * k); } };
requestAnimationFrame(loop);
