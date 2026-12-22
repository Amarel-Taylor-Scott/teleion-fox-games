// Sky, light and weather. The time of day moves on with every stretch of road.
import * as T from 'three';

const C=h=>new T.Color(h),smooth=k=>k*k*(3-2*k);
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
// sky c0..c7, fog, key light, sky light, ground light, their strengths, night, water deep and bright, far floor, fog thickness
export const HOURS={list:[
  {name:'Dusk',c:['#ffbf83','#ec7750','#4b5678','#c76956','#683e54','#ffedba','#ffd892','#faa179'],fog:'#f2ab82',key:'#ffd59f',up:'#ffebd7',down:'#a7b1c7',k:2.1,h:1.55,night:0,deep:'#41566b',shine:'#ffb184',floor:'#7d5a55',thick:.0125},
  {name:'Late light',c:['#e58a7c','#8d4c78','#2b2a55','#7c456a','#43305a','#ffe2c0','#ff9f7a','#a3607d'],fog:'#a3607d',key:'#ffb58f',up:'#c9a4d0',down:'#76608f',k:1.55,h:1.45,night:.45,deep:'#33365f',shine:'#d98593',floor:'#56406a',thick:.0135},
  {name:'Moonlight',c:['#8dcde3','#2d6eba','#0c1739','#365487','#173754','#f4faff','#85efff','#537795'],fog:'#45769a',key:'#b9dfff',up:'#819edd',down:'#6d579f',k:1.3,h:1.6,night:1,deep:'#17375c',shine:'#7ab4d8',floor:'#24445f',thick:.0145},
  {name:'First light',c:['#ffd8c5','#dfa0b0','#485780','#827799','#514c75','#fffac9','#ffdabf','#bdadc9'],fog:'#bdb3ce',key:'#ffdcc6',up:'#cbdfff',down:'#b3bfe0',k:1.86,h:1.5,night:.15,deep:'#5b6f95',shine:'#ffd3d0',floor:'#8a87a8',thick:.014},
  {name:'Morning',c:['#dff3ee','#8fcbe0','#4e8fc4','#7fa6b8','#4e7f84','#fffbe6','#fff0c4','#c4e2dd'],fog:'#c2ded9',key:'#fff1d2',up:'#e4f4ff',down:'#a9bfa4',k:2.15,h:1.6,night:0,deep:'#2f7f8e',shine:'#c9f0ea',floor:'#7fa39a',thick:.0115},
  {name:'Gold hour',c:['#ffe2a0','#f2a85e','#7a7f9c','#cf8f58','#7c5a4c','#fff6cf','#ffe7a3','#f6c684'],fog:'#efc088',key:'#ffe0a0',up:'#fff0d8',down:'#b8ab9c',k:2.3,h:1.5,night:0,deep:'#5a6f66',shine:'#ffdf9e',floor:'#a08050',thick:.012}
]};
for(const h of HOURS.list){h.c=h.c.map(C);for(const k of ['fog','key','up','down','deep','shine','floor'])h[k]=C(h[k])}
const cave=(c,fog,key,up,down)=>({name:'Under the mountain',c:c.map(C),fog:C(fog),key:C(key),up:C(up),down:C(down),k:1.45,h:2.6,night:.35,deep:C('#17304f'),shine:C('#6fc7e8'),floor:C('#1c2440'),thick:.0125});
HOURS.gold=HOURS.list[5];HOURS.dusk=HOURS.list[0];HOURS.dawn=HOURS.list[3];HOURS.morning=HOURS.list[4];HOURS.night=HOURS.list[2];HOURS.late=HOURS.list[1];
HOURS.cave=cave(['#2f5a86','#22355f','#0c1026','#2a3c66','#1a2546','#bff4ff','#7fe8ff','#34567f'],'#2f4f78','#bfe6ff','#8fb4e8','#6a4f9c');HOURS.cave2=cave(['#6a4a8c','#3b2a66','#120c28','#4a3570','#2a1f4a','#ffd8f4','#ff9ad8','#5e4684'],'#553f7c','#ffd6f0','#c4a0e8','#4a5fa0');
export function makeSky(scene){
 const uniforms={time:{value:0},night:{value:0},offset:{value:0}}
 for(let i=0;i<8;i++)uniforms['c'+i]={value:new T.Color()}
 const geo=new T.SphereGeometry(260,32,24)
 const mat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms,
 vertexShader:'varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:String.raw`
 varying vec3 ray;
 uniform vec3 c0,c1,c2,c3,c4,c5,c6,c7;
 uniform float time,night,offset;
 float hash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
 }
 float noise(vec2 q){
  vec2 p=floor(q),f=fract(q);f=f*f*(3.-2.*f);
  return mix(mix(hash(p),hash(p+vec2(1,0)),f.x),mix(hash(p+vec2(0,1)),hash(p+1.),f.x),f.y);
 }
 float ridge(float x,float seed){
  float a=0.,amp=.24;
  for(int i=0;i<6;i++){a+=amp*(.96-abs(noise(vec2(x,seed))-.55)*1.84);x=2.17*x+6.4;amp*=.46;}
  return a;
 }
 void main(){
  vec3 d=normalize(ray);
  vec2 uv=vec2(atan(d.x,-d.z),asin(clamp(d.y,-1.,1.)));
  // folded once, so the far hills and clouds close into a ring without a seam
  float ring=abs(atan(d.x*cos(2.2)+d.z*sin(2.2),d.x*sin(2.2)-d.z*cos(2.2)));vec2 rv=vec2(ring,uv.y);
  float h=uv.y;
  vec3 col=mix(c0,c1,smoothstep(.0,.39,h));
  col=mix(col,c2,smoothstep(.2,.85,h));
  vec2 z=uv-vec2(.175,.235);
  float r=length(z);
  col+=c6*.44*exp(-r*7.)+c6*.12*exp(-r*2.);
  float rad=.084-.025*night;
  col=mix(col,c5*(1.15+smoothstep(-rad,rad,z.y)),1.-smoothstep(rad-.001,rad+.001,r));
  vec2 p=uv*112.;
  col+=night*step(.988,hash(floor(p)))*(1.-smoothstep(.0,.126,length(fract(p)-.5)))*smoothstep(.09,.4,h);
  float n=noise(rv*vec2(4.,29.)+vec2(time*.018,1.5))*.67+noise(rv*vec2(19.,73.)+time*.012)*.33;
  float cloud=smoothstep(.54,.67,n)*.53+.45*smoothstep(.68,.73,n);
  col=mix(col,mix(c5,c1,.44),cloud*.7*smoothstep(.04,.3,h));
  float far=ridge(ring*2.8+offset*.0001,2.42)*.63+.04;
  vec3 rock=mix(c3,c0,.3+.24*smoothstep(-.1,.3,h));
  col=mix(col,rock,1.-smoothstep(far-.0015,far+.0015,h));
  // the mountain at the end of the road
  float m=uv.x+.085,peak=.31-.44*abs(m)-.16*m*m+(ridge(uv.x*6.,4.2)-.24)*.11;
  if(h<peak+.002){
   float side=smoothstep(-.012,.012,m+(noise(uv*vec2(9.,30.))-.5)*.05+(h-.3)*.12),cut=noise(vec2(uv.x*26.,h*9.))*.05+noise(vec2(uv.x*70.,h*20.))*.02;
   vec3 body=mix(c3,c0,.12+.2*smoothstep(-.05,.3,h))*(1.06-.2*side);
   float cap=smoothstep(.2,.212,h+cut-.035);
   body=mix(body,mix(c5,c1,.12+.3*side),cap*.85);
   body=mix(body,c0,.18);
   col=mix(col,body,1.-smoothstep(peak-.0015,peak+.0015,h));
  }
  float m2=ridge(ring*4.7+offset*.00027,6.4)*.53-.026;
  col=mix(col,mix(c4,c7,.44),1.-smoothstep(m2-.001,m2+.001,h));
  float m3=ridge(ring*5.5+offset*.0008,8.66)*.45-.07;
  col=mix(col,mix(c4,c7,.2),1.-smoothstep(m3-.001,m3+.001,h));
  col=mix(col,c7,1.-smoothstep(-.07,.09,h));
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
 }`})
 const dome=new T.Mesh(geo,mat);dome.renderOrder=-100;dome.frustumCulled=false;scene.add(dome)
 return(camera,t,s,look)=>{dome.position.copy(camera.position);uniforms.time.value=t;uniforms.offset.value=s;uniforms.night.value=look.night;look.c.forEach((c,i)=>uniforms['c'+i].value.copy(c))}
}
