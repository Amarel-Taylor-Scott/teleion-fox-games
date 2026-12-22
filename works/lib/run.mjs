// Runs a graph. Each node gives {out, say, level}. A loop goes back when a node "says" its word, and every loop has a limit.
// A supervisor watches: it stops on time, on a node that throws, and when a loop repeats itself without getting better.
import {order,check} from './graph.mjs';
export async function run(g,catalogue,ctx){
  const faults=check(g,catalogue);if(faults.length)return{ok:false,why:faults,log:[]};
  const L=order(g),val={},log=[],used=new Map(),best=new Map();let i=0,steps=0;
  while(i<L.length){
    if(ctx.until&&Date.now()>ctx.until)return{ok:false,why:['out of time'],val,log};if(++steps>5000)return{ok:false,why:['too many steps'],val,log};
    const n=L[i],c=catalogue[n.does],take=Object.fromEntries(Object.entries(n.from??{}).map(([p,s])=>[p,Array.isArray(s)?s.map(x=>val[x]?.out):val[s]?.out]));let r;
    try{r=await c.run(ctx,take,n.set??{},n,val)}catch(e){r={out:null,say:'broken',level:0,note:e.message}}
    val[n.id]={level:100,...r};log.push({id:n.id,does:n.does,say:r.say,level:r.level,note:r.note});if(r.say==='broken'&&!ctx.quiet)console.error(`${g.id}/${n.id}: ${r.note}`);
    if(r.say==='broken')return{ok:false,why:[n.id+': '+r.note],val,log};
    const loop=(g.loops??[]).find(l=>l.after===n.id&&l.when===r.say);
    if(loop){const k=loop.after+loop.when,t=(used.get(k)??0)+1,b=best.get(k)??{level:-1,since:0};if((r.level??0)>b.level)best.set(k,{level:r.level??0,since:0});else b.since++;
      if(t<=loop.most&&(best.get(k).since<(loop.patience??99))){used.set(k,t);i=L.findIndex(x=>x.id===loop.to);continue}}
    i++}
  const o=val[g.out];return{ok:o.say!=='no',out:o.out,level:o.level,say:o.say,val,log}
}
