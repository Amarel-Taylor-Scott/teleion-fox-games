// The land beside the road. Built in pieces of 24 m, one draw per material and piece.
// Stone, lamp, gate, tree and tower shapes come from our first Foxfire (2026), bent here along a turning road.
import * as T from 'three';
import {clamp,mix} from './sim.mjs';
const PI=Math.PI,TAU=2*PI,{sin,cos,abs,max,min,floor}=Math;
function rng(seed){let n=(Math.imul(seed,1103515245)+231771)>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
function pave(){
  const tile=document.createElement('canvas'), W=tile.width=768,H=tile.height=1280;
  const c=tile.getContext('2d'), r=rng(421);
  c.fillStyle='#59565c'; c.fillRect(0,0,W,H);
  const rows=14, pitch=H/rows;
  const rnd=(lo,hi)=>lo+r()*(hi-lo);
  const colors=['#b09d90','#baa89d','#aea29f','#bbada3','#b5a09a','#bdaba1','#af9991','#b9a69b','#b59f95'];
  function slab(x,y,w,h,edge){
    let v=2+r()*6;
    c.beginPath();
    c.moveTo(x+v,y+1);c.lineTo(x+w-4,y);c.lineTo(x+w,y+v);c.lineTo(x+w-1,y+h-3);
    c.lineTo(x+w-5,y+h);c.lineTo(x+v,y+h-1);c.lineTo(x,y+h-v);c.lineTo(x+1,y+3);c.closePath();
    c.save();c.clip();
    c.fillStyle=edge?'#847976':colors[Math.floor(r()*colors.length)];
    c.fillRect(x-1,y-1,w+3,h+3);
    c.fillStyle='#fbe5c36b';c.fillRect(x,y,w,3);c.fillRect(x+1,y,2,h);
    c.fillStyle='#3d34474d';c.fillRect(x+w-3,y,3,h);c.fillRect(x,y+h-4,w,4);
    for(let i=0;i<30;i++){
      c.fillStyle=r()>.56?'#ffe6c51c':'#41334812';
      c.beginPath();c.ellipse(x+w*r(),y+h*r(),rnd(.3,w*.155),rnd(.3,h*.04),rnd(-.45,.45),0,TAU);c.fill();
    }
    if(r()<.29){
      let px=x+w*r(),py=y;
      c.beginPath();c.moveTo(px,py);
      for(let j=0;j<4;j++){px+=rnd(-10,10);py+=rnd(3,h*.2);c.lineTo(px,py)}
      c.lineWidth=1.35;c.strokeStyle='#41344563';c.stroke();
    }
    c.restore();
    for(let j=0;j<(edge?22:4);j++){
      const px=x+r()*w,py=(r()>.5?y:y+h)+rnd(-2,2);
      c.fillStyle=r()>.45?'#594f405c':'#3e562ac4';
      c.fillRect(px,py,rnd(1,7),rnd(1,3));
    }
  }
  for(let j=0;j<rows;j++){
    let y=j*pitch;
    for(let x of [0,W-42])slab(x+1,y+1,39,pitch-2,true);
    let a=43;
    for(let i=1;i<=5;i++){
      let b=43+(W-86)*i/5+(i===5?0:rnd(-30,30)+(j%2?17:-17));
      slab(a+1,y+1,b-a-2,pitch-3);a=b;
    }
  }
  const img=c.getImageData(0,0,W,H),d=img.data;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    let i=(y*W+x)*4,edge=Math.abs((x-W/2)/(W/2)),
        f=(1-.34*edge**3)*(1+.04*sin(2*TAU*y/H+.007*x)+.022*sin(.022*x+6*TAU*y/H));
    let n=(r()-.5)*11+2*sin(x*.224+TAU*38*y/H);
    d[i]=d[i]*f+n;d[i+1]=d[i+1]*f+n;d[i+2]=d[i+2]*(.13+.87*f)+n;
  }
  c.putImageData(img,0,0);
  for(let j=0;j<4500;j++){
    const x=(r()>.5?0:W)+(r()>.5?-1:1)*(r()**2)*74;
    c.fillStyle=['#344f32','#8b903f','#635343','#90934a'][j%4];c.fillRect(x,r()*H,r()*6,r()*4);
  }
  for(let j=0;j<190;j++){
    let x=W*(r()<.5?.12*r()**2:1-.16*r()**2),y=H*r(),l=rnd(2,7);
    if(j%5===0)x=r()*W;
    c.fillStyle=['#8d4226','#d79832','#ae4928','#f9b43d','#584336'][j%5];
    c.beginPath();c.ellipse(x,y,l,l*.4,r()*PI,0,TAU);c.fill();
  }
  const tx=new T.CanvasTexture(tile);
  tx.colorSpace=T.SRGBColorSpace;tx.wrapT=T.RepeatWrapping;
  tx.anisotropy=4;tx.minFilter=T.LinearMipmapLinearFilter;
  return tx;
}
const palette=new Map();
function pigment(hex){
  if(!palette.has(hex))palette.set(hex,new T.Color(hex));
  return palette.get(hex);
}

// Everything is written through one transform: along the road (warp) or standing on it (stand).
let tf=p=>p;
function batch(rgba=false,uvs=false){
  const pos=[],color=[],uv=[];
  function vert(p,col,f=1,a=1){const q=tf(p);pos.push(q[0],q[1],q[2]);const c=pigment(col);color.push(c.r*f,c.g*f,c.b*f);if(rgba)color.push(a)}
  function tri(a,b,c,col,f=1){vert(a,col,f);vert(b,col,f);vert(c,col,f)}
  function quad(a,b,c,d,col,f=1){tri(a,b,d,col,f);tri(b,c,d,col,f)}
  function geometry(lit=true){
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(color,rgba?4:3));
    if(uvs)geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));if(lit)geo.computeVertexNormals();geo.computeBoundingSphere();return geo}
  return {vert,tri,quad,geometry,uv,get size(){return pos.length}};
}
function cutStone(B,o,x,y,z,w,h,d,col,sides=7,cap=null){
  let t=o()*TAU,top=[],foot=[];
  for(let i=0;i<sides;i++){
    let a=t+TAU*i/sides,px=w*cos(a)*(.82+.28*o()),pz=d*sin(a)*(.82+.28*o());
    foot.push([x+px,y-h*.4,z+pz]);top.push([x+px*.74,y+h*(.45+.38*o()),z+pz*.74]);
  }
  const peak=[x+.13*w,y+h,z-.05*d];
  for(let i=0;i<sides;i++){
    const j=(i+1)%sides;
    B.quad(foot[i],top[i],top[j],foot[j],col,.75+o()*.39);
    B.tri(top[i],peak,top[j],cap??col,.91+o()*.16);
  }
}
function box(B,x,y,z,w,h,d,col){
  const p=(i,j,k)=>[x+i*w*.5,y+j*h*.5,z+k*d*.5];
  let a=p(-1,-1,-1),b=p(1,-1,-1),c=p(1,-1,1),t=p(-1,-1,1);
  let A=p(-1,1,-1),B1=p(1,1,-1),C=p(1,1,1),D=p(-1,1,1);
  B.quad(a,A,B1,b,col);B.quad(b,B1,C,c,col);B.quad(c,C,D,t,col);B.quad(t,D,A,a,col);
  B.quad(A,D,C,B1,col);B.quad(a,b,c,t,col,.7);
}
function pole(B,p,q,w,r,col,n=6){
  let a=[],b=[];
  for(let i=0;i<n;i++){
    const t=(i+.5)*TAU/n,u=cos(t),v=sin(t);
    a.push([p[0]+u*w,p[1],p[2]+v*w]);b.push([q[0]+u*r,q[1],q[2]+v*r]);
  }
  for(let i=0;i<n;i++){let j=(i+1)%n;B.quad(a[i],b[i],b[j],a[j],col)}
}
function cylinder(B,x,y,z,r0,r1,h,col,n=8){
  pole(B,[x,y,z],[x,y+h,z],r0,r1,col,n)
}
function span(B,a,b,w,h,depth,col){
  const p=(v,i,j)=>[v[0],v[1]+i*h/2,v[2]+j*depth/2];
  for(const s of [-1,1]){
    B.quad(p(a,-1,s),p(b,-1,s),p(b,1,s),p(a,1,s),col);
    B.quad(p(a,s,-1),p(b,s,-1),p(b,s,1),p(a,s,1),col);
  }
}
const red=0xc93818, orange=0xef5023,black=0x252439,gold=0xfdb957, darkGold=0xa76b35;
export {batch,box,pole,cylinder,span,cutStone,haloTexture};
function haloTexture(){const cv=document.createElement('canvas');cv.width=cv.height=96;const c=cv.getContext('2d'),g=c.createRadialGradient(48,48,0,48,48,48);
  for(const [p,a] of [[0,.86],[.14,.6],[.34,.22],[.64,.07],[1,0]])g.addColorStop(p,'rgba(255,255,255,'+a+')');c.fillStyle=g;c.fillRect(0,0,96,96);return new T.CanvasTexture(cv)}
