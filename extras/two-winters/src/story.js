// The words, and the little stages for them.
import { makeFox, owl } from './fox.js';
import { glow } from './gfx.js';
const stage = (area, map, x) => ({ id:'0-0', area, name:'', film:true, w:32, h:17, has:[], map, ...x });
const home = stage('valley', 'start 9 12\nb # 0 13 32 4\nb # 0 12 6 1\nb # 25 11 7 2\nnest 9 12'), hill = stage('frost', 'start 9 12\nb # 0 13 32 4\nb # 13 11 7 2\nb # 26 9 6 4'), top = stage('frost', 'start 3 12\nb # 0 13 32 4\nb # 10 11 12 2\nb # 13 9 6 2');
const lark = makeFox('lark'), a = makeFox('spirit'), b = makeFox('spirit'), rowan = makeFox('rowan');
export const scene = {
  leave:(g, w, t) => { const x = 230+Math.min(230, t0(w)*.8); lark.draw(g, x, 208, 1, x < 459 ? 'walk' : 'idle', x/22, t); },
  hush:(g, w, t) => { owl(g, 16.5*16, 11*16-23, { coat:'calm', s:1.4, look:-.8, open:1 }); rowan.draw(g, 9*16, 13*16, 1, 'sit', 0, t); },
  lamp:(g, w, t) => { const x = 16*16, y = 9*16; g.fillStyle = '#1a3860'; g.fillRect(x-12, y-6, 24, 6); g.fillRect(x-3, y-26, 6, 20); g.fillRect(x-10, y-30, 20, 4); g.fillRect(x-12, y-54, 24, 3); g.fillRect(x-8, y-58, 16, 4); g.fillStyle = '#ffe9a0'; g.fillRect(x-8, y-50, 16, 19); g.fillStyle = '#ffffff'; g.fillRect(x-4, y-46, 8, 12); g.fillStyle = '#1a3860'; g.fillRect(x-10, y-51, 2, 21); g.fillRect(x+8, y-51, 2, 21); g.globalCompositeOperation = 'lighter'; for (const r of [120, 70, 36]) { g.globalAlpha = .3+.05*Math.sin(t*.06); g.drawImage(glow(r, '#ffd070'), x-r, y-41-r); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; a.draw(g, x-58, 11*16, 1, 'sit', 0, t); b.draw(g, x+58, 11*16, -1, 'sit', 0, t+40); },
  bed:(g, w, t) => { rowan.draw(g, 9.5*16, 13*16, 1, 'sit', 0, t); bluebell(g, 13*16, 13*16); },
  sleep:(g, w, t) => { rowan.draw(g, 9.5*16, 13*16-2, 1, 'sleep', 0, t); if (t%90 < 60) { g.fillStyle = '#fff'; const q = t%90; g.globalAlpha = 1-q/60; g.fillRect(10.6*16+q*.2, 12*16-q*.4, 3, 1); g.fillRect(10.6*16+q*.2+1, 12*16-q*.4+1, 1, 1); g.fillRect(10.6*16+q*.2, 12*16-q*.4+2, 3, 1); g.globalAlpha = 1; } },
};
const t0 = w => w.t;
function bluebell(g, x, y) { g.drawImage(glow(22, '#8fa8ff'), x-22, y-32); g.fillStyle = '#4a8444'; g.fillRect(x, y-15, 1, 15); g.fillRect(x+1, y-16, 4, 1); g.fillStyle = '#5a6cf0'; g.fillRect(x+4, y-16, 5, 5); g.fillRect(x+3, y-12, 7, 2); g.fillStyle = '#a8b8ff'; g.fillRect(x+4, y-16, 2, 5); }
export const STORY = {
  title:stage('valley', 'start 14 10\nb # 0 13 32 4\nb # 11 11 9 2\nriver 24 15 6 2\nb . 24 13 6 2\nchime 18 10'),
  kits:['Pip! The bravest kit in the valley, by Pip\'s own count.', 'Honey. Sweet, sticky, and very pleased to be found.', 'Fernlet. Quiet, with a leaf for every day of the week.', 'Bramble. Nobody knows whose kit Bramble is. Everybody feeds Bramble.', 'Ripple. Loves water. Hates baths.', 'Star. White as the first snow, so nobody had seen her.'],
  opening:[ { level:home, actors:'leave', say:'The lamp on the mountain had gone out. Lark went up to see why.', song:'valley' }, { level:home, actors:'sleep', say:'Rowan stayed to watch the house. It got late. He fell asleep.' }, { level:home, time:1, actors:'sleep', sound:['time', 1], say:'In his dream the valley had two winters. One was still to come. One was a hundred years old.' } ],
  ending:[ { level:hill, time:1, actors:'hush', say:'"I kept the bells," said Hush. "When the old lamp on the mountain went out, every sound made me sad."', song:'frost' }, { level:hill, time:1, actors:'hush', say:'"Who lit the first lamp?" asked Rowan. "I will show you," said Hush. "It was a winter like yours."' }, { level:top, time:1, actors:'lamp', sound:['won'], say:'There were two of them. They took their time.' }, { level:hill, time:0, actors:'hush', say:'"And where is Lark?" But a dream does not tell you everything.' }, { level:home, white:true, actors:'bed', sound:['time', 0], song:'valley', say:'Rowan woke. The place beside him was cold. A bluebell lay on it. That was their sign.' } ],
};
