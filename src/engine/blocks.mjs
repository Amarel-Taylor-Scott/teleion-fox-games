// Building blocks. Pure logic: no drawing, no network, no clock.
// A sparse grid of 1 metre cells. Cell (x,y,z) fills x..x+1, y..y+1, z..z+1 of the world, so y is a real height.
// A value is one small number: kind + turn*64 + (open ? 256 : 0). 0 is air.
// Turns are quarter turns, counted like the heading of a fox: 0 looks to -z, 1 to -x, 2 to +z, 3 to +x.
const {floor,ceil,round,min,max,abs,hypot,PI}=Math;
export const LO=-128,WIDE=256,Y0=-16,TALL=64,LIMIT=20000,SIZE=200000; // the grid, the most blocks, the longest save
export const BODY=.9,STEP_UP=.5,REACH=9;

// ---- the kinds, as data. Never change the order: the place in the list is the number in saves and messages. Add new ones at the end.
// solid: boxes the fox bumps into. parts: boxes to draw, [x0,y0,z0,x1,y1,z1,color?,look?]. thing: a type of the pack "blocks", so graph rules apply.
const FULL=[[0,0,0,1,1,1]],HALF=[[0,0,0,1,.5,1]],STAIR=[[0,0,0,1,.5,1],[0,.5,0,1,1,.5]];
export const BLOCKS=[
  {id:'soil',title:'Soil',color:'#a67c5b',mix:'#85603f',look:'soil',cost:{Leaves:1}},
  {id:'turf',title:'Grass',color:'#a67c5b',mix:'#85603f',top:'#8fae52',look:'turf',cost:{Leaves:1}},
  {id:'plank',title:'Plank',color:'#d3a878',mix:'#b87b40',look:'plank',cost:{Timber:1}},
  {id:'log',title:'Log',color:'#94705a',mix:'#6f503d',top:'#e0bb8a',look:'log',cost:{Timber:1}},
  {id:'stone',title:'Stone',color:'#a39d92',mix:'#878278',look:'stone',cost:{Cobble:1}},
  {id:'brick',title:'Brick',color:'#c67c63',mix:'#a14f38',look:'brick',cost:{Cobble:1}},
  {id:'thatch',title:'Thatch',color:'#e3c991',mix:'#bf8c3c',look:'thatch',cost:{Leaves:1}},
  {id:'glass',title:'Glass',color:'#cfeee6',mix:'#e9fff8',look:'glass',clear:true,cost:{Cobble:1}},
  {id:'lamp',title:'Lamp',color:'#ffc65e',mix:'#ff9d3c',look:'glow',glow:1,thing:'BuiltLamp',solid:[[.2,0,.2,.8,.9,.8]],
    parts:[[.2,0,.2,.8,.12,.8,'#6b4630','plank'],[.27,.12,.27,.73,.72,.73],[.2,.72,.2,.8,.84,.8,'#6b4630','plank'],[.36,.84,.36,.64,.94,.64,'#6b4630','plank']],cost:{Timber:1}},
  {id:'leaves',title:'Leaves',color:'#d07c2c',mix:'#b0561f',look:'leaves',cost:{Leaves:1}},
  {id:'snow',title:'Snow',color:'#f3f7fb',mix:'#dbe7f2',look:'snow',cost:{Leaves:1}},
  {id:'ice',title:'Ice',color:'#a9dcee',mix:'#d6f3fb',look:'ice',clear:true,slip:.16,cost:{Cobble:1}},
  {id:'plankhalf',title:'Half plank',color:'#d3a878',mix:'#b87b40',look:'plank',solid:HALF,cost:{Timber:1}},
  {id:'plankstair',title:'Wood stairs',color:'#d3a878',mix:'#b87b40',look:'plank',solid:STAIR,turns:true,cost:{Timber:1}},
  {id:'stonehalf',title:'Half stone',color:'#a39d92',mix:'#878278',look:'stone',solid:HALF,cost:{Cobble:1}},
  {id:'stonestair',title:'Stone stairs',color:'#a39d92',mix:'#878278',look:'stone',solid:STAIR,turns:true,cost:{Cobble:1}},
  {id:'thatchstair',title:'Roof',color:'#e3c991',mix:'#bf8c3c',look:'thatch',solid:STAIR,turns:true,cost:{Leaves:1}},
  {id:'fence',title:'Fence',color:'#c39a70',mix:'#93633a',look:'plank',joins:true,solid:[[.38,0,.38,.62,1,.62]],cost:{Timber:1}},
  {id:'door',title:'Door',color:'#a9502f',mix:'#8a3c22',look:'plank',turns:true,opens:'door',solid:[[0,0,.42,1,1,.58]],openSolid:[[0,0,0,.14,1,1]],cost:{Timber:2}},
  {id:'bed',title:'Fox bed',color:'#c0532f',mix:'#e9c9a0',look:'cloth',turns:true,thing:'BuiltBed',solid:[[0,0,0,1,.4,1]],
    parts:[[0,0,0,1,.3,1,'#9a6a40','plank'],[.09,.3,.09,.91,.38,.91],[0,.3,0,1,.5,.09,'#9a6a40','plank'],[.18,.38,.12,.82,.48,.36,'#fff1d6','cloth']],cost:{Timber:1,Leaves:2}},
  {id:'fire',title:'Campfire',color:'#6b4630',mix:'#4a2f20',look:'plank',glow:1.25,thing:'BuiltFire',solid:[[.15,0,.15,.85,.24,.85]],
    parts:[[.06,0,.06,.94,.1,.94,'#8d877c','stone'],[.14,.1,.4,.86,.24,.6],[.4,.1,.14,.6,.26,.86],[.32,.24,.32,.68,.6,.68,'#ffb13c','glow'],[.41,.6,.41,.59,.86,.59,'#ffe08a','glow']],cost:{Timber:2}},
  {id:'chest',title:'Chest',color:'#b06f3a',mix:'#8d5429',look:'plank',turns:true,opens:'chest',solid:[[.08,0,.16,.92,.72,.84]],
    parts:[[.08,0,.16,.92,.5,.84],[.05,.5,.13,.95,.72,.87,'#8a4f28','plank'],[.43,.36,.84,.57,.58,.9,'#ffcf6a','cloth']],openParts:[[.08,0,.16,.92,.5,.84],[.14,.5,.22,.86,.51,.78,'#3b2417','soil'],[.05,.5,.03,.95,1,.16,'#8a4f28','plank']],cost:{Timber:2}},
  {id:'stalk',title:'Bean stalk',color:'#6f9c3c',mix:'#4f7a2c',look:'leaves',cost:{Leaves:1}},
  {id:'flowers',title:'Flower box',color:'#9a6a40',mix:'#7d5230',look:'plank',solid:[[.08,0,.08,.92,.4,.92]],
    parts:[[.08,0,.08,.92,.4,.92],[.14,.4,.14,.86,.52,.86,'#6f9c3c','leaves'],[.2,.52,.22,.36,.68,.38,'#ff8f7a','cloth'],[.6,.52,.2,.76,.72,.36,'#ffd05e','cloth'],[.36,.52,.6,.52,.74,.76,'#fff1d6','cloth'],[.66,.52,.62,.8,.64,.76,'#e06a8c','cloth']],cost:{Leaves:1,Timber:1}},
  {id:'greenleaves',title:'Green leaves',color:'#7fae48',mix:'#5c8a34',look:'leaves',cost:{Leaves:1}}
].map((b,i)=>({n:i+1,solid:FULL,...b,cube:!b.solid,opaque:!b.solid&&!b.clear}));
export const KIND=Object.fromEntries(BLOCKS.map(b=>[b.id,b]));
export const kindOf=v=>BLOCKS[(v&63)-1],turnOf=v=>v>>6&3,isOpen=v=>v>=256;
// The one place that says which values may exist. core/rooms.json holds the same facts for the server, and a test compares the two.
export const okValue=v=>{if(v===0)return true;if(!Number.isInteger(v)||v<0||v>511)return false;const b=kindOf(v);return !!b&&(turnOf(v)===0||!!b.turns)&&(!isOpen(v)||!!b.opens)};
export const value=(id,turn=0,open=false)=>{const b=KIND[id];return b.n+(b.turns?(turn&3)*64:0)+(open&&b.opens?256:0)};
export const turnFor=yaw=>((round(yaw/(PI/2))%4)+4)%4;
// ---- cells as one number
export const cell=(x,y,z)=>(x-LO)|(z-LO)<<8|(y-Y0)<<16;
export const inside=(x,y,z)=>x>=LO&&x<LO+WIDE&&z>=LO&&z<LO+WIDE&&y>=Y0&&y<Y0+TALL;
export const spot=c=>[(c&255)+LO,(c>>16)+Y0,(c>>8&255)+LO];
export const CELLS=WIDE*WIDE*TALL;
const chunkOf=c=>(c>>4&15)|(c>>12&15)<<4;
// a box turned with its block
export const spin=(b,t)=>{let [x0,y0,z0,x1,y1,z1]=b;for(let i=0;i<t;i++)[x0,z0,x1,z1]=[z0,1-x1,z1,1-x0];return[x0,y0,z0,x1,y1,z1,b[6],b[7]]};
const TURNED=new Map(),RAIL={'-1,0':[0,.3,.44,.38,.86,.56],'1,0':[.62,.3,.44,1,.86,.56],'0,-1':[.44,.3,0,.56,.86,.38],'0,1':[.44,.3,.62,.56,.86,1]};
const solidOf=v=>{let L=TURNED.get(v);if(!L){const b=kindOf(v);L=(isOpen(v)&&b.openSolid||b.solid).map(x=>spin(x,turnOf(v)));TURNED.set(v,L)}return L};

