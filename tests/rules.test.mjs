import test from 'node:test';import assert from 'node:assert/strict';
import {R,IDS,BOARDS,apply,tick,actors,ways,distance,fresh,show,due,roomCode,isCode,seated,present} from '../core/rules.mjs';
import {party} from '../tools/balance.mjs';
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
class Table{constructor(mode,n,seed=1){this.now=1e12;this.rand=rng(seed);this.s=fresh(mode,7,this.now);this.log=[];for(let i=0;i<n;i++)this.ok(null,{t:'join',key:'k'+i})}
  go(seat,m){const r=apply(this.s,seat,m,this);if(r.state){this.s=r.state;this.log.push(...r.events)}return r}
  ok(seat,m){const r=this.go(seat,m);assert.equal(r.why,undefined,JSON.stringify(m)+' '+r.why);return r}
  no(seat,m,why){const before=JSON.stringify(this.s),r=this.go(seat,m);assert.equal(r.why,why,JSON.stringify(m));assert.equal(JSON.stringify(this.s),before)}
  get turn(){return this.s.order[this.s.turn]}
  rollAll(){while(this.s.phase==='roll')this.ok(this.turn,{t:'roll'})}}

test('rooms.json is complete: every state, effect, list and board space exists',()=>{
  for(const [k,M] of Object.entries(R.moves)){assert.ok(M.do||M.relay||M.reply,k);if(M.in)for(const p of M.in)assert.ok(p in R.modes[M.mode].states,k)}
  for(const m of Object.values(R.modes)){assert.ok(m.start in m.states);}
  assert.equal(R.gestures.length,12);assert.ok(IDS.places.includes('FoxValley'));assert.ok(R.names.first.length*R.names.second.length>500);assert.ok(Object.keys(R.party.items).length>=8);
  for(const g of [...R.party.skip,...R.party.teamGames])assert.ok(g in IDS.games,g)});
test('codes have five clear consonants',()=>{const r=rng(3);for(let i=0;i<5000;i++){const c=roomCode(r);assert.ok(isCode(c));assert.ok(!/[AEIOUYLQSVN]/.test(c));assert.ok(!R.code.avoid.some(a=>c.includes(a)))}for(const c of ['bcdfg','BCDF','BCDFGH','AAAAA','',null,['B','C','D','F','G']])assert.ok(!isCode(c))});
test('eight seats, different names, the ninth is refused',()=>{const t=new Table('world',8);assert.equal(new Set(show(t.s).players.map(p=>p.name)).size,8);t.no(null,{t:'join',key:'x'},'full');assert.ok(!JSON.stringify(show(t.s)).includes('"key"'))});
test('every bad message is refused',()=>{
  const t=new Table('world',2),s=[0,0,0,0,0,0,0,0,0,0];
  for(const m of [null,5,'x',[],{},{t:5},{t:'toString'},{t:'__proto__'},{t:'constructor'},{t:'join',key:'z'},{t:'leave',seat:1},{t:'away',seat:1},{t:'gesture'},{t:'gesture',g:'hello there'},{t:'gesture',g:['wave']},{t:'gesture',g:'wave',text:'hi'},
    {t:'pos',e:0,s:s.slice(1)},{t:'pos',e:0,s:[...s.slice(1),'1']},{t:'pos',e:0,s:[NaN,...s.slice(1)]},{t:'pos',e:0,s:[1e9,...s.slice(1)]},{t:'pos',e:0,s:[null,...s.slice(1)]},{t:'pos',e:.5,s},{t:'place',place:'Anywhere'},{t:'task',id:'MeetCrane',n:-1,done:0},{t:'name',a:0,b:99},{t:'name',a:'0',b:1},{t:'look',look:'Bear'},JSON.parse('{"t":"gesture","g":"wave","__proto__":1}')])
    t.no(0,m,'bad');
  t.no(5,{t:'gesture',g:'wave'},'who');t.no(0,{t:'pos',e:4,s},'old');t.no(0,{t:'roll'},'mode');
  assert.deepEqual(t.ok(0,{t:'pos',e:0,s}).relay,{to:'others',msg:{t:'pos',e:0,s,i:0}})});
test('world: the host decides, others ask',()=>{
  const t=new Table('world',3);t.no(1,{t:'place',place:'FoxValley'},'who');t.ok(0,{t:'place',place:'FoxValley'});assert.equal(t.s.epoch,1);
  assert.equal(t.ok(1,{t:'askTask',id:'MeetCrane',n:1,done:1}).relay.to,0);t.ok(0,{t:'task',id:'MeetCrane',n:1,done:1});assert.deepEqual(show(t.s).tasks,{MeetCrane:{n:1,done:1}});
  t.ok(0,{t:'place',place:'StillRiver'});assert.deepEqual(t.s.tasks,{})});
