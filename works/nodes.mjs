// The nodes every engine may use. `kind` says what a node is made of (see lib/graph.mjs), takes and gives are its ports.
// A node answers {out, say, level}. level is 0 to 100: how sure it is. say is a word that a loop can listen to.
import {Belief,weighted,clamp} from './lib/belief.mjs';
import {desk} from './lib/desk.mjs';import {shelf} from './lib/memory.mjs';import {run} from './lib/run.mjs';
export function catalogue(D,extra={}){return{
 step:{kind:'rule',about:'puts one step at the end of the row',takes:{before:'steps?'},gives:'steps',run:(c,{before},set)=>({out:[...(before??[]),{is:set.is,set:set.set}]})},
 build:{kind:'rule',about:'makes the finished thing out of the steps',takes:{steps:'steps'},gives:'product',run:(c,{steps})=>({out:D.build(c.order,steps)})},
 // the first time it lets the product through. When the judge sends it back, it chooses a repair that helped with this fault before
 fix:{kind:'histogram',about:'repairs the worst fault',takes:{product:'product'},gives:'product',run(c,{product},set,n,val){
   const own=val[n.id],proof=val[set.proof]?.out;if(!own||!proof)return{out:product};const now=own.out,f=proof.faults[0];
   if(own.did)c.mem.add({t:'fix',fault:own.fault,fix:own.did,better:proof.level>own.was});
   const names=(D.fixes[f.kind]??D.fixes.any).filter(x=>!(own.did===x&&own.fault===f.kind&&proof.level<=own.was));
   const P=Object.fromEntries((names.length?names:D.fixes.any).map(x=>[x,(c.mem.fix[f.kind+'>'+x]??new Belief()).draw(c.rand)])),did=Object.entries(P).sort((a,b)=>b[1]-a[1])[0][0];
   const base=proof.level<own.was-8&&own.last?own.last:now,next=D.fix(did,c.order,base,f,c.rand);return{out:next,did,fault:f.kind,was:proof.level,last:now,note:`${f.kind} at ${f.at??'all'}: ${did}`}}},
 // tries the product again and again, until it is sure enough either way. Few tries when all is clear, more when it is not
 prove:{kind:'rule',about:'tries the finished thing for real, many times',takes:{product:'product'},gives:'proof',run(c,{product},set){
   const first=D.rules(c.order,product,null),b=new Belief(),R=[];if(first.length)return{out:{level:0,strength:0,faults:first,measures:{}},level:0};
   const most=set.tries??D.tries,ship=c.ship;for(let k=0;k<most;k++){const r=D.attempt(c.order,product,k);R.push(r);b.add(r.ok);
     if(k>=2&&b.bad>=3&&b.mean<.5)break; // clearly bad
     if(k>=(D.least??5)&&b.bad===0&&b.level()>=ship+4)break} // clearly good
   const m=D.measure(c.order,product,R),faults=[...D.rules(c.order,product,m,R),...D.weak(c.order,product,R)],soft=D.soft(c.order,product,m);
   if(D.pieces)c.mem.add({t:'piece',of:D.pieces(product,R)});const level=Math.round(b.level()*(.75+.25*soft)*(faults.some(f=>f.must)?.5:1));return{out:{level,strength:b.strength,good:b.good,faults:faults.length?faults:[{kind:'dull'}],measures:m,soft},level}}},
 judge:{kind:'heuristic',about:'yes, fix it, or no',takes:{proof:'proof'},gives:'verdict',run(c,{proof}){const must=proof.faults.some(f=>f.must);return{out:proof,level:proof.level,say:proof.level>=c.ship&&!must?'good':'fix',note:proof.level>=c.ship&&!must?'':proof.faults[0]?.kind}}},
 words:{kind:'skill',about:'asks for the words a player will read',takes:{product:'product',verdict:'verdict'},gives:'product',run(c,{product}){const Q=D.words(c.order,product),W={},by={};for(const [k,q] of Object.entries(Q)){const a=desk.ask({domain:D.id,...q},c.home);W[k]=a.answer;by[k]=a.by}return{out:{...product,words:W,by}}}},
 keep:{kind:'rule',about:'puts good work on the shelf',takes:{product:'product',verdict:'verdict'},gives:'product',run(c,{product,verdict},set,n){const ok=verdict.level>=c.ship&&!verdict.faults.some(f=>f.must);
   c.mem.add({t:'made',engine:c.engine,ok});if(!ok)return{out:product,say:'no',level:verdict.level};const x={...product,made:{engine:c.engine,level:verdict.level,tries:verdict.strength,...verdict.measures}};
   c.mem.add({t:'kept',steps:product.steps.map(s=>s.is),level:verdict.level});if(!c.dry)shelf.put(D.id,x,c.home);return{out:x,say:'kept',level:verdict.level}}},
 ...extra}}
// the end that every engine shares: build, prove, judge, repair in a loop, ask for words, keep
export function ending(last,steps='steps'){const g={nodes:[{id:'build',does:'build',from:{steps:last}},...tail('build')],loops:[loop],out:'keep'};return g}
export const loop={after:'judge',when:'fix',to:'fix',most:9,patience:5};
export const tail=from=>[{id:'fix',does:'fix',from:{product:from},set:{proof:'prove'},why:'only when the judge asks'},{id:'prove',does:'prove',from:{product:'fix'}},{id:'judge',does:'judge',from:{proof:'prove'}},{id:'words',does:'words',from:{product:'fix',verdict:'judge'}},{id:'keep',does:'keep',from:{product:'words',verdict:'judge'}}];
export const chain=(steps,why)=>steps.map((s,i)=>({id:'s'+(i+1),does:'step',set:{is:s.is,set:s.set},...(i?{from:{before:'s'+i}}:{}),why:why?.[i]}));
export const graph=(engine,D,order,steps,why)=>{const C=chain(steps,why),E=ending(C.at(-1).id);return{id:`${D.id}-${order.id}-${engine}`,engine,domain:D.id,order,nodes:[...C,...E.nodes],loops:E.loops,out:E.out}};
