// Pinyin with tone marks → Zhuyin (bopomofo), the phonetic script Taiwan teaches children.
// Splits run-together words (hǎoyìsi) into syllables by longest match; punctuation passes through.
const I = { b: 'ㄅ', p: 'ㄆ', m: 'ㄇ', f: 'ㄈ', d: 'ㄉ', t: 'ㄊ', n: 'ㄋ', l: 'ㄌ', g: 'ㄍ', k: 'ㄎ', h: 'ㄏ', j: 'ㄐ', q: 'ㄑ', x: 'ㄒ', zh: 'ㄓ', ch: 'ㄔ', sh: 'ㄕ', r: 'ㄖ', z: 'ㄗ', c: 'ㄘ', s: 'ㄙ' };
const F = { a: 'ㄚ', o: 'ㄛ', e: 'ㄜ', ê: 'ㄝ', ai: 'ㄞ', ei: 'ㄟ', ao: 'ㄠ', ou: 'ㄡ', an: 'ㄢ', en: 'ㄣ', ang: 'ㄤ', eng: 'ㄥ', er: 'ㄦ', ong: 'ㄨㄥ',
  i: 'ㄧ', ia: 'ㄧㄚ', ie: 'ㄧㄝ', iao: 'ㄧㄠ', iu: 'ㄧㄡ', ian: 'ㄧㄢ', in: 'ㄧㄣ', iang: 'ㄧㄤ', ing: 'ㄧㄥ', iong: 'ㄩㄥ',
  u: 'ㄨ', ua: 'ㄨㄚ', uo: 'ㄨㄛ', uai: 'ㄨㄞ', ui: 'ㄨㄟ', uan: 'ㄨㄢ', un: 'ㄨㄣ', uang: 'ㄨㄤ', ü: 'ㄩ', üe: 'ㄩㄝ', üan: 'ㄩㄢ', ün: 'ㄩㄣ' };
// syllables with no initial, as spelled
const Z = { yi: 'ㄧ', ya: 'ㄧㄚ', ye: 'ㄧㄝ', yao: 'ㄧㄠ', you: 'ㄧㄡ', yan: 'ㄧㄢ', yin: 'ㄧㄣ', yang: 'ㄧㄤ', ying: 'ㄧㄥ', yong: 'ㄩㄥ', wu: 'ㄨ', wa: 'ㄨㄚ', wo: 'ㄨㄛ', wai: 'ㄨㄞ', wei: 'ㄨㄟ', wan: 'ㄨㄢ', wen: 'ㄨㄣ', wang: 'ㄨㄤ', weng: 'ㄨㄥ', yu: 'ㄩ', yue: 'ㄩㄝ', yuan: 'ㄩㄢ', yun: 'ㄩㄣ' };
const S = {}; // every valid toneless syllable → bopomofo
for (const [k, v] of Object.entries(Z)) S[k] = v; for (const f of ['a', 'o', 'e', 'ai', 'ei', 'ao', 'ou', 'an', 'en', 'ang', 'eng', 'er']) S[f] = F[f];
for (const [i, iz] of Object.entries(I)) for (const [f, fz] of Object.entries(F)) {
  if (f === 'er' || f === 'ê') continue;
  if ('jqx'.includes(i)) { if (f[0] === 'i') S[i + f] = iz + fz; else if (f[0] === 'ü') S[i + 'u' + f.slice(1)] = iz + fz; continue; }
  if (f[0] === 'ü') { if ('nl'.includes(i)) S[i + f] = iz + fz; continue; }
  if (f === 'i') { S[i + 'i'] = ['zh', 'ch', 'sh', 'r', 'z', 'c', 's'].includes(i) ? iz : iz + fz; continue; }
  S[i + f] = iz + fz;
}
const T = { ā: ['a', 1], á: ['a', 2], ǎ: ['a', 3], à: ['a', 4], ē: ['e', 1], é: ['e', 2], ě: ['e', 3], è: ['e', 4], ī: ['i', 1], í: ['i', 2], ǐ: ['i', 3], ì: ['i', 4], ō: ['o', 1], ó: ['o', 2], ǒ: ['o', 3], ò: ['o', 4], ū: ['u', 1], ú: ['u', 2], ǔ: ['u', 3], ù: ['u', 4], ǖ: ['ü', 1], ǘ: ['ü', 2], ǚ: ['ü', 3], ǜ: ['ü', 4] };
const MARK = ['˙', '', 'ˊ', 'ˇ', 'ˋ'];
// 不 is written with its changed tone in the pinyin (bú yào); Zhuyin keeps the dictionary tone
const CITE = { 'bu2': 4 };
function word(w) { // one run of letters, e.g. "hǎoyìsi"
  const ch = [...w.normalize('NFC').toLowerCase()], plain = ch.map((c) => (T[c] ? T[c][0] : c)).join(''), tone = ch.map((c) => (T[c] ? T[c][1] : 0));
  const out = []; let p = 0;
  while (p < plain.length) {
    let n = Math.min(6, plain.length - p);
    // longest syllable that doesn't leave the rest unreadable
    for (; n > 0; n--) { const s = plain.slice(p, p + n); if (S[s] && (p + n === plain.length || ok(plain.slice(p + n)))) break; }
    if (n && p + n < plain.length && 'aoe'.includes(plain[p + n])) n = 0; // a syllable inside a word never starts with a, o or e
    if (!n) { for (n = Math.min(6, plain.length - p); n > 0; n--) { const s = plain.slice(p, p + n); if (S[s] && (p + n === plain.length || (!'aoe'.includes(plain[p + n]) && ok(plain.slice(p + n))))) break; } }
    if (!n) return null;
    const s = plain.slice(p, p + n); let t = Math.max(...tone.slice(p, p + n)); t = CITE[s + t] || t;
    out.push(t === 0 ? MARK[0] + S[s] : S[s] + MARK[t]); p += n;
  }
  return out.join(' ');
}
const memo = {}; function ok(r) { if (r in memo) return memo[r]; for (let n = Math.min(6, r.length); n > 0; n--) if (S[r.slice(0, n)] && (n === r.length || (!'aoe'.includes(r[n]) && ok(r.slice(n))))) return (memo[r] = true); return (memo[r] = false); }
/** "bù hǎoyìsi" → "ㄅㄨˋ ㄏㄠˇ ㄧˋ ˙ㄙ"; null if any part isn't pinyin */
export function zhuyin(py) {
  let bad = false; const r = py.replace(/[’']/g, ' ').replace(/[a-zA-ZāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜüÜ]+/g, (w) => { const z = word(w); if (!z) bad = true; return z; });
  return bad ? null : r.replace(/\s*([?!,，])/g, '$1').replace(/\s+/g, ' ').trim();
}
