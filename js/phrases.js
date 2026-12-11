import { phrases, signs } from './phrases-data.js?v=1';
import { url, photo, credit } from './photos.js?v=7';
const P = 'raohe22', im = document.querySelector('#hero img'); im.srcset = [1280, 1920, 3840].map((w) => `${url(P, w)} ${w}w`).join(', '); im.sizes = '100vw'; im.src = url(P, 1920); im.alt = photo(P).alt; document.querySelector('#hero small').innerHTML = credit(P);
// speech: the browser's own Mandarin voice, Taiwan first; hidden if there is none
const say = window.speechSynthesis; let voice = null;
const pick = () => { const v = say?.getVoices() || []; voice = v.find((x) => /zh[-_]TW/i.test(x.lang)) || v.find((x) => /^zh|cmn/i.test(x.lang)) || null; document.body.classList.toggle('voice', !!voice); };
if (say) { pick(); say.addEventListener?.('voiceschanged', pick); }
const speak = (t) => { if (!voice) return; say.cancel(); const u = new SpeechSynthesisUtterance(t.replace(/[…·]/g, ' ')); u.voice = voice; u.lang = voice.lang; u.rate = 0.82; say.speak(u); };
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const row = ([zh, py, en, note], hok) => `<li><button class="zh" lang="zh-Hant" data-zh="${esc(zh)}" data-py="${esc(py)}" data-en="${esc(en)}" aria-label="Show ${esc(en)} large">${zh}</button><div><h3>${en}</h3><p class="py" lang="zh-Latn">${py}</p>${note ? `<p>${note}</p>` : ''}</div>${hok ? '' : `<button class="play" data-say="${esc(zh)}" aria-label="Play: ${esc(en)}">▶</button>`}</li>`;
const sign = ([zh, py, en, s, note]) => `<li class="sign"><button class="plate ${s}" lang="zh-Hant" data-zh="${esc(zh)}" data-py="${esc(py)}" data-en="${esc(en)}" aria-label="Show ${esc(en)} large"><b>${zh}</b><i>${en}</i></button><div><h3>${en}</h3><p class="py" lang="zh-Latn">${py}</p>${note ? `<p>${note}</p>` : ''}</div><button class="play" data-say="${esc(zh)}" aria-label="Play: ${esc(en)}">▶</button></li>`;
const sec = (s, f, cls = '') => `<section${cls}><div><h2>${s.h}</h2>${s.note ? `<p class="note">${s.note}</p>` : ''}</div><ul>${s.items.map((i) => f(i, s.hokkien)).join('')}</ul></section>`;
document.querySelector('#info').innerHTML = `<nav class="jump" aria-label="Sections"><a href="#phrases">Phrases</a><a href="#signs">Signs</a></nav><div id="phrases">${phrases.map((s) => sec(s, row)).join('')}</div><h2 class="part" id="signs">Signs</h2>${signs.map((s) => sec(s, sign, ' class="signs"')).join('')}<p class="foot">Audio uses your device’s own Mandarin voice, so it varies by phone. Taiwan writes in traditional characters, and Taiwanese lines have no audio.</p>`;
const big = document.querySelector('#big'), [bz, bp, be] = [big.querySelector('p'), big.querySelector('span'), big.querySelector('small')];
const open = (b) => { bz.textContent = b.dataset.zh; bp.textContent = b.dataset.py; be.textContent = b.dataset.en; big.hidden = false; big.querySelector('button').focus(); };
document.addEventListener('click', (e) => { const p = e.target.closest('.play'); if (p) return speak(p.dataset.say); const z = e.target.closest('[data-zh]'); if (z) return open(z); if (e.target.closest('#big')) big.hidden = true; });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') big.hidden = true; });
