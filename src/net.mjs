// Online rooms, browser side. No dependencies. Nothing is stored on the device.
//
//   import {Net,arenaScore} from './net.mjs';
//   const net=new Net();                       // new Net({base:'https://...'}) when the page lives elsewhere
//
//   await net.create(mode, seed)  -> code      mode 'world' or 'party'. Makes a room and joins it. seed: text or number.
//                                              Text is hashed here and never sent. Use net.room.seed for the World.
//   await net.join(code)          -> room      Rejects with Error('none' | 'full' | 'offline' | 'busy').
//   net.send(player)                           Call every frame with the hero of the simulation. Sends at most 12 a second,
//                                              and nothing while the fox stands still.
//   net.others(now?)              -> [{i, name, look, x, y, z, rot, speed, dist, air, lean, spin, leap}]
//                                              Call every frame. Smooth, about 120 ms behind.
//   net.do(move, data?)                        Every other move, see the table in README.md. For example:
//                                              net.do('gesture',{g:'wave'})  net.do('roll')
//                                              True when it was sent, false when the line is down.
//   net.place(id)  net.task(id, n, done)       The host decides. For anybody else these become a request to the host.
//   net.on('event', fn)                       Every event, as {kind, ...data}, in order and before 'room'.
//   Net.saved()                                The room this tab was in less than a minute ago, or null. net.join(code, key) takes the seat back.
//   net.leave()                                Gives the seat back.
//   net.on(event, fn)             -> off()     Events below.
//
//   net.room   latest room, same for everybody: {mode, seed, phase, host, epoch, players:[{i,name,look,on,coins,stars,at}], ...}
//   net.me     my seat number      net.isHost     net.myTurn     net.code     net.state 'off'|'joining'|'on'|'retry'
//   net.now()  server time in ms   net.until(t)   ms left until a server time such as room.game.start
//   net.words  after joining: gestures, names, looks
//
// Events
//   'room'    (room)                 after every change
//   'join' 'leave' 'away' 'back' 'host'     ({i})
//   'place'   ({place})              'task' ({id, n, done})
//   'ask'     ({i, move, ...data})   host only: a friend asks. Agree by calling net.place or net.task.
//   'gesture' ({i, g})               also for my own
//   Party events are listed in PARTY.md. They all come through 'event'.
//   'build'   ({i, e, c})            blocks changed, also my own. c: cell, value, cell, value ...
//   'blocks'  ({e, after, c, next})  one piece of what is built here. Ask for the next with net.do('blocks',{e,after:next})
//   'no'      ({why, move})          a move was refused
//   'state'   (state)                'closed' (why)   why: left, lost, gone, full, moved, rules, silent
const TAB='fox-room',RATE=1000/12,BEHIND=120,KEEP=60000,PING=15000,JUMP=12,FIELDS=['x','y','z','rot','speed','dist','air','lean','spin','leap'],FINE=[100,100,100,1000,100,100,100,100,100,100];
const angle=a=>{a%=2*Math.PI;return a>Math.PI?a-2*Math.PI:a<-Math.PI?a+2*Math.PI:a};
const clock=()=>performance.now();
export const seedOf=t=>{if(Number.isInteger(t)&&t>=0&&t<2**32)return t;let h=2166136261;for(const c of String(t))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
// One number for a finished minigame. A win always beats a loss, a faster win beats a slower one.
// won: did they win. left: seconds left. part: how much of the task was done, 0 to 1, for those who did not win.
export const arenaScore=({won,left=0,part=0})=>won?300+Math.max(0,Math.floor(left)):Math.round(250*Math.min(1,Math.max(0,part)));

export class Net{
  #ws=null;#key=null;#on=new Map();#tracks=new Map();#last='';#next=0;#lostAt=0;#timers=new Set();#skew=null;#trip=1e9;#asked=0;#range=null;#lag=null;#tries=0;
  constructor({base=globalThis.location?.origin,WebSocket:W=globalThis.WebSocket}={}){this.base=base;this.W=W;this.state='off';this.room=null;this.me=null;this.code=null;this.words=null}
  get isHost(){return this.room!==null&&this.room.host===this.me}
  get myTurn(){return this.room?.phase==='roll'&&this.room.turn===this.me}
  static saved(){try{const v=JSON.parse(sessionStorage.getItem(TAB));return v&&Date.now()-v.t<KEEP?v:null}catch{return null}}
  #keep(on){try{on?sessionStorage.setItem(TAB,JSON.stringify({code:this.code,key:this.#key,mode:this.room?.mode,t:Date.now()})):sessionStorage.removeItem(TAB)}catch{}} // only this tab, gone when it closes
  on(k,f){(this.#on.get(k)??this.#on.set(k,new Set()).get(k)).add(f);return()=>this.#on.get(k).delete(f)}
  #say(k,v){for(const f of [...this.#on.get(k)??[]])try{f(v)}catch(e){console.error(e)}}
  #set(s){if(s!==this.state){this.state=s;this.#say('state',s)}}
  #later(ms,f){const t=setTimeout(()=>{this.#timers.delete(t);f()},ms);this.#timers.add(t);return t}
  now(){return this.#skew===null?Date.now():clock()+this.#skew}
  until(t){return t-this.now()}

  async create(mode,seed=Math.floor(Math.random()*2**32)){
    let r;try{r=await fetch(this.base+'/api/rooms',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode,seed:seedOf(seed)})})}catch{throw Error('offline')}
    if(!r.ok)throw Error(r.status===429||r.status===503?'busy':'bad');
    const {code}=await r.json();await this.join(code);return code
  }
  async join(code,key=null){
    if(this.state!=='off')this.leave();
    code=String(code).trim().toUpperCase();this.#set('joining');
    let r;try{r=await fetch(`${this.base}/api/rooms/${encodeURIComponent(code)}`)}catch{this.#set('off');throw Error('offline')}
    if(!r.ok){this.#set('off');throw Error(r.status===404?'none':'busy')}
    this.code=code;this.#key=key;this.#lostAt=0;this.#tries=0;
    try{await this.#open()}catch(e){this.#end();throw e}
    return this.room
  }
  #open(){return new Promise((yes,no)=>{
    const ws=this.#ws=new this.W(`${this.base.replace(/^http/,'ws')}/api/rooms/${this.code}/ws`,this.#key?['fox1',this.#key]:['fox1']);let in_=false,bye=null,ended=false;
    const late=this.#later(10000,()=>{end();ws.close()});
    const end=()=>{if(ended)return;ended=true;clearTimeout(late);this.#timers.delete(late);if(!in_)no(Error(bye==='gone'?'none':bye??'offline'));else if(this.#ws===ws)this.#dropped(bye)};
    ws.onmessage=({data})=>{if(this.#ws!==ws||ended||data==='pong')return;let m;try{m=JSON.parse(data)}catch{return}
      if(m.t==='bye'){bye=m.why;return}
      if(m.t==='welcome'){in_=true;clearTimeout(late);this.#timers.delete(late);this.#welcome(m);yes();return}
      this.#hear(m)};
    ws.onclose=end;ws.onerror=()=>{}
  })}
  #welcome(m){
    this.me=m.you;this.#key=m.key;this.#range=Object.values(m.pos);this.words={gestures:m.gestures,names:m.names,looks:m.looks};
    this.#lostAt=0;this.#tries=0;this.#last='';this.#tracks.clear();this.#lag=null;this.#trip=1e9;this.#skew=m.now-clock();this.room=m.room;this.#keep(true);
    clearInterval(this.beat);this.beat=setInterval(()=>{this.#put('ping');this.#askTime();this.#keep(true)},PING);this.beat.unref?.();
    for(const t of [0,300,900])this.#later(t,()=>this.#askTime());
    this.#set('on');this.#say('room',m.room)
  }
  #askTime(){this.#asked=clock();this.#put('{"t":"time"}')}
  #hear(m){
    if(m.t==='pos')return this.#track(m);
    if(m.t==='time'){const t=clock(),trip=t-this.#asked;if(trip<=this.#trip*1.2){this.#trip=trip;this.#skew=m.now+trip/2-t}return} // the quickest answer is the most exact
    if(m.t==='room'){const old=this.room;this.room=m.room;if(old&&old.epoch!==m.room.epoch){this.#tracks.clear();this.#last=''}
      for(const {kind,...e} of m.events){if(kind==='join'||kind==='back')this.#last='';if(kind==='leave'||kind==='away')this.#tracks.delete(e.i);this.#say(kind,e);this.#say('event',{kind,...e})} // a newcomer needs to hear where I stand
      return this.#say('room',m.room)}
    if(m.t==='gesture')return this.#say('gesture',{i:m.i,g:m.g});
    if(m.t==='build'||m.t==='blocks')return this.#say(m.t,m); // blocks
    if(m.t==='askPlace'||m.t==='askTask'){const {t,...e}=m;return this.#say('ask',{...e,move:t==='askPlace'?'place':'task'})}
    if(m.t==='no')this.#say('no',{why:m.why,move:m.move})
  }
  #put(text){if(this.#ws?.readyState===1&&this.state==='on'){this.#ws.send(text);return true}return false}
  do(move,data={}){return this.#put(JSON.stringify({t:move,...data}))}
  place(id){return this.do(this.isHost?'place':'askPlace',{place:id})}
  task(id,n,done){return this.do(this.isHost?'task':'askTask',{id,n,done:done?1:0})}

  send(p){
    const t=clock();if(this.state!=='on'||t<this.#next)return false;
    const s=FIELDS.map((k,j)=>{let v=+p[k]||0;if(k==='rot')v=angle(v);const [a,b]=this.#range[j];return Math.round(Math.min(b,Math.max(a,v))*FINE[j])/FINE[j]}),text=JSON.stringify({t:'pos',e:this.room.epoch,s});
    if(text===this.#last)return false;
    this.#next=Math.max(this.#next+RATE,t+RATE/2); // keeps 12 a second although frames do not line up with it
    if(this.#put(text))this.#last=text;return true
  }
  #track(m){
    const L=this.#tracks.get(m.i)??this.#tracks.set(m.i,[]).get(m.i),s=m.s,z=L.at(-1);
    // Time of the server plus the shortest delay seen lately, so a slow message does not shake the others.
    const lag=clock()-m.at;this.#lag=this.#lag===null||lag<this.#lag?lag:this.#lag+Math.min(lag-this.#lag,50)*.01;
    const at=m.at;if(z&&at<=z.at){z.s=s;return}
    if(z&&Math.hypot(s[0]-z.s[0],s[2]-z.s[2])>JUMP)L.length=0; // a jump back to the start is not a walk
    else if(z&&at-z.at>250)L.push({at:at-RATE,s:z.s}); // stood still until just now
    L.push({at,s});while(L.length>30)L.shift()
  }
  others(now=clock()){
    if(!this.room||this.#lag===null)return[];const t=now-this.#lag-BEHIND,out=[];
    for(const p of this.room.players){const L=this.#tracks.get(p.i);if(p.i===this.me||!p.on||!L?.length)continue;
      while(L.length>2&&L[1].at<=t)L.shift();
      const [a,b=a]=L,k=b.at>a.at?Math.min(1,Math.max(0,(t-a.at)/(b.at-a.at))):1,o={i:p.i,name:p.name,look:p.look};
      FIELDS.forEach((f,j)=>{o[f]=f==='rot'?angle(a.s[j]+angle(b.s[j]-a.s[j])*k):a.s[j]+(b.s[j]-a.s[j])*k});out.push(o)}
    return out
  }
  #dropped(why){
    clearInterval(this.beat);if(why&&why!=='silent')return this.#end(why);
    this.#lostAt||=clock();this.#set('retry');this.#retry()
  }
  #retry(){
    const wait=Math.min(5000,400*2**this.#tries++)*(.7+Math.random()*.6);if(clock()-this.#lostAt+wait>KEEP)return this.#end('lost');
    this.#later(wait,()=>this.#open().catch(e=>{if(this.state!=='retry')return;if(e.message==='none'||e.message==='full')this.#end(e.message==='none'?'gone':'full');else this.#retry()}))
  }
  #end(why){
    this.#keep(false);    clearInterval(this.beat);for(const t of this.#timers)clearTimeout(t);this.#timers.clear();const ws=this.#ws;this.#ws=null;try{ws?.close()}catch{}
    this.#key=null;this.room=null;this.me=null;this.code=null;this.#tracks.clear();this.#lag=null;this.#set('off');if(why)this.#say('closed',why)
  }
  leave(){if(this.state==='off')return;this.#put('{"t":"leave"}');this.#end('left')}
  cut(){this.#ws?.close()} // for tests: lose the line without leaving
}
