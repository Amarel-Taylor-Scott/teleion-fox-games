// Draws a run. It only reads the run, so the rules never depend on the picture.
import * as T from 'three';
import {makeWorld,batch,box,pole,cylinder,span,cutStone,haloTexture,wide} from './world.mjs';
import {makeFox} from './fox.mjs';
import {makeSky,makeLook} from './sky.mjs';
import {clamp,mix,rng,LANE} from './sim.mjs';
const {sin,cos,PI,min,max,abs,exp,floor}=Math,TAU=2*PI,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export const COATS=[
  {id:'amber',name:'Amber',cost:0,dye:null},
  {id:'snow',name:'Snow',cost:150,dye:{fb641a:'#e9eef5',d9470f:'#b9c8da',ff8327:'#f6f8fb',ffa43d:'#ffffff',fff1cf:'#ffffff',fffaea:'#ffffff',f6ce9e:'#dfe8f2','37212a':'#7f8fa6','221928':'#46536b',c54213:'#aabbd0'}},
  {id:'night',name:'Midnight',cost:300,dye:{fb641a:'#333a66',d9470f:'#20264a',ff8327:'#4a5590',ffa43d:'#8f9bdc',fff1cf:'#c9d2ff',fffaea:'#e6eaff',f6ce9e:'#8c98d0','37212a':'#1a1c33','221928':'#101122',c54213:'#262c55'}},
  {id:'silver',name:'Silver',cost:450,dye:{fb641a:'#6d7078',d9470f:'#484b54',ff8327:'#8d919a',ffa43d:'#c8ccd4',fff1cf:'#eceef2',fffaea:'#ffffff',f6ce9e:'#b9bdc6',c54213:'#565963'}},
  {id:'moss',name:'Moss',cost:600,dye:{fb641a:'#7d8f3a',d9470f:'#566a2a',ff8327:'#9fb04e',ffa43d:'#d2da7c',fff1cf:'#f5f0cf',fffaea:'#fffbe6',f6ce9e:'#cfc98f',c54213:'#4e6128'}},
  {id:'blossom',name:'Blossom',cost:900,dye:{fb641a:'#e98aa8',d9470f:'#c65f86',ff8327:'#f4a9c0',ffa43d:'#ffd3df',fff1cf:'#fff3f5',fffaea:'#ffffff',f6ce9e:'#f7c9d6','37212a':'#6b3a56','221928':'#472742',c54213:'#d0708f'}}];
export const FLAMES=[
  {id:'gold',name:'Gold fire',cost:0,a:'#ff9e28',b:'#fff2a6'},{id:'blue',name:'Blue fire',cost:120,a:'#2f9dff',b:'#d8f6ff'},{id:'jade',name:'Jade fire',cost:240,a:'#22c98a',b:'#e2ffd6'},{id:'rose',name:'Rose fire',cost:360,a:'#ff4f8b',b:'#ffe0ec'},{id:'aurora',name:'Aurora',cost:700,a:'#8a5cff',b:'#8dffe0'}];
export const POWER_COLORS={shield:'#4db8ff',magnet:'#4fe39a',glide:'#f4f7ff',double:'#c28bff'};
const bodyOf=c=>c.dye?{dye:Object.fromEntries(Object.entries(c.dye).map(([k,v])=>['#'+k,new T.Color(v).getHex()]))}:null;

