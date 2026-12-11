import { scenes } from './scenes.js?v=3';
import { projector, airborne } from './film.js?v=3';
import { credit, photo, url } from '../photos.js?v=3';
import { places } from '../places.js';

const $ = (s) => document.querySelector(s), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SHOT = 6.4, OPEN = 1.6, DIS = 1.5, CHANGE = 1.9; // seconds: a shot, extra for each scene's title, a dissolve, a scene change
const shots = []; let acc = 0; scenes.forEach((s, i) => { s.start = acc; s.shots.forEach((h, j) => { const dur = SHOT + (j ? 0 : OPEN); shots.push({ ...h, i, j, start: acc, dur }); acc += dur; }); s.dur = acc - s.start; }); const TOTAL = acc, N = shots.length;
const at = (t) => { let i = N - 1; while (i > 0 && shots[i].start > t) i--; return i; };
const film = projector($('#view')); if (!film) document.body.classList.add('flat'); const air = calm ? null : airborne($('#air'));

/* ---------- time ---------- */
let clock = 0, cur = -1, playing = true, last = performance.now(), amb = 0, speed = 1, drawn = false, started = false;
const ready = (n) => !film || film.ok(shots[n].k);
function preload(n) { if (!film) { for (const k of [0, 1]) new Image().src = url(shots[(n + k) % N].k, 1920); return; } for (let k = -1; k < 4; k++) if (k !== -1 || started) film.load(shots[(n + k + N) % N].k); }
function loop(now) {
  requestAnimationFrame(loop); const dt = clamp((now - last) / 1000, 0, 0.1); last = now; amb += dt; speed += ((playing ? 1 : 0) - speed) * (1 - Math.exp(-dt * 4));
  if (document.body.classList.contains('loading') && ready(at(clock))) { document.body.classList.remove('loading'); started = true; }
  let n = at(clock);
  if (started && !scrub) { const t = clock + dt * speed, m = at(t % TOTAL); if (m === n || ready(m)) clock = t % TOTAL; n = at(clock); } // hold on the last frame rather than cut to nothing
  if (n !== cur) { if (cur < 0 || ready(n)) enter(n); else preload(n); }
  const s = shots[n], lt = clock - s.start, first = !s.j, p = shots[(n - 1 + N) % N], d = first ? CHANGE : DIS, k = scrub || calm ? 1 : clamp(lt / d, 0, 1);
  if (film) drawn = film.draw({ a: p, xa: 1 + lt / (p.dur + d) * 0.12, b: s, xb: calm ? 0.5 : clamp(lt / (s.dur + CHANGE), 0, 1), k, kind: first ? 1 : 0 }, calm ? 0 : amb) || drawn;
  air?.(k < 1 && p.fx !== s.fx ? [[p.fx, 1 - k], [s.fx, k]] : [[s.fx, 1]], amb); route(s.i, clock - scenes[s.i].start); ui();
}

/* ---------- titles ---------- */
const words = { train: 'By train', bus: 'By bus', car: 'By car', boat: 'By boat', cafe: 'In a teahouse', spa: 'In a hot spring' };
let shownScene = -1, capT;
const split = (el, text) => { el.setAttribute('aria-label', text); el.innerHTML = [...text].map((c, i) => `<i aria-hidden="true" style="--i:${i}"><b>${c === ' ' ? '&nbsp;' : c}</b></i>`).join(''); };
const lines = (text) => text.split(' ').map((w, i) => `<i style="--i:${i}">${w}</i>`).join(' ');
function enter(n) {
  cur = n; preload(n); const s = shots[n], sc = scenes[s.i], cap = $('#cap');
  if (!film) { const f = $('#flat'); f.style.opacity = 0; setTimeout(() => { f.src = url(s.k, 1920); f.style.opacity = 1; }, 300); }
  if (s.i !== shownScene) { shownScene = s.i; cap.classList.remove('on', 'small'); clearTimeout(capT); capT = setTimeout(() => { $('#capBy').textContent = `${words[sc.by]}, stop ${s.i + 1} of ${scenes.length}`; $('#capName').innerHTML = sc.name.split(' ').map((w, i) => `<i style="--i:${i}"><b>${w}</b></i>`).join(' '); split($('#capZh'), sc.zh); cap.offsetWidth; cap.classList.add('on'); }, 250); document.title = `${sc.name} · Taiwan Tour`; for (const b of $('#guide').querySelectorAll('button')) b.toggleAttribute('aria-current', +b.dataset.i === s.i); }
  const note = $('#capNote'); note.classList.remove('on'); cap.classList.toggle('small', s.j > 0); setTimeout(() => { if (cur !== n) return; note.innerHTML = lines(s.line); note.offsetWidth; note.classList.add('on'); }, s.j ? 450 : 1100); $('#photo').innerHTML = credit(s.k);
}

