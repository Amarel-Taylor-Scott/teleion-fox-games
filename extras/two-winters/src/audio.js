// All sound is made here. Two music layers share one clock: a warm one for now, a glass one for then.
let ac, out, wet, busN, busT, busB, sfx, timer, next = 0, beat = 0, song = null, time = 0, on = true, noiseBuf;
const N = m => 440*2**((m-69)/12);
const SONGS = { // key, scale, tempo of an eighth note, chords as scale steps, two tunes
  valley:{ k:57, s:[0,2,3,5,7,8,10], e:.29, c:[0,5,2,6,0,5,3,4], n:'4.2.0.2. 4.5.4... 2.1.2.4. 1.......', t:'7...9... 11..9... 9...6... 8.......' },
  river:{ k:62, s:[0,2,4,5,7,9,11], e:.25, c:[0,3,5,4,0,2,3,4], n:'0.24.2.4 5.4.2... 2.45.4.2 1.2.4...', t:'9.7...4. 7...5... 11..9.7. 8.......' },
  marsh:{ k:52, s:[0,2,3,5,7,9,10], e:.33, c:[0,0,3,3,5,6,0,0], n:'0..2..4. ..3.2... 0..2..6. ....4...', t:'11...... 9...7... 10...... 8...4...' },
  frost:{ k:55, s:[0,2,3,5,7,8,10], e:.27, c:[0,2,5,6,3,0,5,4], n:'4..5.4.2 7...4... 5..4.2.1 2.......', t:'11.9.11. 14..11.. 12.11.9. 8.......' },
  hush:{ k:50, s:[0,1,3,5,7,8,10], e:.2, c:[0,0,5,5,3,3,6,4], n:'0.0.3.0. 0.0.4.2. 0.0.3.0. 5.4.2.1.', t:'7..8..7. ....4... 7..8..10 ....8...' },
};
for (const s of Object.values(SONGS)) for (const v of ['n','t']) { const o = [], q = s[v].replace(/ /g, ''); for (let i = 0; i < q.length; i++) { if (q[i] === '.') { o.push(null); continue; } if (q[i] === '1' && v === 't' && /\d/.test(q[i+1] || '')) { o.push(+(q[i]+q[i+1])); i++; if (o.length < 32) o.push(null); continue; } o.push(+q[i]); } s[v] = o.slice(0, 32); while (s[v].length < 32) s[v].push(null); }
const step = (s, d, o = 0) => N(s.k+12*o+s.s[((d%7)+7)%7]+12*Math.floor(d/7));
export function wake() { if (ac) { if (ac.state === 'suspended' && on) ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A();
  const lim = ac.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 5; lim.connect(ac.destination); out = ac.createGain(); out.gain.value = on ? .8 : 0; out.connect(lim);
  const len = ac.sampleRate*2.6|0, ir = ac.createBuffer(2, len, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random()*2-1)*(1-i/len)**3.2; } const rev = ac.createConvolver(); rev.buffer = ir; wet = ac.createGain(); wet.gain.value = .32; wet.connect(rev); rev.connect(out);
  const bus = v => { const b = ac.createGain(); b.gain.value = v; b.connect(out); b.connect(wet); return b; }; busN = bus(.9); busT = bus(0); busB = bus(.8); sfx = bus(.9);
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random()*2-1; next = ac.currentTime+.1; setTime(time, 0); timer ||= setInterval(tick, 70); }
export function mute(v) { on = !v; if (out) out.gain.setTargetAtTime(on ? .8 : 0, ac.currentTime, .05); if (on) ac?.resume?.(); }
export function hold(v) { if (!ac) return; out.gain.setTargetAtTime(!on ? 0 : v ? .22 : .8, ac.currentTime, .1); }
export function sleep(v) { if (ac) v ? ac.suspend() : on && ac.resume(); }
export function setSong(n) { if (song !== SONGS[n]) { song = SONGS[n]; beat = 0; } }
export function setTime(t, s = .06) { time = t; if (!ac) return; const c = ac.currentTime; busN.gain.setTargetAtTime(t ? .0 : .9, c, s || .01); busT.gain.setTargetAtTime(t ? .9 : 0, c, s || .01); }
function tone(b, f, t, d, v, type = 'triangle', { a = .005, cut = 0, f2 = 0, det = 0 } = {}) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t+d); o.detune.value = det; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t+a); g.gain.exponentialRampToValueAtTime(.0004, t+d); let n = o; if (cut) { const q = ac.createBiquadFilter(); q.type = 'lowpass'; q.frequency.setValueAtTime(cut, t); q.frequency.exponentialRampToValueAtTime(Math.max(80, cut*.3), t+d); o.connect(q); n = q; } n.connect(g); g.connect(b); o.start(t); o.stop(t+d+.05); }
function glass(b, f, t, d, v) { const c = ac.createOscillator(), m = ac.createOscillator(), mg = ac.createGain(), g = ac.createGain(); c.frequency.value = f; m.frequency.value = f*3.51; mg.gain.setValueAtTime(f*1.6, t); mg.gain.exponentialRampToValueAtTime(f*.02, t+d*.5); m.connect(mg); mg.connect(c.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t+.004); g.gain.exponentialRampToValueAtTime(.0004, t+d); c.connect(g); g.connect(b); c.start(t); m.start(t); c.stop(t+d+.05); m.stop(t+d+.05); }
function hiss(b, t, d, v, f = 2000, q = 1, f2 = 0, type = 'bandpass') { const s = ac.createBufferSource(), k = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; s.loop = true; k.type = type; k.frequency.setValueAtTime(f, t); if (f2) k.frequency.exponentialRampToValueAtTime(f2, t+d); k.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t+Math.min(.02, d*.2)); g.gain.exponentialRampToValueAtTime(.0004, t+d); s.connect(k); k.connect(g); g.connect(b); s.start(t, Math.random()*.5); s.stop(t+d+.05); }
function tick() { if (!ac || ac.state !== 'running' || !song) return; if (next < ac.currentTime) next = ac.currentTime+.05; while (next < ac.currentTime+.3) { note(song, beat, next); next += song.e*(beat%2 ? .94 : 1.06); beat++; } }
function note(s, b, t) { const i = b%32, bar = Math.floor(b/8)%8, c = s.c[bar], part = Math.floor(b/64)%3, war = s === SONGS.hush;
  if (b%8 === 0) { const l = s.e*8.6; tone(busB, step(s, c, -2), t, l, .2, 'triangle', { a:.03 }); for (const k of [0,2,4]) { tone(busN, step(s, c+k, -1), t, l, .045, 'sawtooth', { a:l*.35, cut:760, det:k*3 }); tone(busT, step(s, c+k), t, l, .038, 'sine', { a:l*.4 }); tone(busT, step(s, c+k, 1), t, l, .012, 'triangle', { a:l*.5, det:9 }); } }
  if (war ? b%2 === 0 : b%8 === 4) tone(busB, step(s, c, -1), t, s.e*1.6, war ? .13 : .1, 'triangle', { cut:900 });
  if (war) { if (b%4 === 0) tone(busB, 120, t, .16, .3, 'sine', { f2:42 }); if (b%4 === 2) hiss(busB, t, .09, .1, 1800, .7); hiss(busB, t, .03, .03, 7000, 1); } else if (part && b%2 === 0) hiss(busN, t, .04, b%8 === 4 ? .035 : .016, 5200, 1.2);
  const arp = [0,2,4,2,7,4,2,4][b%8]; tone(busN, step(s, c+arp), t, .5, .05, 'triangle', { cut:2600 }); if (b%2 === 0) glass(busT, step(s, c+[0,4,2,7][b/2%4], 1), t, 1.2, .022);
  if (part !== 0 || war) { const n = s.n[i], h = s.t[i]; if (n !== null) { tone(busN, step(s, n+(part === 2 ? 2 : 0), 1), t, .7, .1, 'triangle', { cut:3400 }); tone(busN, step(s, n+(part === 2 ? 2 : 0), 2), t, .22, .02, 'square', { cut:2600 }); } if (h !== null) glass(busT, step(s, h, 1), t, 2.2, .06); } }
