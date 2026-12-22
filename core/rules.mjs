// Room rules. No network, no clock and no random numbers of its own: all three are handed in, so every rule can be tested.
// apply(state, seat, msg, {now, rand}) checks one move against rooms.json and returns
//   {ok:false, why}                    refused, nothing changed
//   {ok:true, relay:{to, msg}}         pass this on (to: 'others', 'all' or a seat number), state is unchanged
//   {ok:true, state, events}           a new state and what happened
//   {ok:true, state, relay, chunk}     building: a new state, passed on as it came. chunk: the keys of state.blocks that changed // blocks
//   {ok:true, reply}                   an answer for the asker only // blocks
// seat is a seat number for a player, or null for the server itself.
// tick(state, {now, rand}) does the next thing that is due by itself: a computer fox moves, or a time limit ends. Null when nothing is due.
import {R,IDS,BOARDS} from './data.mjs';
import {PARTY,showParty,actors,running,go,allMarked,startSeat,resume} from './party.mjs';
import {decide} from './bots.mjs';
export {R,IDS,BOARDS,actors,decide};
export {ways,distance,costOf,standings,startSeat} from './party.mjs';
const own=Object.hasOwn,LISTS={gestures:R.gestures,places:IDS.places,tasks:IDS.tasks,looks:IDS.looks,signs:R.signs,boards:Object.keys(BOARDS),items:Object.keys(R.party.items),twists:Object.keys(R.party.twists)};
const between=(v,[a,b])=>typeof v==='number'&&v>=a&&v<=b; // NaN fails both
const POS=Object.values(R.pos);
// blocks. A value is kind + turn*64 + (open ? 256 : 0), as in src/engine/blocks.mjs. 0 takes the block away.
const B=R.build,okBlock=v=>{if(v===0)return true;const k=v&63;return v>0&&v<512&&k>0&&k<=B.kinds&&((v&192)===0||B.turns.includes(k))&&(v<256||B.opens.includes(k))};
const FIELD={
  int:(v,r)=>Number.isInteger(v)&&between(v,r),
  num:(v,r)=>between(v,r),
  list:(v,n)=>typeof v==='string'&&LISTS[n].includes(v),
  one:(v,n)=>R.party[n].includes(v),
  index:(v,n)=>Number.isInteger(v)&&v>=0&&v<R.names[n].length,
  tuple:v=>Array.isArray(v)&&v.length===POS.length&&v.every((x,i)=>between(x,POS[i])),
  blocks:v=>Array.isArray(v)&&v.length>1&&v.length%2===0&&v.length<=B.perMessage*2&&v.every((x,i)=>Number.isInteger(x)&&(i%2?okBlock(x):x>=0&&x<B.cells)) // blocks: cell, value, cell, value
};
const plain=m=>m!==null&&typeof m==='object'&&!Array.isArray(m);
export const seated=s=>s.seats.map((p,i)=>p&&i).filter(i=>i!==null);
export const people=s=>seated(s).filter(i=>!s.seats[i].bot);
export const present=s=>people(s).filter(i=>!s.seats[i].gone);
export const nameOf=p=>R.names.first[p.a]+' '+R.names.second[p.b];