test('host leaves: the next player is host. An empty room waits, then is due',()=>{
  const t=new Table('world',3);t.ok(null,{t:'leave',seat:0});assert.equal(t.s.host,1);t.ok(null,{t:'away',seat:1});assert.equal(t.s.host,2);
  t.ok(null,{t:'back',seat:1});assert.equal(t.s.host,2);assert.equal(due(t.s),0);t.ok(null,{t:'away',seat:1});assert.equal(due(t.s),t.now+60000);
  t.ok(null,{t:'leave',seat:1});t.ok(null,{t:'leave',seat:2});assert.equal(t.s.host,null);assert.equal(due(t.s),t.now+1800000);t.ok(null,{t:'join',key:'n'});assert.equal(t.s.host,0);assert.equal(due(t.s),0)});
test('names: only free ones',()=>{const t=new Table('world',2),p=t.s.seats[1];t.no(0,{t:'name',a:p.a,b:p.b},'taken');t.ok(0,{t:'name',a:0,b:0});assert.equal(show(t.s).players[0].name,'Brave Bramble')});
const start=(n,board='HolidayLake',rounds=5,seed=1)=>{const t=new Table('party',n,seed);t.ok(0,{t:'set',board,rounds});t.ok(0,{t:'start'});return t};
const marks=t=>{const p=t.s.phase;for(const i of actors(t.s))if(t.s.phase===p)t.ok(i,{t:'ready'})};
// everybody takes the first thing on offer until the phase we want
const until=(t,phase)=>{for(let k=0;t.s.phase!==phase;k++){assert.ok(k<500,'never '+phase);const s=t.s,i=actors(s)[0];t.now=Math.max(t.now,s.busy)+100;
  if(['intro','ready','results'].includes(s.phase))marks(t);else if(s.phase==='play'){t.now=s.game.start+3000;t.ok(i,{t:'score',score:i*10})}
  else t.ok(i,{roll:{t:'roll'},way:{t:'way',to:s.phase==='way'?ways(s,s.seats[i].at)[0]:0},shop:{t:'pass'},rival:{t:'rival',on:(i+1)%s.order.length},duel:{t:'sign',sign:'paw'},twist:{t:'twist',id:'sale'}}[s.phase])}return t};
test('boards: one home, every space can be reached whatever is closed, and there is always a way on',()=>{
  for(const [id,b] of Object.entries(BOARDS)){assert.ok(b.spaces.length>=45&&b.spaces.length<=80,id);const G=[...new Set(Object.values(b.gates))],sets={ice:[['ice'],[]],ferry:[['west'],['east']],lights:G.map(g=>G.filter(x=>x!==g)),wind:[['up'],['down']]}[b.special.kind];
    for(const q of b.spaces)assert.ok(q.k in R.party.spaces,q.k);
    for(const open of sets){const s={set:{board:id},open};for(let a=0;a<b.spaces.length;a++){assert.ok(ways(s,a).length>0,`${id} ${a} is a dead end`);assert.ok(distance(s,a,b.home)<99,`${id} ${a} cannot get home`)}}
    const all={set:{board:id},open:G},once=new Set([b.home]);for(const a of once)for(const n of ways(all,a))once.add(n);assert.equal(once.size,b.spaces.length,id)}});
test('start: the bonus stars are told at once, and only the host sets the board',()=>{const t=new Table('party',3);t.no(1,{t:'set',board:'FerryValley',rounds:5},'who');t.no(0,{t:'set',board:'Nowhere',rounds:5},'bad');t.no(0,{t:'set',board:'FerryValley',rounds:7},'bad');t.ok(0,{t:'set',board:'FerryValley',rounds:15});t.ok(0,{t:'start'});
  const v=show(t.s);assert.equal(v.phase,'intro');assert.equal(new Set(v.bonus).size,3);assert.equal(BOARDS.FerryValley.spaces[v.star].k,'spot');assert.ok(JSON.stringify(v).length<4000)});
