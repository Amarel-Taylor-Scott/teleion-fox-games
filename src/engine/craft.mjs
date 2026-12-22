// Making things, the chest, and what made things do. It sits beside the simulation and only uses its public parts:
// world.pack, take, drop, eat, heroInfo, fires, nest. A world in which nobody makes anything runs exactly as before.
const {hypot,min,max}=Math,real=(o,k)=>o.below(k).filter(t=>!o.types[t].abstract);
export const PLACE={hands:'Anywhere',fire:'At a campfire',bench:'At a workbench'};
export const recipes=o=>real(o,'Recipe').map(id=>{const R=o.part(id,'Recipe'),m=o.edges(id,'makes')[0];return{id,where:R.where,order:R.order,item:m.to,n:m.data.count??1,needs:Object.fromEntries(o.edges(id,'made_with').map(e=>[e.to,e.data.count??1]))}}).sort((a,b)=>a.order-b.order);
// everything the graph knows about one item: who wants it, where it grows, what makes it, what it makes
export function facts(o,k){
  const inn=(t)=>real(o,'Realm').filter(r=>Object.values(o.part(r,'Scatter')?.items??{}).some(i=>i&&(i.type===t||o.isA(i.type,t)))),from=[];
  for(const t of Object.keys(o.types))if(!o.types[t].abstract){const S=o.get(t).set;for(const [c,how] of [['Picks','pick'],['Pile','pounce'],['Prey','catch']])if(S[c]?.item===k){const r=inn(t);if(r.length)from.push({type:t,how,realms:r})}}
  if(k==='Timber')from.push({type:'Tree',how:'tail',realms:inn('Tree')});if(k==='Cobble')from.push({type:'Mineral',how:'tail',realms:inn('Mineral')});
  const place=t=>[...o.graph.to(t,'has_task'),...o.graph.to(t,'has_side')].map(e=>e.from).filter(p=>o.isA(p,'Realm')),T=real(o,'Task').map(id=>({id,...o.part(id,'Task'),realms:place(id)})).filter(t=>t.realms.length);
  return{wants:T.filter(t=>t.kind==='bring'&&t.item===k),gifts:T.filter(t=>t.gives===k),from,madeBy:recipes(o).filter(r=>r.item===k),goesInto:recipes(o).filter(r=>k in r.needs)}}
export const near=w=>{const p=w.player,d=e=>hypot(e.x-p.x,e.z-p.z);return{hands:true,fire:w.fires.find(f=>(f.on??true)&&w.o.isA(f.type,'Cottage')===false&&d(f)<4.2)??null,bench:w.bench&&d(w.bench)<3.4?w.bench:null,chest:w.nest?.on&&d(w.nest)<4.5?w.nest:null}};
export const have=(w,chest,k,at=near(w))=>(w.pack[k]??0)+(at.chest?chest[k]??0:0);
export function missing(w,chest,r,at=near(w)){return Object.entries(r.needs).filter(([k,n])=>have(w,chest,k,at)<n).map(([k,n])=>[k,n-have(w,chest,k,at)])}
export const slots=w=>w.heroInfo.Powers?.slots??6;
// why not: '' means it can be made here and now
export function why(w,chest,r,at=near(w)){if(w.arena)return'arena';if(missing(w,chest,r,at).length)return'needs';if(!at[r.where])return r.where;
  const left={...w.pack};for(const [k,n] of Object.entries(r.needs)){left[k]=(left[k]??0)-n;if(left[k]<=0)delete left[k]}return !(r.item in left)&&Object.keys(left).length>=slots(w)?'full':''}
export function make(w,chest,r){const at=near(w);if(why(w,chest,r,at))return false;for(const [k,n] of Object.entries(r.needs)){const a=min(n,w.pack[k]??0);if(a)w.drop(k,a);if(n>a){chest[k]-=n-a;if(chest[k]<=0)delete chest[k]}}w.take(r.item,r.n);w.did.make=(w.did.make??0)+1;return true}
export function move(w,chest,k,n,into){if(into){n=min(n,w.pack[k]??0);if(!n||!w.drop(k,n))return 0;chest[k]=(chest[k]??0)+n;return n}
  n=min(n,chest[k]??0);if(!n||!(k in w.pack)&&Object.keys(w.pack).length>=slots(w))return 0;w.pack[k]=(w.pack[k]??0)+n;chest[k]-=n;if(chest[k]<=0)delete chest[k];return n}
