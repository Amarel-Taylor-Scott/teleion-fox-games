// SWARM: many small tries at once instead of one good plan. Good when nobody knows yet what "good" looks like, or when you want many different ones.
// Scouts from the other three engines start. A map keeps the best one of every kind (short or long, calm or busy), so the swarm never ends with thirty copies of one idea.
import {Belief,pick} from '../lib/belief.mjs';import {tail,loop} from '../nodes.mjs';import * as A from './pathfinder.mjs';import * as B from './grower.mjs';import * as C from './mosaic.mjs';
export const about='many scouts, a map with the best of every kind, and changes that proved useful are used more';
const stepsOf=g=>g.nodes.filter(n=>n.does==='step').map(n=>({is:n.set.is,set:n.set.set}));
export const extra=D=>({swarm:{kind:'heuristic',about:'sends out scouts and keeps the best of every kind',takes:{},gives:'product',run(c,take,set){
  const map=new Map(),ops={},score=x=>{const R=[0,1,2].map(k=>D.attempt(c.order,x,k)),bad=D.rules(c.order,x,null).length,m=D.measure(c.order,x,R);return{x,m,v:(R.filter(r=>r.ok).length/3)*(.4+.6*D.soft(c.order,x,m))-bad*.5}};
  const put=s=>{const k=D.cell(c.order,s.x,s.m),o=map.get(k);if(!o||s.v>o.v){map.set(k,s);return true}return false};
  for(let i=0;i<set.scouts;i++)put(score(D.build(c.order,stepsOf([A,B,C][i%3].compile(c)))));
  for(let i=0;i<set.turns&&!(c.until&&Date.now()>c.until);i++){const L=[...map.values()],p=pick(L,c.rand),names=[...new Set(Object.values(D.fixes).flat())],op=i%4===3?'cross':names.map(n=>[n,(ops[n]??new Belief()).draw(c.rand)]).sort((a,b)=>b[1]-a[1])[0][0];
    let x;if(op==='cross'){const q=pick(L,c.rand),h=Math.floor(p.x.steps.length/2);x=D.build(c.order,[...p.x.steps.slice(0,h),...q.x.steps.slice(Math.floor(q.x.steps.length/2))])}else x=D.fix(op,c.order,p.x,{kind:'dull',at:Math.floor(c.rand()*p.x.steps.length)},c.rand);
    (ops[op]??=new Belief()).add(put(score(x)))}
  const best=[...map.values()].sort((a,b)=>b.v-a.v);return{out:best[0].x,note:`${map.size} kinds found, best ${best[0].v.toFixed(2)}`,others:best.slice(1,6).map(s=>s.x)}}}});
export function compile({order,D}){return{id:`${D.id}-${order.id}-swarm`,engine:'swarm',domain:D.id,order,nodes:[{id:'swarm',does:'swarm',set:{scouts:6,turns:12},why:'three engines send the first scouts'},...tail('swarm')],loops:[loop],out:'keep'}}
