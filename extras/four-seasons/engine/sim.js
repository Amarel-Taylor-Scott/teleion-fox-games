// The whole game rule set. No drawing, no clock, no chance: same input, same result. 60 steps a second.
import { T, GROUP, S, GRASS, AIR, HUSH, VINE, WINDR, WINDL } from './level.js';
export const B = { L:1, R:2, U:4, D:8, JUMP:16, STRIKE:32, DASH:64, HOWL:128, SPIRIT:256, CALL:512 };
export const F = {
  run:2.25, crawl:.9, accel:.3, stop:.38, airAccel:.24, airStop:.1, iceAccel:.09, iceStop:.02,
  jump:-5.3, rise:.21, fall:.34, cut:.42, maxFall:5.6, coyote:7, buffer:7,
  slide:.95, wallX:2.9, wallY:-4.9, wallLock:8, wallCoyote:5,
  strike:18, strikeOn:12, reach:27, bounce:-2.7, airJump:-4.9,
  dash:10, dashV:5.4, dashOut:3.1, dashWait:18, dive:6.4, glideFall:.85, glideX:2.4, lift:-2.5,
  spirit:300, spiritV:3.4, hp:4, safe:70, w:12, h:20, low:12,
};

// a copy of a game's own memory. Typed arrays and names that start with _ are shared: they are replaced, never changed
const deep = v => { if (v === null || typeof v !== 'object' || ArrayBuffer.isView(v)) return v; if (Array.isArray(v)) return v.map(deep); const o = {}; for (const k in v) o[k] = k[0] === '_' ? v[k] : deep(v[k]); return o; };
export function create(L, opt = {}) {
  const G = L.G, w = {
    L, t:0, ht:0, time:opt.time ?? L.begin, owned:L.owned, freeze:0, ev:[], open:0, done:false, prev:0, deaths:0, hits:0, steps:0,
    easy:!!opt.easy, hp:0, kits:opt.kits || 0, assist:!!opt.assist, has:{ ...Object.fromEntries((L.has || []).map(k => [k, 1])) },
    s:new Float64Array(L.things.length*S), shots:[], sp:null, helper:null, nest:null, sinceStep:999, howlWait:0, x:null,
    p:{ x:L.start.x+2, y:L.start.y+16-F.h, vx:0, vy:0, w:F.w, h:F.h, dir:1, ground:false, ice:false, coy:0, buf:0, held:0, wall:0, wallC:0, wallD:0, lock:0,
        strike:0, strikeWait:0, charge:0, dash:0, dashes:1, dashWait:0, dive:false, glide:false, press:0, low:false, hidden:false, inv:0, ride:-1, still:0, drop:0, stun:0, sx:0, sy:0, st:0, hitAt:0, climb:0, climbWait:0, wet:0, wind:0, wallS:0 },
  };
  w.hp = maxHp(w); L.things.forEach((e, i) => { if (e.k === 'burr') w.s[i*S+1] = 1; if (e.k === 'spit') w.s[i*S] = e.a[2] || 0; });
  w.nest = { x:w.p.x, y:w.p.y, time:w.time }; safe(w);
  w.rule = L.rule ? G.rules[L.rule] : null; w.rule?.init?.(w);
  return w;
}
export const maxHp = w => w.easy ? 8 : F.hp;
export const slow = w => w.easy ? .6 : 1; // the easy setting: more warmth, slower dangers
export function clone(w) {
  return { ...w, has:{ ...w.has }, p:{ ...w.p }, s:w.s.slice(), shots:w.shots.map(q => ({ ...q })), sp:w.sp && { ...w.sp }, helper:w.helper && { ...w.helper }, nest:{ ...w.nest }, x:deep(w.x), ev:[] };
}
export const emit = (w, k, x, y, a) => w.ev.push({ k, x, y, a });
const safe = w => { w.p.sx = w.p.x; w.p.sy = w.p.y + w.p.h - F.h; w.p.st = w.time; };
export const active = (w, e, time = w.time) => e.m>>time&1;

