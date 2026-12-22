// Draws a Blocks grid. One mesh for each chunk of 16 by 16 columns, with hidden faces left out, equal faces merged,
// soft corner shade (ambient occlusion) and lamp light baked into the vertices. All patterns are painted by the shader: no images.
//
//   const bv=new BlockView(view);      view: the View of the game (needs scene, time, burst, r)
//   bv.use(blocks)                     draw this grid (null: nothing)
//   bv.frame(dt)                       every frame, before view.frame. Rebuilds changed chunks, a few milliseconds at most
//   bv.ghost(list,ok)                  a see-through preview of [[cell,value],...]. ok false: red. null hides it
//   bv.outline(hit)                    a thin frame around the block that would be taken away. null hides it
//   bv.onPlace, bv.onBreak             (x,y,z,kind) called for each block that came or went, for sparks and sound
//   bv.picture(list,w,h)               a small picture of some blocks, as a data address, for buttons
import * as T from 'three';
import {Blocks,BLOCKS,LO,Y0,TALL,kindOf,turnOf,isOpen,spin,spot,cell} from './engine/blocks.mjs';
const LOOKS=['soil','turf','plank','log','stone','brick','thatch','glass','glow','leaves','snow','ice','cloth'],{min,max,floor,hypot,round}=Math;
const rgb=h=>{const c=new T.Color(h);return[c.r,c.g,c.b]},SHADE=[.5,.7,.86,1],GLOWS=5.5;
const PAINT=BLOCKS.map(b=>({side:rgb(b.color),top:rgb(b.top??b.color),look:LOOKS.indexOf(b.look),parts:b.cube?null:(b.parts??b.solid),open:b.openParts??b.openSolid??null})),COLOR=new Map(),colorOf=h=>{let c=COLOR.get(h);if(!c)COLOR.set(h,c=rgb(h));return c};
// The six sides: step to the neighbour, then the two directions of the face (u,v), picked so that u x v points out.
const SIDES=[{n:[1,0,0],a:0,u:2,v:1,f:0},{n:[-1,0,0],a:0,u:2,v:1,f:1},{n:[0,1,0],a:1,u:0,v:2,f:0},{n:[0,-1,0],a:1,u:0,v:2,f:1},{n:[0,0,1],a:2,u:0,v:1,f:1},{n:[0,0,-1],a:2,u:0,v:1,f:0}];