// ---- the things on the road: a lit part and a glowing part each
const RED=0xb42a20,GOLD=0xffc55e,DARK=0x302338,TEAL=0x1d8f94,CREAM=0xfff5d8,PINK=0xff4d88;
function shapes(){
  const make=f=>{const B=batch(),L=batch();f(B,L);return{lit:B.size?B.geometry():null,glow:L.size?L.geometry(false):null}},o=rng(5);
  // one sign for each move: purple rune = go around, gold arrow up = jump, white arrow down = duck
  const rune=(L,y,z=.55)=>{const q=(r,c,d)=>L.quad([-r*.72,y,z+d],[0,y+r,z+d],[r*.72,y,z+d],[0,y-r,z+d],c);q(.33,PINK,0);q(.2,0x4b1030,.01);q(.1,0xffd0e2,.02)};
  const up=(L,y,z,k=1)=>{for(const e of [-1,1])L.quad([0,y+.17*k,z],[e*.42*k,y-.13*k,z],[e*.42*k,y-.26*k,z],[0,y+.04*k,z],0xfff3b0)},down=(L,y,z,k=1)=>{for(const e of [-1,1])L.quad([0,y-.17*k,z],[e*.4*k,y+.13*k,z],[e*.4*k,y+.26*k,z],[0,y-.04*k,z],0xffffff)};
  const crystal=(B,L,x,h,w,lean,c=0x44204a)=>{const n=6,mid=[],t=[x+lean,h,0];for(let i=0;i<n;i++){const a=i*TAU/n;mid.push([x+lean*.35+w*cos(a),h*.34,w*sin(a)])}for(let i=0;i<n;i++){const p=mid[i],q=mid[(i+1)%n];B.tri(p,q,t,c,.8+.5*(i%3)/2);B.tri([x,-.1,0],q,p,c,.6);span(L,p,t,0,.025,.025,PINK)}};
  return{
    thorn:make((B,L)=>{crystal(B,L,0,2.5,.46,0);crystal(B,L,-.45,1.5,.32,-.2);crystal(B,L,.45,1.6,.32,.2);rune(L,1.15)}),
    boulder:make((B,L)=>{cutStone(B,o,0,.55,0,1,1.35,.9,0x6a6068,8,0x8a7a5a);cutStone(B,o,.55,.2,.5,.45,.5,.4,0x5d5560,6);rune(L,1.05,.95)}),
    chimney:make((B,L)=>{box(B,0,.95,0,1.25,2,1.1,0x7c4538);for(const y of [.3,.8,1.3])box(B,0,y,0,1.29,.05,1.14,0x5b3029);box(B,0,2,0,1.55,.16,1.4,0x2b4a56);box(B,0,2.2,0,.7,.3,.6,DARK);rune(L,1.15,.62)}),
    crate:make((B,L)=>{box(B,0,.6,0,1.35,1.25,1,0x8c5a34);for(const y of [.05,1.15])box(B,0,y,0,1.42,.12,1.07,0x5a3724);box(B,-.1,1.55,0,.95,.75,.8,0xa56c3e);rune(L,.65,.6)}),
    ink:make((B,L)=>{const n=11;for(let i=0;i<n;i++){const a=i*TAU/n,b=(i+1)*TAU/n,r=i%2?1.02:.7,q=i%2?.7:1.02;B.tri([0,.5,0],[r*cos(a),.03,r*sin(a)],[q*cos(b),.03,q*sin(b)],0x241a3c,1+.3*(i%3));L.quad([r*cos(a),.05,r*sin(a)],[q*cos(b),.05,q*sin(b)],[1.09*q*cos(b),.03,1.09*q*sin(b)],[1.09*r*cos(a),.03,1.09*r*sin(a)],0xc65cff)}crystal(B,L,0,2.1,.36,.1,0x241a3c);crystal(B,L,-.35,1.2,.24,-.2,0x241a3c);rune(L,1,.45)}),
    rail:make((B,L)=>{box(B,0,.5,0,2.1,.5,.34,RED);for(const y of [.2,.79])box(L,0,y,0,2.12,.07,.4,GOLD);for(const x of [-.98,.98])box(B,x,.45,0,.16,.95,.46,DARK);up(L,.5,.2)}),
    log:make((B,L)=>{const n=9,p=(x,i,r=.44)=>[x,.42+r*sin(i*TAU/n),r*cos(i*TAU/n)];for(let i=0;i<n;i++)B.quad(p(-1.06,i),p(1.06,i),p(1.06,i+1),p(-1.06,i+1),i%2?0x7a4b30:0x8c5937);for(const x of [-.75,.75])for(let i=0;i<n;i++)L.quad(p(x-.09,i,.455),p(x+.09,i,.455),p(x+.09,i+1,.455),p(x-.09,i+1,.455),GOLD);up(L,.48,.48,.9)}),
    stalk:make((B,L)=>{for(const [y,z] of [[.3,0],[.62,.05]]){const n=7,p=(x,i,r=.16)=>[x,y+r*sin(i*TAU/n),z+r*cos(i*TAU/n)];for(let i=0;i<n;i++)B.quad(p(-1.06,i),p(1.06,i),p(1.06,i+1),p(-1.06,i+1),0x86b04a,.85+.3*(i%2));for(const x of [-.6,.6])for(let i=0;i<n;i++)L.quad(p(x-.05,i,.175),p(x+.05,i,.175),p(x+.05,i+1,.175),p(x-.05,i+1,.175),GOLD)}box(B,0,.47,.17,.95,.62,.05,RED);up(L,.47,.21,.8)}),
    cloth:make((B,L)=>{cylinderX(B,2.15,.075,0x5a3030);for(let i=0;i<4;i++){const x=-1.05+i*.53;B.quad([x+.02,2.15,0],[x+.5,2.15,0],[x+.5,1.04+.05*(i%2),.1],[x+.02,1.06,.1],TEAL,i%2?1:.86);L.quad([x+.02,1.14,.1],[x+.5,1.12,.1],[x+.5,1.04+.05*(i%2),.11],[x+.02,1.06,.11],0xdffcf2)}down(L,1.62,.12,1.1)}),
    canopy:make((B,L)=>{cylinderX(B,1.75,.17,0x86b04a);cylinderX(B,2.05,.13,0x6f9a3f);for(let i=0;i<3;i++){const x=-.98+i*.68;B.quad([x,1.7,.12],[x+.6,1.7,.12],[x+.6,1.02,.18],[x,1.02,.18],TEAL,i%2?1:.86);L.quad([x,1.1,.19],[x+.6,1.1,.19],[x+.6,1.02,.19],[x,1.02,.19],0xdffcf2)}down(L,1.42,.2,1)}),
    ramp:make((B,L)=>{B.quad([-1,0,1.6],[1,0,1.6],[1,.95,-1],[-1,.95,-1],0xa3683c);B.quad([-1,0,-1],[-1,.95,-1],[-1,.0,1.6],[-1,0,1.6],0x6b4028);B.quad([1,0,-1],[1,.95,-1],[1,0,1.6],[1,0,1.6],0x6b4028);for(let j=0;j<3;j++){const z=1-j*.75,h=x=>(1.6-x)/2.6*.95+.03;for(const e of [-1,1])L.quad([0,h(z-.3),z-.3],[e*.7,h(z+.1),z+.1],[e*.7,h(z+.3),z+.3],[0,h(z-.05),z-.05],j%2?0xffe27a:0xffb93c)}}),
    gate:make((B,L)=>{const n=14,p=(i,r,z)=>[r*cos(i*PI/n),r*1.6*sin(i*PI/n),z];for(let i=0;i<n;i++){B.quad(p(i,1.24,0),p(i+1,1.24,0),p(i+1,1.12,.1),p(i,1.12,.1),0x5a3a2c);L.quad(p(i,1.16,.12),p(i+1,1.16,.12),p(i+1,1.06,.12),p(i,1.06,.12),i%2?0xa8ffd8:0x62e8b0)}}),
    heart:make((B,L)=>{const n=20,h=t=>[.034*16*sin(t)**3,.034*(13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t))];for(let i=0;i<n;i++){const a=h(i*TAU/n),b=h((i+1)*TAU/n);for(const z of [.16,-.16])L.tri([0,.05,z],[a[0]*.8,a[1]*.8,z],[b[0]*.8,b[1]*.8,z],0xff7d8c);for(const z of [1,-1])L.quad([a[0]*.8,a[1]*.8,.16*z],[a[0],a[1],0],[b[0],b[1],0],[b[0]*.8,b[1]*.8,.16*z],0xff4560)}}),
    purse:make((B,L)=>{for(let i=0;i<8;i++){const a=i*TAU/8,b=a+TAU/8;L.tri([0,.5,0],[.34*cos(a),0,.34*sin(a)],[.34*cos(b),0,.34*sin(b)],i%2?0xffd45c:0xffb52e);L.tri([0,-.4,0],[.34*cos(a),0,.34*sin(a)],[.34*cos(b),0,.34*sin(b)],i%2?0xff9e2a:0xffc647)}box(B,0,.5,0,.24,.1,.24,RED)}),
    flame:make((B,L)=>{const n=8,R=[[-.32,.12],[-.12,.3],[.12,.26],[.36,.12],[.62,0]];for(let j=0;j<4;j++)for(let i=0;i<n;i++){const a=i*TAU/n,b=a+TAU/n,p=(q,t)=>[q[1]*cos(t)+.1*max(0,q[0]),q[0],q[1]*sin(t)];L.quad(p(R[j],a),p(R[j],b),p(R[j+1],b),p(R[j+1],a),0xffffff,(1.25-.2*j)*(i%2?1:.72))}}),
    core:make((B,L)=>{for(let i=0;i<4;i++){const a=i*TAU/4,b=a+TAU/4;for(const e of [1,-1])L.tri([0,.32*e,0],[.17*cos(a),0,.17*sin(a)],[.17*cos(b),0,.17*sin(b)],i%2?0xfffbad:0xffe98a)}}),
    ring:make((B,L)=>{const n=18;for(let i=0;i<n;i++){const p=(t,r)=>[r*cos(t*TAU/n),1.12*r*sin(t*TAU/n),0];L.quad(p(i,.31),p(i+1,.31),p(i+1,.255),p(i,.255),0xffbf31)}})};
  function cylinderX(B,y,r,c){const n=8,p=(x,i)=>[x,y+r*sin(i*TAU/n),r*cos(i*TAU/n)];for(let i=0;i<n;i++)B.quad(p(-1.06,i),p(1.06,i),p(1.06,i+1),p(-1.06,i+1),c,.85+.3*(i%2))}
}
const SKIN={dodge:{shrine:'thorn',bamboo:'thorn',bridge:'crate',roofs:'chimney',slide:'boulder',chase:'ink',river:'thorn'},jump:{slide:'log',bamboo:'stalk'},duck:{bamboo:'canopy'}};
const skinOf=(i,k)=>i.act==='power'?'flame':SKIN[i.act]?.[k]??({jump:'rail',duck:'cloth'}[i.act]??i.act);