export function tile(w, tx, ty, time = w.time) {
  const L = w.L; if (tx < 0 || tx >= L.w) return 1; if (ty < 0) ty = 0; if (ty >= L.h) return 0;
  const c = L.grid[time][ty*L.w+tx]; if (w.rule?.tile) { const r = w.rule.tile(w, tx, ty, c, time); if (r !== undefined) return r; }
  if (c >= GROUP) return (w.open >> (c-GROUP)) & 1 ? 0 : c;
  return c;
}
export function over(w, x, y, time = w.time) { const L = w.L, tx = x/T|0, ty = y/T|0; return tx < 0 || ty < 0 || tx >= L.w || ty >= L.h ? 0 : L.over[time][ty*L.w+tx]; }
export const hard = c => c === 1 || c === 5 || c >= 7 && c !== 20;
export function hits(w, x, y, ww, hh, time = w.time, ghost = false) {
  const x0 = Math.floor(x/T), x1 = Math.floor((x+ww-.001)/T), y0 = Math.floor(y/T), y1 = Math.floor((y+hh-.001)/T);
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const c = tile(w, i, j, time); if (hard(c) && !(ghost && c === 9)) return c; }
  return 0;
}
// G.ride lets a game add things that carry: { herd:{ at(w, e, before), wide(e), on(w, e) } }
export function raftAt(e, t, w) { const own = w?.L.G.ride?.[e.k]; if (own) return own.at(w, e, t < w.t); if (e.k === 'leaf') { const [, dist = 8, per = 300, ph = 0] = e.a, q = (((t/per+ph)%1)+1)%1; return [e.x+Math.sin(q*12)*10, e.y+q*dist*T]; } const [, dx = 0, dy = 0, per = 240, ph = 0] = e.a, q = Math.sin((t/per+ph)*Math.PI*2); return [e.x+dx*T*q, e.y+dy*T*q]; }
export function jetOn(e, t) { const c = (t+(e.a[1] || 0)) % 150; return c > 95 ? 2 : c > 50 ? 1 : 0; }
export function owlSpot(e, t) { const [x0, x1, per = 300] = e.a; return ((x0+x1)/2 - (x1-x0)/2*Math.cos(t/per*Math.PI*2))*T+8; }

// step into another state of the same room. Speed is kept. If stone is in the way there is a small push aside, else nothing happens.
export function turn(w, to, x, y) {
  const p = w.p; if (to === w.time) return false;
  const spots = [[0,0]]; for (let d = 2; d <= 12; d += 2) spots.push([0,-d],[-d,0],[d,0],[-d,-d],[d,-d]); if (p.wet) for (let d = 14; d <= 84; d += 2) spots.push([0,-d]);
  for (const [dx, dy] of spots) if (!hits(w, p.x+dx, p.y+dy, p.w, p.h, to)) {
    p.x += dx; p.y += dy; w.time = to; w.steps++; w.sinceStep = 0; if (p.ride >= 0 && !active(w, w.L.things[p.ride])) p.ride = -1;
    emit(w, 'time', x ?? p.x+6, y ?? p.y+10, to); return true;
  }
  emit(w, 'refuse', p.x+6, p.y+10); return false;
}
export function next(w, d) { const N = w.L.N; for (let i = 1; i < N; i++) { const k = (w.time+d*i+N*i)%N; if (w.owned>>k&1) return k; } return w.time; }
export function hurt(w, back) {
  const p = w.p; if (p.inv > 0 && !back) return; w.hits++;
  if (!w.assist) w.hp--;
  emit(w, 'hurt', p.x+6, p.y+10, back ? 1 : 0); p.dash = 0; p.dive = false; p.glide = false; w.freeze = 5;
  if (w.hp <= 0) { w.deaths++; w.hp = maxHp(w); return place(w, w.nest); }
  if (back) return place(w, back);
  p.inv = F.safe; p.vx = -p.dir*2.4; p.vy = -2.8; p.stun = 12;
}
export function place(w, at) {
  const p = w.p; p.h = F.h; p.low = false; p.x = at.x; p.y = at.y; w.time = at.time; Object.assign(p, { vx:0, vy:0, dash:0, dive:false, glide:false, inv:F.safe, charge:0, stun:14, ride:-1, coy:0, buf:0, strike:0 });
  Object.assign(p, { climb:0, wet:0 }); w.sinceStep = 99; w.shots.length = 0; w.rule?.back?.(w); emit(w, 'return', p.x+6, p.y+10);
}
export const box = (p, x, y, ww, hh) => p.x < x+ww && p.x+p.w > x && p.y < y+hh && p.y+p.h > y;