// ---- the mesher. Grows its own buffers and reuses them, so a rebuild makes little garbage.
class Pile{
  constructor(){this.n=0;this.grow(4096)}
  grow(k){const G=(A,z,old)=>{const a=new A(k*z);if(old)a.set(old);return a};this.p=G(Float32Array,3,this.p);this.m=G(Int8Array,4,this.m);this.c=G(Uint8Array,4,this.c);this.k=G(Uint8Array,4,this.k);this.cap=k}
  quad(P,N,C,look,s,l,flip){ // P: 12 numbers, s and l: shade and lamp light of the four corners
    if(this.n+6>this.cap)this.grow(this.cap*2);const O=flip?[1,2,3,1,3,0]:[0,1,2,0,2,3];
    for(const i of O){const j=this.n++;this.p[j*3]=P[i*3];this.p[j*3+1]=P[i*3+1];this.p[j*3+2]=P[i*3+2];this.m[j*4]=N[0]*127;this.m[j*4+1]=N[1]*127;this.m[j*4+2]=N[2]*127;const q=s[i]*255;this.c[j*4]=C[0]*q;this.c[j*4+1]=C[1]*q;this.c[j*4+2]=C[2]*q;this.c[j*4+3]=255;this.k[j*4]=look;this.k[j*4+1]=l[i]*255}
  }
  geometry(){const g=new T.BufferGeometry(),n=this.n,A=(k,a,z,norm)=>g.setAttribute(k,new T.BufferAttribute(a.slice(0,n*z),z,norm));A('position',this.p,3,false);A('normal',this.m,4,true);A('color',this.c,4,true);A('aBlock',this.k,4,false);g.computeBoundingSphere();return g}
}
const SOLID=new Pile(),CLEAR=new Pile(),MASK=new Int32Array(64*64),P12=new Float32Array(12),S4=[1,1,1,1],L4=[0,0,0,0];
// entries: iterable of [cell,value]. ox,oz: origin of the mesh. Returns nothing: the result is in SOLID and CLEAR.
export function mesh(B,entries,ox=0,oz=0,land=null){
  SOLID.n=CLEAR.n=0;const lamps=[];for(const s of B.special.values())if(s.b.glow&&s.x>ox-GLOWS&&s.x<ox+16+GLOWS&&s.z>oz-GLOWS&&s.z<oz+16+GLOWS)lamps.push(s);const close=[]; // the few lamps that can reach the block at hand
  const full=(x,y,z)=>{const v=B.get(x,y,z);return v!==0&&BLOCKS[(v&63)-1].opaque},planes=new Map();
  const light=(x,y,z,n)=>{let k=0;for(let i=0;i<close.length;i++){const s=close[i],dx=s.x-x,dy=s.y+.45-y,dz=s.z-z,e=dx*dx+dy*dy+dz*dz;if(e>GLOWS*GLOWS)continue;const d=Math.sqrt(e);const f=(dx*n[0]+dy*n[1]+dz*n[2])/(d||1);if(f<-.15)continue;const u=1-d/GLOWS;k=max(k,u*u*(.35+.65*max(0,f))*s.b.glow)}return min(7,round(k*7))};
  const at=[0,0,0],q=[0,0,0];
  const face=(x,y,z,v,i)=>{ // one side of a full cube goes into the mask of its plane
    const S=SIDES[i],n=S.n;at[0]=x+n[0];at[1]=y+n[1];at[2]=z+n[2];let ao=0,li=0;
    const near=(du,dv)=>{q[0]=at[0];q[1]=at[1];q[2]=at[2];q[S.u]+=du;q[S.v]+=dv;return full(q[0],q[1],q[2])?1:0};
    const l=near(-1,0),r=near(1,0),d=near(0,-1),u=near(0,1);
    if(l|r|d|u||near(-1,-1)|near(1,-1)|near(1,1)|near(-1,1)){const c=(a,b,k)=>a&&b?0:3-a-b-k;ao=c(l,d,near(-1,-1))|c(r,d,near(1,-1))<<2|c(r,u,near(1,1))<<4|c(l,u,near(-1,1))<<6}else ao=255;
    if(close.length)for(let k=0;k<4;k++){q[0]=x;q[1]=y;q[2]=z;if(n[S.a]>0)q[S.a]++;q[S.u]+=k===1||k===2?1:0;q[S.v]+=k>1?1:0;li|=light(q[0],q[1],q[2],n)<<k*3}
    const p=[x,y,z],key=i<<8|(p[S.a]-(S.a===1?Y0:S.a===0?ox:oz)+1);let L=planes.get(key);if(!L)planes.set(key,L=[]);
    L.push(p[S.u]-(S.u===0?ox:oz),p[S.v]-(S.v===1?Y0:oz),(v&63)|ao<<6|li<<14)};
  for(const [c,v] of entries){
    const x=(c&255)+LO,y=(c>>16)+Y0,z=(c>>8&255)+LO,b=BLOCKS[(v&63)-1];if(lamps.length){close.length=0;for(const s of lamps){const dx=s.x-x-.5,dy=s.y-y,dz=s.z-z-.5;if(dx*dx+dy*dy+dz*dz<40&&close.push(s)>5)break}}
    if(b.cube){const dull=b.look==='turf'&&full(x,y+1,z);for(let i=0;i<6;i++){const n=SIDES[i].n,w=B.get(x+n[0],y+n[1],z+n[2]);if(w&&(BLOCKS[(w&63)-1].opaque||(w&63)===(v&63)))continue;face(x,y,z,dull?1:v,i)}} // grass with something on it is only soil
    else shape(B,x,y,z,v,b,ox,oz,full,light,close.length);
    // a block that hangs just above the ground grows a foot, so no gap shows
    if(land&&(b.cube||b.solid[0][0]===0&&b.solid[0][3]===1&&b.solid[0][5]===1)&&!B.get(x,y-1,z)){const g=B.ground(x,z)[0];if(g<y&&g>y-.5)for(const i of [0,1,4,5]){const n=SIDES[i].n;if(!full(x+n[0],y-1,z+n[2]))face(x,y-1,z,v,i)}}
  }
  // merge equal neighbours in each plane. Faces whose corners differ only merge in the direction in which they stay the same.
  for(const [key,L] of planes){
    const S=SIDES[key>>8],plane=(key&255)-1+(S.a===1?Y0:0)+(S.n[S.a]>0?1:0),oV=S.v===1?Y0:0;let v0=64,v1=0;for(let i=0;i<L.length;i+=3){MASK[L[i+1]*64+L[i]]=L[i+2];v0=min(v0,L[i+1]);v1=max(v1,L[i+1])}
    for(let v=v0;v<=v1;v++)for(let u=0;u<16;u++){const m=MASK[v*64+u];if(!m)continue;const ao=m>>6&255,li=m>>14,A=k=>ao>>k*2&3,G=k=>li>>k*3&7;
      const flatU=A(0)===A(1)&&A(3)===A(2)&&G(0)===G(1)&&G(3)===G(2),flatV=A(0)===A(3)&&A(1)===A(2)&&G(0)===G(3)&&G(1)===G(2);let w=1,h=1;
      if(flatU)while(u+w<16&&MASK[v*64+u+w]===m)w++;if(flatV)grow:while(v+h<=v1){for(let k=0;k<w;k++)if(MASK[(v+h)*64+u+k]!==m)break grow;h++}
      for(let j=0;j<h;j++)for(let k=0;k<w;k++)MASK[(v+j)*64+u+k]=0;
      const n=m&63,K=PAINT[n-1],top=S.a===1;for(let k=0;k<4;k++){const j=S.f?k:3-k,cu=j===1||j===2?w:0,cv=j>1?h:0;P12[k*3+S.a]=plane;P12[k*3+S.u]=u+cu;P12[k*3+S.v]=v+oV+cv;S4[k]=SHADE[A(j)];L4[k]=G(j)/7}
      // the two triangles meet along the lighter diagonal, or the shade shows a crease
      (BLOCKS[n-1].clear?CLEAR:SOLID).quad(P12,S.n,top&&S.n[1]>0||BLOCKS[n-1].id==='log'&&top?K.top:K.side,K.look,S4,L4,S4[0]+S4[2]<S4[1]+S4[3])}}
}
const READY=new Map(),ORIGIN=[0,0,0];
function shape(B,x,y,z,v,b,ox,oz,full,light,lit){
  let list=READY.get(v);if(!list){const K=PAINT[(v&63)-1];list=(isOpen(v)&&K.open||K.parts).map(p=>{const q=spin(p,turnOf(v));q[6]=p[6]?colorOf(p[6]):K.side;q[7]=p[7]?LOOKS.indexOf(p[7]):K.look;return q});READY.set(v,list)}
  if(b.joins){const K=PAINT[(v&63)-1];list=[...list,...B.rails(x,y,z).map(p=>[...p,K.side,K.look])]}
  for(const p of list){const C=p[6],look=p[7];
    for(const S of SIDES){const up=S.n[S.a]>0,e=p[S.a+(up?3:0)];if(e===(up?1:0)&&full(x+S.n[0],y+S.n[1],z+S.n[2]))continue;if(S.a===1&&!up&&p[1]>0&&p[1]<.13)continue;
      const o=ORIGIN;o[0]=x-ox;o[1]=y;o[2]=z-oz;const l=lit?light(x+(p[0]+p[3])/2+S.n[0]*.3,y+(p[1]+p[4])/2,z+(p[2]+p[5])/2+S.n[2]*.3,S.n)/7:0;
      for(let k=0;k<4;k++){const j=S.f?k:3-k;P12[k*3+S.a]=o[S.a]+e;P12[k*3+S.u]=o[S.u]+p[S.u+(j===1||j===2?3:0)];P12[k*3+S.v]=o[S.v]+p[S.v+(j>1?3:0)];S4[k]=look===8?1:P12[k*3+1]-y<.06&&S.a!==1?.72:S.n[1]<0?.6:.97;L4[k]=l}
      SOLID.quad(P12,S.n,C,look,S4,L4,false)}}
}

