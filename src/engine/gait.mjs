// How animals move. Plain functions: no drawing, no ground, no clock of its own, no Math.random.
// gait(e, want, dt, A, r) is called once per animal and step. It sets e.rot, e.speed, e.dist, e.head, e.hopY, e.squash, e.pose.
//   want = {x, z, speed, why}   why: 'stroll' 'flee' 'follow' 'shelter' 'goal' 'rest'
//   A    = the animal's components (Move {walk, run, turn, hop}, Wander, Fly)        r() = a seeded random number, 0 to 1
// The ideas: the head turns first and the body follows. Starting is slower than stopping. A walk wanders and pauses.
// Fright is freeze, then go, then look back. A hop is push, arc and landing. No two animals share a rhythm.
const {atan2,sqrt,abs,min,max,sin,cos,imul,PI}=Math,TAU=2*PI;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,wrap=a=>{a=(a+PI)%TAU;return a<0?a+PI:a-PI};
const trait=(id,k,s)=>{let h=imul((id|0)+1,374761393)^imul(k+7,668265263)^imul((s*1e6)|0,1274126177);h=imul(h^h>>>13,1103515245);h^=h>>>16;return(h>>>0)/4294967296};
export const TUNE={ // seconds, metres, radians. Chosen from general knowledge of animals, not fitted to film
  tempo:.24,height:.3,sentry:.25,             // spread between individuals; one in four keeps watch
  wander:.42,settle:.6,                       // how far a stroll bends, how fast it straightens
  walkFor:[3,9],pauseFor:[.6,2.6],hopFor:[.8,3.2],sitFor:[.3,1.5],restFor:[1.8,6],
  freeze:[.1,.48],lookBack:[1,2.6],zig:[.45,1.2],
  headMax:1.15,headFast:11,bodyLag:7,fleeLag:16 };
const span=(a,r)=>a[0]+r()*(a[1]-a[0]);
function start(e){const s=e.seed??0,t=k=>trait(e.id??0,k,s);e.head=0;e.hopY=0;e.squash=0;e.pose=null;
  return e.g={tempo:1+(t(1)-.5)*TUNE.tempo,high:1+(t(2)-.5)*TUNE.height,bold:t(3),sentry:t(4)<TUNE.sentry,side:t(5)<.5?-1:1,cyc:t(6),drift:(t(7)-.5)*.6,
    v:e.speed||0,av:0,hold:0,left:1+t(8)*5,act:null,actT:t(9)*3,look:0,lookT:t(10)*2,zig:0,zigT:0,back:0,why:''}}