export function check(s,seat,m){
  if(!plain(m)||typeof m.t!=='string'||!own(R.moves,m.t))return 'bad';
  const M=R.moves[m.t],F=M.fields??{};
  if((M.who==='server')!==(seat===null))return seat===null?'who':'bad';
  if(seat!==null){ // the server's own moves carry trusted values
    if(!s.seats[seat])return 'who';
    if(Object.keys(m).length!==Object.keys(F).length+1)return 'bad';
    for(const [k,spec] of Object.entries(F)){const [kind,arg]=Object.entries(spec)[0];if(!own(m,k)||!FIELD[kind](m[k],arg))return 'bad'}
  }
  if(M.mode&&M.mode!==s.mode)return 'mode';
  if(M.in&&!M.in.includes(s.phase))return 'now';
  if(M.who==='host'&&seat!==s.host||M.who==='actor'&&!actors(s).includes(seat))return 'who';
  if(M.sameEpoch&&m.e!==s.epoch)return 'old';
  return null
}
// home: true when the game shows everything before it goes on, so the rules need not add time for pictures
export function apply(state,seat,m,{now,rand=Math.random,home=false}={}){
  const why=check(state,seat,m);if(why)return{ok:false,why};
  const M=R.moves[m.t];
  if(M.reply)return{ok:true,reply:REPLY[M.reply](state,m)}; // blocks
  if(M.relay&&!M.do)return{ok:true,relay:{to:M.relay==='host'?state.host:M.relay,msg:{...m,i:seat}}};
  const {blocks,...rest}=state,c={s:{...structuredClone(rest),blocks:blocks??{}},seat,m,now,rand,home,events:[]}; // blocks are shared, never copied whole: build replaces only the parts it changes
  for(const name of M.do){const no=DO[name](c);if(no)return{ok:false,why:no}}
  if(M.relay)return{ok:true,state:c.s,events:c.events,chunk:c.chunk,relay:{to:M.relay,msg:{...m,i:seat}}}; // blocks
  return{ok:true,state:c.s,events:c.events}
}
export function fresh(mode,seed,now){
  return{mode,seed,phase:R.modes[mode].start,until:0,place:null,epoch:0,tasks:{},...mode==='world'?{blocks:{},count:0}:{},host:null,seats:Array(R.limits.players).fill(null),empty:now,
    ...mode==='party'?{busy:0,think:0,set:{board:'HolidayLake',rounds:5},order:[],turn:0,round:0,game:null,step:null,marks:[],recent:[]}:{}}
}
// What players may see. Seat keys never leave the server except to their owner.
export function show(s){
  const v={mode:s.mode,seed:s.seed,phase:s.phase,host:s.host,epoch:s.epoch,players:seated(s).map(i=>{const p=s.seats[i];return{i,name:nameOf(p),look:p.look,on:!p.gone,...s.mode==='party'?{bot:p.bot??0,coins:p.coins,stars:p.stars,at:p.at,pack:p.pack,mud:p.mud,st:p.st}:{}}})};
  return s.mode==='world'?{...v,place:s.place,tasks:s.tasks,count:s.count??0}:{...v,...showParty(s)}
}
const botDue=s=>actors(s).some(i=>s.seats[i]?.bot);
// The next moment something must happen, or 0.
export function due(s,L=R.limits){
  const t=s.seats.filter(p=>p?.gone).map(p=>p.gone+L.seatSeconds*1000);if(s.empty)t.push(s.empty+L.emptySeconds*1000);
  else if(s.mode==='party'){if(s.until)t.push(s.until);if(s.phase==='play')for(const p of Object.values(s.game.plan??{}))t.push(p.at);else if(botDue(s))t.push(s.think)}
  return t.length?Math.min(...t):0
}
export function tick(s,x){
  if(s.mode!=='party'||s.empty)return null; // nobody is watching, so the party waits
  if(s.phase==='play'){const p=Object.entries(s.game.plan??{}).find(([,p])=>p.at<=x.now);if(p){const r=apply(s,+p[0],{t:'score',score:p[1].score},x);return r.ok?r:apply(s,null,{t:'late'},x)}}
  else if(s.think<=x.now){const i=actors(s).find(i=>s.seats[i].bot);if(i!==undefined){const r=apply(s,i,decide(s,i,x.rand??Math.random),x);if(r.ok)return r;return apply(s,null,{t:'late'},x)}}
  if(s.until&&s.until<=x.now&&!x.patient)return apply(s,null,{t:'late'},x);
  return null
}
export const roomCode=rand=>{const {letters,length,avoid}=R.code;for(;;){let c='';while(c.length<length)c+=letters[Math.floor(rand()*letters.length)];if(!avoid.some(a=>c.includes(a)))return c}};
export const isCode=c=>typeof c==='string'&&c.length===R.code.length&&[...c].every(l=>R.code.letters.includes(l));

// ---- answers named by rooms.json. blocks: all blocks of the place in pieces, in the order of their cells. The asker sends back `next` until it is null.
const REPLY={blocks(s,m){const L=[];for(const [k,M] of Object.entries(s.blocks??{}))if(k.startsWith(s.place+'/'))for(const c in M)if(+c>m.after)L.push(+c,M[c]);
  const order=[];for(let i=0;i<L.length;i+=2)order.push(i);order.sort((a,b)=>L[a]-L[b]);const part=order.slice(0,B.piece),c=part.flatMap(i=>[L[i],L[i+1]]);
  return{t:'blocks',e:s.epoch,after:m.after,c,next:order.length>B.piece?c.at(-2):null}}};
// ---- effects for both modes. The party has its own in party.mjs
const pick=(c,n)=>Math.floor(c.rand()*n),say=(c,kind,data)=>c.events.push({kind,...data});
const newHost=c=>{const s=c.s,here=present(s);if(here.includes(s.host))return;
  if(!here.length){if(!people(s).includes(s.host))s.host=null;return} // an empty room keeps its host until somebody comes back
  const from=s.host??-1;s.host=here.find(i=>i>from)??here[0];say(c,'host',{i:s.host})};