// forest floor, leaf carpet and roof tiles
function paint(kind){
  const cv=document.createElement('canvas'),W=cv.width=512,H=cv.height=1024,c=cv.getContext('2d'),r=rng(kind.length*77),R=(a,b)=>a+(b-a)*r(),blob=(x,y,a,b,t,f)=>{c.fillStyle=f;for(const yy of y<60?[y,y+H]:y>H-60?[y,y-H]:[y]){c.beginPath();c.ellipse(x,yy,a,b,t,0,TAU);c.fill()}};
  if(kind==='tiles'){
    c.fillStyle='#2b4a56';c.fillRect(0,0,W,H);const rows=32,h=H/rows,cols=16,w=W/cols;
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const x=i*w,y=j*h,k=R(-9,9);c.fillStyle=`rgb(${66+k},${104+k},${116+k})`;c.fillRect(x+1,y+1,w-3,h-4);c.fillStyle='#a5d0cf55';c.fillRect(x+2,y+1,w-6,4);c.fillStyle='#0d1f2c88';c.fillRect(x,y+h-6,w,6);c.fillRect(x+w-3,y,3,h);if(r()<.05)blob(x+w/2,y+h/2,9,5,R(0,3),['#c8582a','#e39a35'][j%2])}
  }else{
    const leaf=kind==='leaves';c.fillStyle=leaf?'#a3562a':'#7c6a4c';c.fillRect(0,0,W,H);
    for(let i=0;i<1300;i++)blob(R(0,W),R(0,H),R(10,60),R(4,18),R(-.5,.5),leaf?['#b4632c22','#7d3b2433','#d0843622'][i%3]:['#94805c2c','#5c4e3a30','#a896701f'][i%3]);
    if(!leaf)for(let j=0;j<9;j++)for(const s of [.3,.7]){const x=W*s+R(-26,26),y=H*(j+.5+s*.4)/9;blob(x,y+6,R(44,58),R(30,38),R(-.3,.3),'#3d352c88');blob(x,y,R(42,54),R(27,34),R(-.3,.3),'#a49a88');blob(x-6,y-7,30,15,.1,'#bcb39f88')}
    const pal=leaf?['#f0a035','#e2702a','#c33f1f','#f5c04b','#8f3a22','#d9581f']:['#c79a43','#8a8f45','#a86a34','#5f7038'];
    for(let i=0;i<(leaf?5200:900);i++){const x=R(0,W),y=R(0,H),l=R(3,9);blob(x,y+1.5,l,l*.5,R(0,PI),'#2a17104a');blob(x,y,l,l*.45,R(0,PI),pal[i%pal.length])}
    for(let i=0;i<700;i++){const x=(r()<.5?r()**2*60:W-r()**2*60);blob(x,R(0,H),R(4,13),R(2,6),R(0,3),['#4c5c2f','#6d7d3a','#3c4a2c'][i%3])}
  }
  const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.wrapS=T.ClampToEdgeWrapping;t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t}

// half the width of the road at s
export function wide(g,s){let w=3.6;if(g.kind==='slide')w+=2.1*smooth(g.s0,g.s0+16,s)*(1-smooth(g.s1-20,g.s1-4,s));if(s>g.forkAt)w+=3.25*smooth(g.forkAt,g.forkAt+22,s);return w}
const stop=g=>g.fork?g.forkAt:g.s1;
// 0 on firm ground, 1 where the road leaves it
export function open(g,s){const e=stop(g);if(g.kind==='bridge'||g.kind==='roofs')return smooth(g.s0+5,g.s0+13,s)*(1-smooth(e-13,e-5,s));if(g.water)return smooth(g.water[0]-3,g.water[0]+3,s)*(1-smooth(g.water[1]-3,g.water[1]+4,s));return 0}
function hill(x,s,k){const w=abs(x),a=max(0,w-3.6),n=.125+.105*sin(s*.071+x*.061)+.11*sin(s*.036-1.2*Math.sign(x));return -.04+.13*clamp(a/.7)+max(0,a-.85)*n*k+clamp((a-.6)/6)*(.65*sin(.18*x+.24*s)+.51*cos(.2*s-.51*x))}
export function ground(g,u,s){
  const w=wide(g,s),x=Math.sign(u)*max(0,abs(u)-w+3.6),a=abs(u)-w;let y=hill(x,s,g.kind==='chase'?.7:g.kind==='slide'?1.5:1);if(g.kind==='slide')y+=smooth(0,3,a)*1.1;
  const o=open(g,s);if(!o)return y;
  if(g.kind==='bridge')return mix(y,-34+3*sin(u*.2+s*.13),o);
  if(g.kind==='roofs')return mix(y,-8.5,o);
  return mix(y,abs(u)<8?-1.4:-1.4+(abs(u)-8)*.55+.5*sin(s*.3+u),o)}

const GRASS={shrine:[0x758143,0x4f703d,0x34554a,0x214754],chase:[0x6d6f45,0x4a5a3f,0x34484a,0x263a50],bamboo:[0x7f9650,0x577f45,0x37664a,0x1f4e4c],slide:[0xb8662d,0x9a5a2e,0x6b5a37,0x3d5144],river:[0x8a9150,0x5f7d46,0x3d6350,0x26505a],bridge:[0x77705c,0x5f5d55,0x4c5358,0x3c4a58],roofs:[0x66703f,0x52613f,0x3a3f44,0x2a3a48]};

