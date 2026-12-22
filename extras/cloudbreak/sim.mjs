// The rules of Cloudbreak: Four Skies. No drawing, no clock, no storage. x runs along the flight, y is height, in metres.
export const dt=1/120,STEP=2,HULL=1.15;
const {sin,cos,abs,min,max,floor,round,PI,sign,hypot,exp,atan2}=Math,TAU=2*PI;
export const clamp=(v,a=0,b=1)=>max(a,min(b,v)),mix=(a,b,k)=>a+(b-a)*k,ease=k=>k*k*(3-2*k);
export const rng=s=>{let n=(Math.imul(s|0,1103515245)+231771)>>>0;return()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)};

export const CRAFT={
  heli:{name:'Rescue helicopter',text:'Hovers. Lowers a winch to people in trouble',act:'Winch',cruise:11.5},
  glider:{name:'Light glider',text:'No engine. Dive for speed, climb on rising air, drop the mail',act:'Mail',cruise:14},
  plane:{name:'Stunt plane',text:'Fast. Hold to loop. Close calls fill the boost',act:'Boost',cruise:21}
};
export const REGIONS={
  lakes:{name:'Pine Lakes',text:'Balloons drift up and down'},
  canyon:{name:'Amber Canyon',text:'Narrow gates of rock, warm rising air'},
  peaks:{name:'Cloud Peaks',text:'Air climbs the slopes and falls behind them'},
  coast:{name:'Storm Coast',text:'Gusts. A cloud glows before it strikes'}
};
export const ORDER=['lakes','canyon','peaks','coast'];
export const MODES={run:{name:'Normal',hearts:3,wide:1},easy:{name:'Easy',hearts:5,wide:1.3},calm:{name:'Calm',hearts:0,wide:1.3}};
export const MISSIONS=[
  {id:'first',name:'First flight',craft:'heli',region:'lakes',len:560,goal:'feathers',need:15,text:'Follow the gold feathers to the landing place'},
  {id:'ledge',name:'The ledge',craft:'heli',region:'canyon',len:620,goal:'people',put:2,need:2,text:'Two climbers wait on ledges. Stop above them and lower the winch'},
  {id:'mail',name:'Morning mail',craft:'glider',region:'lakes',len:760,goal:'mail',put:5,need:3,text:'Drop 3 parcels on the round marks'},
  {id:'rise',name:'Rising air',craft:'glider',region:'canyon',len:1000,goal:'reach',text:'No engine. Ride the warm air to the hut at the end'},
  {id:'loops',name:'Over the top',craft:'plane',region:'lakes',len:1200,goal:'loops',need:3,text:'Hold to climb until you are upside down. Fly 3 loops'},
  {id:'narrow',name:'Narrow places',craft:'plane',region:'canyon',len:1300,goal:'feathers',need:36,text:'Collect 36 feathers between the rocks'},
  {id:'hut',name:'Snowed in',craft:'heli',region:'peaks',weather:'snow',len:880,goal:'people',put:4,need:3,text:'Bring 3 people out of the snow. The slopes push you'},
  {id:'summit',name:'Summit post',craft:'glider',region:'peaks',len:1000,goal:'mail',put:6,need:4,text:'Drop 4 parcels. Rising slopes lift you'},
  {id:'cables',name:'Between the cables',craft:'plane',region:'peaks',len:1500,goal:'close',need:10,text:'Pass 10 times close to rock, balloon or cable car'},
  {id:'boats',name:'Sailors at sea',craft:'heli',region:'coast',weather:'rain',len:900,goal:'people',put:5,need:4,text:'Lift 4 sailors from their boats'},
  {id:'stormpost',name:'Storm post',craft:'glider',region:'coast',weather:'rain',len:1100,goal:'mail',put:7,need:5,text:'Drop 5 parcels between the gusts'},
  {id:'through',name:'Through the storm',craft:'plane',region:'coast',weather:'storm',len:1700,goal:'feathers',need:50,text:'Collect 50 feathers. Do not fly under a glowing cloud'}
];