// use one thing: eat it, or start what it does. Returns what happened, or null
export function use(w,k){if(!(w.pack[k]>0)||w.arena)return null;if(w.o.part(k,'Food'))return w.eat(k)?{ate:k}:null;const U=w.o.part(k,'Useful');if(!U||U.does==='cloak')return null;if(!w.drop(k))return null;
  if(U.does==='sleep'){Object.assign(w.player,{rest:100,warm:w.heroInfo.Warm?.most??100});w.did.rest=true;w.say('sleep')}else (w.boost??={})[U.does]={left:U.secs,of:U.secs,item:k};return{used:k}}
// called right before every step. All changes are taken back and set again, so skills learned meanwhile are kept
export function tend(w,o={}){
  const H=w.heroInfo,p=w.player,B=w.boost??={},dt=1/60,K=w.kept??=[];for(const [c,f,was,set] of K.splice(0))if(H[c]&&H[c][f]===set)H[c][f]=was;
  const set=(c,f,v)=>{if(!H[c]||H[c][f]===undefined||H[c][f]===v)return;K.push([c,f,H[c][f],v]);H[c][f]=v},times=(c,f,x)=>x!==1&&set(c,f,(H[c]?.[f]??0)*x);if(w.arena)return;
  for(const [k,b] of Object.entries(B)){b.left-=dt;if(b.left<=0){delete B[k];w.say('spent',{item:b.item})}}
  const S=o.survival??'on',ease=S==='off'?0:S==='gentle'?.4:1;for(const k of ['food','drink','rest'])times('Needs',k,ease);times('Warm','loss',(S==='off'?0:S==='gentle'?.5:1)*(B.torch?0:w.pack.WarmCloak?.5:1));if(S==='off')Object.assign(p,{food:100,drink:100,rest:100});
  if(B.torch&&w.o.part(w.place,'Weather'))p.warm=min(H.Warm?.most??100,p.warm+3*dt);
  if(B.glide)set('Jump','glide',min(H.Jump?.glide||9,.9));if(B.climb){set('Jump','height',(H.Jump?.height??2)*3);if(p.vy>9)B.climb.used=true;if(B.climb.used&&p.vy<=0)B.climb.left=0}
  if(B.light&&w.tick%30===0)for(const e of w.secrets)if(e.on&&!e.known&&hypot(e.x-p.x,e.z-p.z)<16){e.known=true;w.say('known',{id:e.id})}
  // a tail against a tree or a rock shakes one piece loose. Each one gives again after a minute
  if(!w.gathering&&p.spin===1&&w.tailed!==w.shook){w.shook=w.tailed;let best=1.4,got=null;for(const L of w.solid.values())for(const s of L){const d=hypot(s.x-p.x,s.z-p.z)-s.r;if(d<best){const e=w.list[s.id],t=e?.type,k=!t?null:w.o.isA(t,'Tree')?'Timber':w.o.isA(t,'Mineral')?'Cobble':null;if(k&&!((e.shaken??-9e9)>w.tick-3600)){best=d;got=[e,k]}}}
    if(got&&(got[1] in w.pack||Object.keys(w.pack).length<slots(w))){got[0].shaken=w.tick;w.take(got[1],1)}}}
// a workbench stands beside the first fire of every land. It is added after everything else, so nothing else moves
export function bench(w){if(w.arena||w.star||w.bench||!w.o.types.Workbench||!w.o.isA(w.place,'Realm'))return null;const f=w.list.find(e=>w.info(e.type).Heat&&!w.o.isA(e.type,'Cottage')&&Math.abs(w.land.height(e.x,e.z)-w.water)>.4)??{x:0,z:-4};
  const free=(x,z)=>w.land.height(x,z)>w.water+.3&&w.list.every(e=>{const S=w.info(e.type).Solid;return !S||hypot(e.x-x,e.z-z)>S.radius*e.size+1.5})&&hypot(x-w.start[0],z-w.start[1])>2.5;
  for(let r=3.2;r<16;r+=1.2)for(let i=0;i<12;i++){const a=i*2.4+r,x=f.x+Math.cos(a)*r,z=f.z+Math.sin(a)*r;if(!free(x,z))continue;const seed=w.rand;w.rand=()=>.5;const e=w.add('Workbench',x,z,Math.atan2(x-f.x,z-f.z));w.rand=seed;w.wall(e,w.info('Workbench').Solid);return w.bench=e}return null}
