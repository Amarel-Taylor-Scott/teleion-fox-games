// Turns a level's plain text map into two tile grids (now, then) and a list of things.
export const T = 16;
export const K = { '.':0, '#':1, 'o':2, 'x':3, '~':4, 'i':5, 'w':7, 'r':8, '%':9 };
export const GRASS = 1, AIR = 2, HUSH = 4;
export const NOW = 0, THEN = 1, BOTH = 2;
const WHEN = { n:NOW, t:THEN, b:BOTH };
const OVER = { g:GRASS, u:AIR, h:HUSH };
export const GROUP = 32; // tile codes from 32 up are groups that can open: doors and thin crust

export function compile(def) {
  const { w, h } = def, grid = [new Uint8Array(w*h), new Uint8Array(w*h)], over = [new Uint8Array(w*h), new Uint8Array(w*h)];
  const things = [], groups = [], ids = {}, route = [];
  const put = (when, x, y, ww, hh, f) => {
    for (let k = 0; k < 2; k++) if (when === BOTH || when === k)
      for (let j = Math.max(0,y); j < Math.min(h,y+hh); j++) for (let i = Math.max(0,x); i < Math.min(w,x+ww); i++) f(k, j*w+i);
  };
  const group = (kind, id, when, x, y, ww, hh) => {
    const n = groups.length; if (n > 29) throw new Error('too many groups in ' + def.id);
    groups.push({ kind, id, when, x, y, w:ww, h:hh }); if (id) ids[id] = n;
    put(when, x, y, ww, hh, (k, c) => { grid[k][c] = GROUP + n; });
    return n;
  };
  for (const raw of def.map.split('\n')) {
    const line = raw.split('//')[0].trim(); if (!line) continue;
    const a = line.split(/\s+/), num = a.map(v => isNaN(v) ? v : +v), [c] = a;
    if (c in WHEN && a[1].length === 1) {
      const [, kind, x, y, ww, hh] = num, when = WHEN[c];
      if (kind === 'c') group('crust', null, when, x, y, ww, hh);
      else if (kind in OVER) put(when, x, y, ww, hh, (k, p) => { over[k][p] |= OVER[kind]; });
      else if (kind in K) put(when, x, y, ww, hh, (k, p) => { grid[k][p] = K[kind]; });
      else throw new Error(def.id + ': unknown tile ' + line);
    } else if (c === 'river') { // water now, ice then
      const [, x, y, ww, hh] = num; put(NOW, x, y, ww, hh, (k, p) => { grid[k][p] = K['~']; }); put(THEN, x, y, ww, hh, (k, p) => { grid[k][p] = K.i; });
    } else if (c === 'door') { const [, id, x, y, ww, hh] = num; group('door', id, BOTH, x, y, ww, hh);
    } else if (c === 'pillar') { const [, x, y, ww, hh] = num; group('pillar', null, THEN, x, y, ww, hh);
    } else if (c === 'go') { route.push({ k:'go', x:num[1]*T+8, y:num[2]*T+16, time:a[3] === undefined || a[3] === '-' ? -1 : WHEN[a[3]], r:num[4] || 20 });
    } else if (c === 'do') { route.push({ k:a[1], x:num[2]*T+8, y:num[3]*T+8 });
    } else { // kind [when] x y ...rest
      let i = 1, when = BOTH; if (a[1] in WHEN) { when = WHEN[a[1]]; i = 2; }
      if (isNaN(num[i]) || isNaN(num[i+1])) throw new Error(def.id + ': bad line ' + line);
      things.push({ k:c, when, x:num[i]*T, y:num[i+1]*T, a:num.slice(i+2) });
    }
  }
  things.forEach((e, i) => { e.i = i; if (e.k === 'btn' || e.k === 'hole') { e.g = ids[e.a[0]]; if (e.g === undefined) throw new Error(def.id + ': no door ' + e.a[0]); } });
  const start = things.find(e => e.k === 'start') || { x:2*T, y:12*T };
  return { ...def, grid, over, things, groups, route, start, pw:w*T, ph:h*T };
}
