// What the engines need to know to make levels for Fox Trails. Everything about running is in src/trails/rules.mjs; this file only orders, measures and repairs.
import {PATTERNS,layout,play,STEP} from '../../src/trails/rules.mjs';
import {WORLDS} from '../../src/trails/worlds.mjs';
import {clamp,pick,rng,seedOf} from '../lib/belief.mjs';
export const id='trails',about='levels for Fox Trails, 25 in each land',COUNT=WORLDS.length*25;
export const steps=PATTERNS,teaches=k=>[PATTERNS[k].teaches];
const mix=(a,b,t)=>a+(b-a)*t,secsOf=new Map();
// the hardness inside a land goes up in waves, every fifth trail is something special, the last one is long
const WAVE=[0,.12,.22,.3,.18,.32,.4,.48,.52,.3,.42,.55,.6,.68,.4,.52,.62,.7,.78,.48,.6,.72,.8,.9,1],SPECIAL={5:'kits',10:'race',15:'dusk',20:'race',25:'last'};
export function order(n){const w=Math.floor((n-1)/25),k=(n-1)%25+1,W=WORLDS[w],goal=k===25?'run':SPECIAL[k]==='kits'?'kits':SPECIAL[k]??'run',e=w<12?w:4.5+(w-12)*2,hard=clamp(.05+e*.062+WAVE[k-1]*(.2+e*.022)); // e: how far along. The second book begins calmer than the first one ended
 
  const known=[...new Set(['steer',...WORLDS.slice(0,w).flatMap(x=>x.fresh).flatMap(teaches),...(w?['jump','duck']:k>3?['jump']:[]),...(!w&&k>7?['duck']:[]),...W.fresh.slice(0,Math.floor((k-1)/5)).flatMap(teaches)])];
  const may=[...new Set([...(w?['rest','weave','logs','halflogs','branches','overunder','slalom','gap']:['rest','weave','logs','halflogs',...(k>7?['branches']:[]),...(k>11?['slalom','gap']:[]),...(k>16?['overunder']:[])]),...WORLDS.slice(0,w).flatMap(x=>x.fresh),...W.fresh.slice(0,1+Math.floor((k-1)/4))])];
  const fresh=W.fresh[Math.min(W.fresh.length-1,Math.floor((k-1)/(25/W.fresh.length)))],use=k===25?W.fresh.slice(-2):goal==='kits'?['kit','kit','kit']:[!w&&k<4?['weave','halflogs','logs'][k-1]:fresh];if(goal==='kits')may.push('kit');
  return{id:String(n).padStart(3,'0'),n,world:W.id,place:k,goal,hard:+hard.toFixed(3),speed:+(9+e*.3+hard*1.4).toFixed(2),seconds:k===25?150+e*4:Math.round(62+e*3.2+WAVE[k-1]*26),known,may:[...new Set(may)],use:[...new Set(use)].length===use.length?use:use}}
