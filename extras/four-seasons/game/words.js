// The words of Four Seasons and the little stages for them. Lark tells it to Pipkin, who should be asleep.
import { makeFox } from '../engine/fox.js';
import { sign } from './art.js';
const st = (area, map, x) => ({ id:'0-0', area, name:'', film:true, w:32, h:17, begin:'p', owned:'psaw', swim:true, has:[], map, ...x });
const home = st('hill', 'start 9 12\nb # 0 13 32 4\nb # 0 12 5 1\nb # 24 11 8 2\nnest 15 12'), top = st('wheel', 'start 9 12\nb # 0 13 32 4\nb # 12 11 8 2');
const lark = makeFox('lark'), pip = makeFox('pipkin', .6), rowan = makeFox('rowan');
export const stage = {
  bed(g, w, t) { lark.draw(g, 14*16-6, 13*16, 1, 'sit', 0, t); pip.draw(g, 16*16, 13*16-4, -1, t%400 < 330 ? 'sit' : 'idle', 0, t); },
  asleep(g, w, t) { lark.draw(g, 13*16-4, 13*16, 1, 'sleep', 0, t); pip.draw(g, 15.5*16, 13*16-4, 1, 'sleep', 0, t+30); rowan.draw(g, 18.4*16, 13*16, -1, 'sit', 0, t); },
  wheel(g, w, t) { const x = 16*16, y = 11*16-46; for (let i = 0; i < 4; i++) { const a = i*1.571-1.571+t*.012; g.fillStyle = '#5a4058'; for (let r = 4; r < 34; r++) g.fillRect(Math.round(x+Math.cos(a)*r)-1, Math.round(y+Math.sin(a)*r)-1, 3, 3); sign(g, x+Math.cos(a)*38, y+Math.sin(a)*38, i, null, 2); } lark.draw(g, 9*16, 13*16, 1, 'sit', 0, t); },
};
export const words = {
  title:st('hill', 'start 14 10\nb # 0 13 32 4\nb # 11 11 9 2\nriver 24 14 6 2 1\nb # 24 16 6 1\nb . 24 13 6 1\nvine 22 4 8\nflower 3 9 3'),
  areas:{ hill:'Cherry Hill', river:'The Low Meadow', heights:'The Windy Heights', wheel:'The Year Wheel' },
  keys:{ key:{ howl:'V', spirit:'B' }, pad:{ howl:'Y', spirit:'LB' }, touch:{ howl:'NEXT', spirit:'BACK' } },
  shown:(w, b) => b === 'call' ? false : b === 'howl' || b === 'spirit' ? w.owned&(w.owned-1) : !!w.has[b],
  gifts:{ summer:'Now she could open summer whenever she liked, and close it again.', autumn:'The door to autumn. It was already half open, and there were leaves on the mat.', winter:'The door to winter. Now the year was whole.', glide:'Hold jump in the air, and the tail opens like a leaf.' },
  kit:(i, save) => { const n = [...Array(12).keys()].filter(k => save.kits>>k&1).length; return n === 12 ? 'The twelfth acorn. One for each month.' : `An acorn, saved for later. That makes ${n} of 12.`; }, found:'acorn found', hidden:'acorn here',
  opening:[ { level:home, actors:'bed', song:'hill', say:'"Tell me about the year," said Pipkin. "All of it."' }, { level:home, time:2, actors:'bed', say:'"All of it?" said Lark. "Then you must keep still. It is a long way round."' }, { level:top, time:3, actors:'wheel', sound:['time', 1], say:'"Once the year stopped. It had four doors, and somebody had shut them."' } ],
  ending:[ { level:top, time:0, actors:'wheel', song:'hill', sound:['won'], say:'The wheel moved. First a little. Then as if it had never done anything else.' }, { level:top, time:2, actors:'wheel', say:'"And the bear?" "Went back to sleep," said Lark. "It was the lamps he wanted. Everybody sleeps better with a light on."' }, { level:home, time:0, actors:'asleep', say:'Pipkin did not answer. Somewhere between autumn and winter, Pipkin had gone to sleep.' } ],
  stats:s => { const n = [...Array(12).keys()].filter(k => s.kits>>k&1).length, m = Math.floor(s.frames/3600), q = Math.floor(s.frames/60)%60; return `The story took ${m} minutes and ${q} seconds. You saved ${n} of 12 acorns.${n < 12 ? ' The rest are still out there. Look under Rooms.' : ''}`; },
  leave:L => L.id === '4-6' ? 'end' : undefined,
  moves:[['', 'Walk', 'Arrow keys, or A and D', 'Stick'], ['', 'Jump', 'Space, Z or K. Hold to jump higher.', '{jump}. Hold to jump higher.'], ['', 'Climb, swim down', 'Up on a vine, Down in the water', 'Up on a vine, down in the water'], ['', 'Hide', 'Down or S, in long grass', 'Down, in long grass'], ['strike', 'Tail', 'X or J. A hit in the air gives you one more jump.', '{strike}. A hit in the air gives you one more jump.'], ['dash', 'Pounce', 'C, L or Shift', '{dash}'], ['glide', 'Glide', 'Jump again in the air and hold', '{jump} again in the air and hold'], ['howl', 'Turn the year', 'V, I or Q: on. B, F, E or U: back.', '{howl}: on. {spirit}: back.'], ['', 'Pause', 'Esc or P', 'Start, or the mark at the top']],
};
export const songs = {
  hill:{ k:60, s:[0,2,4,5,7,9,11], e:.26, c:[0,3,4,0,5,3,4,0], n:'4 . 2 . 0 . 2 . 4 4 5 . 4 . . . 2 . 1 . 2 . 4 . 1 . . . . . . .', t:'7 . . 9 . . 7 . 4 . . . 5 . . . 9 . . 7 . . 5 . 4 . . . . . . .' },
  river:{ k:57, s:[0,2,4,6,7,9,11], e:.28, c:[0,1,4,0,3,1,4,4], n:'0 2 4 . 6 . 4 . 2 . . . 4 . . . 0 2 4 . 7 . 6 . 4 . . . . . . .', t:'7 . 9 . 11 . 9 . 6 . . . . . . . 7 . 9 . 8 . 6 . 4 . . . . . . .' },
  heights:{ k:55, s:[0,2,3,5,7,9,10], e:.24, c:[0,6,3,0,5,6,3,4], n:'4 . . 5 4 . 2 . 0 . . . . . . . 4 . . 5 7 . 6 . 4 . . . . . . .', t:'7 . 6 . 4 . . . 9 . 7 . . . . . 11 . 9 . 7 . 6 . 7 . . . . . . .' },
  wheel:{ k:53, s:[0,2,4,6,7,9,11], e:.31, c:[0,4,5,2,3,0,3,4], n:'7 . . . 4 . . . 2 . 4 . 0 . . . 7 . . . 9 . . . 6 . . . . . . .', t:'11 . . 9 . . 7 . . . . . 9 . 8 . 7 . . . . . 4 . 6 . . . . . . .' },
  fight:{ war:1, k:52, s:[0,2,3,5,7,8,10], e:.19, c:[0,0,5,6,0,0,3,4], n:'0 . 0 2 . 3 . 2 0 . . . 4 . 3 . 0 . 0 2 . 3 . 5 4 . . . 2 . 1 .', t:'7 . . 4 . . 7 . 8 . 7 . . . 4 . 7 . . 9 . . 7 . 11 . . . . . . .' },
};
