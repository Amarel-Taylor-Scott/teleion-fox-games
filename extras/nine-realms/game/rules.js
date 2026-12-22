// Nine places, nine ideas. Each idea is a small part with its own memory in w.x, so the last level can use them all.
import { T, GROUP } from '../engine/level.js';
import { B, emit, hurt, reward, reach, box, hits, slow, tile, hard } from '../engine/sim.js';
const MOSS = 20, near = (a, b, d) => Math.abs(a-b) < d;
const mech = {
  // Fox Valley: two leaf piles with one name are the two ends of a burrow. Dive in here, fly out there.
  burrow:{ step(w, inp, pr) { const p = w.p; w.L.things.forEach(e => { if (e.k !== 'pile') return; if (w.s[e.o] > 0) { w.s[e.o]--; return; } if (!near(p.x+6, e.x+8, 15) || !near(p.y+p.h, e.y+16, 12) || !(p.dive || (pr&B.D) && p.ground || p.boom)) return;
    const q = w.L.things.find(f => f.k === 'pile' && f !== e && f.a[0] === e.a[0]); if (!q) return; w.s[e.o] = w.s[q.o] = 34; w.s[e.o+5]++; emit(w, 'leafy', e.x+8, e.y+8); Object.assign(p, { x:q.x+2, y:q.y-6, vx:p.dir*.6, vy:-6.7, dive:false, dash:0, ground:false, coy:0, held:0, h:20, low:false, dashes:1, stun:0, ride:-1 }); emit(w, 'leafy', q.x+8, q.y+8); emit(w, 'boing', q.x+8, q.y+4); }); } },
  // Still River: one water, many levers. A lever sends the water to one of its two heights.
  sluice:{ init(w) { const pool = w.L.things.filter(e => e.k === 'pool').map(e => [e.x/T, e.y/T, e.x/T+e.a[0], e.y/T+e.a[1]]), y = w.L.things.find(e => e.k === 'pool').a[2]*T; w.x.water = { y, to:y, t0:y }; w.L.pools = pool; },
    step(w) { const q = w.x.water, d = q.to-q.y; if (d) q.y += Math.sign(d)*Math.min(Math.abs(d), 1.5); },
    tile(w, x, y, c) { if (c !== 0 || !w.x.water) return; for (const [a, b, d, e] of w.L.pools) if (x >= a && x < d && y >= b && y < e && y*T+9 >= w.x.water.y) return 4; },
    strike(w, at) { for (const e of w.L.things) if (e.k === 'lever' && at(e.x+8, e.y+4, 8)) { const q = w.x.water; q.to = q.to === e.a[0]*T ? e.a[1]*T : e.a[0]*T; w.s[e.o] = 1-w.s[e.o]; w.s[e.o+5]++; reward(w, e.x+8, e.y+4); emit(w, 'lever', e.x+8, e.y+4); return true; } } },
  // Emberwood: a wet tail puts out fire. It dries in nine seconds.
  wet:{ init(w) { w.x.wet = 0; }, back(w) { w.x.wet = 0; }, step(w) { const p = w.p; if (p.wet) { if (w.x.wet < 500) emit(w, 'drip', p.x+6, p.y); w.x.wet = w.easy ? 840 : 540; } else if (w.x.wet > 0 && --w.x.wet === 0) emit(w, 'dry', p.x+6, p.y);
      for (const e of w.L.things) if (e.k === 'fire') { const o = e.o; if (w.s[o] > 0) { w.s[o] -= slow(w); continue; } if (box(p, e.x+3, e.y+16-e.a[0]*T, 26, e.a[0]*T)) { hurt(w, { x:p.sx, y:p.sy, time:p.st }); return; } } },
    strike(w, at) { if (!w.x.wet) return; for (const e of w.L.things) if (e.k === 'fire' && w.s[e.o] <= 0) { const y = Math.max(e.y+16-e.a[0]*T+8, Math.min(e.y+8, w.p.y+10)); if (at(e.x+16, y, 14)) { w.s[e.o] = 420; w.s[e.o+5]++; reward(w, e.x+16, y); emit(w, 'hiss', e.x+16, y, e.a[0]); return true; } } } },
  // Firefly Marsh: moss is only solid where the fireflies shine. Whistle: they come. Whistle again: they stay.
  flies:{ init(w) { const e = w.L.things.find(e => e.k === 'swarm'); w.x.fly = { x:e.x+8, y:e.y+8, on:0, run:0 }; }, back(w) { Object.assign(w.x.fly, { x:w.p.x-10, y:w.p.y-10, on:1, run:0 }); },
    step(w, inp, pr) { const f = w.x.fly, p = w.p, v = w.L.flyRun; if (pr&B.CALL) { f.on = 1-f.on; emit(w, 'call', p.x+6, p.y, 0); } if (v) { if (!f.run && f.on && p.x > v[0]*T) f.run = 1; if (f.run) { f.x += v[1]*slow(w)*(p.x < f.x-110 ? .45 : p.x > f.x+50 ? 1.9 : 1); f.y += ((v[2]+Math.sin(f.x*.011)*1.3)*T-f.y)*.05; return; } } if (f.on) { f.x += (p.x+6-p.dir*8-f.x)*.09; f.y += (p.y-8-f.y)*.09; } },
    tile(w, x, y, c) { if (c === MOSS) { const f = w.x.fly; if (!f) return 0; const dx = x*T+8-f.x, dy = y*T+8-f.y; return dx*dx+dy*dy < 7200 ? 1 : 0; } } },
  // Crystal Caverns: light lies in the air like a plank. Turn a mirror, and the bridge lies somewhere else. Light that goes up takes you along.
  beam:{ init(w) { w.x.mir = w.L.things.filter(e => e.k === 'mirror').map(e => e.a[0]); w.x.lit = null; mech.beam.trace(w); },
    trace(w) { const L = w.L, g = new Uint8Array(L.w*L.h), ms = L.things.filter(e => e.k === 'mirror'), seg = []; for (const s of L.things) { if (s.k !== 'sun') continue; let x = s.x/T, y = s.y/T, [dx, dy] = s.a, sx = x, sy = y; for (let n = 0; n < 600; n++) { x += dx; y += dy; const i = ms.findIndex(m => m.x/T === x && m.y/T === y), out = x < 0 || y < 0 || x >= L.w || y >= L.h; if (i >= 0) { seg.push([sx, sy, x, y]); sx = x; sy = y; if (dy < 0) g[y*L.w+x] = 2; if (w.x.mir[i]) [dx, dy] = [dy, dx]; else [dx, dy] = [-dy, -dx]; continue; } if (out || hard(tile(w, x, y))) { seg.push([sx, sy, x-dx, y-dy]); break; } g[y*L.w+x] = dy < 0 ? 2 : dy > 0 ? 3 : 1; } }
      w.x.lit = g; w.x._seg = seg; for (const e of L.things) if (e.k === 'prism') { const on = !!g[e.y/T*L.w+e.x/T]; if (on && !(w.open>>e.g&1)) { w.open |= 1<<e.g; const q = L.groups[e.g]; emit(w, 'press', e.x+8, e.y+8); emit(w, 'open', (q.x+q.w/2)*T, (q.y+q.h/2)*T); } } },
    tile(w, x, y, c) { if (c === 0 && w.x.lit && w.x.lit[y*w.L.w+x] === 1) return 2; },
    step(w) { const p = w.p, x = Math.floor((p.x+6)/T), y = Math.floor((p.y+12)/T); if (x >= 0 && y >= 0 && x < w.L.w && y < w.L.h && w.x.lit[y*w.L.w+x] === 2) { p.vy = Math.max(-2.7, p.vy-.62); p.dashes = 1; p.wallS = 0; } },
    strike(w, at) { let i = -1; for (const e of w.L.things) if (e.k === 'mirror') { i++; if (at(e.x+8, e.y+8, 8)) { w.x.mir[i] = 1-w.x.mir[i]; w.s[e.o+5]++; reward(w, e.x+8, e.y+8); emit(w, 'mirror', e.x+8, e.y+8); mech.beam.trace(w); return true; } } } },
  // Wildlands: hit the thunder drum and the herd runs. Ride on their backs over the thorns.
  herd:{ step(w) { for (const e of w.L.things) { const o = e.o; if (e.k === 'herd') { const [, dist, v = 3] = e.a; if (w.s[o+1] > 0) { w.s[o+2] = w.s[o]; w.s[o] = Math.min(Math.abs(dist)*T, w.s[o]+v); if (w.s[o] >= Math.abs(dist)*T && ++w.s[o+1] > 50) { w.s[o] = w.s[o+2] = w.s[o+1] = 0; } } }
        if (e.k === 'bolt') { const [h, per = 200, ph = 0] = e.a, c = (w.ht+ph)%per; w.s[o] = c > per-12 ? 2 : c > per-75 ? 1 : 0; if (c > per-12 && c < per-10.8) emit(w, 'bolt', e.x+8, e.y+16); if (w.s[o] === 2 && box(w.p, e.x+1, e.y+16-h*T, 14, h*T)) hurt(w); } } },
    back(w) { for (const e of w.L.things) if (e.k === 'herd') w.s[e.o] = w.s[e.o+1] = w.s[e.o+2] = 0; },
    strike(w, at) { for (const e of w.L.things) if (e.k === 'drum' && at(e.x+8, e.y+4, 10)) { const h = w.L.things.find(q => q.k === 'herd' && q.a[3] === e.a[0]); reward(w, e.x+8, e.y+4); emit(w, 'drum', e.x+8, e.y+4); w.s[e.o] = w.t; if (!w.s[h.o+1]) { w.s[h.o+1] = 1; w.s[e.o+5]++; } return true; } } },
  // Frostspine: the cold eats your warmth. Fires give it back.
  cold:{ init(w) { w.x.warm = 1; }, back(w) { w.x.warm = 1; }, step(w) { const p = w.p; let by = false; for (const e of w.L.things) if (e.k === 'camp' && Math.abs(e.x+8-p.x-6) < 44 && Math.abs(e.y+8-p.y-10) < 50) by = true; const was = w.x.warm; w.x.warm = by ? Math.min(1, was+.02) : was-slow(w)/(60*(w.L.coldSecs || 10)); if (was > .3 && w.x.warm <= .3) emit(w, 'shiver', p.x+6, p.y); if (w.x.warm <= 0) { w.x.warm = 1; hurt(w, w.nest); } } },
  // Sunbeam Canopy: call a cloud under your paws. One for each time you stand on something firm, one more for each ray of sun you catch.
  cloud:{ init(w) { w.x.n = 1; w.x.cl = []; }, back(w) { w.x.n = 1; w.x.cl = []; }, step(w, inp, pr) { const p = w.p, x = w.x; for (const c of x.cl) c[2]--; if (x.cl.length && x.cl[0][2] <= 0) x.cl.shift(); const row = Math.floor((p.y+p.h+2)/T), col = Math.floor((p.x+6)/T), onCloud = x.cl.some(c => c[1] === row && col >= c[0] && col < c[0]+3); if (p.ground && !onCloud) x.n = Math.max(x.n, 1);
      for (const e of w.L.things) if (e.k === 'ray') { if (w.s[e.o] > 0) w.s[e.o]--; else if (x.n < 3 && box(p, e.x-2, e.y-2, 20, 20)) { x.n++; w.s[e.o] = 240; emit(w, 'ray', e.x+8, e.y+8); } }
      if ((pr&B.HOWL) && !p.ground && x.n > 0) { const y = Math.ceil((p.y+p.h+1)/T); let c0 = Math.floor((p.x+6+p.vx*3)/T)-1; x.n--; x.cl.push([c0, y, w.easy ? 260 : 170]); if (p.vy > 0 && p.vy > 2) p.vy = 2; p.dive = p.glide = false; emit(w, 'cloud', (c0+1.5)*T, y*T+6); } },
    tile(w, x, y, c) { if (c === 0 && w.x.cl) for (const q of w.x.cl) if (q[1] === y && x >= q[0] && x < q[0]+3) return 2; } },
  // Home Valley: Pipkin does what you did, a second and a half later. One plate holds a door while somebody stands on it. Two plates, both held at once, open it for good.
  pip:{ init(w) { const a = new Float32Array(270); for (let i = 0; i < 90; i++) { a[i*3] = w.p.x-24; a[i*3+1] = w.p.y; a[i*3+2] = 1; } w.x.pip = a; w.x.pi = 0; w.x.plates = 0; }, back(w) { const a = new Float32Array(270); for (let i = 0; i < 90; i++) { a[i*3] = w.p.x; a[i*3+1] = w.p.y; a[i*3+2] = 1; } w.x.pip = a; },
    at(w) { const a = w.x.pip, i = w.x.pi*3; return [a[i], a[i+1], a[i+2]]; },
    step(w) { const p = w.p, a = w.x.pip.slice(), i = w.x.pi; a[i*3] = p.x; a[i*3+1] = p.y+p.h-20; a[i*3+2] = p.dir*(p.ground ? 1 : 2); w.x.pip = a; w.x.pi = (i+1)%90; const [qx, qy] = mech.pip.at(w); const was = w.x.plates; let on = 0; w.L.things.forEach(e => { if (e.k !== 'plate') return; const by = (x, y, h) => x+12 > e.x && x < e.x+16 && Math.abs(y+h-e.y-16) < 5; const k = by(p.x, p.y, p.h) || by(qx, qy, 20); w.s[e.o] = k ? 1 : 0; if (k) on |= 1<<e.g; });
      for (const e of w.L.things) if (e.k === 'plate') { const b = 1<<e.g, q = w.L.groups[e.g]; const need = w.L.things.filter(f => f.k === 'plate' && f.g === e.g).every(f => w.s[f.o]); if (need) { if (!(w.open&b)) emit(w, 'open', (q.x+q.w/2)*T, (q.y+q.h/2)*T); w.open |= b; } else if ((w.open&b) && w.L.things.filter(f => f.k === 'plate' && f.g === e.g).length < 2 && !box(p, q.x*T-1, q.y*T, q.w*T+2, q.h*T)) { w.open &= ~b; emit(w, 'shut', (q.x+q.w/2)*T, (q.y+q.h)*T); } } if (on !== was) { if (on&~was) emit(w, 'plate', p.x, p.y+20); w.x.plates = on; } } },
  // a wall of fire that comes from the left
  front:{ init(w) { w.x.front = -80; w.x.fgo = 0; }, back(w) { w.x.front = Math.min(w.x.front, w.nest.x-170); }, step(w) { const x = w.x, p = w.p, [trig, v] = w.L.front; if (!x.fgo) { if (p.x > trig*T) { x.fgo = 1; emit(w, 'swoop', p.x, p.y); } return; } x.front += v*slow(w); if (p.x-x.front > 290) x.front = p.x-290; if (p.x+6 < x.front) hurt(w, w.nest); } },
};
// the parts a room uses, sorted by what they do, so that a step stays cheap
const parts = (L, f) => (L['_'+f] ||= L.mech.map(m => mech[m][f]).filter(Boolean));
export const rules = { realm:{ init(w) { w.x = {}; for (const f of parts(w.L, 'init')) f(w); }, back(w) { for (const f of parts(w.L, 'back')) f(w); }, step(w, i, p) { for (const f of parts(w.L, 'step')) f(w, i, p); },
  tile(w, x, y, c) { if (c !== 0 && c !== MOSS) return; const P = w.L._tile || parts(w.L, 'tile'); for (let i = 0; i < P.length; i++) { const r = P[i](w, x, y, c); if (r !== undefined) return r; } }, strike(w, at) { for (const f of parts(w.L, 'strike')) if (f(w, at)) return; } } };
