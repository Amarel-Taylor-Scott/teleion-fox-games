// The party: a board that is a graph, turns, items, small games. All numbers and words are in rooms.json, all spaces in boards.json.
import {R,IDS,BOARDS} from './data.mjs';
const P=R.party,STATES=R.modes.party.states,own=Object.hasOwn,{min,max,floor}=Math;
const pick=(c,n)=>floor(c.rand()*n),any=(c,L)=>L[pick(c,L.length)];
export const running=s=>s.mode==='party'&&!['lobby','over'].includes(s.phase);
export const startSeat=()=>({coins:P.startCoins,stars:0,at:0,pack:[],mud:false,st:{steps:0,games:0,thorns:0,used:0,lucky:0,peak:P.startCoins}});
const B=s=>BOARDS[s.set.board],here=s=>s.seats.map((p,i)=>i).filter(i=>s.seats[i]&&!s.seats[i].bot&&!s.seats[i].gone);
// Every event takes a moment to watch. The next time limit starts after it.
const say=(c,kind,data={},times=1)=>{c.events.push({kind,...data});if(!c.home)c.s.busy=max(c.s.busy,c.now)+(P.pace[kind]??0)*times*1000};
const enter=(c,phase)=>{const s=c.s,S=STATES[phase],from=max(c.now,s.busy);s.phase=phase;s.marks=[];s.until=S.seconds?from+S.seconds*1000:0;s.think=from+500+c.rand()*700;
  if(!S.marks&&S.seconds&&actors(s).every(i=>s.seats[i].gone))s.until=min(s.until,from+P.awaySeconds*1000)};
export const resume=(s,ms)=>{for(const k of ['until','think','busy'])if(s[k])s[k]+=ms;const g=s.game;if(g?.start){g.start+=ms;g.end+=ms;for(const p of Object.values(g.plan??{}))p.at+=ms}};

// ---- who may act now
export function actors(s){
  if(s.mode!=='party')return[];
  if(STATES[s.phase].marks)return here(s).filter(i=>!s.marks.includes(i));
  if(s.phase==='play')return s.game.in.filter(i=>!own(s.game.scores,i));
  if(s.phase==='twist')return[s.picker];
  if(s.phase==='duel')return s.step.duel.filter(i=>!own(s.step.signs,i));
  return['roll','way','shop','rival'].includes(s.phase)?[s.step.i]:[]
}
export const allMarked=s=>STATES[s.phase].marks&&here(s).length>0&&here(s).every(i=>s.marks.includes(i));

// ---- the board as a graph
export const ways=(s,at)=>{const b=B(s);return b.spaces[at].next.filter(n=>{const g=b.gates[at+'>'+n];return !g||s.open.includes(g)})};
const FAR=new Map(); // steps from a space to every other, kept per board and per set of open ways
export function distance(s,from,to=s.star){
  const key=s.set.board+'|'+s.open.join()+'|'+from;let D=FAR.get(key);
  if(!D){D=Array(B(s).spaces.length).fill(99);D[from]=0;for(const q=[from];q.length;){const a=q.shift();for(const n of ways(s,a))if(D[n]===99&&n!==from){D[n]=D[a]+1;q.push(n)}}FAR.set(key,D)}
  return D[to]??99
}
export const costOf=s=>s.twist==='sale'?P.saleCost:P.starCost;
const better=(s,a,b)=>s.seats[b].stars-s.seats[a].stars||s.seats[b].coins-s.seats[a].coins;
export const standings=s=>[...s.order].sort((a,b)=>better(s,a,b));
// The star goes to a place that is a walk away for everybody, and never next to the fox that just had it.
const placeStar=(c,from)=>{const s=c.s,b=B(s),L=b.spaces.map((q,i)=>i).filter(i=>b.spaces[i].k==='spot'&&i!==s.star&&b.spaces[i].g!=='ice'&&distance(s,from,i)>=P.starApart),
  far=i=>s.order.reduce((a,j)=>a+min(40,distance(s,s.seats[j].at,i)),0),old=s.star,near=L.sort((a,b)=>far(a)-far(b)),short=s.set?.rounds<=5?near.filter(i=>far(i)/s.order.length<=P.shortSteps):[];s.star=any(c,(short.length?short:near).slice(0,P.starChoices));say(c,'starmove',{from:old,to:s.star})};