export function step(w, inp) {
  w.ev.length = 0; if (w.done) return w;
  const press = inp & ~w.prev, p = w.p;
  if (press & B.JUMP) { p.buf = F.buffer; p.press = 0; }
  if (w.freeze > 0) { w.freeze--; w.prev = inp; w.late = (w.late || 0) | press; return w; }
  const pr = press | (w.late || 0); w.late = 0; w.prev = inp; w.t++; w.ht += slow(w); w.sinceStep++; if (w.howlWait) w.howlWait--;
  // ride what carries us, before anything else moves
  if (p.ride >= 0) { const e = w.L.things[p.ride]; if (e.k !== 'crumb') { const a = raftAt(e, w.t-1, w), b = raftAt(e, w.t, w); if (b[1] < a[1]-40) p.ride = -1; else if (!hits(w, p.x+b[0]-a[0], p.y+b[1]-a[1], p.w, p.h)) { p.x += b[0]-a[0]; p.y += b[1]-a[1]; } } }
  if (w.sp) spirit(w, inp, pr); else body(w, inp, pr); if (w.done) return w;
  things(w); shots(w);
  w.rule?.step?.(w, inp, pr);
  if (w.helper && ++w.helper.t >= 85) { w.open |= 1 << w.helper.g; const g = w.L.groups[w.helper.g]; emit(w, 'open', (g.x+g.w/2)*T, (g.y+g.h/2)*T); w.helper = null; }
  return w;
}

function spirit(w, inp, pr) {
  const q = w.sp, p = w.p, dx = (inp&B.R?1:0)-(inp&B.L?1:0), dy = (inp&B.D?1:0)-(inp&B.U?1:0), n = dx && dy ? .72 : 1, other = next(w, 1);
  q.vx += (dx*n*F.spiritV-q.vx)*.2; q.vy += (dy*n*F.spiritV-q.vy)*.2; if (dx) q.dir = dx;
  if (!hits(w, q.x-5+q.vx, q.y-5, 10, 10, other, true)) q.x += q.vx; else q.vx = 0;
  if (!hits(w, q.x-5, q.y-5+q.vy, 10, 10, other, true)) q.y += q.vy; else q.vy = 0;
  q.y = Math.max(6, Math.min(w.L.ph-6, q.y)); q.t--;
  const L = w.L; L.things.forEach((e, i) => { if (e.k === 'btn' && !w.s[i*S] && active(w, e, other) && Math.abs(q.x-e.x-8) < 14 && Math.abs(q.y-e.y-8) < 14) { w.s[i*S] = 1; w.open |= 1 << e.g; q.t = Math.min(q.t, 34); const g = L.groups[e.g]; emit(w, 'press', e.x+8, e.y+8); emit(w, 'open', (g.x+g.w/2)*T, (g.y+g.h/2)*T); } });
  if (q.t <= 0 || (pr & B.SPIRIT)) { emit(w, 'spiritEnd', q.x, q.y); w.sp = null; }
  p.vx = 0;
}

