// Two small players for the two rooms that are fights. They look at poses, like a person would.
import { step, B } from '../engine/sim.js'; import { T } from '../engine/level.js'; import { BEETLE as M } from './rules.js';
const loop = (w, f, n = 60*150) => { const tape = []; while (!w.done && tape.length < n) { const k = f(tape.length); step(w, k); tape.push(k); } return { tape, fail:w.done ? undefined : { k:'boss', x:0, y:0 }, at:[JSON.stringify(w.x)] }; };
export const bots = {
  '2-6': w => { let hop = 0; return loop(w, i => { const b = w.x, p = w.p, x = p.x+6; let k = 0; const to = (g, d = 6) => Math.abs(g-x) < d ? 0 : g > x ? B.R : B.L, turnTo = s => w.time === s || w.howlWait ? 0 : i%3 ? 0 : (s === 0 ? (w.time === 1 ? B.SPIRIT : B.HOWL) : (w.time === 0 ? B.HOWL : B.SPIRIT));
    if (b.m === M.DONE) return 0; if (b.m === M.STUCK) { k = to(b.x+(x < b.x ? -20 : 20), 5); if (!k) { k = (b.x > x ? B.R : B.L); if (p.dir > 0 === b.x > x) k = p.strikeWait ? 0 : B.STRIKE; } if (p.wet && !(w.t%20 > 12)) k |= B.JUMP; return k; }
    if (b.m === M.RUN) { const c = b.x/T, near = (c > 7.6 && c < 12.4) || (c > 17.6 && c < 22.4), lead = b.x+b.dir*b.v*2; const q = lead/T; if ((q > 8.4 && q < 11.8 || q > 18.4 && q < 21.8) && w.time === 1 && !w.howlWait) return B.SPIRIT; void near; if (hop <= 0 && Math.abs(b.x-x) < 74 && (b.x-x)*b.dir < 0) hop = 30; }
    else { k = turnTo(1); if (!k) k = to(15*T); if (Math.abs(b.x-x) < 60 && b.m !== M.AIM) k = b.x > x ? B.L : B.R; for (const q of w.shots) if (Math.hypot(q.x-x, q.y-p.y-10) < 42 && !p.strikeWait) k |= B.STRIKE; }
    if (hop > 0) { hop--; k |= B.JUMP; if (hop > 4) k |= b.dir > 0 ? B.L : B.R; } return k; }); },
  '4-6': w => { const plan = [[0, 5], [1, 14], [2, 20], [3, 28]]; let press = 0; return loop(w, i => { const b = w.x, p = w.p, x = p.x+6, fy = p.y+p.h; if (b.end) return 0; const [s, c] = plan.find(([q]) => !b.lit[q]); let k = 0; const to = (g, d = 4) => Math.abs(g-x) < d ? 0 : g > x ? B.R : B.L; press = press ? press-1 : 0; const jump = () => { if (p.ground && !(w.prev&B.JUMP)) press = 26; };
    if (w.time !== s && !w.howlWait) return i%2 ? B.HOWL : 0;
    if (s === 0) { k = to(5*T+8, 3); if (!k || p.climb) k |= B.U; }
    else if (s === 1) { const st = fy < 8*T-2+T ? 2 : fy < 11*T ? 1 : 0; k = to([8*T-2, 12*T+4, 14*T+8][st]+(st ? 0 : 0), 4); if (st === 0 && Math.abs(8*T-2-x) < 8 && !p.vy) jump(); if (st === 1 && x > 11*T) jump(); if (st === 2) jump(); if (press && st === 0) k = B.R; if (press && st === 1) k = B.R; }
    else if (s === 2) { k = to(20*T+8, 4); if (p.ground && Math.abs(20*T+8-x) < 12) jump(); if (!p.ground) { k |= w.t%46 > 3 && p.vy > -1 || press ? B.JUMP : 0; } }
    else { const st = fy < 8*T-1+T ? 2 : fy < 11*T ? 1 : 0; k = to([23*T, 26*T+4, 28*T+8][st], 4); if (st === 0 && Math.abs(23*T-x) < 8) jump(); if (st === 1 && x > 25*T+8) jump(); if (st === 2) jump(); if (press && st < 2) k = B.R; }
    if (press) k |= B.JUMP; for (const q of w.shots) if ((q.m>>w.time&1) && Math.hypot(q.x-x, q.y-p.y-10) < 44 && !p.strikeWait) k |= B.STRIKE; return k; }); },
};