export function gait(e,want,dt,A,r){
  const M=A.Move,g=e.g??start(e),size=e.size||1,why=want.why,hop=M.hop>0,flee=why==='flee',stroll=why==='stroll',moving=want.speed>0&&want.x!=null;
  if(why!==g.why){ // a new reason to move
    if(flee){g.hold=span(TUNE.freeze,r)*(1.25-g.bold);g.zigT=0}
    else if(g.why==='flee'){g.back=stroll||!moving?span(TUNE.lookBack,r):0;g.hold=0}
    else if(!stroll)g.hold=0;
    g.why=why}
  let goal=0,d=0,face=null,pose=null;
  if(moving){
    const dx=want.x-e.x,dz=want.z-e.z,far=dx*dx+dz*dz;let to=atan2(-dx,-dz);goal=why==='follow'?want.speed:want.speed*g.tempo;
    if(flee){
      if(g.hold>0){g.hold-=dt;goal=0;pose='alert';face=clamp(wrap(to+PI-e.rot),-TUNE.headMax,TUNE.headMax)} // ears up, eyes on the danger
      else{if((g.zigT-=dt)<=0){g.zigT=span(TUNE.zig,r);g.side=-g.side;g.zig=g.side*(hop||size<.7?.34+r()*.34:.07+r()*.12)}to+=g.zig}
    }else if(stroll){
      g.drift+=-g.drift*TUNE.settle*dt+TUNE.wander*sqrt(dt)*(r()+r()+r()-1.5)*2;to+=g.drift*min(1,far/9);if(far<2)goal*=.6;
      if(g.back>0){g.back-=dt;goal=0;pose='alert';face=g.side*TUNE.headMax}
      else if(g.hold>0){g.hold-=dt;goal=0;pose=g.act}
      else if((g.left-=dt)<=0&&!A.Fly){g.left=span(hop?TUNE.hopFor:TUNE.walkFor,r);g.hold=span(hop?TUNE.sitFor:TUNE.pauseFor,r);g.act=r()<(g.sentry?.75:.4)?'alert':'graze'}
    }
    d=wrap(to-e.rot);
    if(goal>0)goal*=1-(flee?.22:why==='follow'?.3:.6)*min(1,abs(d)/1.5); // slow down before a turn
  }
  const contact=clamp(.38-.014*g.v,.24,.38),air=hop&&g.cyc>contact&&g.v>.05;
  if(goal<g.v){if(!air||flee)g.v=max(goal,g.v-(flee?M.run*3:M.run*1.1+2.5)*dt)}                          // nobody brakes in the air
  else if(goal>g.v)g.v=min(goal,g.v+(flee?M.run*3.2:why==='follow'?M.run*1.6+2:M.run*.5+1.2)*dt);
  if(goal===0&&g.v<.03)g.v=0;
  if(g.v===0&&goal===0){ // standing: a small life of its own
    g.av=0;e.speed=0;e.squash*=1-min(1,dt*9);if(e.hopY>0){e.hopY=max(0,e.hopY-dt*1.6);if(e.hopY===0)g.cyc=0}
    if(g.back>0&&!moving){g.back-=dt;pose='alert';face=g.side*TUNE.headMax}
    else if(pose===null){
      const still=M.run===0||A.Wander&&A.Wander.radius===0;
      if((g.actT-=dt)<=0){g.actT=span(TUNE.restFor,r);const q=r();g.act=still?null:g.sentry?(q<.7?'alert':'graze'):q<.46?'graze':q<.72?'alert':q<.88&&size<1.6&&M.turn>=4?'sit':null}
      pose=g.act}
  }else{
    // the body follows the head: a turn builds up and dies down, and is wider at speed
    const gain=flee?6:why==='follow'?5:2.6,cap=why==='follow'?M.turn:min(M.turn*.9,.6+M.turn/(.6+g.v)),w=clamp(d*gain,-cap,cap);
    g.av+=(w-g.av)*min(1,dt*(flee||why==='follow'?TUNE.fleeLag:TUNE.bodyLag));e.rot+=g.av*dt;
    if(A.Fly){e.speed=g.v;e.hopY=0;e.squash=0}
    else if(hop){
      const step=(.42+.17*g.v)*max(.6,size);g.cyc+=max(g.v,.25)*dt/step;if(g.cyc>=1)g.cyc-=1;
      if(g.cyc<contact){const q=g.cyc/contact;e.hopY=0;e.squash=q<.55?-.7*(1-q/.55):.55*(q-.55)/.45;e.speed=g.v*.35}
      else{const u=(g.cyc-contact)/(1-contact);e.hopY=M.hop*g.high*4*u*(1-u)*min(1,.35+.65*g.v/M.walk);e.squash=.5*(1-u);e.speed=g.v*(1-contact*.35)/(1-contact)}
    }else{
      const leap=flee&&g.v>M.run*.55?(M.turn<6&&M.run>7?.45:.09)*size*g.high:0,step=leap>.2?3.1*size:size*(.55+.22*g.v);g.cyc+=g.v*dt/step;if(g.cyc>=1)g.cyc-=1;
      if(leap>0){const u=(g.cyc-.34)/.66;e.hopY=u>0?leap*4*u*(1-u):0;e.squash=u>0?.3*(1-2*u):-.35*(1-g.cyc/.34);e.speed=g.v}
      else{e.hopY=.018*size*(1-cos(2*TAU*g.cyc))*min(1,g.v);e.squash=0;e.speed=g.v*(1+.05*sin(2*TAU*g.cyc))}
    }
  }
  // the head: into the turn, on the danger, down to the grass, or idly about
  if(face===null){if(pose==='graze')face=0;else if(g.v>0&&goal>0)face=clamp(d,-TUNE.headMax,TUNE.headMax);else{if((g.lookT-=dt)<=0){g.lookT=.7+r()*2.1;g.look=(r()-.5)*(pose==='alert'?2.2:1.1)}face=g.look}}
  e.head+=(face-e.head)*min(1,dt*TUNE.headFast);e.pose=pose;e.dist+=e.speed*dt;
}
// The caller moves the animal: x -= sin(rot)*speed*dt, z -= cos(rot)*speed*dt.
