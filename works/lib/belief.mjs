// Numbers about how sure we are. Everything that learns in here is a count, so anybody can open the file and see why.
export const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export const seedOf=t=>{let h=2166136261;for(const c of String(t))h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>13;h=Math.imul(h,0x5bd1e995);return(h^h>>>15)>>>0};
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export const pick=(L,rand)=>L[Math.floor(rand()*L.length)];
export const weighted=(P,rand)=>{const E=Object.entries(P).filter(([,w])=>w>0),sum=E.reduce((a,[,w])=>a+w,0);let u=rand()*sum;for(const [k,w] of E)if((u-=w)<=0)return k;return E.at(-1)?.[0]};

// A histogram that also remembers what came before: count('jump','logs') means "logs came after jump once more".
export class Histogram{
  constructor(data={}){this.d=data}
  count(given,what,n=1){const r=this.d[given]??={};r[what]=(r[what]??0)+n;return this}
  total(given){return Object.values(this.d[given]??{}).reduce((a,b)=>a+b,0)}
  // chance of each choice. smooth gives things never seen a small chance, so nothing is ever impossible only because it is new
  chances(given,choices,smooth=.5){const r=this.d[given]??{},t=this.total(given)+smooth*choices.length;return Object.fromEntries(choices.map(c=>[c,((r[c]??0)+smooth)/t]))}
}
// how undecided a set of chances is: 0 = one answer, higher = many
export const entropy=P=>{const v=Object.values(P),s=v.reduce((a,b)=>a+b,0)||1;return-v.reduce((a,x)=>x>0?a+x/s*Math.log2(x/s):a,0)};

// A belief: how often something went well. level is careful: with few tries it stays low even when all went well (Wilson, one side, 90 in 100).
export class Belief{
  constructor(good=0,bad=0){this.good=good;this.bad=bad}
  add(ok,n=1){ok?this.good+=n:this.bad+=n;return this}
  get strength(){return this.good+this.bad}
  get mean(){return(this.good+1)/(this.strength+2)}
  level(z=1.28){const n=this.strength;if(!n)return 0;const p=this.good/n,q=z*z;return Math.round(100*(p+q/(2*n)-z*Math.sqrt(p*(1-p)/n+q/(4*n*n)))/(1+q/n))}
  // a draw for choosing what to try next: sure things are taken often, unknown things get their chance (Thompson sampling)
  draw(rand){const g=k=>{let s=0;for(let i=0;i<k;i++)s-=Math.log(1-rand());return s},a=g(Math.min(60,Math.round(this.good))+1),b=g(Math.min(60,Math.round(this.bad))+1);return a/(a+b)}
}