export const pipAt = w => mech.pip.at(w);
export const REALMS = ['valley','river','ember','marsh','cave','wild','frost','canopy','home'];
const things = {
  tail(w, e, o) { if (!w.s[o] && box(w.p, e.x-4, e.y-14, 24, 30)) { w.s[o] = 1; if (w.save) w.save.flags[e.a[0]] = 1; emit(w, 'gift', e.x+8, e.y, 'tail'); w.x.gone = 100; } if (w.s[o] && --w.x.gone <= 0) { w.done = true; emit(w, 'exit', e.x, e.y, 'hub'); } },
  // a way out of the hollow. It opens when enough lights are home
  portal(w, e, o) { const f = w.save?.flags || {}, n = REALMS.filter(r => f[r]).length; w.s[o] = n >= (e.a[1] || 0) ? 1 : 0; if (w.s[o] && (w.prev&B.U) && w.t > 30 && box(w.p, e.x-2, e.y-8, 20, 24)) { w.done = true; emit(w, 'exit', e.x, e.y, e.a[0]); } },
};
export const G = { id:'nine-realms', things, rules, vines:false, extra:[B.CALL], phases:[{ id:'now', letter:'n', name:'Now' }],
  macros:{ moss(o, [x, y, w, h]) { o.put(1, x, y, w, h, (k, p) => { o.put; o.grid[k][p] = MOSS; }); } },
  ride:{ herd:{ on:(w, e) => w.s[e.o+1] > 0, wide:e => e.a[0]*T, at:(w, e, before) => [e.x+Math.sign(e.a[1])*w.s[e.o+(before ? 2 : 0)], e.y] } },
  key(w) { const x = w.x; if (!x) return ''; let s = ''; if (x.water) s += 'w'+x.water.to+','+(x.water.y/24|0); if (x.wet !== undefined) s += 'v'+(x.wet > 0 ? 1+(x.wet/90|0) : 0); if (x.fly) s += 'f'+x.fly.on+(x.fly.x/20|0)+','+(x.fly.y/24|0); if (x.mir) s += 'm'+x.mir.join(''); if (x.cl) s += 'c'+x.n+x.cl.map(c => c[0]+'.'+c[1]).join(';'); if (x.warm !== undefined) s += 'h'+(x.warm*6|0); for (const e of w.L.things) if (e.k === 'fire' || e.k === 'ray' || e.k === 'pile') s += w.s[e.o] > 0 ? 1 : 0; else if (e.k === 'herd') s += 'd'+(w.s[e.o]/24|0); return s; },
  solve:{} };