test('one fox alone needs company',()=>{const t=new Table('party',1);t.no(0,{t:'start'},'few');t.ok(0,{t:'bots',n:3,level:3});assert.equal(show(t.s).players.filter(p=>p.bot===3).length,3);t.ok(0,{t:'bots',n:1,level:1});assert.equal(seated(t.s).length,2);t.ok(0,{t:'start'})});
test('only the fox whose turn it is may act, and only in the right moment',()=>{const t=until(start(4),'roll'),i=t.s.step.i,j=(i+1)%4;t.no(j,{t:'roll'},'who');t.no(i,{t:'way',to:3},'now');t.no(i,{t:'use',item:'twin',on:-1},'item');t.no(i,{t:'use',item:'cake',on:-1},'bad');t.no(i,{t:'late'},'bad');t.no(i,{t:'score',score:5},'now')});
test('a junction asks, and refuses a closed way',()=>{const t=until(start(2),'roll'),i=t.s.step.i,b=BOARDS.HolidayLake,at=b.spaces.findIndex((q,k)=>b.gates[k+'>'+q.next[1]]==='ice'||b.gates[k+'>'+q.next[0]]==='ice'),ice=b.spaces[at].next.find(n=>b.gates[at+'>'+n]);t.s.seats[i].at=at;t.ok(i,{t:'roll'});assert.equal(t.s.phase,'way');assert.equal(show(t.s).step.ways.length,2);t.no(i,{t:'way',to:0},'way');t.ok(i,{t:'way',to:ice});assert.equal(t.s.sp.left,2);
  t.s.sp.left=1;const u=until(t,'roll');u.s.seats[u.s.step.i].at=at;u.ok(u.s.step.i,{t:'roll'});u.ok(u.s.step.i,{t:'way',to:ice});until(u,'roll');assert.ok(u.log.some(e=>e.what==='break'));for(const p of u.s.seats.filter(Boolean))assert.notEqual(b.spaces[p.at].g,'ice')});
const turnOf=(n,change)=>{const t=until(start(n),'roll');change(t.s.seats[t.s.step.i],t.s,t.s.step.i);return[t,t.s.step.i]};
test('a star costs coins and then moves away',()=>{const [t,i]=turnOf(2,(p,s)=>{p.coins=20;p.at=3;s.star=5});t.rand=()=>.5;t.ok(i,{t:'roll'});const e=t.log.find(e=>e.kind==='star');assert.equal(e.i,i);assert.equal(e.n,-12);assert.equal(t.s.seats[i].stars,1);assert.notEqual(t.s.star,5)});
test('items do what they say',()=>{const S0=R.party.shortCoins; // a short party starts with more

  let [t,i]=turnOf(3,p=>{p.pack=['careful','twin'];p.at=0});t.no(i,{t:'use',item:'careful',on:7},'item');t.ok(i,{t:'use',item:'careful',on:2});t.no(i,{t:'use',item:'twin',on:-1},'item');t.ok(i,{t:'roll'});assert.deepEqual(t.log.findLast(e=>e.kind==='dice').dice,[2]);assert.equal(t.s.seats[i].at,2);
  [t,i]=turnOf(3,p=>{p.pack=['twin'];p.at=0});t.ok(i,{t:'use',item:'twin',on:-1});t.ok(i,{t:'roll'});assert.equal(t.log.findLast(e=>e.kind==='dice').dice.length,3);
  [t,i]=turnOf(3,p=>{p.pack=['swap'];p.at=20});const j=(i+1)%3;t.s.seats[j].at=30;t.no(i,{t:'use',item:'swap',on:i},'item');t.ok(i,{t:'use',item:'swap',on:j});assert.deepEqual([t.s.seats[i].at,t.s.seats[j].at],[30,20]);
  [t,i]=turnOf(2,(p,s,i)=>{s.honey[2]=1-i;p.at=0;p.coins=9;p.pack=['careful']});t.ok(i,{t:'use',item:'careful',on:2});t.ok(i,{t:'roll'});assert.equal(t.s.seats[1-i].coins,S0+5);assert.deepEqual(t.s.honey,{});
  [t,i]=turnOf(2,(p,s,i)=>{s.honey[2]=1-i;p.at=0;p.pack=['careful','leaf']});t.ok(i,{t:'use',item:'careful',on:2});t.ok(i,{t:'roll'});assert.equal(t.s.seats[1-i].coins,S0);assert.deepEqual(t.s.seats[i].pack,[]);
  [t,i]=turnOf(2,p=>{p.mud=true});t.ok(i,{t:'roll'});assert.ok(t.log.findLast(e=>e.kind==='dice').dice.every(d=>d<=3))});
test('duel: paw beats tail, tail beats nose, nose beats paw, and the choice stays secret',()=>{for(const [a,b,won] of [['paw','tail',0],['tail','nose',0],['nose','paw',0],['tail','paw',1],['paw','paw',null]]){const [t,i]=turnOf(2,(p,s)=>{s.phase='rival'});t.ok(i,{t:'rival',on:1-i});t.ok(i,{t:'sign',sign:a});assert.ok(!JSON.stringify(show(t.s).step).includes(a));t.no(i,{t:'sign',sign:a},'who');t.ok(1-i,{t:'sign',sign:b});const e=t.log.find(e=>e.kind==='duel');assert.equal(e.won,won===null?null:won===0?i:1-i)}});
test('small games: practice page, no early or impossible score, teams share a rank',()=>{for(let seed=1;seed<14;seed++){const t=until(start(4,'FerryValley',5,seed),'ready'),g=t.s.game;assert.ok(!R.party.skip.includes(g.id));t.no(0,{t:'score',score:1},'now');marks(t);assert.equal(t.s.phase,'play');t.no(0,{t:'score',score:10},'early');t.now=t.s.game.start+5000;t.no(0,{t:'score',score:999},'score');for(const i of [0,1,2,3])t.ok(i,{t:'score',score:100+i});
  const R0=t.s.game.ranks;assert.equal(R0.length,4);if(g.teams){assert.equal(g.teams.flat().length,4);for(const T of g.teams)assert.equal(new Set(T.map(i=>R0.find(r=>r.i===i).rank)).size,1)}else assert.deepEqual(R0.map(r=>r.i),[3,2,1,0])}});