function makeCrow(scene){
  const g=new T.Group(),mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),glow=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),K=0x1c1a30,add=(b,m,p=g)=>{const q=new T.Mesh(b.geometry(m===mat),m);p.add(q);return q},b=batch(),n=8,R=[[-1.3,.02,.3],[-1,.26,.3],[-.5,.44,.12],[.1,.5,0],[.7,.34,.06],[1.2,.14,.12]];
  for(let j=0;j<R.length-1;j++)for(let i=0;i<n;i++){const p=(q,t)=>[q[1]*cos(t*TAU/n),q[2]+q[1]*.9*sin(t*TAU/n),q[0]];b.quad(p(R[j],i),p(R[j],i+1),p(R[j+1],i+1),p(R[j+1],i),K,.8+.6*(i%2))}
  for(let i=-2;i<=2;i++)b.tri([i*.08,.12,1],[i*.34,.1,2.2],[i*.34+.22,.12,2.1],0x2a2748,1+.2*i);b.tri([-.1,.32,-1.2],[.1,.32,-1.2],[0,.2,-1.75],0xffb347);add(b,mat);
  const wings=[-1,1].map(e=>{const w=new T.Group(),q=batch();for(let i=0;i<6;i++){const x=e*(.4+i*.42);q.quad([e*.2,0,-.35],[x+e*.5,.05,-.5+i*.1],[x+e*.36,0,.75-i*.03],[x-e*.1,0,.7],i%2?0x25223f:0x34305a)}q.tri([e*.2,0,-.4],[e*2.9,.05,-.1],[e*.2,0,.6],0x1c1a30);w.position.y=.35;g.add(w);add(q,mat,w);return w});
  const l=batch();cylinder(l,0,-1.5,0,.24,.3,.5,0xffcb65);cylinder(l,0,-1.02,0,.3,.12,.16,0xff7731);for(const e of [-1,1])box(l,e*.2,.42,-1.02,.09,.12,.12,0xff5a7a);add(l,glow);const c=batch();cylinder(c,0,-.9,0,.02,.02,.7,0x5a3a2c,4);add(c,mat);const h=new T.Sprite(new T.SpriteMaterial({map:haloTexture(),color:0xffa040,blending:T.AdditiveBlending,depthWrite:false,fog:false}));h.scale.setScalar(4);h.position.y=-1.3;g.add(h);g.scale.setScalar(1.45);g.visible=false;scene.add(g);
  return{g,wings}}

