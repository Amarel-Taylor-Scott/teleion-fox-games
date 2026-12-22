// The far world: sky, sun, clouds, mountains, woods. Five sheets that slide at their own speed.
import { W, H, canvas, ramp, glow, int, mix, hash, noise, loopNoise, bay, rng } from './gfx.js';
import { foliage, tree } from './tiles.js';
const LW = 960;
export function makeBack(area, time, P, cave, high) {
  const seed = area.length*7+area.charCodeAt(0), sheets = [], [sky, g] = canvas(W, H);
  if (cave) return caveBack(P, time, seed);
  ramp(g, W, H, P.sky);
  if (P.night || P.sky[0][1] < '#1') { const r = rng(seed); for (let i = 0; i < 130; i++) { const y = r()*r()*190|0, x = r()*W|0; g.fillStyle = r() > .8 ? '#ffffff' : mix(P.sky[1][1], '#ffffff', .5); g.fillRect(x, y, 1, 1); if (r() > .95) { g.fillRect(x-1, y, 3, 1); g.fillRect(x, y-1, 1, 3); } } }
  { const [sx, sy, sc] = P.sun, R = P.night ? 17 : area === 'valley' && !time ? 30 : 22; g.globalAlpha = .55; g.drawImage(glow(120, sc, 6), sx-120, sy-120); g.globalAlpha = 1; g.fillStyle = sc; for (let j = -R; j <= R; j++) { const q = Math.round(Math.sqrt(R*R-j*j)); g.fillRect(sx-q, sy+j, q*2, 1); }
    if (P.night) { g.fillStyle = mix(sc, P.sky[1][1], .22); for (const [a, b, c] of [[-6,-4,4],[5,3,3],[-2,8,2],[7,-7,2]]) for (let j = -c; j <= c; j++) { const q = Math.round(Math.sqrt(c*c-j*j)); g.fillRect(sx+a-q, sy+b+j, q*2, 1); } } }
  // clouds: long flat banks, lit from the sun side
  { const [c, q] = canvas(LW, H), r = rng(seed+3), cols = [mix(P.sky[1][1], P.sky[2][1], .35), mix(P.sky[2][1], P.sky[1][1], .2), mix(P.sky[2][1], P.sky.at(-1)[1], .45), P.sky.at(-1)[1]];
    for (let i = 0; i < 9; i++) { const x = r()*LW, y = 40+r()*112, n = 26+r()*22|0, wd = 34+r()*62, balls = []; for (let k = 0; k < n; k++) { const u = r()*2-1, top = (1-u*u)*(9+wd*.11); balls.push([u*wd, -r()*top, 3+(1-Math.abs(u))*(4+r()*7)]); } for (const o of [0, -LW, LW]) foliage(q, x+o, y, balls, cols, i*13, true); q.globalCompositeOperation = 'destination-out'; q.globalCompositeOperation = 'source-over'; }
    sheets.push({ c, k:.04, drift:.05, y:0, a:P.night ? .5 : .85 }); }
  const ridge = (o, base, amp, per) => x => { const u = x/LW*per; return base-amp*(loopNoise(u, per, o)*.6+loopNoise(u*2.3, Math.round(per*2.3), o+1)*.27+loopNoise(u*6, per*6, o+2)*.13); };
  // two rows of mountains with light and dark faces
  for (const [i, k, base, amp, per] of [[0,.08,206,132,7],[1,.17,222,98,9]]) { const [c, q] = canvas(LW, H), f = ridge(seed+i*9, base, amp, per), im = q.createImageData(LW, H), d = new Uint32Array(im.data.buffer);
    const lit = int(mix(P.far[i], P.sky.at(-1)[1], .3)), mid = int(P.far[i]), dark = int(mix(P.far[i], P.far[i+1], .55)), snow = int(time || area === 'frost' ? mix(P.top[0], P.far[i], .22) : mix(P.far[i], P.sky.at(-1)[1], .55)), snow2 = int(time || area === 'frost' ? mix(P.top[1], P.far[i], .4) : mix(P.far[i], P.sky.at(-1)[1], .3)), mist = int(mix(P.far[i], P.mist, .75)), mist2 = int(mix(P.far[i], P.mist, .4));
    const hs = Array.from({ length:LW }, (_, x) => f(x)); for (let x = 0; x < LW; x++) { const y0 = hs[x]|0; for (let y = y0; y < H; y++) { const dy = y-y0, u = x+dy*(.35+noise(y*.05, i)*.35)+(noise(x*.05, y*.06+i)-.5)*22, s = hs[((u+4|0)%LW+LW)%LW]-hs[((u-4|0)%LW+LW)%LW]+(noise(x*.12, y*.1)-.5)*5, cap = (y0 < base-amp*.52 ? 1 : 0)*(12+noise(x*.12, i)*22)*(time ? 1.5 : 1), B = bay(x, y); let v = s > .5+B ? dark : s < -1.2+B ? lit : mid; if (dy < cap-B*8) v = s > .6 ? snow2 : snow; const m = (y-(base-22))/60+B*.5; if (m > .95) v = mist; else if (m > .6) v = mist2; d[y*LW+x] = v; } }
    q.putImageData(im, 0, 0); sheets.push({ c, k, y:0, vy:.05+i*.05 }); }
  // up high there are no woods, only a sea of clouds
  if (high) for (const [i, k, base] of [[0,.24,196],[1,.38,222],[2,.58,250]]) { const [c, q] = canvas(LW, H+60), r = rng(seed+i*31), m = P.mist, e = P.sky.at(-1)[1], cols = [mix(P.far[1], m, .2+i*.12), mix(P.far[0], m, .45), mix(m, e, .4), mix(e, '#ffffff', .4)], balls = []; for (let n = 0; n < 64; n++) { const x = n*15+r()*10, y = Math.sin(n*.39+i)*9+r()*12, s = 13+r()*17; for (const o of [0, -LW, LW]) if (x+o > -40 && x+o < LW+40) balls.push([x+o, y, s]); } q.fillStyle = cols[1]; q.fillRect(0, base+8, LW, H); foliage(q, 0, base, balls, cols, i*7, true); ramp(q, LW, 90, [[0, cols[1]],[1, cols[0]]], base+22); sheets.push({ c, k, y:0, vy:.1+i*.06, drift:.06+i*.05 }); }
  if (high) return { sky, sheets, front:front(P, time, seed) };
  // woods: rows of trees standing in mist
  for (const [i, k, base, n, hh] of [[2,.32,236,40,62],[3,.52,262,24,104]]) { const [c, q] = canvas(LW, H+40), r = rng(seed+i*77), C = P.far[i], C1 = P.far[i-1], hill = ridge(seed+i*5, base, 34, 8), lit = mix(C, P.sky[2][1], .28), Q = { ...P, wood:[mix(C, '#0a0818', .25), C, mix(C, C1, .3), mix(C, C1, .5)], leaf:[mix(C, '#0a0818', .22), C, mix(C, C1, .4), lit], top:[lit] };
    for (let x = 0; x < LW; x++) { const y = hill(x)|0; q.fillStyle = C; q.fillRect(x, y, 1, H+40-y); q.fillStyle = mix(C, C1, .5); q.fillRect(x, y, 1, 2+hash(x, i)*3|0); }
    for (let t = 0; t < n; t++) { const x = (t+r()*.8)/n*LW, z = hh*(.65+r()*.6), kind = time && P.trees === 'bare' ? (r() > .45 ? 'pine' : 'bare') : P.trees === 'pine' ? 'pine' : P.trees === 'willow' ? (r() > .4 ? 'willow' : 'round') : (r() > .7 ? 'pine' : 'round'), sd = r()*999|0; for (const o of [0, -LW, LW]) if (x+o > -110 && x+o < LW+110) tree(q, x+o, hill(x)+5, z, Q, kind, sd, i === 3 ? 1 : .6); }
    const m = q.getImageData(0, 0, LW, H+40), d = new Uint32Array(m.data.buffer), ms = int(mix(C, P.mist, .32)); for (let y = base-26; y < H+40; y++) for (let x = 0; x < LW; x++) if (d[y*LW+x]>>>24 && (y-base+30)/78+noise(x*.03, y*.08)*.25 > bay(x, y)+.18) d[y*LW+x] = ms; q.putImageData(m, 0, 0);
    sheets.push({ c, k, y:0, vy:i === 2 ? .16 : .26 }); }
  return { sky, sheets, front:front(P, time, seed) };
}
function front(P, time, seed) { // dark leaves very near the eye
  const [c, q] = canvas(LW, 70), r = rng(seed+55), d = mix(P.soil[3], '#080612', .5); for (let i = 0; i < 12; i++) { const x = r()*LW, n = 5+r()*9|0; for (let k = 0; k < n; k++) { const a = -1.57+(r()-.5)*1.3, l = 18+r()*36; for (let t = 0; t < l; t++) { const u = t/l, X = x+k*3+Math.cos(a)*t+Math.sin(u*2)*6*Math.sign(Math.cos(a)), Y = 70+Math.sin(a)*t; q.fillStyle = d; q.fillRect(Math.round(X)%LW, Math.round(Y), Math.max(1, Math.round((1-u)*4)), 2); } } }
  return c;
}
function caveBack(P, time, seed) {
  const [sky, g] = canvas(W, H), A = mix(P.far[2], '#0a0818', .1), Z = mix(P.far[1], P.mist, .25); ramp(g, W, H, [[0, A],[.55, mix(A, Z, .6)],[1, Z]]);
  const sheets = []; for (let i = 0; i < 3; i++) { const [c, q] = canvas(LW, H+30), base = mix(P.far[i < 1 ? 2 : 3], '#0a0818', [.05,.1,.42][i]), r = rng(seed+i), lit = mix(base, P.light, .3), up = x => 26+i*10+loopNoise(x/LW*(9+i*3), 9+i*3, i+4)*62+loopNoise(x/LW*40, 40, i)*16, dn = x => 262-i*4-loopNoise(x/LW*(8+i*3), 8+i*3, i+14)*70-loopNoise(x/LW*42, 42, i+3)*12;
    for (let x = 0; x < LW; x++) { q.fillStyle = base; q.fillRect(x, 0, 1, up(x)|0); q.fillRect(x, dn(x)|0, 1, H+30); q.fillStyle = lit; q.fillRect(x, dn(x)|0, 1, 1+hash(x, i)*2|0); }
    for (let k = 0; k < 16; k++) { const x = r()*LW, roof = r() > .5, l = 24+r()*56, w = 5+r()*7, y0 = roof ? up(x)-4 : dn(x)+6, s = roof ? 1 : -1, tilt = (r()-.5)*.6, hot = r() > .45; for (let j = 0; j < l; j++) { const ww = (1-j/l)*w+1, X = x+tilt*j; q.fillStyle = hot ? mix(P.light, base, .55) : base; q.fillRect(X-ww, y0+j*s, ww, 1); q.fillStyle = hot ? mix(P.light, base, .3+j/l*.3) : lit; q.fillRect(X-ww, y0+j*s, Math.max(1, ww*.3), 1); q.fillStyle = hot ? mix(P.light, base, .8) : mix(base, '#080612', .3); q.fillRect(X, y0+j*s, ww, 1); } }
    sheets.push({ c, k:.12+i*.17, y:0, vy:.05+i*.08 }); }
  return { sky, sheets, front:front(P, time, seed) };
}
const auro = {};
export function drawBack(g, B, cam, t, P, time) {
  g.drawImage(B.sky, 0, 0);
  if (P.aurora && !B.cave) for (let i = 0; i < 3; i++) { const c = auro[i] ||= glow(40, i === 1 ? '#c08cff' : '#6cffc8', 6); g.globalAlpha = .13; g.globalCompositeOperation = 'lighter'; for (let x = -20; x < W+20; x += 12) { const y = 34+i*20+Math.sin(x*.013+t*.006+i*2)*20+Math.sin(x*.041-t*.01)*7; g.drawImage(c, x-12, y-46+Math.sin(x*.09+t*.02)*8, 24, 96); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  for (const s of B.sheets) { const x = -(((cam.x*s.k+(s.drift || 0)*t)%LW+LW)%LW); g.globalAlpha = s.a ?? 1; const y = Math.round(-(cam.y-cam.y0)*(s.vy || .03)); g.drawImage(s.c, Math.round(x), y); if (x+LW < W) g.drawImage(s.c, Math.round(x)+LW, y); } g.globalAlpha = 1;
}
export function drawFront(g, B, cam) { const x = -(((cam.x*1.35)%LW+LW)%LW), y = H-38+Math.round((cam.y0-cam.y)*.3); if (y < H) { g.drawImage(B.front, Math.round(x), y); if (x+LW < W) g.drawImage(B.front, Math.round(x)+LW, y); } }
