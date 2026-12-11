import { T, Kit, col, mix, clamp, lerp, smooth, M } from './core.js';
import { nz } from './cine.js';
import { icons, icon, spinParts, thumbnails, glyphs, vehicles, train, hsr, hsrCar } from './models.js?v=3';
import { places } from './places.js';
import { details, tw } from './details.js?v=3';
import { maps, mapUrl, dirUrl, local, more, extras, all } from './travel.js?v=3';
import { url, best, photo, credit } from './photos.js?v=3';
import { scenes } from './tour/meta.js';

const $ = (s) => document.querySelector(s), canvas = $('#map');
let R; try { R = new T.WebGLRenderer({ canvas, antialias: true }); } catch { document.body.classList.add('nogl'); throw new Error('WebGL unavailable'); }
R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.setPixelRatio(Math.min(devicePixelRatio, 1.75));
const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.5, 300), isl = new T.Group(); scene.add(isl);
// late sun, low in the west
const SUN = new T.Vector3(-0.8, 0.62, -0.42).normalize(); scene.background = col('#1a1420'); scene.add(new T.HemisphereLight('#cfc8e4', '#77594a', 1.9)); const sun = new T.DirectionalLight('#ffc182', 4.6); sun.position.copy(SUN).multiplyScalar(40); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 90 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; scene.add(sun);
const W = 455, H = 760, SC = 20, toX = (px) => (px - W / 2) / SC, toZ = (py) => (py - H / 2) / SC;
const ll2 = ([lon, lat]) => [((((lon + 180) / 360 * 512 - 426) * 256 - 100) / 2), ((((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * 512 - 218) * 256 - 140) / 2)];

const env = { uT: { value: 0 }, uNz: { value: nz() } }, SHADE = 'float cloudAt(vec2 p){ vec2 q=p*.021+uT*vec2(.0016,.0006); float n=texture2D(uNz,q).r*.65+texture2D(uNz,q*2.7+uT*.0009).g*.35; return smoothstep(.5,.72,n); }\n';
/* ---- island from the height map ---- */
const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data/map.png'; });
const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g2 = cv.getContext('2d', { willReadFrequently: true }); g2.drawImage(im, 0, 0); const px = g2.getImageData(0, 0, W, H).data;
const ht = new Float32Array(W * H), sd = new Float32Array(W * H); for (let i = 0; i < W * H; i++) { ht[i] = (px[i * 4] * 256 + px[i * 4 + 1]) / 8; sd[i] = (px[i * 4 + 2] - 128) / 2; }
const hy = (m) => Math.pow(Math.max(0, m) / 3900, 0.85) * 2.5;
const sample = (x, y) => { const xi = clamp(Math.floor(x), 0, W - 2), yi = clamp(Math.floor(y), 0, H - 2), u = x - xi, v = y - yi, k = yi * W + xi; return lerp(lerp(ht[k], ht[k + 1], u), lerp(ht[k + W], ht[k + W + 1], u), v); };
const at = (p, q) => new T.Vector3(toX(p), hy(sample(p, q)), toZ(q));
{
  const pos = new Float32Array(W * H * 3), cl = new Float32Array(W * H * 3), idx = [], A = col('#7d8446'), B = col('#a39a68'), C = col('#5a7a3a'), D = col('#7d8a52'), P = col('#a3968a'), q = new T.Color();
  for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++, k++) { const m = ht[k]; pos[k * 3] = toX(i); pos[k * 3 + 1] = hy(m); pos[k * 3 + 2] = toZ(j); const edge = smooth(0, 9, sd[k]); if (m < 260) q.copy(B).lerp(A, edge).lerp(C, smooth(60, 260, m)); else if (m < 2500) q.copy(C).lerp(D, smooth(260, 2200, m)); else q.copy(D).lerp(P, smooth(2500, 2800, m)); cl[k * 3] = q.r; cl[k * 3 + 1] = q.g; cl[k * 3 + 2] = q.b; }
  for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) { const k = j * W + i; if (Math.max(sd[k], sd[k + 1], sd[k + W], sd[k + W + 1]) > -0.1) idx.push(k, k + W, k + 1, k + 1, k + W, k + W + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(cl, 3)); g.setAttribute('sdf', new T.BufferAttribute(sd, 1)); g.setIndex(idx); g.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }); mat.onBeforeCompile = (s) => { Object.assign(s.uniforms, env); s.vertexShader = 'attribute float sdf; varying float vS; varying vec3 vL;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vS=sdf; vL=position;'); s.fragmentShader = 'varying float vS; varying vec3 vL; uniform sampler2D uNz; uniform float uT;\n' + SHADE + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    if(vS<0.) discard; { vec2 q=vL.xz; vec4 a=texture2D(uNz,q*.9),b=texture2D(uNz,q*.23),f=texture2D(uNz,q*3.1); float low=smoothstep(.16,.03,vL.y); diffuseColor.rgb*=mix(.35+.95*a.b*f.b+.35*b.r,.7+.5*f.a,low); vec2 fc=floor(q*9.+b.rg*3.); float h=fract(sin(dot(fc,vec2(12.9,78.2)))*43758.5); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*mix(vec3(.75,1.,.6),vec3(1.35,1.2,.9),h),low*.6); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.42,.3),smoothstep(2.2,.3,vS)*.6); diffuseColor.rgb*=1.-.45*cloudAt(q+vec2(1.6,.85)); }`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    { float town=smoothstep(.52,.72,texture2D(uNz,vL.xz*.11+.3).r)*smoothstep(.14,.02,vL.y)*smoothstep(1.,5.,vS); vec2 g=vL.xz*26.; vec2 id=floor(g); float h=fract(sin(dot(id,vec2(41.3,289.1)))*45758.5); float d=length(fract(g)-.5); totalEmissiveRadiance+=vec3(1.,.66,.3)*step(.55,h)*smoothstep(.4,.05,d)*town*1.5; }`); };
  const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; isl.add(m);
}
const sdf = new T.CanvasTexture(cv); sdf.minFilter = sdf.magFilter = T.LinearFilter; sdf.generateMipmaps = false;
// the sea: moving swell, evening light, shallows and surf found from the coast distance
const COAST = `float coast(vec2 p){ vec2 q=vec2((p.x*${SC}.+${W / 2}.)/${W}.,1.-(p.y*${SC}.+${H / 2}.)/${H}.); vec2 k=clamp(q,vec2(.004),vec2(.996)); float s=0.; for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++) s+=texture2D(t,k+vec2(float(i),float(j))*vec2(1.3/455.,1.3/760.)).b; s=(s*28.33-128.)*.5; return s-length(q-k)*300.; }\n`.replace(/(\d+\.\d+)\./g, '$1');
const VS = 'varying vec3 wp; varying vec2 p; void main(){ p=position.xz; vec4 w=modelMatrix*vec4(position,1.); wp=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }';
{ const m = new T.Mesh(new T.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: { ...env, t: { value: sdf }, sun: { value: SUN } }, vertexShader: VS, fragmentShader: 'varying vec3 wp; varying vec2 p; uniform sampler2D t,uNz; uniform float uT; uniform vec3 sun;\n' + SHADE + COAST + `
  float hgt(vec2 q){ return texture2D(uNz,q*.05+uT*vec2(.003,.002)).r*1.4+texture2D(uNz,q*.17-uT*vec2(.004,.006)).g*.6+texture2D(uNz,q*.6+uT*vec2(.012,-.008)).r*.2; }
  void main(){ float c=coast(p); vec3 v=normalize(cameraPosition-wp); float e=.06; float h=hgt(p); vec3 n=normalize(vec3(h-hgt(p+vec2(e,0.)),e*5.2,h-hgt(p+vec2(0.,e)))); float fr=.03+.97*pow(1.-max(dot(n,v),0.),5.); vec3 r=reflect(-v,n);
   vec3 sky=mix(vec3(.62,.34,.26),vec3(.13,.12,.24),smoothstep(0.,.75,r.y)); vec3 sea=mix(vec3(.03,.026,.05),vec3(.075,.052,.075),texture2D(uNz,p*.012).r); float sh=exp(min(c,0.)*.17); float rf=texture2D(uNz,p*.4).g; sea=mix(sea,vec3(.12,.17,.15),sh*(.65+.5*rf)); sea+=vec3(.10,.10,.08)*exp(min(c,0.)*.05)*.35;
   vec3 col=mix(sea,sky,clamp(fr*1.5,0.,.9)); vec3 hv=normalize(v+sun); float g=max(dot(n,hv),0.); col+=vec3(1.,.55,.25)*(pow(g,140.)*.9+pow(g,22.)*.16); 
   float w=fract(-c*.16+uT*.05+texture2D(uNz,p*.13).r*1.6); float foam=smoothstep(.0,.08,w)*smoothstep(.34,.08,w)*smoothstep(-7.,-.5,c)*smoothstep(.42,.6,texture2D(uNz,p*1.1+uT*.01).a); foam+=smoothstep(-1.6,-.2,c+rf); col=mix(col,vec3(.8,.68,.58),clamp(foam,0.,1.)*.75);
   col*=1.-.4*cloudAt(p+vec2(1.6,.85)); col=mix(col,vec3(.28,.16,.17),smoothstep(40.,150.,length(wp))*.85); gl_FragColor=vec4(col,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); m.position.y = -0.015; isl.add(m); }
// drifting cloud, built from thin layers, kept thin over the land so places stay readable
for (let i = 0; i < 9; i++) { const m = new T.Mesh(new T.PlaneGeometry(160, 160).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...env, t: { value: sdf }, k: { value: i / 8 }, sun: { value: SUN } }, vertexShader: VS, fragmentShader: 'varying vec3 wp; varying vec2 p; uniform sampler2D t,uNz; uniform float uT,k; uniform vec3 sun;\n' + SHADE + COAST + `
  float dn(vec2 q){ return cloudAt(q)*.62+texture2D(uNz,q*.16+uT*.004).r*.5+texture2D(uNz,q*.5-uT*.006).g*.22; }
  void main(){ float base=cloudAt(p); if(base<.02) discard; float d=dn(p); float a=smoothstep(.52+k*.42,.8+k*.42,d)*smoothstep(.02,.3,base); a*=mix(1.,.1,smoothstep(-26.,2.,coast(p))); a*=smoothstep(78.,40.,length(p)); float l=clamp((d-dn(p+vec2(-.5,-.28)))*1.6+.45+k*.25,0.,1.); vec3 c=mix(vec3(.21,.15,.22),vec3(1.05,.72,.5),l); gl_FragColor=vec4(c,a*.36);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); m.position.y = 2.7 + i * 0.1; m.renderOrder = 5 + i; isl.add(m); }
/* ---- glowing railways ---- */
const rails = await (await fetch('data/rails.json')).json(); let main = null, fast = null;
{ const k = new Kit(); for (const l of rails.lines) { const pts = []; for (let i = 0; i < l.p.length; i += 2) { const v = at(l.p[i], l.p[i + 1]); let m = v.y; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) m = Math.max(m, hy(sample(l.p[i] + a, l.p[i + 1] + b))); pts.push([v.x, m + 0.035, v.z]); } const r = l.k === 'a' ? 0.012 : l.k === 'h' ? 0.032 : 0.02; if (l.k === 'h') { fast = pts; for (const q of pts) q[1] += 0.02; } k.tube(pts, r, l.k === 'h' ? '#ff6a2a' : '#ffc877', { seg: pts.length * 3, rs: 5, glow: 1.5 }); if (l.k === 't' && (!main || pts.length > main.length)) main = pts; } const g = k.build(); isl.add(g); }
const curve = (p) => { const c = new T.CatmullRomCurve3(p.map((q) => new T.Vector3(...q))); c.arcLengthDivisions = 1600; return c; };
// a train: cars on a curve, with a generous invisible target around each so it is easy to tap
function rolling(id, curve, makers, size, speed) {
  const cars = makers.map(([fn, turn]) => { const g = new T.Group(), m = icon(fn, size); m.children[0].rotation.y = turn ? Math.PI : 0; const bx = new T.Mesh(new T.BoxGeometry(size * 1.3, size * 2, size * 1.6)); bx.visible = false; bx.position.y = size * 0.4; g.add(m, bx); isl.add(g); return g; });
  return { id, curve, cars, size, speed, len: curve.getLength(), run: id === 'hsr' ? 0.35 : 0, hover: 0, s: 1 };
}
const rides = [rolling('hsr', curve(fast), [[(k) => hsrCar(k, true)], [(k) => hsrCar(k)], [(k) => hsrCar(k)], [(k) => hsrCar(k, true), 1]], 0.4, 0.5), rolling('tra', curve(main), [[(k) => train(k, { cars: 1, body: '#2f5fa8', stripe: '#f6c443' })], [(k) => train(k, { cars: 1, body: '#2f5fa8', stripe: '#f6c443' })]], 0.32, 0.16)];