export const allowed=(o,k)=>o.may.includes(k)||o.use.includes(k);
export const size=o=>o.seconds;
export const set=(o,k,t,rand)=>({t:+clamp(t+(rand()-.5)*.14).toFixed(2),n:PATTERNS[k].ask<.2?3:k==='kit'||k==='fork'||k==='ravine'||k==='hedge'||k==='plank'||k==='wind'||k==='updraft'||k==='tunnel'?1:2+Math.floor(rand()*2.4+t),side:rand()<.5?-1:1});
export function cost(o,k,s){const key=k+s.t+s.n;let c=secsOf.get(key);if(c===undefined){c=PATTERNS[k].make(()=>{},10,s,()=>.5)/10;secsOf.set(key,c)}return c}
export const curve=u=>clamp(.15+.75*u+.22*Math.sin(u*Math.PI*6)-(u>.93?.3:0));
export const build=(o,st)=>({id:o.id,n:o.n,world:o.world,place:o.place,goal:o.goal,speed:o.speed,hard:o.hard,rival:+mix(.8,.93,o.hard).toFixed(3),steps:st.map(s=>({is:s.is,set:{...s.set}}))});
export const level=p=>({id:p.id,speed:p.speed,goal:p.goal,rival:p.rival,segs:p.steps.map(s=>[s.is,s.set.t,s.set.n,s.set.side])});
// who tries, in which order: a perfect player, a normal one, a beginner
export const least=6,tries=16;const WHO=['sharp','steady','new','steady','new','sharp','steady','new','steady','steady','new','sharp','steady','new','steady','steady'],MAY={sharp:0,steady:1,new:4};
const cache=new WeakMap();
export function attempt(o,p,k){let c=cache.get(p);if(!c)cache.set(p,c=[]);if(c[k])return c[k];const who=WHO[k],r=play(level(p),who,k*7+1,Math.max(240,o.seconds*2.4)),lost=p.goal==='race'&&!r.ok;return c[k]={...r,who,ok:who==='new'&&lost&&r.falls<=4+o.hard*5?true:r.ok&&r.falls<=MAY[who]+(who==='new'?Math.round(o.hard*5):who==='steady'&&o.hard>.55?1:0)}} // a beginner may lose a race, and may fall more often in the last lands: a fire is never far
export function measure(o,p,R){const A=R.filter(r=>r.who!=='sharp'),mins=A.reduce((a,r)=>a+r.secs,0)/60||1;return{secs:Math.round(R[0].secs),trips:+(A.reduce((a,r)=>a+r.trips+r.falls*2,0)/mins).toFixed(1),berries:+(R.reduce((a,r)=>a+r.berries,0)/R.length).toFixed(2),kinds:new Set(p.steps.map(s=>s.is)).size}}
export function rules(o,p,m,R){const F=[],bad=(kind,at)=>F.push({kind,at,must:true}),S=p.steps;S.forEach((s,i)=>{if(i&&S[i-1].is===s.is&&!(s.is==='kit'))bad('twice',i)});
  const know=new Set(o.known);S.forEach((s,i)=>{if((PATTERNS[s.is].needs??[]).some(n=>!know.has(n)))bad('too early',i);teaches(s.is).forEach(f=>know.add(f))});for(const u of o.use)if(!S.some(s=>s.is===u))bad('left out',u);
  const T=layout(level(p));if(T.lanterns<3)bad('no lantern');const secs=m?.secs??S.reduce((a,s)=>a+cost(o,s.is,s.set),0)+6;if(secs<o.seconds*.85)bad('too short');if(secs>o.seconds*1.3)bad('too long');
  if(R){const sharp=R.filter(r=>r.who==='sharp');if(sharp.some(r=>r.falls||!r.ok))bad('not possible',where(p,sharp.find(r=>r.falls||!r.ok)));if(R.length>3&&Math.max(...R.map(r=>r.lanterns))<R[0].of-1)bad('lantern out of reach')}return F}
const where=(p,r)=>{const T=layout(level(p)),s=r?.events?.findLast(e=>e.k==='trip'||e.k==='back')?.s??r?.at??0;let i=0;for(const m of T.marks)if(m.s<=s)i=m.i;return i};
// where people stumble most: the seat of the fault
export function stumbles(p,R){const T=layout(level(p)),C=p.steps.map(()=>0),V=p.steps.map(()=>0);for(const r of R){p.steps.forEach((s,i)=>V[i]++);for(const x of r.hits??[]){let i=0;for(const m of T.marks)if(m.s<=x+1)i=m.i;C[i]++}}return{C,V}}
export function weak(o,p,R){const {C}=stumbles(p,R),top=C.indexOf(Math.max(...C)),m=measure(o,p,R),want=aim(o),F=[];if(R.some(r=>!r.ok))F.push({kind:'falls',at:top});if(m.trips>want*2+1.8)F.push({kind:'too hard',at:top});if(m.trips<want*.2-.2)F.push({kind:'too easy',at:C.indexOf(Math.min(...C))});return F}
export const pieces=(p,R)=>{const {C,V}=stumbles(p,R),o={};p.steps.forEach((s,i)=>{const q=o[s.is]??=[0,0];q[0]+=Math.max(0,V[i]-C[i]);q[1]+=C[i]});return o};
const aim=o=>mix(.05,1.2,o.hard); // stumbles in a minute, set from the first 40 levels that were tried
export const soft=(o,p,m)=>clamp(1-Math.abs(Math.log((m.trips+1)/(aim(o)+1)))/2)*.6+.25*clamp(m.kinds/Math.min(8,o.may.length))+.15*clamp(m.berries*1.3);
export const cell=(o,p,m)=>`${Math.round(m.secs/12)}|${Math.min(6,Math.round(m.trips/1.5))}|${m.kinds>>1}`;
export const fixes={falls:['softer','calm before','another'],'too hard':['softer','calm before','another'],'too easy':['harder','another','one more'],'not possible':['softer','another','turn'],'too short':['one more','one more of the wanted'],'too long':['one less'],twice:['another','apart'],'too early':['another','teach first'],'left out':['put in'],'no lantern':['one more','another'],'lantern out of reach':['turn','another'],dull:['harder','another','turn'],any:['another','turn','softer']};
export function fix(name,o,p,f,rand){const S=p.steps.map(s=>({is:s.is,set:{...s.set}})),i=typeof f.at==='number'&&f.at<S.length?f.at:Math.floor(rand()*S.length),s=S[i],near=()=>{const L=Object.keys(PATTERNS).filter(k=>allowed(o,k)&&k!==S[i-1]?.is&&k!==S[i+1]?.is&&k!==s.is&&(PATTERNS[k].needs??[]).every(n=>o.known.includes(n))).sort((a,b)=>Math.abs(PATTERNS[a].ask-PATTERNS[s.is].ask)-Math.abs(PATTERNS[b].ask-PATTERNS[s.is].ask));return pick(L.slice(0,4),rand)??'rest'};
  const at=()=>{let j=1+Math.floor(rand()*(S.length-1));return j},put=(j,k,t=o.hard)=>S.splice(j,0,{is:k,set:set(o,k,t,rand)});
  if(name==='softer'){s.set.t=+Math.max(0,s.set.t-.22).toFixed(2);if(s.set.n>2)s.set.n--}else if(name==='harder')for(const q of rand()<.5?[s]:S)q.set.t=+Math.min(1,q.set.t+.2).toFixed(2);
  else if(name==='calm before'){if(S[i-1]?.is!=='rest'&&s.is!=='rest')put(i,'rest')}else if(name==='another'){if(o.use.includes(s.is)&&S.filter(q=>q.is===s.is).length<2){s.set=set(o,s.is,Math.max(0,s.set.t-.15),rand)}else{const k=near();S[i]={is:k,set:set(o,k,s.set.t,rand)}}}
  else if(name==='turn'){s.set.side*=-1;s.set.n+=rand()<.5&&s.set.n>2?-1:0}else if(name==='one more'){const j=at(),k=near();if(S[j-1]?.is!==k&&S[j]?.is!==k)put(j,k)}else if(name==='one more of the wanted'){const j=Math.max(2,at()),k=pick(o.use,rand);if(S[j-1]?.is!==k&&S[j]?.is!==k)put(j,k)}
  else if(name==='one less'){const L=S.map((q,j)=>j).filter(j=>j&&!(o.use.includes(S[j].is)&&S.filter(q=>q.is===S[j].is).length<2)&&S[j-1]?.is!==S[j+1]?.is);if(L.length)S.splice(pick(L,rand),1)}else if(name==='apart'){const k=near();put(i,k)}
  else if(name==='teach first'){const n=(PATTERNS[s.is].needs??[]).find(n=>!o.known.includes(n)),k=Object.keys(PATTERNS).find(k=>PATTERNS[k].teaches===n&&allowed(o,k));if(k&&S[0].is!==k)put(0,k,o.hard*.3)}else if(name==='put in'){if(typeof f.at!=='string')return p;const j=Math.max(1,Math.floor(S.length*.45));put(j,f.at)}
  return build(o,S)}
