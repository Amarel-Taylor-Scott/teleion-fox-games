import test from 'node:test';import assert from 'node:assert/strict';import {registerHooks} from 'node:module';
registerHooks({resolve:(n,c,next)=>n==='three'?{url:new URL('../src/vendor/three.module.js',import.meta.url).href,shortCircuit:true}:next(n,c)});
const any=()=>new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:k==='data'?new Uint8ClampedArray(4*1024*1024):any(),apply:()=>any(),set:()=>true});globalThis.document={createElement:()=>({getContext:any,width:0,height:0,style:{}})}; // only paint needs a page
const {makeFox}=await import('../src/fox.mjs'),{Vector3}=await import('../src/vendor/three.module.js');
// a fox runs along a line. A paw on the ground must stay where it is.
export function slide(pace,secs=8){const f=makeFox(),paws=[];f.root.traverse(o=>{if(/foot$/.test(o.name))paws.push(o)});const T=paws.map(()=>[]),v=new Vector3(),dt=1/60;let d=0;
  for(let t=0;t<secs;t+=dt){d+=pace*dt;f.pose({time:t,distance:d,speed:pace*.62,pace});f.root.position.z=-d;f.root.updateMatrixWorld(true);paws.forEach((p,i)=>{p.getWorldPosition(v);T[i].push([v.x,v.y,v.z])})}
  let sum=0,n=0,share=0;for(const L of T){const low=Math.min(...L.map(a=>a[1]));for(let i=1;i<L.length;i++)if(L[i][1]<low+.012&&L[i-1][1]<low+.012){sum+=Math.hypot(L[i][0]-L[i-1][0],L[i][2]-L[i-1][2])/dt;n++}share+=n/L.length}
  return{ratio:sum/n/pace,down:n/T.length/T[0].length}}
for(const pace of [.6,1,1.8,2.6,3.6,5,7])test(`paws hold the ground at ${pace}`,()=>{const r=slide(pace);assert(r.ratio<.1,`slides ${(r.ratio*100).toFixed(0)}%`);assert(r.down>.12,`down ${r.down.toFixed(2)}`);console.log(pace,'slides',(r.ratio*100).toFixed(1)+'%','down',r.down.toFixed(2))});