// ---- the paint
const FRAG_HEAD=`varying vec3 vBp;varying vec3 vBn;varying vec2 vBk;uniform float uBT,uCut;uniform vec4 uGhost;
float bh(vec2 p){p=fract(p*vec2(.1031,.1130)+.17);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
float bn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(bh(i),bh(i+vec2(1,0)),f.x),mix(bh(i+vec2(0,1)),bh(i+1.),f.x),f.y);}
vec3 bBend=vec3(0.);float bGlow=0.;
`;
const FRAG_COLOR=`#include <color_fragment>
if(uCut>0.){float n=length(vViewPosition);if(fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))))>(n-uCut)/.7)discard;} // a hole for the camera in a small room
{ int k=int(vBk.x+.5);vec3 n=normalize(vBn),p=vBp;bool top=abs(n.y)>.5;vec2 q=top?p.xz:abs(n.x)>.5?p.zy:p.xy;vec2 f=fract(q),id=floor(q);
  vec3 cellId=floor(p-n*.02);float own=bh(cellId.xz+cellId.y*17.3),far=smoothstep(34.,10.,length(vViewPosition)),d=0.,li=0.;vec3 c=diffuseColor.rgb;
  float ex=min(f.x,1.-f.x),ey=min(f.y,1.-f.y),edge=smoothstep(.055,.0,min(ex,ey));vec2 bend=vec2(smoothstep(.09,.0,1.-f.x)-smoothstep(.09,.0,f.x),smoothstep(.09,.0,1.-f.y)-smoothstep(.09,.0,f.y));float bevel=.32;
  if(k==0||k==1){ d=bn(q*5.)*.5+bn(q*13.)*.35;vec2 g=floor(q*7.);li=step(.93,bh(g))*.25;
    if(k==1){ if(top&&n.y>0.){d=bn(q*3.)*.35+bn(q*vec2(17.,15.))*.45;li=step(.82,bh(floor(q*11.)))*.16;} else if(!top){float lip=.76+.11*bn(vec2(q.x*7.,id.y))+.05*sin(q.x*31.);if(f.y>lip){c=vec3(.235,.375,.055)*(dot(c,vec3(1.))/.68);d=bn(q*vec2(16.,9.))*.5;}else if(f.y>lip-.07)d=1.;} } }
  else if(k==2){ float r=q.y*3.,row=floor(r),fr=fract(r),off=bh(vec2(row,7.))*2.,x=(q.x+off)*.5;float seam=smoothstep(.09,.02,min(fr,1.-fr)),butt=smoothstep(.012,.004,abs(fract(x)-.5)*.999)*0.+smoothstep(.02,.006,min(fract(x),1.-fract(x)));
    d=bn(vec2(q.x*2.6+row*5.,q.y*30.))*.42+bh(vec2(row,floor(x)))*.34+max(seam,butt)*.95;edge*=.25;bevel=.06;bend.y=(fr-.5)*.5; }
  else if(k==3){ if(top){float r=length(f-.5)+.02*bn(q*6.);d=.28+.3*sin(r*52.)+bn(q*9.)*.2;if(max(abs(f.x-.5),abs(f.y-.5))>.42){c*=vec3(.42,.36,.33);d=.2;}}else{float s=bn(vec2(q.x*11.+1.5*bn(vec2(q.x*3.,q.y*1.3)),q.y*1.2));d=smoothstep(.62,.3,s)*.95+bn(q*vec2(22.,5.))*.25;bend.x=(s-.5)*1.6;edge=ex<.05?edge*.7:0.;} }
  else if(k==4){ vec2 g=q*vec2(2.,2.);float a=9.,b=9.;vec2 w=vec2(0.);for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){vec2 o=floor(g)+vec2(i,j);vec2 s=o+.5+.62*(vec2(bh(o),bh(o+41.))-.5);float e=length((g-s)*vec2(.86,1.12));if(e<a){b=a;a=e;w=o;}else if(e<b)b=e;}
    d=smoothstep(.13,.03,b-a)*.85+bh(w)*.38+bn(q*12.)*.2;li=smoothstep(.2,.5,b-a)*.06;bend+=(g-w-.5)*.35;edge*=.2;bevel=.2; }
  else if(k==5){ vec2 g=q*vec2(2.,4.);g.x+=mod(floor(g.y),2.)*.5;vec2 r=fract(g),e=min(r,1.-r)*vec2(.5,.25);float m=smoothstep(.028,.014,min(e.x,e.y));d=bh(floor(g)+3.)*.55+bn(q*15.)*.2;c=mix(c*(1.-.24*d),vec3(.60,.47,.36)*dot(c,vec3(.9)),m*.8);d=0.;bend=(r-.5)*.4;edge*=.12;bevel=.3; }
  else if(k==6){ float w=q.y*2.+.16*bn(vec2(q.x*6.,3.)),r=fract(w);d=bn(vec2(q.x*25.+floor(w)*3.,q.y*3.))*.75+smoothstep(.2,.0,r)*.55;li=smoothstep(.72,.98,r)*.14;edge*=.15;bevel=.1; }
  else if(k==7){ edge=smoothstep(.085,.06,min(ex,ey));float s=smoothstep(.05,.0,abs(fract((f.x+f.y)*.9+.1)-.5)-.04)*.35;c=mix(c,vec3(.80,.62,.40),edge);diffuseColor.a=max(edge*.95,.2+s);li=s;edge=0.;bevel=0.; }
  else if(k==8){ d=0.;li=.0;bGlow=1.+.12*sin(uBT*3.+own*40.);edge=0.;bevel=0.; }
  else if(k==9){ vec2 g=q*6.5+vec2(own*3.);float s=bn(g)*.6+bn(g*2.3)*.4;d=smoothstep(.66,.28,s)*1.15;li=smoothstep(.62,.8,s)*.26;bend+=(vec2(bn(g+3.),bn(g+9.))-.5)*2.2;edge*=.35;bevel=.3; }
  else if(k==10){ d=bn(q*2.2)*.2+bn(q*9.)*.1;li=step(.985,bh(floor(q*24.)))*.3;edge*=.3;bevel=.42; }
  else if(k==11){ float s=abs(bn(q*2.3)-.5);li=smoothstep(.03,.0,s)*.4+smoothstep(.05,.0,abs(fract((f.x-f.y)*.7)-.5))*.12;diffuseColor.a=.74;edge*=-.6; }
  else { d=(sin(q.x*70.)*sin(q.y*70.)*.5+.5)*.2+bn(q*7.)*.22;edge*=.0;bevel=.1; }
  c*=(.95+.1*own)*(1.-.26*d*mix(.6,1.,far))*(1.-.2*edge*far);c+=c*li*far;
  c*=vec3(1.+.035*(own-.5),1.,1.-.05*(own-.5));diffuseColor.rgb=c;
  bend*=bevel*far;bBend=top?vec3(bend.x,0.,bend.y):abs(n.x)>.5?vec3(0.,bend.y,bend.x):vec3(bend.x,bend.y,0.);
  if(uGhost.a>0.){diffuseColor.rgb=mix(diffuseColor.rgb,uGhost.rgb,.3);diffuseColor.a*=uGhost.a;}
}`;
function paint(view,clear,ghost){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:clear?.25:.92,transparent:clear||ghost,depthWrite:!clear});const G=m.userData.ghost={value:new T.Vector4(0,0,0,0)};
  m.customProgramCacheKey=()=>'blocks';
  m.onBeforeCompile=s=>{s.uniforms.uBT=view.time;s.uniforms.uGhost=G;s.uniforms.uCut=view.cutU??={value:0};
    s.vertexShader='attribute vec4 aBlock;varying vec3 vBp;varying vec3 vBn;varying vec2 vBk;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBp=(modelMatrix*vec4(position,1.)).xyz;vBn=normal;vBk=vec2(aBlock.x,aBlock.y/255.);');
    s.fragmentShader=FRAG_HEAD+s.fragmentShader.replace('#include <color_fragment>',FRAG_COLOR).replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(bBend,0.)).xyz);')
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*(vec3(1.,.62,.26)*vBk.y*1.15*(.96+.04*sin(uBT*5.))+bGlow*vec3(1.25,1.05,.8));')};
  return m
}

