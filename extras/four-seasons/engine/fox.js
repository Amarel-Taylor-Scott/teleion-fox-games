// The fox is drawn from bones each frame into a small picture, then given an outline. So every pose can flow into the next.
import { canvas, int } from './gfx.js';
const FW = 128, FH = 100, OX = 64, OY = 66;
const buf = new Uint8Array(FW*FH);
// colour numbers: 1 outline, 2-4 coat dark to light, 5-6 cream, 7-8 socks, 9 eye, 10 nose, 11 ear inside, 12 glow, 13 far leg
export const COATS = {
  rowan:['#2a1524','#b5461f','#e8752a','#ffa64a','#e8cfae','#fff3da','#38202e','#5a3440','#1d0f1c','#1d0f1c','#7a3a3a','#ffe27a','#8a341c'],
  spirit:['#0f4a5c','#2fa8b0','#5fdcd4','#b8fff0','#8ff0e8','#e8fffb','#2f9aa8','#4fc0c4','#ffffff','#ffffff','#2fa8b0','#ffffff','#268a98'],
  honey:['#2c1a1a','#c07a2c','#eaa040','#ffce74','#f0dab0','#fff6dc','#4a2c28','#6a4438','#1d0f1c','#1d0f1c','#8a5030','#ffe27a','#9a5c22'],
  fernlet:['#2a1a22','#b0603c','#dc8c5c','#f8b88a','#ecd4bc','#fff2e4','#4a3038','#684650','#1d0f1c','#1d0f1c','#844a42','#ffe27a','#8a4830'],
  bramble:['#20121c','#7c3a2a','#a8573c','#cf7e56','#dcc0a4','#f8e6d0','#2c1a26','#4a2e3c','#1d0f1c','#1d0f1c','#642e30','#ffe27a','#5e2a22'],
  pip:['#2a1524','#c05424','#f08838','#ffb868','#ecd2b0','#fff3da','#3e2430','#5e3a44','#1d0f1c','#1d0f1c','#7a3a3a','#ffe27a','#93401f'],
  ripple:['#2a1a2c','#b0563c','#dc8460','#f8b49a','#e4d8d8','#fff6f4','#4a3448','#6a5064','#1d0f1c','#1d0f1c','#844a4a','#ffe27a','#8a4430'],
  star:['#3a4468','#a4b8dc','#d8e6f8','#ffffff','#e6eefa','#ffffff','#8494bc','#a8b8d8','#20284a','#20284a','#c08a9c','#ffe27a','#8ca0cc'],
  pipkin:['#2a1524','#c4542c','#f08c48','#ffc080','#f0dcc0','#fff6e2','#40242e','#62404a','#1d0f1c','#1d0f1c','#7a3a3a','#ffe27a','#96441f'],
  lark:['#2c1420','#a43a2c','#d4603c','#f58e5c','#ecccb8','#fff0e2','#3a1c28','#5c3240','#1d0f1c','#1d0f1c','#7a343a','#ffe27a','#7c2c24'],
};
export const KITS = ['pip','honey','fernlet','bramble','ripple','star'];
const pals = {}; for (const [k, v] of Object.entries(COATS)) pals[k] = new Uint32Array([0, ...v.map(c => int(c))]);
const put = (x, y, c) => { if (x >= 1 && y >= 1 && x < FW-1 && y < FH-1) buf[y*FW+x] = c; };
let SC = 1;
// a rounded limb between two points, lit from above
function limb(x0, y0, r0, x1, y1, r1, c, belly = 0) {
  x0 = OX+x0*SC; y0 = OY+y0*SC; x1 = OX+x1*SC; y1 = OY+y1*SC; r0 *= SC; r1 *= SC;
  const m = Math.max(r0, r1)+1, ax = Math.floor(Math.min(x0,x1)-m), bx = Math.ceil(Math.max(x0,x1)+m), ay = Math.floor(Math.min(y0,y1)-m), by = Math.ceil(Math.max(y0,y1)+m), dx = x1-x0, dy = y1-y0, l = dx*dx+dy*dy || 1e-6;
  for (let y = ay; y <= by; y++) for (let x = ax; x <= bx; x++) { const px = x+.5, py = y+.5, t = Math.max(0, Math.min(1, ((px-x0)*dx+(py-y0)*dy)/l)), r = r0+(r1-r0)*t, ex = px-x0-dx*t, ey = py-y0-dy*t; if (ex*ex+ey*ey > r*r) continue;
    const u = ey/r; put(x, y, c === 3 ? (belly && u > .42 ? belly : u < -.38 ? 4 : u > .5 ? 2 : 3) : c === 6 ? (u > .35 ? 5 : 6) : c); }
}
function tri(ax, ay, bx, by, cx, cy, c) { [ax,bx,cx] = [ax,bx,cx].map(v => OX+v*SC); [ay,by,cy] = [ay,by,cy].map(v => OY+v*SC); const s = Math.sign((bx-ax)*(cy-ay)-(by-ay)*(cx-ax)) || 1;
  for (let y = Math.floor(Math.min(ay,by,cy)); y <= Math.max(ay,by,cy); y++) for (let x = Math.floor(Math.min(ax,bx,cx)); x <= Math.max(ax,bx,cx); x++) { const px = x+.5, py = y+.5; if (((bx-ax)*(py-ay)-(by-ay)*(px-ax))*s >= -.6 && ((cx-bx)*(py-by)-(cy-by)*(px-bx))*s >= -.6 && ((ax-cx)*(py-cy)-(ay-cy)*(px-cx))*s >= -.6) put(x, y, c); } }
