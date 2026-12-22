// Hunts look for faults in the big fox game. Here a "good" thing is an unusual visit that ends without a fault. A visit with a fault goes to works/found.
// A step is something a restless player does. The engines put steps together that nobody would think of in this order.
import {mkdirSync,writeFileSync} from 'node:fs';import {onto} from '../../tools/sim.mjs';import {World,guide} from '../../src/engine/sim.mjs';
import {clamp,pick,rng,seedOf} from '../lib/belief.mjs';
export const id='hunts',about='strange visits to every land and small game, to find what breaks',COUNT=400,least=2,tries=3,good=45; // three visits are few, so "sure" stays low on purpose
const O=onto(),real=k=>O.below(k).filter(t=>!O.types[t].abstract).sort(),PLACES=[...real('Realm'),...real('StarWorld'),'Kingdom','KitMeadow',...real('Minigame')],HERO=['Rowan','Lark','Skitter','Tumble','Burdock'],DIM=['then','spirit','moon','tiny','mirror','frost','wind'];
const go=(w,a,run=true)=>({x:Math.sin(a),z:Math.cos(a),run});
export const steps={
 follow:{about:'does what the game asks',ask:.1,teaches:'here',act:w=>guide(w)},
 straight:{about:'runs straight on, into whatever comes',ask:.4,teaches:'edge',act:(w,m)=>go(w,m.a)},
 circle:{about:'runs in small circles',ask:.2,teaches:'here',act:(w,m,k)=>go(w,m.a+k*.05)},
 bounce:{about:'jumps all the time',ask:.4,teaches:'air',act:(w,m,k)=>({...go(w,m.a+k*.004),jump:k%30<12})},
 glide:{about:'jumps and holds on',ask:.45,teaches:'air',act:(w,m,k)=>({...go(w,m.a),jump:k%120<110})},
 roll:{about:'rolls again and again',ask:.5,teaches:'here',act:(w,m,k)=>({...go(w,m.a+k*.002),curl:k%50<6})},
 dig:{about:'goes under the ground and up again',ask:.6,teaches:'under',act:(w,m,k)=>({...go(w,m.a+k*.01),dig:k%160<3})},
 swim:{about:'heads for the river',ask:.5,teaches:'wet',act:(w,m)=>{const p=w.player,x=w.land.river(p.z)-p.x;return Math.abs(x)<200?{x:Math.sign(x),z:.2,run:true}:go(w,m.a)}},
 pester:{about:'uses everything, hits everything',ask:.4,teaches:'here',act:(w,m,k)=>({...go(w,m.a+Math.floor(k/90),k%180<90),act:k%8===0,tail:k%40<3,pounce:k%70<3})},
 turn:{about:'steps into another dimension',ask:.7,teaches:'laws',begin(w,m){if(!w.arena&&w.dims)w.turn(DIM[m.s%DIM.length])},act:(w,m)=>go(w,m.a)},
 home:{about:'comes back to the ordinary laws',needs:['laws'],ask:.6,teaches:'here',begin(w){if(!w.arena&&w.dims)w.turn('now')},act:w=>guide(w)},
 climb:{about:'jumps at the nearest tree',ask:.6,teaches:'air',act(w,m,k){const p=w.player;if(k%200===0||!m.t)m.t=w.list.filter(e=>e.on&&O.isA(e.type,'Tree')).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];if(!m.t)return go(w,m.a);const x=m.t.x-p.x,z=m.t.z-p.z,d=Math.hypot(x,z)||1;return{x:x/d,z:z/d,run:true,jump:k%60<20}}},
 still:{about:'does nothing at all',ask:.05,teaches:'here',act:()=>({})},
 flicker:{about:'presses everything at once, then nothing',ask:.8,teaches:'here',act:(w,m,k)=>k%14<7?{x:1,z:-1,run:true,jump:true,act:true,tail:true,pounce:true,curl:true,dig:true,call:true,sniff:true,spirit:k%140<4}:{}}
};
export const teaches=k=>[steps[k].teaches];
export function order(n){const r=rng(seedOf('hunt'+n)),names=Object.keys(steps).filter(k=>k!=='home');return{id:String(n).padStart(3,'0'),n,place:PLACES[n%PLACES.length],hero:HERO[(n*7)%5],hard:.35+.6*((n*37)%100)/100,seconds:40,known:['here'],use:[names[(n*5)%names.length]]}}
export const allowed=()=>true,size=o=>o.seconds,curve=u=>clamp(.3+.6*Math.abs(Math.sin(u*7))),set=(o,k,t,rand)=>({secs:3+Math.floor(rand()*5),a:+(rand()*6.28).toFixed(2),s:Math.floor(rand()*70)}),cost=(o,k,s)=>s.secs;
export const build=(o,st)=>({id:o.id,place:o.place,hero:o.hero,steps:st.map(s=>({is:s.is,set:{...s.set}}))});
const RUNS=new WeakMap();
export function attempt(o,p,n){let c=RUNS.get(p);if(!c)RUNS.set(p,c=[]);if(c[n])return c[n];const F=[],seen=new Set(),add=(kind,at,e={})=>{if(!seen.has(kind)){seen.add(kind);F.push({kind,at,...e})}};let w,moved=0,at=0;
  try{w=new World(O,p.place,'hunt'+n,{hero:p.hero,scale:.5,won:n%2?real('Minigame'):[]});
    for(const [i,s] of p.steps.entries()){at=i;const S=steps[s.is],m={...s.set};S.begin?.(w,m);for(let k=0;k<s.set.secs*60;k++){const q=w.player,x=q.x,z=q.z;w.step(S.act(w,m,k)??{});if(w.events.length>4000)add('too many events',i);if(w.events.length>200)w.events.length=0;moved+=Math.hypot(q.x-x,q.z-z);
      if(k%10)continue;if(![q.x,q.y,q.z,q.rot,q.speed].every(Number.isFinite)){add('not a number',i);throw Error('position is not a number')}
      const R=(w.land.rim??200)+3,g=w.land.height(q.x,q.z);if(w.land.slope?Math.abs(q.x)>R:Math.hypot(q.x,q.z)>R+ (w.land.scale>1?400:0))add('left the world',i,{x:q.x,z:q.z});if(q.mode!=='dig'&&q.y<g-.6&&!(w.time==='dream'))add('under the ground',i,{by:+(g-q.y).toFixed(2),x:+q.x.toFixed(1),z:+q.z.toFixed(1)});if(q.y>90)add('too high',i,{y:q.y});if(q.food<0||q.drink<0||q.rest<0||q.food>100.5)add('needs out of range',i);
      if(w.law?.solid!==false&&q.mode==='walk'&&!w.power?.stone)for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const v of w.solid.get(Math.floor(q.x/8+a)+','+Math.floor(q.z/8+b))??[]){const d=Math.hypot(v.x-q.x,v.z-q.z);if(!v.crawl&&d<v.r*.6&&q.y<v.y-v.h*.5-.3&&v.r>.35){const key='c'+v.id;m[key]=(m[key]??0)+1;if(m[key]>5)add('stands inside '+(w.list[v.id]?.type??'a wall'),i,{x:+q.x.toFixed(1),z:+q.z.toFixed(1)})}}
      for(const t of w.tasks)if(!(t.n<=t.count+1e-6)&&t.state!=='wait')add('counted too far: '+t.kind,i)}}
  }catch(e){add('broke: '+e.message.slice(0,60),at,{stack:e.stack?.split('\n').slice(1,3).join(' ').slice(0,160)})}
  return c[n]={ok:!F.length,F,moved,secs:p.steps.reduce((a,s)=>a+s.set.secs,0)}}