export class Blocks{
  constructor(land=null,{limit=LIMIT}={}){this.land=land;this.limit=limit;this.hear=new Set();this.wipe()}
  wipe(){this.chunks=Array(256).fill(null);this.count=0;this.special=new Map();this.done=[];this.undone=[];this.store??={}}
  listen(f){this.hear.add(f);return()=>this.hear.delete(f)}
  // ---- the grid
  get(x,y,z){return inside(x,y,z)?this.at(cell(x,y,z)):0}
  at(c){return this.chunks[chunkOf(c)]?.get(c)??0}
  #put(c,v){const k=chunkOf(c),M=this.chunks[k],old=M?.get(c)??0;if(v===old)return;if(v){(M??(this.chunks[k]=new Map())).set(c,v);if(!old)this.count++}else{M.delete(c);this.count--;if(!M.size)this.chunks[k]=null}
    const b=v&&kindOf(v);if(b&&(b.thing||b.opens||b.glow)){const [x,y,z]=spot(c);this.special.set(c,{c,b,x:x+.5,y,z:z+.5,open:isOpen(v)})}else this.special.delete(c)}
  *cells(){for(const M of this.chunks)if(M)yield*M}
  // May a block stand here at all? Null when it may, or a short reason.
  refuses(x,y,z){if(!inside(x,y,z))return 'edge';const L=this.land;if(L?.rim&&(L.slope?abs(x+.5)>L.rim:hypot(x+.5,z+.5)>L.rim))return 'edge';return null}
  // Every change goes through here. list: [[cell, value], ...]. Returns what changed as [cell, before, after], or null when refused.
  // why: 'you' is remembered for undo. 'net', 'use' and 'load' are not.
  edit(list,why='you'){
    const next=new Map();for(const [c,v] of list){if(!Number.isInteger(c)||c<0||c>=CELLS||!okValue(v))return null;next.set(c,v)}
    const out=[];let n=this.count;for(const [c,v] of next){const old=this.at(c);if(old===v)continue;n+=(v?1:0)-(old?1:0);out.push([c,old,v])}
    if(n>this.limit&&n>this.count)return null;if(!out.length)return out;
    for(const [c,,v] of out)this.#put(c,v);
    if(why==='you'){this.done.push(out);if(this.done.length>100)this.done.shift();this.undone.length=0}
    for(const f of this.hear)f(out,why);return out
  }
  set(x,y,z,v){return this.refuses(x,y,z)?null:this.edit([[cell(x,y,z),v]])}
  remove(x,y,z){return this.get(x,y,z)?this.edit([[cell(x,y,z),0]]):null}
  // Undo leaves cells alone that somebody else has changed since.
  peek(back=true){const g=(back?this.done:this.undone).at(-1);return g?g.filter(([c,a,b])=>this.at(c)===(back?b:a)).map(([c,a,b])=>[c,back?a:b]):null}
  #back(from,to,back){const list=this.peek(back);if(!list)return null;const r=this.edit(list,'undo');if(!r)return null;to.push(from.pop());return r}
  undo(){return this.#back(this.done,this.undone,true)}
  redo(){return this.#back(this.undone,this.done,false)}
  // Opens or closes a door or a chest. A tall door moves as one.
  use(x,y,z){const v=this.get(x,y,z),b=v&&kindOf(v);if(!b?.opens)return null;const to=isOpen(v)?-256:256,L=[[cell(x,y,z),v+to]];if(b.opens==='door')for(const d of [1,-1])for(let j=y+d;this.get(x,j,z)===v;j+=d)L.push([cell(x,j,z),v+to]);return this.edit(L,'use')}

  // ---- shapes. Boxes are in the block, 0 to 1
  boxes(x,y,z,v=this.get(x,y,z)){if(!v)return[];const L=solidOf(v);return kindOf(v).joins?[...L,...this.rails(x,y,z)]:L}
  rails(x,y,z){const out=[];for(const [k,r] of Object.entries(RAIL)){const [i,j]=k.split(',').map(Number),b=kindOf(this.get(x+i,y,z+j));if(b&&(b.joins||b.cube||b.opens==='door'))out.push(r)}return out}
  // Calls f with every box, in world numbers, whose cell touches the given space. f may return true to stop.
  #near(x0,y0,z0,x1,y1,z1,f){
    x0=max(LO,floor(x0));z0=max(LO,floor(z0));x1=min(LO+WIDE-1,floor(x1));z1=min(LO+WIDE-1,floor(z1));y0=max(Y0,floor(y0));y1=min(Y0+TALL-1,floor(y1));
    for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){const M=this.chunks[(x-LO)>>4|((z-LO)>>4)<<4];if(!M)continue;for(let y=y1;y>=y0;y--){const v=M.get(cell(x,y,z));if(!v)continue;for(const b of this.boxes(x,y,z,v))if(f(x+b[0],y+b[1],z+b[2],x+b[3],y+b[4],z+b[5],x,y,z))return true}}return false
  }
  // Is there room for a body above this height?
  room(x,z,t){return !this.#near(x-.2,t,z-.2,x+.2,t+BODY,z+.2,(a,b,c,d,e,f)=>d>x-.2&&a<x+.2&&f>z-.2&&c<z+.2&&b<t+BODY-.1&&e>t+.02)}
  // The highest place to stand that a fox at height y can step onto. h: the ground without blocks.
  top(x,z,y,h=-1e9){
    if(!this.count)return h;const r=.28,lim=y+STEP_UP+.001,T=[];
    this.#near(x-r,max(h-1,Y0),z-r,x+r,lim,z+r,(a,b,c,d,e,f)=>{if(e>h&&e<=lim){const dx=x-max(a,min(d,x)),dz=z-max(c,min(f,z));if(dx*dx+dz*dz<r*r)T.push(e)}});
    for(const t of T.sort((a,b)=>b-a))if(t<=y+.04||this.room(x,z,t))return t;return h
  }
  // Moves a body out of the blocks. Things up to half a metre high are steps, not walls. Also stops a jump at the ceiling.
  push(e,r=.35){
    if(!this.count)return;
    for(let pass=0;pass<2;pass++){let hit=false;
      this.#near(e.x-r,e.y,e.z-r,e.x+r,e.y+BODY,e.z+r,(a,b,c,d,t,f,x,y,z)=>{
        if(t<=e.y+.04||b>=e.y+BODY-.25||t<=e.y+STEP_UP+.001&&this.room(e.x,e.z,t))return;
        const qx=max(a,min(d,e.x)),qz=max(c,min(f,e.z)),dx=e.x-qx,dz=e.z-qz,l=hypot(dx,dz);if(l>=r)return;hit=true;
        if(l>1e-6){e.x=qx+dx/l*r;e.z=qz+dz/l*r;return}
        // the middle is inside: leave by the nearest open side, or climb out when there is none
        const S=[[e.x-a,a-r,null,-1,0],[d-e.x,d+r,null,1,0],[e.z-c,null,c-r,0,-1],[f-e.z,null,f+r,0,1]].filter(s=>!this.get(x+s[3],y,z+s[4])).sort((p,q)=>p[0]-q[0])[0];
        if(S){if(S[1]!==null)e.x=S[1];else e.z=S[2]}else{let up=t;for(let k=0;k<TALL&&!this.room(e.x,e.z,up);k++)up=floor(up+1);e.y=up}});
      if(!hit)break}
    if(e.vy>0)this.#near(e.x-r,e.y+BODY-.25,e.z-r,e.x+r,e.y+BODY,e.z+r,(a,b,c,d,t,f)=>{if(b<e.y+BODY-.25||b>=e.y+BODY)return;const dx=e.x-max(a,min(d,e.x)),dz=e.z-max(c,min(f,e.z));if(hypot(dx,dz)<r*.8){e.vy=0;e.y=b-BODY-.001}})
  }
  // How well paws grip here: 1 is normal, ice is much less.
  grip(e){if(!this.count)return 1;const v=this.get(floor(e.x),floor(e.y-.06),floor(e.z));return v&&kindOf(v).slip||1}
  // Would this block stand inside the body?
  blocked(x,y,z,v,e,r=.3){if(!e)return false;const t=e.y+.1,u=e.y+BODY-.1;return solidOf(v).some(b=>y+b[4]>t&&y+b[1]<u&&hypot(e.x-max(x+b[0],min(x+b[3],e.x)),e.z-max(z+b[2],min(z+b[5],e.z)))<r)}

  // ---- looking. Walks from cell to cell along the ray (Amanatides and Woo) and tests the boxes in each.
  ray(ox,oy,oz,dx,dy,dz,far=REACH){
    const l=hypot(dx,dy,dz)||1;dx/=l;dy/=l;dz/=l;if(!this.count)return null;
    let x=floor(ox),y=floor(oy),z=floor(oz);const sx=dx>0?1:-1,sy=dy>0?1:-1,sz=dz>0?1:-1,ax=abs(1/dx),ay=abs(1/dy),az=abs(1/dz);
    let tx=dx?(dx>0?x+1-ox:ox-x)*ax:Infinity,ty=dy?(dy>0?y+1-oy:oy-y)*ay:Infinity,tz=dz?(dz>0?z+1-oz:oz-z)*az:Infinity,t=0;
    while(t<=far){
      const v=this.get(x,y,z);if(v){let best=null;for(const b of this.boxes(x,y,z,v)){const h=boxRay(ox,oy,oz,dx,dy,dz,x+b[0],y+b[1],z+b[2],x+b[3],y+b[4],z+b[5]);if(h&&h.dist<=far&&(!best||h.dist<best.dist))best=h}
        if(best)return{x,y,z,value:v,...best,point:[ox+dx*best.dist,oy+dy*best.dist,oz+dz*best.dist]}}
      if(tx<ty&&tx<tz){x+=sx;t=tx;tx+=ax}else if(ty<tz){y+=sy;t=ty;ty+=ay}else{z+=sz;t=tz;tz+=az}}
    return null
  }
  // Pulls the point c towards a when blocks stand between them, for the camera, but never nearer than `least`.
  // 0: nothing in the way. 1: pulled. 2: still behind a block, so the drawing should cut a hole.
  sight(a,c,least=.05){const dx=c.x-a.x,dy=c.y-a.y,dz=c.z-a.z,l=hypot(dx,dy,dz);if(!this.count||l<.01)return 0;const h=this.ray(a.x,a.y,a.z,dx,dy,dz,l+.3);if(!h)return 0;const want=(h.dist-.3)/l,k=min(1,max(least/l,want));if(want>=1)return 0;c.x=a.x+dx*k;c.y=a.y+dy*k;c.z=a.z+dz*k;return want<k?2:1}
  // The lowest and highest ground in one cell column
  ground(x,z){const h=this.land.height,a=h(x,z),b=h(x+1,z),c=h(x,z+1),d=h(x+1,z+1),m=h(x+.5,z+.5);return[min(a,b,c,d,m),max(a,b,c,d,m)]}
  base(x,z){return floor(this.ground(x,z)[0]+.3)} // a block on open ground sinks in a little, so it never floats
  // Where a look lands: the block it touches (or null), the empty cell in front of it, and the point. Null when nothing is in reach.
  aim(ox,oy,oz,dx,dy,dz,far=REACH){
    const l=hypot(dx,dy,dz)||1;dx/=l;dy/=l;dz/=l;const hit=this.ray(ox,oy,oz,dx,dy,dz,far);let g=null;
    if(this.land){const H=this.land.height,under=t=>oy+dy*t<H(ox+dx*t,oz+dz*t),end=hit?hit.dist:far;for(let t=.2;t<=end;t+=.2)if(under(t)){let a=t-.2,b=t;for(let i=0;i<7;i++){const m=(a+b)/2;if(under(m))b=m;else a=m}g=b;break}}
    if(g!==null){const px=ox+dx*g,py=oy+dy*g,pz=oz+dz*g,x=floor(px),z=floor(pz);let y=this.base(x,z);while(this.get(x,y,z))y++;return{hit:null,x,y,z,dist:g,point:[px,py,pz]}}
    if(!hit)return null;const [i,j,k]=hit.face,x=hit.x+i,z=hit.z+k;let y=hit.y+j;if(this.land)while(y+1<=this.ground(x,z)[0]+.05)y++;
    return{hit,x,y,z,dist:hit.dist,point:hit.point}
  }

  // ---- saves. Runs of the same value along x, each as three numbers: gap, length, value. Six bits a letter.
  save(){
    const L=[...this.cells()].sort((a,b)=>a[0]-b[0]);let s='b1',end=0;const put=n=>{do{const d=n&31;n>>=5;s+=ABC[n?d|32:d]}while(n)};
    for(let i=0;i<L.length;){const [c,v]=L[i];let n=1;while(i+n<L.length&&L[i+n][0]===c+n&&L[i+n][1]===v)n++;put(c-end);put(n);put(v);end=c+n;i+=n}return s
  }
  // Reads a save. True when all of it was fine. A damaged or too long one changes nothing.
  load(s){
    const L=this.read(s);if(!L)return false;const old=[...this.cells()].map(([c,v])=>[c,v,0]);this.wipe();for(const [c,v] of L)this.#put(c,v);
    const out=[...old,...L.map(([c,v])=>[c,0,v])];if(out.length)for(const f of this.hear)f(out,'load');return true
  }
  read(s){
    if(typeof s!=='string'||s.length>SIZE||s.slice(0,2)!=='b1')return null;let i=2,at=0;const out=[],num=()=>{let n=0;for(let k=0;k<5;k++){const d=ABC.indexOf(s[i++]);if(d<0||i>s.length)return -1;n+=(d&31)*2**(5*k);if(d<32)return n}return -1};
    while(i<s.length){const gap=num(),n=num(),v=num();if(gap<0||n<1||v<1||!okValue(v)||out.length+n>this.limit||at+gap+n>CELLS)return null;at+=gap;for(let k=0;k<n;k++)out.push([at++,v])}return out
  }

  // ---- ready plans. Returns {list:[[cell,value]], why, cost} for a plan put down at x,z and turned. why: null, or what is in the way.
  plan(id,x,z,turn=0,solids=[],water=-1e9){
    const P=PLANS[id],out=new Map(),rows=P.layers[0].length,cols=P.layers[0][0].length,mid=cols>>1,L=[];let why=null;
    // a bridge grows until its far end reaches the bank
    const put=(i,k)=>{let a=i-mid,b=k-(P.near?rows-1:rows>>1);for(let t=0;t<turn;t++)[a,b]=[b,-a];return[x+a,z+b]};
    let grow=0,y0=null,down=0;
    if(P.grows){y0=ceil(this.ground(x,z)[1]-1.15);let wet=false;const far=k=>{const [a,b]=put(mid,-k);return this.land.height(a+.5,b+.5)};
      for(;grow<P.grows.most;grow+=P.grows.rows.length){const h=far(grow);wet||=h<water;if(grow>=P.grows.least&&(h>y0-.05||wet&&h>water+.2&&h>y0-6))break}if(grow>=P.grows.most)why='far';
      else while(down<6&&far(grow+down)<y0-down-.05)down++} // a low bank gets stairs down
    P.layers.forEach((layer,y)=>{const R=[...layer];if(grow){const add=[];for(let i=0;i<grow;i++)add.unshift(P.grows.rows[i%P.grows.rows.length][y]);R.splice(1,0,...add)}
      R.forEach((row,k)=>[...row].forEach((ch,i)=>{if(ch==='.')return;const [id,t=0]=LETTER[ch],[a,b]=put(i,k-grow);L.push([a,y,b,value(id,t+turn)])}))});
    for(let d=1;d<=down;d++)for(let i=0;i<cols;i++){const [a,b]=put(i,-grow-d);L.push([a,-d,b,value('plankstair',2+turn)])}
    if(P.repeat){const h=P.layers.length,[from,to,times]=P.repeat,n=to-from,low=L.filter(q=>q[1]<from),body=L.filter(q=>q[1]>=from&&q[1]<to),rest=L.filter(q=>q[1]>=to);L.length=0;L.push(...low);for(let i=0;i<times;i++)for(const q of body)L.push([q[0],q[1]+i*n,q[2],q[3]]);for(const q of rest)L.push([q[0],q[1]+(times-1)*n,q[2],q[3]])}
    if(y0===null&&!P.drape){let lo=1e9,hi=-1e9;for(const [a,y,b] of L)if(y===0){const [m,M]=this.ground(a,b);lo=min(lo,m);hi=max(hi,M)}if(hi-lo>4)why='steep';y0=ceil(hi-1.15)}
    for(const [a,y,b,v] of L){const Y=P.drape?this.base(a,b)+y:y0+y;why??=this.refuses(a,Y,b);if(!inside(a,Y,b))continue;out.set(cell(a,Y,b),v);
      if(!P.drape&&y===0&&(!P.posts||P.posts===kindOf(v).id)){const low=this.ground(a,b)[0];for(let q=Y-1;q+1>low+.1&&q>=Y0;q--)out.set(cell(a,q,b),value(P.posts??P.feet??'stone'))}}
    for(const s of solids)if(!why&&L.some(([a,y,b])=>y<3&&hypot(s.x-a-.5,s.z-b-.5)<s.r+.6))why='thing';
    const list=[...out].filter(([c,v])=>this.at(c)!==v);if(!why&&this.count+list.filter(([c])=>!this.at(c)).length>this.limit)why='full';return{list,why,cost:this.price(list)}
  }
  // What a change costs in things from the pack. Taking away gives back, so a price can be below nothing.
  price(list){const p={},add=(v,k)=>{if(v)for(const [i,n] of Object.entries(kindOf(v).cost))p[i]=(p[i]??0)+n*k};for(const [c,v] of list){const old=this.at(c);if(old&&v&&(old&63)===(v&63))continue;add(v,1);add(old,-1)}for(const k in p)if(!p[k])delete p[k];return p}

  // ---- the living world. Fires warm and beds give rest, by the same rules as everything else: their types carry Heat and Rests.
  things(w){let i=0;return this.world=[...this.special.values()].filter(s=>s.b.thing&&w.o.types[s.b.thing]).map(s=>({id:-1000-i++,type:s.b.thing,x:s.x,y:s.y,z:s.z,on:true,size:1,built:true}))}
  enter(w){const L=this.things(w);for(const [list,part] of [['fires','Heat'],['beds','Rests']])w[list]=w[list].filter(e=>!e.built).concat(L.filter(e=>w.info(e.type)[part]))}
  // What the use key does near a door or a chest.
  touch(w,p){
    let best=1.7,s=null;for(const q of this.special.values()){if(!q.b.opens||abs(q.y-p.y)>1.3)continue;const d=hypot(q.x-p.x,q.z-p.z);if(d<best){best=d;s=q}}if(!s)return false;
    w.prompt={text:`${s.open?'Close':'Open'} the ${s.b.opens}`,e:s};if(w.act){w.act=false;const x=floor(s.x),z=floor(s.z);if(this.use(x,s.y,z)){w.say('act',{})}}return true
  }
  // Gather mode: a turn of the tail near a tree gives wood, near a rock gives stone. Leaves come from leaf piles.
  gather(w,p){
    if(p.spin<1)return null;let best=1.6,got=null;for(const L of w.solid.values())for(const s of L){const d=hypot(s.x-p.x,s.z-p.z)-s.r;if(d<best){const t=w.list[s.id]?.type,item=!t?null:w.o.isA(t,'Tree')?'Timber':w.o.isA(t,'Mineral')?'Cobble':null;if(item){best=d;got=item}}}
    if(got&&w.take(got,3))return got;return null
  }
}
function boxRay(ox,oy,oz,dx,dy,dz,...b){
  let near=-Infinity,far=Infinity,axis=0;const o=[ox,oy,oz],d=[dx,dy,dz];
  for(let i=0;i<3;i++){if(!d[i]){if(o[i]<b[i]||o[i]>b[i+3])return null;continue}let p=(b[i]-o[i])/d[i],q=(b[i+3]-o[i])/d[i];if(p>q)[p,q]=[q,p];if(p>near){near=p;axis=i}far=min(far,q)}
  if(near>far||far<0||near<0)return null;const face=[0,0,0];face[axis]=d[axis]>0?-1:1;return{dist:near,face}
}
const ABC='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