const pay=(c,i,n,why)=>{const p=c.s.seats[i],was=p.coins;p.coins=max(0,p.coins+n);p.st.peak=max(p.st.peak,p.coins);if(p.coins!==was||n<0)say(c,'coins',{i,n:p.coins-was,total:p.coins,why});return p.coins-was};
const give=(c,i,item)=>{const p=c.s.seats[i];if(p.pack.length>=P.packSize)return pay(c,i,5,'full');p.pack.push(item);say(c,'item',{i,item})};
const spare=(c,i,from)=>{const p=c.s.seats[i],k=p.pack.indexOf('leaf');if(k<0)return false;p.pack.splice(k,1);p.st.used++;say(c,'use',{i,item:'leaf',on:-1,from});return true};

// ---- what is special about each board. begin: at the start. turn: at every round, and when a weather bell rings. cross: when a fox takes an edge
const SPECIAL={
  ice:{
    begin(c){Object.assign(c.s,{open:['ice'],sp:{left:B(c.s).special.strength,back:0}})},
    turn(c,bell){const s=c.s,q=s.sp,S=B(s).special;if(q.back&&(bell||s.round>=q.back)){Object.assign(q,{left:S.strength,back:0});s.open=['ice'];say(c,'board',{what:'freeze',say:'The lake is frozen again.'})}else if(bell)SPECIAL.ice.crack(c)},
    cross(c,g){if(g==='ice'){c.s.sp.left--;say(c,'crack',{left:c.s.sp.left})}},
    after(c){if(c.s.sp.left<=0&&!c.s.sp.back)SPECIAL.ice.crack(c)},
    crack(c){const s=c.s,b=B(s),S=b.special;s.sp={left:0,back:s.round+S.rounds};s.open=[];const moved=s.order.filter(i=>b.spaces[s.seats[i].at].g==='ice').map(i=>({i,to:S.shore}));for(const m of moved)s.seats[m.i].at=m.to;
      for(const k of Object.keys(s.honey))if(b.spaces[k].g==='ice')delete s.honey[k];say(c,'board',{what:'break',say:moved.length?'The ice breaks! Everybody swims back to the shore.':'The ice breaks! The short way is closed.',moved})}},
  ferry:{
    begin(c){Object.assign(c.s,{open:['west'],sp:{side:'west'}})},
    turn(c){SPECIAL.ferry.sail(c);say(c,'board',{what:'ferry',side:c.s.sp.side,say:`The ferry waits on the ${c.s.sp.side} shore.`})},
    sail(c){const s=c.s;s.sp.side=s.sp.side==='west'?'east':'west';s.open=[s.sp.side]},
    cross(c,g){if(g){SPECIAL.ferry.sail(c);say(c,'sail',{side:c.s.sp.side})}}},
  lights:{
    begin(c){SPECIAL.lights.move(c,true)},
    turn(c){SPECIAL.lights.move(c)},
    move(c,quiet){const s=c.s,G=B(s).special.gates;let dark;do dark=any(c,G);while(dark===s.sp?.dark);s.sp={dark};s.open=G.filter(g=>g!==dark);if(!quiet)say(c,'board',{what:'lights',dark,say:`The fireflies move. The ${dark} path goes dark.`})}},
  wind:{
    begin(c){Object.assign(c.s,{open:['up'],sp:{way:'up'}})},
    turn(c){const s=c.s,b=B(s);s.sp.way=s.sp.way==='up'?'down':'up';s.open=[s.sp.way];const moved=[];
      for(const i of s.order){const p=s.seats[i];if(!b.spaces[p.at].windy)continue;for(let k=0;k<b.special.push;k++)p.at=b.spaces[p.at].next[0];moved.push({i,to:p.at})}
      say(c,'board',{what:'wind',way:s.sp.way,moved,say:s.sp.way==='up'?'The bean stalks grow up again.':'The bean stalks bend down.'})}}
};
const special=s=>SPECIAL[B(s).special.kind];

