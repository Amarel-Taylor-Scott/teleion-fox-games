// More ways to move and more that can go wrong. Everything is told by components (Bounce, Vent, Hurt, Swarm, Falls, Climb), so any place can use it.
// Rules for hazards: always a warning first, never a hit without a way out, never the end of a game. A hit costs rest and a moment.
const {sin,cos,hypot,atan2,PI,min,max,abs}=Math,clamp=(v,a=0,b=1)=>max(a,min(b,v)),D=(a,b)=>hypot(a.x-b.x,a.z-b.z);
export function prepare(w){const by=c=>w.list.filter(e=>w.info(e.type)[c]);w.hz={hurt:by('Hurt'),vent:by('Vent'),bounce:by('Bounce'),swarm:by('Swarm'),falls:by('Falls'),boost:by('Boost')};w.marks=[];w.friends=w.friends??new Set();
  for(const e of w.hz.falls){const b=w.add(w.info(e.type).Falls.body,e.x,e.z);b.on=false;b.held=true;e.rock=b;e.wait=1+e.seed*3}}
export function hurt(w,why,from,cost=12){const p=w.player,N=w.heroInfo.Needs;if(p.safe>0||p.ouch>0||w.law.calm||w.done||p.mode!=='walk'&&p.mode!=='climb'||w.power?.stone)return false;p.mode='walk';p.ouch=1.4;p.roll=0;const dx=p.x-from.x,dz=p.z-from.z,d=hypot(dx,dz)||1;p.kx=dx/d*9;p.kz=dz/d*9;if(p.vy<=0&&!p.swim){p.vy=5;p.y+=.05}
  if(N&&!w.arena&&N.rest+N.food>0){p.rest=max(4,p.rest-cost);p.food=max(4,p.food-cost*.3)}w.say('ouch',{why,x:p.x,y:p.y,z:p.z});return true}
