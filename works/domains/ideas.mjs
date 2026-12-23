// Ideas for new small games. An idea is six parts that fit together: who, why, where, the play, a twist, and what is different afterwards.
// Every part really exists in the game today, so an idea on the shelf can be built from data. The judge asks five plain questions; none of them is "is it fun". That one is for people.
import {KINDS} from '../../src/engine/kinds.mjs';import {onto} from '../../tools/sim.mjs';import {clamp,pick,rng,seedOf} from '../lib/belief.mjs';import {shelf} from '../lib/memory.mjs';
export const id='ideas',about='ideas for new small games, made only of parts we have',COUNT=120,least=5,tries=5,good=55; // five questions, each answered once, so "sure" stays modest
const O=onto(),GROUPS=['who','why','where','play','twist','end'];
// has: what a place offers. wants: what a play needs. off: plays that a twist would spoil
const P={
 who:{Rowan:'the red fox who carries the post',Lark:'the fox who lit the lamp again',Skitter:'a squirrel in a hurry',Tumble:'a raccoon with good intentions',Burdock:'a bear who is afraid of the dark'},
 why:{letter:'a letter must arrive before dark',soup:'the soup is missing one thing',lost:'a kit has not come home',lamp:'a lamp went out',birthday:'somebody has a birthday and nobody planned it',storm:'a storm is one hour away',borrowed:'something borrowed has to go back',asleep:'somebody must not wake up',visitors:'forty guests are coming',promise:'a promise was made last winter'},
 where:{FoxValley:['the home valley','grass trees houses'],StillRiver:['the river with the dam','water grass trees houses'],Emberwood:['the forest that burned','trees fire'],FireflyMarsh:['the marsh at night','water trees dark'],CrystalCaverns:['the caves under the mountain','dark stone echo'],Wildlands:['the wide grass','grass wind'],Frostspine:['the snowy pass','ice snow stone wind'],SunbeamCanopy:['the great trees','trees high wind'],HomeValley:['the spring valley','grass houses trees']},
 play:{echo:['sing back what you hear','echo','calm'],race:['be there first','grass','fast'],channel:['turn stones until the water runs','water','calm'],push:['push heavy round things','grass|stone','slow'],douse:['carry water to a fire','trees','fast'],fly:['glide through rings','high|wind','fast'],hop:['hop over things that sink','water','fast'],thinice:['take gems off cracking ice','ice','fast'],freeze:['stand still when it looks','trees|houses|dark','slow'],tag:['catch the one with the ribbon','grass|snow','fast'],soccer:['push a ball between two posts','grass|snow','fast'],mice:['pounce at the right moment','grass|houses','fast'],salmon:['catch what jumps','water','slow'],cache:['bury things and find others','grass|snow|trees','slow'],dig:['dig where the scent is strongest','grass|snow|houses','slow'],beam:['lead light with mirrors','dark|stone|snow','calm'],herd:['lead shy animals without scaring them','grass|dark|trees','slow'],gather:['collect without being seen','houses|trees','slow'],slide:['slide down and steer','snow|high','fast'],trail:['run by itself, you steer','grass|trees|high','fast']},
 twist:{tiny:['you are as small as a beetle','','fly soccer'],moon:['everything is light and floats','','slide'],mirror:['left is right','','echo'],wind:['the wind pushes','','beam echo'],night:['it is the middle of the night','','thinice'],two:['two players, one goal','',''],quiet:['any noise starts it again','','race soccer douse'],growing:['whatever you carry gets heavier','','fly thinice trail'],backwards:['you begin at the end and put everything back','','race'],kits:['three kits copy whatever you do','','slide fly']},
 end:{path:'a path stays open that was closed',friend:'somebody new waves from now on',light:'one more window is lit at night',song:'a song is heard there in the evening',tree:'a tree stands where nothing grew',shortcut:'there is a shorter way home',bench:'there is a bench with a view',recipe:'a new recipe hangs in the kitchen'}};
const group={},ASK={who:.1,why:.3,where:.4,play:.9,twist:.8,end:.15};
export const steps={};for(const g of GROUPS)for(const [k,v] of Object.entries(P[g])){steps[k]={about:Array.isArray(v)?v[0]:v,ask:ASK[g],teaches:g};group[k]=g}
export const teaches=k=>[steps[k].teaches];
const plays=Object.keys(P.play),places=Object.keys(P.where);
export function order(n){const r=rng(seedOf('idea'+n));return{id:String(n).padStart(3,'0'),n,hard:.6,seconds:6,known:[],use:[n%2?plays[(n*7)%plays.length]:places[(n*5)%places.length]]}} // the order wants one part, turn by turn, so nothing is forgotten
export const allowed=()=>true,size=()=>6,cost=()=>1,curve=u=>clamp(.1+.9*u),set=()=>({});
const sorted=S=>GROUPS.map(g=>S.find(s=>group[s.is]===g)).filter(Boolean);
export const build=(o,S)=>({id:o.id,steps:sorted(S).map(s=>({is:s.is,set:{}}))});
const part=(p,g)=>p.steps.find(s=>group[s.is]===g)?.is,parts=p=>Object.fromEntries(GROUPS.map(g=>[g,part(p,g)]));
const fits=x=>{const has=P.where[x.where]?.[1].split(' ')??[],w=P.play[x.play]?.[1].split('|')??[];return w.some(k=>has.includes(k))},spoils=x=>(P.twist[x.twist]?.[2]??'').split(' ').includes(x.play);
// what we have already: which play stands in which land
const GAMES=O.below('Minigame').filter(t=>!O.types[t].abstract).map(t=>({kind:O.links(t,'has_task').map(k=>O.part(k,'Task')?.kind??O.part(k,'Goal')?.kind)[0],hero:O.part(t,'Arena')?.hero||'Rowan'}));
export const split=parts;const same=(a,b)=>GROUPS.filter(g=>a[g]===b[g]).length;
const QUESTIONS=[
 ['a part is missing',x=>GROUPS.every(g=>x[g])],
 ['not in the game',x=>!!KINDS[x.play]&&!!O.types[x.where]&&!!O.types[x.who]],
 ['the place does not fit',fits],
 ['the twist spoils it',x=>!spoils(x)],
 ['too much like another idea',(x,o,home)=>!shelf.all('ideas',home).some(y=>y.id!==o.id&&(same(x,parts(y))>=4||y.steps.some(s=>s.is===x.play)&&part(y,'where')===x.where&&part(y,'twist')===x.twist))]];