// ---- rounds and turns
function round(c){
  const s=c.s;if(s.round>=s.set.rounds)return finish(c);s.round++;s.turn=0;s.step=null;if(s.round>1)s.order.push(s.order.shift()); // the first turn goes round, so nobody is always first
  say(c,'round',{round:s.round,of:s.set.rounds});if(s.round>1)special(s).turn(c);
  if(s.round>=P.helpFrom){const L=standings(s),z=L.at(-1);if(better(s,L[0],z)<0&&better(s,L.at(-2),z)<0){say(c,'help',{i:z});pay(c,z,P.helpCoins,'help')}} // open help for the one fox at the back
  if(s.round===s.set.rounds-P.twistRounds[s.set.rounds]+1){s.picker=standings(s).at(-1);return enter(c,'twist')}
  turn(c)
}
function turn(c){const s=c.s;if(s.turn>=s.order.length)return openGame(c);s.step={i:s.order[s.turn],used:null,left:0};enter(c,'roll')}
function walk(c){
  const s=c.s,t=s.step,p=s.seats[t.i],b=B(s);let path=[];const flush=()=>{if(path.length)say(c,'walk',{i:t.i,path},path.length*P.pace.step/P.pace.walk+1);path=[]};
  while(t.left>0){
    const W=ways(s,p.at);let to=W[0];
    if(W.length>1){if(t.way!==undefined)to=t.way;else if(t.used==='map')to=W.reduce((a,w)=>distance(s,w)<distance(s,a)?w:a);else{flush();return enter(c,'way')}}
    delete t.way;const g=b.gates[p.at+'>'+to];if(g){flush();special(s).cross?.(c,g)}
    p.at=to;t.left--;p.st.steps++;path.push(to);const k=b.spaces[to].k;
    if(t.used==='basket')t.berries=(t.berries??0)+P.basketCoins;
    if(k==='home'){flush();pay(c,t.i,P.homeCoins,'home')}
    if(to===s.star&&p.coins>=costOf(s)){flush();const cost=costOf(s);p.coins-=cost;p.stars++;say(c,'star',{i:t.i,stars:p.stars,total:p.coins,n:-cost});placeStar(c,to)}
    if(k==='shop'&&!t.shop&&p.pack.length<P.packSize&&p.coins>=min(...Object.values(P.items).map(x=>x.price))){flush();t.shop=offer(c,p);return enter(c,'shop')}
  }
  flush();if(t.berries)pay(c,t.i,t.berries,'basket');land(c)
}
const offer=(c,p)=>{const L=Object.keys(P.items).filter(k=>P.items[k].price<=p.coins),out=[];while(L.length&&out.length<3)out.push(L.splice(pick(c,L.length),1)[0]);return out};
function land(c){
  const s=c.s,t=s.step,i=t.i,p=s.seats[i],b=B(s);let k=b.spaces[p.at].k;const twice=s.twist==='double'?2:1;
  const h=s.honey[p.at];if(h!==undefined&&h!==i){delete s.honey[p.at];if(!spare(c,i,'honey')){say(c,'stuck',{i,by:h});const n=-pay(c,i,-P.trapCoins,'honey');if(n)pay(c,h,n,'trap')}}
  if(k==='secret'&&!s.found.includes(p.at)){s.found.push(p.at);say(c,'land',{i,space:p.at,k:'secret'});pay(c,i,P.secretCoins,'secret');return next(c)}
  if(k==='secret')k='plain';say(c,'land',{i,space:p.at,k});
  if(k==='coin')pay(c,i,P.spaces.coin.coins*twice,'coin');
  else if(k==='thorn'){p.st.thorns++;if(!spare(c,i,'thorn'))pay(c,i,P.spaces.thorn.coins*twice,'thorn')}
  else if(k==='gift'){p.st.lucky++;give(c,i,any(c,Object.keys(P.items)))}
  else if(k==='mud'){if(!spare(c,i,'mud'))p.mud=true}
  else if(k==='warp'){p.at=b.spaces[p.at].warp;say(c,'warp',{i,to:p.at})}
  else if(k==='luck')luck(c,i);
  else if(k==='duel')return enter(c,'rival');
  next(c)
}
function luck(c,i){
  const s=c.s,late=s.round>s.set.rounds-P.twistRounds[s.set.rounds],E=any(c,P.luck.filter(e=>!(late&&e.bad)));s.seats[i].st.lucky++; // near the end, luck is only kind
  say(c,'luck',{i,id:E.id,say:E.say});if(E.coins)pay(c,i,E.coins,'luck');if(E.all)for(const j of s.order)pay(c,j,E.all,'luck');if(E.item)give(c,i,any(c,Object.keys(P.items)));if(E.special)special(s).turn(c,true);if(E.star)placeStar(c,s.star)
}
function next(c){const s=c.s;s.turn++;s.step=null;special(s).after?.(c);turn(c)}

