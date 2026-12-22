// Eight pretend browsers against a real local Worker (wrangler dev). Takes 5 to 10 minutes.
//   WRANGLER=/path/to/wrangler node --test --test-force-exit tests/live.test.mjs      the Cloudflare adapter
//   ADAPTER=container node --test --test-force-exit tests/live.test.mjs               the container adapter
//   BASE=http://127.0.0.1:8080 ...                                                     a server that already runs, with TEST_SEAT_SECONDS=5 TEST_EMPTY_SECONDS=6
import test,{before,after} from 'node:test';import assert from 'node:assert/strict';import {spawn,execSync} from 'node:child_process';import {createServer} from 'node:net';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';import {fileURLToPath} from 'node:url';
import {Net,arenaScore} from '../src/net.mjs';import {ways} from '../core/rules.mjs';
const tab={};globalThis.sessionStorage??={getItem:k=>tab[k]??null,setItem:(k,v)=>{tab[k]=v},removeItem:k=>{delete tab[k]}}; // Node has none
const SEAT=5,EMPTY=6,cwd=fileURLToPath(new URL('..',import.meta.url)),wait=ms=>new Promise(r=>setTimeout(r,ms));let dev,base,log='';const store=mkdtempSync(join(tmpdir(),'rooms-')); // a fresh store, so the limit on new rooms starts at zero
const free=()=>new Promise(r=>{const s=createServer();s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>r(p))})});
const until=async(f,ms=8000,what='')=>{const t=Date.now();for(;;){const v=await f();if(v)return v;if(Date.now()-t>ms)throw Error('waited too long: '+(what||f));await wait(20)}};
const api=(path='',o)=>fetch(base+'/api/rooms'+path,o),make=(b,o={})=>api('',{method:'POST',body:JSON.stringify(b),...o});
before(async()=>{
  if(process.env.BASE){base=process.env.BASE;return}
  if(process.env.ADAPTER==='container'){const port=await free();dev=spawn(process.execPath,['adapters/container/server.mjs'],{cwd,detached:true,stdio:['ignore','pipe','pipe'],env:{...process.env,PORT:port,HOST:'127.0.0.1',DATA_FILE:join(store,'g.sqlite'),TEST_SEAT_SECONDS:SEAT,TEST_EMPTY_SECONDS:EMPTY}});for(const s of [dev.stdout,dev.stderr])s.on('data',d=>log+=d);base='http://127.0.0.1:'+port;return until(()=>fetch(base+'/api/health').then(r=>r.ok,()=>false),15000,'container adapter')}
  const bin=process.env.WRANGLER||execSync('ls -t $HOME/.npm/_npx/*/node_modules/.bin/wrangler | head -1',{shell:'/bin/bash'}).toString().trim(),port=await free();
  dev=spawn(bin,['dev','--persist-to',store,'--ip','127.0.0.1','--port',port,'--inspector-port',await free(),'--var',`TEST_SEAT_SECONDS:${SEAT}`,'--var',`TEST_EMPTY_SECONDS:${EMPTY}`,'--show-interactive-dev-session=false'],{cwd,detached:true,stdio:['ignore','pipe','pipe'],env:{...process.env,NODE_OPTIONS:'--dns-result-order=ipv4first',WRANGLER_LOG_PATH:'/tmp/wrangler-logs',CI:'1'}});
  for(const s of [dev.stdout,dev.stderr])s.on('data',d=>log+=d);base='http://127.0.0.1:'+port;
  await until(()=>fetch(base).then(r=>r.ok,()=>false),60000,'wrangler dev').catch(e=>{console.error(log);throw e})});
after(()=>{try{process.kill(-dev.pid)}catch{}rmSync(store,{recursive:true,force:true});if(/error|exception/i.test(log.replace(/ExperimentalWarning/g,'')))console.log(log.slice(-3000))});
const fox=k=>({x:k,y:0,z:0,rot:0,speed:4,dist:0,air:0,lean:0,spin:0,leap:0});
async function party(mode,n){const nets=Array.from({length:n},()=>new Net({base}));const code=await nets[0].create(mode,'fox');for(const x of nets.slice(1))await x.join(code);await until(()=>nets.every(x=>x.room.players.length===n));return{nets,code}}

test('addresses',async()=>{
  assert.match(await (await fetch(base+'/fox/')).text(),/<canvas/);
  assert.equal((await api('/BCDFG')).status,404);assert.deepEqual(await (await api('/BCDFG')).json(),{exists:false});assert.equal((await api('/%3Cscript%3E')).status,404);
  for(const b of [{},{mode:'chat',seed:1},{mode:'world',seed:'text'},{mode:'world',seed:-1},{mode:'toString',seed:1},null])assert.equal((await make(b)).status,400,JSON.stringify(b));
  assert.equal((await make({mode:'world',seed:1,x:'x'.repeat(3000)})).status,413);assert.equal((await api('')).status,405);
  const {code}=await (await make({mode:'party',seed:5})).json();assert.match(code,/^[BCDFGHJKMPRTWXZ]{5}$/);assert.deepEqual(await (await api('/'+code)).json(),{exists:true,mode:'party',players:0,max:8});
  assert.equal((await api(`/${code}/ws`)).status,426);await assert.rejects(new Net({base}).join('ZZZZZ'),/none/)});

