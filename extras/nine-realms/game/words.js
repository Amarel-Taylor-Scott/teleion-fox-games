// The words of Nine Realms and the little stages for them.
import { makeFox } from '../engine/fox.js'; import { glow } from '../engine/gfx.js'; import { HUE } from './art.js';
const st = (area, map, x) => ({ id:'0-0', area, name:'', film:true, w:32, h:17, swim:true, has:[], map, ...x });
const home = st('home', 'start 9 12\nb # 0 13 32 4\nb # 0 12 5 1\nb # 24 11 8 2\nnest 15 12'), night = st('hub', 'start 9 12\nb # 0 13 32 4\nb # 12 11 8 2'), top = st('last', 'start 9 12\nb # 0 13 32 4\nb # 10 11 12 2\nb # 13 9 6 2');
const lark = makeFox('lark'), pip = makeFox('pipkin', .55), rowan = makeFox('rowan');
const lamp = (g, on, t) => { const x = 16*16, y = 9*16; g.fillStyle = '#201c3c'; g.fillRect(x-12, y-6, 24, 6); g.fillRect(x-3, y-26, 6, 20); g.fillRect(x-10, y-30, 20, 4); g.fillRect(x-12, y-54, 24, 3); g.fillRect(x-8, y-58, 16, 4); g.fillStyle = on ? '#ffe9a0' : '#2e2a4c'; g.fillRect(x-8, y-50, 16, 19); if (on) { Object.values(HUE).slice(0, 9).forEach((c, i) => { const a = i/9*6.28+t*.006; g.fillStyle = c; for (let r = 24; r < 70+Math.sin(t*.05+i)*8; r += 3) { g.globalAlpha = 1-r/84; g.fillRect(Math.round(x+Math.cos(a)*r), Math.round(y-40+Math.sin(a)*r), 3, 3); } }); g.globalAlpha = .5; g.drawImage(glow(120, '#ffd070'), x-120, y-160); g.globalAlpha = 1; g.fillStyle = '#fff'; g.fillRect(x-4, y-46, 8, 12); } };
export const stage = {
  family(g, w, t) { lark.draw(g, 13*16, 13*16, 1, 'sit', 0, t); pip.draw(g, 16*16, 13*16-4, -1, t%200 < 150 ? 'sit' : 'idle', 0, t); rowan.draw(g, 19*16, 13*16, -1, 'sit', 0, t+50); },
  dark(g, w, t) { lamp(g, 0, t); rowan.draw(g, 9*16, 13*16, 1, 'sit', 0, t); },
  go(g, w, t) { const x = 9*16+Math.min(300, w.t*1.1); rowan.draw(g, x, 13*16-(x > 11.6*16 && x < 20.3*16 ? 32 : 0), 1, 'run', x/40, t); },
  lit(g, w, t) { lamp(g, 1, t); rowan.draw(g, 11.6*16, 11*16, 1, 'sit', 0, t); lark.draw(g, 20.4*16, 11*16, -1, 'sit', 0, t); pip.draw(g, 18.6*16, 11*16, -1, 'idle', 0, t); },
  asleep(g, w, t) { lark.draw(g, 13*16, 13*16, 1, 'sleep', 0, t); rowan.draw(g, 18*16, 13*16, -1, 'sleep', 0, t+40); pip.draw(g, 15.6*16, 13*16-4, 1, t%300 < 240 ? 'sit' : 'howl', 0, t); },
};
const areas = { hub:'Home', valley:'Fox Valley', river:'Still River', ember:'Emberwood', marsh:'Firefly Marsh', cave:'Crystal Caverns', wild:'Wildlands', frost:'Frostspine', canopy:'Sunbeam Canopy', home:'Home Valley', last:'The High Shrine' }, ORDER = Object.keys(areas).slice(1, 10), feathers = s => [...Array(9).keys()].filter(k => s.kits>>k&1).length, tails = s => ORDER.filter(r => s.flags?.[r]).length;
export const words = {
  areas, home:'hub', homeName:'Back to the Hollow', found:'feather found', hidden:'feather here',
  title:st('last', 'start 14 10\nb # 0 13 32 4\nb # 11 11 9 2\nb # 25 11 7 2'),
  keys:{ key:{ howl:'V', cloud:'V', whistle:'G' }, pad:{ howl:'Y', cloud:'Y', whistle:'RB' }, touch:{ howl:'CLOUD', cloud:'CLOUD', whistle:'CALL' } },
  shown:(w, b) => b === 'howl' ? !!w.has.cloud : b === 'spirit' ? false : !!w.has[b],
  gifts:{ tail:'A tail of light. It is warm, and it weighs nothing.' },
  kit:(i, save) => { const n = feathers(save); return n === 9 ? 'The ninth feather. Somebody big must be missing them.' : `A gold feather. That makes ${n} of 9.`; },
  opening:[ { level:home, actors:'family', song:'home', say:'It was Pipkin\'s first dark night, and the lamp on the mountain was low.' }, { level:top, actors:'dark', song:'hub', say:'"Sun seeds are not enough for a night like this," said Rowan. "It needs nine lights, one from every land."' }, { level:night, actors:'go', say:'"All nine?" said Lark. "Then you had better start with the near ones."' } ],
  ending:[ { level:top, actors:'dark', song:'last', say:'He was very tired, and he had nine tails, and none of them were his.' }, { level:top, actors:'lit', sound:['won'], say:'He let them go. They knew where they belonged.' }, { level:home, white:true, actors:'asleep', song:'home', say:'In the morning everybody slept but Pipkin, who had seen the light, and had questions.' } ],
  stats:s => { const m = Math.floor(s.frames/3600), n = feathers(s); return `The round took ${m} minutes. You found ${n} of 9 gold feathers.${n < 9 ? ' The others are still out there. Look under Rooms.' : ''}`; },
  leave(L, to) { if (L.id === 'last-1') return 'end'; if (L.id === 'hub' || to === 'hub') return to; const [r, n] = L.id.split('-'); return `${r}-${+n+1}`; },
  arrive(L, save) { save.been ||= {}; save.been[L.id] = 1; }, open:(l, i, s) => l.id === 'hub' || !!s.been?.[l.id],
  moves:[['', 'Walk', 'Arrow keys, or A and D', 'Stick'], ['', 'Go through an arch', 'Up or W', 'Up'], ['', 'Jump', 'Space, Z or K. Hold to jump higher.', '{jump}. Hold to jump higher.'], ['', 'Glide', 'Jump again in the air and hold', '{jump} again in the air and hold'], ['strike', 'Tail', 'X or J. For drums, levers, mirrors and fire.', '{strike}. For drums, levers, mirrors and fire.'], ['dash', 'Pounce', 'C, L or Shift. With Down in the air: dive.', '{dash}. With down in the air: dive.'], ['call', 'Whistle for the fireflies', 'G, O or R. Again: they stay.', '{whistle}. Again: they stay.'], ['cloud', 'Call a cloud', 'V, I or Q in the air', '{cloud} in the air'], ['', 'Pause', 'Esc or P', 'Start, or the mark at the top']],
};
void tails;
const tune = (k, s, e, c, n, t, war) => ({ k, s, e, c, n, t, war }), MAJ = [0,2,4,5,7,9,11], MIN = [0,2,3,5,7,8,10], DOR = [0,2,3,5,7,9,10], LYD = [0,2,4,6,7,9,11], PHR = [0,1,3,5,7,8,10];
export const songs = {
  hub:tune(57, LYD, .32, [0,1,4,0,3,1,4,4], '4 . . 6 . . 7 . 4 . . . 2 . . . 4 . . 6 . . 9 . 8 . . . . . . .'),
  valley:tune(57, MIN, .26, [0,5,2,6,0,5,3,4], '4 . 2 . 0 . 2 . 4 . 5 . 4 . . . 2 . 1 . 2 . 4 . 1 . . . . . . .'),
  river:tune(62, MAJ, .25, [0,3,5,4,0,2,3,4], '0 . 2 4 . 2 . 4 5 . 4 . 2 . . . 2 . 4 5 . 4 . 2 1 . 2 . 4 . . .'),
  ember:tune(50, PHR, .22, [0,1,0,1,5,3,1,4], '0 . 0 3 . 1 . 0 4 . 3 . 1 . . . 0 . 0 3 . 5 . 4 3 . . . 1 . . .', '', 1),
  marsh:tune(52, DOR, .33, [0,0,3,3,5,6,0,0], '0 . . 2 . . 4 . . . 3 . 2 . . . 0 . . 2 . . 6 . . . . . 4 . . .'),
  cave:tune(54, LYD, .3, [0,4,1,5,3,0,1,4], '7 . 9 . . 8 . . 6 . 4 . . . . . 7 . 9 . . 11 . . 8 . . . . . . .'),
  wild:tune(48, DOR, .2, [0,6,0,6,3,6,0,4], '0 . 4 . 4 3 . 2 0 . . . 2 . 3 . 4 . 4 . 7 6 . 4 3 . . . 2 . . .', '', 1),
  frost:tune(55, MIN, .29, [0,2,5,6,3,0,5,4], '4 . . 5 . 4 . 2 7 . . . 4 . . . 5 . . 4 . 2 . 1 2 . . . . . . .'),
  canopy:tune(64, MAJ, .24, [0,4,5,3,0,4,3,4], '4 . 7 . 6 . 4 . 5 . . . 2 . . . 4 . 7 . 9 . 7 . 8 . . . . . . .'),
  home:tune(60, MAJ, .27, [0,3,4,0,5,3,4,0], '2 . 4 . 2 . 0 . 1 . 3 . 1 . . . 2 . 4 . 7 . 5 . 4 . 2 . 0 . . .'),
  last:tune(57, MIN, .21, [0,5,2,6,3,0,3,4], '0 . 2 . 4 . 7 . 6 . . 4 . . 2 . 0 . 2 . 4 . 9 . 8 . . . 7 . . .', '', 1),
};
const V = { valley:'pluck', river:'flute', ember:'reed', marsh:'glass', cave:'glass', wild:'wood', frost:'glass', canopy:'flute', home:'pluck', hub:'glass', last:'flute' };
for (const [k, s] of Object.entries(songs)) { s.t = s.n; s.v = V[k]; }
