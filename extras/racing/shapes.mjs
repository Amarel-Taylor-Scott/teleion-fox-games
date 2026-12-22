// Shared shapes: flat-shaded pieces painted per corner, written into one buffer. From our Foxfire (2026).
import * as T from 'three';
const PI=Math.PI,TAU=2*PI,{sin,cos,abs,max,min,floor}=Math,clamp=(x,a=0,b=1)=>max(a,min(b,x));
export const red=0xc93818,orange=0xef5023,black=0x252439,gold=0xfdb957;
export const at0={x:0,y:0,z:0};let tf=p=>p;export const place=f=>tf=f??(p=>p);
const palette=new Map();
function pigment(hex){
  if(!palette.has(hex))palette.set(hex,new T.Color(hex));
  return palette.get(hex);
}
export function batch(rgba=false,uvs=false){
  const pos=[],color=[],uv=[];
  function vert(p,col,f=1,a=1){const q=tf(p);pos.push(q[0],q[1],q[2]);const c=pigment(col);color.push(c.r*f,c.g*f,c.b*f);if(rgba)color.push(a)}
  function tri(a,b,c,col,f=1){vert(a,col,f);vert(b,col,f);vert(c,col,f)}
  function quad(a,b,c,d,col,f=1){tri(a,b,d,col,f);tri(b,c,d,col,f)}
  function geometry(lit=true){
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(color,rgba?4:3));
    if(uvs)geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));if(lit)geo.computeVertexNormals();geo.computeBoundingSphere();return geo}
  return {vert,tri,quad,geometry,uv,arrays:()=>({pos,color,uv}),get size(){return pos.length}};
}
export function cutStone(B,o,x,y,z,w,h,d,col,sides=7,cap=null){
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
export function box(B,x,y,z,w,h,d,col){
  const p=(i,j,k)=>[x+i*w*.5,y+j*h*.5,z+k*d*.5];
  let a=p(-1,-1,-1),b=p(1,-1,-1),c=p(1,-1,1),t=p(-1,-1,1);
  let A=p(-1,1,-1),B1=p(1,1,-1),C=p(1,1,1),D=p(-1,1,1);
  B.quad(a,A,B1,b,col);B.quad(b,B1,C,c,col);B.quad(c,C,D,t,col);B.quad(t,D,A,a,col);
  B.quad(A,D,C,B1,col);B.quad(a,b,c,t,col,.7);
}
export function pole(B,p,q,w,r,col,n=6){
  let a=[],b=[];
  for(let i=0;i<n;i++){
    const t=(i+.5)*TAU/n,u=cos(t),v=sin(t);
    a.push([p[0]+u*w,p[1],p[2]+v*w]);b.push([q[0]+u*r,q[1],q[2]+v*r]);
  }
  for(let i=0;i<n;i++){let j=(i+1)%n;B.quad(a[i],b[i],b[j],a[j],col)}
}
export function cylinder(B,x,y,z,r0,r1,h,col,n=8){
  pole(B,[x,y,z],[x,y+h,z],r0,r1,col,n)
}
export function span(B,a,b,w,h,depth,col){
  const p=(v,i,j)=>[v[0],v[1]+i*h/2,v[2]+j*depth/2];
  for(const s of [-1,1]){
    B.quad(p(a,-1,s),p(b,-1,s),p(b,1,s),p(a,1,s),col);
    B.quad(p(a,s,-1),p(b,s,-1),p(b,s,1),p(a,s,1),col);
  }
}
export function haloTexture(){const cv=document.createElement('canvas');cv.width=cv.height=96;const c=cv.getContext('2d'),g=c.createRadialGradient(48,48,0,48,48,48);
  for(const [p,a] of [[0,.86],[.14,.6],[.34,.22],[.64,.07],[1,0]])g.addColorStop(p,'rgba(255,255,255,'+a+')');c.fillStyle=g;c.fillRect(0,0,96,96);return new T.CanvasTexture(cv)}
// a hull: rings [x, y, high, deep, color] joined from tail to nose
export function loft(B,rows,n=10){const p=(r,i)=>[r[0],r[1]+r[2]*sin(i*TAU/n),r[3]*cos(i*TAU/n)];for(let j=0;j<rows.length-1;j++)for(let i=0;i<n;i++){const c=rows[j][4],k=typeof c==='function'?c(i/n):c;B.quad(p(rows[j],i),p(rows[j],i+1),p(rows[j+1],i+1),p(rows[j+1],i),k,.93+.1*(i%2))}for(const [r,s] of [[rows[0],0],[rows.at(-1),1]])for(let i=0;i<n;i++){const c=typeof r[4]==='function'?r[4](i/n):r[4];B.tri([r[0],r[1],0],p(r,i),p(r,i+1),c)}}
export function pine(B,ran,x,y,z,h,near,frost=0){const rnd=(a,b)=>a+(b-a)*ran(),w=h*rnd(.13,.21),lean=h*rnd(-.06,.06),n=near?7:5,base=[0x184842,0x15413d,0x174b49,0x284d3b,0x253f43,0x29523e][floor(ran()*6)];pole(B,[x,y-.5,z],[x+lean,y+h*.8,z],h*.022,h*.01,0x4b3132,n);const count=near?5:4;
  for(let k=0;k<count;k++){const t=k/count,oy=y+h*(.22+t*.66),ox=x+lean*t,r=w*(1-t*.7),ph=ran()*TAU,tip=[ox+lean*.14,min(y+h,oy+h*.28),z],c=[];for(let i=0;i<n;i++){const q=ph+i*TAU/n,rr=r*rnd(.82,1.16);c.push([ox+rr*cos(q),oy+r*rnd(-.17,.18),z+rr*sin(q)])}for(let i=0;i<n;i++)B.tri(c[i],c[(i+1)%n],tip,frost&&ran()<frost?0xdfe9f4:base,rnd(.7,1.35)*(.82+.6*t))}}
export function maple(B,ran,x,y,z,h,pal=[0xbc231b,0xd03114,0xdf3f1b,0xed5b21,0xe87819]){const rnd=(a,b)=>a+(b-a)*ran(),top=[x+rnd(-.4,.4),y+h*.55,z];pole(B,[x,y-.4,z],top,h*.035,h*.022,0x4b2e2b,6);for(let i=0;i<6;i++){const th=i*2.399+x,s=i===5?0:h*rnd(.16,.32),cx=top[0]+s*cos(th),cy=y+h*(.55+i*.075),cz=z+s*sin(th),w=h*rnd(.16,.25);pole(B,top,[cx,cy,cz],h*.016,h*.01,0x643c37,4);cutStone(B,ran,cx,cy,cz,w,w*.5,w*.95,pal[floor(ran()*pal.length)],7,pal[floor(ran()*pal.length)])}}
export function hall(B,L,x,y,z,w,k,tiers,wall=0x7d3029,roof=0x214751){let ht=0;for(let l=0;l<tiers;l++){const ww=w-.48*l,d=ww*.5;box(B,x,y+k*ht,z,(ww+1)*k,.22*k,(ww+1)*k,0x562a2c);box(B,x,y+k*(ht+.89),z,ww*k,1.72*k,ww*k,wall);box(L,x,y+k*(ht+.95),z,(ww+.03)*k,.85*k,(ww+.03)*k,0xfebd58);
  for(let q=0;q<4;q++){const t=q*PI*.5;for(let j=-2;j<=2;j++){const p=(d*cos(t)+j*d*.49*sin(t))*k,o=(d*sin(t)-j*d*.49*cos(t))*k;box(B,x+p,y+k*(ht+.9),z+o,.14*k,1.72*k,.14*k,0x5a2c22)}const pt=(f,r,h)=>[x+k*r*(cos(t)+f*sin(t)),y+k*(ht+h),z+k*r*(sin(t)-f*cos(t))];for(let j=-2;j<2;j++){const e=j/2,m=(j+1)/2,ev=v=>1.8+.4*v**4,top=v=>pt(v,d+1,ev(v)),ins=v=>pt(v,max(.36,d-1.15),3.08);B.quad(top(e),top(m),ins(m),ins(e),roof,j%2?1:.88);B.quad(top(e),top(m),pt(m,d+1,ev(m)-.12),pt(e,d+1,ev(e)-.12),gold)}}
  box(B,x,y+k*(ht+3.08),z,max(.72,ww-2.3)*k,.21*k,max(.72,ww-2.3)*k,roof);ht+=2.75}return ht*k}
