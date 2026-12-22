// Light as a graph. A lamp gives light to its mirrors, a mirror sends it to one place, and where it arrives it goes on.
// The links (shines_to) are data. Only which way each mirror looks belongs to the running world.
const {atan2,hypot,PI}=Math;
export function relay(w){if(w.net)return w.net;const o=w.o,at={},N=w.net={at,aim:new Map(),lit:new Set(),done:new Set()};
  const L=w.list.filter(e=>w.info(e.type).Relay);for(const e of L)at[e.type]=e;const R=e=>w.info(e.type).Relay,out=e=>o.links(e.type,'shines_to').filter(t=>at[t]),right=e=>out(e).find(t=>o.between(e.type,'shines_to',t).data?.right);
  for(const e of L){if(!R(e).lamp){ // mirrors stand on the highest ground close by
      let b=[e.x,e.z,-99];for(let i=0;i<70;i++){const a=i*2.4,d=1.5*Math.sqrt(i),x=e.x+Math.cos(a)*d,z=e.z+Math.sin(a)*d,h=w.land.height(x,z);if(h>b[2])b=[x,z,h]}[e.x,e.z,e.y]=b;const n=out(e),good=n.indexOf(right(e));N.aim.set(e.id,(good+1+(e.id%(n.length-1||1)))%n.length)}
    else{e.fire=0;const f=w.add('TowerFire',e.x,e.z);f.y=e.y+R(e).head*e.size;f.on=false;e.flame=f}
    for(const t of w.list)if(t!==e&&t.on&&hypot(t.x-e.x,t.z-e.z)<(R(e).lamp?6:4.5)&&(o.isA(t.type,'Plant')||o.isA(t.type,'Mineral'))&&!w.info(t.type).Pushed)t.on=false}
  const head=e=>[e.x,e.y+R(e).head*e.size,e.z],goal=e=>at[out(e)[N.aim.get(e.id)]];
  N.from=tower=>{const C=[];let k=tower;for(;;){const p=L.find(e=>right(e)===k&&!R(e).lamp);if(!p)break;C.unshift(p);k=p.type}return C}; // the mirrors between the last lamp and this one
  N.good=e=>out(e)[N.aim.get(e.id)]===right(e);N.solve=tower=>{for(const e of N.from(tower))N.aim.set(e.id,out(e).indexOf(right(e)));N.done.add(tower)};
  N.turn=e=>{N.aim.set(e.id,(N.aim.get(e.id)+1)%out(e).length);N.flow()};
  N.flow=()=>{const seen=new Set(),rays=[],q=[];for(const e of L){const r=R(e);if(r.source||N.done.has(e.type)){seen.add(e.id);q.push(e)}if(!r.lamp){const g=goal(e);if(g)e.rot=atan2(-(g.x-e.x),-(g.z-e.z))}}
    while(q.length){const e=q.shift(),lamp=R(e).lamp,to=lamp?out(e).map(t=>at[t]).filter(t=>!R(t).lamp):[goal(e)];for(const g of to){if(!g)continue;rays.push([head(e),head(g)]);if(!seen.has(g.id)){seen.add(g.id);if(!R(g).lamp)q.push(g);else if(!R(g).source&&!N.done.has(g.type)){N.fresh=g}}}}
    N.lit=seen;w.rays=rays;const T=L.filter(e=>R(e).lamp);for(const e of T)e.flame.on=seen.has(e.id);w.dim=.44*(1-T.filter(e=>seen.has(e.id)&&!R(e).source).length/Math.max(1,T.length-1))};
  return N}