export const measure=(o,p,R)=>({place:p.place,hero:p.hero,meters:Math.round(R[0].moved),kinds:new Set(p.steps.map(s=>s.is)).size});
export const rules=(o,p)=>p.steps.length<4?[{kind:'too short',must:true}]:[];
export function weak(o,p,R){const F=R.flatMap((r,n)=>r.F.map(f=>({...f,try:n})));if(F.length){const d=new URL('../found/',import.meta.url);mkdirSync(d,{recursive:true});for(const f of F){const name=f.kind.replace(/[^a-zA-Z]+/g,'-').slice(0,50);writeFileSync(new URL(`${name}.${p.place}.json`,d),JSON.stringify({fault:f,place:p.place,hero:p.hero,seed:'hunt'+f.try,steps:p.steps},null,1)+'\n')}}return F.map(f=>({kind:'any',at:f.at,what:f.kind}))}
export const soft=(o,p,m)=>clamp(m.kinds/6)*.7+.3*clamp(m.meters/150),cell=(o,p,m)=>`${m.kinds}|${Math.round(m.meters/60)}`;
export const fixes={'too short':['one more'],any:['another','one more'],dull:['another','one more']};
export function fix(name,o,p,f,rand){const S=p.steps.map(s=>({is:s.is,set:{...s.set}})),K=Object.keys(steps).filter(k=>k!=='home'),k=pick(K,rand),q={is:k,set:set(o,k,.5,rand)};if(name==='one more'&&S.length<12)S.push(q);else S[Math.floor(rand()*S.length)]=q;return build(o,S)}
export const words=()=>({});export const examples=[['follow','bounce','climb','straight','dig','pester'],['straight','swim','roll','turn','bounce','home'],['pester','circle','glide','flicker','follow']];