function body(w, inp, pr) {
  const p = w.p, L = w.L, has = w.has;
  if (p.stun > 0) { p.stun--; inp &= ~(B.L|B.R|B.JUMP|B.DASH|B.STRIKE); pr = 0; }
  for (const k of ['inv','dashWait','strikeWait','strike','lock','drop','buf','coy','wallC']) if (p[k] > 0) p[k]--;
  const want = (inp&B.R?1:0)-(inp&B.L?1:0), jumpHeld = !!(inp&B.JUMP);
  p.press = jumpHeld ? p.press+1 : 0;
  // other voices: howl, spirit, call
  if (((pr&B.HOWL) || (pr&B.SPIRIT) && L.G.turnBack) && has.howl && !w.howlWait) { const to = next(w, (pr&B.HOWL) ? 1 : -1); if (over(w, p.x+6, p.y+10) & HUSH) emit(w, 'hush', p.x+6, p.y); else if (to !== w.time) { emit(w, 'howl', p.x+6, p.y); turn(w, to); } w.howlWait = 12; }
  if ((pr&B.SPIRIT) && has.spirit && p.ground) { w.sp = { x:p.x+6, y:p.y+4, vx:0, vy:0, t:F.spirit, dir:p.dir }; p.vx = 0; p.strike = p.dash = 0; emit(w, 'spirit', p.x+6, p.y); return; }
  if (p.climbWait) p.climbWait--;
  const mid = over(w, p.x+6, p.y+10);
  if (mid&VINE && !p.climbWait && ((inp&B.U) || p.climb && !p.ground)) { p.wallS = 0; if (!p.climb) { p.climb = 1; p.vx *= .3; p.dash = 0; p.dive = p.glide = false; } } else p.climb = 0;
  { const y0 = Math.floor((p.y+5)/T), y1 = Math.floor((p.y+13)/T), tx = Math.floor((p.x+6)/T), was = p.wet; p.wet = L.swim ? (tile(w, tx, y0) === 4 ? 2 : tile(w, tx, y1) === 4 ? 1 : 0) : 0; if (p.wet && !was) { emit(w, 'plop', p.x+6, p.y+14); p.dive = false; if (p.vy > 2) p.vy = 2; } if (p.wet) { p.wallS = 0; p.dashes = 1; p.glide = false; if (p.wet === 1) p.coy = 4; } }
  if ((pr&B.CALL) && has.call && !w.helper) { let ok = false; L.things.forEach((e, i) => { if (!ok && e.k === 'hole' && !w.s[i*S] && Math.abs(p.x-e.x) < 60 && Math.abs(p.y-e.y) < 44) { ok = true; w.s[i*S] = 1; w.helper = { t:0, g:e.g, x:p.x, y:e.y, hx:e.x+8 }; } }); emit(w, 'call', p.x+6, p.y, ok ? 1 : 0); }
  // crouch
  const down = !!(inp&B.D);
  if (p.ground && down && !p.low && !p.dash) { p.low = true; p.y += p.h-F.low; p.h = F.low; }
  else if (p.low && (!down || !p.ground) && !hits(w, p.x, p.y+p.h-F.h, p.w, F.h)) { p.low = false; p.y += p.h-F.h; p.h = F.h; }
  p.hidden = p.low && !!(over(w, p.x+6, p.y+p.h-4) & GRASS);
  // pounce
  if ((pr&B.DASH) && has.dash && !p.dashWait && !p.low) {
    if (!p.ground && down) { p.dive = true; p.dash = 0; p.glide = false; p.vx *= .2; p.vy = 3; p.dashWait = F.dashWait; emit(w, 'dive', p.x+6, p.y+10); }
    else if (p.ground || p.dashes > 0) { if (want) p.dir = want; else if (p.wall && !p.ground) p.dir = -p.wall; if (!p.ground) p.dashes--; p.dash = F.dash; p.dive = p.glide = false; p.dashWait = F.dash+F.dashWait; emit(w, 'dash', p.x+6, p.y+10, p.dir); }
  }
  // tail strike
  if ((pr&B.STRIKE) && has.strike && !p.strikeWait) { p.strike = F.strike; p.strikeWait = F.strike+4; p.hitAt = 0; emit(w, 'swing', p.x+6, p.y+10, p.dir); }
  // walk
  if (p.dash > 0) { p.dash--; p.vx = p.dir*F.dashV; p.vy = 0; if (!p.dash) p.vx = p.dir*F.dashOut; }
  else if (!p.dive) {
    const max = p.low ? F.crawl : p.climb ? 1.2 : p.wet ? 1.75 : p.glide ? F.glideX : F.run, go = p.lock > 0 ? 0 : want;
    if (go) {
      p.dir = go; const a = p.ground ? (p.ice ? F.iceAccel : F.accel) : F.airAccel;
      if (p.vx*go > max) p.vx -= go*(p.ground ? (p.ice ? .01 : .12) : .035); // keep extra speed for a while
      else p.vx = go > 0 ? Math.min(max, p.vx+(p.vx < 0 && p.ground && !p.ice ? a*1.8 : a)) : Math.max(-max, p.vx-(p.vx > 0 && p.ground && !p.ice ? a*1.8 : a));
    } else if (p.lock <= 0) { const f = p.ground ? (p.ice ? F.iceStop : F.stop) : F.airStop; p.vx = Math.abs(p.vx) <= f ? 0 : p.vx-Math.sign(p.vx)*f; }
  }
  // jump, wall jump, charged jump
  if (p.climb) p.coy = 3;
  if (p.buf > 0 && !p.dive) {
    if (p.coy > 0 && down && onThin(w)) { p.drop = 8; p.buf = p.coy = 0; p.y += 2; p.ground = false; }
    else if (p.coy > 0 && !(p.low && hits(w, p.x, p.y+p.h-F.h, p.w, F.h))) { const fast = p.dash > 0; if (fast) { p.dash = 0; p.vx = p.dir*3.7; } p.vy = p.wet ? F.jump*.94 : F.jump; p.held = 1; p.buf = p.coy = 0; if (p.climb) { p.climb = 0; p.climbWait = 14; } p.wet = 0; p.ride = -1; p.ground = false; emit(w, 'jump', p.x+6, p.y+p.h, fast ? 1 : 0); }
    else if (!p.ground && p.wallC > 0) { p.vx = -p.wallD*F.wallX; p.vy = p.wallS === p.wallD ? -3.4 : F.wallY; p.wallS = p.wallD; /* the same wall twice gives less: one wall alone is no ladder */ p.dir = -p.wallD; p.lock = F.wallLock; p.held = 1; p.buf = p.wallC = 0; p.dash = 0; p.glide = false; emit(w, 'walljump', p.x+6+p.wallD*6, p.y+12, p.wallD); }
    else if (!p.ground && p.charge && !p.coy) { p.vy = F.airJump; p.charge = 0; p.held = 1; p.buf = 0; p.dash = 0; p.glide = false; emit(w, 'airjump', p.x+6, p.y+p.h); }
  }
  // gravity
  if (p.climb) { const v = (inp&B.U) ? -1.7 : (inp&B.D) ? 2 : 0; p.vy = v; p.glide = false; if (v < 0 && !(over(w, p.x+6, p.y+8)&VINE)) p.vy = 0; }
  else if (p.wet && p.vy > -3.4) { if (p.buf > 0 && p.wet === 2) { p.vy = -3; p.buf = 0; emit(w, 'plop', p.x+6, p.y); } if (inp&B.D) p.vy = Math.min(2.1, p.vy+.22); else p.vy = p.wet === 2 ? Math.max(-2, p.vy-.24) : p.vy*.72+(p.vy > 0 ? -.05 : .04); }
  else if (p.dive) p.vy = Math.min(F.dive, p.vy+.6);
  else if (!p.dash) {
    if (p.held && !jumpHeld && p.vy < 0) { p.vy *= F.cut; p.held = 0; } if (p.vy >= 0) p.held = 0;
    p.vy = Math.min(F.maxFall, p.vy+(p.vy < 0 ? (Math.abs(p.vy) < .7 ? F.rise*.75 : F.rise) : F.fall));
    if (p.glide && (!jumpHeld || p.ground)) p.glide = false;
    if (!p.glide && has.glide && jumpHeld && !p.ground && !p.held && p.press > 4 && p.press < 40 && p.vy > -1 && !p.wall && p.fresh) { p.glide = true; emit(w, 'glide', p.x+6, p.y); }
    if (p.glide) { const air = over(w, p.x+6, p.y+10) & AIR; if (air) p.vy = Math.max(F.lift, p.vy-.34-.3); else if (p.vy > F.glideFall) p.vy = Math.max(F.glideFall, p.vy-.6); }
  }
  p.fresh = (pr&B.JUMP) && !p.held ? 1 : jumpHeld ? p.fresh : 0; if (p.held) p.fresh = 0;
  move(w, want);
  if (p.y > L.ph+24) hurt(w, { x:p.sx, y:p.sy, time:p.st });
}
function onThin(w) { const p = w.p; if (p.ride >= 0) return true; const y = Math.floor((p.y+p.h+1)/T); let thin = false; for (let i = Math.floor(p.x/T); i <= Math.floor((p.x+p.w-.01)/T); i++) { const c = tile(w, i, y); if (hard(c)) return false; if (c === 2) thin = true; } return thin; }

