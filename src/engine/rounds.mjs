// Played alone, a small game is a run of five rounds in the same place. Every round is laid out anew and asks for more.
// Everything that changes from round to round stands in this file, as data. A list of five values gives one value for each round.
//   count, level, crack   numbers of the task          secs      time for the round
//   terrain, items        what the place is made of     new       what the player is told when the round begins ('' for the first)
//   mood                  the light, and a law of the place: night, dusk, wind, light (feet), gale
// GAMES adds to KINDS and wins where both speak. A party plays one round and never reads this file.
export const ROUNDS=5;
export const starsFor=done=>done>=5?3:done>=4?2:done>=2?1:0;
export const MOODS={
  night:{sky:{top:'#0c1638',edge:'#34406e',sun:'#a4bcf4',power:1.9,fill:1.35,stars:1,motes:'fireflies'}},
  dusk:{sky:{top:'#4a4f96',edge:'#ff9a78',sun:'#ffb888',power:2.5,fill:1.2,stars:.2}},
  wind:{law:{wind:1.6}},
  gale:{law:{wind:2.6},sky:{top:'#5c6c7c',edge:'#aeb8bc',sun:'#e2e8ea',power:2.6,fill:1.5}},
  light:{law:{gravity:.45,glide:.7},sky:{top:'#2a2a66',edge:'#b9a4e6',sun:'#e6dcff',power:2.4,fill:1.4,stars:.7}}
};
const WORDS=['no','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen'];
export const word=n=>WORDS[n]??String(n);
export const KINDS={
  echo:{count:[2,3,3,4,4],level:[2,2,3,3,4],secs:[150,150,180,210,240],items:{s:{count:[5,5,5,6,6]}},label:'Sing back {n} songs',
    mood:[null,'dusk',null,'night','night'],new:['','The evening choir','Longer songs','A sixth stone, and night','The longest songs']},
  race:{count:[8,9,10,11,12],level:[6.4,6.55,6.7,6.85,7],secs:[80,85,95,105,115],mood:[null,null,'dusk','wind','night'],
    new:['','A longer lap, a fresher hare','More flags at dusk','Wind on the track','The hare’s best time']},
  channel:{count:[1,2,2,3,3],level:[4,4,5,5,6],secs:[150,200,240,280,300],mood:[null,'dusk',null,'night',null],new:['','Two gardens, one after the other','Bigger gardens','Three gardens, by night','The biggest gardens']},
  push:{count:[1,1,1,2,2],secs:[80,85,90,130,150],label:'Fill {n} plates',items:{p:{count:[1,1,1,2,2],from:[9,11,13,10,12],to:[10,12,14,11,13]},s:{count:[1,1,1,2,2]},rocks:{from:[18,18,18,17,17]}},
    mood:[null,null,'dusk',null,'night'],new:['','The plate is farther away','The longest way to roll','Two stones, two plates','Two stones, far away, by night']},
  douse:{count:[6,9,12,15,18],level:[9,12,15,18,22],secs:[120,130,140,150,170],items:{pines:{count:[22,26,30,34,38]}},mood:[null,null,null,null,'night'],
    new:['','More trees on fire','It spreads faster','One well has run dry','The whole wood, by night']},
  fly:{secs:[75,85,95,105,120],label:'Fly through {n} rings',mood:[null,'dusk',null,'night','gale'],new:['','More rings, evening light','The rings hang higher','Night flight','The long way round, in a gale']},
  hop:{level:[1.5,1.4,1.3,1.2,1.1],secs:[90,95,100,110,120],terrain:{isle:[24,28,32,36,40],size:[40,44,48,52,56]},items:{f:{at:[[0,-26,0,0],[0,-30,0,0],[0,-34,0,0],[0,-38,0,0],[0,-42,0,0]]}},
    mood:[null,null,'dusk',null,null],new:['','A wider lake','The leaves sink sooner','Wider still','The widest lake of all']},
  herd:{secs:[120,130,140,150,165],mood:[null,null,'dusk','night','night'],new:['','More of them','More, and farther away','More, by night','All of them']},
  dig:{count:[6,8,9,11,13],secs:[100,120,130,150,170],mood:[null,'dusk',null,'light','night'],new:['','More under the ground','Even more','Light feet: you jump high and land late','The great dig']},
  beam:{count:[2,3,3,3,4],level:[3,3,4,5,6],secs:[150,180,210,240,300],mood:[null,null,'dusk',null,'night'],new:['','The light comes from three sides','One more mirror','Five mirrors each time','Six mirrors, four times, by night']},
  gather:{secs:[120,130,140,150,170],mood:[null,null,'dusk','night','wind'],new:['','More to fetch','A fifth owl is awake','Darker, and farther out','Wind, and six owls']},
  slide:{count:[12,13,14,16,18],secs:[40,45,50,55,60],terrain:{size:[118,132,150,170,190],scale:[1,1.1,1.25,1.4,1.55]},items:{g:{count:[20,23,26,30,34]},r:{count:[13,17,22,28,34]},s:{count:[7,8,10,12,14]},p:{count:[40,45,51,58,64]}},
    mood:[null,null,'dusk',null,'night'],new:['','A longer slope','More rocks','Longer, and steeper turns','The whole mountain, by night']},
  trail:{secs:[34,38,43,48,54],terrain:{size:[118,130,148,168,190],scale:[1,1.1,1.25,1.4,1.55]},items:{l:{count:[17,21,26,31,36]},b:{count:[9,10,12,14,16]},m:{count:[60,66,76,86,96]},p:{count:[50,56,64,72,80]}},
    mood:[null,'dusk',null,'night','gale'],new:['','A longer trail, more logs','Logs closer together','The night trail','The longest trail, before the storm']},
  soccer:{count:[2,3,3,3,4],level:[5,5.2,5.45,5.7,5.9],secs:[80,90,95,100,125],label:'Score {n} goals',mood:[null,null,'dusk',null,'night'],new:['','Three goals now','They run faster','They have learned your tricks','The final: four goals']},
  mice:{count:[12,16,20,25,30],secs:[60,65,75,85,95],label:'Catch {n} mice',mood:[null,null,'dusk','light','night'],new:['','More mice','Evening mice','Light feet: long pounces','Mouse night']},
  tag:{count:[12,15,18,21,24],level:[6.6,6.75,6.9,7.05,7.2],secs:[80,90,100,115,130],label:'Hold the ribbon for {n} seconds',mood:[null,null,'dusk',null,'night'],new:['','Hold it longer','They are quicker now','Longer again','The last chase']},
  thinice:{count:[8,10,12,14,16],level:[5,5,6,6,7],crack:[.55,.52,.49,.46,.43],secs:[75,85,95,110,125],label:'Take {n} gems',mood:[null,null,'dusk',null,'night'],new:['','More gems','Thinner ice','Thinner still','The thinnest ice, by night']},
  freeze:{count:[3,3,4,4,5],crack:[1,.9,.85,.8,.72],secs:[80,85,105,110,130],label:'Fetch {n} feathers',mood:[null,'dusk',null,'night','night'],new:['','The owl turns sooner','A fourth feather','The owl is wide awake','Five feathers']},
  cache:{count:[8,9,10,11,12],secs:[100,110,120,130,140],mood:[null,null,'dusk',null,'night'],new:['','They hid six','They hid seven','They hid eight','They hid nine, by night']},
  salmon:{count:[10,13,16,20,24],secs:[70,75,85,100,115],label:'Catch {n} salmon',mood:[null,null,'dusk',null,'night'],new:['','More fish','Evening fish','A bigger supper','Winter is long: a whole larder']}
};
const owls=[4,4,5,5,6];
export const GAMES={
  DeepEcho:{count:[2,3,3,4,4],level:[3,3,4,4,5],items:{s:{count:[6,6,6,6,7]}},mood:[null,'dusk',null,'night','night'],new:['','One more song','Longer songs','A fourth song, by night','A seventh stone, the longest songs']},
  BucketBrigade:{items:{w2:{at:[[9,5,0,0],[9,5,0,0],[9,5,0,0],null,null]}}},
  SkyRings:{count:[8,9,10,12,14],level:[9,9,10,11,11]},
  StormRings:{count:[10,11,12,13,15],level:[11,11,12,12,12],mood:[null,null,'wind','wind','gale'],new:['','More rings','The wind wakes','The rings hang farther apart','The heart of the storm']},
  CanopyRings:{count:[9,10,11,13,15],level:[10,10,10,11,11],label:'Glide through {n} rings'},
  FireflyRound:{count:[5,6,7,8,9],items:{f:{count:[6,7,8,9,10],to:[21,22,23,23,24]}},label:'Bring {n} fireflies to the tree'},
  RabbitPile:{count:[5,6,7,8,9],items:{r:{count:[7,8,9,10,11],to:[18,20,21,22,22]}},label:'Bring {n} rabbits to the flag'},
  TruffleHunt:{label:'Dig up {n} moon truffles'},BackYards:{label:'Dig up {n} good things'},
  OwlWatch:{count:[4,6,7,8,9],items:{f:{count:[4,6,7,8,9]},o:{count:owls}},label:'Collect {n} feathers'},
  PieNight:{count:[4,5,6,7,8],items:{f:{count:[4,5,6,7,8]},o:{count:owls}},label:'Carry off {n} pies'},
  FrostMirrors:{count:[2,2,3,3,4],level:[3,4,4,5,6],new:['','Four mirrors','The light comes from three sides','Five mirrors each time','Six mirrors, four times, by night']},
  FreezeOwl:{items:{f4:{type:'OwlFeatherLight',gap:1,at:[null,null,[-2.6,-17,0,0],[-2.6,-17,0,0],[-2.6,-17,0,0]]},f5:{type:'OwlFeatherLight',gap:1,at:[null,null,null,null,[2.6,-17,0,0]]}}},
  CacheThieves:{label:'Bury three, find {m}'},WinterStores:{label:'Bury three acorns, find {m}'},
  BoulderDay:{label:'Close {n} gaps',new:['','The gap is farther away','The longest way to roll','Two boulders, two gaps','Two boulders, far away, by night']}
};
// The buttons each kind of play needs. Everything else stays off a small screen.
export const BUTTONS={race:['jump'],trail:['jump'],slide:['jump'],fly:['jump'],hop:['jump'],thinice:['jump'],douse:['act'],dig:['act'],channel:['act'],beam:['act'],echo:['act'],cache:['act','sniff'],soccer:['tail'],mice:['pounce'],salmon:['pounce','tail'],tag:['pounce'],push:[],herd:[],gather:[],freeze:[]};
const at=(v,k)=>Array.isArray(v)&&v.length===ROUNDS?v[k]:v,each=(o,k)=>Object.fromEntries(Object.entries(o??{}).map(([a,v])=>[a,at(v,k)]));
// Everything one round changes, ready for the world to use. k counts from 0.
export function roundOf(place,kind,k){
  const A=KINDS[kind],B=GAMES[place]??{};if(!A||!(k>=0&&k<ROUNDS))return null;const R={...A,...B},items={...A.items};
  for(const [n,v] of Object.entries(B.items??{}))items[n]={...items[n],...v};
  const count=at(R.count,k),mood=MOODS[at(R.mood,k)]??{},task={};if(count)task.count=count;if(R.level)task.level=at(R.level,k);if(R.crack)task.crack=at(R.crack,k);
  if(R.label)task.label=R.label.replace('{n}',word(count)).replace('{m}',word(count-3)).replace(/\b(one \w+)s\b/,'$1');
  return{task,seconds:at(R.secs,k),new:at(R.new,k),mood:at(R.mood,k)??null,sky:mood.sky??{},law:mood.law??{},terrain:each(A.terrain,k),items:Object.fromEntries(Object.entries(items).map(([n,v])=>[n,each(v,k)]))}
}
// Lays the changes of a round over the things a place is made of. A thing whose place is null is left out this time.
export function lay(items,change){const out={...items};for(const [n,v] of Object.entries(change)){if('at'in v&&v.at===null){delete out[n];continue}if(out[n]||v.type)out[n]={...out[n],...v}}return out}
