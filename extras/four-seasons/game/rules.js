// What makes Four Seasons its own game: the four states of a room, water that rises and falls, and four big scenes.
import { T, K } from '../engine/level.js';
import { F, B, emit, hurt, reward, reach, box, hits, slow, turn, hard, tile } from '../engine/sim.js';
export const P = 0, S = 1, A = 2, W = 3;
const macros = {
  // spring raises it, autumn leaves it, winter turns it to ice, summer drinks it
  river(o, [x, y, w, d, up = 3]) { o.fill(1, '~', x, y-up, w, d+up); o.fill(4, '~', x, y, w, d); o.fill(2, '.', x, y, w, d); o.fill(8, 'i', x, y, w, d); },
  vine(o, [x, y, h]) { o.put(1, x, y, 1, h, (k, p) => { o.over[k][p] |= 8; }); },
  flower(o, [x, y, w]) { o.fill(2, 'o', x, y, w, 1); },
  ledge(o, [x, y, w]) { o.fill(8, 'o', x, y, w, 1); },
};
const N = 3; // hits the beetle needs
export const BEETLE = { REST:0, AIM:1, RUN:2, BUMP:3, STUCK:4, FREE:5, DONE:6 };
const rules = {
  // The flood climbs. In spring it is quick, in summer it is slow, but the vines are only there in spring.
  flood: { init(w) { const f = w.L.flood; w.x = { y:f.from*T, on:0 }; }, back(w) { const f = w.L.flood; w.x.y = Math.min(f.from*T, w.nest.y+11*T); },
    step(w) { const x = w.x, p = w.p, f = w.L.flood; if (!x.on) { if (p.y < f.trig*T) { x.on = 1; emit(w, 'swoop', p.x, p.y); } return; } x.y -= f.v[w.time]*slow(w); if (x.y-p.y > 13*T) x.y -= .5; if (p.y+p.h-6 > x.y) { emit(w, 'splash', p.x+6, x.y); hurt(w, w.nest); } } },
  // The storm comes from the left. In winter it is slowest, in autumn it is quickest, but so are you.
  storm: { init(w) { w.x = { x:-60, on:0 }; }, back(w) { w.x.x = Math.min(w.x.x, w.nest.x-190); },
    step(w) { const x = w.x, p = w.p, f = w.L.storm; if (!x.on) { if (p.x > f.trig*T) { x.on = 1; emit(w, 'swoop', p.x, p.y); } return; } x.x += f.v[w.time]*slow(w); if (p.x-x.x > 300) x.x = p.x-300; if (p.x+6 < x.x) hurt(w, w.nest); } },
  // The copper beetle runs only in summer heat. His back lamp shows when he sticks in spring mud.
  beetle: { init(w) { w.x = { x:23*T, y:13*T, dir:-1, m:0, t:120, n:0, v:0 }; }, back(w) { const b = w.x; if (b.m !== 6) Object.assign(b, { x:23*T, m:0, t:100, dir:-1 }); },
    step(w) { const b = w.x, p = w.p, M = BEETLE, cx = p.x+6; b.t--; b.y += ((b.m === M.STUCK ? 13*T+9 : 13*T)-b.y)*.2;
      if (b.m === M.REST) { b.dir = cx < b.x ? -1 : 1; if (b.t <= 0) { if (w.time === S) { b.m = M.AIM; b.t = w.easy ? 80 : 58-b.n*7; emit(w, 'creak', b.x, b.y-16); } else { b.t = 95; for (const v of [.7, 1.4, 2.1]) w.shots.push({ x:b.x, y:b.y-30, vx:b.dir*v, vy:-3.4, g:.09, t:200, m:15 }); emit(w, 'spit', b.x, b.y-28); } } }
      else if (b.m === M.AIM) { if (b.t <= 0) { b.m = M.RUN; b.v = 0; emit(w, 'dash', b.x, b.y-8, b.dir); } }
      else if (b.m === M.RUN) { b.v = Math.min((3.1+b.n*.45)*(w.easy ? .75 : 1), b.v+.2); b.x += b.dir*b.v; const c = Math.floor(b.x/T); if (w.time === P && w.L.grid[P][13*w.L.w+c] === K['~']) { b.m = M.STUCK; b.t = w.easy ? 330 : 230; emit(w, 'splash', b.x, 13*T); emit(w, 'crash', b.x, 13*T); } else if (b.x < 34 || b.x > w.L.pw-34) { b.x = Math.max(34, Math.min(w.L.pw-34, b.x)); b.m = M.BUMP; b.t = 46; emit(w, 'thump', b.x, 13*T, 6); } }
      else if (b.m === M.BUMP || b.m === M.FREE) { if (b.t <= 0) { b.m = M.REST; b.t = 64-b.n*10; } } else if (b.m === M.STUCK) { if (b.t <= 0) { b.m = M.FREE; b.t = 40; } } else if (b.m === M.DONE) { w.shots.length = 0; if (b.t <= 0) { w.done = true; emit(w, 'exit', b.x, b.y); } return; }
      if (b.m !== M.STUCK && p.inv <= 0 && box(p, b.x-19, b.y-20, 38, 20)) hurt(w); },
    strike(w, at) { const b = w.x; if (!at(b.x, b.y-18, 14)) return; if (b.m === BEETLE.STUCK) { reward(w, b.x, b.y-22); b.n++; emit(w, 'bell', b.x, b.y-22, b.n); if (b.n >= N) { b.m = BEETLE.DONE; b.t = 170; emit(w, 'won', b.x, b.y); } else { b.m = BEETLE.FREE; b.t = 60; } w.p.vx = b.x > w.p.x ? -3 : 3; w.p.vy = -3.4; } else if (b.m !== BEETLE.DONE) { w.p.hitAt = 1; emit(w, 'bump', b.x, b.y-18); w.p.vx = b.x > w.p.x ? -2.4 : 2.4; } } },
  // Old Rime sleeps on the wheel of the year. Four lamps, one for each season. He turns the year himself when he is cross.
  rime: { init(w) { w.x = { t:150, m:0, n:0, lit:[0,0,0,0], to:-1, end:0 }; }, back(w) { w.x.t = 140; w.x.m = 0; w.x.to = -1; },
    step(w) { const b = w.x, p = w.p, L = w.L, n = b.lit.filter(Boolean).length; if (b.end) { w.shots.length = 0; if (--b.end === 0) { w.done = true; emit(w, 'exit', 15*T, 8*T); } return; } if (p.x < 40 && !b.n) return; b.t--;
      if (b.m === 0 && b.t <= 0) { const k = b.n++%3; if (k === 2 && n) { b.m = 3; b.t = w.easy ? 100 : 66; b.to = (w.time+1+(b.n>>1)%3)%4; if (b.to === w.time) b.to = (b.to+1)%4; emit(w, 'seen', 15*T, 6*T); } else { b.m = k === 0 ? 1 : 2; b.t = 62; b.at = p.x+6; emit(w, 'creak', 15*T, 6*T); } }
      else if (b.m === 1 && b.t <= 0) { for (const s of n > 1 ? [-1,1] : [p.x > 15*T ? 1 : -1]) w.shots.push({ x:s < 0 ? L.pw-10 : 10, y:13*T-7, vx:s*(1.5+n*.12)*slow(w), vy:0, t:340, m:w.time === S ? 0 : 15, r:7, ball:1 }); emit(w, 'thump', 15*T, 13*T, 5); b.m = 0; b.t = 120-n*10; }
      else if (b.m === 2 && b.t <= 0) { for (const d of n > 1 ? [-34, 0, 34] : [0]) w.shots.push({ x:b.at+d, y:6, vx:0, vy:.8, g:.05*slow(w), t:200, m:15 }); b.m = 0; b.t = 110-n*10; }
      else if (b.m === 3 && b.t <= 0) { turn(w, b.to, 15*T, 6*T); b.m = 0; b.to = -1; b.t = 120; } } },
};
const things = {
  lamp(w, e, o) { const k = e.a[0]; if (w.s[o]) return; if (w.time === k && (box(w.p, e.x-4, e.y-6, 24, 26))) { w.s[o] = 1; w.x.lit[k] = 1; emit(w, 'gift', e.x+8, e.y+4, 'lamp'); emit(w, 'bell', e.x+8, e.y+4, k+1); if (w.x.lit.every(Boolean)) { w.x.end = 190; emit(w, 'won', e.x, e.y); } } },
};
void F; void B; void hits; void hard; void tile; void reach;
export const G = { id:'four-seasons', turnBack:true, macros, rules, things, phases:[{ id:'spring', letter:'p', name:'Spring' }, { id:'summer', letter:'s', name:'Summer' }, { id:'autumn', letter:'a', name:'Autumn' }, { id:'winter', letter:'w', name:'Winter' }] };