// ---- small games
function openGame(c){
  const s=c.s,n=s.order.length,all=Object.entries(P.games).flatMap(([k,g])=>n>=g.min&&!(g.even&&n%2)?Array(g.share).fill(k):[]),mode=any(c,all),pool=(mode==='all'?Object.keys(IDS.games):P.teamGames).filter(g=>own(IDS.games,g)&&!P.skip.includes(g)&&!s.recent.includes(g)),id=any(c,pool);
  s.recent=[id,...s.recent].slice(0,5);const L=[...s.order];for(let i=n-1;i>0;i--){const j=pick(c,i+1);[L[i],L[j]]=[L[j],L[i]]}
  const teams=mode==='pairs'?[L.slice(0,n/2),L.slice(n/2)]:mode==='alone'?[[standings(s)[0]],s.order.filter(i=>i!==standings(s)[0])]:null; // the leader plays alone, for all to see
  s.game={id,seed:pick(c,2**32),mode,teams,in:[...s.order],scores:{}};say(c,'game',{id,mode});enter(c,'ready')
}
function play(c){
  const s=c.s,g=s.game,sec=min(P.mostSeconds,IDS.games[g.id].seconds);g.start=c.now+P.leadSeconds*1000;g.end=g.start+sec*1000;g.in=s.order.filter(i=>!s.seats[i].gone);enter(c,'play');s.until=g.end+P.graceSeconds*1000;
  if(!c.home){g.plan={};for(const i of g.in){const b=s.seats[i].bot;if(!b)continue;const won=c.rand()<P.bots[b].win,used=won?.45+c.rand()*.5:1;g.plan[i]={at:min(g.end,g.start+max(P.leastSeconds+1,sec*used)*1000),score:won?P.winScore+floor(sec*(1-used)):floor(250*min(.95,P.bots[b].win*(.5+c.rand()*.8)))}}} // online, computer foxes get a plausible score
}
function close(c){
  const s=c.s,g=s.game,sc=i=>g.scores[i]??0,mean=T=>T.length?T.reduce((a,i)=>a+sc(i),0)/T.length:0;
  if(g.teams){const v=g.teams.map(mean),G=P.games[g.mode],top=max(...v);g.points=v.map(Math.round);
    g.ranks=g.teams.flatMap((T,k)=>T.map(i=>({i,score:sc(i),rank:v[k]===top?1:2,team:k,coins:top===0?0:v[k]===top?(g.mode==='alone'&&k===0?G.one:G.win):G.lose}))).sort((a,b)=>a.rank-b.rank||b.score-a.score)}
  else{const L=s.order.map(i=>({i,score:sc(i)})).sort((a,b)=>b.score-a.score);g.ranks=L.map(p=>{const r=L.findIndex(q=>q.score===p.score);return{...p,rank:r+1,coins:p.score>0?P.awards[r]:0}})} // equal scores share a rank
  for(const r of g.ranks){if(r.rank===1&&r.score>0)s.seats[r.i].st.games++;pay(c,r.i,r.coins,'game')}
  say(c,'results',{id:g.id,mode:g.mode,ranks:g.ranks,points:g.points??null});enter(c,'results')
}
function finish(c){
  const s=c.s,list=s.bonus.map(id=>{const k=P.bonus[id].stat,most=max(...s.order.map(i=>s.seats[i].st[k])),winners=most>0?s.order.filter(i=>s.seats[i].st[k]===most):[];return{id,most,winners}});
  for(const b of list)for(const i of b.winners)s.seats[i].stars++;s.phase='over';s.until=0;s.step=null;s.marks=[];say(c,'over',{bonus:list,standings:standings(s)})
}
// the page everybody was looking at is done
export function go(c){const p=c.s.phase;if(p==='intro'||p==='results')round(c);else if(p==='ready')play(c);else if(p==='play')close(c)}

