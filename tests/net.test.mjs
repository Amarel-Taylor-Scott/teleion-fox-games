// The client against a pretend socket: rate, smoothness, and turning the short way round.
import test from 'node:test';import assert from 'node:assert/strict';import {Net,arenaScore,seedOf} from '../src/net.mjs';import {R} from '../core/rules.mjs';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function made(){
  const sent=[];let sock;class Fake{constructor(){sock=this;this.readyState=1;setTimeout(()=>this.hear({t:'welcome',you:0,key:'k',now:Date.now(),pos:R.pos,room:{host:0,epoch:0,players:[{i:0,on:true},{i:1,name:'Sunny Fern',look:'Lark',on:true}]}}))}hear(m){this.onmessage({data:JSON.stringify(m)})}send(t){sent.push(t)}close(){this.readyState=3}}
  const f=globalThis.fetch;globalThis.fetch=async()=>({ok:true});const net=new Net({base:'http://x',WebSocket:Fake});await net.join('bcdfg');globalThis.fetch=f;return{net,sent,sock}}
test('sends about 12 a second while moving and nothing while still',async()=>{
  const {net,sent}=await made(),p={x:0,y:0,z:0,rot:40,speed:3,dist:0,air:0,lean:0,spin:0,leap:0},t0=performance.now();
  while(performance.now()-t0<2000){p.x+=.05;net.send(p);await wait(4)}
  const n=sent.filter(x=>x.includes('"pos"'));assert.ok(n.length>=20&&n.length<=26,'sent '+n.length);assert.ok(Math.abs(JSON.parse(n[0]).s[3])<=Math.PI);
  await wait(100);net.send(p);const k=sent.length;for(let i=0;i<30;i++){net.send(p);await wait(10)}assert.ok(sent.filter((x,i)=>i>=k&&x.includes('"pos"')).length===0);net.leave()});
test('others move smoothly although messages arrive unevenly',async()=>{
  const {net,sock}=await made(),t0=performance.now(),seen=[],base=Date.now();let sending=true;
  (async()=>{for(let k=0;k<22;k++){const at=k*83.3,due=at+(k%3)*18;await wait(Math.max(0,due-(performance.now()-t0)));sock.hear({t:'pos',i:1,e:0,at:base+at,s:[at*.005,0,0,Math.PI-.4+at*.0004>Math.PI?at*.0004-.4-Math.PI:Math.PI-.4+at*.0004,5,0,0,0,0,0]})}sending=false})();
  while(sending){const o=net.others()[0];if(o)seen.push([performance.now()-t0,o.x,o.rot]);await wait(8)}
  const mid=seen.filter(s=>s[0]>400);assert.ok(mid.length>60);
  for(const [t,x] of mid){const behind=t-x/.005;assert.ok(behind>90&&behind<175,'behind '+behind)}
  for(let k=1;k<mid.length;k++)assert.ok(mid[k][1]>=mid[k-1][1]-1e-9);
  assert.ok(mid.every(m=>Math.abs(m[2])>2),'never turns the long way');net.leave()});
test('helpers',()=>{assert.equal(arenaScore({won:true,left:12.9}),312);assert.equal(arenaScore({part:.5}),125);assert.equal(seedOf('fox'),seedOf('fox'));assert.equal(seedOf(5),5)});