test('eight friends in one world: move, wave, lose the line, come back, host leaves, room ends',async()=>{
  const {nets,code}=await party('world',8);assert.equal(new Set(nets.map(x=>x.me)).size,8);assert.equal(new Set(nets.map(x=>x.room.seed)).size,1);
  await assert.rejects(new Net({base}).join(code),/full/);
  let sent=0;const stop=Date.now()+2500;while(Date.now()<stop){for(const x of nets)if(x.send(fox(x.me*10+(stop-Date.now())/1000)))sent++;await wait(8)}
  assert.ok(sent>8*24&&sent<8*33,'sent '+sent);// then all stand still, as in a game that keeps calling send
  for(const end=Date.now()+300;Date.now()<end;await wait(8))for(const x of nets)x.send(fox(x.me*10));await wait(500);
  await until(()=>nets.every(x=>{const o=x.others();return o.length===7&&o.every(f=>Math.abs(f.x-f.i*10)<.01)}),15000,'everybody sees everybody in the right place');
  const [a,b,c]=nets,heard=[];nets.forEach(x=>x.on('gesture',e=>heard.push(e)));b.do('gesture',{g:'wave'});await until(()=>heard.length===8);assert.deepEqual(heard[0],{i:b.me,g:'wave'});
  const asks=[];a.on('ask',e=>{asks.push(e);a.place(e.place)});c.on('ask',()=>assert.fail('only the host is asked'));b.place('FoxValley');
  await until(()=>nets.every(x=>x.room.place==='FoxValley'));assert.deepEqual(asks,[{place:'FoxValley',i:b.me,move:'place'}]);assert.equal(b.others().length,0,'old places are forgotten');
  a.task('MeetCrane',1,true);await until(()=>c.room.tasks.MeetCrane?.done===1);
  const seat=c.me,name=c.room.players.find(p=>p.i===seat).name;let away=0;a.on('away',()=>away++);c.cut();await until(()=>away===1);await until(()=>c.state==='on');
  assert.equal(c.me,seat);assert.equal(c.room.players.find(p=>p.i===seat).name,name);assert.equal(c.room.tasks.MeetCrane.done,1);
  a.leave();await until(()=>b.isHost);assert.equal(b.room.players.length,7);
  // still for long enough that the room falls asleep, then everything must still be there
  await wait(14000);assert.ok(nets.slice(1).every(x=>x.state==='on'));b.task('ValleyLanterns',2,false);await until(()=>c.room.tasks.ValleyLanterns?.n===2);assert.equal(c.room.tasks.MeetCrane.done,1);
  // a seat that nobody comes back to is freed
  const lost=nets[7];lost.WS=0;lost.W=class{constructor(){setTimeout(()=>this.onclose())}close(){}};lost.cut();await until(()=>b.room.players.length===6,SEAT*1000+4000,'seat freed');
  nets.forEach(x=>x.leave());await wait(1000);assert.equal((await api('/'+code)).status,200);await until(async()=>(await api('/'+code)).status===404,EMPTY*1000+5000,'room ended')});

