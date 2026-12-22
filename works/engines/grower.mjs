// GROWER: starts with one seed node and grows it by rules, like a plant. Good for things that should feel told: shown, trained, mixed, a peak, a quiet end.
// A node has a role until a rule turns it into something real. Which rule comes next is drawn by how well it did before.
import {pick,clamp} from '../lib/belief.mjs';import {graph} from '../nodes.mjs';
export const about='grows a small seed by rules: show, train, breathe, mix, peak, rest';
const RULES={story:['calm','show','train','breath','mix','peak','rest']};
const ASK={calm:0,show:.3,train:.55,breath:.05,mix:.7,peak:1,rest:.05,turn:.6};
export function compile({order,D,rand}){
  const F=order.use?.length?order.use:[pick(Object.keys(D.steps).filter(k=>D.allowed(order,k)&&D.steps[k].ask>.25),rand)];let R=RULES.story.map(r=>({r}));const size=D.size(order);
  const real=(x,i,row)=>{const know=new Set(order.known??[]);row.slice(0,i).forEach(s=>s.is&&D.teaches(s.is).forEach(f=>know.add(f)));const last=row[i-1]?.is,ok=Object.keys(D.steps).filter(k=>D.allowed(order,k)&&k!==last&&(D.steps[k].needs??[]).every(n=>know.has(n))),f=F.filter(k=>k!==last&&(D.steps[k].needs??[]).every(n=>know.has(n)));
    const calm=ASK[x.r]<.1,main=f.length&&(x.r==='show'||x.r==='peak'||x.r==='train'&&rand()<.6||x.r==='mix'&&rand()<.35);
    // a need that is not met yet is shown first
    const lack=F.flatMap(k=>D.steps[k].needs??[]).find(n=>!know.has(n)),t=lack&&!calm&&ok.filter(k=>D.teaches(k).includes(lack));
    const is=t?.length?pick(t,rand):main?pick(f,rand):ok.map(k=>[k,Math.abs(D.steps[k].ask-(calm?0:ASK[x.r]*.8))+rand()*.35+row.slice(0,i).filter(s=>s.is===k).length*.15]).sort((a,b)=>a[1]-b[1])[0][0];
    return{r:x.r,is,set:D.set(order,is,clamp(order.hard*(x.r==='show'?.45:.55+.6*ASK[x.r])),rand)}};
  let row=[];for(let turn=0;turn<30;turn++){row=[];R.forEach((x,i)=>row.push(real(x,i,row)));const cost=row.reduce((a,s)=>a+D.cost(order,s.is,s.set),0);if(cost>=size*.94)break;
    // the rule "one more turn": before the peak grows another breath with something to do on both sides
    const at=R.findIndex(x=>x.r==='peak');R.splice(at,0,...pick([[{r:'breath'},{r:'turn'}],[{r:'train'},{r:'breath'},{r:'mix'}],[{r:'turn'},{r:'mix'}]],rand))}
  while(row.length>4&&row.reduce((a,s)=>a+D.cost(order,s.is,s.set),0)>size*1.12){const i=row.findIndex((s,k)=>k>2&&(s.r==='turn'||s.r==='breath'||s.r==='mix'));if(i<0)break;row.splice(i,1)}
  return graph('grower',D,order,row,row.map(s=>'grown as '+s.r))}