export const words=(o,p)=>{const W=WORLDS.find(w=>w.id===o.world),r=rng(seedOf('words'+o.id)),A=W.from[(o.place-1)%W.from.length],B=W.to[(o.place*3+1)%W.to.length];return{
  letter:{id:`trails.letter-${o.id}`,ask:'Write the letter the fox carries on this trail. One or two short sentences.',about:`Land: ${W.title}. Trail ${o.place} of 25${o.goal==='race'?', a race against a hare':o.goal==='dusk'?', the dark comes behind you':o.goal==='kits'?', lost kits wait on the way':''}. From ${A} to ${B}. ${W.about}`,words:{min:25,max:130,end:true,unique:'letter',not:['Pipkin']},usual:W.usual[(o.place-1)%W.usual.length]}}};
export const examples=[['weave','halflogs','logs','rest','logs','slalom','rest','halflogs','logs'],['rest','logs','gap','weave','branches','overunder','rest','slalom','gap'],['halflogs','slalom','lanes','rest','rollers','logs','weave','overunder','lanes'],['weave','plank','gap','rest','stones','halflogs','plank','rest','stones'],['logs','mushroom','rest','hedge','slalom','branches','rest','ravine','overunder'],['rest','ice','slalom','weave','wind','rest','crossing','ice','wind']];
// what the game reads: one line for each level. Letters come from the desk, or from the usual ones until somebody writes a better one
export function ship(have,desk,{writeFileSync},all){const by=new Map(have.map(x=>[x.id,x])),out=[];for(let n=1;n<=COUNT;n++){const o=order(n),x=by.get(o.id)??all?.(o);if(!x)throw Error(`level ${n} is not made yet`);const W=WORLDS.find(w=>w.id===o.world),q=words(o,x).letter,a=desk.get(q.id);out.push({goal:x.goal,speed:x.speed,rival:x.rival,segs:level(x).segs,from:W.from[(o.place-1)%W.from.length],to:W.to[(o.place*3+1)%W.to.length],letter:a?.answer??q.usual})}
  writeFileSync(new URL('../../src/trails/levels.json',import.meta.url),'[\n'+out.map(x=>JSON.stringify(x)).join(',\n')+'\n]\n');return out.length+' levels written'}