const watchEmpty=c=>{const s=c.s;if(present(s).length){if(s.empty&&running(s))resume(s,c.now-s.empty);s.empty=0}else s.empty||=c.now};
const taken=(s,a,b,not)=>s.seats.some((p,i)=>p&&i!==not&&p.a===a&&p.b===b);
const newName=c=>{let a,b;do{a=pick(c,R.names.first.length);b=pick(c,R.names.second.length)}while(taken(c.s,a,b));return{a,b}};
const looks=i=>IDS.looks[i%IDS.looks.length];
const prune=s=>{if(s.order)s.order=s.order.filter(i=>s.seats[i])};
const DO={
  ...PARTY,
  join(c){const s=c.s;let i=s.seats.indexOf(null);const bot=s.seats.findIndex(p=>p?.bot);
    if(bot>=0&&(running(s)||i<0)){i=bot;Object.assign(s.seats[i],{key:c.m.key,bot:0,gone:0})} // a late friend takes over a computer fox with all it has
    else{if(i<0)return 'full';s.seats[i]={...newName(c),look:looks(i),key:c.m.key,gone:0,...s.mode==='party'?startSeat():{}};if(running(s))s.order.push(i)}
    say(c,'join',{i});newHost(c);watchEmpty(c)},
  bots(c){const s=c.s;s.seats=s.seats.map(p=>p?.bot?null:p);for(let n=c.m.n,i=0;i<8&&n>0;i++)if(!s.seats[i]){s.seats[i]={...newName(c),look:looks(i),key:'',gone:0,bot:c.m.level,...startSeat()};n--}prune(s)},
  away(c){const p=c.s.seats[c.m.seat];if(!p||p.gone||p.bot)return 'who';p.gone=c.now;say(c,'away',{i:c.m.seat});newHost(c);watchEmpty(c);left(c)},
  back(c){const s=c.s,p=s.seats[c.m.seat];if(!p)return 'who';p.gone=0;say(c,'back',{i:c.m.seat});newHost(c);watchEmpty(c);
    if(running(s)&&s.until&&actors(s).includes(c.m.seat))s.until=Math.max(s.until,c.now+R.modes.party.states[s.phase].seconds*1000||0)},
  leave(c){const s=c.s,i=c.m.seat,p=s.seats[i];if(!p||p.bot)return 'who';
    if(running(s))Object.assign(p,{bot:2,key:'',gone:0});else{s.seats[i]=null;prune(s)} // in a party a computer fox plays on
    say(c,'leave',{i});newHost(c);watchEmpty(c);
    if(!people(s).length){if(s.mode==='party'){const f=fresh('party',s.seed,c.now);Object.assign(s,f,{empty:s.empty,epoch:s.epoch})}}else left(c)},
  rename(c){const {a,b}=c.m;if(taken(c.s,a,b,c.seat))return 'taken';Object.assign(c.s.seats[c.seat],{a,b})},
  dress(c){c.s.seats[c.seat].look=c.m.look},
  go(c){const s=c.s;s.place=c.m.place;s.epoch++;s.tasks={};say(c,'place',{place:s.place})},
  // blocks. s.blocks is {'place/chunk': {cell: value}}. A chunk is 16 by 16 columns. Each player has a purse of changes that fills up again.
  build(c){const s=c.s,p=s.seats[c.seat],L=c.m.c,n=L.length/2;if(!s.place)return 'now';
    const had=Math.min(B.burst,(p.purse??B.burst)+Math.max(0,c.now-(p.purseAt??c.now))/1000*B.perSecond);if(had<n)return 'fast';
    const next={...s.blocks},fresh=new Set();let count=s.count??0;
    for(let i=0;i<L.length;i+=2){const cell=L[i],v=L[i+1],k=s.place+'/'+((cell>>4&15)|(cell>>12&15)<<4);if(!fresh.has(k)){next[k]={...next[k]};fresh.add(k)}
      const old=next[k][cell]??0;count+=(v?1:0)-(old?1:0);if(v)next[k][cell]=v;else delete next[k][cell]}
    if(count>B.most&&count>(s.count??0))return 'full';
    for(const k of fresh)if(!Object.keys(next[k]).length)delete next[k];
    p.purse=had-n;p.purseAt=c.now;s.blocks=next;s.count=count;c.chunk=[...fresh]},
  progress(c){const {id,n,done}=c.m;c.s.tasks[id]={n,done};say(c,'task',{id,n,done})},
  // time is up: the rules decide what a sensible fox would do
  late(c){const s=c.s;if(R.modes.party.states[s.phase].marks||s.phase==='play')return go(c);
    for(const i of actors(s)){if(!actors(c.s).includes(i))continue;const r=apply(c.s,i,decide(c.s,i,c.rand,2),c);if(!r.ok)throw Error(`late ${s.phase} ${r.why}`);c.s=r.state;c.events.push(...r.events)}}
};
// somebody dropped out: do not make the others wait
const left=c=>{const s=c.s;if(!running(s)||s.empty)return;if(allMarked(s))return go(c);if(s.phase!=='play'&&s.until&&!R.modes.party.states[s.phase].marks&&actors(s).every(i=>s.seats[i].gone||s.seats[i].bot))s.until=Math.min(s.until,Math.max(c.now,s.busy)+R.party.awaySeconds*1000)};
// A typing mistake in rooms.json should fail when the Worker starts, not in the middle of a game.
for(const [k,M] of Object.entries(R.moves)){for(const d of M.do??[])if(!DO[d])throw Error(`rooms.json: ${k} names an unknown effect`);if(M.reply&&!REPLY[M.reply])throw Error(`rooms.json: ${k} names an unknown answer`)}
