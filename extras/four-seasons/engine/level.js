// Turns a room's plain text map into tile grids, one for each state of the world, and a list of things.
// A game says which states there are: for example p, s, a, w for the seasons. One letter or several may stand before a line. No letter means all.
export const T = 16;
export const K = { '.':0, '#':1, 'o':2, 'x':3, '~':4, 'i':5, 'w':7, 'r':8, '%':9 };
export const GRASS = 1, AIR = 2, HUSH = 4, VINE = 8, WINDR = 16, WINDL = 32, ZONE = 64;
const OVER = { g:GRASS, u:AIR, h:HUSH, v:VINE, '>':WINDR, '<':WINDL, z:ZONE };
export const GROUP = 32; // tile codes from 32 up are groups that can open: doors, thin crust and whatever a game adds
export const S = 6; // numbers kept for each thing while playing

export function compile(def, G) {
  const { w, h } = def, N = G.phases.length, ALL = (1<<N)-1, letters = G.phases.map(p => p.letter).join('');
  const grid = G.phases.map(() => new Uint8Array(w*h)), over = G.phases.map(() => new Uint8Array(w*h)), things = [], groups = [], ids = {}, route = [];
  const mask = s => { if (typeof s !== 'string' || !s) return 0; if (s === 'b') return ALL; let m = 0; for (const c of s) { const i = letters.indexOf(c); if (i < 0) return 0; m |= 1<<i; } return m; };
  const put = (m, x, y, ww, hh, f) => { for (let k = 0; k < N; k++) if (m>>k&1) for (let j = Math.max(0, y); j < Math.min(h, y+hh); j++) for (let i = Math.max(0, x); i < Math.min(w, x+ww); i++) f(k, j*w+i); };
  const fill = (m, kind, x, y, ww, hh) => put(m, x, y, ww, hh, (k, p) => { grid[k][p] = K[kind]; });
  const group = (kind, id, m, x, y, ww, hh, a = []) => { const n = groups.length; if (n > 29) throw new Error('too many groups in '+def.id); groups.push({ kind, id, m, x, y, w:ww, h:hh, a }); if (id) ids[id] = n; put(m, x, y, ww, hh, (k, c) => { grid[k][c] = GROUP+n; }); return n; };
  const api = { grid, fill, group, mask, ALL, things, put, over };
  for (const raw of def.map.split('\n')) {
    const line = raw.split('//')[0].trim(); if (!line) continue;
    const a = line.split(/\s+/), num = a.map(v => isNaN(v) ? v : +v), c = a[0], m0 = mask(c);
    if (m0 && a[1].length === 1 && isNaN(a[1])) { const [, kind, x, y, ww, hh] = num;
      if (!(hh > 0)) throw new Error(def.id+': bad tile '+line);
      if (kind === 'c') group('crust', null, m0, x, y, ww, hh); else if (kind in OVER) put(m0, x, y, ww, hh, (k, p) => { over[k][p] |= OVER[kind]; }); else if (kind in K) fill(m0, kind, x, y, ww, hh); else throw new Error(def.id+': unknown tile '+line);
    } else if (G.macros?.[c]) G.macros[c](api, num.slice(1), def);
    else if (c === 'door') { const [, id, x, y, ww, hh] = num; group('door', id, ALL, x, y, ww, hh); }
    else if (c === 'go') route.push({ k:'go', x:num[1]*T+8, y:num[2]*T+16, m:a[3] && a[3] !== '-' ? mask(a[3]) : 0, r:num[4] || 20 });
    else if (c === 'do') route.push({ k:a[1], x:num[2]*T+8, y:num[3]*T+8, m:a[4] ? mask(a[4]) : 0, a:num.slice(4) });
    else { let i = 1, m = ALL; if (isNaN(a[1]) && mask(a[1])) { m = mask(a[1]); i = 2; }
      if (isNaN(num[i]) || isNaN(num[i+1])) throw new Error(def.id+': bad line '+line); things.push({ k:c, m, x:num[i]*T, y:num[i+1]*T, a:num.slice(i+2) }); }
  }
  things.forEach((e, i) => { e.i = i; e.o = i*S; if (e.k === 'prism' || e.k === 'plate') e.g = ids[e.a[0]]; if (e.k === 'stone') e.a[1] = letters.indexOf(e.a[0]); for (const v of e.a) if (typeof v === 'string' && v in ids) e.g = ids[v]; });
  const start = things.find(e => e.k === 'start') || { x:2*T, y:12*T };
  return { ...def, G, N, grid, over, things, groups, ids, route, start, pw:w*T, ph:h*T, begin:def.begin ? letters.indexOf(def.begin) : 0, owned:def.owned ? mask(def.owned) : ALL };
}