// a generator: it stops often, so the road can be built a few milliseconds at a time while the fox runs
function* piece(g,a,b,lite){
  const P=g.path,O=P.at(a),id=g.look%9973+a,ran=rng(id*19819+907),rnd=(x,y)=>x+(y-x)*ran(),pick=l=>l[floor(ran()*l.length)],K=g.kind;
  let B=batch(),L=batch();const B1=B,L1=L,NB=batch(),NL=batch(),R=batch(false,true),A=batch(true),G=batch(false,true),Q=batch(false,true),f={};
  const warp=()=>{tf=p=>{P.at(p[2],f);const c=cos(f.h),n=sin(f.h);return[f.x+p[0]*c-O.x,f.y+p[1]-O.y,f.z+p[0]*n-O.z]}};
  const stand=s=>{const q=P.at(s),c=cos(q.h),n=sin(q.h);tf=p=>[q.x+p[0]*c-p[2]*n-O.x,q.y+p[1]-O.y,q.z+p[0]*n+p[2]*c-O.z]};
  // how far to the side things may stand: not across the inside of a bend, not into the other road of a fork
  const lim=[];const limit=(side,s)=>{const i=floor(s-a)*2+(side>0?1:0);if(lim[i]!==undefined)return lim[i];let m=60;const h0=P.at(s-4).h,h1=P.at(s+4).h,k=(h1-h0)/8*side;for(const d of [-14,0,14]){const q=(P.at(s+d+4).h-P.at(s+d-4).h)/8*side;if(q>.004)m=min(m,.72/q)}
    if(g.sib&&side===-g.turn){const p=P.at(s),q=g.sib.at(s);m=min(m,max(3.62,Math.hypot(p.x-q.x,p.z-q.z)*.48))}
    if(s>g.forkAt)m=min(m,60);return lim[i]=m};
  const fits=(u,s,r)=>abs(u)+r<limit(Math.sign(u),s)&&(!g.next||s<g.s1-6);
  function shadow(x,y,z,w,d,alpha=.46,tilt=0,col=0x211839){const n=10,p=t=>[x+cos(t)*w+sin(t)*tilt,y,z+d*sin(t)];for(let i=0;i<n;i++){A.vert([x,y,z],col,1,alpha);A.vert(p(i*TAU/n),col,1,0);A.vert(p((i+1)*TAU/n),col,1,0)}}
  function halo(x,y,z,w,k=1,col=0xff8530){G.quad([x-w,y-w,z],[x+w,y-w,z],[x+w,y+w,z],[x-w,y+w,z],col,k);G.uv.push(0,0,1,0,0,1,1,0,1,1,0,1)}
  // --- floor
  const strip=(s,e,y=0,col=0xffffff,to=R)=>{const w=wide(g,s),v=wide(g,e);for(const k of [0,1]){const l0=k?0:-w,l1=k?w:0,m0=k?0:-v,m1=k?v:0,u0=k?.5:0,u1=k?1:.5;to.quad([l0,y,s],[l1,y,s],[m1,y,e],[m0,y,e],col);to.uv.push(u0,s/12,u1,s/12,u0,e/12,u1,s/12,u1,e/12,u0,e/12)}};
  warp();
  const cols=GRASS[K],us=[0,.95,2.4,5.4,10.4,18,28,42,58];
  for(let s=a;s<b;s+=2){const e=min(b,s+2),o=max(open(g,s),open(g,e));
    for(const side of [-1,1]){const over=g.sib&&side===-g.turn?1.35:1,m0=limit(side,s)*over,m1=limit(side,e)*over,w0=wide(g,s),w1=wide(g,e);if(m0<=w0+.02&&m1<=w1+.02)continue;
      for(let k=0;k<us.length-1;k++){const p=min(max(w0,m0),w0-.05+us[k]),q=min(max(w0,m0),w0-.05+us[k+1]),p1=min(max(w1,m1),w1-.05+us[k]),q1=min(max(w1,m1),w1-.05+us[k+1]);if(q-p<.01&&q1-p1<.01)break;
        B.quad([side*p,ground(g,side*p,s),s],[side*q,ground(g,side*q,s),s],[side*q1,ground(g,side*q1,e),e],[side*p1,ground(g,side*p1,e),e],cols[k<2?0:k<4?1:k<6?2:3],rnd(.88,1.1))}}
    if(o>0){const h=ground(g,0,s),h1=ground(g,0,e),w=wide(g,s);for(const k of [-1,0])B.quad([k*w,h,s],[(k+1)*w,h,s],[(k+1)*w,h1,e],[k*w,h1,e],K==='roofs'?0x6b5a4c:cols[1],rnd(.9,1.05))}}
  const bare=s=>open(g,s)>.35;
  for(let s=a;s<b;s++)if(!bare(s+.5))strip(s,min(b,s+1));
  const firm=s=>open(g,s)<.05;
  // --- things
  function edge(){for(const side of [-1,1])for(let i=0;i<(b-a)/1.15-.5;i++){const s=a+(i+.5)*1.15;if(bare(s)||abs(limit(side,s))<4.4)continue;stand(s);const x=side*(wide(g,s)+.11);
    if(K!=='slide')cutStone(B,ran,x,.025,0,.26,rnd(.12,.23),rnd(.66,.81),pick([0x6c6971,0x736363,0x625963,0x7d7873]),6,ran()<.28?0x83934a:null);shadow(x-side*.16,.017,0,.54,1,.5,.16);
    for(let j=0;j<(lite?1:3);j++){const cx=x-side*(.3+1.2*ran()**3),cz=ran()-.5,ph=TAU*ran(),z=.05+.09*ran(),tint=ran()<.32?0xef9b1c:0xcd3b16,pt=(t,l)=>[cx+z*l*cos(t),.023+z*l*.13,cz+z*l*sin(t)];for(let k=-1;k<=1;k++){const t=ph+k*1.5;B.tri(pt(t-.7,.4),pt(t,1.1),pt(t+.7,.4),tint)}}}}
  function rocks(n,near=1.1,far=6.2){for(let i=0;i<n;i++){const s=rnd(a,b),side=pick([-1,1]),u=side*(wide(g,s)+rnd(near,far)),w=rnd(.35,1.6);if(!fits(u,s,w)||!firm(s))continue;stand(s);cutStone(B,ran,u,ground(g,u,s)-.08,0,w,w*rnd(.55,1.2),w*rnd(.7,1.2),pick([0x5d5965,0x574d55,0x4c5359]),6,ran()<.7?0x697d3c:0x827775)}}
  function grass(n,pal=[0xa6ac47,0xc6b95a,0x627a3d,0x70833d,0x839846]){for(let i=0;i<n;i++){const s=rnd(a,b),side=pick([-1,1]),u=side*(wide(g,s)+rnd(.4,3.6));if(!fits(u,s,.4)||!firm(s))continue;stand(s);const y=ground(g,u,s),h=rnd(.15,.63),col=pick(pal);for(let j=-2;j<=2;j++){const w=rnd(.04,.12),dx=j*.083;B.tri([u+dx-w,y-.06,0],[u+dx+w,y-.06,0],[u+dx*2.2,y+h*rnd(.44,1),rnd(-.2,.2)],col,rnd(.83,1.17))}}}
  function bushes(n,pal=[0x75852e,0x718932,0x33543c,0x484e30,0x476737]){for(let i=0;i<n;i++){const s=rnd(a,b),side=pick([-1,1]),u=side*(wide(g,s)+rnd(.7,4)),w=rnd(.27,.92);if(!fits(u,s,w)||!firm(s))continue;stand(s);cutStone(B,ran,u,ground(g,u,s),0,w,w*.87,w*.83,pick(pal),6,ran()<.2?0xd97e26:0x879333)}}
  function pine(u,s,h,near,y0){
    if(!fits(u,s,h*.17))return;stand(s);const x=u,y=y0??ground(g,u,s),z=0,w=h*rnd(.125,.205),lean=h*rnd(-.074,.074),bend=h*rnd(-.029,.049),n=near?7:5;
    pole(B,[x,y-.5,z],[x+bend,y+h*.45,z],h*.023,h*.014,0x4b3132,n);pole(B,[x+bend,y+h*.45,z],[x+lean,y+h*.92,z],h*.014,.02,0x422b29,n);
    const base=pick([0x184842,0x15413d,0x174b49,0x284d3b,0x253f43,0x29523e,0x1a4749]),count=near?6:4;
    for(let k=0;k<count;k++){const t=k/count,oy=y+h*(.24+t*.65),ox=x+bend*(1-t)+lean*t,r=w*(1-t*.7),ph=ran()*TAU,tip=[ox+lean*.14,min(y+h,oy+h*(.26+.03*ran())),z],c=[];
      for(let i=0;i<n;i++){const q=ph+i*TAU/n,rr=r*rnd(.81,1.16);c.push([ox+rr*cos(q),oy+r*rnd(-.17,.18),z+rr*sin(q)])}
      for(let i=0;i<n;i++){const q=c[i],v=c[(i+1)%n],l=rnd(.67,1.4)*(.82+.68*t);if(near){const p=[(q[0]+v[0])*.5,oy+r*.28,(q[2]+v[2])*.5];B.tri(q,p,tip,base,l);B.tri(p,v,tip,base,l*1.2);if(i%2===0)B.tri(q,[ox,oy-r*.12,z],v,0x122f35,.81)}else B.tri(q,v,tip,base,l)}}}
  function maple(u,s,h,tone,y0){
    if(!fits(u,s,2.4))return;stand(s);const side=Math.sign(u),x=u,y=y0??ground(g,u,s),z=0,mid=[x+side*.25,y+h*.39,z],fork=[x-side*.32,y+h*.65,z-.23],road=wide(g,s);
    pole(B,[x,y-.3,z],mid,.27,.2,0x4b2e2b,7);pole(B,mid,fork,.2,.14,0x603637,7);const gold=tone==='gold'||tone===undefined&&ran()<.24,pink=tone==='pink';
    for(let i=0;i<6;i++){const th=i*2.399+id,sp=i===5?.55:h*rnd(.19,.38),cap=[x+sp*cos(th),y+h*(.52+i*.08)+.28,z+sp*sin(th)];if(side*cap[0]<road+.45)cap[0]=side*(road+.45);
      const stem=i<2?mid:fork,join=[stem[0]*.35+cap[0]*.65,stem[1]+(cap[1]-stem[1])*.37,stem[2]*.3+cap[2]*.7];pole(B,stem,join,.115,.086,0x512a2c,5);pole(B,join,cap,.09,.04,0x643c37,5);
      const col=pink?pick([0xd98aa6,0xe6a3b8,0xc97797]):gold?pick([0xe87819,0xdc6321,0xf39622]):pick([0xbc231b,0xd03114,0xaa201c,0xdf3f1b,0xed5b21]),light=pink?0xf9d2dc:gold?0xffba32:i<3?0xec5421:0xff7427;
      for(let j=0;j<3;j++){const w=h*rnd(.128,.24),yy=cap[1]+rnd(-.2,.33),zz=cap[2]+rnd(-1,1),lo=(road-.38+1.53*w)*clamp((7-yy)/2),xx=side*max(lo,side*(cap[0]+rnd(-.94,.94)));
        cutStone(B,ran,xx,yy,zz,w,w*rnd(.35,.54),w*.94,col,6,light);
        if(j!==1&&!lite)for(let k=0;k<6;k++){const q=TAU*(k+.25*ran())/6,px=xx+cos(q)*w*.88,pz=zz+sin(q)*w*.88,py=yy-.05-.16*ran(),dx=sin(q)*w*.27,dz=-cos(q)*w*.27,peak=[px,py+.31,pz];for(const t of [[px+dx,py+.13,pz+dz],[px-dx,py+.19,pz-dz]])B.tri(t,peak,[px+.19*cos(q),py-.3*ran(),pz+.19*sin(q)],col,.72+ran()*.45)}}}}
  function lamp(x,y,z,k=1,col=0xffcb65){const cy=(dy,r,t,h,c,b=B)=>cylinder(b,x,y+dy*k,z,r*k,t*k,h*k,c,10);cy(-.39,.2,.2,.07,black);cy(-.32,.204,.31,.11,0xff7731,L);cy(-.21,.31,.32,.4,col,L);cy(.19,.32,.2,.13,0xff8436,L);cy(.32,.22,.21,.08,black);
    for(const h of [-.2,0,.18])cy(h,.324,.324,.014,0xc84219,L);cy(-.63,.058,.03,.19,red);box(B,x,y+.385*k,z,.45*k,.04,.45*k,black);halo(x,y,z+k*.34,1.62*k,.75)}
  // tall things beside the road go into parts that melt away in front of the camera
  const thin=f=>(...a)=>{B=NB;L=NL;f(...a);B=B1;L=L1};
  const post=thin((side,s)=>{const u=side*(wide(g,s)+.56);if(!fits(u,s,.7)||!firm(s))return;stand(s);const y=ground(g,u,s),x=u,z=0;cylinder(B,x,y-.1,z,.34,.3,.41,0x565259);cylinder(B,x,y+.24,z,.136,.11,2.61,0x583232);box(B,x-side*.23,y+2.73,z,1.1,.13,.16,0xc33723);box(B,x,y+2.92,z,.34,.13,.32,black);cylinder(B,x,y+2.39,z,.135,.135,.11,gold);cylinder(B,x-side*.6,y+2.39,z,.024,.024,.34,black,5);lamp(x-side*.6,y+2.08,z,.83);shadow(x-side*.85,.022,z,.96,2.25,.36,0,0xdd6422)});
  const stoneLamp=thin((side,s)=>{const u=side*(wide(g,s)+rnd(.6,.9));if(!fits(u,s,.7)||!firm(s))return;stand(s);const x=u,y=ground(g,u,s),z=0,base=0x70646a,stone=0x938376;box(B,x,y+.085,z,.78,.25,.78,base);cylinder(B,x,y+.19,z,.34,.21,.18,stone,6);cylinder(B,x,y+.31,z,.17,.16,.68,base,6);cylinder(B,x,y+.91,z,.22,.4,.23,stone,6);box(B,x,y+1.14,z,.72,.12,.72,base);box(L,x,y+1.42,z,.53,.48,.53,0xffb840);for(const i of [-1,1])for(const j of [-1,1])box(B,x+i*.25,y+1.42,z+j*.25,.064,.55,.064,0x514c52);cylinder(B,x,y+1.63,z,.61,.61,.09,base,6);cylinder(B,x,y+1.72,z,.61,.12,.29,stone,6);cylinder(B,x,y+1.99,z,.14,.05,.21,base);halo(x,y+1.42,z+.28,1.2,.53)});
  // the great red gate that opens every stretch, and a plain one for the thousand gates
  const gate=thin((s,plain,lift=0)=>{stand(s);const x=0,z=0,w=wide(g,s)-3.6+(plain?.8:1.05),y0=lift;
    for(const q of [-1,1]){const A0=q*(3.99+w),B0=q*(3.68+w);if(plain){pole(B,[A0,y0-.3,z],[A0-q*.12,y0+5.2,z],.3,.26,red,7);pole(B,[A0,y0-.3,z],[A0-q*.03,y0+.8,z],.33,.32,black,7);cylinder(B,A0-q*.03,y0+.8,z,.34,.34,.08,gold,7);shadow(A0,.014,z,1.1,1.2,.45);continue}
      box(B,A0,y0+.17,z,1.12,.41,1.18,0x514453);box(B,A0,y0+.41,z,1.02,.11,1.08,0xa79b8b);pole(B,[A0,y0+.45,z],[B0,y0+6.56,z],.398,.34,red,12);pole(B,[A0,y0+.45,z],[A0-q*.05,y0+1.37,z],.425,.397,black,12);
      for(const [y,r,h,c] of [[.6,.436,.075,darkGold],[1.28,.427,.11,gold],[1.43,.41,.05,black],[4.58,.41,.085,darkGold],[5.24,.41,.068,gold],[5.89,.4,.09,darkGold],[6.05,.49,.21,black]])cylinder(B,A0-q*(y-.45)*.05,y0+y,z,r,r,h,c,12);
      cylinder(B,x+q*(2.94+w),y0+4.25,z+.21,.022,.023,.6,black);lamp(x+q*(2.94+w),y0+3.99,z+.21,.94);shadow(A0,.014,z,1.35,1.55,.52)}
    if(plain){box(B,0,y0+4.35,z,7.6+2*w,.24,.24,orange);box(B,0,y0+5.32,z,8.9+2*w,.3,.42,red);box(B,0,y0+5.55,z,9.3+2*w,.14,.56,black);return}
    const k=1+w/4.6;box(B,x,y0+4.97,z,9.42*k,.38,.45,orange);box(B,x,y0+5.15,z,9.73*k,.075,.55,red);box(B,x,y0+5.63,z,.62,.99,.5,red);box(B,x,y0+6.28,z,10.4*k,.43,.71,red);
    for(let i=-6;i<6;i++)for(const [h,d,ww,c] of [[6.37,.32,.84,orange],[6.56,.11,.94,gold],[6.73,.29,1.04,black]]){const r=u=>h+.5*Math.pow(u/5.82,4);span(B,[i*.97*k,y0+r(i*.97),z],[(i+1)*.97*k,y0+r((i+1)*.97),z],0,d,ww,c)}
    box(B,x,y0+5.65,z+.41,.93,1.25,.15,gold);box(B,x,y0+5.65,z+.51,.82,1.14,.08,0x2e2331);for(const [r,c,d] of [[.31,0xffca61,.58],[.228,0x6a2421,.59]])for(let q=0;q<8;q++){const v=t=>[x+r*cos(t),y0+5.66+r*sin(t),z+d];L.tri([x,y0+5.66,z+d],v(q*PI/4),v((q+1)*PI/4),c)}L.quad([x-.137,y0+5.66,z+.61],[x,y0+5.9,z+.61],[x+.137,y0+5.66,z+.61],[x,y0+5.42,z+.61],0xffcc5b);
    const h=u=>4.23+.45*(u/3.55)**2;for(let i=-8;i<8;i++){const p=i*.445,q=(i+1)*.445;span(B,[p*k,y0+h(p),z+.32],[q*k,y0+h(q),z+.32],0,.085,.08,0xc09745);if(i%3===0)for(let j=0;j<3;j++){const o=j%2?.07:-.03,y=y0+h(p)-j*.115;B.quad([p*k+o-.053,y,z+.33],[p*k+o+.053,y,z+.33],[p*k+.095-o,y-.151,z+.34],[p*k-.015-o,y-.151,z+.34],0xfff2c8)}}
    shadow(x,.014,z+1.22,6.9,1.34,.46,-.27)});
  // a hipped roof with lit walls: towers, tea houses and the town are made of it
  function hall(x,y,z,w,k,tiers,wall=0x7d3029,roof=0x214751){let ht=0;for(let l=0;l<tiers;l++){const ww=(w-.48*l),d=ww*.5;box(B,x,y+k*ht,z,(ww+1)*k,.22*k,(ww+1)*k,0x562a2c);box(B,x,y+k*(ht+.89),z,ww*k,1.72*k,ww*k,wall);box(L,x,y+k*(ht+.95),z,(ww+.03)*k,.85*k,(ww+.03)*k,l<2?0xfebd58:0xff9e37);
      for(let q=0;q<4;q++){const t=q*PI*.5;for(let j=-2;j<=2;j++){const p=(d*cos(t)+j*d*.49*sin(t))*k,o=(d*sin(t)-j*d*.49*cos(t))*k;box(B,x+p,y+k*(ht+.9),z+o,.14*k,1.72*k,.14*k,0xa73c25)}
        const pt=(f,r,h)=>[x+k*r*(cos(t)+f*sin(t)),y+k*(ht+h),z+k*r*(sin(t)-f*cos(t))];for(let j=-2;j<2;j++){const e=j/2,m=(j+1)/2,ev=v=>1.8+.54*v**4,top=v=>pt(v,d+1.15,ev(v)),ins=v=>pt(v,max(.36,d-1.15),3.08),low=v=>pt(v,d+1.15,ev(v)-.12);B.quad(top(e),top(m),ins(m),ins(e),j%2?roof:0x264c56);B.quad(top(e),top(m),low(m),low(e),gold);B.quad(low(e),low(m),pt(m,d-.2,1.49),pt(e,d-.2,1.49),0x48292c)}}
      box(B,x,y+k*(ht+3.08),z,max(.72,ww-2.3)*k,.21*k,max(.72,ww-2.3)*k,0x193e43);ht+=2.75}return ht}
  function pagoda(side,s,k,tiers){const u=13.4*side;if(!fits(u,s,4.6))return;stand(s);const y=ground(g,u,s);box(B,u,y+k*.38,0,6.6*k,3.2*k,6.6*k,0x413e48);box(B,u,y+k*2.04,0,6.75*k,.24*k,6.75*k,0x706068);const h=hall(u,y+2.5*k,0,4.6,k,tiers);cylinder(B,u,y+(h+2.6)*k,0,.19*k,.027*k,3.05*k,black);for(let q=0;q<6;q++)cylinder(B,u,y+k*(h+3+q*.31),0,(.55-.058*q)*k,.11*k,.24*k,gold)}
  function* bamboo(n){for(let i=0;i<n;i++){if(i%6===5)yield;const s=rnd(a,b),side=pick([-1,1]),u=side*(wide(g,s)+rnd(.7,1)+ran()**1.4*15);if(!fits(u,s,.4)||!firm(s))continue;stand(s);const y=ground(g,u,s),h=rnd(8,14),r=rnd(.07,.14),lean=rnd(-.9,.9)-side*.4,col=pick([0x6f9a3f,0x86ad4c,0x5b8a44,0x9bb556]),far=abs(u)>9;let p=[u,y-.2,0];const seg=far?2:4;
      for(let j=1;j<=seg;j++){const t=j/seg,q=[u+lean*t*t,y+h*t,.3*t*t];pole(B,p,q,r*(1.1-.5*(j-1)/seg),r*(1.1-.5*t),col,far?4:5);if(!far)cylinder(B,q[0],q[1]-.04,q[2],r*1.25*(1.1-.5*t),r*1.25*(1.1-.5*t),.06,0xc9d28a,5);p=q}
      for(let j=0;j<(far?7:13);j++){const t=rnd(.45,1.02),q=[u+lean*t*t,y+h*t,.3*t*t],w=rnd(0,TAU),l=rnd(.7,1.5),d=rnd(-.5,.15);B.tri([q[0]-.1*sin(w),q[1],q[2]+.1*cos(w)],[q[0]+l*cos(w),q[1]+d*l,q[2]+l*sin(w)],[q[0]+.6*l*cos(w+.35),q[1]+.12+d*l*.4,q[2]+.6*l*sin(w+.35)],pick([0x7fae42,0x5f9440,0xa0c055]),rnd(.8,1.2))}}}
  function statue(side,s){const u=side*(wide(g,s)+.95);if(!fits(u,s,.8)||!firm(s))return;stand(s);const y=ground(g,u,s),c=0x9a9288,x=u;box(B,x,y+.3,0,.9,.8,.9,0x6a6468);cylinder(B,x,y+.7,.05,.3,.2,.75,c,7);cylinder(B,x,y+1.4,.12,.24,.17,.36,c,7);for(const e of [-1,1])B.tri([x+e*.05,y+1.72,.1],[x+e*.23,y+1.72,.1],[x+e*.18,y+2.05,.08],0xb5ad9f);pole(B,[x,y+1.5,.25],[x,y+1.46,.45],.1,.04,c,5);box(B,x,y+1.33,.17,.46,.12,.4,0xc92f25);B.tri([x-.2,y+1.3,.36],[x+.2,y+1.3,.36],[x,y+.95,.36],0xd8392c);pole(B,[x,y+.8,-.2],[x+side*.3,y+1.5,-.42],.12,.05,c,5)}
  function* forest(n,far){for(let i=0;i<n;i++){if(i%3===2)yield;const s=a+(i+ran())*(b-a)/n,u=pick([-1,1])*rnd(7.4,19);if(firm(s))pine(u,s,rnd(7,16),i%3===0)}for(let i=0;i<far;i++){if(i%5===4)yield;const s=rnd(a,b);if(firm(s))pine(pick([-1,1])*rnd(21,56),s,rnd(10,22),false)}}
  const q=lite?.55:1,first=a<g.s0+1;
  yield;edge();yield;
  if(K!=='chase'&&first&&g.index>0)gate(g.s0+9);
  if(K==='chase')for(let s=Math.ceil(a/7)*7;s<b;s+=7)gate(s,(s-g.s0)%21>7);
  if(K==='shrine'||K==='chase'){
    (yield,rocks)(12*q);(yield,grass)(110*q);(yield,bushes)(20*q);for(const j of [-1,1]){post(j,a+4.8);stoneLamp(j,a+11);if(K==='shrine')stoneLamp(j,a+20.3);if(ran()<.5)post(j,a+16)}
    if(K==='shrine'&&!first&&ran()<.4)gate(a+13);const side=pick([-1,1]);if(ran()<.7)(yield,pagoda)(side,a+rnd(7,12),rnd(.8,1.05),ran()<.5?5:4);
    for(const j of [-1,1]){(yield,maple)(j*rnd(6.3,8.7),a+rnd(4,8),rnd(7.2,9.7));if(ran()<.75)(yield,maple)(j*rnd(7.3,10),a+rnd(15,21),rnd(7.1,10.5))}yield* forest(26*q,34*q)}
  if(K==='bamboo'){(yield,rocks)(8*q);(yield,grass)(90*q,[0x8fae4a,0xa8bf5a,0x5d8a43]);(yield,bushes)(8*q,[0x5d8a43,0x4b7a45,0x7a9a48]);yield* bamboo(100*q);for(const j of [-1,1]){statue(j,a+rnd(3,9));if(ran()<.6)stoneLamp(j,a+rnd(12,22))}for(let i=0;i<6;i++){const s=rnd(a,b),u=pick([-1,1])*rnd(5,12);if(fits(u,s,2)){stand(s);halo(u,ground(g,u,s)+1.2,0,rnd(3,5),.1,0xbfe6d8)}}}
  if(K==='slide'){(yield,rocks)(9*q,1.4,8);(yield,grass)(50*q,[0xd89a3c,0xb8682c,0xc6b95a]);(yield,bushes)(16*q,[0xa85a28,0xc26f2c,0x7a5a30]);for(let i=0;i<5;i++)(yield,maple)(pick([-1,1])*rnd(8.5,13),a+rnd(0,24),rnd(7,10.5),ran()<.5?'gold':undefined);yield* forest(30*q,34*q);for(const j of [-1,1])if(ran()<.7)post(j,a+rnd(4,20))}
  if(K==='bridge'){(yield,rocks)(10*q);(yield,grass)(50*q);for(const j of [-1,1])post(j,first?a+3:b-3);if(first||b>=stop(g)-2)yield* forest(20*q,10*q);
    // deck, ropes and lamps over the mist
    for(let s=a;s<b;s+=.62){if(!bare(s)||bare(s)&&!open(g,s))continue;stand(s);const col=pick([0x8c5a38,0x9a6841,0x7a4c33,0xa3724a]),off=rnd(-.03,.03);for(let l=-1;l<=1;l++){const h=g.gaps.find(x=>s>x.s-.1&&s<x.s+x.len-.1&&(!x.lanes||x.lanes.includes(l)));if(h)continue;box(B,l*2.36,-.09+off,0,2.38,.16,.55,col)}}
    warp();for(const e of [-1,1])for(let s=a;s<b;s+=2){if(!bare(s))continue;const t=x=>1.25-.35*sin(PI*((x-g.s0)%8)/8),e1=min(b,s+2);span(B,[e*3.75,t(s),s],[e*3.75,t(s+1.99),e1],0,.09,.09,0xd9b27a);span(B,[e*3.7,-.18,s],[e*3.7,-.18,e1],0,.2,.12,0x5a3a2c)}
    for(let s=Math.ceil((a-g.s0)/8)*8+g.s0;s<b;s+=8)if(bare(s))for(const e of [-1,1]){stand(s);cylinder(B,e*3.8,-1,0,.15,.12,3.3,0x6a3b30,7);cylinder(B,e*3.8,2.2,0,.17,.17,.1,gold,7);if(((s-g.s0)/8)%2===0)lamp(e*3.45,1.75,0,.62);else for(let j=0;j<3;j++)B.tri([e*3.8,2.2-j*.05,0],[e*3.8,1.85-j*.05,0],[e*(4.6+.2*j),2.1-.2*j,-.2],pick([0xd8392c,0xf5c04b,0x3f9c9a]))}
    // rock needles standing in the clouds
    for(let i=0;i<5;i++){const s=rnd(a,b),sd=pick([-1,1]),u=sd*rnd(13,46),r=rnd(2.2,5.5),top=rnd(-6,12);if(!bare(s)||!fits(u,s,r))continue;stand(s);let p=[u,-36,0];for(let j=1;j<=5;j++){const t=j/5,q=[u+rnd(-.6,.6),-36+(top+36)*t,rnd(-.6,.6)];pole(B,p,q,r*(1.5-.8*(t-.2)),r*(1.5-.8*t),pick([0x6d625f,0x7c6c64,0x5d575c]),7);p=q}cutStone(B,ran,p[0],top,p[2],r*.75,.8,r*.75,0x7c6c64,7,0x6f8240);const c=ran();if(c<.6)pine(u,s,rnd(4,8),true,top+.3);else (yield,maple)(u,s,rnd(4,5.5),undefined,top+.3)}
    for(let i=0;i<7;i++){const s=rnd(a,b),u=pick([-1,1])*rnd(8,34);if(bare(s)&&fits(u,s,3)){stand(s);halo(u,rnd(-15,-7),0,rnd(8,15),.17,0xd8c8d8)}}}
  if(K==='roofs'){
    const E=stop(g),run=[];let from=max(a,g.s0);const holes=g.gaps.filter(x=>!x.lanes);
    for(let s=a;s<b;s++)if(bare(s+.5)&&!holes.some(x=>s+.5>x.s&&s+.5<x.s+x.len)){warp();const e=min(b,s+1);strip(s,e,0,0xffffff,Q);for(const d of [-1,1]){const w=wide(g,s);B.quad([d*w,0,s],[d*(w+1.5),-.85,s],[d*(w+1.5),-.85,e],[d*w,0,e],s%2?0x35606a:0x2d545f);B.quad([d*(w+1.5),-.85,s],[d*(w+1.5),-1.02,s],[d*(w+1.5),-1.02,e],[d*(w+1.5),-.85,e],gold);B.quad([d*(w+.5),-.6,s],[d*(w+.5),-8.6,s],[d*(w+.5),-8.6,e],[d*(w+.5),-.6,e],s%4<1?0x4a2c2c:0x7d3a2c);if(s%4>=1&&s%4<3)L.quad([d*(w+.54),-1.9,s],[d*(w+.54),-3.2,s],[d*(w+.54),-3.2,e],[d*(w+.54),-1.9,e],0xffb950)}}
    for(const x of holes)for(const [s,d] of [[x.s,1],[x.s+x.len,-1]])if(s>=a&&s<b){stand(s);const w=wide(g,s);box(B,0,.06,d*.12,2*w+.3,.22,.26,gold);box(B,0,-4.4,d*.4,2*w+.8,8.4,.3,0x6b3429);for(let j=-1;j<=1;j++)box(L,j*2.2,-2.6,d*.4-.16*d,1.1,1.2,.06,0xffb245);box(B,0,.2,d*.14,.5,.36,.36,0xd8392c)}
    // the rest of the town
    for(const d of [-1,1])for(let s=a+3;s<b;s+=8.5){const u=d*rnd(12.5,14.5),y=open(g,s)>.9?-8.6:null;if(y===null||!fits(u,s,4.5))continue;stand(s);yield;hall(u,y,0,rnd(4,5),rnd(1,1.25),ran()<.35?3:ran()<.6?2:1,pick([0x7d3029,0x8a4a30,0x5f4038]));if(ran()<.8&&fits(d*25,s,5))(yield,hall)(d*rnd(23,27),y,rnd(-2,2),5,rnd(1.1,1.6),pick([1,2,2,3]),pick([0x7d3029,0x5f4038,0x6b5040]));if(ran()<.7&&fits(d*39,s,6))(yield,hall)(d*rnd(36,42),y,0,5.4,rnd(1.3,1.9),pick([1,2,3]))}
    for(let i=0;i<9;i++){const s=rnd(a,b),u=pick([-1,1])*rnd(6.4,9);if(bare(s)&&fits(u,s,.4)){stand(s);lamp(u,rnd(-7,-1.5),0,1,pick([0xffcb65,0xff9d5c]))}}
    // strings of paper lights over the roofs
    if(ran()<.9){const s=a+rnd(4,20);if(open(g,s)>.9&&!holes.some(x=>abs(x.s-s)<4)){stand(s);for(const d of [-1,1])cylinder(B,d*4.6,-1,0,.09,.07,5.6,0x583232,6);for(let i=-6;i<6;i++){const h=x=>3.7+.7*(x/6)**2;span(B,[i*.76,h(i),0],[(i+1)*.76,h(i+1),0],0,.035,.035,black);if(i%2===0)lamp(i*.76,h(i)-.32,0,.5,pick([0xffcb65,0xff8f6b,0xa7e0c8]))}}}
    if(first||b>=E-2){(yield,grass)(30*q);yield* forest(12*q,8*q)}}
  if(K==='river'){
    (yield,rocks)(12*q);(yield,grass)(70*q);(yield,bushes)(12*q);const w0=g.water[0],w1=g.water[1];if(first||b>w1){yield* forest(14*q,14*q);(yield,maple)(6.8*pick([-1,1]),first?a+5:b-6,9)}
    for(const st of g.stones)if(st.s>=a&&st.s<b)for(const l of st.lanes){stand(st.s);const x=l*2.1;cutStone(B,ran,x,-.42,0,1.18,.5,1.1,0x6d6a72,9,0x9aa07a);pole(B,[x,-.75,0],[x,.0,0],1.12,.94,0x77747c,9);const n=9;for(let i=0;i<n;i++){const t=i*TAU/n,v=(i+1)*TAU/n;B.tri([x,.03,0],[x+.95*cos(t),0,.95*sin(t)],[x+.95*cos(v),0,.95*sin(v)],i%3?0xd9cfb4:0xc9cba0)}halo(x,-.18,0,1.5,.16,0xbfe9ff)}
    for(let i=0;i<20*q;i++){const s=rnd(a,b),u=pick([-1,1])*rnd(5.2,10);if(open(g,s)<.5||!fits(u,s,1.6))continue;stand(s);const w=rnd(.4,1.7);cutStone(B,ran,u,-.5,0,w,w*rnd(.5,.9),w,pick([0x5d5965,0x67626c,0x4c5359]),7,0x74854a);if(ran()<.5)for(let j=0;j<6;j++)B.tri([u+j*.12-.3,-.3,.9],[u+j*.12-.24,-.3,.9],[u+j*.16-.4,rnd(.5,1.5),.8],0xa6ac47,rnd(.8,1.2))}
    for(let i=0;i<9;i++){const s=rnd(a,b),u=pick([-1,1])*rnd(4.6,7.4);if(open(g,s)<.9||!fits(u,s,1))continue;stand(s);for(let k=0;k<3;k++){const x=u+rnd(-.8,.8),z=rnd(-.8,.8),r=rnd(.3,.55);for(let j=1;j<8;j++)B.tri([x,-.27,z],[x+r*cos(j*.8),-.27,z+r*sin(j*.8)],[x+r*cos(j*.8+.8),-.27,z+r*sin(j*.8+.8)],0x4f8a4c,rnd(.85,1.15));if(k===0)for(let j=0;j<7;j++)B.tri([x,-.2,z],[x+.2*cos(j*.9),.02,z+.2*sin(j*.9)],[x+.2*cos(j*.9+.7),.02,z+.2*sin(j*.9+.7)],j%2?0xf7b7c8:0xffdbe2)}}
    for(let i=0;i<15*q;i++){const s=rnd(a,b),d=pick([-1,1]);if(open(g,s)<.5)continue;const u=d*rnd(14,22);ran()<.45?(yield,maple)(u,s,rnd(7,10)):pine(u,s,rnd(8,15),i%2===0)}for(let i=0;i<16*q;i++)pine(pick([-1,1])*rnd(24,56),rnd(a,b),rnd(10,20),false)}
  // a great shrine: two towers and a crowd of lights
  if(first&&g.index>0&&g.index%6===0){for(const e of [-1,1]){(yield,pagoda)(e,g.s0+17,1.15,5);for(let i=0;i<7;i++){const s=g.s0+2+i*3.2,u=e*(5+ran()*4);if(fits(u,s,.4)){stand(s);lamp(u,2.6+ran()*4.5,0,.8+ran()*.5,pick([0xffcb65,0xffe08a,0xff9d5c]))}}}}
  if(g.fork&&b>g.forkAt){for(let i=0;i<3;i++){for(const j of [-1,1])stoneLamp(j,max(a,g.forkAt)+i*9)}
    if(b>=g.s1-.5){stand(g.s1+1.5);const c=0xa39a8e;box(B,0,.3,0,1.3,.9,1.3,0x5f5a60);box(B,0,.8,0,1.1,.12,1.1,gold);cylinder(B,0,.85,.05,.4,.26,1,c,8);cylinder(B,0,1.8,.14,.32,.22,.46,c,8);for(const e of [-1,1])B.tri([e*.06,2.2,.1],[e*.3,2.2,.1],[e*.24,2.66,.08],0xc3bbab);pole(B,[0,1.95,.3],[0,1.9,.58],.13,.05,c,6);box(B,0,1.7,.2,.6,.14,.5,0xc92f25);
      for(const e of [-1,1]){lamp(e*.95,1.5,.2,.7);box(B,e*.95,.9,.2,.1,1.2,.1,0x583232)}}}
  if(b>=g.s1-1&&!g.fork&&!g.water)yield* forest(6*q,4*q);
  const out={O,parts:[]};for(const [p,m,lit] of [[B,'solids',1],[NB,'posts',1],[NL,'lit',0],[R,K==='bamboo'?'earth':K==='slide'?'leaves':'pavers',1],[Q,'tiles',1],[L,'paper',0],[A,'shadows',0],[G,'glows',0]])if(p.size){yield;out.parts.push([p.geometry(!!lit),m])}return out}