export const PARTY={
  set(c){c.s.set={board:c.m.board,rounds:c.m.rounds}},
  deal(c){
    const s=c.s,o=s.seats.map((p,i)=>i).filter(i=>s.seats[i]);if(o.length<P.minPlayers)return 'few';for(let i=o.length-1;i>0;i--){const j=pick(c,i+1);[o[i],o[j]]=[o[j],o[i]]}
    const b=B(s),bonus=Object.keys(P.bonus);while(bonus.length>P.bonusCount)bonus.splice(pick(c,bonus.length),1);
    for(const i of o)Object.assign(s.seats[i],startSeat(),{at:b.home,...(s.set?.rounds<=5?{coins:P.shortCoins}:{})});Object.assign(s,{order:o,turn:0,round:0,bonus,twist:null,honey:{},found:[],recent:[],star:null,sp:null,open:[],game:null,step:null,busy:c.now});
    special(s).begin(c);placeStar(c,b.home);c.events.length=0;s.epoch++;say(c,'start',{order:o,star:s.star,bonus});enter(c,'intro')},
  mark(c){c.s.marks.push(c.seat);say(c,'mark',{i:c.seat});if(allMarked(c.s))go(c)},
  twist(c){const s=c.s;s.twist=c.m.id;say(c,'twist',{i:c.seat,id:c.m.id});turn(c)},
  use(c){
    const s=c.s,{item,on}=c.m,i=c.seat,p=s.seats[i],t=s.step,I=P.items[item],k=p.pack.indexOf(item);
    if(k<0||t.used||I.passive)return 'item';if(I.needs==='fox'&&(on===i||!s.order.includes(on)))return 'item';if(I.needs==='steps'&&(on<1||on>P.exactMax))return 'item';if(item==='honey'&&s.honey[p.at]!==undefined)return 'item';
    p.pack.splice(k,1);p.st.used++;t.used=item;say(c,'use',{i,item,on});
    if(item==='careful')t.exact=on;else if(item==='honey')s.honey[p.at]=i;else if(item==='wind')special(s).turn(c,true);else if(item==='lure')placeStar(c,p.at);
    else if(item==='swap'){const q=s.seats[on];[p.at,q.at]=[q.at,p.at];say(c,'swap',{i,on,at:p.at,to:q.at})}
    enter(c,'roll')},
  roll(c){
    const s=c.s,i=c.seat,p=s.seats[i],t=s.step,top=p.mud?P.mudMax:6,die=()=>1+pick(c,top),n=P.dice+(t.used==='twin')+(s.twist==='sprint'),dice=t.exact?[t.exact]:Array.from({length:n},()=>t.used==='spring'&&!p.mud?4+pick(c,3):die());
    p.mud=false;t.left=dice.reduce((a,b)=>a+b,0)+(t.used==='map'?P.mapSteps:0);say(c,'dice',{i,dice,plus:t.used==='map'?P.mapSteps:0});walk(c)},
  way(c){const s=c.s;if(!ways(s,s.seats[c.seat].at).includes(c.m.to))return 'way';s.step.way=c.m.to;walk(c)},
  buy(c){const s=c.s,p=s.seats[c.seat],{item}=c.m,cost=P.items[item].price;if(!s.step.shop.includes(item)||p.coins<cost)return 'item';p.coins-=cost;p.pack.push(item);say(c,'bought',{i:c.seat,item,total:p.coins,n:-cost});walk(c)},
  pass(c){walk(c)},
  rival(c){const s=c.s,{on}=c.m;if(on===c.seat||!s.order.includes(on))return 'who';s.step.duel=[c.seat,on];s.step.signs={};say(c,'rival',{i:c.seat,on});enter(c,'duel')},
  sign(c){
    const s=c.s,t=s.step;t.signs[c.seat]=c.m.sign;if(Object.keys(t.signs).length<2)return;
    const [a,b]=t.duel,n=R.signs.length,d=(R.signs.indexOf(t.signs[b])-R.signs.indexOf(t.signs[a])+n)%n,won=d===0?null:d===1?a:b,lost=won===a?b:a; // each sign beats the one after it
    say(c,'duel',{pair:[a,b],signs:[t.signs[a],t.signs[b]],won});if(won===null){pay(c,a,1,'duel');pay(c,b,1,'duel')}else{const m=-pay(c,lost,-P.duelCoins,'duel');if(m)pay(c,won,m,'duel')}next(c)},
  score(c){
    const s=c.s,g=s.game,v=c.m.score;if(c.now<g.start+P.leastSeconds*1000)return 'early';
    // see arenaScore in net.mjs: a win gives 300 plus the seconds left, and the server knows how many can be left
    if(v>P.winScore+max(0,(g.end-c.now)/1000)+P.graceSeconds)return 'score';
    g.scores[c.seat]=v;if(g.plan)delete g.plan[c.seat];say(c,'done',{i:c.seat});if(g.in.every(i=>own(g.scores,i)))close(c)}
};
export function showParty(s){
  const g=s.game,t=s.step,v={set:s.set,until:s.until,round:s.round,order:s.order,marks:s.marks};if(!s.bonus)return v;
  return{...v,turn:t?.i??null,star:s.star,cost:costOf(s),open:s.open,sp:s.sp,honey:s.honey,bonus:s.bonus,twist:s.twist,picker:s.phase==='twist'?s.picker:null,
    step:t&&{i:t.i,used:t.used,left:t.left,shop:t.shop??null,ways:s.phase==='way'?ways(s,s.seats[t.i].at).map(to=>({to,star:distance(s,to)+1})):null,duel:t.duel??null,signed:Object.keys(t.signs??{}).map(Number)},
    game:g&&{id:g.id,seed:g.seed,mode:g.mode,teams:g.teams,start:g.start??0,end:g.end??0,in:g.in,done:Object.keys(g.scores).map(Number),ranks:g.ranks??null,points:g.points??null}}
}
