// Small drawing helpers. Everything is made in code, nothing is loaded.
export const W = 480, H = 270;
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently:false }); g.imageSmoothingEnabled = false; return [c, g]; };
export const rgb = h => { const n = parseInt(h.slice(1), 16); return [n>>16, n>>8&255, n&255]; };
export const mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return '#'+p.map((v, i) => Math.round(v+(q[i]-v)*t).toString(16).padStart(2, '0')).join(''); };
export const int = (h, a = 255) => { const [r, g, b] = rgb(h); return ((a<<24)|(b<<16)|(g<<8)|r)>>>0; };
export function rng(seed) { let s = seed>>>0 || 1; return () => { s = s+0x6D2B79F5|0; let t = Math.imul(s^s>>>15, 1|s); t = t+Math.imul(t^t>>>7, 61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
export const hash = (x, y = 0) => { let h = Math.imul(x|0, 374761393)+Math.imul(y|0, 668265263)|0; h = Math.imul(h^h>>>13, 1274126177); return ((h^h>>>16)>>>0)/4294967296; };
const sm = t => t*t*(3-2*t);
export const noise = (x, y = 0) => { const a = Math.floor(x), b = Math.floor(y), u = sm(x-a), v = sm(y-b); return (hash(a,b)*(1-u)+hash(a+1,b)*u)*(1-v)+(hash(a,b+1)*(1-u)+hash(a+1,b+1)*u)*v; };
export const loopNoise = (x, per, s) => { const a = Math.floor(x), u = sm(x-a), m = v => ((v%per)+per)%per; return hash(m(a), s)*(1-u)+hash(m(a+1), s)*u; };
export const BAYER = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v => (v+.5)/16);
export const bay = (x, y) => BAYER[(y&3)*4+(x&3)];
// a sky or a glow with few colours and a dither pattern between them
export function ramp(g, w, h, stops, y0 = 0) {
  const im = g.createImageData(w, h), d = new Uint32Array(im.data.buffer), n = 22, cols = [];
  for (let i = 0; i <= n; i++) { let t = i/n, k = 0; while (k < stops.length-2 && t > stops[k+1][0]) k++; const [a, ca] = stops[k], [b, cb] = stops[k+1]; cols.push(int(mix(ca, cb, Math.max(0, Math.min(1, (t-a)/(b-a)))))); }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = y/(h-1)*n, i = Math.floor(v); d[y*w+x] = cols[Math.min(n, i+(v-i > bay(x, y) ? 1 : 0))]; }
  g.putImageData(im, 0, y0);
}
const glows = new Map();
export function glow(r, col, steps = 5) { // round light with stepped, dithered edge
  const id = r+col+steps; let c = glows.get(id); if (c) return c; let g; [c, g] = canvas(r*2, r*2); const im = g.createImageData(r*2, r*2), d = new Uint32Array(im.data.buffer);
  for (let y = 0; y < r*2; y++) for (let x = 0; x < r*2; x++) { const q = Math.hypot(x-r+.5, y-r+.5)/r; if (q >= 1) continue; const v = (1-q)*(1-q)*steps*1.6, i = Math.floor(v+bay(x, y)*.9); d[y*r*2+x] = int(col, Math.min(255, Math.round(255*Math.min(1, i/steps)))); }
  g.putImageData(im, 0, 0); glows.set(id, c); return c;
}
export function disc(g, x, y, r) { for (let j = -r; j <= r; j++) { const q = Math.round(Math.sqrt(Math.max(0, r*r-j*j))); g.rect(Math.round(x)-q, Math.round(y)+j, q*2, 1); } }
// tiny 5 pixel type, only for key caps on stones
