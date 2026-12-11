// The projector: photographs in, one graded frame out. Everything is a function of (clock, ambient time), so any moment can be scrubbed to.
import { best, photo } from '../photos.js?v=3';
const FS = `#version 300 es
precision highp float; out vec4 o; uniform sampler2D A,B; uniform vec2 res; uniform vec4 pa,pb; uniform vec4 fa,fb; uniform float k,kind,T,night,mob;
// p = zoom, pan x, pan y, aspect. f = unused, mist, rain, unused
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fb4(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*n(p); p=p*2.03+7.1; a*=.5; } return s; }
// smooth enlargement (bicubic) and a touch of sharpening, strongest when the picture is being stretched
vec3 cub(sampler2D t, vec2 u){ vec2 z=vec2(textureSize(t,0)),p=u*z-.5,f=fract(p),i=floor(p)+.5; vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2,o=w2/w12; vec2 a=(i-1.)/z,b=(i+o)/z,d=(i+2.)/z; vec3 r=texture(t,b).rgb*w12.x*w12.y+texture(t,vec2(a.x,b.y)).rgb*w0.x*w12.y+texture(t,vec2(d.x,b.y)).rgb*w3.x*w12.y+texture(t,vec2(b.x,a.y)).rgb*w12.x*w0.y+texture(t,vec2(b.x,d.y)).rgb*w12.x*w3.y; return r/(w12.x*w12.y+w0.x*w12.y+w3.x*w12.y+w12.x*w0.y+w12.x*w3.y); }
vec3 crisp(sampler2D t, vec2 u, vec2 px){ float mag=1./max(px.x*float(textureSize(t,0).x),.001); vec3 c=mag>1.?cub(t,u):texture(t,u).rgb; vec2 e=px*max(1.,mag*.75); vec3 bl=(texture(t,u+vec2(e.x,0)).rgb+texture(t,u-vec2(e.x,0)).rgb+texture(t,u+vec2(0,e.y)).rgb+texture(t,u-vec2(0,e.y)).rgb)*.25; vec3 d=c-bl; return clamp(c+clamp(d*mix(.35,.8,smoothstep(.8,1.6,mag)),-.09,.09),0.,1.); }
vec3 shot(sampler2D t, vec2 u, vec4 p, vec4 f){
  float sa=res.x/res.y; vec2 s=(sa>p.w?vec2(1.,p.w/sa):vec2(sa/p.w,1.))/p.x;
  vec2 q=s*.5+p.yz*(1.-s)+(u-.5)*s;
  vec3 c=crisp(t,clamp(q,.001,.999),s/res);
  if(f.y>0.){ float m=fb4(vec2(u.x*2.2*sa-T*.05,u.y*3.2+T*.022))*fb4(vec2(u.x*1.3*sa+T*.03,u.y*2.-T*.05)+9.); m=smoothstep(.16,.5,m)*smoothstep(.05,.75,u.y); float l=dot(c,vec3(.3,.6,.1)); c=mix(c,mix(vec3(.93,.95,.97),c+.35,.35),m*f.y*(.45+.4*l)); }
  if(f.z>0.){ for(int i=0;i<3;i++){ float z=14.+float(i)*16.; vec2 r=vec2(u.x*z*sa+u.y*z*.16,u.y*1.7+T*(2.1-float(i)*.35)+h(vec2(floor(u.x*z*sa+u.y*z*.16),float(i)))*9.); float id=h(floor(r)+float(i)*3.); vec2 g=fract(r); c+=vec3(.75,.7,.68)*step(.72,id)*smoothstep(.06,.0,abs(g.x-.5))*smoothstep(0.,.5,g.y)*smoothstep(1.,.7,g.y)*(.22-.05*float(i)); } }
  return c; }
void main(){ vec2 u=gl_FragCoord.xy/res; u.y=1.-u.y; vec3 c;
  if(k>=1.) c=shot(B,u,pb,fb); else { float e=k*k*(3.-2.*k);
    if(kind>.5){ // scene change: a soft edge of light sweeps across, both frames sliding with it
      float ed=u.x*.8+(u.y-.5)*.25+.1; ed+=(n(u*vec2(3.,5.)+k)-.5)*.1; float m=smoothstep(0.,.34,e*1.5-ed); vec3 a=shot(A,u+vec2(-.05*e,0.),pa,fa), b=shot(B,u+vec2(.07*(1.-e),0.),pb,fb); c=mix(a,b,m); float fl=m*(1.-m)*4.; c+=vec3(1.,.62,.32)*fl*.3; }
    else { // within a scene: the bright parts of the next picture arrive first, like a double exposure
      vec3 a=shot(A,(u-.5)/(1.+.05*e)+.5,pa,fa), b=shot(B,(u-.5)/(1.+.04*(e-1.))+.5,pb,fb); float l=dot(b,vec3(.3,.59,.11)); float m=smoothstep(0.,1.,clamp(e*1.7-.7*(1.-l),0.,1.)); m=mix(m,1.,smoothstep(.8,1.,e)); c=mix(a,b,m); } }
  // the grade: one look over every photographer's picture
  float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,1.06); c=mix(c,c*c*(3.-2.*c),.32); c*=mix(vec3(.93,.99,1.06),vec3(1.05,1.,.93),smoothstep(.12,.75,l)); 
  vec2 v=(u-.5)*vec2(1.,.92); c*=1.-.62*smoothstep(.32,.86,length(v)); 
  float g=h(gl_FragCoord.xy*.7+fract(T*7.)*91.)-.5; c+=g*.028*(1.-.6*l); o=vec4(c*night,1.); }`;