export function makeWorld(scene,{lite=false}={}){
  const common={vertexColors:true,side:T.DoubleSide},pave=pave0(),halo=haloTexture(),snow={value:0},wet={value:0};
  const road=map=>new T.MeshStandardMaterial({...common,map,bumpMap:map,bumpScale:.035,roughness:.87});
  const M={solids:new T.MeshLambertMaterial(common),pavers:road(pave),earth:road(paint('earth')),leaves:road(paint('leaves')),tiles:road(paint('tiles')),paper:new T.MeshBasicMaterial(common),posts:new T.MeshLambertMaterial(common),lit:new T.MeshBasicMaterial(common),
    shadows:new T.MeshBasicMaterial({...common,transparent:true,depthWrite:false,forceSinglePass:true}),glows:new T.MeshBasicMaterial({...common,transparent:true,depthWrite:false,blending:T.AdditiveBlending,map:halo,forceSinglePass:true,fog:false})};
  M.glows.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a *= 1.0 - smoothstep(21.0,82.0,1.0/max(gl_FragCoord.w,0.0001));\n#include <opaque_fragment>')};
  const frost=k=>s=>{s.uniforms.snow=snow;s.vertexShader='uniform float snow;\n'+s.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
    vColor.rgb=mix(vColor.rgb,vec3(.74,.82,.94),smoothstep(.42,.88,abs(normal.y))*${k}*snow);`)};M.solids.onBeforeCompile=frost('.87');
  const melt=s=>{s.fragmentShader=s.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
    float nearK=smoothstep(3.2,7.2,1./gl_FragCoord.w);if(nearK<fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))+.001)discard;`)};
  M.posts.onBeforeCompile=s=>{frost('.87')(s);melt(s)};M.lit.onBeforeCompile=melt;
  // water that runs with the road
  const W=new T.ShaderMaterial({transparent:true,fog:true,uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{time:{value:0},deep:{value:new T.Color()},shine:{value:new T.Color()}}]),vertexShader:'varying vec2 q;varying vec3 w;\n#include <fog_pars_vertex>\nvoid main(){q=uv;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;vec4 mvPosition=viewMatrix*p;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
    fragmentShader:`varying vec2 q;varying vec3 w;uniform float time;uniform vec3 deep,shine;
    #include <fog_pars_fragment>
    float h(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    void main(){vec2 p=vec2(q.x*1.1,q.y*.42+time*.9);float a=n(p+n(p*1.7-time*.3)*.9),b=n(p*2.6+vec2(time*.4,time*.8));vec3 v=normalize(cameraPosition-w);float f=pow(1.-max(v.y,0.),3.);
      vec3 c=mix(deep,shine,clamp(f*.75+a*.22,0.,1.));float l=smoothstep(.62,.7,a)*(1.-smoothstep(.7,.78,a));c+=l*.2*shine;c=mix(c,vec3(1.),smoothstep(.74,.84,b)*smoothstep(.55,.7,a)*.55);gl_FragColor=vec4(c,.93);
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`});
  function stream(g){const P=g.path,a=g.water[0]-7,b=g.water[1]+7,O=P.at(a),pos=[],uv=[],ix=[],us=[-19,-9,0,9,19];let r=0;for(let s=a;s<=b;s+=3,r++){const f=P.at(s);for(const u of us){pos.push(f.x+cos(f.h)*u-O.x,f.y-.34-O.y,f.z+sin(f.h)*u-O.z);uv.push(u,s)}}for(let i=0;i<r-1;i++)for(let j=0;j<4;j++){const k=i*5+j;ix.push(k,k+1,k+5,k+1,k+6,k+5)}const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(pos,3));q.setAttribute('uv',new T.Float32BufferAttribute(uv,2));q.setIndex(ix);W.side=T.DoubleSide;const m=new T.Mesh(q,W);m.position.set(O.x,O.y,O.z);m.frustumCulled=false;return m}
  // the far floor under everything, always in the haze
  const plain=new T.Mesh(new T.CircleGeometry(330,40).rotateX(-PI/2),new T.MeshLambertMaterial({color:0x2f4f4c}));plain.renderOrder=-50;scene.add(plain);
  const live=new Map();let built=0,floorY=null;
  const drop=k=>{const v=live.get(k);for(const m of v){scene.remove(m);m.geometry.dispose()}live.delete(k)};
  function build(g,i){const w=piece(g,g.s0+i*24,min(g.s1,g.s0+i*24+24),lite);let r;do r=w.next();while(!r.done);show(g,i,r.value)}
  let work=null;function some(g,i,ms){if(work?.g!==g||work.i!==i)work={g,i,w:piece(g,g.s0+i*24,min(g.s1,g.s0+i*24+24),lite)};const end=performance.now()+ms;let r;do r=work.w.next();while(!r.done&&performance.now()<end);if(r.done){work=null;show(g,i,r.value)}}
  function show(g,i,r){const v=[];for(const [geo,m] of r.parts){const q=new T.Mesh(geo,M[m]);q.position.set(r.O.x,r.O.y,r.O.z);if(m==='glows')q.renderOrder=2;if(m==='shadows')q.renderOrder=1;scene.add(q);v.push(q)}if(i===0&&g.water){const w=stream(g);scene.add(w);v.push(w)}live.set(g.key+':'+i,v);built++}
  let keys=0;const name=g=>g.key??=++keys;
  // all: build everything in sight at once (start of a run), else one piece a frame
  function update(run,time,look,all=false,far=150){
    const want=new Set(),list=[],see=(g,x=far)=>{name(g);const n=Math.ceil((g.s1-g.s0)/24);for(let i=0;i<n;i++){const a=g.s0+i*24;if(a+24<run.s-(g.water&&i===0?999:14)&&!(i===0&&g.water&&g.s1>run.s-14)||a>run.s+x)continue;want.add(g.key+':'+i);if(!live.has(g.key+':'+i))list.push([a,g,i])}};
    for(const g of run.segs)see(g);if(run.options){const [p,q]=run.options;p.sib=q.path;q.sib=p.path;see(p);see(q);run.passed=[p,q]}
    if(run.passed&&!run.options){const o=run.passed.find(x=>!run.segs.includes(x));if(o&&run.s<o.s0+38)see(o,60);else run.passed=null}
    for(const k of live.keys())if(!want.has(k))drop(k);
    list.sort((x,y)=>x[0]-y[0]);if(all)for(const [,g,i] of list)build(g,i);else if(list.length){const [a,g,i]=list[0],near=a-run.s<70;some(g,i,near?9:3.5)}
    const f=run.frame(run.s,{}),deep=k=>({bridge:30,roofs:9.4,river:2.6}[k]??3.5);let low=f.y-deep(run.at.kind);for(const d of [40,80,120,155]){const q=run.segs.find(x=>run.s+d<x.s1)??run.segs.at(-1);low=min(low,run.frame(run.s+d,{}).y-deep(q.kind))}
    floorY=all||floorY===null?low:floorY+(low-floorY)*.03;if(floorY>low+1.5&&!all)floorY=low+1.5;plain.position.set(f.x,floorY,f.z);plain.material.color.copy(look.floor);
    W.uniforms.time.value=time;W.uniforms.deep.value.copy(look.deep);W.uniforms.shine.value.copy(look.shine);W.uniforms.fogColor.value.copy(scene.fog.color);W.uniforms.fogDensity.value=scene.fog.density;snow.value=look.snow;
    M.glows.opacity=(.72+.3*look.night)*(1+.05*sin(time*3.4));for(const m of ['pavers','earth','leaves','tiles'])M[m].roughness=mix(.87,.34,look.wet)}
  return{update,get built(){return built},clear(){for(const k of [...live.keys()])drop(k)},materials:M,halo}
}
const pave0=pave;
