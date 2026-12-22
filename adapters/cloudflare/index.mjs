// The games on Cloudflare: Durable Objects keep rooms and the grove, their rate limiter counts, their asset store has the files.
// Only this folder and wrangler.jsonc know Cloudflare. Class names and stored keys must stay: they belong to rooms that exist.
import {DurableObject} from 'cloudflare:workers';
import {Room as Core,SUB,keyOf} from '../../core/room.mjs';import {Grove as GroveCore,handle} from '../../core/routes.mjs';
const store=ctx=>({get:k=>ctx.storage.kv.get(k),put:(k,v)=>ctx.storage.kv.put(k,v),del:k=>ctx.storage.kv.delete(k),list:prefix=>ctx.storage.kv.list({prefix})});
class Line{
  constructor(ctx,ws){this.ctx=ctx;this.ws=ws}
  get open(){return this.ws.readyState===1}get tag(){return this.ws.deserializeAttachment()}set tag(v){try{this.ws.serializeAttachment(v)}catch{}}
  send(t){this.ws.send(t)}close(code,why){this.ws.close(code,why)}seen(){return +(this.ctx.getWebSocketAutoResponseTimestamp(this.ws)??0)}
}
export class Room extends DurableObject{
  constructor(ctx,env){super(ctx,env);ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping','pong')); // answered without waking the room
    this.known=new WeakMap();
    this.core=new Core({...store(ctx),wipe:()=>ctx.storage.deleteAll(),alarm:t=>t?ctx.storage.setAlarm(t):ctx.storage.deleteAlarm(),lines:()=>ctx.getWebSockets().map(ws=>this.line(ws))},{seatSeconds:env.TEST_SEAT_SECONDS,emptySeconds:env.TEST_EMPTY_SECONDS})}
  line(ws){let l=this.known.get(ws);if(!l)this.known.set(ws,l=new Line(this.ctx,ws));return l}
  create(mode,seed){return this.core.create(mode,seed)}info(){return this.core.info()}
  fetch(request){const {0:client,1:ws}=new WebSocketPair();this.ctx.acceptWebSocket(ws);this.core.seat(this.line(ws),keyOf(request.headers.get('Sec-WebSocket-Protocol')));return new Response(null,{status:101,webSocket:client,headers:{'Sec-WebSocket-Protocol':SUB}})}
  webSocketMessage(ws,data){this.core.message(this.line(ws),data)}
  webSocketClose(ws,code){this.core.lost(this.line(ws));try{code>=1000&&code<5000&&![1004,1005,1006,1015].includes(code)?ws.close(code):ws.close()}catch{}}
  webSocketError(ws){this.core.lost(this.line(ws))}
  async alarm(){await this.core.alarm()}
}
export class Grove extends DurableObject{constructor(ctx,env){super(ctx,env);this.core=new GroveCore(store(ctx))}look(){return this.core.look()}move(m){return this.core.move(m)}}
const platform=env=>({assets:env.ASSETS,
  room:code=>{const r=env.ROOMS.getByName(code);return{create:(m,s)=>r.create(m,s),info:()=>r.info(),join:q=>r.fetch(q)}},grove:()=>env.GROVE.getByName('one'),
  allow:async(kind,who)=>{const L=kind==='room'?env.NEW_ROOMS:env.GROVE_MOVES;return!L||(await L.limit({key:who})).success},who:q=>q.headers.get('CF-Connecting-IP')??'none'});
export default{fetch:(request,env)=>handle(request,platform(env))};