function move(w, want) {
  const p = w.p, L = w.L;
  // wind pushes: a little on the ground, more in the air, most of all under an open tail
  { const o = over(w, p.x+6, p.y+10), d = (o&WINDR ? 1 : 0)-(o&WINDL ? 1 : 0), v = d*(p.ground ? .55 : p.glide ? 2.3 : 1)*(w.windK ?? 1); p.wind += (v-p.wind)*.2; if (!v && Math.abs(p.wind) < .05) p.wind = 0; }
  // sideways
  const gone = p.vx+(p.dash ? 0 : p.wind); p.x += gone; let c = hits(w, p.x, p.y, p.w, p.h);
  if (c) {
    const s = Math.sign(gone) || 1; let up = 0;
    if (p.ground || p.dash) for (let d = 1; d <= 4; d++) if (!hits(w, p.x, p.y-d, p.w, p.h)) { up = d; break; } // small steps
    if (up) p.y -= up; else { p.x = s > 0 ? Math.floor((p.x+p.w-.001)/T)*T-p.w : (Math.floor(p.x/T)+1)*T; if (p.dash) { p.dash = 0; emit(w, 'bump', p.x+6, p.y+10); } p.vx = 0; p.wind = 0; }
  }
  // up and down
  const foot = p.y+p.h, was = p.ground, fell = p.vy; p.y += p.vy; p.ground = false; p.ride = -1; c = hits(w, p.x, p.y, p.w, p.h);
  if (c && p.vy < 0) {
    let done = false; for (let d = 1; d <= 6 && !done; d++) for (const s of [-1,1]) if (!hits(w, p.x+s*d, p.y, p.w, p.h)) { p.x += s*d; done = true; break; } // round corners
    if (!done) { p.y = (Math.floor(p.y/T)+1)*T; p.vy = 0; p.held = 0; }
  } else if (c && p.vy >= 0) {
    const row = Math.floor((p.y+p.h-.001)/T); let broke = false;
    if (p.dive) for (let i = Math.floor(p.x/T); i <= Math.floor((p.x+p.w-.01)/T); i++) { const q = tile(w, i, row); if (q >= GROUP && L.groups[q-GROUP].kind === 'crust') { w.open |= 1 << (q-GROUP); broke = true; const g = L.groups[q-GROUP]; emit(w, 'crack', (g.x+g.w/2)*T, g.y*T, g.w); } }
    if (broke) { w.freeze = 3; p.y = foot-p.h; }
    else land(row*T, true);
  } else if (p.vy >= 0 && !p.drop) {
    const bottom = p.y+p.h, row = Math.floor(bottom/T);
    if (row*T >= foot-.01-0 && row*T <= bottom) for (let i = Math.floor(p.x/T); i <= Math.floor((p.x+p.w-.01)/T); i++) if (tile(w, i, row) === 2) { land(row*T, false); break; }
    if (!p.ground) for (let i = 0; i < L.things.length; i++) { const e = L.things[i]; const own = L.G.ride?.[e.k]; if ((e.k !== 'raft' && e.k !== 'crumb' && e.k !== 'leaf' && !own) || !active(w, e) || own && !own.on(w, e)) continue;
      if (e.k === 'crumb' && w.s[i*S] > 28) continue;
      const [ex, ey] = e.k === 'crumb' ? [e.x, e.y] : raftAt(e, w.t, w), ww = own ? own.wide(e) : (e.a[0] || 3)*T;
      if (p.x+p.w > ex && p.x < ex+ww && foot <= ey+5 && bottom >= ey) { land(ey, false); p.ride = i; if (e.k === 'crumb' && !w.s[i*S]) { w.s[i*S] = 1; emit(w, 'creak', ex+ww/2, ey); } break; } }
  }
  function land(y, solid) {
    p.y = y-p.h; if (!was) emit(w, p.dive ? 'thump' : 'land', p.x+6, y, fell); if (p.dive) { p.dive = false; p.dashWait = 0; } p.vy = 0; p.ground = true; p.wallS = 0; p.coy = F.coyote; p.dashes = 1; p.charge = 0; p.glide = false;
    p.ice = false; if (solid) { p.ice = tile(w, Math.floor((p.x+6)/T), Math.floor((y+2)/T)) === 5; }
  }
  // walls. Ice walls are too smooth to hold.
  p.wall = 0;
  if (!p.ground && !p.dive) for (const s of [-1,1]) { const x = s < 0 ? p.x-2 : p.x+p.w+1.9, tx = Math.floor(x/T); let ok = false; for (const dy of [4, 14]) { const q = tile(w, tx, Math.floor((p.y+dy)/T)); if (hard(q) && q !== 5) ok = tx >= 0 && tx < L.w; else if (dy === 14) ok = false; } if (ok) { p.wallC = F.wallCoyote; p.wallD = s; if (want === s) { p.wall = s; if (p.vy > F.slide) p.vy = F.slide; p.dashes = 1; p.glide = false; } } }
  // what hurts
  const x0 = Math.floor((p.x+3)/T), x1 = Math.floor((p.x+p.w-3.01)/T), y0 = Math.floor((p.y+5)/T), y1 = Math.floor((p.y+p.h-.5)/T);
  let sp = false, wet = false; for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const q = tile(w, i, j); if (q === 3 && (p.y+p.h > j*T+6)) sp = true; if (q === 4 && !L.swim && p.y+p.h > j*T+10) wet = true; }
  if (wet) { emit(w, 'splash', p.x+6, p.y+p.h); hurt(w, { x:p.sx, y:p.sy, time:p.st }); }
  else if (sp && p.inv <= 0) hurt(w, { x:p.sx, y:p.sy, time:p.st });
  // remember firm ground
  if (p.ground && p.ride < 0 && !p.wet && !p.low && !p.inv) { p.still++; const a = tile(w, Math.floor((p.x-10)/T), Math.floor((p.y+p.h+2)/T)), b = tile(w, Math.floor((p.x+22)/T), Math.floor((p.y+p.h+2)/T)); if (p.still > 5 && hard(a) && hard(b) && !danger(w)) safe(w); } else p.still = 0;
}
function danger(w) { const p = w.p; for (const e of w.L.things) if ((e.k === 'jet' || e.k === 'burr' || e.k === 'icicle') && Math.abs(e.x-p.x) < 52 && Math.abs(e.y-p.y) < 90) return true; for (let i = -2; i <= 2; i++) if (tile(w, Math.floor(p.x/T)+i, Math.floor((p.y+10)/T)) === 3) return true; return false; }