export function makeView(canvas,{lite=false,calm=false}={}){
  const r=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'}),scene=new T.Scene(),cam=new T.PerspectiveCamera(58,1,.08,420);scene.fog=new T.FogExp2(0xf2ab82,.0125);
  const sky=makeSky(scene),look=makeLook(),world=makeWorld(scene,{lite}),tex=world.halo,key=new T.DirectionalLight(0xffffff,2),hemi=new T.HemisphereLight(0xffffff,0x888888,1.5),rim=new T.DirectionalLight(0xffe8d2,.55),lantern=new T.PointLight(0xffa040,0,9,1.6);
  scene.add(key,key.target,hemi,rim,rim.target,lantern);let fox,flame=FLAMES[0],W=0,H=0,now=look({at:{index:0,s0:0,s1:1,kind:'shrine',look:0},s:0},1,true);
  const dress=(coat,fire)=>{if(fox)scene.remove(fox.root);fox=makeFox(bodyOf(COATS.find(c=>c.id===coat)??COATS[0]));scene.add(fox.root);flame=FLAMES.find(f=>f.id===fire)??FLAMES[0]};dress('amber','gold');
  const sprite=(c,s,o=1)=>{const m=new T.Sprite(new T.SpriteMaterial({color:c,map:tex,blending:T.AdditiveBlending,depthWrite:false,opacity:o,fog:false}));m.scale.setScalar(s);scene.add(m);return m};
  const shade=new T.Mesh(new T.PlaneGeometry(2.2,3.3).rotateX(-PI/2),new T.MeshBasicMaterial({color:0x160d16,map:tex,transparent:true,opacity:.9,depthWrite:false}));shade.renderOrder=1;scene.add(shade);
  const aura=sprite(0xff9e28,3.8,.6),spirits=Object.entries(POWER_COLORS).map(([k,c])=>[k,sprite(c,.9,.95)]);
  const bubble=new T.Mesh(new T.SphereGeometry(1.25,20,14),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{c:{value:new T.Color('#4db8ff')}},vertexShader:'varying float f;void main(){vec4 p=modelViewMatrix*vec4(position,1.);f=1.-abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));gl_Position=projectionMatrix*p;}',fragmentShader:'varying float f;uniform vec3 c;void main(){gl_FragColor=vec4(c,pow(f,2.5)*.85);}'}));scene.add(bubble);
  // foxfire: a coat of flames that streams back from the fox
  const blaze=new T.Group(),blazeM=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{t:{value:0},k:{value:0},a:{value:new T.Color()},b:{value:new T.Color()}},vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 q;uniform float t,k;uniform vec3 a,b;float h(vec2 p){vec3 x=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));x+=dot(x,x.yzx+33.33);return fract((x.x+x.y)*x.z);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    void main(){float x=q.x,y=abs(q.y-.5)*2.;float w=(1.-x)*(.55+.45*smoothstep(0.,.18,x))+.05;float e=n(vec2(x*5.-t*7.,q.y*6.))*.55+n(vec2(x*11.-t*12.,q.y*13.))*.3;float f=smoothstep(0.,.5,w*1.15-y*.8-e*.62*(.35+x));vec3 c=mix(a,b,smoothstep(.45,1.,f)*(1.-x));gl_FragColor=vec4(c,f*k*smoothstep(0.,.07,x));}`});
  for(const z of [0,PI/2,PI/4,-PI/4]){const m=new T.Mesh(new T.PlaneGeometry(4.6,1.9).translate(1.35,0,0).rotateX(z).rotateY(-PI/2),blazeM);blaze.add(m)}scene.add(blaze);
  // items
  const lit=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),bright=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),parts={},cap={core:90,ring:90},G=shapes();
  for(const k in G){const n=cap[k]??40;parts[k]=[G[k].lit&&new T.InstancedMesh(G[k].lit,lit,n),G[k].glow&&new T.InstancedMesh(G[k].glow,bright,n)].filter(Boolean);parts[k].n=n;for(const m of parts[k]){m.frustumCulled=false;m.count=0;if(k==='flame')m.setColorAt(0,new T.Color(1,1,1));scene.add(m)}}
  const dots=(n,size,op=1,blend=T.AdditiveBlending)=>{const g=new T.BufferGeometry(),p=new Float32Array(n*3),c=new Float32Array(n*3);g.setAttribute('position',new T.BufferAttribute(p,3).setUsage(T.DynamicDrawUsage));g.setAttribute('color',new T.BufferAttribute(c,3).setUsage(T.DynamicDrawUsage));const m=new T.Points(g,new T.PointsMaterial({map:tex,size,transparent:true,opacity:op,vertexColors:true,blending:blend,depthWrite:false,fog:false}));m.frustumCulled=false;scene.add(m);return{m,p,c,g,n}};
  const glows=dots(110,1.7,.85),sparks=dots(340,.42),motes=dots(lite?90:200,.17,.9);let pool=[];
  const crow=makeCrow(scene);
  // leaves, rain, snow
  const leafShape=new T.Shape();[[0,-.54],[-.05,-.14],[-.42,-.16],[-.25,-.05],[-.55,.2],[-.22,.14],[-.31,.43],[-.1,.23],[0,.62],[.1,.23],[.31,.43],[.22,.14],[.55,.2],[.25,-.05],[.42,-.16],[.04,-.14]].forEach(([x,y],i)=>i?leafShape.lineTo(x,y):leafShape.moveTo(x,y));
  const NL=lite?70:150,leaves=new T.InstancedMesh(new T.ShapeGeometry(leafShape),new T.MeshBasicMaterial({side:T.DoubleSide}),NL),rnd=rng(773),seeds=Array.from({length:420},()=>[rnd(),rnd(),rnd(),rnd(),rnd()]);leaves.frustumCulled=false;scene.add(leaves);{const c=new T.Color(),p=[0xfba238,0xffd45b,0xff6325,0xef5424,0xc5381f];for(let i=0;i<NL;i++)leaves.setColorAt(i,c.set(p[i%5]))}
  const NR=lite?160:380,rainG=new T.BufferGeometry(),rainP=new Float32Array(NR*6);rainG.setAttribute('position',new T.BufferAttribute(rainP,3).setUsage(T.DynamicDrawUsage));const rain=new T.LineSegments(rainG,new T.LineBasicMaterial({color:0xcfe4f5,transparent:true,opacity:.4,fog:false}));rain.frustumCulled=false;scene.add(rain);
  const NG=44,gustG=new T.BufferGeometry(),gustP=new Float32Array(NG*6);gustG.setAttribute('position',new T.BufferAttribute(gustP,3).setUsage(T.DynamicDrawUsage));const gust=new T.LineSegments(gustG,new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.75,fog:false}));gust.frustumCulled=false;scene.add(gust);
  const M=new T.Matrix4(),Qt=new T.Quaternion(),E=new T.Euler(0,0,0,'YXZ'),P=V(),Sc=V(1,1,1),f={},f2={},col=new T.Color();
  const place=(o,u,y,q=f)=>o.set(q.x+cos(q.h)*u,q.y+y,q.z+sin(q.h)*u);
  let camY=null,shake=0,ride=0;
  function items(run,t){
    const n={};for(const k in parts)n[k]=0;let gl=0;const crowS=run.s+mix(30,13,run.catch),show=(g,from,path)=>{
      for(let i=from;i<g.items.length;i++){const it=g.items[i],d=it.s-run.s;if(d<-4)continue;if(d>105)break;if(it.got||it.gone)continue;const k=it.act==='light'?'core':skinOf(it,g.kind);let y=0,rx=0,ry=0,rz=0,s=clamp((105-d)*.07,.01,1)*(d<-.6?clamp(1+(d+.6)/(it.act==='dodge'||it.act==='jump'||it.act==='duck'?2:1.2),.01,1):1),u=it.lane*LANE,ss=it.s;
        if(k==='ink'){if(it.s>crowS)continue;const a=clamp((crowS-it.s)/6);y=4.5*(1-a)*(1-a);s=.35+.65*a}
        if(it.act==='light'){y=it.y+.09*sin(t*4+it.s);ry=t*3+it.s;const near=run.magnet>0||run.boost>0,a=near&&g===run.at?clamp(1-d/7)**2:0;u=mix(u,run.u,a);y=mix(y,run.y+.7,a);ss=mix(ss,run.s,a*.5)}
        else if(['flame','heart','purse'].includes(k)){y=1.05+.14*sin(t*3+it.s);ry=k==='heart'?.5*sin(t*2):t*2;s*=1.35}
        path.at(ss,f);
        if(k==='stalk'||k==='canopy'){const a=clamp((d/run.speed-1.45)/1.2);if(a>0&&run.at===g){rz=-1.35*a*a*(it.row%2?1:-1);const e=it.row%2?-3.9:3.9,o=u-e;u=e+o*cos(rz);y+=o*sin(rz)}}
        place(P,u,y);E.set(rx,-f.h+ry,rz);Qt.setFromEuler(E);Sc.setScalar(s);M.compose(P,Qt,Sc);const L=parts[k];if(n[k]>=L.n)continue;const q=n[k]++;for(const m of L)m.setMatrixAt(q,M);
        if(k==='flame'){col.set(POWER_COLORS[it.kind]);for(const m of L)m.setColorAt(q,col)}
        if(k==='core'&&n.ring<parts.ring.n){E.set(0,-f.h+.44*sin(t*2+it.s),0);Qt.setFromEuler(E);M.compose(P,Qt,Sc);parts.ring[0].setMatrixAt(n.ring++,M)}
        if((it.act==='light'||k==='flame'||k==='heart'||k==='purse')&&gl<glows.n&&d>-.4){glows.p.set([P.x,P.y,P.z],gl*3);col.set(k==='flame'?POWER_COLORS[it.kind]:k==='heart'?'#ff4560':'#ff7e21').multiplyScalar(clamp((95-d)/40)*(k==='core'?.8:1));glows.c.set([col.r,col.g,col.b],gl*3);gl++}}};
    let first=true;for(const g of run.segs){if(g.s1<run.s-8||g.s0>run.s+105)continue;show(g,g===run.at?max(0,run.cursor-8):0,g.path)}if(run.options)for(const g of run.options)if(g.s0<run.s+105)show(g,0,g.path);
    for(const k in parts)for(const m of parts[k]){m.count=n[k];if(n[k]){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}}
    for(let i=gl;i<glows.last;i++)glows.p[i*3+1]=-999;glows.last=gl;glows.g.setDrawRange(0,gl);glows.g.attributes.position.needsUpdate=glows.g.attributes.color.needsUpdate=true;
    // the crow
    const on=run.at.kind==='chase'&&!run.end&&run.s<run.at.s1-10;crow.g.visible=on||crow.away>0;if(on){crow.away=run.caught?(crow.away??1)-.012:1;const up=run.caught?(1-crow.away)*26:0;run.frame(crowS,f);place(crow.g.position,1.9*sin(t*1.7),3.15+.3*sin(t*3)+up);crow.g.rotation.set(.62+.1*sin(t*2.3),-f.h,.16*cos(t*1.7),'YXZ');const flap=.25+.6*sin(t*9);crow.wings[0].rotation.z=-flap;crow.wings[1].rotation.z=flap;if(crow.away<=0)crow.g.visible=false}else crow.away=0}
  function burst(n,u,y,s,run,c,speed=4,life=.6,forward=0){run.frame(s,f);place(P,u,y);for(let i=0;i<n;i++){const a=Math.random()*TAU,b=Math.random()*2-1;pool.push({x:P.x,y:P.y,z:P.z,vx:cos(a)*speed*(.3+Math.random())+sin(f.h)*forward,vy:(1+b)*speed*.6,vz:sin(a)*speed*(.3+Math.random())-cos(f.h)*forward,t:0,l:life*(.6+Math.random()*.7),c:new T.Color(Array.isArray(c)?c[i%c.length]:c)})}if(pool.length>340)pool.splice(0,pool.length-340)}
  function react(events,run){const v=run.speed;for(const e of events){const k=e.kind;
    if(k==='light')burst(3,e.u,e.y,e.s,run,['#ffffbc','#ffbe34'],2,.4,v*.8);if(k==='land')burst(5,e.u,.05,e.s,run,'#d9b48a',1.6,.35,v*.5);if(k==='hop')burst(4,e.u,0,e.s,run,'#cfeeff',1.8,.35,v*.4);
    if(k==='hurt'){burst(24,e.u,.7,e.s,run,['#ff525a','#ffc36a'],5,.6,v*.4);if(!calm)shake=.35}if(k==='fall')burst(26,e.u,.1,e.s,run,run.at.kind==='river'?['#d6f3ff','#8fd0ee']:'#e8dccb',4,.7,v*.5);if(k==='flare')burst(50,e.u,.8,e.s,run,[flame.a,flame.b],6,.8,v);if(k==='smash')burst(26,e.u,.8,e.s,run,[flame.a,flame.b,'#ff4d88'],7,.6,v*.7);if(k==='gift'||k==='gate')burst(22,e.u,1,e.s,run,['#ffffff','#a8ffd8','#ffe27a'],4,.6,v*.8);if(k==='shrine'||k==='caught')burst(90,0,3,e.s+9,run,['#ffd45c','#ff8a4a','#fff6cf'],8,1.4,v);if(k==='shield')burst(30,e.u,.8,e.s,run,'#7fd0ff',5,.6,v*.6);if(k==='jump'&&run.boost<=0)burst(4,e.u,.05,e.s,run,'#d9b48a',1.5,.3,v*.3)}}
  function weather(run,t,dt,s,home){
    const a=min(1,1-now.rain),kinds=run.at.kind,many=kinds==='bamboo'?.35:kinds==='bridge'?.3:1;for(let i=0;i<NL;i++){const [x,y,z,d,e]=seeds[i],q=((z*50-s*.99+15000+t*.49)%50)-3.2;run.frame(max(0,s+q),f);const k=(.078+.19*d)*clamp((q+3)*.65)*(i/NL<many*(1-.8*now.rain)*(1-now.flakes)?1:0);place(P,x*18-9+sin(t*1.05+e*9)*1.2,(y*10+2000-t*(.33+d*.54))%10);E.set(t*1.13+e*4,t*1.65+d*7,e+t*.8);Qt.setFromEuler(E);Sc.setScalar(k);M.compose(P,Qt,Sc);leaves.setMatrixAt(i,M)}leaves.instanceMatrix.needsUpdate=true;
    const night=now.night,snow=now.flakes>.05;motes.m.material.size=snow?.26:.17;motes.m.material.blending=snow?T.NormalBlending:T.AdditiveBlending;for(let i=0;i<motes.n;i++){const [x,y,z,d,e]=seeds[i+200>419?i:i+200],q=(z*44-s+15000)%44-1;run.frame(max(0,s+q),f);if(snow)place(P,x*20-10+sin(t+e*9),(y*11+3000-t*(1.4+d*1.6))%11);else place(P,x*15-7.5+sin(d*18+t*.5),.18+e*5+.32*sin(7*x+t*1.9));motes.p.set([P.x,P.y,P.z],i*3);const b=snow?1:.35+.65*night*(.5+.5*sin(t*3+e*30));motes.c.set(snow?[1,1,1]:[b,b*.8,b*.4],i*3)}motes.g.attributes.position.needsUpdate=motes.g.attributes.color.needsUpdate=true;
    rain.visible=now.rain>.03;if(rain.visible){rain.material.opacity=.42*now.rain;for(let i=0;i<NR;i++){const [x,y,z,d,e]=seeds[i],q=((z*30+i*.07-s+15000)%30)-3;run.frame(max(0,s+q),f);place(P,((x*7+i*.37)%1)*22-11,(y*12+3000-t*(15+d*5))%12);rainP.set([P.x,P.y,P.z,P.x+.05,P.y+.75,P.z],i*6)}rainG.attributes.position.needsUpdate=true}
    const w=run.at.gusts.find(g=>!g.done&&g.s-run.s<run.speed*1.25)??run.at.gusts.find(g=>g.done&&run.s-g.s<run.speed*.35);gust.visible=!!w&&!home;if(w){const lead=clamp((run.speed*1.25-(w.s-run.s))/8);gust.material.opacity=.3+.6*lead;for(let i=0;i<NG;i++){const [x,y,z,d]=seeds[i],q=2+z*16,k=((x+t*(1.4+d))%1),u=w.dir*(k*16-8);run.frame(run.s+q,f);place(P,u,.4+y*3.4);const l=w.dir*(1.4+d*1.6);gustP.set([P.x,P.y,P.z,P.x+cos(f.h)*l,P.y+.05,P.z+sin(f.h)*l],i*6)}gustG.attributes.position.needsUpdate=true}}
  function resize(w,h,ratio){W=w;H=h;r.setPixelRatio(ratio);r.setSize(w,h,false);cam.aspect=w/h}
  // mode: 'menu' shows the fox from the front, 'play' follows it
  function render(run,mode,t,dt,events=[],all=false){
    const home=mode==='menu',s=home?16:run.s,wide0=cam.aspect,tall=wide0<.93;now=look(run,dt,all);react(events,run);
    scene.fog.color.copy(now.fog);scene.fog.density=now.thick;key.color.copy(now.key);key.intensity=now.k;hemi.color.copy(now.up);hemi.groundColor.copy(now.down);hemi.intensity=now.h;
    run.frame(s,f2);const u=home?(tall?-.12:min(1.75,wide0*.78)):run.u,y=home?0:run.y,lean=home?0:clamp(run.du/12,-1,1);place(P,u,y,f2);const fx=P.x,fy=P.y,fz=P.z,duck=home?0:clamp(run.duck*5),slide=run.at.kind==='slide'&&!home&&run.s>run.at.s0+8&&run.s<run.at.s1-12;
    fox.root.position.set(fx,fy,fz);run.frame(s+1.2,f);const slope=home?0:(f.y-f2.y)/1.2,spin=0;
    fox.root.rotation.set(home?0:clamp(run.vy*.028,-.21,.21)*(run.hop?0:1)+Math.atan(slope)*(y>.3?.3:1)+(duck?.12:0),(home?(tall?2.93:2.63)+.014*sin(t):-f2.h-lean*.3)+spin,home?0:-lean*.17);
    const belly=slide&&y<.05?1:0;ride=mix(ride,belly,1-exp(-dt*10));fox.root.scale.set(1,1-.42*duck-.22*ride*(1-duck),1);if(ride>.5&&dt>0&&Math.random()<.8)burst(2,run.u+(Math.random()<.5?-.5:.5),.1,run.s,run,['#f0a035','#e2702a','#c33f1f'],2.2,.5,run.speed*.45);
    const air=home?0:run.hop?clamp(y*1.1):clamp(max(y/1.6,duck*.8,ride*.95));fox.pose({hero:home,speed:home?0:run.speed,pace:home?0:run.speed*(slide?.75:1),time:t,distance:home?0:run.dist,air,lean});fox.root.visible=home||run.guard<=0||run.hurt>0||floor(t*14)%2===0||calm;
    key.position.set(fx-4,fy+6,fz-6);key.target.position.set(fx,fy,fz);rim.position.set(fx+5,fy+3,fz+4);rim.target.position.set(fx,fy,fz);
    shade.position.set(fx,f2.y+.035,fz);shade.rotation.y=fox.root.rotation.y;const over=!home&&(run.at.water&&run.s>run.at.water[0]&&run.s<run.at.water[1]||run.gapAt?.());shade.material.opacity=over?.15:max(.2,.92-y*.25);
    const boost=!home&&run.boost>0;blaze.visible=boost;if(boost){blaze.position.set(fx,fy+.74,fz);blaze.rotation.copy(fox.root.rotation);blazeM.uniforms.t.value=t;blazeM.uniforms.k.value=min(1,run.boost*2.5)*.8;blazeM.uniforms.a.value.set(flame.a);blazeM.uniforms.b.value.set(flame.b)}const pw=boost?min(1,run.boost*3):0;aura.visible=boost;if(boost){aura.material.color.set(flame.a);aura.position.set(fx+sin(f2.h)*.3,fy+.76,fz-cos(f2.h)*.3);aura.scale.setScalar(4.7+.4*sin(t*20));aura.material.opacity=.5;if(dt>0)burst(5,run.u+(Math.random()-.5)*.7,run.y+.25+Math.random()*.8,run.s-.3,run,[flame.a,flame.a,flame.b],1.5,.55,run.speed*.35)}
    lantern.color.set(boost?flame.a:'#ffa040');lantern.position.set(fx,fy+1.6,fz);lantern.intensity=home?6:boost?16:1+5*now.night;
    let j=0;for(const [k,m] of spirits){m.visible=!home&&run[k]>0;if(m.visible){const a=t*3.2+j++*1.7,b=run[k]<2&&k!=='shield'?.5+.5*sin(t*16):1;m.position.set(fx+1.05*cos(a),fy+.95+.2*sin(t*4+j),fz+1.05*sin(a));m.material.opacity=b}}bubble.visible=!home&&run.shield>0;bubble.position.set(fx,fy+.72,fz);
    shake=max(0,shake-dt);
    if(home){run.frame(s,f);const d=tall?5.6:3.91;cam.fov=tall?56:46;place(P,tall?-.23:-.13+.08*sin(t*.24),tall?1.46:1.12);cam.position.set(P.x-sin(f.h)*d,P.y,P.z+cos(f.h)*d);place(P,tall?-.12:0,tall?-.42:.88);cam.lookAt(P)}
    else{const k=slide?1:0,back=5.85+pw*.4*(calm?0:1)+k*.5;cam.fov=(tall?72:58)+(calm?0:pw*6)+k*4;run.frame(s-back,f);const cu=run.u*.52;place(P,cu,0);const by=mix(f.y,f2.y,k?.12:.75)+2.75+.24*min(y,3)+k*.7;camY=camY===null||all?by:mix(camY,by,1-exp(-dt*9));cam.position.set(P.x+(shake?sin(t*67)*shake*.3:0),max(camY,by-1),P.z);run.frame(s+7.5,f);place(P,run.u*.5,1.05+.24*min(y,3)-k*.5);cam.lookAt(P);if(!calm)cam.rotateZ(-.03*lean-clamp((f.h-f2.h)*.22,-.07,.07))}
    cam.updateProjectionMatrix();
    for(let i=pool.length-1;i>=0;i--){const p=pool[i];p.t+=dt;if(p.t>p.l){pool.splice(i,1);continue}p.vy-=9*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt}pool.forEach((p,i)=>{if(i>=sparks.n)return;const k=1-p.t/p.l;sparks.p.set([p.x,p.y,p.z],i*3);sparks.c.set([p.c.r*k,p.c.g*k,p.c.b*k],i*3)});sparks.g.setDrawRange(0,min(sparks.n,pool.length));sparks.g.attributes.position.needsUpdate=sparks.g.attributes.color.needsUpdate=true;
    sky(cam,t,s,now);world.update(home?Object.assign(Object.create(run),{s:16}):run,t,now,all,lite?120:150);if(home){for(const k in parts)for(const m of parts[k])m.count=0;glows.g.setDrawRange(0,0);crow.g.visible=false}else items(run,t);weather(run,t,dt,s,home);r.render(scene,cam)}
  return{render,resize,dress,world,info:r.info,get look(){return now},reset(){pool=[];camY=null;shake=0;world.clear()},calm(v){calm=v},renderer:r}
}