/* ---------- route map, drawn from the same height data as Explore ---------- */
const mapC = $('#route'), mx = mapC.getContext('2d'); let land = null; const W = 455, H = 760;
const xy = ([lon, lat]) => [((((lon + 180) / 360 * 512 - 426) * 256 - 100) / 2), ((((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * 512 - 218) * 256 - 140) / 2)];
const where = { taipei: 'taipei101', lotus: 'dragontiger' }, stop = scenes.map((s) => xy(s.id === 'beitou' ? [121.511, 25.138] : places.find((p) => p.id === (where[s.id] || s.id)).ll));
{ const im = new Image(); im.onload = () => { const q = document.createElement('canvas'); q.width = W; q.height = H; const g = q.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, W, H); for (let i = 0; i < d.data.length; i += 4) { const on = d.data[i + 2] > 128, m = (d.data[i] * 256 + d.data[i + 1]) / 8; d.data[i] = 255; d.data[i + 1] = 236; d.data[i + 2] = 214; d.data[i + 3] = on ? 34 + Math.min(95, m / 24) : 0; } g.putImageData(d, 0, 0); land = q; }; im.src = 'data/map.png'; }
function route(i, t) {
  const show = t < 8.4 && !scrub; mapC.classList.toggle('on', show); if (!show || !land) return; const s = mapC.width / W; mx.setTransform(s, 0, 0, s, 0, 0); mx.clearRect(0, 0, W, H); mx.drawImage(land, 0, 0); mx.lineCap = mx.lineJoin = 'round';
  mx.strokeStyle = 'rgba(255,207,154,.5)'; mx.lineWidth = 3; mx.beginPath(); for (let k = 0; k < i; k++) k ? mx.lineTo(...stop[k]) : mx.moveTo(...stop[k]); mx.stroke();
  const e = clamp((t - 1) / 3.4, 0, 1), q = e < 0.5 ? 4 * e ** 3 : 1 - (2 - 2 * e) ** 3 / 2, a = stop[(i - 1 + stop.length) % stop.length], b = stop[i], dx = b[0] - a[0], dy = b[1] - a[1], c = [(a[0] + b[0]) / 2 - dy * 0.16, (a[1] + b[1]) / 2 + dx * 0.16], P = (u) => [0, 1].map((x) => (1 - u) ** 2 * a[x] + 2 * u * (1 - u) * c[x] + u * u * b[x]);
  mx.strokeStyle = '#ffcf9a'; mx.lineWidth = 5; mx.beginPath(); for (let u = 0; u <= 40; u++) mx.lineTo(...P(u / 40 * q)); mx.stroke();
  stop.forEach((p, k) => { mx.fillStyle = k <= i ? '#ffcf9a' : 'rgba(255,236,214,.55)'; mx.beginPath(); mx.arc(...p, 6, 0, 7); mx.fill(); }); const h = P(q), r = 12 + (calm ? 0 : Math.sin(amb * 4) * 2.5); mx.fillStyle = 'rgba(255,207,154,.35)'; mx.beginPath(); mx.arc(...h, r + 9, 0, 7); mx.fill(); mx.fillStyle = '#fff3e2'; mx.beginPath(); mx.arc(...h, 10, 0, 7); mx.fill();
}