// one page of the party for everybody: does what the phase asks
function play(nets){
  const seen={},all=[];nets[0].on('event',e=>{all.push(e);seen[e.kind]=(seen[e.kind]??0)+1});let busy=new Set();
  const go=()=>{for(const x of nets){const r=x.room;if(!r||x.state!=='on'||busy.has(x))continue;const me=x.me,key=[r.phase,r.round,r.turn,r.step?.left,r.step?.used,r.game?.seed,r.marks.length].join();if(x.last===key)continue;const t=r.step,act=(m,d)=>{x.last=key;x.do(m,d)};
    if(['intro','ready','results'].includes(r.phase)){if(!r.marks.includes(me)){x.last=key;x.do('ready')}}
    else if(r.phase==='play'){if(!r.game.done.includes(me)&&x.until(r.game.start)<-2600)act('score',{score:arenaScore({won:me%2===0,left:x.until(r.game.end)/1000-me,part:me/10})})}
    else if(r.phase==='twist'){if(r.picker===me)act('twist',{id:'sale'})}
    else if(r.phase==='duel'){if(t.duel.includes(me)&&!t.signed.includes(me))act('sign',{sign:['paw','tail','nose'][me%3]})}
    else if(r.turn===me){if(r.phase==='roll')act('roll');if(r.phase==='way')act('way',{to:t.ways[0].to});if(r.phase==='shop')act('pass');if(r.phase==='rival')act('rival',{on:(me+1)%8})}}};
  const timer=setInterval(go,40);return{seen,all,stop:()=>clearInterval(timer)}
}
test('a whole party of five rounds with eight players: wrong moves refused, one drops out and comes back, one leaves for good',async()=>{
  const {nets,code}=await party('party',8),[a,b,c,d]=nets,no=[];b.on('no',e=>no.push(e));b.do('start');await until(()=>no.length);assert.deepEqual(no[0],{why:'who',move:'start'});
  a.do('set',{board:'FerryValley',rounds:5});await until(()=>b.room.set.board==='FerryValley');a.do('start');await until(()=>nets.every(x=>x.room.phase==='intro'));for(const x of nets)assert.deepEqual(x.room.bonus,a.room.bonus);
  const P=play(nets);await until(()=>nets.every(x=>x.room.phase==='ready'),90000,'first small game');for(const x of nets)assert.equal(x.room.game?.seed,a.room.game.seed);
  await until(()=>nets.every(x=>x.room.phase==='play'),20000);const left=nets.map(x=>x.until(x.room.game.start));assert.ok(Math.max(...left)-Math.min(...left)<200,'clocks agree '+left);b.do('score',{score:100});await until(()=>no.some(e=>e.why==='early'));
  await until(()=>a.room.round===2,60000,'round two');const seat=c.me;c.cut();await until(()=>c.state==='retry');await until(()=>c.state==='on');assert.equal(c.me,seat);
  // a reload: the page is gone, the tab still knows the room and the key
  const saved=Net.saved();assert.equal(saved.code,code);assert.equal(saved.mode,'party');
  const gone=d.me,stars=a.room.players.find(p=>p.i===gone).stars;d.leave();await until(()=>a.room.players.find(p=>p.i===gone).bot===2,5000,'a computer fox takes over');assert.ok(a.room.players.find(p=>p.i===gone).stars>=stars);
  const late=new Net({base});await late.join(code);assert.equal(late.me,gone,'a newcomer takes the computer fox over');nets[3]=late;
  await until(()=>a.room.phase==='over',900000,'the end');P.stop();assert.equal(a.room.round,5);assert.equal(P.seen.results,5);assert.ok(P.seen.dice>=39,'dice '+P.seen.dice);const e=P.all.find(e=>e.kind==='over');assert.equal(e.bonus.length,3);assert.equal(e.standings.length,8);
  console.log('events',JSON.stringify(P.seen));nets.forEach(x=>x.leave())});

test('one person and seven computer foxes on the server',async()=>{
  const {nets:[a]}=await party('party',1);a.do('bots',{n:7,level:3});await until(()=>a.room.players.length===8);assert.equal((await (await api('/'+a.code)).json()).players,1);a.do('start');const P=play([a]);
  await until(()=>a.room.round===2,300000,'round two alone');P.stop();assert.ok(P.seen.dice>=8);assert.equal(P.seen.results,1);a.leave()});

test('bad messages are refused, never repeated to others, and end in a closed line',async()=>{
  const {nets,code}=await party('world',2),[,b]=nets,heard=[];b.on('room',r=>heard.push(JSON.stringify(r)));for(const k of ['gesture','ask','task'])b.on(k,e=>heard.push(JSON.stringify(e)));
  const raw=()=>new Promise(r=>{const ws=new WebSocket(`${base.replace('http','ws')}/api/rooms/${code}/ws`,['fox1']),got=[];ws.onmessage=e=>got.push(JSON.parse(e.data));ws.onclose=e=>{ws.code=e.code};ws.onopen=()=>r({ws,got})});
  const {ws,got}=await raw();await until(()=>got.length);const bad=['SECRET','{"t":"SECRET"}','{"t":"gesture","g":"SECRET"}','{"t":"gesture","g":"wave","say":"SECRET"}','{"t":"task","id":"SECRET","n":1,"done":1}','[]','null','{"t":"join","key":"SECRET"}','x'.repeat(2049),'\u20ac'.repeat(900),new Uint8Array(10)];
  for(const m of bad){const n=got.length;ws.send(m);await until(()=>got.length>n,3000,String(m).slice(0,40));assert.equal(got.at(-1).t,'no')}
  assert.deepEqual(got.slice(-3).map(m=>m.why),['big','big','bad']);assert.ok(!JSON.stringify([got,heard]).includes('SECRET'));
  for(let k=0;k<20;k++)ws.send('SECRET');await until(()=>ws.code===4008);await until(()=>b.room.players.some(p=>!p.on));
  const f=await raw();await until(()=>f.got.length);let waves=0;const t0=Date.now();b.on('gesture',()=>waves++);for(let k=0;k<200;k++)f.ws.send('{"t":"gesture","g":"wave"}');await until(()=>f.ws.code===4008);const most=52+25*(Date.now()-t0)/1000;assert.ok(waves>=50&&waves<=most&&waves<176,'waves '+waves);nets.forEach(x=>x.leave())});

test('making rooms is limited',async()=>{const all=[];for(let k=0;k<40;k++)all.push((await make({mode:'world',seed:1})).status);assert.ok(all.includes(201)||all[0]===429);assert.ok(all.includes(429),all.join())});
