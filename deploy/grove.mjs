// Carries the shared grove from one host to another. It is the only thing players leave behind on a server; stories and stars stay in their own browsers.
//   node deploy/grove.mjs save https://games.teleionlabs.com grove.json      reads the public list of trees
//   node deploy/grove.mjs load grove.json /data/games.sqlite                 puts it into the database of the container (stop the container first)
import {readFileSync,writeFileSync} from 'node:fs';const [,,what,a,b]=process.argv;
if(what==='save'&&b){const r=await fetch(new URL('/api/grove',a)),g=await r.json();if(!Array.isArray(g.trees))throw Error('no trees in the answer');writeFileSync(b,JSON.stringify({n:g.trees.reduce((n,t)=>Math.max(n,t[0]+1),0),trees:g.trees}));console.log(g.trees.length,'trees saved')}
else if(what==='load'&&b){const g=JSON.parse(readFileSync(a,'utf8')),{open}=await import('../adapters/container/store.mjs'),db=open(b),s=db.space('grove'),old=s.get('grove');if(old?.trees?.length)throw Error(`there are already ${old.trees.length} trees in that database, nothing was changed`);s.put('grove',g);db.close();console.log(g.trees.length,'trees planted')}
else console.log('node deploy/grove.mjs save ADDRESS FILE   or   load FILE DATABASE');
