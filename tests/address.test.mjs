import test from 'node:test';import assert from 'node:assert/strict';import {page} from '../core/address.mjs';
const seen=[],assets={fetch:async r=>{const p=new URL(r.url).pathname;seen.push(p);return p==='/garden'?new Response(null,{status:307,headers:{Location:'/garden/'}}):new Response(p)}};
const get=u=>page(new Request(u),assets),G='https://games.teleionlabs.com';
test('the game stands at /fox/',async()=>{assert.equal(await(await get(G+'/fox/')).text(),'/');assert.equal(await(await get(G+'/fox/art/a.jpg')).text(),'/art/a.jpg')});
test('short addresses lead to it',async()=>{assert.equal((await get(G+'/fox')).headers.get('Location'),'/fox/');assert.equal(await(await get(G+'/')).text(),'/gallery/');assert.equal((await get(G+'/fox?a=1')).headers.get('Location'),'/fox/?a=1')});
test('redirects inside stay inside',async()=>assert.equal((await get(G+'/fox/garden')).headers.get('Location'),'/fox/garden/'));
test('the first address is unchanged, and names that only start the same are not ours',async()=>{assert.equal(await(await get('https://x.workers.dev/')).text(),'/');assert.equal(await(await get(G+'/foxes')).text(),'/foxes')});
test('pages ask not to be changed on the way',async()=>{const r=await page(new Request(G+'/fox/'),{fetch:async()=>new Response('x',{headers:{'Content-Type':'text/html; charset=utf-8'}})});assert.match(r.headers.get('Cache-Control'),/no-transform/);assert.equal(await r.text(),'x')});
