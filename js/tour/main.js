import { T, U, clamp, lerp, smooth, col, makeSky, dispose, setLayer } from '../core.js';
import { scenes } from './scenes.js';
import { cabins, tickCabin, cabinMat } from './cabins.js';
import { thumbnails, vehicles, glyphs } from '../models.js';

const $ = (s) => document.querySelector(s), canvas = $('#view');
const FADE = 1.5, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let acc = 0; scenes.forEach((s) => { s.start = acc; acc += s.dur; }); const TOTAL = acc;

/* ---------- renderer ---------- */
let renderer; try { renderer = new T.WebGLRenderer({ canvas, powerPreference: 'high-performance' }); } catch { document.body.classList.add('nogl'); throw new Error('WebGL unavailable'); }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.toneMapping = T.NoToneMapping;
let quality = Math.min(devicePixelRatio || 1, 1.5);
const world = new T.Scene(), camera = new T.PerspectiveCamera(55, 1, 0.05, 6000), rig = new T.Group(), sky = makeSky(); camera.layers.enable(1); rig.add(camera); world.add(rig, sky); world.fog = new T.Fog('#fff', 100, 1000);
const sun = new T.DirectionalLight('#fff', 2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 60, bottom: -45, near: 1, far: 420 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06; const hemi = new T.HemisphereLight('#fff', '#888', 1.5); world.add(sun, sun.target, hemi);
const lampL = new T.PointLight('#ffb870', 1, 3.2, 1.6); lampL.position.set(0.1, 0.35, -0.35); rig.add(lampL);
const rt = new T.WebGLRenderTarget(2, 2, { type: T.HalfFloatType, samples: 4 }), comp = new T.EffectComposer(renderer, rt); comp.addPass(new T.RenderPass(world, camera)); const bloom = new T.UnrealBloomPass(new T.Vector2(2, 2), 0.4, 0.7, 0.95); comp.addPass(bloom);
const grade = new T.ShaderPass({ uniforms: { tDiffuse: { value: null }, uTime: U.time, exp: { value: 1 }, asp: { value: 1 } }, vertexShader: 'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 v; uniform sampler2D tDiffuse; uniform float uTime,exp,asp; float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 vec3 aces(vec3 x){ x*=.82; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
 void main(){ vec2 q=v-.5; float e=dot(q,q); float b=smoothstep(.16,.5,e)*.0045; vec3 c=texture2D(tDiffuse,v).rgb; if(b>0.0002){ c*=.36; for(int i=0;i<8;i++){ float a=float(i)*.7854; c+=.08*texture2D(tDiffuse,v+vec2(cos(a)/asp,sin(a))*b).rgb; } }
 c=aces(c*exp); c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.1); c=pow(c,vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),.18); c*=1.-e*.75; c+=(h(v*931.+fract(uTime))-.5)*.018; gl_FragColor=vec4(c,1.); }` }); comp.addPass(grade);

function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(quality); renderer.setSize(w, h); comp.setPixelRatio(quality); comp.setSize(w, h); camera.aspect = w / h; grade.uniforms.asp.value = w / h; const half = Math.atan(0.98 / 1.3); camera.fov = clamp(T.MathUtils.radToDeg(2 * Math.atan(Math.tan(half) / camera.aspect)), 48, 74); camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

/* ---------- scene loading ---------- */
const live = new Map(); let cur = null, busy = false;
function build(i) { if (live.has(i)) { const e = live.get(i); live.delete(i); live.set(i, e); return e; } const d = scenes[i], b = d.build(); b.cabin = cabins[d.by](); live.set(i, b); while (live.size > 2) { const [k, o] = live.entries().next().value; dispose(o.group); dispose(o.cabin); live.delete(k); } return b; }
function applyEnv(e) { const u = sky.userData.u; for (const k of ['top', 'hor', 'low', 'sunCol', 'cLit', 'cDark']) u[k].value.set(e[k]); u.sunDir.value.set(...e.sunDir).normalize(); u.sunSize.value = e.sunSize; u.stars.value = e.stars; u.cloud.value = e.cloud; u.moon.value = e.moon; world.fog.color.set(e.fog[0]); world.fog.near = e.fog[1]; world.fog.far = e.fog[2]; sun.color.set(e.sunCol); sun.intensity = e.sunI; sun.userData.dir = new T.Vector3(...(e.lightDir || e.sunDir)).normalize(); hemi.color.set(e.hs); hemi.groundColor.set(e.hg); hemi.intensity = e.hI; bloom.strength = e.bloom; grade.uniforms.exp.value = e.exp; cabinMat.color.setScalar(e.cabin); lampL.intensity = e.cabinWarm; cover.style.background = e.fade; }
const cover = $('#cover');
async function enter(i) {
  busy = true; cover.style.opacity = 1; cover.style.background = scenes[i].env.fade; if (cur) { world.remove(cur.group); rig.remove(cur.cabin); cur = null; }
  caption(i); await new Promise((r) => setTimeout(r, 40));
  let b; try { b = build(i); } catch (err) { console.error('scene failed', scenes[i].id, err); busy = false; return; }
  applyEnv(scenes[i].env); world.add(b.group); rig.add(b.cabin); index = i; place(b, clock - scenes[i].start); try { await renderer.compileAsync(world, camera); } catch {} cur = b; frame(0); await new Promise((r) => setTimeout(r, 30)); last = performance.now(); busy = false;
}

/* ---------- time ---------- */
let clock = 0, index = -1, playing = true, speed = 1, last = performance.now(), amb = 0, moving = 1; const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
const at = (t) => { let i = scenes.length - 1; while (i > 0 && scenes[i].start > t) i--; return i; };
function place(b, lt) {
  const c = b.cam(lt, amb); rig.position.set(c.x, c.y, c.z); const sh = calm || c.still ? 0 : moving, by = scenes[index].by, bump = by === 'boat' ? 0.15 : by === 'train' ? 0.7 : 1;
  rig.rotation.set(0, 0, (c.roll || 0) + sh * bump * Math.sin(amb * 2.1) * 0.0025);
  const j = sh * bump * (Math.sin(amb * 11) * 0.0016 + Math.sin(amb * 17.3) * 0.001 + Math.max(0, Math.sin(amb * 1.9) ** 40) * 0.004);
  b.cabin.position.set(0, j * 1.6, 0); b.cabin.rotation.y = (c.yaw || 0) * 0.75;
  camera.position.set(mouse.x * 0.06 + Math.sin(amb * 0.5) * 0.008, j * 0.4 + Math.sin(amb * 0.8) * 0.006, 0); camera.rotation.set((c.pitch || 0) - mouse.y * 0.06, (c.yaw || 0) - mouse.x * 0.14, 0, 'YXZ');
  sky.position.copy(rig.position); sun.target.position.set(c.x, -2, -32); sun.position.copy(sun.target.position).addScaledVector(sun.userData.dir, 190); sun.target.updateMatrixWorld();
  tickCabin(b.cabin, amb, moving); b.tick(lt, amb, rig.position);
}
function frame(dt) { U.time.value = amb; U.slow.value = amb * 0.55; if (cur) { place(cur, clock - scenes[index].start); comp.render(dt); } }
let slow = 0, fast = 0;
function loop(now) {
  requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now; const dt = clamp(raw, 0, 0.1); amb += dt; moving = lerp(moving, playing ? 1 : 0, 1 - Math.exp(-dt * 2.5)); mouse.x = lerp(mouse.x, mouse.tx, 1 - Math.exp(-dt * 3)); mouse.y = lerp(mouse.y, mouse.ty, 1 - Math.exp(-dt * 3));
  if (!busy) {
    if (playing && !dragging) clock = (clock + dt * moving * speed) % TOTAL; // train eases to a stop on pause
    const i = at(clock); if (i !== index) { enter(i); ui(); return; }
    const s = scenes[i], lt = clock - s.start; cover.style.opacity = dragging ? 0 : (1 - smooth(0, FADE, Math.max(lt, held(now))) ) + smooth(s.dur - FADE, s.dur - 0.05, lt);
    frame(dt);
    if (raw > 0.036 && raw < 0.3) slow++; else slow = Math.max(0, slow - 0.5); if (slow > 45 && quality > 0.55) { quality = Math.max(0.55, quality * 0.82); slow = 0; resize(); }
  }
  ui();
}
// a scene entered by seeking fades in on its own clock, so landing mid-scene or near its start still reveals it
let enteredAt = 0; const held = (now) => (now - enteredAt) / 1000;

/* ---------- interface ---------- */
const img = thumbnails({ ...vehicles, ...Object.fromEntries(Object.entries(glyphs).map(([k, fn]) => ['g_' + k, { fn, rx: 0.12, ry: -0.35 }])) }, 120);
document.querySelector('link[rel=icon]').href = img.train; const words = { train: 'by train', bus: 'by bus', car: 'by car', boat: 'by boat', cafe: 'from a teahouse', spa: 'from a hot spring' };
const track = $('#track'), btn = (id, g, label) => { const b = $(id); b.innerHTML = `<img src="${img['g_' + g]}" alt="">`; b.setAttribute('aria-label', label); b.title = label; };
btn('#prev', 'prev', 'Previous scene'); btn('#next', 'next', 'Next scene'); btn('#full', 'full', 'Full screen');
track.innerHTML = scenes.map((s, i) => `<button class="seg" data-i="${i}" style="flex:${s.dur}" aria-label="Go to ${s.name}, ${words[s.by]}"><img src="${img[s.by]}" alt=""><span class="rail"><i></i></span><b>${s.short}</b></button>`).join('') + '<div id="head"></div>';
const segs = [...track.querySelectorAll('.seg')], head = $('#head'), slider = $('#scrub'); slider.max = TOTAL; slider.step = 0.1;
let idle, capTimer; function caption(i) { const s = scenes[i]; $('#cap').classList.remove('on'); clearTimeout(capTimer); capTimer = setTimeout(() => { $('#capBy').innerHTML = `<img src="${img[s.by]}" alt=""> ${words[s.by]}`; $('#capName').textContent = s.name; $('#capZh').textContent = s.zh; $('#capNote').textContent = s.note; $('#cap').classList.add('on'); }, 350); enteredAt = performance.now() + 500; document.title = `${s.name} · Taiwan Tour`; }
const fmt = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`; let shown = '';
function ui() {
  const i = at(clock), s = scenes[i], k = (clock - s.start) / s.dur; segs.forEach((g, j) => { const f = j < i ? 1 : j > i ? 0 : k; g.querySelector('i').style.transform = `scaleX(${f})`; g.classList.toggle('on', j === i); });
  const r = segs[i]; head.style.transform = `translateX(${r.offsetLeft + r.offsetWidth * k}px)`; slider.value = clock; const t = `${fmt(clock)} / ${fmt(TOTAL)}`; if (t !== shown) { $('#time').textContent = shown = t; slider.setAttribute('aria-valuetext', `${s.name}, ${t}`); }
}
function setPlay(p) { playing = p; btn('#play', p ? 'pause' : 'play', p ? 'Pause' : 'Play'); document.body.classList.toggle('paused', !p); wake(); }
function seek(t) { clock = ((t % TOTAL) + TOTAL) % TOTAL; enteredAt = performance.now() - 600; ui(); }
$('#play').onclick = () => setPlay(!playing); const jump = (d) => { const i = at(clock); seek(d < 0 && clock - scenes[i].start > 4 ? scenes[i].start : scenes[(i + d + scenes.length) % scenes.length].start); }; $('#prev').onclick = () => jump(-1); $('#next').onclick = () => jump(1); $('#full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.());
// drag anywhere on the timeline, or click a scene
let dragging = false, scrubTo = null; const pos = (e) => { const b = track.getBoundingClientRect(), x = e.clientX - b.left; for (const g of segs) { if (x <= g.offsetLeft + g.offsetWidth || g === segs.at(-1)) { const j = +g.dataset.i; return scenes[j].start + clamp((x - g.offsetLeft) / g.offsetWidth, 0, 0.999) * scenes[j].dur; } } };
track.addEventListener('pointerdown', (e) => { dragging = true; track.setPointerCapture(e.pointerId); seek(pos(e)); e.preventDefault(); }); track.addEventListener('pointermove', (e) => { if (dragging) seek(pos(e)); }); for (const n of ['pointerup', 'pointercancel']) track.addEventListener(n, () => { dragging = false; });
track.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.dataset.i) seek(scenes[+e.target.dataset.i].start); });
slider.oninput = () => seek(+slider.value);
addEventListener('keydown', (e) => { if (e.target === slider && e.key.startsWith('Arrow')) return; if (e.key === ' ' && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'A') { e.preventDefault(); setPlay(!playing); } else if (e.key === 'ArrowRight') seek(clock + 5); else if (e.key === 'ArrowLeft') seek(clock - 5); });
addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; mouse.tx = (e.clientX / innerWidth) * 2 - 1; mouse.ty = (e.clientY / innerHeight) * 2 - 1; });
let touchX = null; canvas.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true }); canvas.addEventListener('touchmove', (e) => { mouse.tx = clamp(mouse.tx - (e.touches[0].clientX - touchX) / innerWidth * 2, -1, 1); touchX = e.touches[0].clientX; }, { passive: true });
function wake() { document.body.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => playing && document.body.classList.add('idle'), 6000); } for (const n of ['pointermove', 'pointerdown', 'keydown']) addEventListener(n, wake); wake();
const fromHash = () => { const s = scenes.find((q) => '#' + q.id === location.hash); if (s) seek(s.start); }; addEventListener('hashchange', fromHash);
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); location.reload(); });
setPlay(true); fromHash(); window.tour = { seek, setPlay, scenes, info: () => ({ clock, index, quality, calls: renderer.info.render, busy }), shot(i, k = 0.5) { setPlay(false); seek(scenes[i].start + scenes[i].dur * k); } };
requestAnimationFrame(loop);
