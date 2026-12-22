// Hush, the owl who swallowed the bells. She is only solid Then. Let her fly into her own ice, step Now, ring the bell she kept in it.
import { T, THEN, NOW } from './level.js';
export const PILLARS = [6, 14, 22], WIDE = 30, TOPS = 9, FLOOR = 13; // tile columns, each two wide
const WAIT = 0, AIM = 1, SWEEP = 2, DAZE = 3, RISE = 4, DROPAIM = 5, DROP = 6, FAN = 7, SING = 8;
export const MODE = { WAIT, AIM, SWEEP, DAZE, RISE, DROPAIM, DROP, FAN, SING };
const EDGE = [36, WIDE*T-36], PERCH = 4*T;
export function bossInit() { return { on:0, x:EDGE[1], y:PERCH, side:1, mode:WAIT, t:110, n:0, bells:[0,0,0], pillar:-1, tx:0, cold:0, turns:0, again:0 }; }
export const rung = b => b.bells.filter(v => v === 2).length;
// bells: 0 shut in ice, 1 free, 2 ringing for good
export function bossStep(w, api) {
  const b = w.boss, p = w.p, cx = p.x+6, cy = p.y+p.h/2, n = rung(b);
  L: { if (!b.on) { if (p.x > 5*T) { b.on = 1; api.emit(w, 'boss', b.x, b.y); } break L; }
    b.t--; const dx = Math.sign(cx-b.x) || 1;
    if (b.mode === WAIT) { b.x += (EDGE[(b.side+1)/2]-b.x)*.12; b.y += (PERCH+Math.sin(w.t*.05)*5-b.y)*.12;
      if (b.t <= 0) { b.turns++; if (n >= 1 && b.turns % 3 === 1) go(FAN, 46); else if (n >= 1 && b.turns % 3 === 0) go(DROPAIM, 64); else { go(AIM, n === 2 ? 44 : 56); b.again = n === 2 ? 1 : 0; } } }
    else if (b.mode === AIM) { if (b.t <= 0) { go(SWEEP, 400); api.emit(w, 'swoop', b.x, b.y); } }
    else if (b.mode === SWEEP) { const v = 3.9+n*.35, y = (FLOOR-1)*T-2; b.x += -b.side*v; b.y += Math.max(-1, Math.min(6, (y-b.y)*.16));
      if (w.time === THEN) PILLARS.forEach((c, i) => { if (b.mode === SWEEP && b.bells[i] === 0 && b.y > TOPS*T && Math.abs(b.x-(c+1)*T) < 26) { b.bells[i] = 1; b.pillar = i; w.open |= 1 << i; go(DAZE, 270-n*20); api.emit(w, 'shatter', (c+1)*T, 11*T); api.emit(w, 'crash', (c+1)*T, 11*T); } });
      if (b.mode === SWEEP && (b.x < 20 || b.x > WIDE*T-20)) { b.side = -b.side; if (b.again) { b.again = 0; go(AIM, 40); b.y = PERCH+60; } else go(WAIT, 80-n*12); } }
    else if (b.mode === DAZE) { b.y += ((FLOOR-1)*T+2-b.y)*.2; if (b.t <= 0) { const i = b.pillar; b.bells[i] = 0; b.pillar = -1; w.regrow = 1; go(WAIT, 70); } }
    else if (b.mode === DROPAIM) { const k = b.t > 22 ? .14 : 0; b.x += (cx-b.x)*k; b.y += (2.4*T-b.y)*.14; if (b.t <= 0) go(DROP, 200); }
    else if (b.mode === DROP) { b.y += 6.2; if (b.y > (FLOOR-1)*T-2) { b.y = (FLOOR-1)*T-2; api.emit(w, 'thump', b.x, FLOOR*T, 6); if (w.time === THEN) for (const s of [-1,1]) w.shots.push({ x:b.x+s*14, y:FLOOR*T-6, vx:s*2.1, vy:0, t:70, when:THEN }); b.side = b.x > 15*T ? 1 : -1; go(WAIT, 95); } }
    else if (b.mode === FAN) { if (b.t === 14) { const a = Math.atan2(cy-b.y, cx-b.x); for (const d of [-.3,0,.3]) w.shots.push({ x:b.x, y:b.y+6, vx:Math.cos(a+d)*2.3, vy:Math.sin(a+d)*2.3, t:260, when:THEN }); api.emit(w, 'spit', b.x, b.y); } if (b.t <= 0) go(AIM, 50); }
    else if (b.mode === SING) { b.x += (15*T-b.x)*.03; b.y += (5*T-b.y)*.03; w.shots.length = 0; if (b.t <= 0) { w.done = true; api.emit(w, 'exit', b.x, b.y); } return; }
    void dx;
  }
  // pillars that grew back need room: they wait until nobody stands inside
  if (w.regrow) { for (let i = 0; i < 3; i++) if (b.bells[i] === 0 && (w.open >> i & 1)) { const c = PILLARS[i]*T; if (cx < c-10 || cx > c+42 || w.time === NOW) { if (!(w.time === NOW)) { w.open &= ~(1<<i); w.regrow = 0; api.emit(w, 'freeze', c+16, 11*T); } } } }
  // Now is calm, but not for ever: cold falls on anyone who waits there
  if (b.on && b.mode !== DAZE && b.mode !== SING) { if (w.time === NOW) { if (++b.cold > 170 && b.cold % 55 === 0) { w.shots.push({ x:cx+p.vx*20, y:8, vx:0, vy:1.4, g:.05, t:200, when:NOW }); api.emit(w, 'creak', cx, 10); } } else b.cold = Math.max(0, b.cold-3); }
  if (w.time === THEN && b.on && b.mode !== DAZE && b.mode !== WAIT && p.inv <= 0 && !w.sp && Math.abs(cx-b.x) < 20 && Math.abs(cy-b.y+3) < 21) api.hurt(w);
  function go(m, t) { b.mode = m; b.t = t; }
}
export function bossStrike(w, api) {
  const b = w.boss; if (w.time !== NOW) return;
  PILLARS.forEach((c, i) => { if (b.bells[i] === 1 && api.reach((c+1)*T, 10*T+8, 10)) { b.bells[i] = 2; b.pillar = -1; api.reward(w, (c+1)*T, 10*T+8); api.emit(w, 'bell', (c+1)*T, 10*T+8, rung(b)); if (rung(b) === 3) { b.mode = SING; b.t = 260; w.shots.length = 0; api.emit(w, 'won', b.x, b.y); } else { b.mode = RISE; b.mode = WAIT; b.t = 120; b.side = -b.side; b.turns = 0; } } });
}