// ---- the land, made piece by piece. y is a line that can always be flown; rock stays away from it.
export class Course{
  constructor({seed=1,craft='heli',region=null,len=Infinity,mode='run',weather=null,put=0,goal=null}){
    Object.assign(this,{seed,craft,only:region,len,mode,put,goal,R:rng(seed*31+7),lo:[],hi:[],mid:[],where:[],x:0,y:20,f:14,rings:[],chutes:[],people:[],marks:[],warm:[],foes:[],clouds:[],zones:[],plots:[]});this.fixed=weather;
    this.span=len===Infinity?CRAFT[craft].cruise*38:Infinity;this.count=0;this.enter(0);this.flat(26,20,13);if(goal==='first')0;this.grow(500)}
  enter(x){const n=this.zones.length,r=this.only??ORDER[(n+(this.seed%4+4)%4*0)%4],k=this.R();this.zones.push({x,region:r,index:n,weather:this.fixed??(n===0?'clear':{lakes:k<.6?'clear':'mist',canyon:'clear',peaks:k<.65?'snow':'clear',coast:k<.35?'storm':'rain'}[r])});this.region=r}
  zone(x){let z=this.zones[0];for(const q of this.zones)if(q.x<=x)z=q;return z}
  get hard(){return clamp(this.x/(this.len===Infinity?4200:this.len*2.6))}
  // carry the line on: to height y over d metres, floor f below it, roof c above it (0: open sky). plain: no bumps
  walk(d,y,f,c=0,plain=0,c0=c,c1=c){const n=max(1,round(d/STEP)),y0=this.y,f0=this.f,s=this.seed*.37;for(let i=0;i<n;i++){const k=ease((i+.5)/n),m=mix(y0,y,k),g=mix(f0,f,k),x=this.x,room=max(0,g-6),bump=plain?0:room*(.34*sin(x*.071+s)+.2*sin(x*.163+s*2)+.1*sin(x*.41+s));this.mid.push(m);const low=max(0,m-g+min(bump,g-5.2));this.lo.push(low);this.hi.push(c?m+mix(c0,c1,ease((i+.5)/n)):Infinity);this.where.push(this.zones.length-1);this.x+=STEP}this.y=y;this.f=f}
  flat(d,y,f){this.walk(d,y,f,0,1)}
  ring(x,n=4,rise=0){for(let i=0;i<n;i++){const q=x+i*4.4;this.rings.push({x:q,dy:rise*sin(PI*i/(n-1||1))})}}
  height(d,span=8){const R=this.R,g=this.craft==='glider';let y=this.y+(g?-.095*d+(R()-.6)*2:(R()*2-1)*min(span,d*.3));if(y<13)y=13+R()*5*(g?.3:1);if(y>40)y=36-R()*8;return y}
  grow(to){while(this.x<min(to,this.len+160)){
      if(this.x>=this.len-70){if(!this.pad){this.flat(50,18,15);this.pad=this.len;this.flat(200,18,14.5)}else this.flat(60,18,14.5);continue}
      if(this.x-this.zones.at(-1).x>this.span){this.enter(this.x);this.open(46);continue}
      this.piece()}
    // rings sit on the line once the line is known
    for(const r of this.rings)if(r.y===undefined)r.y=this.at(this.mid,r.x)+r.dy}
  open(d=36){const y=this.height(d),x=this.x;this.walk(d,y,12+this.R()*8);if(this.R()<.75)this.ring(x+8,min(5,floor(d/7)),this.R()<.4?3:0);if(this.R()<.4)this.chute(x+d*.7)}
  chute(x){this.chutes.push({x,dy:(this.R()<.5?-1:1)*(1.5+this.R()*3)})}
  lift(){ // warm air: a wide column that birds circle in
    const x=this.x,d=52,to=min(37,this.y+15+this.R()*4);this.warm.push({x:x+20,w:this.craft==='glider'?14:11,top:max(to+7,36),v:this.craft==='glider'?12.5:6});this.walk(12,this.y-1,15);this.walk(24,to,16+to*.25);this.walk(d-36,to,16);this.ring(x+12,4);for(let i=0;i<3;i++)this.rings.push({x:x+20,dy:6+i*4.2})}
  piece(){
    const R=this.R,g=this.region,h=this.hard,W=MODES[this.mode].wide,c=this.craft,tight=mix({heli:7.6,glider:10,plane:8.2}[c],{heli:5.3,glider:7.8,plane:6.1}[c],h)*W;this.count++;
    // tasks are spread evenly over a mission
    if(this.put&&this.done!==this.put){const n=this.done??0,x=this.len*(.13+.74*(n+.5)/this.put);if(this.x>x){this.done=n+1;this.task();return}}
    if(this.len===Infinity&&this.count%7===5&&c!=='plane'){this.task();return}
    if(c==='glider'&&this.y<(g==='coast'?27:23)||g==='canyon'&&R()<.12){this.lift();return}
    const r=R();if(this.count%5===4){this.open(44);return}
    if(g==='canyon'){if(r<.6){const y=this.height(18,7);const big=tight+24;this.walk(20,y,tight+1,tight,0,big,tight);this.walk(8+R()*12,y,tight,tight);this.walk(16,y,12,tight,0,tight,big);if(R()<.7)this.ring(this.x-32,4)}else if(r<.8)this.needle(tight);else this.open(30)}
    if(g==='lakes'){if(r<.5)this.balloon(h);else if(r<.68)this.needle(tight);else if(r<.8){this.walk(16,this.height(16),22);this.walk(24,this.y,24)}else this.open(34)}
    if(g==='peaks'){if(r<.45){const y=this.height(26,9);this.walk(20,y,tight*.95);this.walk(20,this.height(20,6),18)}else if(r<.72)this.cable(h);else if(r<.85)this.needle(tight);else this.open(36)}
    if(g==='coast'){if(r<.42)this.thunder();else if(r<.7)this.needle(tight);else if(r<.85){const y=this.height(18,7);const big=tight+24;this.walk(20,y,tight+3,tight,0,big,tight+.6);this.walk(12,y,tight+.6,tight+.6);this.walk(14,y,13,tight,0,tight+.6,big)}else this.open(38)}}
  needle(t){const y=this.height(16,7);this.walk(12,y,t+3);this.walk(5,y,t*.72,0,1);this.walk(12,y,15);if(this.R()<.5)this.ring(this.x-22,3,2)}
  balloon(h){const R=this.R,d=30,x=this.x,y=this.height(d),up=R()<.5?1:-1,r=2.7,amp=1.2+1.3*h;this.walk(d,y,17);const m=this.at(this.mid,x+d*.55),off=r+HULL+2.6*MODES[this.mode].wide+amp;let q=m+up*off;if(q-r-amp<this.at(this.lo,x+d*.55)+1)q=m+off;this.foes.push({kind:'balloon',x:x+d*.55,y:q,r,amp,p:R()*6,hue:floor(R()*5)});if(h>.35&&R()<.5)this.foes.push({kind:'balloon',x:x+d*.55+9,y:m-(q-m)*1.1>this.at(this.lo,x+d*.55+9)+6?m-(q-m)*1.1:m+off+8,r,amp,p:R()*6,hue:floor(R()*5)});this.ring(x+d*.3,4)}
  cable(h){const R=this.R,x=this.x,d=54,y=this.height(d,6);this.walk(d,y,18);const up=R()<.55,side=(4.4+HULL+1.6)*MODES[this.mode].wide,line={x0:x+6,x1:x+d-6};const Y=q=>this.at(this.mid,q)+(up?side:-side);line.y0=Y(line.x0);line.y1=Y(line.x1);line.sag=0;let worst=0;for(let q=line.x0;q<=line.x1;q+=2){const l=mix(line.y0,line.y1,(q-line.x0)/(line.x1-line.x0)),e=up?this.at(this.mid,q)+side-l:l-(this.at(this.mid,q)-side);worst=max(worst,e)}line.y0+=up?worst:-worst;line.y1+=up?worst:-worst;for(let i=0;i<2;i++)this.foes.push({kind:'car',line,p:i*.5,v:.05+.03*h,r:1.7,x:line.x0,y:line.y0});this.ring(x+16,5)}
  thunder(){const x=this.x,d=34,y=this.height(d,6);this.walk(d,y,16);this.clouds.push({x:x+20,y:y+19,w:3.4,every:this.craft==='plane'?6.4:4.8,p:this.R()*4.8});this.ring(x+8,4)}
  task(){const c=this.craft,x=this.x,R=this.R;if(c==='heli'){const y=max(17,this.height(22,5)),sea=this.region==='coast'||this.region==='lakes'&&R()<.5;this.walk(18,y,sea?y:13.5,0,sea?1:0);const f=sea?y:11.5;this.walk(6,y,f,0,1);const px=this.x+5;this.walk(12,y,f,0,1);this.walk(12,y,14);this.people.push({x:px,y:max(0,y-f),boat:sea,got:false})}
    else if(c==='glider'){const y=this.height(26,2);this.walk(16,y,12.5);const px=this.x+7;this.walk(14,y,12.5,0,1);this.walk(14,y-1,14);this.marks.push({x:px,y:max(0,y-12.5)})}else this.open(30)}
  at(a,x){const q=clamp((x-1)/STEP,0,a.length-1.001),i=floor(q),k=q-i,p=a[i],n=a[i+1];return p===Infinity||n===Infinity?k<.5?p:n:p+(n-p)*k}
  low(x){return this.at(this.lo,x)}high(x){return this.at(this.hi,x)}
}
// where a moving thing is at time t
export function foeAt(f,t){if(f.kind==='balloon'){f.at={x:f.x,y:f.y+f.amp*sin(t*.8+f.p)}}else{const u=(t*f.v+f.p)%1,k=u<.5?u*2:2-u*2;f.at={x:mix(f.line.x0,f.line.x1,k),y:mix(f.line.y0,f.line.y1,k)-1.9}}return f.at}
// a cloud: 0 quiet, 0..1 glowing, 2 striking
export function strike(c,t){const q=(t+c.p)%c.every;return q<1.5?q/1.5:q<1.85?2:0}

