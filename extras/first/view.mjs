// Draws a World. It reads types and components only; no type name is special here.
import * as T from 'three';
import {makeFox} from './fox.mjs';
import {rng,seedOf,RADIUS} from './engine/sim.mjs';
const {sin,cos,PI,min,max,hypot,abs}=Math,C=h=>new T.Color(h),V=(x,y,z)=>new T.Vector3(x,y,z),clamp=(v,a=0,b=1)=>max(a,min(b,v));
const GEO={box:()=>new T.BoxGeometry(1,1,1,1,2,1),ball:()=>new T.IcosahedronGeometry(1,1),cone:p=>new T.ConeGeometry(1,1,p.seg??8,2),tube:p=>new T.CylinderGeometry(p.top??1,1,1,p.seg??7,2),dome:()=>new T.SphereGeometry(1,9,4,0,2*PI,0,PI/2),ring:()=>new T.TorusGeometry(1,.09,5,20),disc:()=>new T.CircleGeometry(1,16)};
const VERT=`attribute float aSway;attribute vec4 aLimb;attribute float aWing;attribute float aGlow;attribute vec2 aGait;varying float vGlow;uniform float uTime;uniform float uWind;
`;
const MOVE=`vGlow=aGlow;
#ifdef USE_INSTANCING
 if(aLimb.w>0.){float a=sin(aGait.x*6.283+aLimb.z*6.283)*aLimb.w*aGait.y;vec2 q=transformed.yz-aLimb.xy;transformed.yz=aLimb.xy+vec2(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a));}
 if(aWing!=0.){float a=sin(uTime*7.+aGait.x*3.)*.75;float x=abs(transformed.x);transformed.y+=x*sin(a);transformed.x*=cos(a*.7);}
 if(aSway>0.){vec3 o=instanceMatrix[3].xyz;transformed.xz+=vec2(sin(uTime*1.5+o.x*.35+o.z*.2+transformed.y*.5),cos(uTime*1.1+o.z*.3))*aSway*uWind*.16;}
#endif
`;
export class View{
  constructor(canvas,small){
    this.small=small;const r=this.r=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});r.setPixelRatio(min(devicePixelRatio,small?1.5:2));
    r.toneMapping=T.NeutralToneMapping;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;
    this.cam=new T.PerspectiveCamera(48,1,.1,700);this.yaw=PI;this.tilt=.3;this.dist=7.2;this.look=V(0,2,0);this.time={value:0};this.wind={value:1};this.geo=new Map();
  }
  shape(o,type){ // one merged geometry per look
    const L=o.part(type,'Look'),sh=o.links(type,'looks_like')[0];if(!sh)return null;
    const mats={},list=o.part(sh,'Parts').list,key=JSON.stringify([list,L.whiten,Object.values(list).map(p=>mats[p.mat]??=o.part(p.mat,'Paint'))]);if(this.geo.has(key))return this.geo.get(key);
    const pos=[],nor=[],col=[],sway=[],limb=[],wing=[],glow=[],R=rng(seedOf(sh)),m=new T.Matrix4(),q=new T.Quaternion(),v=V(),c=C(0),white=C('#f6fafc');
    for(const p of Object.values(list)){if(!p)continue;const paint=mats[p.mat],a=C(paint.color),b=C(paint.mix),n=p.ring?.n??1;
      for(let k=0;k<n;k++){
        const ang=k/n*2*PI;let g=GEO[p.geo](p);
        if(p.jag){const P=g.attributes.position,seen={};for(let i=0;i<P.count;i++){const id=[P.getX(i),P.getY(i),P.getZ(i)].map(x=>x.toFixed(3)).join();const s=seen[id]??=1+(R()-.5)*2*p.jag;P.setXYZ(i,P.getX(i)*s,P.getY(i)*(p.geo==='ball'?s:1),P.getZ(i)*s)}}
        q.setFromEuler(new T.Euler(...(p.turn??[0,0,0])));m.compose(V(...p.at),q,V(...p.size));if(p.ring)m.premultiply(new T.Matrix4().makeTranslation(p.ring.r,0,0)).premultiply(new T.Matrix4().makeRotationY(ang));
        g=(g.index?g.toNonIndexed():g).applyMatrix4(m);g.computeVertexNormals();const P=g.attributes.position,N=g.attributes.normal;g.computeBoundingBox();const y0=g.boundingBox.min.y,yh=g.boundingBox.max.y-y0||1;
        for(let i=0;i<P.count;i+=3){const t=clamp((P.getY(i)-y0)/yh*.75+(R()-.4)*.45);c.copy(a).lerp(b,t);if(L.whiten)c.lerp(white,L.whiten*(.65+.35*t));
          for(let j=i;j<i+3;j++){pos.push(P.getX(j),P.getY(j),P.getZ(j));nor.push(N.getX(j),N.getY(j),N.getZ(j));col.push(c.r,c.g,c.b);sway.push((p.sway??0)*(.3+.7*(P.getY(j)-y0)/yh));limb.push(...(p.limb??[0,0,0,0]));wing.push(p.wing??0);glow.push(paint.glow)}}
      }}
    const g=new T.BufferGeometry(),A=(n,x,s)=>g.setAttribute(n,new T.Float32BufferAttribute(x,s));A('position',pos,3);A('normal',nor,3);A('color',col,3);A('aSway',sway,1);A('aLimb',limb,4);A('aWing',wing,1);A('aGlow',glow,1);
    g.computeBoundingSphere();this.geo.set(key,g);return g
  }
  material(){if(this.mat)return this.mat;const m=this.mat=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.88});
    m.onBeforeCompile=s=>{s.uniforms.uTime=this.time;s.uniforms.uWind=this.wind;s.vertexShader=VERT+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+MOVE);
      s.fragmentShader='varying float vGlow;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n{float n=length(vViewPosition);if(n<4.6&&fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))))>(n-1.8)/2.8)discard;}').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*vGlow;')};return m}
  fox(o,type){
    const f=makeFox(),L=o.part(type,'Look'),tint=C(L.tint),w=C('#eef5fa');
    f.root.traverse(x=>{if(!x.isMesh)return;x.castShadow=true;if(x.material.map&&!x.material.done){x.material.color.multiply(tint);x.material.done=1}
      const c=L.whiten&&x.material.map&&x.geometry.attributes.color;if(c)for(let i=0;i<c.count;i++){const k=C(0).setRGB(c.getX(i),c.getY(i),c.getZ(i)),l=k.r*.5+k.g*.4+k.b*.1;if(l>.12)k.lerp(w,L.whiten);c.setXYZ(i,k.r,k.g,k.b)}});
    for(const s of o.links(type,'wears')){let head;f.root.traverse(x=>{if(x.name==='Atlas')head=x});const p=o.part(s,'Parts'),fake={part:(a,b)=>b==='Look'?{whiten:0}:o.part(a,b),links:()=>[s]},g=this.shape(fake,type);
      if(g&&head){const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,flatShading:true}));m.scale.setScalar(1.25);m.position.set(.27,-.02,.06);m.rotation.set(-.25,0,-.55);head.add(m)}}
    f.size=L.size;return f
  }
  show(w){
    const keep=this.w&&this.w.place===w.place;this.w=w;const o=w.o;if(this.scene)this.scene.traverse(x=>{if(x.userData.own){x.geometry?.dispose();x.material?.dispose?.()}if(x.isInstancedMesh)x.dispose()});
    const s=this.scene=new T.Scene(),S=w.sky,Tn=w.terrain;const haze=C(S.edge).lerp(C(S.top),.2);s.fog=new T.Fog(haze,S.far*.22,S.far);this.r.toneMappingExposure=1.12;
    this.sun=new T.DirectionalLight(C(S.sun),S.power);this.sunDir=V(cos(S.angle)*.62,sin(S.angle)+.12,cos(S.angle)*-.7).normalize();const c=this.sun.shadow;this.sun.castShadow=true;c.mapSize.setScalar(this.small?1024:2048);Object.assign(c.camera,{left:-30,right:30,top:30,bottom:-30,near:1,far:150});c.bias=-.0005;c.normalBias=.05;s.add(this.sun,this.sun.target);
    s.add(new T.HemisphereLight(C(S.top).lerp(C('#ffffff'),.35),C(Tn.low).lerp(C(S.edge),.45),S.fill*1.25));
    const own=m=>{m.userData.own=true;s.add(m);return m};
    this.dome=own(new T.Mesh(new T.SphereGeometry(500,32,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{a:{value:C(S.top)},b:{value:haze},d:{value:this.sunDir},c:{value:C(S.sun)},n:{value:S.stars},t:this.time,rain:this.rainU={value:0}},
      vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec3 p;uniform vec3 a,b,c,d;uniform float n,t,rain;float h(vec2 x){return fract(sin(dot(x,vec2(127.1,311.7)))*43758.5);}float v(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){vec3 q=normalize(p);float y=max(q.y,0.);vec3 k=mix(b,a,pow(smoothstep(0.,.62,y),.62));float s=max(dot(q,d),0.);k+=c*(pow(s,6.)*.22+pow(s,70.)*.45+smoothstep(.9988,.9993,s)*2.2)*(1.-rain*.85);
      vec2 u=q.xz/(y+.22)*1.6+t*.006;float f=v(u)*.55+v(u*2.1)*.3+v(u*4.3)*.15;float cl=smoothstep(.5-rain*.3,.82,f)*smoothstep(.03,.25,y);k=mix(k,mix(b,vec3(1.),.45)*(1.-.45*rain)*(1.-.8*n),cl*.62);
      if(n>0.){vec2 g=vec2(atan(q.z,q.x)*60.,q.y*70.);float r=h(floor(g));k+=n*step(.985,r)*smoothstep(.45,.0,length(fract(g)-.5))*(.6+.4*sin(t*2.+r*90.))*smoothstep(.05,.3,y);}
      k=mix(k,vec3(dot(k,vec3(.33)))*.8,rain*.5);gl_FragColor=vec4(k,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`})));
    // ground
    const n=this.small?150:210,size=290,g=new T.PlaneGeometry(size,size,n,n).rotateX(-PI/2),P=g.attributes.position,col=new Float32Array(P.count*3),lo=C(Tn.low),hi=C(Tn.high),st=C(Tn.steep),pa=C(Tn.path),k=C(0),land=w.land;
    const paint=(x,z,h)=>{const e=1.2,sl=hypot(land.height(x+e,z)-h,land.height(x,z+e)-h)/e,m=land.fbm(x*.06,z*.06);k.copy(lo).lerp(hi,clamp((h+2)/16+(m-.5)*1.5));k.lerp(st,clamp((sl-.62)*2.2));const d=hypot(x,z);k.lerp(pa,clamp(1.25-land.path(x,z)/2)*clamp(2.4-d/40)*(d<75?.9:0));k.lerp(pa,clamp(1-d/7)*.55);if(h<Tn.water+.5)k.lerp(pa,clamp((Tn.water+.5-h)*1.2)*.7);return k.multiplyScalar(.9+land.noise(x*.7,z*.7)*.2)};
    for(let i=0;i<P.count;i++){const x=P.getX(i),z=P.getZ(i),h=land.height(x,z);P.setY(i,h);paint(x,z,h).toArray(col,i*3)}g.setAttribute('color',new T.BufferAttribute(col,3));g.computeVertexNormals();
    const gm=own(new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.96})));gm.receiveShadow=true;
    const wm=new T.MeshStandardMaterial({color:C(Tn.sea),roughness:.12,metalness:.15,transparent:true,opacity:.82});wm.onBeforeCompile=x=>{x.uniforms.uTime=this.time;x.vertexShader='varying vec3 vW;\n'+x.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
      x.fragmentShader='varying vec3 vW;uniform float uTime;\n'+x.fragmentShader.replace('#include <normal_fragment_maps>','vec2 q=vW.xz;vec3 wn=vec3(sin(q.x*1.7+uTime*1.3+sin(q.y*.9))*.06+sin(q.y*3.1-uTime*1.7)*.035,1.,cos(q.y*1.5+uTime+sin(q.x*1.1))*.06+sin(q.x*3.7+uTime*2.)*.03);normal=normalize((viewMatrix*vec4(normalize(wn),0.)).xyz);')};
    const wa=own(new T.Mesh(new T.PlaneGeometry(size,size).rotateX(-PI/2),wm));wa.position.y=Tn.water;wa.receiveShadow=true;
    // grass
    const want=Math.round((this.small?15000:52000)*Tn.grass),blade=new T.BufferGeometry(),bp=[],bc=[],bs=[];for(let i=0;i<4;i++){const a=i*1.7,x=cos(a)*.1,z=sin(a)*.1,h=.2+.09*((i*7)%3),dx=cos(a+1.3)*.028,dz=sin(a+1.3)*.028,lx=cos(a)*.11,lz=sin(a)*.11;bp.push(x-dx,0,z-dz,x+dx,0,z+dz,x+lx,h,z+lz);bc.push(.86,.86,.86,.86,.86,.86,1.22,1.22,1.05);bs.push(0,0,1.1)}
    blade.setAttribute('position',new T.Float32BufferAttribute(bp,3));blade.setAttribute('color',new T.Float32BufferAttribute(bc,3));blade.setAttribute('normal',new T.Float32BufferAttribute(bp.map((_,i)=>i%3===1?1:0),3));blade.setAttribute('aSway',new T.Float32BufferAttribute(bs,1));for(const [a,z] of [['aLimb',4],['aWing',1],['aGlow',1]])blade.setAttribute(a,new T.Float32BufferAttribute(new Float32Array(12*z),z));
    if(want){const gm2=this.material().clone();gm2.onBeforeCompile=x=>{this.material().onBeforeCompile(x);x.fragmentShader=x.fragmentShader.replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);')};gm2.customProgramCacheKey=()=>'grass';gm2.flatShading=false;gm2.side=T.DoubleSide;const im=own(new T.InstancedMesh(blade,gm2,want));blade.setAttribute('aGait',new T.InstancedBufferAttribute(new Float32Array(want*2),2));const R=rng(w.seed+5),M=new T.Matrix4(),q=new T.Quaternion(),Y=V(0,1,0);let i=0;
      for(let t=0;i<want&&t<want*3;t++){const a=R()*2*PI,d=Math.sqrt(R())*88,x=cos(a)*d,z=sin(a)*d,h=land.height(x,z);if(h<Tn.water+.25||land.path(x,z)<1.6+R()&&d<76||d<4.5+R()*2||land.noise(x*.08+3,z*.08)<R()*.55)continue;const u=.75+R()*.85;M.compose(V(x,h-.02,z),q.setFromAxisAngle(Y,R()*6.3),V(u,u*(.75+R()*.6),u));im.setMatrixAt(i,M);im.setColorAt(i,paint(x,z,h).multiplyScalar(1.12));i++}im.count=i;im.receiveShadow=true;im.frustumCulled=false}
    // everything in the world
    this.sets=[];this.foxes=[];const by=new Map();for(const e of w.list)(by.get(e.type)??by.set(e.type,[]).get(e.type)).push(e);
    for(const [type,L] of by){if(w.info(type).Rig){for(const e of L){const f=this.fox(o,type);f.e=e;s.add(f.root);f.root.userData.e=e;this.foxes.push(f)}continue}
      const geo=this.shape(o,type);if(!geo)continue;const g2=new T.BufferGeometry();for(const [a,b] of Object.entries(geo.attributes))g2.setAttribute(a,b);g2.boundingSphere=geo.boundingSphere;const gait=new T.InstancedBufferAttribute(new Float32Array(L.length*2),2);g2.setAttribute('aGait',gait);
      const im=new T.InstancedMesh(g2,this.material(),L.length),I=w.info(type),move=!!I.Move,look=I.Look;im.castShadow=!(I.Look.size<=1.3&&o.isA(type,'Flower'));im.receiveShadow=true;im.frustumCulled=false;im.userData={list:L,type};const tint=C(look.tint);for(let i=0;i<L.length;i++)im.setColorAt(i,tint);
      const set={im,L,move,gait,item:!!(I.Collect||I.Melts),dirty:true};this.sets.push(set);this.place(set);s.add(im)}
    // halos
    const gl=w.list.filter(e=>w.info(e.type).Look?.glow>.3);this.halo={L:gl};if(gl.length){const hg=new T.BufferGeometry();hg.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(gl.length*3),3));hg.setAttribute('color',new T.Float32BufferAttribute(gl.flatMap(e=>C(w.info(e.type).Look.halo).toArray()),3));hg.setAttribute('s',new T.Float32BufferAttribute(gl.map(e=>w.info(e.type).Look.glow),1));
      this.halo.p=own(new T.Points(hg,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:this.time,h:this.hU={value:800}},vertexShader:'attribute vec3 color;attribute float s;varying vec4 k;uniform float t,h;void main(){vec4 m=modelViewMatrix*vec4(position,1.);k=vec4(color,min(1.,.32+.12*s)*(.88+.12*sin(t*3.+position.x*5.)));gl_PointSize=min(420.,h*(1.3+s*1.5)/-m.z);gl_Position=projectionMatrix*m;}',fragmentShader:'varying vec4 k;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),2.4);gl_FragColor=vec4(k.rgb*a*k.a,a);}'})));this.halo.p.frustumCulled=false}
    // air: pollen, snow, leaves or fireflies
    this.motes=null;const kind=S.motes;if(kind!=='none'){const N={pollen:260,snow:this.small?900:2200,leaves:170,fireflies:220}[kind],R=rng(9),mg=new T.BufferGeometry();mg.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:N*3},()=>R()*50),3));
      this.motes=own(new T.Points(mg,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:kind==='fireflies'?T.AdditiveBlending:T.NormalBlending,uniforms:{t:this.time,o:this.mo={value:V()},c:{value:C({pollen:'#fff0b8',snow:'#ffffff',leaves:'#e0862a',fireflies:'#e8ff8a'}[kind])},f:{value:{pollen:.1,snow:2.1,leaves:1.15,fireflies:0}[kind]},z:{value:{pollen:34,snow:52,leaves:62,fireflies:80}[kind]},b:{value:kind==='fireflies'?1:0}},
       vertexShader:'uniform float t,f,z,b;uniform vec3 o;varying float a;void main(){vec3 p=position;p.y-=t*f;p.x+=sin(t*.6+position.z)*1.4+t*.5*f;p.z+=cos(t*.5+position.x)*1.2;p=mod(p-o,50.)-25.+o;p.y=mod(position.y-t*f-o.y,16.)-4.+o.y+sin(t+position.x)*.4;vec4 m=modelViewMatrix*vec4(p,1.);a=(b>0.?pow(.5+.5*sin(t*2.+position.x*9.),3.):.85)*smoothstep(26.,16.,length(p-o));gl_PointSize=z/-m.z*2.;gl_Position=projectionMatrix*m;}',fragmentShader:'uniform vec3 c;varying float a;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(c,a*smoothstep(.5,.15,d));}'})));this.motes.frustumCulled=false}
    const rg=new T.BufferGeometry(),RN=this.small?700:1600,R=rng(4),rp=[],rt=[];for(let i=0;i<RN;i++){const x=R()*40,y=R()*22,z=R()*40;rp.push(x,y,z,x,y,z);rt.push(0,1)}rg.setAttribute('position',new T.Float32BufferAttribute(rp,3));rg.setAttribute('e',new T.Float32BufferAttribute(rt,1));
    this.rain=own(new T.LineSegments(rg,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:this.time,o:this.ro={value:V()},k:this.rainU},vertexShader:'attribute float e;uniform float t;uniform vec3 o;void main(){vec3 p=position;p.y-=t*24.;p.x+=t*3.;p=mod(p-o,vec3(40.,22.,40.))-vec3(20.,6.,20.)+o;p.y+=e*.75;p.x-=e*.09;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',fragmentShader:'uniform float k;void main(){gl_FragColor=vec4(.8,.88,.95,k*.34);}'})));this.rain.frustumCulled=false;
    this.dust=[];if(!keep){this.yaw=w.player.rot;this.look.set(w.player.x,w.player.y+1.2,w.player.z)}
  }
  place(set){const M=this.M??=new T.Matrix4(),q=this.q??=new T.Quaternion(),E=this.E??=new T.Euler(),t=this.time.value;set.L.forEach((e,i)=>{const z=e.on?e.size:0;E.set(0,set.item&&this.w.info(e.type).Collect?e.rot+t*.7:e.rot,0);q.setFromEuler(E);M.compose(V(e.x,e.y+(set.item&&e.lift?.1*sin(t*2+e.id):0),e.z),q,V(z,z,z));set.im.setMatrixAt(i,M);if(set.move){set.gait.array[i*2]=e.dist*.55/e.size;set.gait.array[i*2+1]=min(1,e.speed*.45)}});set.im.instanceMatrix.needsUpdate=true;if(set.move)set.gait.needsUpdate=true}
  frame(dt,film){
    const w=this.w,p=w.player;this.time.value+=dt;this.rainU.value=w.rain;this.wind.value=1+w.rain*2.2;
    for(const s of this.sets)if(s.move||s.item)this.place(s);
    for(const f of this.foxes){const e=f.e,L=w.land,z=e.size,fx=-sin(e.rot),fz=-cos(e.rot),slope=e.air>.3?0:Math.atan2(L.height(e.x+fx*.5,e.z+fz*.5)-L.height(e.x-fx*.5,e.z-fz*.5),1);f.sl=(f.sl??0)+(clamp(slope,-.5,.5)-(f.sl??0))*min(1,dt*9);
      f.root.position.set(e.x,e.y,e.z);f.root.rotation.set(f.sl,e.rot,0,'YXZ');f.root.scale.setScalar(z);const sp=e.speed??0;f.pose({time:this.time.value+e.id,distance:e.dist/z,speed:sp/Math.sqrt(z)*.62,pace:sp/z,air:e.air??0,lean:e.lean??0,hero:sp<.15&&!(e.air>.1)})}
    if(this.halo.p){const a=this.halo.p.geometry.attributes.position;this.halo.L.forEach((e,i)=>a.setXYZ(i,e.x,e.on?e.y+(w.info(e.type).Heat?.7:1.1)*min(e.size,2):-999,e.z));a.needsUpdate=true}
    this.sun.target.position.set(p.x,p.y,p.z);this.sun.position.copy(this.sun.target.position).addScaledVector(this.sunDir,70);this.sun.intensity=w.sky.power*(1-w.rain*.6);this.scene.fog.far=w.sky.far*(1-w.rain*.35);
    // camera
    if(film)film(this,dt);else{let d=(p.rot-this.yaw+PI)%(2*PI);if(d<0)d+=2*PI;d-=PI;if(p.speed>.5&&!this.held)this.yaw+=d*min(1,dt*1.25);const aim=V(p.x,p.y+1.25,p.z);this.look.lerp(aim,1-Math.exp(-dt*9));const r=this.dist*(1+p.speed*.018),cy=cos(this.tilt),c=V(this.look.x+sin(this.yaw)*r*cy,this.look.y+sin(this.tilt)*r,this.look.z+cos(this.yaw)*r*cy);c.y=max(c.y,w.land.height(c.x,c.z)+.7,w.terrain.water+.5);this.cam.position.lerp(c,1-Math.exp(-dt*14));this.cam.lookAt(this.look.x,this.look.y+.35,this.look.z);const fov=48+p.speed*.7;this.cam.fov+=(fov-this.cam.fov)*dt*3}
    this.cam.updateProjectionMatrix();this.dome.position.copy(this.cam.position);this.mo?.value.copy(this.cam.position);this.ro.value.copy(this.cam.position);this.hU&&(this.hU.value=this.r.domElement.height*.9);this.r.render(this.scene,this.cam)
  }
  size(w,h){this.r.setSize(w,h,false);this.cam.aspect=w/h;this.cam.fov=w<h?60:48;this.cam.updateProjectionMatrix()}
  pick(x,y){const r=new T.Raycaster();r.setFromCamera(new T.Vector2(x*2-1,1-y*2),this.cam);r.far=120;for(const s of this.sets)s.im.computeBoundingSphere();const hits=r.intersectObjects([...this.sets.map(s=>s.im),...this.foxes.map(f=>f.root)],true);
    for(const h of hits){if(h.object.isInstancedMesh)return h.object.userData.list[h.instanceId];let q=h.object;while(q&&!q.userData.e)q=q.parent;if(q)return q.userData.e}return null}
}
