// Paints a whole room once for each state of the world. The pictures are ready before you play, so a turn costs nothing.
import { T, K, GROUP } from './level.js';
import { canvas, int, hash, noise, bay, rng, mix } from './gfx.js';
export const isHard = c => c === 1 || c === 5 || c === 7 || c === 8 || c >= GROUP;
// a leafy cloud: many balls lit from the upper left
export function foliage(g, cx, cy, balls, cols, seed, soft = false) {
  if (!soft) { const q = rng(seed*31+7), more = []; for (const [x, y, r] of balls) { more.push([x, y, r*.86]); for (let i = 0; i < 7; i++) { const a = q()*6.28, d = r*(.55+q()*.5); more.push([x+Math.cos(a)*d*1.1, y+Math.sin(a)*d*.85, r*(.22+q()*.26)]); } } balls = more; }
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y, r] of balls) { x0 = Math.min(x0, x-r-3); y0 = Math.min(y0, y-r-3); x1 = Math.max(x1, x+r+3); y1 = Math.max(y1, y+r+3); }
  x0 |= 0; y0 |= 0; const w = Math.ceil(x1-x0), h = Math.ceil(y1-y0), [c, q] = canvas(w, h), im = q.createImageData(w, h), d = new Uint32Array(im.data.buffer), pal = cols.map(v => int(v));
  // ball by ball into a height picture, so the cost follows the area of the leaves
  const top = new Float32Array(w*h).fill(-1), li = new Float32Array(w*h), N = new Float32Array(w*h).fill(-1), N2 = new Float32Array(w*h);
  for (const [bx, by, r] of balls) { const xa = Math.max(0, Math.floor(bx-r-x0)), xb = Math.min(w-1, Math.ceil(bx+r-x0)), ya = Math.max(0, Math.floor(by-r-y0)), yb = Math.min(h-1, Math.ceil(by+r-y0)), rr = r*r, m = r*(soft ? .25 : .5), lift = by*.12;
    for (let y = ya; y <= yb; y++) { const py = y+y0, dy = (py-by)*1.12, left = rr-dy*dy; if (left <= 0) continue; for (let x = xa; x <= xb; x++) { const dx = x+x0-bx, d0 = left-dx*dx; if (d0 <= -m) continue; const i = y*w+x; if (N[i] < 0) { const px = x+x0+seed; N[i] = noise(px*.42, py*.42); if (!soft) N2[i] = hash(px>>1, py>>1); }
      const k = d0-(soft ? N[i] : N[i]*2.2+N2[i]*1.2-.6)*m; if (k <= 0) continue; const q2 = Math.sqrt(k), z = q2-lift; if (z > top[i]) { top[i] = z; li[i] = (-dx*.45-dy*.85)/r+q2/r*.32; } } } }
  for (let y = 0; y < h; y++) { const py = y+y0; for (let x = 0; x < w; x++) { const i = y*w+x; if (top[i] < 0 && !li[i]) continue; const px = x+x0, v = soft ? (li[i]+.8)*1.5+(N[i]-.5)*.35+(bay(px, py)-.5)*.7 : (li[i]*.7-py/(y1-y0)*.9+.35)*1.75+(N[i]-.5)*1.7+(N2[i]-.5)*.9+(bay(px, py)-.5)*.4; d[i] = pal[Math.max(0, Math.min(3, Math.floor(v)))]; } }
  q.putImageData(im, 0, 0); g.drawImage(c, Math.round(cx+x0), Math.round(cy+y0));
}
// smooth bodies made of egg shapes: [x, y, rx, ry, lift]. Light from the upper left, with short fur
export function form(g, w, h, eggs, cols, seed = 1) {
  const [c, q] = canvas(w, h), im = q.createImageData(w, h), d = new Uint32Array(im.data.buffer), pal = cols.map(v => int(v));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const fur = noise(x*.5+y*.16+seed, y*.12)-.5, edge = noise(x*.7, y*.7+seed)*.07; let z = -1e9, v = 0; for (const [cx, cy, rx, ry, up = 0] of eggs) { const a = (x-cx)/rx, b = (y-cy)/ry, k = 1-a*a-b*b-edge; if (k <= 0) continue; const n = Math.sqrt(k), t = n*Math.min(rx, ry)+up; if (t > z) { z = t; v = -a*.35-b*.75+n*.35; } } if (z > -1e8) d[y*w+x] = pal[Math.max(0, Math.min(cols.length-1, Math.floor((v+.62)*cols.length*.62+fur*1.1+(bay(x, y)-.5)*.6)))]; }
  q.putImageData(im, 0, 0); g.drawImage(c, 0, 0);
}
export function trunk(g, x0, y0, r0, x1, y1, r1, wood) { // pixel limb with bark
  const n = Math.ceil(Math.hypot(x1-x0, y1-y0)); for (let i = 0; i <= n; i++) { const t = i/n, x = x0+(x1-x0)*t, y = y0+(y1-y0)*t, r = r0+(r1-r0)*t; for (let j = -Math.ceil(r); j <= r; j++) { const u = j/r+.0; g.fillStyle = wood[u < -.45 ? 2 : u < .35 ? (hash(Math.round(x+j), Math.round(y)>>2) > .7 ? 0 : 1) : 0]; if (Math.abs(x1-x0) > Math.abs(y1-y0)) g.fillRect(Math.round(x), Math.round(y+j), 1, 1); else g.fillRect(Math.round(x+j), Math.round(y), 1, 1); } }
}
export function tree(g, x, y, h, P, kind, seed, s = 1) {
  const r = rng(seed), W = P.wood;
  if (kind === 'round') { const lean = (r()-.5)*h*.2; trunk(g, x, y, 4.5*s, x+lean*.5, y-h*.5, 3*s, W); trunk(g, x-5*s, y, 2*s, x, y-6*s, 3*s, W); trunk(g, x+6*s, y, 2*s, x+1, y-7*s, 3*s, W); trunk(g, x+lean*.5, y-h*.48, 3*s, x+lean, y-h*.85, 1.5*s, W); trunk(g, x+lean*.4, y-h*.42, 2*s, x+lean-h*.22, y-h*.66, 1.2*s, W); trunk(g, x+lean*.5, y-h*.5, 2*s, x+lean+h*.24, y-h*.7, 1.2*s, W);
    const b = []; for (let i = 0; i < 13; i++) { const a = r()*6.28, q = Math.sqrt(r())*h*.3; b.push([lean+Math.cos(a)*q*1.35, -h*.8+Math.sin(a)*q*.72, h*(.1+r()*.09)]); } foliage(g, x, y, b, P.leaf, seed%997);
  } else if (kind === 'pine') { trunk(g, x, y, 2.5*s, x, y-h*.5, 1.5*s, W); const n = Math.round(h/9); for (let i = 0; i < n; i++) { const t = i/n, yy = y-h*.16-t*h*.84, ww = (1-t)*h*.27+3; for (let j = 0; j < 12; j++) { const q = ww*(j+2)/13; for (let k = -Math.round(q); k <= q; k++) { const e = hash(k+x, i*31+j); if (Math.abs(k) > q-2 && e > .5) continue; const c = j < 3+e*2 ? 3 : j < 6 && k < 0 ? 2 : j < 9 ? 1 : 0; g.fillStyle = P.leaf[c]; g.fillRect(Math.round(x+k), Math.round(yy+j-6), 1, 1); } } }
  } else if (kind === 'willow') { trunk(g, x, y, 5*s, x+4, y-h*.6, 3.2*s, W); trunk(g, x-8*s, y, 2*s, x, y-9*s, 3*s, W); trunk(g, x+9*s, y, 2*s, x+1, y-9*s, 3*s, W); trunk(g, x+4, y-h*.58, 2.6*s, x-h*.3, y-h*.78, 1.3*s, W); trunk(g, x+4, y-h*.58, 2.6*s, x+h*.34, y-h*.8, 1.3*s, W);
    const b = []; for (let i = 0; i < 11; i++) b.push([4+(i-5)*h*.085+(r()-.5)*6, -h*.8-Math.sin(i/10*3.14)*h*.12+(r()-.5)*5, h*(.09+r()*.06)]); foliage(g, x, y, b, P.leaf, seed%997);
    for (let i = -10; i <= 10; i++) { const X = x+4+i*h*.046+(r()-.5)*3, l = h*(.16+r()*.3), Y = y-h*.78; for (let j = 0; j < l; j++) { g.fillStyle = P.leaf[j > l-3 ? 3 : (j>>1&1) ? 2 : 1]; g.fillRect(Math.round(X+Math.sin(j*.12+i)*1.2), Math.round(Y+j), (j&3) < 2 ? 2 : 1, 1); } }
  } else if (kind === 'crystal') { for (let i = 0; i < 5; i++) { const a = (i-2)*.3+(r()-.5)*.16, l = h*(.42-Math.abs(i-2)*.08+r()*.16)*(s < 1 ? .7 : 1), bw = (3+r()*3.5)*(s < 1 ? .7 : 1); for (let j = 0; j < l; j++) { const u = j/l, q = Math.max(1, (u > .78 ? (1-u)/.22 : .8+u*.25)*bw), X = Math.round(x+i*3-6+Math.sin(a)*j), Y = Math.round(y-Math.cos(a)*j); g.fillStyle = P.leaf[1]; g.fillRect(X-q, Y, q*2, 2); g.fillStyle = P.leaf[2]; g.fillRect(X-q, Y, q*.9, 2); g.fillStyle = P.leaf[3]; g.fillRect(X-q, Y, 1, 2); g.fillStyle = P.leaf[0]; g.fillRect(X+q*.55, Y, q*.45, 2); } }
  } else { // bare and small: this is the sapling, a hundred years ago
    const go = (ax, ay, a, l, w, n) => { const bx = ax+Math.cos(a)*l, by = ay+Math.sin(a)*l; trunk(g, ax, ay, w, bx, by, w*.65, W); g.fillStyle = P.top[0]; if (Math.abs(Math.cos(a)) > .35) for (let i = 0; i < l; i++) if (hash(i+ax|0, n) > .35) g.fillRect(Math.round(ax+(bx-ax)*i/l), Math.round(ay+(by-ay)*i/l-w*.6)-1, 1, 1); if (n > 0) { go(bx, by, a-.3-r()*.4, l*.72, w*.62, n-1); go(bx, by, a+.3+r()*.4, l*.68, w*.62, n-1); } };
    go(x, y, -1.57+(r()-.5)*.2, h*.3, 2.4*s, 4);
  }
}
function statue(g, x, y, P, whole, seed) { // a stone fox. Broken now, whole then
  const S = P.stone, q = (a, b, w, h, c) => { g.fillStyle = S[c]; g.fillRect(x+a, y+b, w, h); };
  q(-13,-6,26,6,1); q(-13,-6,26,1,3); q(-11,-9,22,3,2); q(-11,-9,22,1,3); for (let i = 0; i < 5; i++) q(-11+i*5, -4, 1, 3, 0);
  const rows = [[-6,12],[-6,12],[-6,12],[-6,11],[-5,10],[-5,10],[-4,9],[-4,8],[-3,8],[-3,8],[-3,8],[-4,11],[-4,13],[-4,14],[-3,11],[-3,8],[-3,8],[-3,3],[-3,3],[-2,2],[-2,1]];
  const n = whole ? rows.length : 11+(seed%4); rows.slice(0, n).forEach(([a, w], j) => { q(a, -10-j, w, 1, 1); q(a, -10-j, 2, 1, 3); q(a+w-2, -10-j, 2, 1, 0); if (j > 16) q(a+5, -10-j, Math.max(1, w-1), 1, 1); });
  q(-10,-18,3,8,2); q(-11,-20,3,4,1); if (whole) { q(5,-24,2,1,0); g.fillStyle = P.light; g.fillRect(x+10, y-14, 4, 5); g.fillStyle = '#ffffff'; g.fillRect(x+11, y-13, 2, 2); q(9,-15,6,1,0); q(9,-9,6,1,0); }
  else { q(12,-5,6,5,1); q(12,-5,6,1,3); g.fillStyle = P.top[2]; for (let i = 0; i < 18; i++) g.fillRect(x-11+i, y-9-(hash(i, seed)*2|0), 1, 2); }
}
function lantern(g, x, y, P, lit) { const S = lit ? P.wood : P.stone, h = lit ? 30 : 24; g.fillStyle = S[1]; g.fillRect(x-1, y-h, 3, h); g.fillStyle = S[2]; g.fillRect(x-1, y-h, 1, h); g.fillStyle = S[0]; g.fillRect(x-5, y-h-2, 11, 2); g.fillRect(x-4, y-h-11, 9, 1); g.fillRect(x-6, y-h-10, 13, 2); g.fillStyle = lit ? P.light : S[0]; g.fillRect(x-3, y-h-8, 7, 6); if (lit) { g.fillStyle = '#fff'; g.fillRect(x-1, y-h-6, 3, 3); } else { g.fillStyle = S[2]; g.fillRect(x-3, y-h-8, 1, 6); } g.fillStyle = S[1]; g.fillRect(x, y-h-8, 1, 6); }