const dot = (x, y, c) => put(Math.floor(OX+x*SC), Math.floor(OY+y*SC), c);

// poses. hip, chest, head place, head tilt, four feet (far hind, far fore, near hind, near fore), ears, tail lift
const P = (hx, hy, cx, cy, nx, ny, ha, feet, ear = 0, tail = .5, curl = .1, sq = 0) => ({ hx, hy, cx, cy, nx, ny, ha, f0:feet[0], g0:feet[1], f1:feet[2], g1:feet[3], f2:feet[4], g2:feet[5], f3:feet[6], g3:feet[7], ear, tail, curl, sq });
export function pose(st, ph, t) {
  const s = Math.sin, c = Math.cos, TAU = Math.PI*2;
  switch (st) {
    case 'run': { const a = ph*TAU, leg = (o, base, ln) => { const q = a+o; return [base+c(q)*ln, Math.min(0, -s(q)*5.2)]; }, b = s(a*2)*1.3, st = s(a)*1.6;
      const h0 = leg(.5, -6, 8.5), f0 = leg(3.5, 6, 8.5), h1 = leg(1.1, -6, 8.5), f1 = leg(4.1, 6, 8.5);
      return P(-7-st*.5, -10.5+b, 6+st*.6, -11-b, 12.5+st*.5, -17.5-b*.7, .08+b*.03, [...h0, ...f0, ...h1, ...f1], .55, .12+s(a)*.12, .05+s(a+1)*.05); }
    case 'walk': { const a = ph*TAU, leg = (o, base) => { const q = a+o; return [base+c(q)*4, Math.min(0, -s(q)*2.6)]; }; return P(-6.5, -10.5+s(a*2)*.4, 6, -11, 11.5, -18+s(a*2+1)*.5, 0, [...leg(0,-6), ...leg(3.1,6), ...leg(3.1,-6), ...leg(0,6)], .1, .35, .12); }
    case 'turn': return P(-5, -9, 6, -12, 10, -18.5, -.15, [-2,0, 10,0, -1,0, 12,0], .7, -.1, -.1);
    case 'up': return P(-7, -9.5, 5.5, -14.5, 11, -21.5, -.28, [-13,-3, 8,-6, -11,-1.5, 11,-8], .5, -.45, .02);
    case 'top': return P(-7, -12.5, 6, -13.5, 12, -19.5, 0, [-9,-6, 7,-6, -7,-5, 10,-6], .2, .3, .08);
    case 'down': return P(-6.5, -14.5, 6, -11.5, 12, -17, .22, [-10,-7, 9,-2, -7,-6, 11,-3], -.2, 1.15, .02);
    case 'glide': return P(-7, -12, 6, -12.5, 12.5, -18, .05+s(t*.1)*.05, [-13,-7, 13,-7, -11,-6, 15,-8], .3, 1.35+s(t*.13)*.12, .16);
    case 'dash': return P(-9, -10, 8, -10.5, 15.5, -13.5, .1, [-18,-7, 17,-6, -16,-5.5, 19,-8], 1, .02, 0);
    case 'swim': { const a = ph*TAU; return P(-7.5, -11+s(a)*.8, 5.5, -13, 11.5, -18.5+s(a+1)*.5, -.08, [-11+c(a)*4,-5+s(a)*2, 9+c(a+2)*4,-5+s(a+2)*2, -9+c(a+3)*4,-5+s(a+3)*2, 11+c(a+5)*4,-5+s(a+5)*2], .1, .05+s(a)*.2, .04); }
    case 'float': { const a = t*.09; return P(-6, -10+s(a)*.6, 5, -13.5+s(a)*.6, 10, -20+s(a)*.6, -.1, [-8+c(a*1.4)*2,-3, 5+c(a*1.4+2)*2,-4, -5+c(a*1.4+3)*2,-3, 8+c(a*1.4+5)*2,-4], .05, .1+s(a)*.15, .1); }
    case 'dive': return P(-3, -20, 4, -9, 7, -3, 1.05, [-6,-23, 8,-4, -4,-25, 9,-6], 1, 1.5, 0);
    case 'wall': return P(1, -6.5, 3.5, -17, 4.5, -24.5, -.5, [7,-2, 8.5,-17, 7,-5, 8.5,-21], .3, -.35, -.14);
    case 'low': return P(-7, -5.5, 5.5, -5, 12.5, -7.5, .06, [-9,0, 8,0, -7,0, 11,0], .85, .05+s(t*.06)*.06, .02, 1);
    case 'crawl': { const a = ph*TAU; return P(-7, -5.8+s(a*2)*.5, 5.5, -5, 12.5, -7.5, .06, [-8+c(a)*3,0, 7+c(a+3)*3,0, -7+c(a+3)*3,0, 9+c(a)*3,0], .85, .08, .03, 1); }
    case 'sit': return P(-4.5, -5.5, 2.5, -12.5, 5, -20.5+s(t*.045)*.4, s(t*.012)*.1, [-1,0, 4,0, 1,0, 6,0], 0, -.35+s(t*.03)*.12, .34);
    case 'howl': return P(-4.5, -5.5, 2.5, -13, 5.5, -21, -.85, [-1,0, 4,0, 1,0, 6,0], .9, -.1, .2);
    case 'hurt': return P(-5, -12, 5, -11, 9, -16, .4, [-10,-5, 9,-6, -8,-8, 11,-4], 1, .8, .1);
    case 'spin': return P(-5.5, -11, 5, -12.5, 9.5, -18.5, .12, [-7,-6, 6,-6, -5,-5, 8,-5], .4, .3, 0);
    case 'sleep': return P(-4, -4.6, 5, -4.4, 8, -4, .55, [-2,0, 3,0, 0,0, 5,0], .5, -.75, .5, 1);
    default: return P(-6.5, -10.5+s(t*.05)*.35, 6, -11.3+s(t*.05)*.5, 10.5, -18.6+s(t*.05+.6)*.6, s(t*.013)*.07, [-7.5,0, 5.5,0, -5.5,0, 8,0], (t%190 < 7 ? .6 : 0), .28+s(t*.035)*.16, .16);
  }
}
export function makeFox(coat = 'rowan', scale = 1) {
  const [cv, g] = canvas(FW, FH), im = g.createImageData(FW, FH), d32 = new Uint32Array(im.data.buffer), N = 8;
  const f = { cur:null, tail:null, spin:0, glow:0, blink:0 };
  f.draw = (out, x, y, dir, st, ph, t, o = {}) => {
    const want = pose(st, ph, t), rate = st === 'run' || st === 'crawl' || st === 'walk' ? .55 : st === 'dash' || st === 'dive' ? .6 : .3;
    if (!f.cur || o.snap) f.cur = want; else for (const k in want) f.cur[k] += (want[k]-f.cur[k])*rate; const p = f.cur;
    if (f.dir !== dir && f.tail) f.tail.forEach(n => { n.x = -n.x*.6; }); f.dir = dir;
    // tail: a chain that wants a curve but arrives late
    const spin = o.spin || 0, bx = p.hx-3, by = p.hy-1.5; if (!f.tail || o.snap) f.tail = Array.from({ length:N }, (_, i) => ({ x:bx-i*2.6, y:by }));
    const drag = Math.max(-1.6, Math.min(1.6, (o.vy || 0)*-.1)); let a = Math.PI+(p.tail+(st === 'run' ? drag*.4 : 0))*1.0, px = bx, py = by;
    if (spin) a = Math.PI-spin*Math.PI*2.1;
    f.tail[0].x = bx; f.tail[0].y = by; for (let i = 1; i < N; i++) { a += p.curl*(spin ? 0 : 1)+(spin ? .1 : 0); const L = 2.75, tx = px+Math.cos(a)*L, ty = py+Math.sin(a)*L, n = f.tail[i], k = spin ? .9 : .5-i*.032; n.x += (tx-n.x)*k; n.y += (ty-n.y)*k; const dx = n.x-px, dy = n.y-py, l = Math.hypot(dx, dy) || 1; n.x = px+dx/l*L; n.y = py+dy/l*L; if (!spin && n.y > -1.5 && !o.air) n.y = -1.5; px = n.x; py = n.y; }
    buf.fill(0); SC = scale;
    const leg = (hx, hy, fx, fy, col, back) => { const mx = (hx+fx)/2+(back ? -1.8 : 1.2), my = (hy+fy)/2+(back ? .2 : 0); limb(hx, hy, back ? 2.9 : 2.2, mx, my, 1.7, col); limb(mx, my, 1.6, fx, fy-1, 1.25, col === 13 ? 7 : 8); limb(fx, fy-1, 1.2, fx+1.4, fy-.9, 1, 7); };
    const rad = [1.7, 2.5, 3.3, 3.9, 4.1, 3.7, 2.8, 1.5], fat = st === 'glide' ? 1.45 : 1; const tl = f.tail, tailDraw = () => { for (let i = 0; i < N-1; i++) limb(tl[i].x, tl[i].y, rad[i]*fat, tl[i+1].x, tl[i+1].y, rad[i+1]*fat, i > 4 ? (o.charge ? 12 : 6) : 3); };
    if (st === 'sleep') { const br = Math.sin(t*.04)*.5; limb(-5, -6-br, 5.6, 4, -5.6-br*.6, 5.2, 3); limb(-8, -4.4, 4, -6, -3.4, 3.4, 3); tri(5, -10, 8.5, -10.5, 6.2, -15.5, 3); tri(8.4, -9.6, 11.4, -8.6, 11.6, -13.8, 3); tri(6.2, -13.4, 7.2, -13.2, 6.2, -15.8, 7); tri(10.8, -11.8, 11.8, -11.6, 11.7, -14, 7); limb(8, -6.4, 4.4, 9, -6, 4.2, 3); limb(10, -4.6, 2.4, 14, -3.2, 1.2, 6); limb(14.6, -3.8, .9, 14.7, -3.7, .9, 10); for (const q of [9.4, 10.4, 11.4]) dot(q, -6, 9); limb(-9, -4, 3, -4, -2.4, 3.2, 3); limb(-4, -2.4, 3.2, 3, -2.2, 3, 3); limb(3, -2.2, 3, 8, -1.8, 1.8, 6); }
    else {
    leg(p.hx+1, p.hy+1, p.f0, p.g0, 13, 1); leg(p.cx-1, p.cy+1.5, p.f1, p.g1, 13, 0);
    if (st !== 'sit' && st !== 'sleep') tailDraw();
    limb(p.hx, p.hy, 4.1, p.cx, p.cy, 4.5, 3, 5); limb(p.hx, p.hy+.4, 4.3-p.sq*.6, p.hx+.6, p.hy+.6, 4, 3);
    limb(p.cx+1.5, p.cy+.8, 3.5, p.cx+2.6, p.cy+1.8, 2.8, 6); // chest
    leg(p.hx+.5, p.hy+1.5, p.f2, p.g2, 3, 1); leg(p.cx+.5, p.cy+2, p.f3, p.g3, 3, 0);
    limb(p.cx+1, p.cy-1.5, 3.8, p.nx-1, p.ny+1.5, 3.4, 3);
    if (st === 'sit' || st === 'sleep') tailDraw();
    // head
    const ca = Math.cos(p.ha), sa = Math.sin(p.ha), at = (u, v) => [p.nx+u*ca-v*sa, p.ny+u*sa+v*ca], T3 = (a, b, c, col) => tri(...at(...a), ...at(...b), ...at(...c), col), e = p.ear*3.2;
    T3([-3.8,-2.5], [.2,-4], [-2.6-e,-10.5+e*.9], 2); T3([-3.2,-9+e*.8], [-1.8,-8.2+e*.6], [-2.8-e,-10.8+e*.9], 7);
    limb(...at(0,0), 5, ...at(1.4,.4), 4.5, 3); limb(...at(2.4,1.7), 3, ...at(8.2,2.5), 1.25, 3); limb(...at(1.6,3), 2.3, ...at(7.4,3.4), .95, 6); limb(...at(-1.2,3), 1.7, ...at(1.5,3.6), 1.7, 6);
    T3([-1,-3], [3.4,-3.6], [1.4-e*1.1,-11+e], 3); T3([.3,-3.6], [2.4,-3.9], [1.3-e,-8.6+e*.8], 11); T3([.5-e*.8,-9.2+e*.8], [2-e*.8,-9+e*.8], [1.3-e*1.1,-11.4+e], 7);
    const n = at(9.2,1.8); limb(...n, 1, ...n, 1, 10); const ey = at(3.3,-.4); if (st === 'sleep' || st === 'howl' || t%230 < 6) { dot(ey[0], ey[1]+.6, 9); dot(ey[0]+1, ey[1]+.6, 9); } else { dot(ey[0], ey[1], 9); dot(ey[0], ey[1]+1, 9); dot(ey[0]+1, ey[1], 9); dot(ey[0]+1, ey[1]+1, 9); if (SC > .8) dot(ey[0]+1, ey[1]-.05, 6); }
    }
    // outline
    const pal = pals[coat]; for (let y = 1; y < FH-1; y++) for (let x = 1; x < FW-1; x++) { const i = y*FW+x, v = buf[i]; d32[i] = v ? pal[v] : (buf[i-1] || buf[i+1] || buf[i-FW] || buf[i+FW]) ? pal[1] : 0; }
    g.putImageData(im, 0, 0); out.save(); if (o.alpha !== undefined) out.globalAlpha = o.alpha; out.translate(Math.round(x), Math.round(y)); if (dir < 0) out.scale(-1, 1); out.drawImage(cv, -OX, -OY); out.restore();
    f.tip = { x:x+tl[N-1].x*dir*SC, y:y+tl[N-1].y*SC }; f.pic = cv;
  };
  f.off = [OX, OY]; return f;
}
// Other animals made with the same bones
const [ac, ag] = canvas(FW, FH), aim = ag.createImageData(FW, FH), a32 = new Uint32Array(aim.data.buffer);
function flush(pal) { for (let y = 1; y < FH-1; y++) for (let x = 1; x < FW-1; x++) { const i = y*FW+x, v = buf[i]; a32[i] = v ? pal[v] : (buf[i-1] || buf[i+1] || buf[i-FW] || buf[i+FW]) ? pal[1] : 0; } ag.putImageData(aim, 0, 0); return ac; }
const OWLS = { hush:['#1c2c54','#7c9ccc','#c4dcf4','#ffffff','#a8c4e4','#f4fbff','#4c6ca4','#6c8cc0','#101830','#f0b450','#8cacd8','#ffe45c','#5c7cb4'], brown:['#1c1420','#4c3638','#7c5a4c','#b08a64','#a88c6c','#e8d0a4','#33242c','#4c3638','#100c14','#e0a040','#5c4440','#ffdc5c','#3c2a30'], calm:['#1c2c54','#8cacd8','#d8ecfc','#ffffff','#b8d4f0','#f4fbff','#4c6ca4','#6c8cc0','#101830','#f0b450','#8cacd8','#a8fff4','#5c7cb4'] };
const opal = {}; for (const [k, v] of Object.entries(OWLS)) opal[k] = new Uint32Array([0, ...v.map(c => int(c))]);
// flap: 0 folded, else wing angle. look: -1..1. open: eyes 0 shut 1 half 2 wide
export function owl(out, x, y, { coat = 'hush', s = 1, flap = null, look = 0, open = 1, dir = 1, tilt = 0, alpha = 1 } = {}) {
  buf.fill(0); SC = s; const wing = (sd, back) => { if (flap === null) { limb(sd*9, -8, 5.5, sd*8, 6, 3, back ? 2 : 3); limb(sd*9, -4, 3, sd*7, 9, 1.5, 2); return; } for (let i = 5; i >= 0; i--) { const a = flap*sd+(sd > 0 ? 0 : Math.PI)+sd*(i*.2-.35), l = 27-i*2.6; limb(sd*8, -7, 3.6, sd*8+Math.cos(a)*l*.6, -7+Math.sin(a)*l*.6, 3.4, i%2 ? 2 : 3); limb(sd*8+Math.cos(a)*l*.6, -7+Math.sin(a)*l*.6, 3, sd*8+Math.cos(a)*l, -7+Math.sin(a)*l, 1.4, i%2 ? 7 : 8); } };
  for (const k of [-1,0,1]) limb(k*2, 8, 3, k*4-tilt*6, 17, 1.8, k ? 2 : 3);
  if (flap !== null) { wing(-1); wing(1); } limb(0, -7, 10.5, 0, 5, 8, 3); limb(0, -3, 6.5, 0, 6, 5, 6); for (let r = 0; r < 4; r++) for (let k = -2; k <= 2; k++) { dot(k*3+(r&1), -3+r*3.4, 2); dot(k*3+(r&1), -2.4+r*3.4, 2); }
  if (flap === null) { wing(-1); wing(1); } limb(-3, 13, 1.3, -3, 15, 1.2, 10); limb(3, 13, 1.3, 3, 15, 1.2, 10);
  const lx = look*2.6, hy = -18+tilt*3; tri(-10+lx*.4, hy-4, -3, hy-8, -11+lx*.3, hy-15, 3); tri(10+lx*.4, hy-4, 3, hy-8, 11+lx*.3, hy-15, 3); limb(-3, hy, 9.4, 3, hy, 9.4, 3); limb(-4+lx, hy+1, 5.4, -4+lx, hy+1.4, 5, 6); limb(4+lx, hy+1, 5.4, 4+lx, hy+1.4, 5, 6);
  for (const k of [-4.4, 4.4]) if (open > 0) { limb(k+lx, hy+.6, open > 1 ? 3.6 : 2.9, k+lx, hy+.7, open > 1 ? 3.6 : 2.9, 12); limb(k+lx*1.5, hy+.8, open > 1 ? 1.2 : 1.8, k+lx*1.5, hy+.9, open > 1 ? 1.2 : 1.8, 9); if (open < 1.5) limb(k+lx-3, hy-2.4, 1, k+lx+3, hy-2.4, 1, 2); } else limb(k+lx-2, hy+1.6, .7, k+lx+2, hy+1.6, .7, 9);
  tri(-1.6+lx*1.3, hy+2.6, 1.6+lx*1.3, hy+2.6, lx*1.3, hy+7, 10);
  const c = flush(opal[coat]); out.save(); out.globalAlpha *= alpha; out.translate(Math.round(x), Math.round(y)); if (dir < 0) out.scale(-1, 1); out.drawImage(c, -OX, -OY); out.restore();
}
const burrs = { 0:new Uint32Array(['#00000000'.slice(0,7),'#241620','#5a3428','#8c5434','#c88848','#d8b48c','#f4dcb4','#38202c','#4c2c34','#1d0f1c','#1d0f1c','#5a3428','#ffe27a','#4c2c34'].map((c, i) => i ? int(c) : 0)), 1:new Uint32Array(['','#24345c','#6c8cc0','#a8c8e8','#ffffff','#d8e4f4','#ffffff','#38486c','#4c5c84','#1d0f1c','#1d0f1c','#5a7cb0','#ffe27a','#4c5c84'].map((c, i) => i ? int(c) : 0)) };
export function burr(out, x, y, dir, t, down, time) { buf.fill(0); SC = 1; const s = down ? -1 : 1, b = down ? Math.sin(t*.5)*1.5 : 0, w = Math.sin(t*.3)*1.5;
  if (down) { limb(-4, -3, 1.2, -5+b, -10, 1, 7); limb(3, -3, 1.2, 4-b, -10, 1, 7); }
  for (let i = 0; i < 9; i++) { const a = Math.PI*(1.02+i*.118), l = 8.4+(i%2)*1.6; limb(-1, -5*s-(down ? 8 : 0)+3, 3, -1+Math.cos(a)*l, -5+Math.sin(a)*l*s*.95+(down ? -1 : 0), .7, i%2 ? 4 : 2); } limb(-2, -5, 5.4, 1, -5, 5, 3);
  if (!down) { limb(4, -3.4, 2.8, 8, -2.4, 1.2, 6); dot(9, -3, 9); dot(5, -4.5, 9); limb(-3+w, -.8, 1, -2+w, -.6, 1, 7); limb(3-w, -.8, 1, 4-w, -.6, 1, 7); } else { limb(-1, -7, 3, 2, -7, 3, 6); dot(4, -6, 9); }
  const c = flush(burrs[time]); out.save(); out.translate(Math.round(x), Math.round(y)); if (dir < 0) out.scale(-1, 1); out.drawImage(c, -OX, -OY); out.restore(); }