// a trunk close enough to hold on to
function trunk(w,p){let b=.95,v=null;const c=Math.floor(p.x/8),k=Math.floor(p.z/8);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const s of w.solid.get((c+i)+','+(k+j))??[]){const e=w.list[s.id];if(!e||!w.o.isA(e.type,'Tree')||s.h<2.4)continue;const d=hypot(p.x-s.x,p.z-s.z)-s.r;if(d<b){b=d;v=s}}return v}
// before the ordinary step. True when this move takes the whole step.
export function before(w,input,p,I,dt){
  input={...input,x:input.x??0,z:input.z??0};
  p.safe=max(0,(p.safe??0)-dt);p.ouch=max(0,(p.ouch??0)-dt);const len=hypot(input.x??0,input.z??0),jump=!!input.jump&&!p.jumpWas;p.jumpWas=!!input.jump;
  if(abs(p.kx??0)+abs(p.kz??0)>.2){p.x+=p.kx*dt;p.z+=p.kz*dt;const f=1-dt*6;p.kx*=f;p.kz*=f;w.push(p,.35)}
  if(p.mode==='climb'){const s=p.trunk,a0=atan2(p.x-s.x,p.z-s.z),need=!!I.Needs&&!w.arena;let up=0;if(len>.1){const to=-((input.x*(p.x-s.x)+input.z*(p.z-s.z))/(hypot(p.x-s.x,p.z-s.z)||1))/len;up=to>-.35?1:-1;p.ca=a0+(input.x*cos(a0)-input.z*sin(a0))/len*dt*1.3*(1-abs(to))}else p.ca=a0;
    const r=s.r+.32*p.size,g=w.land.height(p.x,p.z);p.x=s.x+sin(p.ca)*r;p.z=s.z+cos(p.ca)*r;p.y+=up*(w.o.isA(p.type,'Skitter')?5.2:3.3)*dt;p.rot=atan2(p.x-s.x,p.z-s.z);p.speed=0;p.vy=0;p.air=0;p.dist+=abs(up)*dt*2.2;if(need)p.rest=max(0,p.rest-dt*(up?4:1.5));w.did.climb=true;
    const top=s.y-s.h*.1;if(p.y>=top){p.mode='walk';p.vy=9.5;p.y=top;p.held=true;p.kx=-sin(p.rot)*3;p.kz=-cos(p.rot)*3;w.did.crown=true;w.say('crown',{id:s.id})}
    else if(jump){p.mode='walk';p.vy=8.4;p.held=true;p.kx=sin(p.ca)*8;p.kz=cos(p.ca)*8;p.rot=atan2(-sin(p.ca),-cos(p.ca));w.say('jump')}
    else if(p.y<=g+.05||need&&p.rest<=0||w.actHeld){p.mode='walk';p.held=true}
    return true}
  // under the ground: a moving heap of earth. Trees, walls and thorns are above you
  const dig=!!input.dig&&!p.digWas;p.digWas=!!input.dig;
  if(p.mode==='dig'){p.under-=dt;p.safe=.2;const g=w.land.height(p.x,p.z),wet=g<w.water+.15;if(len>.1){const w0=atan2(-input.x,-input.z);let d=w0-p.rot;while(d>PI)d-=2*PI;while(d<-PI)d+=2*PI;p.rot+=clamp(d,-1,1)*dt*7;p.speed+=(6.4-p.speed)*dt*6}else p.speed*=1-dt*6;
    const ox=p.x,oz=p.z;p.x-=sin(p.rot)*p.speed*dt;p.z-=cos(p.rot)*p.speed*dt;w.edge(p);if(w.land.height(p.x,p.z)<w.water+.15){p.x=ox;p.z=oz;p.speed=0}p.y=w.land.height(p.x,p.z)-1.1*p.size;p.air=0;p.vy=0;p.dist+=p.speed*dt;if(I.Needs)p.rest=max(0,p.rest-dt*2.4);
    if((dig||jump)&&p.under<5.6||p.under<=0||wet||I.Needs&&p.rest<=0){p.mode='walk';p.y=w.land.height(p.x,p.z)+.05;p.vy=8.2;p.held=true;w.push(p,.35);w.did.dig=true;w.say('digout',{x:p.x,y:p.y,z:p.z})}return true}
  if(p.mode!=='walk')return false;
  if(dig&&!w.arena&&!p.swim&&p.air<.2&&p.rest>8&&!w.law.ice){const g=w.land.height(p.x,p.z);if(abs(p.y-g)<.3&&g>w.water+.2){p.mode='dig';p.under=6;p.curl=0;w.say('digin',{x:p.x,y:g,z:p.z});return true}w.tell('The ground is too wet or too hard here.')}
  if(jump&&p.air>.25&&p.leap<=0&&!p.swim&&w.law.solid!==false){const s=trunk(w,p);if(s&&p.y<s.y-1){p.mode='climb';p.trunk=s;p.ca=atan2(p.x-s.x,p.z-s.z);p.held=true;w.say('grab',{id:s.id});return true}}
  if(p.roll>0){const g=w.land.height(p.x,p.z),a=w.land.height(p.x-sin(p.rot)*1.2,p.z-cos(p.rot)*1.2),down=(g-a)/1.2;p.roll-=dt;p.safe=max(p.safe,.12);p.turned=(p.turned??0)+dt*11;
    if(down>.13&&input.curl!==false&&w.curlDown&&p.roll<.2){p.roll=.2;p.slide=min(1,(p.slide??0)+dt*2);w.did.slide=true}else if(p.roll<.2)p.slide=max(0,(p.slide??0)-dt*3);
    p.speed=max(p.speed,12+6*(p.slide??0));if(len>.1){const w0=atan2(-input.x,-input.z);let d=w0-p.rot;while(d>PI)d-=2*PI;while(d<-PI)d+=2*PI;p.rot+=clamp(d,-1,1)*dt*2.6}if(p.roll<=0){p.slide=0;p.turned=0}}
  return false}