export const striking = p => p.strike > F.strike-F.strikeOn;
export function reach(p, x, y, r = 8) { const cx = p.x+6+(p.ground ? p.dir*8 : 0), cy = p.y+p.h/2; return Math.hypot(x-cx, y-cy) < F.reach+r; }
export function reward(w, x, y) { const p = w.p; p.hitAt = 1; w.freeze = 3; emit(w, 'hit', x, y); if (!p.ground) { p.charge = 1; p.dashes = 1; p.vy = Math.min(p.vy, F.bounce); p.held = 0; p.dive = false; p.glide = false; } }

function things(w) {
  const p = w.p, L = w.L, s = w.s, on = striking(p) && !w.sp;
  for (let i = 0; i < L.things.length; i++) {
    const e = L.things[i], o = i*S, k = e.k; if (!active(w, e) && k !== 'crumb' && k !== 'puff') continue; if (w.done) return;
    const own = L.G.things?.[k]; if (own) { own(w, e, o, on); continue; }
    if (k === 'stone') { // a stone or chime that turns the room into one fixed state
      if (s[o+1] > 0) s[o+1]--; const inside = box(p, e.x+3, e.y-28, 10, 44); if (inside && !s[o] && s[o+1] <= 0) { s[o] = 1; if (w.time !== e.a[1]) { emit(w, 'chime', e.x+8, e.y-20); s[o+2] = w.t; if (!turn(w, e.a[1], e.x+8, e.y-20)) { s[o] = 0; s[o+1] = 30; } } } else if (!inside) s[o] = 0;
    } else if (k === 'bloom') { // a flower that throws you up
      if (s[o] > 0) s[o]--; if (p.vy > 0 && !p.climb && box(p, e.x-6, e.y+2, 28, 8)) { p.vy = -(e.a[0] || 7.4); p.held = 0; p.dive = p.glide = false; p.dashes = 1; p.ground = false; p.coy = 0; p.charge = 0; s[o] = 16; emit(w, 'boing', e.x+8, e.y+4); }
    } else if (k === 'bee') { // flies to and fro. A tail hit sends it away for a while
      const [r = 3, per = 200, ph = 0] = e.a; if (s[o+2] > 0) { s[o+2]--; continue; } const q = (w.ht/per+ph)*Math.PI*2; s[o] = Math.sin(q)*r*T; s[o+1] = Math.sin(q*2.3)*7; const x = e.x+8+s[o], y = e.y+8+s[o+1]; if (on && !p.hitAt && reach(p, x, y)) { reward(w, x, y); s[o+2] = 180; emit(w, 'puff', x, y); } else if (box(p, x-5, y-5, 10, 10) && !w.sp) { if (p.dash) { s[o+2] = 180; emit(w, 'puff', x, y); } else hurt(w); }
    } else if (k === 'puff') {
      if (s[o] > 0) { s[o]--; } else if (active(w, e) && on && !p.hitAt && reach(p, e.x+8, e.y+8)) { reward(w, e.x+8, e.y+8); s[o] = 100; emit(w, 'puff', e.x+8, e.y+8); }
    } else if (k === 'burr') {
      const r = (e.a[0] || 4)*T; if (s[o+2] > 0) { s[o+2]--; } else { s[o] += s[o+1]*.55*slow(w); if (s[o] > r) s[o+1] = -1; if (s[o] < 0) s[o+1] = 1; }
      const x = e.x+s[o]; if (on && !p.hitAt && reach(p, x+8, e.y+8)) { reward(w, x+8, e.y+8); s[o+2] = 170; emit(w, 'flip', x+8, e.y+8); }
      else if (s[o+2] <= 0 && !w.sp && box(p, x+3, e.y+5, 10, 11)) { if (p.dash || p.dive) { s[o+2] = 170; p.dash = 0; p.dive = false; p.vy = -3.4; p.vx = -p.dir*1.4; p.dashes = 1; emit(w, 'flip', x+8, e.y+8); } else hurt(w); }
    } else if (k === 'spit') {
      const [dir = -1, per = 120] = e.a; s[o] += slow(w); if (s[o] >= per) { s[o] = 0; if (Math.abs(p.x-e.x) < 420) { w.shots.push({ x:e.x+8+dir*8, y:e.y+6, vx:dir*1.7*slow(w), vy:0, t:230, m:e.m }); emit(w, 'spit', e.x+8, e.y+6); } }
    } else if (k === 'icicle') { // 0 waits, 1 shakes, 2 falls, 3 grows back
      if (s[o] === 0) { if (!w.sp && Math.abs(p.x+6-e.x-8) < 26 && p.y > e.y && p.y < e.y+190) { s[o] = 1; s[o+1] = w.easy ? 44 : 28; emit(w, 'creak', e.x+8, e.y+8); } }
      else if (s[o] === 1) { if (--s[o+1] <= 0) { s[o] = 2; s[o+2] = 0; s[o+3] = 0; } }
      else if (s[o] === 2) { s[o+3] = Math.min(5, s[o+3]+.3); s[o+2] += s[o+3]; const y = e.y+s[o+2]; if (box(p, e.x+4, y, 8, 15) && !w.sp) hurt(w); if (hard(tile(w, (e.x+8)/T|0, (y+15)/T|0)) || y > L.ph) { s[o] = 3; s[o+1] = 170; emit(w, 'shatter', e.x+8, y+12); } }
      else if (--s[o+1] <= 0) s[o] = 0;
    } else if (k === 'jet') { if (jetOn(e, w.ht) === 2 && !w.sp && box(p, e.x+3, e.y+16-(e.a[0] || 3)*T, 10, (e.a[0] || 3)*T)) hurt(w, p.inv > 0 ? null : undefined);
    } else if (k === 'owl') {
      if (s[o+1] > 0) s[o+1]--; const sx = owlSpot(e, w.ht), floor = (e.a[3] ?? 13)*T, seen = !p.hidden && !w.sp && p.inv <= 0 && Math.abs(p.x+6-sx) < 26 && p.y+p.h > floor-70 && p.y < floor+8;
      if (seen) { if (++s[o] === 1) emit(w, 'seen', p.x+6, p.y); if (s[o] > (w.easy ? 110 : 66)) { s[o] = 0; s[o+1] = 50; emit(w, 'swoop', p.x+6, p.y); hurt(w, w.nest); return; } } else if (s[o] > 0) s[o] = Math.max(0, s[o]-.5);
    } else if (k === 'crumb') { if (s[o] > 0) { s[o]++; if (s[o] === 29) { emit(w, 'shatter', e.x+(e.a[0] || 3)*8, e.y); } if (s[o] > 170) s[o] = 0; }
    } else if (k === 'nest') { if (box(p, e.x-4, e.y-8, 24, 24) && p.ground) { if (!s[o]) { s[o] = 1; emit(w, 'nest', e.x+8, e.y+8); } w.nest = { x:e.x+2, y:e.y+16-F.h, time:w.time }; if (w.hp < maxHp(w)) { w.hp = maxHp(w); emit(w, 'warm', e.x+8, e.y+4); } }
    } else if (k === 'kit') { if (!s[o] && box(p, e.x-2, e.y-6, 20, 24)) { s[o] = 1; w.kits |= 1 << e.a[0]; if (typeof e.a[1] === 'string') w.has[e.a[1]] = 1; emit(w, 'kit', e.x+8, e.y+8, e.a[0]); }
    } else if (k === 'gift') { if (!s[o] && box(p, e.x-4, e.y-12, 24, 28)) { s[o] = 1; { const k = L.G.phases.findIndex(f => f.id === e.a[0]); if (k >= 0) w.owned |= 1<<k; else w.has[e.a[0]] = 1; } emit(w, 'gift', e.x+8, e.y, e.a[0]); }
    } else if (k === 'exit') { if (box(p, e.x, e.y-48, 16, 64)) { w.done = true; emit(w, 'exit', e.x, e.y, e.a[0]); } }
  }
  if (on && !p.hitAt) w.rule?.strike?.(w, (x, y, r) => reach(p, x, y, r));
}
function shots(w) {
  const p = w.p, on = striking(p) && !w.sp;
  for (let i = w.shots.length-1; i >= 0; i--) { const q = w.shots[i]; q.t--; q.x += q.vx; q.y += q.vy; q.vy += q.g || 0;
    const here = q.m>>w.time&1; let gone = q.t <= 0 || !!(!q.ghost && hits(w, q.x-2, q.y-2, 4, 4, here ? w.time : q.m & 1 ? 0 : 31-Math.clz32(q.m)));
    if (!gone && here && !w.sp) { if (on && !p.hitAt && reach(p, q.x, q.y, 4)) { reward(w, q.x, q.y); gone = true; } else if (box(p, q.x-(q.r || 3), q.y-(q.r || 3), (q.r || 3)*2, (q.r || 3)*2) && p.inv <= 0) { hurt(w); gone = true; } }
    if (gone) { emit(w, 'pop', q.x, q.y); w.shots.splice(i, 1); } }
}