/* ---------- interface ---------- */
let img = {}; const icon = (id, g, label) => { const b = $(id); b.dataset.g = g; b.innerHTML = img['g_' + g] ? `<img src="${img['g_' + g]}" alt="">` : ''; b.setAttribute('aria-label', label); b.title = label; };
const track = $('#track'), slider = $('#scrub'); slider.max = TOTAL; slider.step = 0.1; icon('#full', 'full', 'Full screen');
$('#ticks').innerHTML = scenes.map((s) => `<i style="left:${s.start / TOTAL * 100}%"></i>`).join('');
$('#guide').innerHTML = scenes.map((s, i) => `<li><button data-i="${i}"><img loading="lazy" src="${url(s.shots[0].k, 330)}" alt=""><span>${s.name}<small lang="zh-Hant">${s.zh}</small></span></button></li>`).join('');
import('../models.js').then(({ thumbnails, vehicles, glyphs }) => { img = thumbnails({ train: vehicles.train, ...Object.fromEntries(Object.entries(glyphs).map(([k, fn]) => ['g_' + k, { fn, rx: 0.12, ry: -0.35 }])) }, 120); $('link[rel=icon]').href = img.train; for (const id of ['#play', '#full']) icon(id, $(id).dataset.g, $(id).title); }).catch(() => document.body.classList.add('noicons'));
const fmt = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`; let shown = '', idle;
function ui() { const k = clock / TOTAL; $('#fill').style.transform = `scaleX(${k})`; $('#head').style.left = k * 100 + '%'; const t = fmt(clock); if (t !== shown) { shown = t; slider.value = clock; $('#time').innerHTML = `${t} <span>/ ${fmt(TOTAL)}</span>`; slider.setAttribute('aria-valuetext', `${scenes[shots[at(clock)].i].name}, ${t}`); } }
function setPlay(p) { playing = p; icon('#play', p ? 'pause' : 'play', p ? 'Pause' : 'Play'); document.body.classList.toggle('paused', !p); wake(); }
function seek(t) { clock = ((t % TOTAL) + TOTAL) % TOTAL; preload(at(clock)); ui(); }
$('#play').onclick = () => setPlay(!playing); $('#full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.());
const stops = (o) => { document.body.classList.toggle('stops', o); $('#stops').setAttribute('aria-expanded', o); }; $('#stops').onclick = () => stops(!document.body.classList.contains('stops')); $('#guide').onclick = (e) => { const b = e.target.closest('button'); if (b) { seek(scenes[+b.dataset.i].start); stops(false); } };
let scrub = false; const tAt = (e) => { const b = track.getBoundingClientRect(); return clamp((e.clientX - b.left) / b.width, 0, 0.9995) * TOTAL; }, tip = $('#tip');
track.addEventListener('pointerdown', (e) => { scrub = true; track.setPointerCapture(e.pointerId); seek(tAt(e)); e.preventDefault(); }); track.addEventListener('pointermove', (e) => { const t = tAt(e), s = shots[at(t)]; tip.innerHTML = `<img src="${url(s.k, 330)}" alt="">${scenes[s.i].name}`; tip.style.left = clamp(t / TOTAL * 100, 6, 94) + '%'; if (scrub) seek(t); }); for (const n of ['pointerup', 'pointercancel']) track.addEventListener(n, () => { scrub = false; });
slider.oninput = () => seek(+slider.value); $('#view').addEventListener('click', () => { stops(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') stops(false); if (e.target === slider && e.key.startsWith('Arrow')) return; if (e.key === ' ' && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'A') { e.preventDefault(); setPlay(!playing); } else if (e.key === 'ArrowRight') seek(clock + 5); else if (e.key === 'ArrowLeft') seek(clock - 5); });
function wake() { document.body.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => playing && document.body.classList.add('idle'), 5000); } for (const n of ['pointermove', 'pointerdown', 'keydown']) addEventListener(n, wake); wake();
const fromHash = () => { const s = scenes.find((q) => '#' + q.id === location.hash); if (s) seek(s.start); }; addEventListener('hashchange', fromHash);
$('#view').addEventListener('webglcontextlost', (e) => { e.preventDefault(); location.reload(); });
setPlay(true); fromHash(); preload(at(clock)); window.tour = { seek, setPlay, scenes, shots, TOTAL, info: () => ({ clock, cur, started, drawn }) }; requestAnimationFrame(loop);