export function play(k, a = 0) { if (!ac || !on || ac.state !== 'running') return; const t = ac.currentTime+.002, b = sfx, s = song || SONGS.valley, S = (d, o) => step(s, d, o);
  switch (k) {
    case 'jump': tone(b, a ? 300 : 260, t, .13, .1, 'triangle', { f2:a ? 640 : 480 }); hiss(b, t, .07, .03, 1400); break;
    case 'airjump': tone(b, 420, t, .2, .12, 'triangle', { f2:980 }); glass(b, S(4, 2), t, .4, .05); break;
    case 'walljump': tone(b, 220, t, .12, .11, 'triangle', { f2:430 }); hiss(b, t, .06, .07, 900); break;
    case 'land': hiss(b, t, .07, Math.min(.12, .02*a), 420, .8); break;
    case 'thump': tone(b, 130, t, .25, .3, 'sine', { f2:44 }); hiss(b, t, .2, .16, 500, .6); break;
    case 'swing': hiss(b, t, .13, .09, 900, 1.2, 3200); break;
    case 'hit': tone(b, 620, t, .1, .14, 'square', { cut:2600, f2:310 }); hiss(b, t, .06, .13, 2600); break;
    case 'puff': glass(b, S(7, 1), t, .5, .07); hiss(b, t, .25, .05, 4200); break;
    case 'flip': tone(b, 240, t, .16, .1, 'square', { f2:520, cut:1500 }); break;
    case 'dash': hiss(b, t, .2, .16, 700, .9, 2600); tone(b, 190, t, .14, .09, 'triangle', { f2:90 }); break;
    case 'dive': hiss(b, t, .3, .12, 2800, .9, 500); break;
    case 'time': if (a) { [0,4,7,11].forEach((d, i) => glass(b, S(d, 1), t+i*.035, 1.3, .07)); hiss(b, t, .5, .07, 900, .8, 7000); } else { [11,7,4,0].forEach((d, i) => tone(b, S(d, 1), t+i*.035, .6, .08, 'triangle')); hiss(b, t, .45, .08, 5000, .8, 500); } break;
    case 'chime': [7,9,11,14].forEach((d, i) => glass(b, S(d, 1), t+i*.06, 1.9, .06)); break;
    case 'howl': tone(b, 330, t, .5, .13, 'sine', { a:.06, f2:560 }); tone(b, 332, t, .5, .05, 'triangle', { a:.06, f2:566 }); break;
    case 'refuse': case 'hush': tone(b, 150, t, .16, .14, 'sine', { f2:90 }); break;
    case 'spirit': tone(b, 440, t, .7, .09, 'sine', { a:.08, f2:1320 }); glass(b, S(11, 1), t+.2, 1.4, .05); break; case 'spiritEnd': tone(b, 1100, t, .4, .07, 'sine', { f2:380 }); break;
    case 'call': tone(b, 700, t, .09, .1, 'triangle', { f2:980 }); tone(b, 720, t+.13, .12, .1, 'triangle', { f2:1100 }); if (a) tone(b, 1300, t+.45, .1, .06, 'triangle', { f2:1700 }); break;
    case 'press': case 'gift': [0,2,4,7,9].forEach((d, i) => glass(b, S(d, 1), t+i*.08, 1.6, .07)); break;
    case 'open': tone(b, 70, t, .7, .2, 'sawtooth', { cut:260, f2:46 }); hiss(b, t, .6, .1, 320, .6); break;
    case 'kit': [4,5,7,9,11].forEach((d, i) => tone(b, S(d, 1), t+i*.09, .32, .1, 'triangle')); break;
    case 'nest': [0,4,7].forEach((d, i) => tone(b, S(d), t+i*.09, .9, .08, 'triangle')); break; case 'warm': tone(b, S(4, 1), t, .5, .07); break;
    case 'hurt': tone(b, 420, t, .28, .16, 'square', { cut:1400, f2:130 }); hiss(b, t, .12, .12, 700); break;
    case 'splash': hiss(b, t, .45, .22, 1600, .5, 400); break;
    case 'crack': case 'shatter': hiss(b, t, .24, .2, 3200, .7, 900); for (let i = 0; i < 4; i++) glass(b, 1300+Math.random()*1700, t+i*.03, .3, .03); break;
    case 'crash': tone(b, 90, t, .6, .36, 'sine', { f2:32 }); hiss(b, t, .8, .3, 2400, .5, 300); for (let i = 0; i < 9; i++) glass(b, 900+Math.random()*2400, t+i*.04, .6, .03); break;
    case 'creak': tone(b, 900, t, .1, .05, 'square', { f2:700, cut:1800 }); break; case 'spit': tone(b, 500, t, .1, .07, 'triangle', { f2:200 }); break;
    case 'seen': tone(b, 880, t, .12, .1, 'square', { cut:2400 }); tone(b, 1180, t+.09, .18, .1, 'square', { cut:2400 }); break; case 'swoop': hiss(b, t, .5, .2, 500, .8, 1800); break;
    case 'boss': tone(b, 98, t, 1.6, .24, 'sine', { a:.3 }); tone(b, 147, t+.5, 1.4, .2, 'sine', { a:.2 }); break;
    case 'bell': for (const [m, v] of [[1,.2],[2.01,.12],[2.76,.09],[5.4,.04]]) tone(b, S([0,2,4][(a-1)%3])*m, t, 4.2/Math.sqrt(m), v, 'sine', { a:.003 }); break;
    case 'won': [0,2,4,7,9,11,14].forEach((d, i) => glass(b, S(d, 1), t+.6+i*.16, 3, .07)); break;
    case 'ui': tone(b, 660, t, .06, .05, 'triangle'); break; case 'pop': hiss(b, t, .05, .05, 3000); break; case 'exit': [0,4,7,11].forEach((d, i) => tone(b, S(d, 1), t+i*.1, .8, .08, 'triangle')); break;
  } }
