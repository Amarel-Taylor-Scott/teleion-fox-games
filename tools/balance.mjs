// Plays thousands of parties with computer foxes only and prints what matters. node tools/balance.mjs [parties per case]
import {R,BOARDS,apply,fresh,tick,due,show,actors} from '../core/rules.mjs';
const N=+(process.argv[2]??200),P=R.party;const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export function party(board,rounds,levels,seed,watch){
  const rand=rng(seed);let now=1e6,s=fresh('party',seed,now);const x=()=>({now,rand}),must=r=>{if(!r.ok)throw Error(r.why);s=r.state;for(const e of r.events)watch?.(e,s);return r};
  must(apply(s,null,{t:'join',key:'k'},x()));must(apply(s,0,{t:'set',board,rounds},x()));must(apply(s,0,{t:'bots',n:levels.length-1,level:1},x()));must(apply(s,0,{t:'start'},x()));levels.forEach((l,i)=>{s.seats[i].bot=l});
  // seat 0 is a person who marks pages at once and otherwise plays like its level
  const t0=now;let steps=0,mine=null;s.seats[0].bot=0;
  while(s.phase!=='over'){if(++steps>20000)throw Error('no end: '+s.phase);const a=actors(s);
    if(a.includes(0)&&s.phase!=='play'){now=Math.max(now,s.busy)+({roll:2500,way:2500,shop:4000,ready:9000,intro:7000,results:5000}[s.phase]??3000);const st=s,b=s.seats[0];b.bot=levels[0];const m=['intro','ready','results'].includes(s.phase)?{t:'ready'}:DEC(s,0,rand);b.bot=0;must(apply(st,0,m,x()));continue}
    if(s.phase==='play'&&a.includes(0)){const g=s.game,sec=(g.end-g.start)/1000;if(mine?.g!==g.seed){const w=rand()<P.bots[levels[0]].win,u=w?.45+rand()*.5:1;mine={g:g.seed,at:g.start+Math.max(3,sec*u)*1000,v:w?300+Math.floor(sec*(1-u)):Math.floor(250*Math.min(.95,P.bots[levels[0]].win*(.5+rand()*.8)))}}
      const first=Math.min(...Object.values(g.plan).map(p=>p.at),1/0);if(first<=mine.at){now=Math.max(now,first);must(tick(s,x()))}else{now=Math.max(now,mine.at);must(apply(s,0,{t:'score',score:mine.v},x()))}continue}
    const d=due(s);if(!d)throw Error('nothing due in '+s.phase);now=Math.max(now,d);const r=tick(s,x());if(!r)throw Error('stuck in '+s.phase);must(r)}
  return{s,minutes:(now-t0)/60000}
}
import {decide as DEC} from '../core/bots.mjs';
const won=s=>{const o=[...s.order].sort((a,b)=>s.seats[b].stars-s.seats[a].stars||s.seats[b].coins-s.seats[a].coins);return o.filter(i=>s.seats[i].stars===s.seats[o[0]].stars&&s.seats[i].coins===s.seats[o[0]].coins)};
const pc=(a,b)=>(100*a/b).toFixed(1).padStart(5)+'%',avg=L=>L.reduce((a,b)=>a+b,0)/L.length;
if(process.argv[1].endsWith('balance.mjs')){
  let seed=1,total=0;const order=[0,0,0,0],skill={1:0,2:0,3:0},flips=[0,0];
  for(const board of Object.keys(BOARDS)){const seen=new Set(),ev={};for(const rounds of P.lengths){const stars=[],mins=[],coins=[],bought=[];
    for(let k=0;k<N;k++){let lead=null,b=0;const r=party(board,rounds,[2,2,2,2],seed++,(e,s)=>{if(e.kind==='walk')e.path.forEach(x=>seen.add(x));if(e.kind==='board')ev[e.what]=(ev[e.what]??0)+1;if(e.kind==='star')b++;if(e.kind==='round'&&e.round===rounds)lead=[...s.order].sort((x,y)=>s.seats[y].stars-s.seats[x].stars||s.seats[y].coins-s.seats[x].coins)[0]});
      const w=won(r.s);for(const i of w)order[r.s.order.indexOf(i)]+=1/w.length;total++;stars.push(...r.s.seats.filter(Boolean).map(p=>p.stars));coins.push(...r.s.seats.filter(Boolean).map(p=>p.coins));mins.push(r.minutes);bought.push(b);flips[0]+=!w.includes(lead);flips[1]++}
    console.log(board.padEnd(13),String(rounds).padStart(2),'rounds:',avg(mins).toFixed(1),'min, stars bought',avg(bought).toFixed(1),', stars per fox',avg(stars).toFixed(2),'(most',Math.max(...stars)+'), coins left',avg(coins).toFixed(0))}
    console.log('  spaces walked',seen.size,'of',BOARDS[board].spaces.length,JSON.stringify(ev))}
  console.log('win rate by turn order',order.map(x=>pc(x,total)).join(' '));console.log('leader before the last round lost in',pc(flips[0],flips[1]));
  let n=0;for(const board of Object.keys(BOARDS))for(const rounds of P.lengths)for(let k=0;k<N;k++){const L=[1,2,3,2];for(let i=3;i>0;i--){const j=(seed*7+i*k)%(i+1);[L[i],L[j]]=[L[j],L[i]]}const {s}=party(board,rounds,L,seed++),w=won(s);for(const i of w)skill[L[i]]+=1/w.length;n++}
  console.log('win rate by skill, one sleepy, two playful (each), one sharp:',pc(skill[1],n),pc(skill[2]/2,n),pc(skill[3],n));
  for(const m of [2,3,4,6,8]){const r=Array.from({length:Math.min(N,60)},()=>party('FerryValley',5,Array(m).fill(2),seed++).minutes);console.log(m,'foxes, 5 rounds:',avg(r).toFixed(1),'min')}
}
