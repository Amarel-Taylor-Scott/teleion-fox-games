// Playing together. The rules are core/rules.mjs. Online they run in the room on the server; at home the same rules run here.
// The party itself is in party.mjs.
import {Net} from './net.mjs';
export {party} from './party.mjs';
// ---- a room without a server. Same interface as Net: one person and up to seven computer foxes. Its clock stops while pictures run (hold)
export class HomeNet{
  constructor(rules){this.r=rules;this.f=new Map();this.me=0;this.state='on';this.home=true;this.t=0;this.hold=false;this.freeze=false}
  on(k,f){(this.f.get(k)??this.f.set(k,[]).get(k)).push(f);return()=>{}}
  say(k,v){for(const f of this.f.get(k)??[])f(v)}
  now(){return this.t}until(t){return t-this.t}others(){return[]}send(){}
  get isHost(){return true}
  begin(bots,level=2){clearInterval(this.timer);this.s=this.r.fresh('party',Math.random()*2**32>>>0,this.t);this.apply(null,{t:'join',key:'me'});this.apply(0,{t:'bots',n:bots,level});let last=performance.now();this.timer=setInterval(()=>{const n=performance.now(),dt=Math.min(400,n-last);last=n;if(this.hold)return;this.t+=dt;this.tick()},80)}
  take(a){if(!a.ok)return a;if(a.state){this.s=a.state;this.room=this.r.show(this.s);for(const e of a.events){const {kind,...d}=e;this.say(kind,d);this.say('event',e)}this.say('room',this.room)}return a}
  apply(seat,m){return this.take(this.r.apply(this.s,seat,m,{now:this.t,home:true}))}
  do(t,d={}){const a=this.apply(0,{t,...d});if(!a.ok)this.say('no',a);return a.ok}
  tick(){if(this.freeze)return;const a=this.r.tick(this.s,{now:this.t,home:true,patient:this.s.phase!=='play'});if(a)this.take(a)} // a person at home may think as long as they like
  score(i,v){return this.apply(i,{t:'score',score:v})}
  leave(){clearInterval(this.timer);this.state='off'}
}
// ---- a land shared with friends
export function visit(A,net){
  const foxes=new Map(),{toast}=A;let scene=null;const SIGN={wave:'👋',bow:'🙇',jump:'⬆️',dance:'💃',sit:'🪑',sleep:'💤',howl:'🌕',laugh:'😄',heart:'❤️',yes:'👍',no:'👎',follow:'👉'};
  const name=i=>net.room.players.find(p=>p.i===i)?.name??'A friend';let quiet=false;
  net.on('join',e=>e.i!==net.me&&toast(name(e.i)+' is here'));net.on('leave',()=>toast('A friend went home'));net.on('place',e=>{if(A.world()?.place!==e.place){quiet=true;A.go(e.place).then(()=>quiet=false)}});
  net.on('task',e=>{const t=A.world()?.tasks.find(t=>t.id===e.id);if(t&&e.done&&t.state==='on'){quiet=true;A.world().finish(t);quiet=false}});net.on('ask',e=>{if(e.move==='askPlace'&&e.place)net.place(e.place);if(e.move==='askTask')net.task(e.id,e.n,e.done)});
  net.on('gesture',e=>{const f=e.i===net.me?A.world().player:foxes.get(e.i);if(f)A.sign(f,SIGN[e.g])});net.on('closed',()=>{A.friends(null);toast('You are on your own again')});
  return{net,signs:SIGN,task(id){if(!quiet)net.task(id,1,1)},place(id){if(!quiet&&net.room.place!==id)net.place(id)},leave(){net.leave()},frame(){const w=A.world();if(w.arena)return;net.send(w.player);if(scene!==A.view.scene){scene=A.view.scene;foxes.clear()}const here=new Set();for(const o of net.others()){here.add(o.i);let e=foxes.get(o.i);if(!e){e={id:-50-o.i,type:o.look,size:A.onto().part(o.look,'Look').size,on:true,seed:.4,x:o.x,y:o.y,z:o.z,rot:0,speed:0,dist:0,air:0,lean:0};A.view.addFox(e);foxes.set(o.i,e)}e.on=true;Object.assign(e,o,{type:e.type,id:e.id})}for(const [i,e] of foxes)if(!here.has(i))e.on=false}}
}
export {Net};
