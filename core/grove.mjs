// The shared grove. One list of trees for everybody. Nothing about people is kept: only where a tree stands, what it is, when it was planted and how often it was watered.
export const G={kinds:['Oak','CherryTree','Maple','Birch','Pine'],most:1500,from:7,to:84,gap:2.6,thirst:6*36e5,sip:6*36e5,steps:[6*36e5,24*36e5,72*36e5],
  gifts:[[5,'Rabbits have moved in'],[15,'Deer cross the grove'],[30,'Lanterns hang on the paths'],[60,'Swallows and cranes nest here'],[120,'A lamp is lit in the middle']]};
export const fresh=()=>({trees:[],n:0});
export const age=(t,now)=>now-t[3]+t[4]*G.sip,stage=(t,now)=>G.steps.filter(s=>age(t,now)>=s).length;
const ok=v=>typeof v==='number'&&Number.isFinite(v);
export function apply(s,m,now){
  if(!m||typeof m!=='object')return{ok:false,why:'bad'};
  if(m.do==='plant'){if(!ok(m.x)||!ok(m.z)||!Number.isInteger(m.k)||m.k<0||m.k>=G.kinds.length)return{ok:false,why:'bad'};const x=Math.round(m.x*10)/10,z=Math.round(m.z*10)/10,d=Math.hypot(x,z);if(d<G.from||d>G.to)return{ok:false,why:'place'};if(s.trees.length>=G.most)return{ok:false,why:'full'};if(s.trees.some(t=>Math.hypot(t[1]-x,t[2]-z)<G.gap))return{ok:false,why:'close'};
    const t=[s.n,x,z,now,0,0,m.k];return{ok:true,tree:t,state:{n:s.n+1,trees:[...s.trees,t]}}}
  if(m.do==='water'){const i=s.trees.findIndex(t=>t[0]===m.id);if(i<0)return{ok:false,why:'none'};const t=s.trees[i];if(stage(t,now)>=3)return{ok:false,why:'grown'};if(now-t[5]<G.thirst)return{ok:false,why:'wet'};const u=[...t];u[4]++;u[5]=now;const trees=s.trees.slice();trees[i]=u;return{ok:true,tree:u,state:{n:s.n,trees}}}
  return{ok:false,why:'bad'}}
export const view=(s,now)=>({now,trees:s.trees,grown:s.trees.filter(t=>stage(t,now)>=3).length});