test('missing scores count as nothing',()=>{const t=until(start(2),'play');t.now=t.s.game.start+3000;t.ok(0,{t:'score',score:50});t.no(0,{t:'score',score:60},'who');t.now=t.s.until;const r=tick(t.s,t);assert.deepEqual(r.state.game.ranks.map(r=>r.score),[50,0])});
test('an absent player does not hold up the party. One who leaves is played on by a computer fox, and a newcomer takes that fox over',()=>{
  const t=until(start(3),'roll'),i=t.s.step.i;t.ok(null,{t:'away',seat:i});assert.ok(t.s.until<=Math.max(t.now,t.s.busy)+3000);t.now=t.s.until;const r=tick(t.s,t);assert.ok(r.ok);t.s=r.state;
  t.ok(null,{t:'leave',seat:i});assert.equal(t.s.seats[i].bot,2);const coins=t.s.seats[i].coins;t.ok(null,{t:'join',key:'new'});assert.equal(t.s.seats[i].key,'new');assert.equal(t.s.seats[i].bot,0);assert.equal(t.s.seats[i].coins,coins)});
test('when all are away the party waits, and goes on when somebody is back',()=>{const t=until(start(2),'roll'),left=t.s.until-t.now;t.ok(null,{t:'away',seat:0});t.ok(null,{t:'away',seat:1});assert.equal(tick(t.s,{now:t.now+1e6}),null);t.now+=30000;t.ok(null,{t:'back',seat:0});assert.ok(t.s.until-t.now>=Math.min(left,3000)-1);t.ok(null,{t:'leave',seat:0});t.ok(null,{t:'leave',seat:1});assert.equal(t.s.phase,'lobby');assert.equal(seated(t.s).length,0)});
test('whole parties end, for every board, length and number of foxes',()=>{let seed=50;for(const board of Object.keys(BOARDS))for(const rounds of R.party.lengths)for(const n of [2,3,5,8]){const {s}=party(board,rounds,Array(n).fill(0).map((_,i)=>1+i%3),seed++);assert.equal(s.phase,'over');assert.equal(s.round,rounds)}});
test('8,000 random moves never break a room',()=>{
  for(const mode of ['world','party']){const t=new Table(mode,3,9),r=rng(5),names=Object.keys(R.moves),any=a=>a[Math.floor(r()*a.length)];let ends=0;
    for(let k=0;k<4000;k++){t.now+=r()*9000;const mv=any(names),server=R.moves[mv].who==='server',i=Math.floor(r()*8),s0=t.s,W=s0.star!=null&&s0.step?ways(s0,s0.seats[s0.step.i].at):[0];
      const m=server?{t:mv,...{join:{key:'k'},away:{seat:i},back:{seat:i},leave:{seat:i}}[mv]}:{t:mv,...{gesture:{g:'bow'},pos:{e:s0.epoch,s:Array(10).fill(0)},place:{place:any(IDS.places)},askPlace:{place:any(IDS.places)},task:{id:any(IDS.tasks),n:1,done:0},askTask:{id:any(IDS.tasks),n:1,done:0},name:{a:any([0,1,2]),b:0},look:{look:any(IDS.looks)},set:{board:any(Object.keys(BOARDS)),rounds:5},bots:{n:any([0,2,4]),level:2},use:{item:any(Object.keys(R.party.items)),on:any([-1,1,2])},way:{to:any(W)},buy:{item:any(Object.keys(R.party.items))},rival:{on:i},sign:{sign:'nose'},twist:{id:'double'},score:{score:any([0,50,300])}}[mv]};
      if(!(['leave','away'].includes(mv)&&r()<.99))t.go(server?null:i,m);for(let q=0;q<3;q++){const x=tick(t.s,t);if(x){assert.ok(x.ok,x.why);t.s=x.state;ends+=x.events.some(e=>e.kind==='over')}}
      const s=t.s;show(s);due(s);assert.ok(s.phase in R.modes[mode].states);if(present(s).length)assert.ok(present(s).includes(s.host),'a present host');for(const o of s.order??[])assert.ok(s.seats[o]);for(const x of seated(s))assert.ok(!(s.seats[x].coins<0))}
    if(mode==='party')assert.ok(ends>0,'no party ended')}});
