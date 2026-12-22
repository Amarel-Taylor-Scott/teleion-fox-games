// PATHFINDER: from the goal back to the start. Good when an order names things that must be in it, and when things have to be learned first.
// 1. Take the wanted steps. For each need nobody has met yet, put a step that teaches it in front. That repeats until nothing is missing.
// 2. Fill the way between them: a search keeps the best 30 half-finished rows and scores each one against the wished curve (easy, harder, a breath, the peak).
import {clamp} from '../lib/belief.mjs';import {graph} from '../nodes.mjs';
export const about='goal first: works back from what is wanted, then searches the best way there';
export function missing(D,order,steps){const know=new Set(order.known??[]);for(const s of steps){for(const n of D.steps[s.is].needs??[])if(!know.has(n))return{fact:n,before:s};for(const f of D.teaches(s.is))know.add(f)}return null}
export function compile({order,D,mem,rand}){
  const must=(order.use??[]).map(is=>({is,must:true})),why=new Map();let guard=0,m;
  while((m=missing(D,order,must))&&guard++<20){const T=Object.keys(D.steps).filter(k=>D.teaches(k).includes(m.fact)&&!(D.steps[k].needs??[]).includes(m.fact)&&D.allowed(order,k)).sort((a,b)=>D.steps[a].ask-D.steps[b].ask)[0];if(!T)break;const s={is:T,easy:true};why.set(s,'teaches '+m.fact);must.splice(must.indexOf(m.before),0,s)}
  const size=D.size(order),all=Object.keys(D.steps).filter(k=>D.allowed(order,k)),hard=k=>{const b=mem.piece[k];return b&&b.strength>20?clamp(D.steps[k].ask*.5+(1-b.mean)*1.5):D.steps[k].ask};
  let beam=[{row:[],cost:0,bad:0,m:0,know:new Set(order.known??[])}],done=[];
  for(let depth=0;depth<60&&beam.length;depth++){const next=[];
    for(const b of beam){const u=b.cost/size;if(u>=.93&&b.m>=must.length){done.push(b);continue}
      const mustAt=(b.m+1)/(must.length+1),L=[];if(b.m<must.length)L.push(must[b.m]);if(u<mustAt||b.m>=must.length)for(const k of all)if((D.steps[k].needs??[]).every(n=>b.know.has(n)))L.push({is:k});
      for(const s of L){const set=D.set(order,s.is,s.easy?order.hard*.4:clamp(order.hard*(.7+.5*D.curve(u))),rand),c=D.cost(order,s.is,set),last=b.row.at(-1)?.is,near=b.row.slice(-4).filter(x=>x.is===s.is).length;
        const miss=Math.abs(hard(s.is)-D.curve(u)*(.3+.7*order.hard)-.08),bad=b.bad+miss*(s.must||s.easy?.3:1)+(s.is===last?1.2:0)+near*.45+b.row.filter(x=>x.is===s.is).length*.12+rand()*.35+(u+c/size>1.12?2:0);
        const know=new Set(b.know);D.teaches(s.is).forEach(f=>know.add(f));next.push({row:[...b.row,{is:s.is,set,why:s.must?'the order asks for it':why.get(s)??'fits the curve'}],cost:b.cost+c,bad,m:b.m+(s===must[b.m]?1:0),know})}}
    beam=next.sort((a,b)=>a.bad/a.row.length-b.bad/b.row.length||0).slice(0,30)}
  const best=(done.length?done:beam).sort((a,b)=>a.bad/a.row.length-b.bad/b.row.length)[0];return graph('pathfinder',D,order,best.row,best.row.map(r=>r.why))}