export function bake(L, k0, P) {
  const snow = !!P.snow, lit = !!P.lit;
  const [cv, g] = canvas(L.pw, L.ph), [bk, b] = canvas(L.pw, L.ph), w = L.pw, h = L.ph, grid = L.grid[k0], at = (x, y) => x < 0 || x >= L.w ? 1 : y >= L.h ? 1 : grid[(y < 0 ? 0 : y)*L.w+x];
  const im = g.createImageData(w, h), d32 = new Uint32Array(im.data.buffer), I = v => v.map(c => int(c)), top = I(P.top), soil = I(P.soil), stone = I(P.stone), wood = I(P.wood);
  const ice = I([mix(P.water[1], '#ffffff', .75), mix(P.water[1], '#ffffff', .3), P.water[1], mix(P.water[0], P.water[1], .55), P.water[0], mix(P.water[0], P.soil[3], .45)]), out = int(mix(P.soil[3], '#0a0614', .45)), lights = [];
  // how deep inside the ground each pixel lies
  const D = new Uint8Array(w*h), solid = (x, y) => { const c = at(x>>4, y>>4); return isHard(c) && c < GROUP; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!solid(x, y)) continue; const i = y*w+x; D[i] = Math.min(60, 1+Math.min(x ? D[i-1] : 60, y ? D[i-w] : 60, x && y ? D[i-w-1]+.4 : 60)); }
  for (let y = h-1; y >= 0; y--) for (let x = w-1; x >= 0; x--) { const i = y*w+x; if (!D[i]) continue; D[i] = Math.min(D[i], 1+Math.min(x < w-1 ? D[i+1] : 60, y < h-1 ? D[i+w] : 60)); }
  const up = new Uint8Array(w); // distance to open air above
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = at(x>>4, y>>4), i = y*w+x; if (!D[i]) { up[x] = 0; continue; } if (up[x] < 60) up[x]++; if (y === 0) up[x] = 60; const t = up[x], d = D[i], B = bay(x, y), n = noise(x*.09, y*.13); let col;
    if (c === 5) { const s = (x+y*2+((y>>4)*7))%46, dd = t+B*3; col = t <= 1 ? ice[0] : t <= 3 ? ice[1] : d <= 1 ? ice[0] : s < 3 || (s > 6 && s < 8) ? ice[dd < 20 ? 1 : 2] : dd < 8 ? ice[2] : dd < 18 ? ice[3] : dd < 34 ? ice[4] : ice[5]; if (hash(x>>2, y>>2) > .985) col = ice[1]; }
    else {
      const deep = c === 8 && d+n*8+B*6 > 40; if (c === 8 && !deep) { const r = y>>3, ox = x+(r&1 ? 7 : 0)+(hash(r, 5)*4|0), e = hash(ox/14|0, r), mx = ox%14, my = y&7; col = my === 7 || mx === 13 ? stone[0] : my === 0 || mx === 0 ? stone[e > .3 ? 3 : 2] : stone[e > .72 ? 2 : 1]; if (d+n*8+B*5 > 26) col = col === stone[3] ? stone[2] : col === stone[2] ? stone[1] : stone[0]; if (e > .95 && mx > 3 && mx < 9 && my > 2) col = stone[0]; }
      else if (c === 7) { const r = y>>3, my = y&7, e = hash((x+(r*37))/44|0, r), mx = (x+r*37)%44; col = my === 0 ? wood[3] : my < 3 ? wood[2] : my < 6 ? wood[1] : wood[0]; if (mx < 6) { const q = Math.hypot(mx-3, my-3.5); col = q < 1 ? wood[1] : q < 2 ? wood[3] : q < 3 ? wood[2] : wood[0]; } else if (e > .6 && my === 3 && mx%9 < 5) col = wood[0]; }
      else { const v = d+n*9-3+B*5; col = v < 4 ? soil[0] : v < 13 ? soil[1] : v < 25 ? soil[2] : soil[3];
        const band = y+noise(x*.03, 5)*22, bn = band%37; if (d > 8 && bn < 2+B*1.4) col = soil[d > 24 ? 2 : 1]; else if (d > 8 && bn < 5 && B > .55) col = soil[3];
        const wx = x+noise(y*.11, 2)*9, wy = y+noise(x*.1, 6)*7, X = wx/19|0, Y = wy/15|0, q = hash(X, Y); if (q > .62 && d > 5) { const rr = 3+hash(X, Y+99)*6, a = (wx%19)-9.5+(hash(X+7, Y)-.5)*5, bb = ((wy%15)-7.5)*1.35, z = Math.hypot(a, bb)/rr; if (z < 1) col = bb/rr < -.35 ? soil[d > 30 ? 1 : 0] : z > .8 && bb > 0 ? soil[3] : soil[d > 22 ? 2 : 1]; else if (z < 1.22 && bb > 0) col = out; }
        if (t > 6 && t < 46 && Math.abs(((x+Math.sin(y*.16+(x/53|0))*5)%53)-26) < 1.3-(t-6)/50 && hash(x/53|0, y>>7) > .4) col = soil[0]; }
      const cap = (c === 1 ? 4+noise(x*.31, 3)*6+(hash(x, 9) > .75 ? 2 : 0) : c === 7 ? hash(x>>1, 4)*3 : 2+noise(x*.2, 7)*3)*(t < 60 ? 1 : 0);
      if (t <= cap && y >> 4 >= 0) col = t <= 1 ? top[0] : t < cap*.4+B*1.5 ? top[0+(hash(x>>1, 2) > .5)] : t < cap*.75 ? top[1] : t < cap-1 ? top[2] : top[3]; else if (t <= cap+2 && t < 60) col = soil[3];
      else if (d <= 1) col = out; else if (d === 2 && c === 1) col = soil[0];
    }
    d32[i] = col;
  }
  g.putImageData(im, 0, 0);
  const cover = new Uint8Array(L.w*L.h);
  // the wall behind: rooms under a roof are dark at the back
  { const m = b.createImageData(w, h), q = new Uint32Array(m.data.buffer), c1 = int(mix(P.soil[3], '#080612', .25), 238), c2 = int(mix(P.soil[2], P.soil[3], .55), 238), c3 = int(mix(P.soil[2], P.far[2], .25), 238);
    for (let x = 0; x < L.w; x++) { let run = 0, on = 0; for (let y = 0; y < L.h; y++) { const s = isHard(at(x, y)); if (s) { run++; if (run >= 2) { let a = x, z = x; while (a > 0 && isHard(at(a-1, y))) a--; while (z < L.w-1 && isHard(at(z+1, y))) z++; on = z-a >= 15 || y >= L.h-1 ? 99 : z-a < 5 ? 6 : 0; } } else { run = 0; cover[y*L.w+x] = on > 0 ? 1 : 0; if (on > 0 && on < 99) on--; } } }
    const cov = (x, y) => x < 0 || y < 0 || x >= L.w || y >= L.h ? 0 : (isHard(at(x, y)) ? 1 : cover[y*L.w+x]);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const tx = x>>4, ty = y>>4; if (!cover[ty*L.w+tx] || L.cave) continue; let e = 16; const fx = x&15, fy = y&15; if (!cov(tx-1, ty)) e = Math.min(e, fx); if (!cov(tx+1, ty)) e = Math.min(e, 15-fx); if (!cov(tx, ty+1)) e = Math.min(e, 15-fy); if (e/14 < bay(x, y)*.9+noise(x*.2, y*.2)*.3) continue;
      const n = noise(x*.06, y*.05)*.7+noise(x*.2, y*.22)*.3, X = x/22|0, Y = (y+(X&1)*9)/18|0, edge = (x%22 < 1 || (y+(X&1)*9)%18 < 1) && hash(X, Y) > .35; q[y*w+x] = edge ? c1 : n+bay(x, y)*.16 > .66 ? c3 : n+bay(x, y)*.16 > .42 ? c2 : c1; }
    b.putImageData(m, 0, 0); }
  // things that stand on the ground
  const r = rng(L.id.charCodeAt(0)*131+L.id.charCodeAt(2)*17+5), busy = L.things.filter(e => ['chime','stone','bloom','lamp','exit','gift','glyph','hole','nest','tree'].includes(e.k));
  for (let y = 1; y < L.h; y++) { let last = -9; for (let x = 0; x < L.w; x++) {
    const both = k => { const c = L.grid[k][y*L.w+x], a = L.grid[k][(y-1)*L.w+x]; return isHard(c) && c < GROUP && a === 0; }, c = at(x, y), here = isHard(c) && c < GROUP && at(x, y-1) === 0; const R = r(), R2 = r(), R3 = r(), sx = x*T+8, sy = y*T; if (!here) continue;
    const flat = [-2,-1,0,1,2].every(k => isHard(at(x+k, y)) && !isHard(at(x+k, y-1))), roof = !!cover[(y-1)*L.w+x] || [2,3,4,5,6,7,8].some(k => isHard(at(x, y-k))), near = busy.some(e => Math.abs(e.x+8-sx) < 40 && Math.abs(e.y+16-sy) < 40);
    if (c !== 5 && flat && L.grid.every((_, q) => both(q)) && x-last > 6 && R > .52 && !near) { last = x; const kind = R2;
      if (L.cave && kind < .62) { tree(b, sx, sy+2, 50+R3*46, P, 'crystal', x*77+y); lights.push([sx, sy-18, 56]); } else if (!roof && kind < .62) { const hh = 74+R3*62; tree(b, sx, sy+2, hh*(P.grow || 1), P, P.trees, x*77+y); }
      else if (kind < .8) statue(b, sx, sy+1, P, lit, x), lit && lights.push([sx+12, sy-12, 34]);
      else { lantern(b, sx, sy+1, P, lit); if (lit) lights.push([sx, sy-35, 58]); } }
    if (c === 5) continue;
    // blades, flowers, stones, small ice
    for (let k = 0; k < 16; k++) { const X = x*T+k, a = hash(X, y), l = c === 1 ? a*5+noise(X*.15, 8)*3-2 : a*3-1; if (l > 0) for (let j = 1; j <= l; j++) { g.fillStyle = P.top[j >= l-1 ? 0 : j > 1 ? 1 : 2]; g.fillRect(X+(j > 3 && a > .5 ? 1 : 0), sy-j, 1, 1); } }
    if (R3 > .62) { const X = sx-6+R*12|0; if (snow) { g.fillStyle = P.top[1]; g.fillRect(X, sy-5, 2, 5); g.fillRect(X+3, sy-8, 2, 8); g.fillRect(X+6, sy-4, 2, 4); g.fillStyle = P.top[0]; g.fillRect(X, sy-5, 1, 5); g.fillRect(X+3, sy-8, 1, 8); }
      else if (P.ground === 'glow') { const hh = 6+R2*9|0; g.fillStyle = P.stone[3]; g.fillRect(X+2, sy-hh, 2, hh); g.fillStyle = P.light; g.fillRect(X-1, sy-hh-3, 8, 3); g.fillRect(X, sy-hh-4, 6, 1); g.fillStyle = P.top[1]; g.fillRect(X-1, sy-hh, 8, 1); lights.push([X+3, sy-hh, 22]); }
      else { const cs = P.bloom || ['#ff6a4c','#ffe08a']; if (!P.bloom && P.ground === 'bare') continue; g.fillStyle = P.top[2]; g.fillRect(X+2, sy-8, 1, 8); g.fillStyle = cs[0]; g.fillRect(X+1, sy-11, 3, 3); g.fillRect(X, sy-10, 5, 1); g.fillStyle = cs[1]; g.fillRect(X+2, sy-10, 1, 1); } }
  } }
  // hanging roots or icicles under roofs, thin floors, thorns, bars
  for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) { const c = at(x, y), X = x*T, Y = y*T;
    if (isHard(c) && c < GROUP && y+1 < L.h && at(x, y+1) === 0) for (let k = 1; k < 15; k += 2) { const a = hash(X+k, Y+3); if (a < .5) continue; const l = (a-.5)*(snow ? 22 : 17); for (let j = 0; j < l; j++) { g.fillStyle = snow ? P.top[j > l-3 ? 0 : j > l*.4 ? 1 : 2] : (j > l-3 ? P.top[2] : P.soil[1]); g.fillRect(X+k+(snow ? 0 : Math.sin(j*.5+a*9) > .4 ? 1 : 0), Y+T+j, snow && j < l*.5 ? 2 : 1, 1); } }
    const always = c === 2 && L.grid.every(q => q[y*L.w+x] === 2) && L.N > 2; if (c === 2 && P.thin === 'flower' && !always) { const l = at(x-1, y) !== 2, e = at(x+1, y) !== 2; for (let i = 0; i < T; i++) { const px = X+i, u = (px%24)/24, v = Math.sin(u*3.14), a = hash(px, y); if (l && i < 1 || e && i > 14) continue; const hh = 3+v*5; for (let j = 0; j < hh; j++) { g.fillStyle = j < 1 ? '#fff6d8' : u > .36 && u < .64 && j < 4 ? '#ffc83c' : j < hh*.55 ? P.petal[2] : j < hh-1 ? P.petal[1] : P.petal[0]; g.fillRect(px, Y+j, 1, 1); } if (px%24 === 0) { g.fillStyle = P.petal[0]; g.fillRect(px, Y, 1, 4); } if (px%24 === 12) for (let j = 0; j < 40; j++) { g.fillStyle = P.top[2]; if (at(x, Math.floor((Y+8+j)/T)) === 0 || j < 8) g.fillRect(px+Math.round(Math.sin(j*.14+x)*2), Y+hh+j, 2, 1); if (j === 14) { g.fillStyle = P.top[1]; g.fillRect(px+2, Y+hh+j, 5, 2); } } void a; } }
    else if (c === 2) { const l = at(x-1, y) !== 2, e = at(x+1, y) !== 2; for (let i = 0; i < T; i++) { const px = X+i, a = hash(px, y); if ((l && i < 1) || (e && i > 14)) continue; const th = 5+(l && i < 4 || e && i > 11 ? -2 : 0); for (let j = 0; j < th; j++) { g.fillStyle = snow && always ? (j < 2 ? '#ffffff' : j < 4 ? P.wood[2] : P.wood[0]) : snow ? (j < 2 ? '#ffffff' : j < 4 ? P.top[1] : P.top[2]) : (j === 0 ? P.wood[3] : j < 3 ? P.wood[2] : P.wood[1]); g.fillRect(px, Y+j, 1, 1); }
        if (snow) { if (a > .72) { g.fillStyle = P.top[1]; g.fillRect(px, Y+th, 1, (a-.7)*24|0); } } else { if (i%8 === 7) { g.fillStyle = P.wood[0]; g.fillRect(px, Y+1, 1, 4); } if (a > .45) { const q = (a-.4)*7|0; g.fillStyle = P.leaf[2+(a > .7)]; g.fillRect(px, Y-q+1, 1, q); } if (a > .8) { g.fillStyle = P.leaf[1]; g.fillRect(px, Y+5, 1, (a-.75)*22|0); } } } }
    if (c === 3) { const down = isHard(at(x, y-1)) && !isHard(at(x, y+1)); for (let k = 0; k < 3; k++) { const cx = X+2+k*5+1, hh = 9+hash(X+k, Y)*6|0; for (let j = 0; j < hh; j++) { const ww = Math.max(1, Math.round((1-j/hh)*5)), yy = down ? Y+j : Y+15-j; g.fillStyle = snow ? P.top[j < 3 ? 2 : 1] : P.wood[j < 3 ? 0 : 1]; g.fillRect(cx-(ww>>1), yy, ww, 1); g.fillStyle = snow ? '#ffffff' : '#ff8a6a'; g.fillRect(cx-(ww>>1), yy, 1, 1); } } }
    if (c === 9) { for (let i = 1; i < T; i += 5) { g.fillStyle = P.stone[0]; g.fillRect(X+i, Y, 3, T); g.fillStyle = P.stone[3]; g.fillRect(X+i, Y, 1, T); } g.fillStyle = P.stone[1]; g.fillRect(X, Y+7, T, 2); }
    if (L.over[k0][y*L.w+x]&8) { const tp = y > 0 && !(L.over[k0][(y-1)*L.w+x]&8), bt = !(L.over[k0][(y+1)*L.w+x]&8); for (let j = tp ? -5 : 0; j < (bt ? 11 : 16); j++) { const yy = Y+j, q = Math.sin(yy*.19)*3, q2 = Math.sin(yy*.19+2.4)*3; g.fillStyle = P.vine[0]; g.fillRect(Math.round(X+7+q2), yy, 2, 1); g.fillStyle = P.vine[1]; g.fillRect(Math.round(X+7+q), yy, 2, 1); if ((yy*7)%23 < 2) { const sd = yy%2 ? 1 : -1; g.fillStyle = P.vine[2]; g.fillRect(Math.round(X+8+q+sd*3), yy-1, 4, 3); g.fillStyle = P.vine[3]; g.fillRect(Math.round(X+8+q+sd*3), yy-1, 3, 1); } if (hash(x, yy) > .955) { g.fillStyle = P.vine[4]; g.fillRect(Math.round(X+7+q)-1, yy-1, 4, 3); g.fillStyle = '#fff'; g.fillRect(Math.round(X+7+q), yy, 1, 1); } } }
    if (L.over[k0][y*L.w+x]&1) for (let i = 0; i < 15; i++) { const px = X+hash(X+i, 5)*16|0, hh = 11+hash(X+i, 6)*11|0, s = hash(X+i, 7)*4-2; for (let j = 0; j < hh; j++) { g.fillStyle = P.top[j > hh-4 ? 0 : j > hh*.45 ? 1 : 2]; g.fillRect(Math.round(px+s*j/hh*(j/hh)*2), Y+15-j, j < hh*.6 ? 2 : 1, 1); } }
  }
  for (let x = 0; x < L.w; x++) for (let y = 1; y < L.h; y++) if (L.over[k0][y*L.w+x]&8 && !(L.over[k0][(y-1)*L.w+x]&8) && !isHard(at(x-1, y)) && !isHard(at(x+1, y))) { const X = x*T+8, Y = y*T-3; foliage(b, X, Y, [[-13,1,6],[-5,-3,8],[5,-4,8],[13,0,6],[0,3,6]], [P.vine[0],P.vine[2],P.vine[1],P.vine[3]], x*7); }
  for (const e of L.things) if (e.k === 'tree') { if (e.m>>k0&1) { const hh = e.a[0]*T; trunk(b, e.x+8, e.y+18, 7, e.x+12, e.y-hh*.6, 5, P.wood); trunk(b, e.x-2, e.y+18, 3, e.x+8, e.y-6, 5, P.wood); trunk(b, e.x+22, e.y+18, 3, e.x+10, e.y-6, 5, P.wood); trunk(b, e.x+12, e.y-hh*.45, 4, e.x-36, e.y-hh*.72, 2, P.wood); trunk(b, e.x+12, e.y-hh*.55, 4, e.x+56, e.y-hh*.8, 2, P.wood); const q = rng(9), bl = []; for (let i = 0; i < 26; i++) bl.push([(q()-.5)*150, -hh*.92+(q()-.5)*54, 13+q()*13]); foliage(b, e.x+10, e.y, bl, P.leaf, 31); } else 0; }
  return { cv, bk, lights, shut:(x, y) => { const X = x>>4, Y = y>>4; return X < 0 || Y < 0 || X >= L.w || Y >= L.h ? false : !!cover[Y*L.w+X] || isHard(at(X, Y)); } };
}
// dotted hints of what stands here in the other winter
export function ghost(L, time, to) {
  const [cv, g] = canvas(L.pw, L.ph), a = L.grid[time], o = L.grid[to], is = c => isHard(c) || c === 2, on = (x, y) => x >= 0 && y >= 0 && x < L.w && y < L.h && is(o[y*L.w+x]) && !is(a[y*L.w+x]); g.fillStyle = '#ffffff';
  for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) if (on(x, y)) { const X = x*T, Y = y*T, thin = o[y*L.w+x] === 2; for (let i = 0; i < 16; i += 4) { if (!on(x, y-1)) g.fillRect(X+i, Y, 2, 1); if (!on(x, y+1) && !thin) g.fillRect(X+i, Y+15, 2, 1); if (!on(x-1, y) && !thin) g.fillRect(X, Y+i, 1, 2); if (!on(x+1, y) && !thin) g.fillRect(X+15, Y+i, 1, 2); } if (!thin) for (let i = 2; i < 16; i += 6) g.fillRect(X+i, Y+((x*5+i*3)%14)+1, 1, 1); }
  return cv;
}