export function attempt(o,p,k){const x=parts(p),[kind,f]=QUESTIONS[k%5],ok=!!f(x,o,o.home);return{ok,kind:ok?null:kind}}
export function measure(o,p){const x=parts(p),n=GAMES.filter(g=>g.kind===x.play).length;return{have:n,mood:P.play[x.play]?.[2]??'none',play:x.play}} // have: how many small games with this play there are already
export const rules=(o,p)=>{const x=parts(p),F=GROUPS.filter(g=>!x[g]).map(g=>({kind:'a part is missing',at:g,must:true}));if(x.where&&x.play&&!fits(x))F.push({kind:'the place does not fit',must:true});if(x.twist&&spoils(x))F.push({kind:'the twist spoils it',must:true});return F};
export const weak=(o,p,R)=>R.filter(r=>r.kind).map(r=>({kind:r.kind,must:r.kind==='too much like another idea'}));
export const soft=(o,p,m)=>clamp(1-m.have*.18)*.6+.4*(p.steps.some(s=>s.is===o.use[0])?1:0),cell=(o,p,m)=>m.mood+'|'+m.play;
export const fixes={'a part is missing':['fill'],'the place does not fit':['another place','another play'],'the twist spoils it':['another twist'],'too much like another idea':['another twist','another place','another reason','another play'],dull:['another play','another twist'],any:['another twist']};
export function fix(name,o,p,f,rand){const x=parts(p),L=g=>Object.keys(P[g]);
  if(name==='another place')x.where=pick(L('where').filter(w=>fits({...x,where:w})),rand)??x.where;else if(name==='another play')x.play=pick(L('play').filter(k=>fits({...x,play:k})&&!spoils({...x,play:k})),rand)??x.play;else if(name==='another twist')x.twist=pick(L('twist').filter(k=>!spoils({...x,twist:k})),rand);else if(name==='another reason'){x.why=pick(L('why'),rand);x.end=pick(L('end'),rand)}
  for(const g of GROUPS)x[g]??=pick(L(g),rand);return build(o,GROUPS.map(g=>({is:x[g]})))}
const say=x=>`Who: ${x.who}, ${steps[x.who]?.about}. Why: ${steps[x.why]?.about}. Where: ${steps[x.where]?.about}. Play: ${steps[x.play]?.about}. Twist: ${steps[x.twist]?.about}. Afterwards: ${steps[x.end]?.about}.`;
export const words=(o,p)=>{const x=parts(p?.steps?p:{steps:[]});if(!x.play)return{};return{title:{id:`ideas.title-${o.id}`,ask:'Give this small game a name. Two to four plain words.',about:say(x),words:{min:5,max:32,unique:'title'},usual:`Idea ${o.n}`},pitch:{id:`ideas.pitch-${o.id}`,ask:'One sentence that makes a player want to begin. Only say what is really there: the animal, the place, the twist. How to play is added by the program.',about:say(x),words:{min:30,max:150,end:true,unique:'pitch'},usual:`${x.who} has a reason: ${steps[x.why].about}.`}}};
export const examples=[['Rowan','letter','FoxValley','race','kits','path'],['Burdock','soup','StillRiver','salmon','moon','recipe'],['Lark','lamp','CrystalCaverns','beam','night','light']];
// the list people read. The best and the rarest come first
export function ship(have,desk,{writeFileSync}){const rows=have.map(x=>{const p=parts(x),a=k=>desk.get(`ideas.${k}-${x.id}`);return{x,p,title:a('title')?.answer??x.words?.title??`Idea ${+x.id}`,pitch:a('pitch')?.answer??''}}).sort((a,b)=>a.x.made.have-b.x.made.have||b.x.made.level-a.x.made.level||a.x.id.localeCompare(b.x.id));
  writeFileSync(new URL('../../docs/IDEAS.md',import.meta.url),`# ${rows.length} ideas for small games

Written by the workshop: \`node works/works.mjs ship ideas\`. Every idea uses only lands, animals and kinds of play that are in the game today, fits together, and is not a copy of another one here. Whether it is fun, only playing can tell.

To build one, follow the skill \`new-small-game\` in \`.claude/skills\`. "Have" says how many small games with this kind of play we have already: the rare ones stand first.

| No. | Name | What happens | Who | Where | Play | Twist | Afterwards | Have |
|---|---|---|---|---|---|---|---|---|
${rows.map(({x,p,title,pitch})=>`| ${+x.id} | ${title} | ${pitch||steps[p.why].about+'.'} | ${p.who} | ${p.where} | \`${p.play}\`: ${steps[p.play].about} | ${steps[p.twist].about} | ${steps[p.end].about} | ${x.made.have} |`).join('\n')}
`);return rows.length+' ideas written to docs/IDEAS.md'}
