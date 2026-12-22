// One online room, on any host. The rules are rooms.json and rules.mjs. This file carries messages and knows nothing about who runs it.
//
// The host gives it a small port (see adapters/README.md):
//   get(key) put(key,value) del(key) list(prefix)->[[key,value]] wipe()     what must survive a restart
//   alarm(time|null)                                                        wake me at that moment, by calling alarm()
//   lines()                                                                 the open lines, also after a sleep
// A line is one player's connection: send(text) close(code,why) open tag (small, survives a sleep) seen() (last sign of life, ms)
import {R,IDS,apply,tick,fresh,show,due,seated,people,startSeat} from './rules.mjs';
export const SUB='fox1'; // WebSocket subprotocol. The seat key travels next to it, so it is never part of a URL.
export const rand=()=>crypto.getRandomValues(new Uint32Array(1))[0]/2**32;
export const keyOf=protocols=>(protocols??'').split(',').map(x=>x.trim()).find(x=>/^[0-9a-f]{32}$/.test(x)),speaks=protocols=>(protocols??'').split(',').some(x=>x.trim()===SUB);

export class Room{
  constructor(host,limits={}){
    this.host=host;this.live=new Map();this.meter=new WeakMap();this.alarmAt=0;this.swept=Date.now();this.limits={...R.limits};for(const [k,v] of Object.entries(limits))if(v)this.limits[k]=+v;
    this.s=host.get('room')??null;if(!this.s)return;
    if(this.s.mode==='party'&&!this.s.set)this.s={...fresh('party',this.s.seed,Date.now()),host:this.s.host,epoch:this.s.epoch,empty:this.s.empty,seats:this.s.seats.map(p=>p&&{...p,...startSeat()})}; // a room from before the big boards starts again in the lobby
    this.s.blocks={};for(const [k,v] of host.list('b/'))this.s.blocks[k.slice(2)]=v; // blocks: one stored value for each chunk
    // After sleep or a new version: match seats with the lines that are still there.
    for(const l of host.lines())if(l.tag&&l.open)this.live.set(l,l.tag.i);
    const here=new Set(this.live.values());let lost=false;
    for(const i of people(this.s))if(!this.s.seats[i].gone&&!here.has(i)){const r=apply(this.s,null,{t:'away',seat:i},{now:Date.now(),rand});if(r.ok){this.s=r.state;lost=true}}
    if(lost)this.save()
  }
  create(mode,seed){if(this.s)return false;this.s=fresh(mode,seed,Date.now());this.save();return true}
  info(){return this.s?{exists:true,mode:this.s.mode,players:people(this.s).length,max:R.limits.players}:{exists:false}}
  seat(l,key){
    if(!this.s)return this.bye(l,4004,'gone');
    this.sweep(true);
    let i=key?this.s.seats.findIndex(p=>p?.key===key):-1,r;const again=i>=0;
    if(again){for(const [old,j] of this.live)if(j===i){this.drop(old);this.bye(old,4001,'moved')} // the same player on a new line
      r=this.run(null,{t:'back',seat:i})}
    else{key=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('');r=this.run(null,{t:'join',key});i=r.events?.find(e=>e.kind==='join').i}
    if(!r.ok)return this.bye(l,4003,'full');
    this.live.set(l,i);l.tag={i,since:Date.now()};
    this.send(l,{t:'welcome',you:i,key,again,now:Date.now(),pos:R.pos,gestures:R.gestures,names:R.names,looks:IDS.looks,room:show(this.s)});
    this.tell(r.events,l)
  }
  message(l,data){
    const i=this.live.get(l);if(i===undefined||!this.s)return;
    const now=Date.now(),L=this.limits;let m=this.meter.get(l);if(!m)this.meter.set(l,m={left:L.burst,at:now,strikes:0});
    m.left=Math.min(L.burst,m.left+(now-m.at)/1000*L.perSecond);m.at=now;
    if(m.left<1)return this.strike(l,m,'fast');m.left--;
    if(typeof data!=='string')return this.strike(l,m,'bad');
    if(data.length>L.bytes||data.length*3>L.bytes&&new TextEncoder().encode(data).length>L.bytes)return this.strike(l,m,'big');
    let msg;try{msg=JSON.parse(data)}catch{return this.strike(l,m,'bad')}
    this.sweep();
    if(msg?.t==='time'&&Object.keys(msg).length===1)return this.send(l,{t:'time',now});
    if(msg?.t==='leave'&&Object.keys(msg).length===1){this.drop(l);const r=this.run(null,{t:'leave',seat:i});this.bye(l,4000,'left');return this.tell(r.events)}
    const r=this.run(i,msg);
    if(!r.ok){if(r.why==='bad')return this.strike(l,m,'bad');if(r.why!=='old')this.send(l,{t:'no',why:r.why,move:msg.t});return} // msg.t is a known move here
    if(r.reply)return this.send(l,r.reply); // blocks
    if(!r.relay)return this.tell(r.events);
    const {to,msg:out}=r.relay;if(out.t==='pos')out.at=now;const text=JSON.stringify(out);
    for(const [other,j] of this.live)if(to==='all'||to==='others'&&other!==l||to===j)this.send(other,text)
  }
  alarm(){
    this.alarmAt=0;if(!this.s)return;const now=Date.now(),s=this.s,L=this.limits;
    if(s.empty&&now>=s.empty+L.emptySeconds*1000){this.s=null;for(const l of this.host.lines())this.bye(l,4004,'gone');this.host.alarm(null);return this.host.wipe()}
    const events=[];let moved=false;const go=m=>{const r=this.run(null,m);if(r.ok){moved=true;events.push(...r.events)}};
    for(const i of seated(s))if(s.seats[i].gone&&now>=s.seats[i].gone+L.seatSeconds*1000)go({t:'leave',seat:i});
    for(let k=0;k<4;k++){const r=tick(this.s,{now,rand});if(!r)break;if(!r.ok){console.error('tick',r.why);this.s.until=now+5000;break}this.s=r.state;moved=true;events.push(...r.events)}
    if(moved)this.tell(events);this.save() // save also sets the next alarm
  }
  run(seat,msg){const r=apply(this.s,seat,msg,{now:Date.now(),rand});if(r.state){this.s=r.state;for(const k of r.chunk??[])r.state.blocks[k]?this.host.put('b/'+k,r.state.blocks[k]):this.host.del('b/'+k);this.save()}return r} // blocks: only the changed chunks are written
  save(){const {blocks,...room}=this.s;this.host.put('room',room);const t=due(this.s,this.limits);if(t===this.alarmAt)return;this.alarmAt=t;this.host.alarm(t||null)}
  tell(events,except){const text=JSON.stringify({t:'room',room:show(this.s),events:events??[]});for(const l of this.live.keys())if(l!==except)this.send(l,text)}
  send(l,m){try{l.send(typeof m==='string'?m:JSON.stringify(m))}catch{}} // a line that is closing is handled by lost()
  bye(l,code,why){this.send(l,{t:'bye',why});try{l.close(code,why)}catch{}}
  drop(l){this.live.delete(l);l.tag=null}
  lost(l){const i=this.live.get(l);if(i===undefined)return;this.drop(l);if(this.s)this.tell(this.run(null,{t:'away',seat:i}).events)}
  strike(l,m,why){if(++m.strikes>=this.limits.strikes){this.lost(l);return this.bye(l,4008,'rules')}if(why!=='fast'||m.strikes===1)this.send(l,{t:'no',why})}
  // A phone that vanished sends no goodbye. Clients ping every 15 seconds, so a long silence means the line is dead.
  sweep(force){const now=Date.now();if(!force&&now-this.swept<10000)return;this.swept=now;
    for(const l of [...this.live.keys()]){const seen=Math.max(l.seen()??0,l.tag?.since??0,this.meter.get(l)?.at??0);if(now-seen>this.limits.silentSeconds*1000){this.lost(l);this.bye(l,4002,'silent')}}}
}