// called when the curl button goes down: running, it is a roll; standing, it stays what it was
export function roll(w,p){if(p.roll>0||p.speed<4.4||p.air>.2||p.swim||p.mode!=='walk'||p.rest<6)return false;p.roll=.56;p.turned=0;p.slide=0;if(w.heroInfo.Needs&&!w.arena&&w.heroInfo.Needs.rest>0)p.rest=max(0,p.rest-2.5);w.did.roll=true;w.say('roll');return true}
export function after(w,p,I,dt){const H=w.hz,t=w.tick*dt;w.marks.length=0;if(!H)return;const flying=p.mode==='fly';
  for(const e of H.bounce)if(e.on&&p.vy<=0&&D(e,p)<w.info(e.type).Bounce.radius*e.size){const top=e.y+w.info(e.type).Platform.height*e.size;if(abs(p.y-top)<.14&&p.fell>.05){p.vy=w.info(e.type).Bounce.power*(w.heldJump?1.25:1);p.y=top+.06;p.held=true;e.squash=1.6;w.did.bounce=true;w.say('boing',{id:e.id})}}
  p.fell=p.air>.15||p.vy<-1?min(1,(p.fell??0)+dt):p.vy>0?p.fell??0:0;
  for(const e of H.bounce)if(e.squash>0)e.squash=max(0,e.squash-dt*3);
  for(const e of H.vent){if(!e.on||D(e,p)>40)continue;const V=w.info(e.type).Vent,c=(t+e.seed*V.every)%V.every;e.steam=c<V.lasts?1:c>V.every-.9?.25:0;if(e.steam===.25)w.marks.push([e.x,e.z,1.5,1-(V.every-c)/.9,0]);if(e.steam===1&&D(e,p)<1.55*e.size&&p.y<w.land.height(e.x,e.z)+5&&!flying){p.vy=max(p.vy,V.power);p.y=max(p.y,p.y+.05);p.held=true;p.warm=min(I.Warm?.most??100,p.warm+dt*30);if(!e.gave){e.gave=true;w.did.vent=true;w.say('steam',{id:e.id})}}else if(e.steam!==1)e.gave=false}
  for(const e of H.hurt)if(e.on&&!(p.roll>0)){const Q=w.info(e.type).Hurt;if(hypot(e.x-p.x,e.z-p.z)<Q.radius*e.size+.25*p.size&&p.y<e.y+Q.height*e.size)hurt(w,Q.why,e,Q.cost)}
  // bees: the nest gives honey, and a reason to run
  for(const e of H.swarm)if(e.on&&(e.struck===w.tick||e.struck===w.tick-1)&&!(e.quiet>w.tick)){const Q=w.info(e.type).Swarm;e.quiet=w.tick+60*70;w.take(Q.item);w.bees={x:e.x,y:e.y+1.4,z:e.z,t:Q.secs,wait:.9};w.say('bees',{id:e.id})}
  if(w.bees){const b=w.bees,d=hypot(b.x-p.x,b.z-p.z);b.t-=dt;b.wait-=dt;if(b.wait<0){const v=6.7*dt/(d||1);b.x+=(p.x-b.x)*min(1,v);b.z+=(p.z-b.z)*min(1,v)}b.y+=(p.y+.9*p.size-b.y)*dt*3;if(b.wait<0&&d<.9&&!p.swim)hurt(w,'bees',b,9);if(b.t<=0||p.swim&&d<3||d>22){w.bees=null;w.say('beesgone')}}
  // loose stone and ice: a shaking shadow, then the fall
  for(const e of H.falls){if(!e.on)continue;const Q=w.info(e.type).Falls,b=e.rock,d=D(e,p);if(e.drop===undefined||e.drop===null){e.wait-=dt;if(e.wait<=0&&d<9){const q=d<4?p:{x:e.x+(p.x-e.x)/d*4,z:e.z+(p.z-e.z)/d*4};e.drop=0;e.tx=q.x-sin(p.rot)*p.speed*.35;e.tz=q.z-cos(p.rot)*p.speed*.35;b.x=e.tx;b.z=e.tz;b.on=false}else if(e.wait<-1)e.wait=0;if(b.on&&(b.stay-=dt)<=0)b.on=false;continue}
    e.drop+=dt;const g=w.land.height(e.tx,e.tz),u=e.drop/1.25;if(u<1)w.marks.push([e.tx,e.tz,1.75,u,1]);if(e.drop>.85){b.on=true;b.y=g+max(0,(1.25-e.drop)/.4)**1*13;b.roll=e.drop*3}if(e.drop>=1.25){b.y=g;b.stay=2.2;w.say('crash',{x:e.tx,y:g,z:e.tz});if(hypot(e.tx-p.x,e.tz-p.z)<1.75+.2*p.size&&p.y<g+2)hurt(w,Q.why,{x:e.tx,z:e.tz},14);e.drop=null;e.wait=Q.every*(.7+.6*w.rand())}}
  // fruits that change you for a while. Bitten off, they grow back
  for(const e of H.boost){if(e.on){if(D(e,p)<1.25+.3*p.size&&abs(e.y-p.y)<2.4&&p.mode!=='dig'){const B=w.info(e.type).Boost;e.on=false;e.back=w.tick+60*50;w.power={...B,t:B.secs,type:e.type};w.did.boost=true;w.say('boost',{type:e.type,id:B.id,title:B.title,text:B.text})}}else if(e.back&&w.tick>e.back&&(!e.when||e.when===w.time)){e.on=true;e.back=0}}
  const B=w.power;if(B){B.t-=dt;if(B.t<=0){w.power=null;w.say('boostend',{id:B.id})}}const want=p.size0*(w.law.size??1)*(w.power?.size??1);p.size+=(want-p.size)*min(1,dt*5);if(abs(want-p.size)<.004)p.size=want;
  if(w.power?.stone)p.safe=max(p.safe,.2);
  // big paws break stone
  if(w.power?.smash&&p.leap>0&&p.leap<.45)for(const e of w.list)if(e.on&&D(e,p)<2.6&&/Boulder/.test(e.type)&&!w.info(e.type).Pushed){e.on=false;w.unwall(e);w.take('Cobble');w.say('smash',{x:e.x,y:e.y,z:e.z,id:e.id})}
  // a river takes you along
  if(p.swim&&w.terrain.river>0&&abs(p.x-w.land.river(p.z))<w.terrain.river){p.z+=1.7*dt;if(!w.did.current){w.did.current=true;w.say('current')}}
  // lightning looks for a place near you, and says so first
  if(w.weather?.storm_cold>0&&w.rain>.6&&!w.arena){w.boltIn=(w.boltIn??3)-dt;if(!w.bolt&&w.boltIn<=0){const a=w.rand()*2*PI,r=2+w.rand()*7;w.bolt={x:p.x+cos(a)*r,z:p.z+sin(a)*r,t:0}}if(w.bolt){const b=w.bolt;b.t+=dt;w.marks.push([b.x,b.z,2.4,min(1,b.t/1.3),2]);if(b.t>1.3){w.say('bolt',{x:b.x,y:w.land.height(b.x,b.z),z:b.z});if(hypot(b.x-p.x,b.z-p.z)<2.5&&!w.fires.some(f=>D(f,p)<3))hurt(w,'lightning',b,16);w.bolt=null;w.boltIn=5+w.rand()*6}}}
  // lie still for a while, and somebody comes to see you
  if(p.curl>.95&&!w.arena&&w.time!=='dream'){p.still=(p.still??0)+dt;if(p.still>2.2&&!w.guest){let b=16,v=null;for(const e of w.movers)if(e!==p&&e.on&&!e.held&&!e.goal&&w.o.isA(e.type,'Mammal')&&!w.o.isA(e.type,'Canine')&&w.info(e.type).Move.run>0&&!w.info(e.type).Act&&w.graph.one(e.id,'follows')===undefined){const d=D(e,p);if(d<b&&d>1.2){b=d;v=e}}if(v){w.guest=v;v.pace=2.4;v.came=false}}
    const g=w.guest;if(g){const a=atan2(g.x-p.x,g.z-p.z),r=1.15*p.size+.35*g.size;g.goal=[p.x+sin(a)*r,p.z+cos(a)*r];g.flee=0;if(g.came){w.prompt={text:'Ask your friend to come along',e:g};if(w.act){w.act=false;g.goal=null;w.guest=null;p.still=-99;w.join(g);g.buddy=60*120+w.tick;w.buddies=[...(w.buddies??[]),g];w.say('buddy',{id:g.id,type:g.type});return}}if(!g.came&&D(g,p)<r+.55){g.came=true;p.rest=min(100,p.rest+10);const first=!w.friends.has(g.type);w.friends.add(g.type);w.did.friend=true;w.say('friend',{id:g.id,type:g.type,first})}}}
  else{p.still=0;if(w.buddies?.length)for(const b of w.buddies.slice())if(b.buddy<w.tick){w.leave(b);b.home=[b.x,b.z];w.buddies.splice(w.buddies.indexOf(b),1);w.say('goodbye',{id:b.id,type:b.type})}if(w.guest){w.guest.goal=null;w.guest=null}}}
