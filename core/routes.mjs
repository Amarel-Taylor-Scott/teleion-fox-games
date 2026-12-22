// Every address of the games site, on any host. The host gives a platform:
//   room(code) -> {create(mode,seed), info(), join(request)}   grove() -> {look(), move(m)}   answers may be promises
//   allow(kind,who) -> may this go on? kind is 'room' or 'grove'                              limits are in LIMITS
//   who(request) -> something that tells visitors apart for one minute, never stored           assets.fetch(request) -> files of dist/
import {R,roomCode,isCode} from './rules.mjs';import {speaks,rand} from './room.mjs';import {page} from './address.mjs';
import {apply as groveMove,fresh as groveNew,view as groveView} from './grove.mjs';
export const LIMITS={room:{limit:30,period:60},grove:{limit:20,period:60}}; // rooms: for everybody together. grove: for one visitor
const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
export class Grove{ // the grove everybody shares, on the same small port as a room
  constructor(host){this.host=host;this.s=host.get('grove')??groveNew()}
  look(){return groveView(this.s,Date.now())}
  move(m){const r=groveMove(this.s,m,Date.now());if(r.ok){this.s=r.state;this.host.put('grove',this.s)}return{ok:r.ok,why:r.why,tree:r.tree,...this.look()}}
}
async function newRoom(request,P){
  if(!await P.allow('room','new'))return json({error:'busy'},429); // one shared counter. No address is used or kept
  if(+(request.headers.get('Content-Length')??R.limits.bytes+1)>R.limits.bytes)return json({error:'big'},413);
  let b;try{b=await request.json()}catch{return json({error:'bad'},400)}
  if(!b||typeof b!=='object'||typeof b.mode!=='string'||!Object.hasOwn(R.modes,b.mode)||!Number.isInteger(b.seed)||b.seed<0||b.seed>=2**32)return json({error:'bad'},400);
  for(let k=0;k<6;k++){const code=roomCode(rand);if(await P.room(code).create(b.mode,b.seed))return json({code},201)}
  return json({error:'busy'},503)
}
async function rooms(request,P,path){
  const [code,tail,...more]=path.split('/').slice(3);
  if(code===undefined)return request.method==='POST'?newRoom(request,P):json({error:'method'},405);
  if(more.length||tail!==undefined&&tail!=='ws')return json({error:'none'},404);
  if(request.method!=='GET')return json({error:'method'},405);
  const ok=isCode(code);
  if(tail===undefined){const i=ok?await P.room(code).info():{exists:false};return json(i,i.exists?200:404)}
  if(request.headers.get('Upgrade')?.toLowerCase()!=='websocket')return json({error:'websocket'},426);
  if(!speaks(request.headers.get('Sec-WebSocket-Protocol')))return json({error:'protocol'},400);
  return ok?P.room(code).join(request):json({exists:false},404)
}
async function grove(request,P){
  if(request.method==='GET')return json(await P.grove().look());if(request.method!=='POST')return json({error:'method'},405);
  if(!await P.allow('grove',P.who(request)))return json({ok:false,why:'fast'},429);
  const t=await request.text();if(t.length>200)return json({ok:false,why:'bad'},400);let m;try{m=JSON.parse(t)}catch{return json({ok:false,why:'bad'},400)}return json(await P.grove().move(m))}
export async function handle(request,P){
  const path=new URL(request.url).pathname;
  if(path==='/api/health')return json({ok:true});
  if(path==='/api/rooms'||path.startsWith('/api/rooms/'))return rooms(request,P,path);
  if(path==='/api/grove')return grove(request,P);
  return page(request,P.assets,P.gallery)
}
