// Lantern Rows: the rules. No drawing, no clock. The same board, the same numbers and the same moves always give the same result.
// A board is w x h cells, read row by row from the top. c: what lies there. 0 to 5 are the six things one can match, KIT falls until it is home, LAMP is lit by a match beside it.
// sp: what a thing can do when it is cleared. ROW and COL clear a line, BURST the cells around, STAR everything of one kind.
export const KIT=7,LAMP=8,HOLE=-1,NONE=-2,STARC=9,ROW=1,COL=2,BURST=3,STAR=4;
export const THINGS=['plum','leaf','mushroom','acorn','bluebell','pear'];
const next=s=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return[s,((t^t>>>14)>>>0)/4294967296]};
export const seedOf=t=>{let h=2166136261;for(const c of String(t))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
export const rng=s=>()=>{let v;[s,v]=next(s);return v};
// ---- shapes: which cells are missing. x and y count from 0
export const SHAPES={full:()=>false,corners:(x,y,w,h)=>(x===0||x===w-1)&&(y===0||y===h-1),steps:(x,y,w,h)=>Math.min(x,w-1-x)+Math.min(y,h-1-y)<2,waist:(x,y,w,h)=>(x===0||x===w-1)&&Math.abs(y-(h-1)/2)<1.6,pond:(x,y,w,h)=>Math.abs(x-(w-1)/2)<.6&&Math.abs(y-(h-1)/2)<1.1,towers:(x,y,w)=>x===(w-1)/2&&y<3,gate:(x,y,w,h)=>x===(w-1)/2&&y>=h-3,islands:(x,y,w,h)=>(x===0||x===w-1)&&(y===2||y===h-3)};
// level: {w,h,shape,kinds (how many things, 4 to 6), moves, goals:{take:[[thing,number],...],frost,kits,lamps}, seed}
export class Board{
  constructor(L={},seed=L.seed??1){this.w=L.w??7;this.h=L.h??8;this.kinds=L.kinds??5;this.s=seedOf(seed);const n=this.w*this.h,hole=SHAPES[L.shape??'full'];this.c=Array(n).fill(NONE);this.sp=Array(n).fill(0);this.frost=Array(n).fill(0);this.score=0;this.got=[0,0,0,0,0,0];this.home=0;this.lit=0;this.thaw=0;this.made=0;this.best=0;
    for(let i=0;i<n;i++)if(hole(i%this.w,Math.floor(i/this.w),this.w,this.h))this.c[i]=HOLE;
    const G=L.goals??{},free=()=>this.c.map((c,i)=>c===NONE?i:-1).filter(i=>i>=0),row=i=>Math.floor(i/this.w);
    this.need={take:(G.take??[]).map(t=>[...t]),frost:0,kits:G.kits??0,lamps:G.lamps??0};
    for(let k=0;k<(G.kits??0);k++){const F=free().filter(i=>row(i)<2+Math.floor(k/3)&&!this.c.some((c,j)=>c===KIT&&j%this.w===i%this.w));if(F.length)this.c[F[Math.floor(this.r()*F.length)]]=KIT}
    for(let k=0;k<(G.lamps??0);k++){const F=free().filter(i=>row(i)>1);if(F.length)this.c[F[Math.floor(this.r()*F.length)]]=LAMP}
    for(let i=0;i<n;i++)if(this.c[i]===NONE)for(let t=0;t<40;t++){const k=Math.floor(this.r()*this.kinds);if(t<39&&(this.same(i,-1,k)&&this.same(i,-2,k)||this.same(i,-this.w,k)&&this.same(i,-2*this.w,k)))continue;this.c[i]=k;break}
    if(G.frost){const mid=(this.w-1)/2,F=this.c.map((c,i)=>c===HOLE?null:[i,Math.abs(i%this.w-mid)+(this.h-1-row(i))*.9+this.r()*1.6]).filter(Boolean).sort((a,b)=>a[1]-b[1]).slice(0,G.frost);for(const [i] of F)this.frost[i]=1+(G.thick&&this.r()<G.thick?1:0);this.need.frost=this.frost.reduce((a,b)=>a+b,0)}
    this.need.kits=this.c.filter(c=>c===KIT).length;this.need.lamps=this.c.filter(c=>c===LAMP).length;for(let t=0;t<60&&!this.moves().length;t++)this.mix()}
  r(){let v;[this.s,v]=next(this.s);return v}
  same(i,d,k){const j=i+d;if(j<0||Math.abs(d)<this.w&&Math.floor(j/this.w)!==Math.floor(i/this.w))return false;return this.c[j]===k}
  copy(seed){const b=Object.create(Board.prototype);Object.assign(b,this,{c:[...this.c],sp:[...this.sp],frost:[...this.frost],got:[...this.got]});if(seed!==undefined)b.s=seed;return b}
  beside(a,b){const w=this.w;return Math.abs(a-b)===w||Math.abs(a-b)===1&&Math.floor(a/w)===Math.floor(b/w)}
  // all rows of three and more, joined where they cross. {cells, long, both}
  groups(){const {w,h,c}=this,R=[],scan=(len,at)=>{let k=0;while(k<len){const v=c[at(k)];let e=k+1;while(e<len&&c[at(e)]===v)e++;if(v>=0&&v<6&&e-k>2)R.push({v,cells:Array.from({length:e-k},(_,q)=>at(k+q)),long:e-k});k=e}};
    for(let y=0;y<h;y++){const n=R.length;scan(w,x=>y*w+x);R.slice(n).forEach(g=>g.dir=ROW)}for(let x=0;x<w;x++){const n=R.length;scan(h,y=>y*w+x);R.slice(n).forEach(g=>g.dir=COL)}
    const out=[];for(const g of R){const hit=out.filter(o=>o.v===g.v&&o.cells.some(i=>g.cells.includes(i)));if(!hit.length){out.push({...g,both:false});continue}const m=hit[0];for(const o of hit.slice(1)){m.cells=[...new Set([...m.cells,...o.cells])];m.long=Math.max(m.long,o.long);out.splice(out.indexOf(o),1)}m.cross=g.cells.find(i=>m.cells.includes(i));m.cells=[...new Set([...m.cells,...g.cells])];m.long=Math.max(m.long,g.long);m.both=true}return out}
  can(a,b){const {c,sp}=this;if(!this.beside(a,b)||c[a]<0||c[b]<0||c[a]===KIT&&c[b]===KIT)return false;const x=c[a],y=c[b];if(sp[a]&&sp[b])return true;if(sp[a]===STAR&&y<6||sp[b]===STAR&&x<6)return true;if(x===y||x===LAMP||y===LAMP)return false;
    c[a]=y;c[b]=x;const ok=this.line(a)||this.line(b);c[a]=x;c[b]=y;return ok}
  line(i){const k=this.c[i];if(k<0||k>5)return false;const run=(d)=>{let n=0;for(let q=1;q<3&&this.same(i+d*(q-1),d,k);q++)n++;return n};return run(-1)+run(1)>1||run(-this.w)+run(this.w)>1}
  moves(){const L=[];for(let i=0;i<this.c.length;i++)for(const d of [1,this.w])if(i+d<this.c.length&&this.can(i,i+d))L.push([i,i+d]);return L}
  // nothing left to do: the things change places, kits, lamps and everything special stay
  mix(){const I=this.c.map((c,i)=>c>=0&&c<6&&!this.sp[i]?i:-1).filter(i=>i>=0),V=I.map(i=>this.c[i]);for(let i=V.length-1;i>0;i--){const j=Math.floor(this.r()*(i+1));[V[i],V[j]]=[V[j],V[i]]}I.forEach((i,k)=>{this.c[i]=V[k]});for(let t=0;t<30;t++){const G=this.groups();if(!G.length)break;for(const g of G)this.c[g.cells[1]]=Math.floor(this.r()*this.kinds)}}
  around(i,r){const x=i%this.w,y=Math.floor(i/this.w),o=[];for(let b=-r;b<=r;b++)for(let a=-r;a<=r;a++)if(x+a>=0&&x+a<this.w&&y+b>=0&&y+b<this.h)o.push(i+b*this.w+a);return o}
  row(i){const y=Math.floor(i/this.w)*this.w;return Array.from({length:this.w},(_,x)=>y+x)}
  col(i){return Array.from({length:this.h},(_,y)=>i%this.w+y*this.w)}
  // Clears cells and everything they set off. make: things that appear in their place. Gives back what happened, for the picture
  clear(cells,make=[],times=1,ev=[],own){const go=[...cells],seen=new Set(),keep=new Map(make.map(m=>[m.i,m])),beams=[],touched=new Set();
    while(go.length){const i=go.shift();if(seen.has(i)||this.c[i]<0||this.c[i]===KIT)continue;if(this.c[i]===LAMP){touched.add(i);continue}seen.add(i);const s=this.sp[i];if(!s)continue;this.sp[i]=0;let A=[];if(s===ROW)A=this.row(i);else if(s===COL)A=this.col(i);else if(s===BURST)A=this.around(i,1);else{const n=[0,0,0,0,0,0];for(const c of this.c)if(c>=0&&c<6)n[c]++;const k=n.indexOf(Math.max(...n));A=this.c.map((c,j)=>c===k?j:-1).filter(j=>j>=0)}beams.push({i,s,to:A});go.push(...A)}
    const taken=[],thaw=[];for(const i of seen){const k=this.c[i];if(k<6){this.got[k]++;own&&own[k]++}taken.push([i,k]);if(this.frost[i]){this.frost[i]--;this.thaw++;thaw.push(i)}for(const d of [1,-1,this.w,-this.w]){const j=i+d;if(j>=0&&j<this.c.length&&this.beside(i,j)&&this.c[j]===LAMP)touched.add(j)}}
    for(const i of seen){const m=keep.get(i);if(m){this.c[i]=m.c;this.sp[i]=m.s;this.made++}else{this.c[i]=NONE;this.sp[i]=0}}
    for(const i of touched){this.c[i]=NONE;this.lit++;taken.push([i,LAMP])}
    const pts=seen.size*10*times+touched.size*40+make.length*20;this.score+=pts;ev.push({t:'clear',taken,thaw,beams,make,pts,times});return ev}
  fall(ev){const ops=[];for(let again=true;again;){again=false;for(let x=0;x<this.w;x++){const C=[];for(let y=this.h-1;y>=0;y--){const i=y*this.w+x;if(this.c[i]!==HOLE)C.push(i)}let q=0;for(let k=0;k<C.length;k++)if(this.c[C[k]]!==NONE){if(q!==k){this.c[C[q]]=this.c[C[k]];this.sp[C[q]]=this.sp[C[k]];this.c[C[k]]=NONE;this.sp[C[k]]=0;ops.push(['m',C[k],C[q]])}q++}
        if(this.c[C[0]]===KIT){this.c[C[0]]=NONE;this.home++;this.score+=100;ops.push(['h',C[0]]);again=true;continue}
        for(let k=q,n=1;k<C.length;k++,n++){const v=Math.floor(this.r()*this.kinds);this.c[C[k]]=v;ops.push(['n',C[k],v,n])}}}ev.push({t:'fall',ops})}
  settle(ev,a,b,own,times=1){for(let k=0;k<40;k++){const G=this.groups();if(!G.length)break;const make=[],cells=[];for(const g of G){cells.push(...g.cells);const s=g.long>4?STAR:g.both?BURST:g.long===4?g.dir:0;if(s){const i=[a,b].find(i=>k===0&&g.cells.includes(i))??g.cross??g.cells[g.cells.length>>1];make.push({i,s,c:s===STAR?STARC:g.v})}}
      this.clear(cells,make,times,ev,own);this.fall(ev);times++}this.best=Math.max(this.best,times-1);if(!this.moves().length){for(let t=0;t<60&&!this.moves().length;t++)this.mix();ev.push({t:'mix',c:[...this.c]})}return ev}
  // one move. null when it is not allowed, otherwise the list of what happened. own counts what this player gathered
  swap(a,b,own){if(!this.can(a,b))return null;const {c,sp}=this,A=sp[a],B=sp[b],ev=[{t:'swap',a,b}];[c[a],c[b]]=[c[b],c[a]];[sp[a],sp[b]]=[B,A];
    if(A===STAR||B===STAR||A&&B){let cells=[],x=b,s=A,o=B,oc=c[a];if(B===STAR&&A!==STAR){x=a;s=B;o=A;oc=c[b]}
      if(A===STAR&&B===STAR){sp[a]=sp[b]=0;cells=this.c.map((_,i)=>i)}else if(s===STAR){sp[x]=0;cells=c.map((k,i)=>k===oc?i:-1).filter(i=>i>=0);if(o)for(const i of cells)if(!sp[i])sp[i]=o===BURST?BURST:this.r()<.5?ROW:COL;cells.push(x)}
      else{sp[a]=sp[b]=0;const big=A===BURST&&B===BURST,one=A===BURST||B===BURST;cells=big?this.around(b,2):one?this.around(b,1).flatMap(i=>[...this.row(i),...this.col(i)]):[...this.row(b),...this.col(b)];cells.push(a,b)}
      ev.push({t:'mighty',at:b,cells:[...new Set(cells)]});this.clear(new Set(cells),[],2,ev,own);this.fall(ev)}
    return this.settle(ev,b,a,own)}
  // a power of one of the animals
  power(cells,own){const ev=[{t:'mighty',at:cells[0],cells}];this.clear(new Set(cells),[],1,ev,own);this.fall(ev);return this.settle(ev,-1,-1,own,2)}
  left(){const n=this.need;return{take:n.take.map(([k,m])=>[k,Math.max(0,m-this.got[k])]),frost:Math.max(0,n.frost-this.thaw),kits:Math.max(0,n.kits-this.home),lamps:Math.max(0,n.lamps-this.lit)}}
  get done(){const l=this.left();return l.take.every(t=>!t[1])&&!l.frost&&!l.kits&&!l.lamps}
}
// ---- a player made of rules. It tries every move on a copy whose future it cannot know, and is as clever as it is told to be
export const CARE={sharp:{top:1,look:3},steady:{top:3,look:2},new:{top:8,look:1}};
const worth=(b,q)=>{const l=b.left(),m=q.left();let v=(q.score-b.score)*.012;l.take.forEach(([,n],i)=>{v+=(n-m.take[i][1])*3});v+=(l.frost-m.frost)*4.5+(l.kits-m.kits)*14+(l.lamps-m.lamps)*7+(q.made-b.made)*2;if(b.need.kits)for(let x=0;x<b.w;x++){const at=z=>z.c.findIndex((c,i)=>c===KIT&&i%z.w===x),p=at(b),n=at(q);if(p>=0&&n>=0)v+=(Math.floor(n/b.w)-Math.floor(p/b.w))*3}return v};
export function choose(b,care=CARE.sharp,r=Math.random){const L=b.moves().map(m=>{let v=0;for(let k=0;k<care.look;k++){const q=b.copy((r()*2**31)|0);q.swap(...m);v+=worth(b,q)}return[m,v/care.look+r()*.5]}).sort((a,b)=>b[1]-a[1]);return L.length?L[Math.floor(r()*Math.min(care.top,L.length))][0]:null}
export function play(L,who='sharp',seed=1){const b=new Board(L),r=rng(seedOf('p'+seed));b.s=seedOf('refill'+seed);let n=0;while(n<L.moves&&!b.done){const m=choose(b,CARE[who],r);if(!m)break;b.swap(...m);n++}return{ok:b.done,used:n,over:L.moves-n,score:b.score,left:b.left()}}
export const stars=(L,over)=>over>=L.moves*.3?3:over>=L.moves*.12?2:1;

// ---- a duel. One board, two players, turns of two moves. A row of four or more gives one more move, at most two in a turn.
// Each animal gathers one thing. When it has enough, its power is ready
export const ANIMALS={
 Rowan:{thing:1,need:10,power:'Dash',about:'clears the row you touch and the one below',aim:1,cells:(b,i)=>[...b.row(i),...(i+b.w<b.c.length?b.row(i+b.w):[])]},
 Lark:{thing:4,need:12,power:'Lamp light',about:'clears five by five around the place you touch',aim:1,cells:(b,i)=>b.around(i,2)},
 Skitter:{thing:3,need:9,power:'Acorn hunt',about:'gathers one kind of thing, wherever it lies',aim:1,cells:(b,i)=>b.c.map((c,j)=>c===b.c[i]?j:-1).filter(j=>j>=0)},
 Tumble:{thing:0,need:10,power:'Sticky paws',about:'takes ten things from anywhere, and 60 points from the other one',aim:0,steal:60,cells:(b,i,r)=>{const I=b.c.map((c,j)=>c>=0&&c<6?j:-1).filter(j=>j>=0),o=[];while(o.length<10&&I.length)o.push(I.splice(Math.floor(r()*I.length),1)[0]);return o}},
 Burdock:{thing:5,need:11,power:'Stomp',about:'clears the two bottom rows',aim:0,cells:b=>b.c.map((_,i)=>i).filter(i=>i>=b.w*(b.h-2))}};
export class Duel{
  constructor(a,b,seed=1,rounds=5){this.b=new Board({w:7,h:7,kinds:6},'duel'+seed);this.rounds=rounds;this.P=[a,b].map(who=>({who,score:0,own:[0,0,0,0,0,0],charge:0}));this.turn=0;this.round=1;this.moves=2;this.extra=0;this.r=rng(seedOf('duel'+seed));this.over=false}
  get me(){return this.P[this.turn]}
  ready(p=this.me){return p.charge>=ANIMALS[p.who].need}
  after(ev,s0,own,free){const p=this.me,q=this.b.score-s0;p.score+=q;p.charge=Math.min(ANIMALS[p.who].need,p.charge+own[ANIMALS[p.who].thing]);const more=!free&&ev.some(e=>e.t==='clear'&&e.times===1&&e.make?.length)&&this.extra<2;if(more){this.extra++;ev.push({t:'extra'})}else if(!free)this.moves--;if(this.moves<=0)this.pass();return ev}
  swap(a,b){if(this.over)return null;const s=this.b.score,own=[0,0,0,0,0,0],ev=this.b.swap(a,b,own);return ev&&this.after(ev,s,own,false)}
  use(i=0){const p=this.me,A=ANIMALS[p.who];if(this.over||!this.ready())return null;const s=this.b.score,own=[0,0,0,0,0,0];p.charge=0;const ev=this.b.power(A.cells(this.b,i,this.r),own);own[A.thing]=0;/* a power does not feed itself */if(A.steal){const o=this.P[1-this.turn],n=Math.min(A.steal,o.score);o.score-=n;p.score+=n;ev.push({t:'steal',n})}return this.after(ev,s,own,true)}
  pass(){this.moves=2;this.extra=0;if(this.turn===1){this.round++;if(this.round>this.rounds){this.over=true;this.round=this.rounds;return}}this.turn=1-this.turn}
  get winner(){return this.P[0].score===this.P[1].score?-1:this.P[0].score>this.P[1].score?0:1}
  // what a neighbor does: uses the power when it is worth something, otherwise the best move it sees
  think(care=CARE.steady){const p=this.me,A=ANIMALS[p.who],r=this.r;if(this.ready()&&r()<.8){if(!A.aim)return{use:0};let best=0,v=-1;for(let i=0;i<this.b.c.length;i++){if(this.b.c[i]<0||this.b.c[i]>5)continue;const n=new Set(A.cells(this.b,i,r)).size;if(n>v||n===v&&r()<.3){v=n;best=i}}return{use:best}}return{swap:choose(this.b,care,r)}}
}