G.solve.hit = (w, r, { solveTo, feet }) => { const e = w.L.things.filter(e => ['pile','lever','mirror','drum','fire'].includes(e.k)).sort((a, b) => Math.hypot(a.x+8-r.x, a.y+8-r.y)-Math.hypot(b.x+8-r.x, b.y+8-r.y))[0], n = w.s[e.o+5]; return solveTo(w, q => q.s[e.o+5] > n, q => { const [x, y] = feet(q); return Math.max(0, Math.abs(x-e.x-8)-14)/2.3+Math.max(0, Math.abs(y-e.y-16)-14)/2.6; }, { timed:true, cap:60000 }); };
G.solve.wet = (w, r, { solveTo, feet }) => solveTo(w, q => q.x.wet > 530 && !q.p.inv, q => Math.abs(feet(q)[0]-r.x)/2.3+Math.abs(feet(q)[1]-r.y)/2.6, { timed:true });
G.solve.ray = (w, r, { solveTo, feet }) => { const e = w.L.things.filter(e => e.k === 'ray').sort((a, b) => Math.hypot(a.x+8-r.x, a.y+8-r.y)-Math.hypot(b.x+8-r.x, b.y+8-r.y))[0]; return solveTo(w, q => q.s[e.o] > 200 && q.p.vy < 2, q => Math.hypot((feet(q)[0]-e.x-8)/2.3, (feet(q)[1]-e.y-18)/2.6), { timed:true, cap:60000 }); };
G.solve.wait = (w, r, { run }) => ({ w, keys:run(w, 0, r.x/T|0) });
G.solve.call = (w, r, { run }) => ({ w, keys:[...run(w, 0, 2), ...run(w, 0, r.x/T|0 || 8, B.CALL)] });
void GROUP; void reach; void hits;
