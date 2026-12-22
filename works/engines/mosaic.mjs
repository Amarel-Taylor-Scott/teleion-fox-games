// MOSAIC: fills empty places by counting. Good for many things in the style of what is already liked.
// Every place starts with all choices open. The place with the least doubt is filled first, then its neighbours are counted again: what usually comes after what.
import {entropy,weighted,clamp} from '../lib/belief.mjs';import {graph} from '../nodes.mjs';import {missing} from './pathfinder.mjs';
export const about='fills open places by counting what usually follows what, the clearest place first';
export function compile({order,D,mem,rand}){
  const all=Object.keys(D.steps).filter(k=>D.allowed(order,k)),H=mem.after;if(!H.total('start'))for(const e of D.examples)e.forEach((s,i)=>H.count(i?e[i-1]:'start',s,2));
  const mean=all.reduce((a,k)=>a+D.cost(order,k,D.set(order,k,order.hard,()=>.5)),0)/all.length,n=Math.max(5,Math.round(D.size(order)/mean));
  for(let again=0;again<40;again++){const row=Array(n).fill(null);(order.use??[]).forEach((k,i)=>{const at=Math.min(n-1,Math.floor((i+1)*n/((order.use.length)+1)));row[at]=k;if(at+3<n&&i===0)row[Math.min(n-2,at+3)]=k});
    const chances=i=>{const want=D.curve(i/(n-1))*(.3+.7*order.hard),P=row[i-1]!==undefined&&row[i-1]!==null||i===0?H.chances(i?row[i-1]:'start',all):null,out={};
      for(const k of all){if(k===row[i-1]||k===row[i+1])continue;const used=row.filter(x=>x===k).length;let w=(P?P[k]*all.length:1)*Math.exp(-5*(D.steps[k].ask-want)**2)/(1+used*.7);if(row[i+1])w*=H.chances(k,all)[row[i+1]]*all.length;out[k]=w}return out};
    while(row.includes(null)){const O=row.map((x,i)=>x===null?[i,chances(i)]:null).filter(Boolean).sort((a,b)=>entropy(a[1])-entropy(b[1])),[i,P]=O[0];row[i]=weighted(P,rand)??all[0]}
    let steps=row.map((is,i)=>({is,set:D.set(order,is,clamp(order.hard*(.6+.6*D.curve(i/(n-1)))),rand)}));
    // what must be learned first moves to the front, or the row is thrown away and filled again
    const m=missing(D,order,steps);if(m){const j=steps.findIndex(s=>D.teaches(s.is).includes(m.fact)&&!(D.steps[s.is].needs??[]).some(q=>!(order.known??[]).includes(q)));if(j>0)steps.unshift(...steps.splice(j,1));if(missing(D,order,steps)&&again<39)continue}
    const size=D.size(order);let c=()=>steps.reduce((a,s)=>a+D.cost(order,s.is,s.set),0);for(let g=0;c()>size*1.1&&steps.length>4&&g<20;g++){const i=1+Math.floor(rand()*(steps.length-2));if(!(order.use??[]).includes(steps[i].is))steps.splice(i,1)}for(let g=0;c()<size*.92&&g<20;g++){const P=H.chances(steps.at(-1).is,all);for(const k of all)if(steps.slice(-2).some(s=>s.is===k)||(D.steps[k].needs??[]).some(q=>!(order.known??[]).includes(q)))delete P[k];const is=weighted(P,rand);if(!is)break;steps.push({is,set:D.set(order,is,order.hard*.8,rand)})}
    if(missing(D,order,steps)&&again<39)continue;return graph('mosaic',D,order,steps,steps.map((s,i)=>`follows ${i?steps[i-1].is:'the start'} in ${Math.round(H.chances(i?steps[i-1].is:'start',all)[s.is]*100)} of 100`))}}
