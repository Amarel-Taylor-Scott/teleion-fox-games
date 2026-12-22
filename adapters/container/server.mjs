// The games on any computer that runs a container. One process holds the rooms; what must last is in one SQLite file.
// Settings, all optional: PORT 8080, HOST, DATA_FILE /data/games.sqlite, DIST dist, PUBLIC_ORIGIN https://..., TRUST_PROXY 1 (behind a load balancer),
// GALLERY 1 (0: the bare address opens the fox game), TEST_SEAT_SECONDS and TEST_EMPTY_SECONDS (tests only)
import {createServer} from 'node:http';import {Readable} from 'node:stream';import {pipeline} from 'node:stream/promises';import {fileURLToPath} from 'node:url';import {WebSocketServer} from 'ws';
import {Room,SUB,keyOf} from '../../core/room.mjs';import {Grove,handle,LIMITS} from '../../core/routes.mjs';import {open} from './store.mjs';import {files} from './files.mjs';
const E=process.env,ORIGIN=E.PUBLIC_ORIGIN?.replace(/\/$/,'')||undefined,store=open(E.DATA_FILE??'/data/games.sqlite'),assets=files(E.DIST??fileURLToPath(new URL('../../dist',import.meta.url)),{origin:ORIGIN}),proxy=E.TRUST_PROXY==='1';
class Line{ // one player's connection
  constructor(ws){this.ws=ws;this.tag=null;this.last=Date.now()}get open(){return this.ws.readyState===1}seen(){return this.last}
  send(t){if(this.ws.bufferedAmount>1e6)return this.ws.terminate();this.ws.send(t)}close(code,why){this.ws.close(code,why);setTimeout(()=>this.ws.terminate(),3000).unref()}
}
const open_=new Map(),timers=new Map(); // rooms in use, and when each wants to be woken
function wake(code,at){clearTimeout(timers.get(code));timers.delete(code);if(!at)return;timers.set(code,setTimeout(()=>{timers.delete(code);store.space('room/'+code).alarm(null);const r=room(code);try{r.alarm()}catch(e){console.error('room',e.message);wake(code,Date.now()+5000)}rest(code)},Math.min(2**31-1,Math.max(0,at-Date.now()))))}
function room(code){let r=open_.get(code);if(r)return r;const s=store.space('room/'+code),lines=new Set();r=new Room({...s,alarm:t=>{s.alarm(t);wake(code,t)},lines:()=>[...lines]},{seatSeconds:E.TEST_SEAT_SECONDS,emptySeconds:E.TEST_EMPTY_SECONDS});r.lines=lines;open_.set(code,r);return r}
const rest=code=>{const r=open_.get(code);if(r&&!r.lines.size)open_.delete(code)}; // nobody there: it is all in the store
const wss=new WebSocketServer({noServer:true,maxPayload:65536,handleProtocols:()=>SUB,perMessageDeflate:false});
function join(code,q,sock,head){wss.handleUpgrade(q,sock,head,ws=>{const l=new Line(ws),r=room(code);r.lines.add(l);const gone=()=>{if(!r.lines.delete(l))return;r.lost(l);rest(code)};
  ws.on('message',(d,binary)=>{l.last=Date.now();const t=binary?d:d.toString();if(t==='ping')return ws.send('pong');try{r.message(l,t)}catch(e){console.error('message',e.message)}});ws.on('close',gone);ws.on('error',gone);r.seat(l,keyOf(q.headers['sec-websocket-protocol']))})}
const count=new Map();setInterval(()=>{const now=Date.now();for(const [k,L] of count)if(L.at(-1)<now-60000)count.delete(k)},60000).unref(); // forgotten after a minute, never written down
const allow=(kind,who)=>{const {limit,period}=LIMITS[kind],k=kind+who,now=Date.now(),L=(count.get(k)??[]).filter(t=>t>now-period*1000);if(L.length>=limit)return false;L.push(now);count.set(k,L);return true};
let shared;const from=new WeakMap(),P={assets,gallery:E.GALLERY!=='0',allow,who:r=>from.get(r)??'none',grove:()=>shared??=new Grove(store.space('grove')),
  room:code=>({create:(m,s)=>{const r=room(code),ok=r.create(m,s);rest(code);return ok},info:()=>{const i=room(code).info();rest(code);return i},join:()=>Response.json({error:'websocket'},{status:426})})};
const address=q=>proxy?(q.headers['x-forwarded-for']??'').split(',').at(-1).trim()||q.socket.remoteAddress:q.socket.remoteAddress;
function ask(q,signal){const h=new Headers();for(const [k,v] of Object.entries(q.headers))if(k[0]!==':')h.set(k,Array.isArray(v)?v.join(', '):v);
  const r=new Request(new URL(q.url.replace(/^\/+/,'/'),ORIGIN??'http://'+(q.headers.host??'localhost')),{method:q.method,headers:h,signal,...(['GET','HEAD'].includes(q.method)?{}:{body:Readable.toWeb(q),duplex:'half'})});from.set(r,address(q));return r}
const server=createServer(async(q,a)=>{try{
    if(q.url==='/api/health'){store.ok();const page=await handle(new Request(new URL('/fox/',ORIGIN??'http://'+(q.headers.host||'localhost'))),P);if(!page.ok)throw Error('no page');a.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});return a.end(JSON.stringify({ok:true,rooms:open_.size,files:assets.count}))}
    const r=await handle(ask(q),P),h={};r.headers.forEach((v,k)=>h[k]=v);a.writeHead(r.status,h);if(!r.body||q.method==='HEAD')return a.end();await pipeline(Readable.fromWeb(r.body),a)
  }catch(e){if(e.code==='ERR_STREAM_PREMATURE_CLOSE'||e.name==='AbortError')return a.destroy();console.error(q.method,q.url.split('?')[0],e.message);if(!a.headersSent)a.writeHead(e instanceof TypeError?400:500);a.end()}});
server.on('upgrade',async(q,sock,head)=>{sock.on('error',()=>sock.destroy());try{const code=/^\/api\/rooms\/([^/?]+)\/ws(\?|$)/.exec(q.url)?.[1];const r=await handle(ask(q),{...P,room:c=>({join:()=>{if(!code)throw Error('address');join(c,q,sock,head);return null}})});if(r){const b=await r.text();sock.end(`HTTP/1.1 ${r.status} No\r\nContent-Type: application/json\r\nContent-Length: ${Buffer.byteLength(b)}\r\nConnection: close\r\n\r\n${b}`)}}catch{sock.destroy()}});
for(const {space,at} of store.alarms())if(space.startsWith('room/'))wake(space.slice(5),at); // clocks go on after a restart
server.keepAliveTimeout=75000;server.requestTimeout=30000;server.listen(+(E.PORT??8080),E.HOST??'0.0.0.0',()=>console.log(`games on port ${server.address().port}, ${assets.count} files`));
let ending=false;const end=()=>{if(ending)return;ending=true;server.close();for(const t of timers.values())clearTimeout(t);for(const r of open_.values())for(const l of r.lines)l.ws.close(1012,'restart');setTimeout(()=>{store.close();process.exit(0)},400)};process.on('SIGTERM',end);process.on('SIGINT',end); // players come back by themselves
