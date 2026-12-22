// Goals between runs. one: reach it within a single run. all: add it up over runs.
const g=(text,stat,need,pay,kind='all')=>({text,stat,need,pay,kind});
export const GOALS=[
  g('Gather 60 lights in one run','lights',60,40,'one'),g('Finish 3 stretches in one run','stretches',3,40,'one'),g('Light the foxfire 2 times','flares',2,40),
  g('Jump 25 times','jumps',25,40),g('Duck 15 times','ducks',15,40),g('Finish one stretch without a scratch','clean',1,50,'one'),
  g('Choose a road at 3 forks','forks',3,50),g('Dodge at the last moment 5 times','close',5,60),g('Reach the first great shrine','shrines',1,80,'one'),
  g('Catch the lamp crow','caught',1,80),g('Finish River Stones 2 times','kinds.river',2,60),g('Fly off 6 ramps','ramps',6,60),
  g('Take 5 flames','powers',5,60),g('Smash 10 things with foxfire','smash',10,70),g('Finish Roof Town 2 times','kinds.roofs',2,60),
  g('Gather 200 lights in one run','lights',200,90,'one'),g('Pass 12 green gates on the slide','gates',12,70),g('Leap over open water 6 times','leaps',6,70),
  g('Finish Rope Bridge 3 times','kinds.bridge',3,70),g('3 clean stretches in one run','clean',3,100,'one'),g('Finish Misty Bamboo 3 times','kinds.bamboo',3,70),
  g('Light the foxfire 4 times in one run','flares',4,90,'one'),g('Finish 9 stretches in one run','stretches',9,120,'one'),g('Catch the lamp crow 4 times','caught',4,120),
  g('Dodge at the last moment 10 times in one run','close',10,120,'one'),g('Reach the second great shrine','shrines',2,200,'one'),g('Gather 400 lights in one run','lights',400,200,'one'),
  g('6 clean stretches in one run','clean',6,220,'one'),g('Finish 60 stretches','stretches',60,250),g('Reach the third great shrine','shrines',3,400,'one')];
export const stat=(s,k)=>k.split('.').reduce((o,p)=>o?.[p]??0,s);
export const fresh=()=>({v:1,lights:0,best:{run:0,easy:0},far:0,daily:{day:'',best:0},coats:['amber'],coat:'amber',flames:['gold'],flame:'gold',up:{fire:0,time:0},goals:{on:[0,1,2],next:3,sum:{},done:0},taught:false,mode:'run',set:{sound:true,music:true,motion:null,pad:null},runs:0});
export function load(){const f=fresh();try{const s=JSON.parse(localStorage.getItem('foxfire-road')||'{}');return{...f,...s,best:{...f.best,...s.best},daily:{...f.daily,...s.daily},up:{...f.up,...s.up},goals:{...f.goals,...s.goals},set:{...f.set,...s.set}}}catch{return f}}
export const save=s=>{try{localStorage.setItem('foxfire-road',JSON.stringify(s))}catch{}};
export const progress=(s,i,stats)=>{const G=GOALS[i],now=stats?stat(stats,G.stat):0;return Math.min(G.need,G.kind==='one'?now:(s.goals.sum[i]??0)+now)};
// returns the goals just reached; settle=true at the end of a run writes the sums
export function check(s,stats,settle=false){const won=[];s.goals.on=s.goals.on.map(i=>{if(i===null||i<0)return i;if(progress(s,i,stats)>=GOALS[i].need){won.push(i);s.lights+=GOALS[i].pay;s.goals.done++;return -1-i}if(settle&&GOALS[i].kind==='all')s.goals.sum[i]=(s.goals.sum[i]??0)+stat(stats,GOALS[i].stat);return i});
  if(settle)s.goals.on=s.goals.on.map(i=>i!==null&&i<0?(s.goals.next<GOALS.length?s.goals.next++:null):i);return won}