export class BlockView{
  constructor(view){
    this.view=view;this.root=new T.Group();this.cells=new Map();this.dirty=new Set();this.fresh=[];this.stats={last:0,worst:0,quads:0,chunks:0};
    this.solid=paint(view,false,false);this.clear=paint(view,true,false);this.ghostMat=[paint(view,false,true),paint(view,true,true)];
    this.onPlace=(x,y,z,b)=>view.burst?.(x+.5,y+.2,z+.5,b.color,5,1.4,7);this.onBreak=(x,y,z,b)=>{for(let i=0;i<3;i++)view.burst?.(x+.2+Math.random()*.6,y+.2+Math.random()*.6,z+.2+Math.random()*.6,i?b.color:b.top??b.mix,5,2.2,9)};
    this.hold=new T.Group();this.root.add(this.hold);const e=new T.EdgesGeometry(new T.BoxGeometry(1,1,1));this.frameBox=new T.Group();for(const [s,c,o] of [[1.012,0x2a1405,.85],[1.03,0xfff1d6,.95]]){const l=new T.LineSegments(e,new T.LineBasicMaterial({color:c,transparent:true,opacity:o,toneMapped:false}));l.scale.setScalar(s);this.frameBox.add(l)}this.frameBox.visible=false;this.root.add(this.frameBox);
    const hg=new T.BufferGeometry();hg.setAttribute('position',new T.Float32BufferAttribute([],3));this.halo=new T.Points(hg,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:view.time,h:this.high={value:800}},vertexShader:'attribute float s;varying vec4 k;uniform float t,h;void main(){vec4 m=modelViewMatrix*vec4(position,1.);k=vec4(1.,.68,.3,.42*(.9+.1*sin(t*4.+position.x*5.+position.z*3.)));gl_PointSize=min(420.,h*(2.1+s)/-m.z);m.z+=.5;gl_Position=projectionMatrix*m;}',fragmentShader:'varying vec4 k;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),2.6);gl_FragColor=vec4(k.rgb*a*k.a,a);}'}));this.halo.frustumCulled=false;this.root.add(this.halo)
  }
  use(B){
    if(B===this.B)return;this.stop?.();this.B=B;for(const k of this.cells.keys())this.drop(k);this.dirty.clear();this.fresh.length=0;this.ghost(null);this.outline(null);this.lamps=true;this.bare=new Set();this.thin=null;
    if(!B){this.stop=null;return}B.chunks.forEach((M,k)=>{if(M)this.dirty.add(k)});
    this.stop=B.listen((L,why)=>{for(const [c,a,b] of L){const x=c&255,z=c>>8&255;let r=1;if(a&&kindOf(a).glow||b&&kindOf(b).glow){r=6;this.lamps=true}for(let i=(x-r)>>4;i<=(x+r)>>4;i++)for(let j=(z-r)>>4;j<=(z+r)>>4;j++)if(i>=0&&j>=0&&i<16&&j<16)this.dirty.add(i|j<<4);if(why!=='load'&&why!=='use'&&(!a||!b)&&this.fresh.length<40)this.fresh.push([c,a,b])}})
  }
  drop(k){const G=this.cells.get(k);if(!G)return;for(const m of G){this.root.remove(m);m.geometry.dispose()}this.cells.delete(k)}
  build(k){
    const t0=performance.now(),ox=(k&15)*16+LO,oz=(k>>4)*16+LO,M=this.B.chunks[k];this.drop(k);if(M){mesh(this.B,M,ox,oz,this.B.land);const G=[];for(const [p,mat] of [[SOLID,this.solid],[CLEAR,this.clear]])if(p.n){const m=new T.Mesh(p.geometry(),mat);m.position.set(ox,0,oz);m.castShadow=mat===this.solid;m.receiveShadow=true;m.renderOrder=mat===this.clear?1:0;m.matrixAutoUpdate=false;m.updateMatrix();G.push(m);this.root.add(m)}this.cells.set(k,G)}
    const t=performance.now()-t0;this.stats.last=t;this.stats.worst=max(this.stats.worst,t);this.mow(k,M);return t
  }
  // grass does not grow through floors
  mow(k,M){
    const im=this.view.grass;if(!im)return;if(this.lawn!==im){this.lawn=im;this.bare=new Set();const at=this.at=new Map(),A=im.instanceMatrix.array;for(let i=0;i<im.count;i++){const c=cell(floor(A[i*16+12]),Y0,floor(A[i*16+14]));let L=at.get(c);if(!L)at.set(c,L=[]);L.push(i,A[i*16+5])}}
    const now=new Set();if(M)for(const c of M.keys()){const [x,y,z]=spot(c),g=this.B.land.height(x+.5,z+.5);if(y<g+1&&y+1>g-.2)now.add(cell(x,Y0,z))}
    let any=false;const A=im.instanceMatrix.array,put=(c,on)=>{const L=this.at.get(c);if(!L)return;any=true;for(let i=0;i<L.length;i+=2)A[L[i]*16+5]=on?L[i+1]:0};
    for(const c of now)if(!this.bare.has(c)){this.bare.add(c);put(c,false)}for(const c of this.bare)if(((c>>4&15)|(c>>12&15)<<4)===k&&!now.has(c)){this.bare.delete(c);put(c,true)}if(any)im.instanceMatrix.needsUpdate=true
  }
  frame(dt){
    if(this.root.parent!==this.view.scene){this.view.scene?.add(this.root);if(this.B)this.B.chunks.forEach((M,k)=>{if(M)this.dirty.add(k)})} // a new scene has new grass
    if(!this.B)return;if(this.view.cutU)this.view.cutU.value=this.view.cut??0;this.high.value=this.view.r.domElement.height*.9;let left=5;for(const k of this.dirty){this.dirty.delete(k);left-=this.build(k);if(left<=0)break}
    if(this.fresh.length){let n=0;for(const [c,a,b] of this.fresh){if(n++>12)break;const [x,y,z]=spot(c);if(b)this.onPlace?.(x,y,z,kindOf(b));else this.onBreak?.(x,y,z,kindOf(a))}this.fresh.length=0}
    if(this.lamps){this.lamps=false;const P=[],S=[];this.fires=[];for(const s of this.B.special.values())if(s.b.glow){P.push(s.x,s.y+.45,s.z);S.push(s.b.glow);if(s.b.id==='fire')this.fires.push(s)}const g=this.halo.geometry;g.dispose();this.halo.geometry=new T.BufferGeometry();this.halo.geometry.setAttribute('position',new T.Float32BufferAttribute(P,3));this.halo.geometry.setAttribute('s',new T.Float32BufferAttribute(S,1));this.halo.visible=P.length>0}
    this.puff=(this.puff??0)-dt;if(this.puff<0){this.puff=.16;const c=this.view.cam.position;for(const s of this.fires??[])if(hypot(s.x-c.x,s.z-c.z)<28)this.view.burst?.(s.x+(Math.random()-.5)*.3,s.y+.6,s.z+(Math.random()-.5)*.3,Math.random()<.5?'#ffb13c':'#ff7a2c',1,.7,-1.2)}
    const g=this.ghostMat;for(const m of g){const v=m.userData.ghost.value;if(v.w)v.w=.6+.1*Math.sin(this.view.time.value*5)}
  }
  ghost(list,ok=true){
    if(!list?.length){this.hold.visible=false;this.ghostKey=null;return}const key=list.length+':'+list[0]+':'+list.at(-1)+ok;this.hold.visible=true;if(key===this.ghostKey)return;this.ghostKey=key;
    for(const m of [...this.hold.children]){this.hold.remove(m);m.geometry.dispose()}const [x0,,z0]=spot(list[0][0]),B=new Blocks(null);B.edit(list.filter(l=>l[1]));
    // a preview may be wider than one chunk, so it is drawn in parts
    B.chunks.forEach((M,k)=>{if(!M)return;const ox=(k&15)*16+LO,oz=(k>>4)*16+LO;mesh(B,M,ox,oz);[SOLID,CLEAR].forEach((p,i)=>{if(!p.n)return;const m=new T.Mesh(p.geometry(),this.ghostMat[i]);m.position.set(ox,0,oz);m.scale.setScalar(1.0005);m.renderOrder=3;this.hold.add(m)})});
    for(const m of this.ghostMat)m.userData.ghost.value.set(...(ok?[.75,1,.72]:[1,.16,.08]),.65)
  }
  outline(h){const f=this.frameBox;f.visible=!!h;if(h)f.position.set(h.x+.5,h.y+.5,h.z+.5)}
  // Pictures for buttons, drawn once with the same paint
  picture(list,w=112,h=112){
    const r=this.view.r,B=new Blocks(null),s=this.studio??=(()=>{const s=new T.Scene(),l=new T.DirectionalLight(0xfff0d8,3.1),c=new T.OrthographicCamera(-1,1,1,-1,.1,400);l.position.set(2,5,3.4);s.add(l,new T.HemisphereLight(0xdfeaff,0xa08060,1.9));return{s,c}})();B.edit(list);
    const G=[],box=new T.Box3();B.chunks.forEach((M,k)=>{if(!M)return;const ox=(k&15)*16+LO,oz=(k>>4)*16+LO;mesh(B,M,ox,oz);[SOLID,CLEAR].forEach((p,i)=>{if(!p.n)return;const m=new T.Mesh(p.geometry(),i?this.clear:this.solid);m.position.set(ox,0,oz);m.updateMatrixWorld();m.geometry.computeBoundingBox();box.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld));G.push(m);s.s.add(m)})});
    const c=box.getCenter(new T.Vector3()),D=new T.Vector3(.72,.62,1).normalize();s.c.position.copy(c).addScaledVector(D,120);s.c.up.set(0,1,0);s.c.lookAt(c);s.c.updateMatrixWorld();let a=0,b=0;const q=new T.Vector3();for(let i=0;i<8;i++){q.set(i&1?box.min.x:box.max.x,i&2?box.min.y:box.max.y,i&4?box.min.z:box.max.z).applyMatrix4(s.c.matrixWorldInverse);a=max(a,Math.abs(q.x));b=max(b,Math.abs(q.y))}
    const k=max(a/w,b/h)*1.08;Object.assign(s.c,{left:-w*k,right:w*k,top:h*k,bottom:-h*k});s.c.updateProjectionMatrix();
    const W=w*2,H=h*2,t=new T.WebGLRenderTarget(W,H,{samples:4}),px=new Uint8Array(W*H*4),was=r.getRenderTarget(),col=new T.Color(),al=r.getClearAlpha();r.getClearColor(col);r.setRenderTarget(t);r.setClearColor(0,0);r.clear();r.render(s.s,s.c);r.readRenderTargetPixels(t,0,0,W,H,px);r.setRenderTarget(was);r.setClearColor(col,al);t.dispose();for(const m of G){s.s.remove(m);m.geometry.dispose()}
    const cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d'),I=g.createImageData(W,H),E=x=>{x/=255;return 255*(x<.0031308?x*12.92:1.055*x**(1/2.4)-.055)};
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=((H-1-y)*W+x)*4,j=(y*W+x)*4,A=px[i+3];I.data[j+3]=A;for(let n=0;n<3;n++)I.data[j+n]=E(px[i+n])}g.putImageData(I,0,0);return cv.toDataURL()
  }
}