export class Flight{
  constructor({seed=1,craft='heli',mode='run',mission=null,start=0}={}){
    const M=mission?MISSIONS.find(m=>m.id===mission):null;if(M)craft=M.craft;Object.assign(this,{seed,craft,mode,mission:M,C:CRAFT[craft],t:0,clock:0,x:10,y:20,vx:CRAFT[craft].cruise*.8,vy:0,a:0,V:15,ux:0,uy:0,act:false,hearts:MODES[mode].hearts,most:MODES[mode].hearts,points:0,feathers:0,streak:0,meter:0,shield:0,guard:0,hurt:0,boost:0,rope:0,down:false,carry:null,hook:null,parcels:[],cool:0,turn:0,combo:0,near:0,nearT:9,stall:false,end:'',events:[],front:-60,ri:0});
    this.stats={feathers:0,people:0,chutes:0,mail:0,bulls:0,loops:0,close:0,hits:0,boosts:0,dist:0,warm:0,zones:1,missions:0};
    this.course=new Course({seed,craft,mode,...(M?{region:M.region,len:M.len,weather:M.weather,put:M.put??0,goal:M.goal}:{})});this.zone=this.course.zones[0]}
  emit(kind,x={}){this.events.push({kind,x:this.x,y:this.y,...x})}
  get score(){return floor(this.stats.dist)+this.points}
  get progress(){const M=this.mission;return M?{feathers:this.stats.feathers,people:this.stats.people,mail:this.stats.mail,loops:this.stats.loops,close:this.stats.close,reach:0}[M.goal]:0}
  // the air at a place: warm columns, slopes, gusts. The streaks on screen are moved by this same function.
  wind(x,y){const C=this.course,z=C.zone(x);let wx=0,wy=0;for(const w of C.warm){const d=abs(x-w.x);if(d<w.w&&y<w.top+6)wy+=w.v*ease(1-(d/w.w)**2)*clamp((w.top+6-y)/8)}
    if(z.region==='peaks'){const s=(C.low(x+4)-C.low(x-4))/8;wx+=2;wy+=clamp(s*7,-3,5)*exp(-max(0,y-C.low(x))/11)}
    if(z.region==='coast'){const g=this.gust(this.t);wx-=.5+4.5*g;wy-=1.7*g}if(z.region==='lakes')wx+=.8;if(z.region==='canyon')wx+=.4;return{x:wx,y:wy}}
  gust(t){const q=t%8;return q<5?0:ease(clamp((q-5)/1.1))*ease(clamp((8-q)/1.1))}
  action(on){if(this.end)return;this.act=on;if(!on)return;
    if(this.craft==='heli'){this.down=!this.down;this.emit(this.down?'winch':'reel')}
    if(this.craft==='glider'&&this.cool<=0){this.cool=.7;this.parcels.push({x:this.x,y:this.y-1,vx:this.vx*.92,vy:min(0,this.vy*.5)-1,t:0});this.emit('drop')}
    if(this.craft==='plane'&&this.meter>=.34&&this.boost<=0){this.meter-=.34;this.boost=1.5;this.stats.boosts++;this.emit('boost')}}
  // where a parcel dropped now would land
  aim(){let x=this.x,y=this.y-1,vx=this.vx*.92,vy=min(0,this.vy*.5)-1,t=0;const p=[];while(y>this.course.low(x)&&t<5){vy-=14*.05;vx*=.985;x+=vx*.05;y+=vy*.05;t+=.05;p.push([x,y])}return{x,y,p}}
  hit(why,push){if(this.guard>0)return;if(this.shield){this.shield=0;this.guard=1.4;this.emit('shield');this.vy=push*7;return}
    this.guard=1.8;this.hurt=.45;this.stats.hits++;this.combo=0;this.streak=0;if(this.mode!=='calm')this.hearts--;this.emit('hurt',{why});if(this.craft==='plane'){this.a=push*.35;this.turn=0}if(this.craft==='glider'){this.a=push*.3;this.V=max(this.V,13)}this.vy=push*9;if(this.mode!=='calm'&&this.hearts<=0){this.end='lost';this.why=why;this.emit('lost')}}
  fly(){
    const w=this.wind(this.x,this.y),{ux,uy}=this;
    if(this.craft==='heli'){const hold=this.down||this.rope>.4||this.carry,want=hold?ux*5:ux<-.2?mix(11.5,-5,-ux):mix(11.5,17,max(0,ux)),up=uy>0?uy*9.5:uy<0?uy*11:hold?0:-3.4;
      let pull=0;if(hold&&!ux){const p=this.course.people.find(p=>!p.got&&abs(p.x-this.x)<7);if(p)pull=clamp((p.x-this.x)*1.6,-4,4)}
      this.vx+=(want+pull-this.vx)*dt*(hold?3.2:1.7);this.vy+=(up-this.vy)*dt*3;const k=hold?.18:.6;this.x+=(this.vx+w.x*k)*dt;this.y+=(this.vy+w.y*k)*dt;this.a+=(clamp(-this.vx*.018+.12*(uy>0),-.3,.25)-this.a)*dt*5}
    if(this.craft==='glider'){if(this.V<6.6)this.stall=true;if(this.V>9.5)this.stall=false;const want=this.stall?-.6:uy>0?.62*uy:uy<0?.72*uy:-.075,rate=1.9*clamp(this.V/11,.4,1.1);this.a+=clamp(want-this.a,-rate*dt,rate*dt);this.V+=(-9*sin(this.a)-.0046*this.V*this.V+ux*1.2)*dt;this.V=clamp(this.V,5,31);this.vx=this.V*cos(this.a);this.vy=this.V*sin(this.a);this.x+=(this.vx+w.x*.7)*dt;this.y+=(this.vy+(w.y<0?w.y*.45:w.y))*dt;if(w.y>4)this.stats.warm+=dt}
    if(this.craft==='plane'){const fast=this.boost>0,v=(fast?33:21+ux*4)-5*sin(this.a);this.V+=(v-this.V)*dt*2.2;let da;if(uy)da=uy*2.35;else{let e=atan2(sin(-.1-this.a),cos(-.1-this.a));if(abs(this.turn)>PI*.8&&abs(this.turn)<TAU)e=sign(this.turn)*max(.5,TAU-abs(this.turn));da=clamp(e*3,-2.35,2.35)}
      this.a+=da*dt;this.turn+=da*dt;if(abs(this.turn)>=TAU-.12){this.turn=0;this.a=atan2(sin(this.a),cos(this.a));this.stats.loops++;this.points+=200;this.meter=min(1,this.meter+.34);this.emit('loop')}if(!uy&&abs(atan2(sin(this.a),cos(this.a)))<.25){this.turn=0;this.a=atan2(sin(this.a),cos(this.a))}
      this.vx=this.V*cos(this.a);this.vy=this.V*sin(this.a);this.x+=(this.vx+w.x*.35)*dt;this.y+=(this.vy+w.y*.35)*dt;if(this.x<12){this.x=12}}
    if(this.y>54){this.y=54;this.vy=min(0,this.vy);if(this.craft!=='plane')this.a=min(this.a,0)}if(this.x<6)this.x=6}
  step(){
    if(this.end)return;this.clock++;this.t+=dt;const C=this.course,x0=this.x;for(const k of ['guard','hurt','boost','cool'])if(this[k]>0)this[k]=max(0,this[k]-dt);this.fly();C.grow(this.x+420);this.stats.dist=max(this.stats.dist,this.x-10);
    const z=C.zone(this.x);if(z!==this.zone){this.zone=z;this.stats.zones++;this.points+=500;if(this.hearts<this.most)this.hearts++;this.emit('zone',{z})}
    // rock
    const lo=C.low(this.x),hi=C.high(this.x);let room=min(this.y-lo,hi-this.y);
    if(this.y-HULL<lo){this.hit(lo<=.05?'water':'rock',1);this.y=max(this.y,lo+HULL);if(this.vy<0)this.vy=5;if(this.craft==='glider'&&this.a<.15)this.a=.25;if(this.craft==='plane'&&sin(this.a)<.1){this.a=.35;this.turn=0}}
    if(this.y+HULL>hi){this.hit('rock',-1);this.y=min(this.y,hi-HULL);if(this.vy>0)this.vy=-4;if(this.craft!=='heli'&&sin(this.a)>0){this.a=-.25;this.turn=0}}
    if(this.end)return;
    for(const f of C.foes){if((f.line?.x1??f.x)<this.x-12||(f.line?.x0??f.x)>this.x+90)continue;const p=foeAt(f,this.t),d=hypot(p.x-this.x,p.y-this.y)-f.r;room=min(room,d);if(d<HULL*.85)this.hit(f.kind,this.y>=p.y?1:-1)}
    for(const c of C.clouds){if(abs(c.x-this.x)>70)continue;const k=strike(c,this.t);if(k===2&&!c.lit){c.lit=true;if(abs(c.x-this.x)<60)this.emit('bolt',{c})}if(k!==2)c.lit=false;if(k===2&&abs(this.x-c.x)<c.w*.75&&this.y<c.y)this.hit('bolt',-1)}
    if(this.end)return;
    // passing close pays, if you get away with it
    const v=hypot(this.vx,this.vy);this.nearT+=dt;if(room<HULL+2.8&&room>HULL*.85&&v>8&&this.guard<=0&&!this.down){this.near+=dt;this.nearT=0;this.points+=v*dt*.6;if(this.craft==='plane')this.meter=min(1,this.meter+dt*.12)}else if(this.near>0&&this.nearT>.14){if(this.guard<=0&&this.near>.05){this.combo=min(9,this.combo+1);this.stats.close++;const pay=30*this.combo;this.points+=pay;this.meter=min(1,this.meter+(this.craft==='plane'?.17:.2));this.emit('close',{pay,combo:this.combo})}this.near=0}
    if(this.nearT>7)this.combo=0;if(this.craft!=='plane'&&this.meter>=1&&!this.shield){this.meter=0;this.shield=1;this.emit('luck')}
    // things to take
    for(let i=this.ri;i<C.rings.length;i++){const r=C.rings[i];if(r.x>this.x+6)break;if(r.x<this.x-14&&i===this.ri){if(!r.got)this.streak=0;this.ri++;continue}if(!r.got&&hypot(r.x-this.x,r.y-this.y)<2.9){r.got=true;this.feathers++;this.stats.feathers++;this.streak++;this.points+=10*(1+min(4,floor(this.streak/8)));this.emit('feather',{x:r.x,y:r.y})}}
    for(const c of C.chutes){if(c.y===undefined)c.y=C.at(C.mid,c.x)+c.dy;if(!c.got&&hypot(c.x-this.x,c.y-this.y)<3.4){c.got=true;this.stats.chutes++;this.points+=300;this.emit('chute',{x:c.x,y:c.y})}}
    // winch
    if(this.craft==='heli'){const top=this.y-1.3,free=max(0,top-lo-.2),P=C.people;this.rope=clamp(this.rope+(this.down&&!this.carry?9:-7)*dt,0,min(12.5,free));this.hook={x:this.x+.2-clamp(this.vx*.05,-.6,.6)*this.rope*.25,y:top-this.rope};
      if(this.down&&!this.carry)for(const p of P)if(!p.got&&abs(p.x-this.hook.x)<1.9&&abs(p.y+1+(p.boat?.6:0)-this.hook.y)<1.9){p.got=true;this.carry=p;this.down=false;this.emit('hooked')}
      if(this.carry&&this.rope<.3){this.carry=null;this.stats.people++;this.points+=500;this.emit('rescue')}}
    // mail
    for(const p of this.parcels){if(p.done)continue;p.t+=dt;p.vy-=14*dt;p.vx*=1-.3*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;const l=C.low(p.x);if(p.y<=l+.4){p.y=l+.4;p.done=true;const m=C.marks.filter(m=>!m.got).sort((a,b)=>abs(a.x-p.x)-abs(b.x-p.x))[0],d=m?abs(m.x-p.x):99;if(d<4.6){m.got=true;const bull=d<1.7;this.stats.mail++;if(bull)this.stats.bulls++;this.points+=bull?500:300;this.emit('mail',{bull,x:p.x,y:p.y})}else this.emit('thud',{x:p.x,y:p.y})}}
    if(this.parcels.length>12)this.parcels.shift();
    // the storm wall behind an endless flight
    if(!this.mission&&this.mode!=='calm'){const go=this.C.cruise*mix(.5,.8,clamp(this.x/6000));this.front=max(this.front+go*dt,this.x-150);if(this.front>this.x-7){this.hit('front',1);this.front=this.x-60;this.vx=max(this.vx,14)}}
    if(this.mission&&this.x>=this.mission.len){const M=this.mission,ok=M.goal==='reach'||this.progress>=M.need;this.end=ok?'won':'short';if(ok){this.stats.missions=1;this.stars=1+(this.stats.hits===0)+(this.extra()?1:0);this.points+=1000}this.emit(this.end)}}
  // the third star asks for a little more than the task
  extra(){const M=this.mission,s=this.stats;return{feathers:s.feathers>=M.need*1.4,people:s.people>=M.put&&s.feathers>=8,mail:s.mail>=M.put-(M.put>5?1:0),reach:s.feathers>=20,loops:s.loops>=6,close:s.close>=M.need*1.8}[M.goal]}
}
export const EXTRA={feathers:M=>`${Math.ceil(M.need*1.4)} feathers`,people:M=>`Everyone home and 8 feathers`,mail:M=>`${M.put-(M.put>5?1:0)} parcels`,reach:()=>'20 feathers',loops:()=>'6 loops',close:M=>`${Math.ceil(M.need*1.8)} close calls`};