const VS = '#version 300 es\nvoid main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.); }';
export function projector(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) return null;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr); gl.bindVertexArray(gl.createVertexArray());
  const u = (n) => gl.getUniformLocation(pr, n), U = Object.fromEntries(['A', 'B', 'res', 'pa', 'pb', 'fa', 'fb', 'k', 'kind', 'T', 'night'].map((n) => [n, u(n)])); gl.uniform1i(U.A, 0); gl.uniform1i(U.B, 1);
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic'), tex = new Map(), wait = new Map(); let tick = 0;
  const phone = Math.min(screen.width, screen.height) < 600, KEEP = phone ? 5 : 7;
  // how many pixels wide a picture must be to fill this screen at its closest zoom
  const need = (k) => { const p = photo(k), d = Math.min(devicePixelRatio || 1, 2); return Math.min(phone ? 2560 : 3840, Math.ceil(Math.max(innerWidth, innerHeight * p.w / p.h) * d * 1.2)); };
  async function fetchImg(k, w) { const r = await fetch(best(k, navigator.connection?.saveData ? Math.min(w, 1280) : w), { mode: 'cors', referrerPolicy: 'no-referrer' }); if (!r.ok) throw new Error(r.status); const b = await r.blob(), bm = await createImageBitmap(b); if (bm.width < w * 1.3) return bm; const q = await createImageBitmap(bm, { resizeWidth: w, resizeHeight: Math.round(w * bm.height / bm.width), resizeQuality: 'high' }); bm.close(); return q; }
  function load(k) { // resolves when ready to draw; failures are remembered for a while so the film moves on
    if (tex.has(k)) { tex.get(k).at = ++tick; return; } if (wait.has(k)) return;
    wait.set(k, 1); const put = (bm) => { const old = tex.get(k); const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bm); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      tex.set(k, { t, a: bm.width / bm.height, w: bm.width, at: old?.at ?? ++tick }); if (old?.t) gl.deleteTexture(old.t); bm.close(); while (tex.size > KEEP) { const [o, e] = [...tex].sort((x, y) => x[1].at - y[1].at)[0]; if (e.t) gl.deleteTexture(e.t); tex.delete(o); } };
    // a small copy first, so a jump along the line shows something at once; the full picture then takes its place
    let full = false; fetchImg(k, 960).then((bm) => { if (full) bm.close(); else put(bm); }).catch(() => {}); 
    (async () => { const go = async (w) => { const bm = await fetchImg(k, w); full = true; put(bm); }; try { await go(need(k)); } catch { await new Promise((r) => setTimeout(r, 1500)); try { await go(1280); } catch (e) { console.warn('photo failed', k, e); if (!tex.has(k)) tex.set(k, { bad: performance.now(), at: ++tick }); } } wait.delete(k); })();
  }
  const ok = (k) => { const e = tex.get(k); if (e?.bad && performance.now() - e.bad > 20000) { tex.delete(k); return false; } return !!e; }, good = (k) => !!tex.get(k)?.t;
  function resize() { const d = Math.min(devicePixelRatio || 1, 2); canvas.width = Math.round(innerWidth * d); canvas.height = Math.round(innerHeight * d); gl.viewport(0, 0, canvas.width, canvas.height); }
  const ease = (x) => x * x * (3 - 2 * x) * 0.5 + x * 0.5, mix = (r, x) => r[0] + (r[1] - r[0]) * x;
  function put(i, s, x) { const e = tex.get(s.k); gl.activeTexture(i ? gl.TEXTURE1 : gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, e.t); e.at = ++tick; const q = ease(x), n = i ? 'b' : 'a'; gl.uniform4f(U['p' + n], mix(s.z || [1.08, 1.14], q), mix(s.x || [0.5, 0.5], q), mix(s.y || [0.5, 0.5], q), e.a); gl.uniform4f(U['f' + n], 0, s.fx === 'mist' ? 0.6 : s.fx === 'steam' ? 1 : 0, s.fx === 'rain' ? 1 : 0, 0); }
  /** draw shot b at progress xb; if k<1, coming out of shot a at progress xa */
  function draw({ a, xa, b, xb, k, kind }, T, night = 1) { if (!good(b.k)) return false; if (k < 1 && (!a || !good(a.k))) k = 1; put(1, b, xb); if (k < 1) put(0, a, xa); gl.uniform2f(U.res, canvas.width, canvas.height); gl.uniform1f(U.k, k); gl.uniform1f(U.kind, kind); gl.uniform1f(U.T, T); gl.uniform1f(U.night, night); gl.drawArrays(gl.TRIANGLES, 0, 3); return true; }
  resize(); addEventListener('resize', resize); return { load, ok, good, draw };
}
// the things that never stop, even when the film does
export function airborne(canvas) {
  const c = canvas.getContext('2d'); let W, H, d; const size = () => { d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; canvas.width = W * d; canvas.height = H * d; }; size(); addEventListener('resize', size);
  const R = (i, s = 1) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
  const dot = (() => { const q = document.createElement('canvas'); q.width = q.height = 64; const g = q.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#ff9a3c'); r.addColorStop(0.3, 'rgba(255,130,50,.5)'); r.addColorStop(1, 'rgba(255,140,60,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return q; })();
  const kinds = {
    birds(T, a) { c.strokeStyle = `rgba(18,16,20,${0.72 * a})`; c.lineCap = 'round'; for (let i = 0; i < 9; i++) { const s = 2.6 + R(i) * 2.6, v = 13 + R(0, 4) * 9, x = ((R(1, 2) * W + T * v) % (W * 1.5)) - W * 0.25 + (i - 4) * 26 + R(i, 5) * 14, y = H * 0.2 + Math.abs(i - 4) * 10 + Math.sin(T * 0.4 + i) * 5 + R(i, 3) * 12, f = Math.sin(T * (5.4 + R(i, 7)) + i * 1.7) * Math.max(0.15, Math.sin(T * 0.6 + i * 0.4)); c.lineWidth = s * 0.3; c.beginPath(); c.moveTo(x - s * 2, y - f * s * 1.4); c.quadraticCurveTo(x - s * 0.8, y - s * 0.7 - f * s * 0.4, x, y); c.quadraticCurveTo(x + s * 0.8, y - s * 0.7 - f * s * 0.4, x + s * 2, y - f * s * 1.4); c.stroke(); } },
    petals(T, a) { for (let i = 0; i < 34; i++) { const z = 0.35 + R(i) * 0.9, x = ((R(i, 2) * 1.3 * W + T * (16 + 30 * z) + Math.sin(T * 0.9 + i) * 26) % (W * 1.2)) - W * 0.1, y = ((R(i, 3) * H + T * (20 + 24 * z)) % (H * 1.1)) - H * 0.05; c.save(); c.translate(x, y); c.rotate(T * (0.5 + R(i, 4)) + i); c.scale(1, Math.abs(Math.sin(T * 1.6 + i)) * 0.8 + 0.2); c.globalAlpha = a * (z > 1.1 ? 0.4 : 0.85); if (z > 1.1) c.filter = 'blur(2px)'; c.fillStyle = i % 3 ? '#f7d3da' : '#fbe9ea'; c.beginPath(); c.ellipse(0, 0, 5.4 * z, 3.4 * z, 0, 0, 7); c.fill(); c.restore(); } },
    lanterns(T, a) { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 26; i++) { const z = 0.25 + R(i) ** 2, y = H * 1.05 - ((R(i, 3) * H * 1.2 + T * (7 + 13 * z)) % (H * 1.15)), x = R(i, 2) * W + Math.sin(T * 0.25 + i * 2) * 18 * z, s = 26 * z * (0.9 + 0.1 * Math.sin(T * 7 + i * 3)); c.globalAlpha = a * 0.75; c.drawImage(dot, x - s, y - s, s * 2, s * 2); } } };
  return (fx, T, a = 1) => { c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H); for (const [f, k] of fx) if (kinds[f] && k > 0.01) { c.save(); kinds[f](T, k * a); c.restore(); } };
}
