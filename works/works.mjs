#!/usr/bin/env node
// The workshop. node works/works.mjs help
import {readdirSync,readFileSync,writeFileSync} from 'node:fs';import {rng,seedOf} from './lib/belief.mjs';import {Memory,shelf} from './lib/memory.mjs';import {desk,faults} from './lib/desk.mjs';import {draw,check,KINDS} from './lib/graph.mjs';import {run} from './lib/run.mjs';import {catalogue} from './nodes.mjs';import * as keeper from './engines/keeper.mjs';
const [,,cmd='help',...R]=process.argv,opt=Object.fromEntries(R.filter(a=>a.startsWith('--')).map(a=>{const [k,...v]=a.slice(2).split('=');return[k,v.join('=')||true]})),arg=R.filter(a=>!a.startsWith('--'));
const domains=readdirSync(new URL('domains',import.meta.url)).filter(f=>f.endsWith('.mjs')).map(f=>f.slice(0,-4)),load=async d=>{if(!domains.includes(d)){console.log(`There is no "${d}". There are: ${domains.join(', ')}`);process.exit(1)}return import(`./domains/${d}.mjs`)};
const context=(D,k)=>({D,home:opt.home,mem:Object.assign(new Memory(D.id,opt.worker??'a',opt.home),{off:!!opt.dry}),rand:rng(seedOf((opt.seed??'1')+k)),ship:+(opt.ship??D.good??75),dry:!!opt.dry,until:opt.minutes?Date.now()+opt.minutes*6e4:null});
const CMD={
 help(){console.log(`What do you want to do?
  see DOMAIN              what is finished, and how good it is
  one DOMAIN NUMBER       make one thing and show the graph (add --engine=pathfinder|grower|mosaic|swarm, --dry to only try)
  many DOMAIN FROM TO     the keeper makes all that are missing (add --minutes=5, --worker=a for a second one beside it)
  next [DOMAIN]           the next open question. Answer it with:
  answer ID "text"        says what is wrong with the answer, or takes it
  ship DOMAIN             writes the finished things into the game
  order DOMAIN NUMBER     what is asked for, and which steps are allowed
  asks DOMAIN FROM TO     many open questions at once
  answers FILE            many answers at once: {"ID":"text", ...}
  nodes DOMAIN            all nodes and steps there are
  compare DOMAIN N M      the four makers side by side, nothing is kept
Domains: ${domains.join(', ')}`)},
 async see([d]){const D=await load(d),L=shelf.all(d,opt.home),by={};for(const x of L){const b=by[x.made.engine]??=[0,0,0];b[0]++;b[1]+=x.made.level;b[2]+=x.made.tries}console.log(`${L.length} of ${D.COUNT} on the shelf`);for(const [k,[n,l,t]] of Object.entries(by))console.log(`  ${k.padEnd(11)} ${n} made, ${Math.round(l/n)} sure, ${(t/n).toFixed(1)} tries each`);const H={};for(const x of L){const k=Math.floor(x.made.level/5)*5;H[k]=(H[k]??0)+1}for(const k of Object.keys(H).sort((a,b)=>a-b))console.log(`  ${String(k).padStart(3)} to ${+k+4}: ${'#'.repeat(Math.ceil(H[k]/3))} ${H[k]}`)},
 async one([d,n]){const D=await load(d),c=context(D,n),o=D.order(+n),e=opt.engine??'grower',r=await keeper.make(e,D,o,c);console.log(draw(r.g));console.log('\n'+r.log?.slice(-12).map(l=>`${l.id} ${l.say??''} ${l.level??''} ${l.note??''}`).join('\n'));console.log(`\n${r.ok?opt.dry?'GOOD (only a try, nothing written)':'KEPT':'NOT GOOD ENOUGH'} sure ${r.level} of 100, ${JSON.stringify(r.out?.made??r.val?.judge?.out?.faults??r.why)}`)},
 async many([d,a,b]){const D=await load(d),c=context(D,a+'-'+(opt.worker??'a')),orders=[];for(let i=+a;i<=+b;i++)orders.push(D.order(i));Object.assign(c,{orders,say:t=>console.log(t),engine:'keeper'});const g=keeper.compile({D,orders}),r=await run(g,keeper.extra(D),c);const have=new Set(shelf.all(d,opt.home).map(x=>x.id));console.log(`made ${orders.filter(o=>have.has(o.id)).length} of ${orders.length}${r.ok?'':' '+r.why}`)},
 async compare([d,a,b]){const D=await load(d);opt.dry=true;for(const e of Object.keys(keeper.MAKERS)){const t=Date.now();let ok=0,l=0,tr=0,n=0;const S=new Set();for(let i=+a;i<=+b;i++){if(opt.minutes&&Date.now()-t>opt.minutes*6e4/4)break;const r=await keeper.make(e,D,D.order(i),context(D,i+e));n++;ok+=r.ok;l+=r.level??0;tr+=r.log.filter(x=>x.does==='fix').length-1;S.add(r.val?.fix?.out?.steps?.map(s=>s.is).join())}console.log(`${e.padEnd(11)} ${ok} of ${n} good, ${Math.round(l/n)} sure, ${(tr/n).toFixed(1)} repairs, ${S.size} different, ${((Date.now()-t)/n/1000).toFixed(1)} s each`)}},
 async ship([d]){const D=await load(d);console.log(D.ship(shelf.all(d,opt.home),desk,{writeFileSync},opt.draft?o=>{const g=keeper.MAKERS.grower.compile({...context(D,o.id),order:o});return D.build(o,g.nodes.filter(n=>n.does==='step').map(n=>n.set))}:null))},
 async nodes([d]){const D=await load(d);for(const [k,v] of Object.entries(KINDS))console.log(`${k.padEnd(10)} ${v}`);console.log();for(const [k,n] of Object.entries({...catalogue(D),...keeper.extra(D)}))console.log(`${k.padEnd(9)} ${n.kind.padEnd(10)} ${n.about}`);console.log('\nsteps');for(const [k,s] of Object.entries(D.steps))console.log(`${k.padEnd(12)} hard ${s.ask}  ${s.about}${s.needs?'. Needs: '+s.needs.join(', '):''}`)},
 async order([d,n]){console.log(JSON.stringify((await load(d)).order(+n),null,1))},
 async asks([d,a,b]){const D=await load(d);for(let i=+a;i<=+b;i++){const o=D.order(i);for(const q of Object.values(D.words(o,{}))){const old=desk.get(q.id,opt.home);if(!old)desk.put({domain:D.id,...q},opt.home);if(old?.answer===undefined)console.log(`${q.id} | ${q.about}`)}}},
 answers([f]){const A=JSON.parse(readFileSync(f,'utf8'));let ok=0;for(const [id,a] of Object.entries(A)){const F=desk.answer(id,a,opt.by??'somebody',opt.home);if(F.length)console.log(`${id}: ${F.join('. ')}`);else ok++}console.log(`${ok} of ${Object.keys(A).length} taken`)},
 next([d]){const L=desk.all(d,opt.home),open=L.filter(q=>q.answer===undefined);if(!open.length)return console.log('No open questions.');const q=open[+(opt.skip??0)%open.length];console.log(`ID: ${q.id}\n${q.ask}\nAbout: ${q.about??''}\n${q.choices?'Choose one of: '+q.choices.join(', '):`Rules: ${q.words.min} to ${q.words.max} letters, plain words, no dashes, end with a full stop. Not the same as another one.`}\nFor example: ${q.usual}\n\nThen run: node works/works.mjs answer ${q.id} "your answer"\n(${open.length} open, ${L.length-open.length} answered)`)},
 answer([id,a]){const F=desk.answer(id,a,opt.by??'somebody',opt.home);console.log(F.length?'Not taken. '+F.join('. '):'Taken. Thank you.');process.exitCode=F.length?1:0}
};
if(!CMD[cmd]){console.log(`I do not know "${cmd}".`);CMD.help();process.exitCode=1}else await CMD[cmd](arg);