/* ---- attractions ---- */
const pins = places.map((p) => { const [x, y] = ll2(p.ll), root = at(x, y), g = icon(icons[p.id], p.s * 0.78), base = new T.Vector3(root.x + p.off[0], 0, root.z + p.off[1]); const bx = base.x * SC + W / 2, bz = base.z * SC + H / 2; base.y = (bx > 0 && bz > 0 && bx < W && bz < H ? hy(sample(bx, bz)) : 0) + 0.28; const k = new Kit(); k.cyl(p.s * 0.36, 0.1, '#4b4046', 0, -0.1, 0, { seg: 40 }); k.torus(p.s * 0.365, 0.016, '#ffca7a', 0, 0, 0, { rx: Math.PI / 2, seg: 40, glow: 1.2 }); const holder = new T.Group(); holder.add(k.build(), g); holder.position.copy(base); isl.add(holder);
  const s = new Kit(); s.beam([root.x, root.y + 0.02, root.z], [base.x, base.y - 0.14, base.z], 0.012, '#e8c690'); s.ball(0.05, '#ffca7a', root.x, root.y + 0.03, root.z); isl.add(s.build({ shadow: false }));
  const b = document.createElement('button'); b.className = 'pin'; b.textContent = p.short || p.name; b.onclick = () => open(p.id); b.onpointerenter = () => (pin.hover = 1); b.onpointerleave = () => (pin.hover = 0); $('#labels').append(b); const pin = { p, holder, b, hover: 0, h: 0, root }; holder.traverse((o) => { o.userData.pin = pin; }); return pin; });
