// Time to rebuild one chunk, in processor time, so a busy computer does not change the result much. node tools/bench_blocks.mjs
import {readFileSync,writeFileSync,rmSync} from 'node:fs';import {fileURLToPath} from 'node:url';import {Blocks,PLANS,value,cell} from '../src/engine/blocks.mjs';
const tmp=new URL('../src/.bench.mjs',import.meta.url);writeFileSync(tmp,readFileSync(new URL('../src/blockview.mjs',import.meta.url),'utf8').replace("'three'","'./vendor/three.module.js'")+'\nexport const piles=[SOLID,CLEAR];');
try{const {mesh,piles}=await import(tmp),land={height:(x,z)=>Math.sin(x*.1)+Math.cos(z*.1),rim:120};
 const time=(name,B)=>{const K=B.chunks.map((M,k)=>[M,k]).filter(a=>a[0]).sort((a,b)=>b[0].size-a[0].size)[0],[M,k]=K,go=()=>{mesh(B,M,(k&15)*16-128,(k>>4)*16-128,land);for(const p of piles)if(p.n)p.geometry()};for(let i=0;i<150;i++)go();const N=200,c=process.cpuUsage();for(let i=0;i<N;i++)go();const u=process.cpuUsage(c);go();console.log(name.padEnd(28),String(M.size).padStart(5),'blocks',String((piles[0].n+piles[1].n)/3).padStart(6),'triangles',((u.user+u.system)/N/1000).toFixed(2),'ms')};
 for(const id in PLANS){const B=new Blocks(land);B.edit(B.plan(id,-24,-24).list);time(PLANS[id].title,B)}
 const solid=new Blocks(land),L=[];for(let x=0;x<16;x++)for(let z=0;z<16;z++)for(let y=0;y<8;y++)L.push([cell(x,y+4,z),value(['stone','plank','brick'][(x*7+z*3+y)%3])]);solid.edit(L);time('mixed block of 16x16x8',solid);
 const town=new Blocks(land);for(const [x,z] of [[4,4],[12,4],[4,12],[12,12]])town.edit(town.plan('cabin',x,z).list);time('four cabins in one chunk',town);
 const worst=new Blocks(land),W=[];for(let i=0;i<4000;i++)W.push([cell(i%16,(i*7>>4)%40,(i*13>>2)%16),value(['stone','lamp','fence','plankstair'][i%4])]);worst.edit(W);time('worst case, noise with lamps',worst)
}finally{rmSync(fileURLToPath(tmp),{force:true})}