// ---- a pilot made of simple rules. It looks at the rock and the things in sight, never at the safe line.
export function pilot(F,{late=0}={}){
  const C=F.course,m=F.bot??={q:[]},c=F.craft,v=max(6,F.vx);let gap=null;
  const span=(x,near)=>{let lo=C.low(x)+HULL+.5,hi=min(C.high(x)-HULL-.5,50);const cut=[];for(const f of C.foes){const a=f.line?f.line.x0:f.x,b=f.line?f.line.x1:f.x;if(x<a-5||x>b+5)continue;if(f.line){const y=mix(f.line.y0,f.line.y1,clamp((x-a)/(b-a)))-1.9;cut.push([y-3.6,y+3.6])}else cut.push([f.y-f.amp-f.r-1.7,f.y+f.amp+f.r+1.7])}
    let L=[[lo,hi]];for(const [a,b] of cut)L=L.flatMap(([p,q])=>[[p,min(q,a)],[max(p,b),q]].filter(([p,q])=>q-p>1));return L.length?L.sort((p,q)=>dist(p,near)-dist(q,near)+(min(12,q[1]-q[0])-min(12,p[1]-p[0]))*.15)[0]:[lo,hi]},dist=([a,b],y)=>y<a?a-y:y>b?y-b:0;
  const look=c==='heli'?[.25,.7,1.2,1.7]:c==='glider'?[.3,.8,1.3,1.9,2.6]:[.3,.6,.95,1.35,1.8];let lo=-1e9,hi=1e9,near=F.y;look.forEach((s,i)=>{const w=span(F.x+v*s+(i?2:0),near);near=clamp(near,...w);const slack=s*(c==='heli'?6:c==='glider'?6:9);lo=max(lo,w[0]-(i<2?0:slack*.55));hi=min(hi,w[1]+(i<2?0:slack*.55))});
  if(lo>hi)lo=hi=(lo+hi)/2;let y=clamp(F.y,lo+.8,max(lo+.8,hi-.8)),ux=0;const r=C.rings.find(r=>!r.got&&r.x>F.x+3);if(r&&r.x<F.x+v*1.6)y=clamp(r.y,lo+.6,max(lo+.6,hi-.6));else if(c==='glider')y=clamp(max(F.y,30),lo+1,hi-1);
  let act=false;const cl=C.clouds.find(q=>q.x>F.x-3&&q.x-F.x<v*2.6);
  if(cl){const d=cl.x-F.x,sp=u=>c==='heli'?max(1.5,u<0?mix(11.5,-5,-u):mix(11.5,17,u))+F.wind(F.x,F.y).x*.6:c==='plane'?21+u*4:max(7,v+u*4),safe=u=>{const e=max(0,d)/sp(u);for(let k=-.42;k<=.42;k+=.12)if(strike(cl,F.t+max(0,e+k))===2)return false;return true};if(d>-2.6){const o=(c==='heli'?[0,1,-.35,-.6,-.75]:[0,1,-1,.5,-.5]).find(safe)??-1;if(c==='glider')y=o>0?lo+1:o<0?min(hi-1,F.y+9):y;else ux=o}}
  if(F.mission?.goal==='close'&&F.progress<F.mission.need+2&&F.t%5<3.4){let l=0;for(let d=0;d<=1.15;d+=.1)l=max(l,C.low(F.x+v*(d+late)));const calmGround=l-C.low(F.x+v*.3)<4.5;if(calmGround)y=clamp(l+HULL+1.9,lo+.2,max(lo+.2,hi))}
  if(c==='heli'){const p=C.people.find(p=>!p.got&&p.x>F.x-7&&p.x<F.x+26)??null;if(p||F.carry||F.rope>.5){if(p&&!F.carry){y=p.y+9.5;const d=p.x-F.x;ux=abs(d)<4&&F.down?0:clamp((d-F.vx*.65)*.25,-1,.2);if(!F.down&&abs(d)<3.5&&abs(F.vx)<4)act=true}else ux=0}else if(F.down)act=true}
  if(c==='glider'){const k=C.marks.find(k=>!k.got&&k.x>F.x-2&&k.x<F.x+60);if(k&&F.cool<=0&&abs(F.aim().x-k.x)<.9&&!F.parcels.some(p=>!p.done))act=true;const w=C.warm.find(w=>w.x+w.w>F.x&&w.x<F.x+16);if(w&&F.x>w.x-w.w*.7)y=min(hi-1,w.top)}
  let uy=0;if(c==='heli'){const e=y-F.y-F.vy*.3;uy=e>.35?clamp(e*.7,0,1):e<-1.4?clamp(e*.5,-1,0):0}
  if(c==='glider'){const want=clamp((y-F.y)/11,-.6,.5);uy=F.V<10.5&&want>0?-.12:want>0?want/.62:want/.72}
  if(c==='plane'){const M=F.mission,space=M?.goal==='loops'&&C.high(F.x)===Infinity;if(m.loop){uy=1;if(F.stats.loops>m.n)m.loop=false}else if(space&&F.stats.loops<M.need+3&&F.y-C.low(F.x)>8&&F.y<30&&abs(F.a)<.4){const clear=[-10,-5,0,5,10,14].every(d=>C.low(F.x+d)<F.y-2.5&&C.high(F.x+d)===Infinity)&&!C.foes.some(f=>(f.line?.x1??f.x)>F.x-16&&(f.line?.x0??f.x)<F.x+22);if(clear){m.loop=true;m.n=F.stats.loops;uy=1}}
    if(!m.loop){let A=F.a,Y=F.y;for(const q of m.q){A+=q[1]*2.35*dt;Y+=F.V*sin(A)*dt} // it knows what its own hands are still doing
    const want=clamp((y-Y)/9,-.75,.75),e=want-A;uy=abs(e)<.04?0.02*sign(e||1):clamp(e*3,-1,1)}}
  m.q.push([ux,uy,act]);if(m.q.length>late*120+1){const [a,b,d]=m.q.shift();F.ux=a;F.uy=b;if(d&&!m.held){F.action(true);F.action(false)}m.held=d}}