places.forEach((p, i) => { pins[i].idx = i; });
for (const q of rides) { const x = extras[q.id], b = document.createElement('button'); b.className = 'pin rail ' + q.id; b.textContent = x.name; b.onclick = () => open(q.id); b.onpointerenter = () => (q.hover = 1); b.onpointerleave = () => (q.hover = 0); $('#labels').append(b); Object.assign(q, { p: { id: q.id }, b, holder: q.cars[q.id === 'hsr' ? 1 : 0] }); for (const c of q.cars) c.traverse((o) => { o.userData.pin = q; }); }

/* ---- camera ---- */
const ctl = new T.OrbitControls(cam, canvas); Object.assign(ctl, { enableDamping: true, dampingFactor: 0.07, minDistance: 8, maxDistance: 90, minPolarAngle: 0.25, maxPolarAngle: 1.15, rotateSpeed: 0.6, screenSpacePanning: false }); ctl.mouseButtons = { LEFT: T.MOUSE.PAN, MIDDLE: T.MOUSE.DOLLY, RIGHT: T.MOUSE.ROTATE }; ctl.touches = { ONE: T.TOUCH.PAN, TWO: T.TOUCH.DOLLY_ROTATE };
let fly = null; const wide = () => innerWidth / innerHeight > 1.05;
function home(instant) { isl.rotation.y = wide() ? -0.62 : 0; isl.updateMatrixWorld(); const a = innerWidth / innerHeight, d = wide() ? Math.max(48, 82 / a) : Math.max(58, 47 / a); goTo(new T.Vector3(wide() ? -1 : 0, 0, wide() ? 2.4 : 1), new T.Vector3(0, d * 0.82, d * 0.6), instant); }
function goTo(target, offset, instant) { const pos = target.clone().add(offset); if (instant) { ctl.target.copy(target); cam.position.copy(pos); ctl.update(); } else fly = { t: 0, a: cam.position.clone(), b: pos, c: ctl.target.clone(), d: target.clone() }; }
ctl.addEventListener('start', () => { fly = null; });
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---- detail panel ---- */
const img = thumbnails({ ...vehicles, close: { fn: glyphs.close, rx: 0.1, ry: -0.35 } }, 120); $('#shut').innerHTML = `<img src="${img.close}" alt="">`; $('#shut').onclick = () => close(true);
let sel = null, back = null, gal = [], gi = 0; const spinC = document.createElement('canvas'); spinC.id = 'spin'; spinC.setAttribute('aria-hidden', 'true'); const spinR = new T.WebGLRenderer({ canvas: spinC, alpha: true, antialias: true }); spinR.setPixelRatio(Math.min(devicePixelRatio, 2)); spinR.setSize(250, 250, false); spinR.toneMapping = T.ACESFilmicToneMapping; spinR.toneMappingExposure = 1.1; const sS = new T.Scene(), sC = new T.PerspectiveCamera(24, 1, 0.1, 30); sC.position.set(0, 1.7, 5); sC.lookAt(0, 0, 0); sS.add(new T.HemisphereLight('#fff', '#6a7f95', 1.9)); { const l = new T.DirectionalLight('#fff3dc', 2.8); l.position.set(2, 4, 4); sS.add(l); } let model = null;
const ext = 'target="_blank" rel="noopener"', host = (u) => new URL(u).hostname.replace(/^www\./, ''), sec = (h, x) => x ? `<h3>${h}</h3>${x}` : '';
const mapLink = (q, of) => `<a class="map" href="${mapUrl(q)}" ${ext}>Map<span class="sr"> of ${of}</span></a>`;
const shotsHtml = (g) => g.length ? `<div id="shots"><div id="reel">${g.map((k, x) => `<button data-z="${x}" aria-label="Enlarge: ${photo(k).alt}"><img ${x ? 'loading="lazy"' : ''} src="${url(k, 960)}" srcset="${url(k, 960)} 960w, ${url(k, 1280)} 1280w, ${url(k, 1920)} 1920w" sizes="(max-width: 700px) 100vw, 600px" alt="${photo(k).alt}"></button>`).join('')}</div><p class="capline"></p><div class="thumbs">${g.map((k, x) => `<button data-t="${x}" aria-label="Photo ${x + 1}: ${photo(k).alt}"><img loading="lazy" src="${url(k, 330)}" alt=""></button>`).join('')}</div></div>` : '<div class="top"></div>';
const links = (l) => `<ul class="links">${l.map(([x, u]) => `<li><a href="${u}" ${ext}>${x}<span>${host(u)}</span></a></li>`).join('')}</ul>`;
const appCard = (id) => { const a = all[id]; return `<section class="go ${id}"><h3>${a.name} <span lang="zh-Hant">${a.zh === a.name ? '' : a.zh}</span></h3><p>${a.text}</p><div>${a.links.map(([l, u]) => `<a href="${u}" ${ext}>${l}</a>`).join('')}</div></section>`; };
const appRow = '<button class="more" data-go="apps">All the official apps for your trip</button>';
function show(title, modelFn, id, push) { $('.headline').append(spinC); spinC.hidden = !modelFn; const reel = $('#reel'); if (reel) { pic(0); let rt; reel.onscroll = () => { cancelAnimationFrame(rt); rt = requestAnimationFrame(() => pic(Math.round(reel.scrollLeft / reel.clientWidth))); }; } $('#panel').scrollTop = 0; document.body.classList.add('open'); if (model) sS.remove(model); model = null; if (modelFn) { model = icon(modelFn, 1.75, false); sS.add(model); } $('#ttl').focus({ preventScroll: true }); document.title = `${title} · Explore Taiwan`; if (push) history.replaceState(null, '', '#' + id); }
function look(holder) { const w = new T.Vector3(); holder.getWorldPosition(w); const D = 12.5, sx = wide() ? Math.min(600, innerWidth) / innerWidth * D * 0.27 * cam.aspect : 0; goTo(new T.Vector3(w.x + sx, 0, w.z + (wide() ? 0 : 2.6)), new T.Vector3(0, D * 0.72, D * 0.72), calm); }
const mark = () => [...pins, ...rides].forEach((q) => q.b.classList.toggle('on', q === sel));
function openExtra(id, push) {
  const x = extras[id], ride = rides.find((q) => q.id === id); if (!sel) back = document.activeElement; sel = ride || { p: { id } }; mark(); gal = x.photos; gi = 0;
  $('#body').innerHTML = `${shotsHtml(gal)}<div class="headline"><div><h2 id="ttl" tabindex="-1">${x.name}</h2><p class="zh" lang="zh-Hant">${x.zh}</p></div></div><p class="lead">${x.lead}</p>
  ${x.facts ? `<dl class="facts">${x.facts.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>` : ''}${x.app ? appCard(x.app) : ''}${x.see ? sec(x.heading, `<ul>${x.see.map((s) => `<li>${s}</li>`).join('')}</ul>`) : ''}${x.tips ? sec('Good to know', `<ul>${x.tips.map((s) => `<li>${s}</li>`).join('')}</ul>`) : ''}
  ${x.apps ? x.apps.map(appCard).join('') : ''}${sec('Official websites', links(x.links))}${x.app ? appRow : ''}`;
  show(x.name, id === 'hsr' ? hsr : id === 'tra' ? vehicles.train : null, id, push); if (ride) look(ride.holder);
}
const tourName = (id) => scenes.find((s) => s.id === id);
function open(id, push = true) {
  if (extras[id]) return openExtra(id, push); const i = places.findIndex((p) => p.id === id); if (i < 0) return; if (!sel) back = document.activeElement; sel = pins[i]; const p = places[i]; mark(); const t = p.tour && tourName(p.tour), n = places[(i + 1) % places.length], v = places[(i - 1 + places.length) % places.length];
  const d = details[id], mp = maps[id]; gal = d.photos; gi = 0; const sight = (s) => { const h = s.match(/<b>(.*?)<\/b>/)?.[1] || s, k = Object.keys(mp.sights || {}).find((x) => h.startsWith(x)); return s + (k ? ' ' + mapLink(mp.sights[k], h.replace(/[.:]$/, '')) : ''); };
  $('#body').innerHTML = `${shotsHtml(gal)}
  <div class="headline"><div><h2 id="ttl" tabindex="-1">${p.name}</h2><p class="zh" lang="zh-Hant">${p.zh}</p></div></div><p class="lead">${p.lead}</p><p class="gmaps"><a href="${mapUrl(mp.at)}" ${ext}>Open in Google Maps</a><a href="${dirUrl(mp.dir || mp.at)}" ${ext}>Directions</a></p>${p.warn ? `<p class="warn">${p.warn}</p>` : ''}
  <dl class="facts"><dt>Best time</dt><dd>${d.when}</dd><dt>Allow</dt><dd>${d.allow}</dd>${d.hours ? `<dt>Hours</dt><dd>${d.hours}</dd>` : ''}<dt>Get there</dt><dd>${p.go}</dd></dl>
  ${sec('What you can see', `<ul>${p.see.map((s) => `<li>${sight(s)}</li>`).join('')}</ul>`)}${sec('Eat and drink', `<p>${d.eat}</p>${mp.eat ? `<p class="eatmaps">${Object.entries(mp.eat).map(([l, q]) => `<a class="map" href="${mapUrl(q)}" ${ext}>${l}</a>`).join('')}</p>` : ''}`)}${sec('Good to know', `<ul>${d.tips.map((s) => `<li>${s}</li>`).join('')}</ul>`)}${p.fact ? `<p class="fact">${p.fact}</p>` : ''}
  ${appCard(local[id])}
  ${t ? `<a class="ride" href="index.html#${t.id}"><img src="${img[t.by]}" alt="">See it on the tour</a>` : ''}
  ${sec('Official websites', links([...d.links, ...(more[id] || [])]))}${appRow}
  ${d.gov ? sec('Official photos', `<div class="gov">${d.gov.map(([x, l]) => `<a href="${tw}collection/${x}" ${ext}><img loading="lazy" referrerpolicy="no-referrer" src="${tw}coverimage/${x.split('_')[0]}" alt="">${l}</a>`).join('')}</div><p class="src">From Taiwan’s Tourism Administration open media library. Each opens the official page with its photographer and full-size download.</p>`) : ''}
  <div class="step"><button data-go="${v.id}">Previous: ${v.short || v.name}</button><button data-go="${n.id}">Next: ${n.short || n.name}</button></div>`;
  for (const a of document.querySelectorAll('.gov img')) a.onerror = () => a.closest('a').remove(); show(p.name, icons[id], id, push); look(sel.holder);
}
function pic(x) { gi = x; $('.capline').innerHTML = `<b>${photo(gal[x]).alt}</b><span>${credit(gal[x])}</span>`; document.querySelectorAll('.thumbs button').forEach((b, y) => b.toggleAttribute('aria-current', y === x)); }
const box = $('#box'); function zoom(x) { gi = (x + gal.length) % gal.length; const k = gal[gi], im = box.querySelector('img'); im.src = best(k, Math.min(3840, innerWidth * Math.min(devicePixelRatio, 2))); im.alt = photo(k).alt; box.querySelector('p').innerHTML = `<b>${photo(k).alt}</b><br>${credit(k)}`; if (!box.open) box.showModal(); }
box.onclick = (e) => { const q = e.target.dataset.d; if (q === undefined) { if (e.target === box || e.target.tagName === 'IMG') box.close(); return; } if (q === '0') box.close(); else zoom(gi + +q); }; box.onkeydown = (e) => { if (e.key === 'ArrowRight') zoom(gi + 1); if (e.key === 'ArrowLeft') zoom(gi - 1); e.stopPropagation(); }; box.onclose = () => { const r = $('#reel'); if (r) r.scrollLeft = gi * r.clientWidth; };
function close(focus) { if (!sel) return; sel = null; mark(); document.body.classList.remove('open'); document.title = 'Explore Taiwan · Taiwan Tour'; history.replaceState(null, '', location.pathname); if (focus) { home(calm); back?.focus?.(); } }
$('#body').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const { go, z, t } = b.dataset; if (go) open(go); else if (z) zoom(+z); else if (t) { const r = $('#reel'); r.scrollTo({ left: +t * r.clientWidth, behavior: calm ? 'auto' : 'smooth' }); } }; addEventListener('keydown', (e) => { if (e.key === 'Escape' && !box.open) close(true); });
// clicking the 3D models
const ray = new T.Raycaster(), m2 = new T.Vector2(); let down = null; const hit = (e) => { m2.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(m2, cam); const h = ray.intersectObjects([...pins.map((p) => p.holder), ...rides.flatMap((q) => q.cars)], true)[0]; return h?.object.userData.pin; };
canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; }); canvas.addEventListener('pointerup', (e) => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) { const p = hit(e); if (p) open(p.p.id); } down = null; }); let hov = null, hovT = 0; canvas.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'touch' || performance.now() - hovT < 60) return; hovT = performance.now(); const p = hit(e); if (hov && hov !== p) hov.hover = 0; hov = p; if (p) p.hover = 1; canvas.style.cursor = p ? 'pointer' : ''; });

