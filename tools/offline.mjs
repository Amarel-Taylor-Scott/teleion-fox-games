// Lets a game be put on the home screen of a phone and played without a network. Finds every file the game needs by following its imports, and writes sw.js beside it.
// With a network the newest files always win; the stored ones are only used when nothing answers.
import {existsSync,readFileSync,writeFileSync,readdirSync} from 'node:fs';import {posix} from 'node:path';import {createHash} from 'node:crypto';
export function files(root,app){const seen=new Set(),want=[`${app}/index.html`];while(want.length){const f=posix.normalize(want.pop());if(seen.has(f)||!existsSync(`${root}/${f}`))continue;seen.add(f);const at=r=>posix.join(posix.dirname(f),r);if(!/\.(mjs|js|css|html|webmanifest)$/.test(f))continue;const t=readFileSync(`${root}/${f}`,'utf8');
    for(const m of t.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]|url\(["']?([^"')]+)["']?\)|(?:src|href)=["']([^"']+)["']|["']src["']:\s*["']([^"']+)["']|fetch\(['"]([^'"]+)['"]/g)){const u=m[1]??m[2]??m[3]??m[4]??m[5];if(u==='three')want.push('vendor/three.module.js');else if(/^\.\.?\//.test(u))want.push(at(u))}
    for(const m of t.matchAll(/fetch\(`(\.\.?\/[^$`]*)\$\{[^}]+\}([^`]*)`/g)){const d=at(m[1]);if(existsSync(`${root}/${d}`))for(const x of readdirSync(`${root}/${d}`))if(x.endsWith(m[2]))want.push(d+'/'+x)}
    for(const m of t.matchAll(/`(\.\/[\w/]+\/)\$\{[^}]+\}(\.\w+)`/g)){const d=at(m[1]);if(existsSync(`${root}/${d}`))for(const x of readdirSync(`${root}/${d}`))if(x.endsWith(m[2]))want.push(d+'/'+x)}}
  return[...seen].sort()}
export function offline(root,app){const L=files(root,app),h=createHash('sha256');for(const f of L)h.update(f).update(readFileSync(`${root}/${f}`));const v=app+'-'+h.digest('hex').slice(0,12);
  writeFileSync(`${root}/${app}/sw.js`,`// written by tools/offline.mjs\nconst V='${v}',FILES=${JSON.stringify(['./',...L.filter(f=>f!==`${app}/index.html`).map(f=>'/'+f)])};
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(K=>Promise.all(K.filter(k=>k.startsWith('${app}-')&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;e.respondWith(caches.open(V).then(async c=>{const old=await c.match(r,{ignoreSearch:true});const net=fetch(r).then(a=>{if(a.ok&&old)c.put(r,a.clone());return a});if(!old)return net;return Promise.race([net,new Promise((ok,no)=>setTimeout(no,2500))]).catch(()=>old)}))});\n`);return L.length}