// ---- ready plans, as data. Layers go from the bottom up, rows from far to near, letters from left to right. '.' is left as it is.
// The first layer is the floor. It sits at the highest ground under the plan, and feet fill the gap below.
// near: the plan starts at the aimed cell and goes away from the fox. drape: every column stands on its own ground.
export const LETTER={g:['turf'],s:['soil'],p:['plank'],l:['log'],o:['stone'],b:['brick'],t:['thatch'],w:['glass'],'*':['lamp'],f:['leaves'],n:['snow'],i:['ice'],h:['plankhalf'],H:['stonehalf'],F:['fence'],D:['door'],B:['bed',2],C:['fire'],X:['chest',2],j:['stalk'],e:['greenleaves'],u:['flowers'],
  N:['plankstair',0],W:['plankstair',1],S:['plankstair',2],E:['plankstair',3],1:['stonestair',0],2:['stonestair',1],3:['stonestair',2],4:['stonestair',3],'^':['thatchstair',0],'<':['thatchstair',1],v:['thatchstair',2],'>':['thatchstair',3]};
export const PLANS={
  den:{title:'Fox den',about:'A round hill with a warm room inside.',feet:'soil',layers:[
    ['.ggggg.','gpppppg','gpppppg','gpppppg','.gpppg.','..NNN..'],
    ['.ggggg.','gB...Xg','g.....g','g*....g','.g...g.','.......'],
    ['.ggggg.','gg...gg','g.....g','gg...gg','.g...g.','.......'],
    ['..ggg..','.ggggg.','.ggggg.','.ggggg.','..ggg..','.......'],
    ['.......','...u...','..ggg..','...f...','.......','.......']]},
  cabin:{title:'Cabin',about:'Walls, a thatch roof, a bed and a door that opens.',layers:[
    ['.......','lpppppl','ppppppp','ppppppp','ppppppp','lpppppl','pppNppp'],
    ['.......','lpppppl','pB...Xp','p.....p','p.....p','lppDppl','*.....*'],
    ['.......','lpwpwpl','p.....p','w.....w','p.....p','lwpDpwl','.......'],
    ['vvvvvvv','lpppppl','p.....p','p.....p','p.....p','lpppppl','^^^^^^^'],
    ['.......','vvvvvvv','p.....p','p.....p','p.....p','^^^^^^^','.......'],
    ['.......','.......','vvvvvvv','w..*..w','^^^^^^^','.......','.......'],
    ['.......','.......','.......','ttttttt','.......','.......','.......']]},
  bridge:{title:'Bridge',about:'Starts at your paws and grows to the other bank.',near:true,posts:'log',
    grows:{least:4,most:44,rows:[['ppp','F.F'],['lpl','F.F'],['ppp','F.F'],['ppp','F.F']]}, // [deck, rails] of each new row
    layers:[['SSS','NNN'],['...','...']]},
  tower:{title:'Watchtower',about:'Stairs go around inside. You can see far from the top.',layers:[
    ['ooooo','ooooo','ooooo','ooooo','ooooo','..1..'],
    ['ooooo','oo..o','oNl.o','o...o','oo.oo','.....'],
    ['ooooo','o.Eoo','o.l.o','o...o','oo.oo','.....'],
    ['ooooo','o...o','o.lSo','o..oo','oowoo','.....'],
    ['oowoo','o...o','w.l.w','ooW.o','ooooo','.....'],
    ['ooooo','oo..o','oNl.o','o...o','ooooo','.....'],
    ['ppppp','p.Epp','p.ppp','p.ppp','ppppp','.....'],
    ['lFFFl','F...F','F...F','F...F','lFFFl','.....'],
    ['l...l','.....','.....','.....','l...l','.....'],
    ['l...l','.....','.....','.....','l...l','.....'],
    ['vvvvv','>ttt<','>t*t<','>ttt<','^^^^^','.....'],
    ['.....','.vvv.','.>t<.','.^^^.','.....','.....']]},
  garden:{title:'Garden fence',about:'Keeps the rabbits in, or out.',drape:true,layers:[
    ['FFFFFFFFF','F.......F','F.u...u.F','F.......F','F...*...F','F.......F','F.u...u.F','F.......F','FFFFDFFFF']]},
  stalk:{title:'Bean stalk',about:'Jump from leaf to leaf, up to a cloud.',feet:'soil',repeat:[1,9,3],layers:[
    ['.......','..ggg..','.ggggg.','.ggggg.','.ggggg.','..ggg..','.......'],
    ['.......','.......','...j...','..jjj..','...j...','...ee..','...ee..'],
    ['.......','.......','...j...','..jjj..','...j.ee','.....ee','.......'],
    ['.......','.....ee','...j.ee','..jjj..','...j...','.......','.......'],
    ['...ee..','...ee..','...j...','..jjj..','...j...','.......','.......'],
    ['.ee....','.ee....','...j...','..jjj..','...j...','.......','.......'],
    ['.......','.......','ee.j...','eejjj..','...j...','.......','.......'],
    ['.......','.......','...j...','..jjj..','ee.j...','ee.....','.......'],
    ['.......','.......','...j...','..jjj..','...j...','.ee....','.ee....'],
    ['.nnnnn.','nnnnnnn','nnnnnnn','nnnnnnn','...nnnn','...nnnn','...nnn.'],
    ['.......','.*...*.','.......','...B...','.......','.......','.......']]}
};
