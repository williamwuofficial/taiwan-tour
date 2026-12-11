"""One-off: turns the hand-picked Wikimedia Commons list into js/photos.js.
Usage: python3 photos.py picks.txt  (lines: place|code|file|WxH|licence|author)"""
import sys, json, hashlib, urllib.parse
CAP = json.load(open(sys.argv[2])) ; out = {}
for l in open(sys.argv[1]):
    p, c, f, wh, lic, by = l.rstrip('\n').split('|')
    if c not in CAP: continue
    f = f.replace(' ', '_'); h = hashlib.md5(f.encode()).hexdigest(); w, hh = map(int, wh.split('x'))
    out[c] = dict(p=h[0] + '/' + h[:2] + '/' + urllib.parse.quote(f, safe="(),!'*:@&=+$;~-._"), w=w, h=hh, by=by, lic='Attribution' if lic == 'Attribution' else lic, alt=CAP[c])
miss = set(CAP) - set(out); assert not miss, miss
L = {'CC0': 'publicdomain/zero/1.0'}
js = "// Photos, all from Wikimedia Commons under open licences. Loaded from there, never copied here. Made by tools/photos.py.\nconst P = {\n" + ''.join(f"  {k}: {json.dumps(v, ensure_ascii=False)},\n" for k, v in out.items()) + """};
const CC = (l) => { if (l === 'CC0') return 'https://creativecommons.org/publicdomain/zero/1.0/'; const m = l.match(/^CC (BY(?:-SA)?) ([\\d.]+)(?: (\\w\\w))?/); return m && `https://creativecommons.org/licenses/${m[1].toLowerCase()}/${m[2]}/${m[3] ? m[3] + '/' : ''}`; };
const TH = [330, 500, 960, 1280, 1920, 3840];
/** url at (about) the width asked for, from Wikimedia's standard sizes */
export const url = (k, w) => { const p = P[k], f = p.p.split('/').pop(), s = TH.find((t) => t >= w) || 3840, q = s < p.w ? s : 1920; return `https://upload.wikimedia.org/wikipedia/commons/thumb/${p.p}/${q}px-${f}`; };
/** smallest file at least w wide: a standard size, or the photographer's original */
export const best = (k, w) => { const p = P[k], s = TH.find((t) => t >= w * 0.95) || 3840; return s < p.w ? url(k, s) : 'https://upload.wikimedia.org/wikipedia/commons/' + p.p; };
export const page = (k) => 'https://commons.wikimedia.org/wiki/File:' + P[k].p.split('/').pop();
export const photo = (k) => P[k];
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const credit = (k) => { const p = P[k], u = CC(p.lic); return `Photo: <a href="${page(k)}" target="_blank" rel="noopener">${esc(p.by)}</a>${u ? `, <a href="${u}" target="_blank" rel="noopener license">${p.lic}</a>` : p.lic === 'Public domain' ? ', public domain' : ', via Wikimedia Commons'}`; };
"""
open('js/photos.js', 'w').write(js); print(len(out))
