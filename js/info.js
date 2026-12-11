import { info, all } from './travel.js?v=9';
import { url, photo, credit } from './photos.js?v=10';
const ext = 'target="_blank" rel="noopener"', P = 'duoliang22', host = (u) => new URL(u).hostname.replace(/^www\./, '');
const im = document.querySelector('#hero img'); im.srcset = [1280, 1920, 3840].map((w) => `${url(P, w)} ${w}w`).join(', '); im.sizes = '100vw'; im.src = url(P, 1920); im.alt = photo(P).alt; document.querySelector('#hero small').innerHTML = credit(P);
const app = (id) => { const a = all[id]; return `<li><div><h3>${a.name}${a.zh === a.name ? '' : ` <span lang="zh-Hant">${a.zh}</span>`}</h3><p>${a.text}</p></div><div class="get">${a.links.map(([l, u]) => `<a href="${u}" ${ext} aria-label="${a.name}: ${l}">${l}</a>`).join('')}</div></li>`; };
const site = ([l, u, t]) => `<li><div><h3><a href="${u}" ${ext}>${l}</a></h3>${t ? `<p>${t}</p>` : ''}</div><span class="host">${host(u)}</span></li>`;
const phone = ([n, t]) => `<li><div><h3><a href="tel:${n}">${n}</a></h3><p>${t}</p></div></li>`;
document.querySelector('#info').innerHTML = info.map((s) => `<section><h2>${s.h}</h2><ul>${(s.apps || []).map(app).join('')}${(s.links || []).map(site).join('')}${(s.phones || []).map(phone).join('')}</ul></section>`).join('');