/* ---- loop ---- */
function resize() { R.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); } let wasWide = wide(); addEventListener('resize', () => { resize(); if (wide() !== wasWide) { wasWide = wide(); home(true); } }); resize(); home(true);
const v = new T.Vector3(), tmp = new T.Vector3(); let last = performance.now(), T0 = 0; const boxes = [];
function labels() { // project, then hide labels that would collide; nearest first, selected always wins
  boxes.length = 0; const order = [...pins, ...rides].map((p) => { p.holder.getWorldPosition(v); v.y -= 0.2; p.dist = v.distanceTo(cam.position); v.project(cam); p.sx = (v.x * 0.5 + 0.5) * innerWidth; p.sy = (-v.y * 0.5 + 0.5) * innerHeight; p.vis = v.z < 1; return p; }).sort((a, b) => (b === sel) - (a === sel) || b.hover - a.hover || a.dist - b.dist);
  for (const p of order) { p.w ||= p.b.offsetWidth; p.bh ||= p.b.offsetHeight; const x = p.sx - p.w / 2, y = p.sy + 5, r = [x, y, x + p.w, y + p.bh]; const ok = p.vis && x > -p.w && x < innerWidth && y > 0 && y < innerHeight && !boxes.some((q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]); if (ok) boxes.push(r); p.b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; p.b.style.opacity = ok ? 1 : 0; p.b.style.pointerEvents = ok ? 'auto' : 'none'; p.b.style.zIndex = p === sel || p.hover ? 3 : 1; }
}
function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(0.06, (now - last) / 1000); last = now; T0 += dt; env.uT.value = T0;
  if (fly) { fly.t = Math.min(1, fly.t + dt / 1.25); const k = fly.t < 0.5 ? 4 * fly.t ** 3 : 1 - (-2 * fly.t + 2) ** 3 / 2; cam.position.lerpVectors(fly.a, fly.b, k); ctl.target.lerpVectors(fly.c, fly.d, k); if (fly.t === 1) fly = null; }
  ctl.target.x = clamp(ctl.target.x, -18, 18); ctl.target.z = clamp(ctl.target.z, -20, 20); ctl.update();
  for (const p of pins) { p.h = lerp(p.h, p.hover || p === sel ? 1 : 0, 1 - Math.exp(-dt * 9)); p.holder.children[1].position.y = p.h * 0.18 + (calm ? 0 : Math.sin(T0 * 1.4 + p.idx) * 0.02); p.holder.scale.setScalar((1 + p.h * 0.22) * clamp(cam.position.distanceTo(ctl.target) / 27, 1, 1.75)); p.holder.rotation.y = -isl.rotation.y + (calm ? 0 : Math.sin(T0 * 0.5 + p.idx * 1.3) * 0.22) - 0.35; spinParts(p.holder, dt); }
  for (const q of rides) { // trains wait while you point at them or read about them
    if (!q.hover && q !== sel && !calm) q.run += dt * q.speed / q.len; q.s = lerp(q.s, clamp(cam.position.distanceTo(ctl.target) / 24, 1, 2.6) * (q.hover || q === sel ? 1.3 : 1), 1 - Math.exp(-dt * 6));
    const tri = (x) => { x = ((x % 2) + 2) % 2; return x > 1 ? 2 - x : x; }, n = q.cars.length, gap = q.size * 1.05 * q.s / q.len, span = gap * n, at = q.id === 'hsr' ? span / 2 + tri(q.run) * (1 - span) : (q.run % 1) * (1 - span) + span / 2;
    q.cars.forEach((c, i) => { const u = clamp(at + ((n - 1) / 2 - i) * gap, 0, 1); q.curve.getPointAt(u, c.position); q.curve.getTangentAt(u, tmp); c.position.y += 0.03; c.rotation.y = -Math.atan2(tmp.z, tmp.x); c.scale.setScalar(q.s); });
  }
  R.render(scene, cam); labels(); if (model && sel) { model.rotation.y = calm ? -0.5 : T0 * 0.55; spinParts(model, dt); spinR.render(sS, sC); }
}
document.querySelector('link[rel=icon]').href = img.train; R.compile(scene, cam); requestAnimationFrame(loop); document.body.classList.add('ready'); if (location.hash) open(location.hash.slice(1), false); addEventListener('hashchange', () => open(location.hash.slice(1), false)); $('#apps').onclick = () => open('apps'); window.explore = { open, close, home, rides };
