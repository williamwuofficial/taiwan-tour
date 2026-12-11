import { phrases, signs } from './phrases-data.js?v=1';
import { url, photo, credit } from './photos.js?v=7';
import { zhuyin } from './zhuyin.js?v=1';
const P = 'raohe22', im = document.querySelector('#hero img'); im.srcset = [1280, 1920, 3840].map((w) => `${url(P, w)} ${w}w`).join(', '); im.sizes = '100vw'; im.src = url(P, 1920); im.alt = photo(P).alt; document.querySelector('#hero small').innerHTML = credit(P);
// speech: the browser's own Mandarin voice, Taiwan first; hidden if there is none
const say = window.speechSynthesis; let voice = null;
const pick = () => { const v = say?.getVoices() || []; voice = v.find((x) => /zh[-_]TW/i.test(x.lang)) || v.find((x) => /^zh|cmn/i.test(x.lang)) || null; document.body.classList.toggle('voice', !!voice); };
if (say) { pick(); say.addEventListener?.('voiceschanged', pick); }
const speak = (t) => { if (!voice) return; say.cancel(); const u = new SpeechSynthesisUtterance(t.replace(/[…·]/g, ' ')); u.voice = voice; u.lang = voice.lang; u.rate = 0.82; say.speak(u); };
const zy = (py) => { const z = zhuyin(py); return z ? `<p class="zy" lang="zh-Bopo" title="Zhuyin">${z}</p>` : ''; };
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const row = ([zh, py, en, note], hok) => `<li><span class="zh" lang="zh-Hant">${zh}</span><div><h3>${en}</h3><p class="py" lang="zh-Latn">${py}</p>${hok ? '' : zy(py)}${note ? `<p>${note}</p>` : ''}</div>${hok ? '' : `<button class="play" data-say="${esc(zh)}" aria-label="Play: ${esc(en)}">▶</button>`}</li>`;
const sign = ([zh, py, en, s, note]) => `<li class="sign"><span class="plate ${s}" lang="zh-Hant"><b>${zh}</b><i>${en}</i></span><div><h3>${en}</h3><p class="py" lang="zh-Latn">${py}</p>${zy(py)}${note ? `<p>${note}</p>` : ''}</div><button class="play" data-say="${esc(zh)}" aria-label="Play: ${esc(en)}">▶</button></li>`;
const sec = (s, f, cls = '') => `<section${cls}><div><h2>${s.h}</h2>${s.note ? `<p class="note">${s.note}</p>` : ''}</div><ul>${s.items.map((i) => f(i, s.hokkien)).join('')}</ul></section>`;
document.querySelector('#info').innerHTML = `<nav class="jump" aria-label="Sections"><a href="#phrases">Phrases</a><a href="#signs">Signs</a></nav><div id="phrases">${phrases.map((s) => sec(s, row)).join('')}</div><h2 class="part" id="signs">Signs</h2>${signs.map((s) => sec(s, sign, ' class="signs"')).join('')}<p class="foot">Audio uses your device’s own Mandarin voice, so it varies by phone. Taiwan writes in traditional characters. The small symbols under the pinyin are Zhuyin (bopomofo), the phonetic script Taiwanese children learn instead of pinyin, and what you’ll see on phone keyboards here. Taiwanese lines have no audio.</p>`;
document.addEventListener('click', (e) => { const p = e.target.closest('.play'); if (p) speak(p.dataset.say); });
