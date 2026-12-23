// Graphics styles: one shared pipeline, one table. Every style is a row of parameters and one GLSL branch.
//
//   const styles = new Styles(view)      view needs: r, cam, scene, w, small, fluffy, time, show(w, wear)
//   styles.set('ink')                    choose a style. Rebuilds the scene by itself if fur has to come or go
//   styles.tune({grain:.7, calm:1})      sliders (see SLIDERS) and choices (see CHOICES). Returns all values, ready to save
//   styles.render(scene, camera)         use in place of renderer.render. Draws to the canvas
//   styles.resize(w, h)                  optional: buffers also follow the canvas by themselves on the next render
//   styles.quality = 'light'             fewer samples and smaller buffers, for phones (the default when view.small)
//   styles.dispose()                     frees everything and puts the scene back as it was
//
// How colour stays right: the world is drawn into a buffer with the renderer's own tone mapping, exposure and
// screen colours, exactly as it would be on the canvas. Glowing and see-through things therefore blend as before,
// and every style works on finished screen colours. Fluffy and Classic with default sliders skip the buffer: no cost.
import * as T from 'three';

// fur: fur shells on. grass: share of blades kept. inkGrass: blades count as shapes with an edge. round: smooth normals.
// lines: pixel rows of a low resolution buffer. pre: needs the glow pass. mips: needs blurred copies of the picture.
// out, grain: strength before the sliders. sat, lift: colour strength and brightness of the style itself.
export const STYLES={
  fluffy:{title:'Fluffy',about:'Soft fur you want to pet.',id:0,fur:true,grass:1,inkGrass:true,out:0,grain:0,sat:1,lift:1},
  classic:{title:'Classic',about:'Clean folded shapes, no fur. The fastest.',id:0,fur:false,grass:1,inkGrass:true,out:0,grain:0,sat:1,lift:1},
  ink:{title:'Storybook ink',about:'Pencil lines and quiet color on paper.',id:1,fur:false,grass:.55,out:.8,grain:.5,sat:.95,lift:1.06},
  water:{title:'Watercolor',about:'Wet paint that pools at the edges.',id:2,fur:false,grass:.5,out:.45,grain:.6,sat:1.12,lift:1.12,mips:true},
  pixel:{title:'Pixel',about:'Big square dots and a small box of colors.',id:3,fur:false,grass:.5,out:.6,grain:.5,sat:1.12,lift:1.04,lines:240},
  clay:{title:'Clay',about:'Rolled by hand, with thumb prints.',id:4,fur:false,grass:0,round:true,out:.4,grain:.5,sat:1.08,lift:1.05,mips:true},
  neon:{title:'Neon night',about:'Lights out. Every edge glows.',id:5,fur:false,grass:.2,out:.75,grain:.2,sat:1.2,lift:1,pre:true},
  paper:{title:'Paper cut',about:'Colored card, scissors and small shadows.',id:6,layers:true,fur:false,grass:.22,out:.6,grain:.5,sat:1.12,lift:1.06},
  stitch:{title:'Stitched',about:'The whole world, sewn with thread.',id:7,fur:false,grass:.35,out:.5,grain:.6,sat:1.15,lift:1.05},
  comic:{title:'Comic',about:'Thick ink, flat color and printed dots.',id:8,fur:false,grass:.3,out:.75,grain:.5,sat:1.25,lift:1.08},
  wood:{title:'Woodcut',about:'Cut into a block, printed with two inks.',id:9,fur:false,grass:.25,out:.6,grain:.55,sat:1,lift:1.05},
  riso:{title:'Risograph',about:'Three bright inks that never quite meet.',id:10,fur:false,grass:.4,out:.4,grain:.6,sat:1,lift:1.05},
  plan:{title:'Blueprint',about:'White lines on blue. Somebody planned all this.',id:11,fur:false,grass:0,out:.8,grain:.4,sat:1,lift:1},
  glass:{title:'Stained glass',about:'Pieces of light, held by lead.',id:12,fur:false,grass:.2,out:.6,grain:.4,sat:1.35,lift:1.1,mips:true},
  chalk:{title:'Chalkboard',about:'Drawn in the break, before the teacher came.',id:13,fur:false,grass:.3,out:.75,grain:.6,sat:1.1,lift:1},
  type:{title:'Typed',about:'The whole world, on a typewriter.',id:14,fur:false,grass:.3,out:.5,grain:.3,sat:1.2,lift:1.1,mips:true},
  oil:{title:'Oil paint',about:'Thick strokes that follow the light.',id:15,fur:false,grass:.6,out:.4,grain:.6,sat:1.18,lift:1.06,mips:true}
};
// Sliders run from 0 to 1. The middle is how the style was made, except motion calm, which starts at 0.
export const SLIDERS=[
  {id:'outline',label:'Outlines',low:'None',high:'Bold',value:.5},
  {id:'grain',label:'Texture',low:'Smooth',high:'Rough',value:.5},
  {id:'colour',label:'Color',low:'Grey',high:'Vivid',value:.5},
  {id:'bright',label:'Brightness',low:'Darker',high:'Lighter',value:.5},
  {id:'sharp',label:'Sharpness',low:'Soft',high:'Crisp',value:.5},
  {id:'calm',label:'Motion calm',low:'Lively',high:'Still',value:0}
];
export const CHOICES=[
  {id:'contrast',label:'High contrast',about:'Stronger edges, and light and dark further apart.'},
  {id:'markers',label:'Color-blind friendly markers',about:'Goals are blue and striped, not orange. Danger turns dark.'},
  {id:'flash',label:'Reduced flashing',about:'Sudden bright moments fade in slowly. The picture never shakes.'}
];
// Marker colours for the game and for the page around it (arrow, map). Blue and yellow stay apart for all common kinds of colour blindness.
export const MARKERS={normal:{goal:'#ff9d3c',calm:'#ffe27a',danger:'#ff3d3d'},friendly:{goal:'#56b4ff',calm:'#fff3a0',danger:'#1a1f6b'}};
export const defaults=()=>{const o={};for(const s of SLIDERS)o[s.id]=s.value;for(const c of CHOICES)o[c.id]=false;if(globalThis.matchMedia){if(matchMedia('(prefers-reduced-motion: reduce)').matches){o.calm=1;o.flash=true}if(matchMedia('(prefers-contrast: more)').matches)o.contrast=true}return o};

const QUAD='varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
// A sheet of tiling noise, made once on the graphics card. r: fine tooth, g: fibres, b: clouds, a: thumb print ridges
const SHEET=`varying vec2 u;
float h(vec2 p,float n){p=mod(p,n);return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float v(vec2 p,float n){p*=n;vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i,n),h(i+vec2(1,0),n),f.x),mix(h(i+vec2(0,1),n),h(i+1.,n),f.x),f.y);}
void main(){float fine=v(u,256.)*.5+v(u,128.)*.3+v(u,64.)*.2;
 vec2 w=u+vec2(v(u,8.),v(u+.37,8.))*.03;float fib=0.;for(int i=0;i<3;i++){float k=float(i);vec2 q=fract(vec2(w.x+k*.31,w.y+k*.17));fib=max(fib,smoothstep(.74,.95,v(vec2(q.x,q.y),0.+(i==0?48.:i==1?64.:96.))*v(q.yx,16.)*1.5));}
 float cl=v(u,4.)*.5+v(u,8.)*.25+v(u,16.)*.15+v(u,32.)*.1;
 // whorls: rings around a few centres, bent by the clouds
 vec2 g=u*3.,c=floor(g);float best=9.;vec2 at=vec2(0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 q=c+vec2(x,y);vec2 o=q+.25+.5*vec2(h(q,3.),h(q+7.,3.));float d=length((g-o)*vec2(1.,.72));if(d<best){best=d;at=o;}}
 float ridge=.5+.5*sin(best*62.+(cl-.5)*9.);ridge=mix(.5,ridge,smoothstep(.62,.2,best));
 gl_FragColor=vec4(fine,fib,cl,ridge);}`;

const COMMON=`precision highp float;precision highp sampler3D;
varying vec2 u;uniform sampler2D tC,tD,tP,tE,tM;uniform sampler3D tL;uniform vec2 uR,uO;uniform float uT,uN,uF,uFar,uFocus,uDark,uDot;uniform vec4 uA,uB;uniform mat4 uIP,uCW;uniform vec3 uFlags;
#define OUTL uA.x
#define GRAIN uA.y
#define SAT uA.z
#define LIFT uA.w
#define SHARP uB.x
#define CALM uB.y
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float inv(vec2 p){return (uF-texture2D(tD,p).r*(uF-uN))/(uN*uF);} // one over distance: straight across flat ground, so only real edges bend it
vec3 place(vec2 p){vec4 v=uIP*vec4(vec3(p,texture2D(tD,p).r)*2.-1.,1.);return v.xyz/v.w;}
vec4 paper(vec2 px){return texture2D(tP,px/512.);}
// things between the camera and the fox melt away in dots: no lines there
float near_(float w){return smoothstep(min(2.4,uFocus*.5),min(4.4,uFocus*.7),1./w);}
// how much of an outline is here. r is the reach in pixels. Far things fade out with the haze
float edge(vec2 p,float r){vec2 e=r/uO;float c=inv(p),a=inv(p+vec2(e.x,0.)),b=inv(p-vec2(e.x,0.)),d=inv(p+vec2(0.,e.y)),f=inv(p-vec2(0.,e.y));
 float m=max(c,max(max(a,b),max(d,f)));float k=max(abs(a+b-2.*c),abs(d+f-2.*c))/m;
 #ifndef LIGHT
 vec2 g=e*.7;float a2=inv(p+g),b2=inv(p-g),d2=inv(p+vec2(g.x,-g.y)),f2=inv(p+vec2(-g.x,g.y));m=max(m,max(max(a2,b2),max(d2,f2)));k=(k+max(abs(a2+b2-2.*c),abs(d2+f2-2.*c))/m)*.5;
 #endif
 return smoothstep(.035,.16,k)*smoothstep(uFar*.85,uFar*.18,1./m)*near_(m);}
// flat patches with clean borders: of four corners, trust the calmest
vec3 patch4(vec2 p,float r){vec2 e=r/uO;vec3 sum=vec3(0.);float ws=0.;for(int i=0;i<4;i++){vec2 s=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.)*e;
 vec3 a=texture2D(tC,p+s*.25).rgb,b=texture2D(tC,p+s*vec2(1.,.35)).rgb,c=texture2D(tC,p+s*vec2(.35,1.)).rgb;
 #ifdef LIGHT
 vec3 m=(a+b+c)/3.;vec3 v=(a*a+b*b+c*c)/3.-m*m;
 #else
 vec3 d=texture2D(tC,p+s*.8).rgb;vec3 m=(a+b+c+d)*.25;vec3 v=(a*a+b*b+c*c+d*d)*.25-m*m;
 #endif
 float w=1./(.0006+pow(max(0.,v.r+v.g+v.b),1.5)*14.);sum+=m*w;ws+=w;}return sum/ws;}
vec3 grey(vec3 c,float k){float l=lum(c);return max(vec3(0.),mix(vec3(l),c,k));}
vec3 done(vec3 c){c=grey(c,SAT);c=pow(max(c,0.),vec3(1./LIFT));
 if(uFlags.x>.5){float l=lum(c),k=mix(smoothstep(.08,.86,l),l,.3);c*=k/max(l,.02);c=grey(c,1.15);}
 if(uFlags.z>.5){vec2 q=texture2D(tM,vec2(.5)).rg;float want=q.r+q.g/255.,now=lum(textureLod(tC,vec2(.5),12.).rgb);c*=clamp((want+.02)/(now+.02),.25,1.5);c=mix(c,min(c,vec3(.93)),.8);}
 return clamp(c,0.,1.);}
`;
const LOOK=[
// 0: as the game draws it, with the sliders on top
`vec3 look(){vec2 e=1./uO;vec3 c=texture2D(tC,u).rgb;if(SHARP!=.5){vec3 b=(texture2D(tC,u+vec2(e.x,e.y)*1.2).rgb+texture2D(tC,u+vec2(-e.x,e.y)*1.2).rgb+texture2D(tC,u+vec2(e.x,-e.y)*1.2).rgb+texture2D(tC,u-e*1.2).rgb)*.25;c=mix(b,c,SHARP*2.);if(SHARP>.5)c=clamp(c,b-.25,b+.25);}
 if(GRAIN>0.)c*=1.+(paper(gl_FragCoord.xy*1.3/uDot).r-.5)*.5*GRAIN;if(OUTL>0.)c=mix(c,c*.12,edge(u,uDot*(.7+OUTL))*OUTL);return c;}`,
// 1: storybook ink
`vec3 look(){vec2 px=gl_FragCoord.xy/uDot;float boil=floor(uT*5.)*(1.-CALM);vec4 p=paper(px*.8);vec4 w=texture2D(tP,px/900.+vec2(fract(boil*.381),fract(boil*.617))*step(CALM,.5));
 vec2 q=u+(vec2(w.b,w.r)-.5)*2.2*uDot/uO;vec3 c=patch4(q,uDot*mix(6.,2.,SHARP));
 float l=lum(c),n=mix(4.5,5.5,uDark),t=l*n+(p.r-.5)*.2;float s=(floor(t)+smoothstep(.32,.68,fract(t)))/n;vec3 flat_=c*(s+.05)/(l+.05);
 vec3 sheet=mix(vec3(1.,.968,.895),vec3(.80,.85,.97),uDark*.55);
 flat_=pow(flat_,vec3(mix(.74,.82,uDark)));vec3 wash=mix(flat_,vec3(1.),mix(.16,.03,uDark))*sheet;wash=mix(wash,sheet,smoothstep(.62,1.05,s)*.45);
 // pencil strokes in the shade
 float d1=abs(fract((px.x+px.y)*.13+(w.b-.5)*1.1)-.5),shade=smoothstep(mix(.40,.2,uDark),.08,l);float st=smoothstep(.2,.04,d1+(p.r-.5)*.28);wash*=1.-st*shade*.34*min(1.,GRAIN*2.);
 float a=edge(q,uDot*(.6+OUTL*1.15)*(.65+w.b*.7)),b=0.;
 #ifndef LIGHT
 vec2 e=1.3*uDot/uO;float gx=lum(texture2D(tC,q+vec2(e.x,0.)).rgb)-lum(texture2D(tC,q-vec2(e.x,0.)).rgb),gy=lum(texture2D(tC,q+vec2(0.,e.y)).rgb)-lum(texture2D(tC,q-vec2(0.,e.y)).rgb);b=smoothstep(.2,.5,length(vec2(gx,gy)))*.55;
 #endif
 float line=max(a,b)*min(1.,OUTL*1.25)*(.72+.5*p.r);vec3 ink=mix(vec3(.17,.10,.09),vec3(.04,.05,.13),uDark);wash=mix(wash,ink,clamp(line,0.,1.));
 return wash*(1.+(p.r-.5)*.24*GRAIN-p.g*.10*GRAIN);}`,
// 2: watercolour
`vec3 look(){vec2 px=gl_FragCoord.xy/uDot;float t=uT*.35*(1.-CALM);vec4 p=paper(px*.9),w=texture2D(tP,px/1500.);vec4 w2=texture2D(tP,px/340.);
 vec2 q=u+((vec2(w.b,w2.b)-.5)*9.+vec2(sin(t+px.y*.012),cos(t*.8+px.x*.011))*.9)*uDot/uO;
 vec3 c=patch4(q,uDot*mix(9.,3.,SHARP));vec3 far_=(textureLod(tC,q+vec2(3.,1.)*uDot/uO,3.2).rgb+textureLod(tC,q-vec2(3.,1.)*uDot/uO,3.2).rgb)*.5;
 // paint is light through pigment: work with density, so layers darken like real washes
 vec3 d=-log(clamp(c,.03,.995));float pool=length(c-far_);float e=edge(q,uDot*2.2);
 float k=.66+pool*3.4*OUTL+e*1.15*OUTL;k*=1.+(w.b-.5)*1.1+(w2.b-.5)*.6;k*=1.+(p.r-.5)*.9*GRAIN*smoothstep(.02,.5,lum(d));
 d*=max(.12,k)*mix(1.,.86,uDark);vec3 sheet=vec3(.995,.98,.945)*(1.-(.5-p.r)*.12*GRAIN);
 vec3 o=sheet*exp(-d);
 // dry paper at the rim of the page
 vec2 b=min(u,1.-u)*uO/uDot;float rim=smoothstep(2.,15.,min(b.x,b.y)+(w2.b-.5)*26.+(p.r-.5)*10.);return mix(sheet,o,rim);}`,
// 3: pixel. The buffer is already small: read single dots, add an ordered pattern, then pick from the land's own box of colors
`float bayer(ivec2 p){p&=3;int i=p.x+p.y*4;int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);return (float(m[i])+.5)/16.-.5;}
vec3 look(){ivec2 s=ivec2(uR),p=clamp(ivec2(gl_FragCoord.xy*uR/uO),ivec2(1),s-2);vec3 c=texelFetch(tC,p,0).rgb;
 #define W(a) ((uF-texelFetch(tD,p+a,0).r*(uF-uN))/(uN*uF))
 float w=W(ivec2(0)),m=max(max(W(ivec2(1,0)),W(ivec2(-1,0))),max(W(ivec2(0,1)),W(ivec2(0,-1))));float e=smoothstep(.12,.3,1.-w/m)*smoothstep(uFar*.7,uFar*.15,1./m);
 c=grey(c,SAT);c=pow(max(c,0.),vec3(1./LIFT));c*=1.-e*.62*min(1.,OUTL*1.5);c+=bayer(p)*.13*GRAIN;return texture(tL,clamp(c,0.,1.)*(31./32.)+.5/32.).rgb;}`,
// 4: clay
`vec3 look(){vec2 px=gl_FragCoord.xy/uDot;float dist=1./inv(u);float blur=smoothstep(.0,1.,abs(log(dist/uFocus))*.75-.42)+smoothstep(.30,.0,u.y)*.35+smoothstep(.62,1.,u.y)*.45;blur=clamp(blur,0.,1.)*mix(1.5,.5,SHARP);
 vec3 c;float lod=blur*2.6;if(blur>.04){vec2 r=blur*7.*uDot/uO;c=vec3(0.);float a=h2(gl_FragCoord.xy)*.6;for(int i=0;i<TAPS;i++){float f=(float(i)+.5)/float(TAPS);a+=2.399963;c+=textureLod(tC,u+vec2(cos(a),sin(a))*sqrt(f)*r,max(0.,lod-.6)).rgb;}c/=float(TAPS);}else c=texture2D(tC,u).rgb;
 float near=1.-smoothstep(0.,.6,blur);if(dist<uF*.7){
  // round off the light: hollows go dark, bumps catch light
  float R=clamp(uFocus/dist,.25,2.)*9.*uDot;vec2 e=R/uO;float w=inv(u);float hol=(inv(u+vec2(e.x,0.))+inv(u-vec2(e.x,0.))+inv(u+vec2(0.,e.y))+inv(u-vec2(0.,e.y)))/(4.*w)-1.;c*=1.-clamp(hol,-.05,.22)*1.7*OUTL*1.6;
  vec3 v=place(u),vx=place(u+vec2(1.,0.)/uR),vy=place(u+vec2(0.,1.)/uR),vz=place(u-vec2(1.,0.)/uR),vw=place(u-vec2(0.,1.)/uR);vec3 dx=abs(vx.z-v.z)<abs(v.z-vz.z)?vx-v:v-vz,dy=abs(vy.z-v.z)<abs(v.z-vw.z)?vy-v:v-vw;vec3 n=mat3(uCW)*normalize(cross(dx,dy));vec3 W=(uCW*vec4(v,1.)).xyz;
  vec3 b=abs(n);vec2 g=b.y>b.x&&b.y>b.z?W.xz:b.x>b.z?W.zy:W.xy;float fade=near*smoothstep(26.,5.,dist);
  vec4 a0=texture2D(tP,g*.42),a1=texture2D(tP,g*.42+vec2(.0016,.0016));float bump=(a0.a-a1.a)*.85+(a0.b-a1.b)*5.;c*=1.+bump*GRAIN*fade*1.1;c*=1.+(texture2D(tP,g*.11).b-.5)*.4*GRAIN;
  float rim=pow(1.-clamp(dot(normalize(-v),normalize(cross(dx,dy))),0.,1.),3.);c+=vec3(1.,.93,.84)*rim*.10*near;}
 float l=lum(c);c=mix(c,vec3(l)*vec3(1.05,1.,.93),.06);return c*(1.2-.3*l)+vec3(.05,.042,.034);}`,
// 5: neon night. tE holds the lines from the first pass, with ready made blurred copies
`vec3 glow(vec2 p,float l){vec2 e=exp2(l)*.55/uO;return (textureLod(tE,p+e,l).rgb+textureLod(tE,p-e,l).rgb+textureLod(tE,p+vec2(e.x,-e.y),l).rgb+textureLod(tE,p+vec2(-e.x,e.y),l).rgb)*.25;}
vec3 look(){vec3 c=texture2D(tC,u).rgb;float l=lum(c);float hot=smoothstep(.62,.95,l)*(1.-.85*step(.9999,texture2D(tD,u).r))*(max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)));float fire=smoothstep(.9,1.,max(c.r,c.b))*smoothstep(.35,.7,max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)));hot=max(hot,fire*1.2);vec3 base=mix(vec3(.020,.014,.062),vec3(.12,.075,.27),l)*(.5+l*.95)+c*(.10+.45*max(0.,1.-OUTL*1.4))+c*c*hot*.7; // without lines the things themselves get lighter, so the way stays visible

 vec3 g=textureLod(tE,u,0.).rgb*1.25+glow(u,1.5)*.55+glow(u,3.)*.62+glow(u,4.6)*mix(.95,.45,SHARP);g*=mix(1.,.6,uFlags.z);vec3 o=base+g;o+=max(0.,lum(g)-.75)*.5;
 vec2 px=gl_FragCoord.xy/uDot;o*=1.-GRAIN*.35*(.5+.5*cos(px.y*2.1));return o/(1.+max(vec3(0.),o-.7)*.55);}`,
// 6: paper cut
`vec3 look(){vec2 px=gl_FragCoord.xy/uDot;vec4 p=paper(px*.75);vec2 q=u+(texture2D(tP,px/420.).rb-.5)*1.6*uDot/uO;vec3 c=patch4(q,uDot*mix(6.,2.,SHARP));
 float l=lum(c),n=mix(4.,4.8,uDark),f=l*n;bool land=texture2D(tC,u).a<.75;float fw=clamp(fwidth(f),.004,.1);float s=(floor(f)+smoothstep(.5-fw,.5+fw,fract(f))+.12)/n;if(land)s=mix(s,l*.9+.05,.8);c*=(s+.04)/(l+.04);c=pow(c,vec3(.84));
 // hills are piled up from sheets of card: every step up is a new sheet with a lip and a shadow under it
 if(land){float y=(uCW*vec4(place(u),1.)).y/1.15+(texture2D(tP,px/420.).b-.5)*.05,g=fract(y),wide=fwidth(y),near=smoothstep(uFar*.6,uFar*.15,1./inv(u))*smoothstep(.5,.12,wide);c*=1.+(mod(floor(y),3.)-1.)*.07;c*=1.-smoothstep(1.-min(.34,wide*9.),1.,g)*.34*near;c=mix(c,mix(c,vec3(1.,.985,.95),.5),smoothstep(wide*2.4,wide*1.2,g)*near*min(1.,OUTL*1.3));}
 // shade of the sheet in front: look towards the light, is something nearer there
 float w=inv(q),sh=0.;float reach=8.*uDot;for(int i=1;i<=TAPS;i++){float k=float(i)/float(TAPS);vec2 o=vec2(-.62,.78)*reach*k*2./uO;float z=inv(q+o);sh=max(sh,smoothstep(.05,.2,1.-w/z)*(1.-k*.75)*smoothstep(uFar*.9,uFar*.12,1./z));}
 c*=1.-sh*.62*mix(1.,.8,uDark);
 // the cut side of the card catches light
 vec2 r=vec2(-.6,.8)*2.1*uDot/uO;float z=inv(q+r);float cut=smoothstep(.06,.2,1.-z/w)*smoothstep(uFar*.6,uFar*.1,1./w);c=mix(c,mix(c,vec3(1.,.985,.95),.75),cut*min(1.,OUTL*1.3));
 float tooth=(p.r-paper(px*.75+vec2(1.2,-1.2)).r);return c*(1.+tooth*.75*GRAIN+p.g*.13*GRAIN+(p.b-.5)*.14*GRAIN);}`,
// 7: stitched. Rows of short threads; each thread has one colour and a round shine. Slopes choose the way the thread runs
`vec4 thread(vec2 px,float a,float wide,float len){float ca=cos(a),sa=sin(a);vec2 g=vec2(ca*px.x+sa*px.y,-sa*px.x+ca*px.y);float row=floor(g.y/wide);float off=h2(vec2(row,a*7.))*len;float col=floor((g.x+off)/len);vec2 f=vec2(fract((g.x+off)/len),fract(g.y/wide));
 vec2 m=vec2((col+.5)*len-off,(row+.5)*wide);vec2 c=vec2(ca*m.x-sa*m.y,sa*m.x+ca*m.y);float round_=1.-pow(abs(f.y-.5)*2.,2.2);float end=smoothstep(0.,.10,f.x)*smoothstep(1.,.90,f.x);float twist=.5+.5*sin((f.x*len+f.y*wide*1.1)*2.1);return vec4(c,(.66+.34*round_)*(.84+.16*end)*(1.-.10*twist),h2(vec2(col,row)));}
vec3 look(){vec2 px=gl_FragCoord.xy/uDot;float size=mix(5.4,2.8,SHARP);
 // choose direction on a coarse grid of small patches so that rows stay together
 float d=texture2D(tD,u).r;float w=inv(u);vec2 e=5.*uDot/uO;float gx=(inv(u+vec2(e.x,0.))-inv(u-vec2(e.x,0.)))/w,gy=(inv(u+vec2(0.,e.y))-inv(u-vec2(0.,e.y)))/w;
 float a=d>.9999?.06:abs(gx)<.006?.32:gx>0.?.95:-.95;vec4 t=thread(px,a,size,size*3.4);vec2 q=t.xy*uDot/uO;
 vec3 c=texture2D(tC,q).rgb;float wq=inv(q);if(abs(1.-min(w,wq)/max(w,wq))>.06)c=texture2D(tC,u).rgb;c=mix(c,texture2D(tC,mix(q,u,.8)).rgb,clamp(length(c-texture2D(tC,u).rgb)*2.5,.35,.85)); // a thread stops at the edge of its thing
 float l=lum(c);c*=(floor(l*10.)+.7)/10./(l+.02)*.15+.85;c=pow(c,vec3(.9));c*=1.+(t.w-.5)*.26*GRAIN;c*=mix(1.,t.z*1.2,min(1.,.35+GRAIN));
 float ed=edge(u,uDot*(1.+OUTL*1.6));float dash=.72+.28*sin((px.x+px.y)*.9);c=mix(c,c*vec3(.22,.17,.24),ed*OUTL*1.3*dash);return c;}`,
// 8: comic. Flat steps of color, dots in the shade that stay on the page, one bold line
`float dots(vec2 px,float a,float s,float v){float c=cos(a),n=sin(a);vec2 g=vec2(c*px.x+n*px.y,-n*px.x+c*px.y)/s;return smoothstep(.09,-.09,length(fract(g)-.5)-sqrt(clamp(v,0.,1.))*.62);}
vec3 look(){vec2 px=gl_FragCoord.xy/uDot;vec3 c=patch4(u,uDot*mix(6.,2.2,SHARP));float l=lum(c),n=3.4,f=l*n;float s=(floor(f)+smoothstep(.44,.56,fract(f))+.32)/n;vec3 k=c*(s+.03)/(l+.03);k=pow(clamp(k,0.,1.),vec3(.8));
 float shade=smoothstep(.52,.12,l);k=mix(k,k*vec3(.45,.4,.62),dots(px,.6,6.2,shade*.75)*min(1.,GRAIN*1.7)*step(.02,shade));k=mix(k,mix(k,vec3(1.,.98,.9),.55),dots(px,.6,6.2,smoothstep(.72,1.,l)*.5)*GRAIN);
 float a=edge(u,uDot*(1.1+OUTL*2.1));vec2 e=1.5*uDot/uO;float gx=lum(texture2D(tC,u+vec2(e.x,0.)).rgb)-lum(texture2D(tC,u-vec2(e.x,0.)).rgb),gy=lum(texture2D(tC,u+vec2(0.,e.y)).rgb)-lum(texture2D(tC,u-vec2(0.,e.y)).rgb);float b=smoothstep(.26,.5,length(vec2(gx,gy)))*.8;return mix(k,vec3(.05,.03,.08),clamp(max(a,b)*OUTL*1.5,0.,1.));}`,
// 9: woodcut. Grooves run with the slope of the light; what is dark keeps its wood. One warm ink lies under the black
`vec3 look(){vec2 px=gl_FragCoord.xy/uDot;vec4 p=paper(px*.8),w=texture2D(tP,px/760.);vec3 c=patch4(u,uDot*mix(7.,3.,SHARP));float l=pow(lum(c),.82);
 vec2 e=7.*uDot/uO;float gx=lum(textureLod(tC,u+vec2(e.x,0.),0.).rgb)-lum(textureLod(tC,u-vec2(e.x,0.),0.).rgb),d=texture2D(tD,u).r;float a=d>.9999?.0:.55*sign(gx+.0001)*step(.03,abs(gx))+.12;float g=(-sin(a)*px.x+cos(a)*px.y)*.46+(w.b-.5)*5.5+(w.r-.5)*.5;
 float line=abs(fract(g/1.55)-.5)*2.;float ink=smoothstep(.0,.16,line-(l*1.32-.12)+(p.r-.5)*.3*GRAIN);ink=max(ink,smoothstep(.2,.1,l));ink=min(ink,1.-smoothstep(.74,.86,l));ink=max(ink,edge(u,uDot*(1.+OUTL*1.7))*OUTL*1.4);
 float hi=max(c.r,max(c.g,c.b)),lo=min(c.r,min(c.g,c.b)),warm=smoothstep(.14,.34,c.r-c.g*.92-.02)*smoothstep(.12,.3,hi-lo),cool=smoothstep(.02,.14,c.b-c.r);vec3 sheet=mix(vec3(.96,.92,.82),vec3(.62,.68,.78),uDark*.6);vec3 second=mix(sheet,vec3(.86,.36,.16),warm*.86);second=mix(second,vec3(.36,.56,.62),cool*.7);second=mix(second,vec3(.80,.72,.42),(1.-warm)*smoothstep(.12,.34,min(c.r,c.g)-c.b)*(1.-smoothstep(.72,.95,l))*.8);second=mix(second,vec3(.50,.60,.38),smoothstep(-.02,.07,c.g-c.r)*smoothstep(.02,.1,c.g-c.b)*.85);
 second*=1.-(.5-p.r)*.2*GRAIN;return mix(second,vec3(.10,.07,.09),clamp(ink,0.,1.)*(.95-.16*p.g*GRAIN));}`,
// 10: risograph. Pink, blue and yellow, each a sheet of its own, laid down a little beside the others
`float drum(vec2 px,float a,float v){float c=cos(a),n=sin(a);vec2 g=vec2(c*px.x+n*px.y,-n*px.x+c*px.y)/3.7;return smoothstep(.2,-.2,length(fract(g)-.5)-sqrt(clamp(v,0.,1.))*.72);}
vec3 look(){vec2 px=gl_FragCoord.xy/uDot,o=uDot/uO;vec4 p=paper(px*.95),w=texture2D(tP,px/520.);vec3 a=patch4(u+vec2(2.2,-1.2)*o,uDot*mix(4.,1.6,SHARP)),b=patch4(u+vec2(-1.8,1.4)*o,uDot*mix(4.,1.6,SHARP)),c=patch4(u,uDot*mix(4.,1.6,SHARP));
 a=grey(a,1.7);b=grey(b,1.7);c=grey(c,1.6);float pink=1.-min(1.,a.g*1.22),blue=1.-min(1.,b.r*1.16),yel=(1.-min(1.,c.b*1.2));blue=max(blue,(1.-lum(b))*.62-.06);float worn=.82+.3*w.b-.35*GRAIN*step(.72,p.r);
 vec3 s=vec3(.975,.955,.915);s*=mix(vec3(1.),vec3(1.,.86,.12),drum(px,.0,yel*yel*1.25)*worn);s*=mix(vec3(1.),vec3(1.,.22,.46),drum(px,1.3,pink*pink*1.35)*worn);s*=mix(vec3(1.),vec3(.05,.36,.78),drum(px,.75,blue*blue*1.35)*worn);
 float ed=edge(u+vec2(1.,1.)*o,uDot*(1.+OUTL*1.4))*OUTL;return mix(s,s*vec3(.16,.26,.5),ed*1.4);}`,
// 11: blueprint. Lines by depth, a grid on the ground, hatching where it is dark
`vec3 look(){vec2 px=gl_FragCoord.xy/uDot;vec4 p=paper(px*.8),w=texture2D(tP,px/900.);vec3 c=texture2D(tC,u).rgb;float l=lum(c),d=texture2D(tD,u).r;vec3 sheet=mix(vec3(.07,.24,.50),vec3(.10,.31,.60),w.b)*(1.-(.5-p.r)*.22*GRAIN);
 vec2 g=abs(fract(px/18.)-.5),G=abs(fract(px/90.)-.5);float grid=smoothstep(.46,.5,max(g.x,g.y))*.10+smoothstep(.492,.5,max(G.x,G.y))*.16;
 float a=max(edge(u,uDot*(.7+OUTL*.9)),edge(u+(w.rb-.5)*2.*uDot/uO,uDot*(.6+OUTL*.6))*.55);vec2 e=1.1*uDot/uO;vec3 gx=texture2D(tC,u+vec2(e.x,0.)).rgb-texture2D(tC,u-vec2(e.x,0.)).rgb,gy=texture2D(tC,u+vec2(0.,e.y)).rgb-texture2D(tC,u-vec2(0.,e.y)).rgb;float b=smoothstep(.16,.42,length(gx)+length(gy))*.6;
 float h=smoothstep(.28,.08,abs(fract((px.x-px.y)*.11)-.5))*smoothstep(.42,.12,l)*.34*step(d,.9999);
 if(d<.9999){vec3 W=(uCW*vec4(place(u),1.)).xyz;float dist=1./inv(u);vec2 q=abs(fract(W.xz/4.)-.5),fw=fwidth(W.xz/4.);float ln=max(smoothstep(.5-fw.x*1.3,.5,q.x),smoothstep(.5-fw.y*1.3,.5,q.y));grid+=ln*.24*smoothstep(uFar*.55,uFar*.05,dist)*step(max(fw.x,fw.y),.3);}
 float line=clamp(max(a,b)*OUTL*1.35+h+grid,0.,1.);return mix(sheet+l*vec3(.05,.10,.14),vec3(.90,.96,1.),line*(.8+.3*p.r));}`,
// 12: stained glass. Every piece takes one color from the world behind it
`vec2 hh(vec2 p){return vec2(h2(p),h2(p+19.7));}
vec3 look(){vec2 px=gl_FragCoord.xy/uDot;float size=mix(24.,11.,SHARP);float w0=inv(u);float near=clamp(uFocus*w0*.9,.55,1.5);vec2 g=px/size,c=floor(g),f=fract(g);float d1=9.,d2=9.;vec2 at=vec2(0.);
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(float(x),float(y)),q=o+.15+.7*hh(c+o)-f;float d=dot(q,q);if(d<d1){d2=d1;d1=d;at=c+o+.15+.7*hh(c+o);}else if(d<d2)d2=d;}
 vec2 m=at*size*uDot/uO;vec3 k=textureLod(tC,m,2.2).rgb;vec3 own=texture2D(tC,u).rgb;k=mix(k,own,smoothstep(.10,.5,length(k-own))*.75);float wq=inv(clamp(m,.001,.999));k=mix(k,own,step(.12,abs(1.-min(w0,wq)/max(w0,wq)))*.7);
 k=pow(clamp(k,0.,1.),vec3(.86));k=grey(k,1.3);float l=lum(k);k*=.86+.34*h2(at*3.1);vec4 p=paper(px*.5+at*17.);k*=1.+(p.b-.5)*.9*GRAIN+(p.r-.5)*.16*GRAIN;k+=k*k*smoothstep(.35,.9,l)*.35;
 float lead=1.-smoothstep(.05,.13,sqrt(d2)-sqrt(d1));lead=max(lead*.92,edge(u,uDot*(1.+OUTL*2.))*OUTL*1.5);float rim=smoothstep(.13,.22,sqrt(d2)-sqrt(d1));return mix(k*(.8+.2*rim),vec3(.055,.05,.07),clamp(lead,0.,1.));}`,
// 13: chalk on a blackboard. Light is put on, dark is only left out
`vec3 look(){vec2 px=gl_FragCoord.xy/uDot;float boil=floor(uT*4.)*(1.-CALM)*step(CALM,.5);vec4 p=paper(px*.9),w=texture2D(tP,px/620.),s=texture2D(tP,px/vec2(210.,64.)+boil*.13);vec2 q=u+(w.rb-.5)*2.4*uDot/uO;vec3 c=patch4(q,uDot*mix(6.,2.4,SHARP));float l=lum(c);
 vec3 board=mix(vec3(.085,.15,.13),vec3(.13,.205,.18),w.b)*(1.+(w.b-.5)*.5);board+=smoothstep(.55,.8,texture2D(tP,px/vec2(900.,260.)).b)*.03;
 float tooth=p.r*.75+s.r*.45;float put=smoothstep(.80,1.16,l*1.0+tooth*.62)*.8;float st=smoothstep(.34,.05,abs(fract((px.x*.8+px.y)*.085+(w.b-.5)*.9)-.5))*smoothstep(.10,.42,l)*.55*smoothstep(.35,.7,tooth);
 vec3 stick=mix(vec3(lum(c)),c,1.5);stick=pow(clamp(stick/(max(stick.r,max(stick.g,stick.b))+.05),0.,1.),vec3(.8));stick=mix(stick,vec3(1.,.98,.93),.34);
 float a=max(edge(q,uDot*(.9+OUTL*1.2)),edge(u-(w.br-.5)*3.*uDot/uO,uDot*.9)*.5)*OUTL*1.35*smoothstep(.12,.5,tooth);vec3 o=mix(board,stick*(.62+.4*l),clamp(put+st,0.,1.)*min(1.,.5+GRAIN));return mix(o,vec3(.98,.97,.92),clamp(a,0.,1.));}`,
// 14: typed. Every letter stands for how much light there is, in the color of its place
`float glyph(vec2 f,float v){f=(f-.5)*2.;float r=9.;if(v<.12)return 0.;if(v<.24)r=length(f-vec2(0.,-.55))-.12;else if(v<.36)r=max(abs(f.y)-.10,abs(f.x)-.5);else if(v<.48)r=min(max(abs(f.y)-.10,abs(f.x)-.5),max(abs(f.x)-.12,abs(f.y)-.42));else if(v<.60)r=abs(length(f*vec2(1.,.8))-.46)-.12;else if(v<.72)r=min(max(abs(abs(f.y)-.24)-.09,abs(f.x)-.58),max(abs(abs(f.x)-.24)-.09,abs(f.y)-.64));else if(v<.86)r=min(min(max(abs(abs(f.x)-.4)-.12,abs(f.y)-.7),max(abs(f.y)-.12,abs(f.x)-.4)),max(abs(f.y-.6)-.11,abs(f.x)-.4));else r=max(abs(f.x)-.62,abs(f.y)-.74);return smoothstep(.10,-.06,r);}
vec3 look(){vec2 px=gl_FragCoord.xy/uDot;float s=mix(17.,9.5,SHARP);vec2 cell=vec2(s*.64,s),c=floor(px/cell),f=fract(px/cell);vec2 m=(c+.5)*cell*uDot/uO;vec3 k=textureLod(tC,m,1.6).rgb;float l=pow(lum(k),.8);float e=edge(m,uDot*(2.+OUTL*2.));l=clamp(l*(1.-e*OUTL)+(h2(c)-.5)*.05,0.,1.);float g=glyph(f,l);vec4 p=paper(px*.8);
 vec3 hue=k/(max(k.r,max(k.g,k.b))+.04);hue=mix(vec3(1.),hue,.86);vec3 page=vec3(.055,.065,.075)*(1.+(p.r-.5)*.3*GRAIN)+k*.07;return page+hue*g*(.62+.6*l);}`,
// 15: oil paint. Strokes lie across the way the light changes, thick where it is bright
`vec3 look(){vec2 px=gl_FragCoord.xy/uDot;vec3 sum=vec3(0.);float ws=0.,ridge=0.;float t=0.;float near=clamp(uFocus*inv(u),.5,1.3);
 for(int k=0;k<3;k++){float s=mix(15.,8.,SHARP)*(k==0?1.7:k==1?1.:.62);vec2 g=px/s+float(k)*7.3,c=floor(g);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 id=c+vec2(float(x),float(y));vec2 o=id+vec2(h2(id+float(k)),h2(id+31.+float(k)));vec2 m=(o-float(k)*7.3)*s*uDot/uO;vec2 e=5.*uDot/uO;
   float gx=lum(textureLod(tC,m+vec2(e.x,0.),1.5).rgb)-lum(textureLod(tC,m-vec2(e.x,0.),1.5).rgb),gy=lum(textureLod(tC,m+vec2(0.,e.y),1.5).rgb)-lum(textureLod(tC,m-vec2(0.,e.y),1.5).rgb);float a=length(vec2(gx,gy))>.02?atan(gy,gx)+1.5708:.35+(h2(id+5.)-.5)*.7;
   vec2 d=(g-o);float ca=cos(a),sa=sin(a);d=vec2(ca*d.x+sa*d.y,-sa*d.x+ca*d.y);float b=smoothstep(1.,.72,length(d*vec2(.82,2.1)));if(b<=0.)continue;vec3 q=textureLod(tC,m,.6).rgb;vec3 own=texture2D(tC,u).rgb;float stay=1.-smoothstep(.10,.34,length(q-own))*(k==2?.96:.8);float order=h2(id+71.+float(k))+float(k)*1.2;float wt=b*stay*exp(order*3.2);float hair=.5+.5*sin(d.y*46.+h2(id)*9.);sum+=q*(1.+(h2(id+3.)-.5)*.16*GRAIN)*wt;ridge+=(hair-.5)*wt;ws+=wt;}}
 vec3 c=ws>.001?sum/ws:texture2D(tC,u).rgb;ridge/=max(ws,.001);float l=lum(c);c=pow(max(c,0.),vec3(.93));c*=1.+ridge*(.10+.26*l)*GRAIN*1.3;vec4 p=paper(px*.7);c*=1.-(p.g*.10+(.5-p.r)*.08)*GRAIN;return mix(c,c*.35,edge(u,uDot*1.4)*OUTL*.7);}`
];
// first pass of neon: thin coloured lines
const LINES=`void main(){vec3 c=texture2D(tC,u).rgb;float r=uDot*(.75+OUTL*.6);
 #ifdef LIGHT
 r=max(r*1.5,1.6*uO.x/uR.x);
 #endif
 float a=edge(u,r);vec2 e=1.2*uDot/uO;vec3 gx=texture2D(tC,u+vec2(e.x,0.)).rgb-texture2D(tC,u-vec2(e.x,0.)).rgb,gy=texture2D(tC,u+vec2(0.,e.y)).rgb-texture2D(tC,u-vec2(0.,e.y)).rgb;
 float w=max(inv(u),max(max(inv(u+vec2(e.x,0.)),inv(u-vec2(e.x,0.))),max(inv(u+vec2(0.,e.y)),inv(u-vec2(0.,e.y)))));float b=smoothstep(.16,.5,length(gx)+length(gy))*.6*smoothstep(uFar*.5,uFar*.08,1./w)*near_(w);
 vec3 s=(c+texture2D(tC,u+e*2.).rgb+texture2D(tC,u-e*2.).rgb+texture2D(tC,u+vec2(e.x,-e.y)*2.).rgb+texture2D(tC,u+vec2(-e.x,e.y)*2.).rgb)/5.;float hi=max(s.r,max(s.g,s.b)),lo=min(s.r,min(s.g,s.b)),sat=(hi-lo)/(hi+.01);
 vec3 hue=pow((s-lo*.92)/(hi-lo*.92+.01),vec3(1.25));vec3 cold=mix(vec3(.15,.85,1.),vec3(1.,.25,.85),smoothstep(.25,.75,u.x*.35+u.y*.75));hue=mix(cold,hue,smoothstep(.12,.45,sat));
 gl_FragColor=vec4(hue*max(a,b)*OUTL*1.35,1.);}`;
const METER=`varying vec2 u;uniform sampler2D tC,tM;uniform float uStep;void main(){float now=dot(textureLod(tC,vec2(.5),12.).rgb,vec3(.299,.587,.114));vec2 q=texture2D(tM,vec2(.5)).rg;float was=q.r+q.g/255.;float v=clamp(uStep<0.?now:was+clamp(now-was,-uStep,uStep),0.,.999);float hi=floor(v*255.)/255.;gl_FragColor=vec4(hi,(v-hi)*255.,0.,1.);}`;

// a slider at the middle gives the style's own value; the ends give none and full
const slide=(base,v)=>v<=.5?base*v*2:base+(1-base)*(v-.5)*2;
const lab=(r,g,b)=>{const f=c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4;r=f(r);g=f(g);b=f(b);const l=Math.cbrt(.4122*r+.5363*g+.0515*b),m=Math.cbrt(.2119*r+.6807*g+.1074*b),s=Math.cbrt(.0883*r+.2817*g+.63*b);return[.2105*l+.7936*m-.0041*s,1.978*l-2.4286*m+.4506*s,.0259*l+.7828*m-.8087*s]};

export class Styles{
  constructor(view,name='fluffy',values){
    this.view=view;this.r=view.r;this.quality=view.small?'light':'full';this.values={...defaults(),...values};this.name=STYLES[name]?name:'fluffy';
    this.size=new T.Vector2();this.programs=new Map();this.quad=new T.Mesh(new T.PlaneGeometry(2,2));this.quad.frustumCulled=false;this.flatScene=new T.Scene();this.flatScene.add(this.quad);this.flatScene.matrixAutoUpdate=false;this.flatCam=new T.OrthographicCamera(-1,1,1,-1,0,1);
    const v=x=>({value:x});this.u={tC:v(null),tD:v(null),tP:v(null),tE:v(null),tM:v(null),tL:v(null),uR:v(new T.Vector2()),uO:v(new T.Vector2()),uT:view.time,uN:v(.1),uF:v(700),uFar:v(170),uFocus:v(7),uDark:v(0),uDot:v(1),uA:v(new T.Vector4()),uB:v(new T.Vector4()),uIP:v(new T.Matrix4()),uCW:v(new T.Matrix4()),uFlags:v(new T.Vector3()),uStep:v(0)};
    this.undo=[];this.lost=()=>{this.sheet?.dispose();this.sheet=null;this.paletteKey=''};this.r.domElement.addEventListener('webglcontextrestored',this.lost);
  }
  get style(){return STYLES[this.name]}
  get plain(){const v=this.values;return this.style.id===0&&!v.contrast&&!v.flash&&['outline','grain','colour','bright','sharp'].every(k=>v[k]===.5)}
  set(name){if(!STYLES[name])return false;const old=this.style;this.name=name;this.restore();const v=this.view;v.fluffy=this.style.fur;if(v.w&&v.scene&&old.fur!==this.style.fur)v.show(v.w,v.wear);return true}
  tune(values){const marks=this.values.markers;for(const s of SLIDERS)if(Number.isFinite(values?.[s.id]))this.values[s.id]=Math.min(1,Math.max(0,values[s.id]));for(const c of CHOICES)if(typeof values?.[c.id]==='boolean')this.values[c.id]=values[c.id];if(marks!==this.values.markers)this.restore();return{...this.values}}
  // ---- small, reversible changes to the scene itself: less grass, round clay, clear markers
  dress(scene){
    this.scene=scene;const S=this.style,V=this.view,keep=(o,k,x)=>{const was=o[k];o[k]=x;this.undo.push(()=>{o[k]=was})},redo=m=>{m.needsUpdate=true;this.undo.push(()=>{m.needsUpdate=true})};
    const g=V.grass;if(g&&S.id){keep(g,'count',Math.floor(g.count*S.grass));keep(g,'visible',S.grass>0);
      // blades draw over the ground but leave no depth, so they get colour and no outline of their own
      if(!S.inkGrass&&V.wa){keep(g.material,'transparent',true);keep(g.material,'depthWrite',false);keep(g,'renderOrder',-1);keep(V.wa,'renderOrder',-2);redo(g.material)}}
    // the ground marks itself in the unused fourth channel, so the pass can tell it from the things on it
    if(S.layers&&V.ground){const m=V.ground.material,was=m.onBeforeCompile;keep(m,'onBeforeCompile',x=>{was(x);x.fragmentShader=x.fragmentShader.replace(/}\s*$/,'gl_FragColor.a=.5;}')});keep(m,'customProgramCacheKey',()=>'ground-marked');redo(m)}
    if(S.round&&V.sets){const m=V.material();keep(m,'flatShading',false);redo(m);for(const s of V.sets)for(const k of ['normal','color']){const G=s.im.geometry,a=G.getAttribute(k),b=this.smooth(G,k);G.setAttribute(k,b);this.undo.push(()=>G.setAttribute(k,a))}}
    if(this.values.markers){for(const [m,from,to] of [[V.pillar,'vec4(1.,.78,.4,(1.-y)*(1.-y)*(.2+.06*sin(t*3.-y*20.)))','vec4(.25,.62,1.,(1.-y)*(1.-y)*(.12+.5*step(.5,fract(y*13.-t*.25))))'],[V.ribbon,'vec4(1.,.62,.3,1.)','vec4(.3,.68,1.,1.)']])if(m){keep(m.material,'fragmentShader',m.material.fragmentShader.replace(from,to));redo(m.material)}
      if(V.eyes)for(const m of V.eyes)this.undo.push(()=>{m.material.opacity=.2})}
  }
  restore(){for(const f of this.undo.reverse())f();this.undo=[];this.scene=null}
  // average normals and colours of corners that touch, so folded shapes look rolled. Kept for the next time
  smooth(G,k){const a=G.getAttribute(k),C=this.soft??=new WeakMap();if(C.has(a))return C.get(a);const P=G.getAttribute('position'),m=new Map(),n=a.count,id=new Int32Array(n),sum=[];for(let i=0;i<n;i++){const key=`${Math.round(P.getX(i)*500)},${Math.round(P.getY(i)*500)},${Math.round(P.getZ(i)*500)}`;let j=m.get(key);if(j===undefined){m.set(key,j=sum.length);sum.push([0,0,0,0])}id[i]=j;const s=sum[j];s[0]+=a.getX(i);s[1]+=a.getY(i);s[2]+=a.getZ(i);s[3]++}
    const out=new Float32Array(n*3);for(let i=0;i<n;i++){const s=sum[id[i]],l=k==='normal'?Math.hypot(s[0],s[1],s[2])||1:s[3];for(let c=0;c<3;c++)out[i*3+c]=s[c]/l}const b=new T.BufferAttribute(out,3);C.set(a,b);return b}
  // the land's own box of colors, as a small cube that answers "which of ours is nearest"
  palette(){const V=this.view,w=V.w;if(!w)return;const key=[w.place,w.time,w.star?.hue,this.values.markers].join();if(key===this.paletteKey)return;this.paletteKey=key;
    const E=V.eraTo,G=w.terrain,S=w.sky,hex=c=>'#'+c.getHexString(),land=[G.low,G.high,G.path,G.steep,G.sea],sky=E?[hex(E.a),hex(E.b)]:[S.top,S.edge],box=[],c=new T.Color(),add=(h,k,to='#000000')=>{c.set(h);const o={},q={};c.getRGB(o,T.SRGBColorSpace);new T.Color(to).getRGB(q,T.SRGBColorSpace);box.push([o.r,o.g,o.b].map((x,i)=>x+([q.r,q.g,q.b][i]-x)*k))};
    const sun=new T.Color(E?hex(E.c):S.sun),air=new T.Color(sky[0]).lerp(new T.Color('#ffffff'),.35),lit=new T.Color(),a=new T.Color();
    // the land's colours as its own sun and sky light them, from full sun down to deep shade
    for(const h of land)for(const [q,f] of [[.95,1],[.6,1],[.28,.9],[0,.85],[0,.4]]){lit.set(h);V.shift?.(lit);a.setRGB(sun.r*S.power*q+air.r*S.fill*1.25*f,sun.g*S.power*q+air.g*S.fill*1.25*f,sun.b*S.power*q+air.b*S.fill*1.25*f).multiplyScalar(.357);lit.multiply(a);const gr=lit.r*.3+lit.g*.59+lit.b*.11,m=x=>Math.min(1,Math.max(0,gr+(x-gr)*1.25));lit.setRGB(m(lit.r),m(lit.g),m(lit.b));add('#'+lit.getHexString(),0)}for(const h of land.slice(0,3))add(h,.3,'#fff3c8');for(const h of sky){add(h,0);add(h,.35,'#ffffff');add(h,.4,'#141031')}add(sky[1],.5,sky[0]);add(sky[1],.75,'#ffffff');
    for(const h of ['#f07a22','#c4501a','#7a2c18','#ffb45a','#e0621a','#a84e16','#d98a3a','#fff4dd','#e2cfae','#17121f','#3a2c3c','#c8402e','#ffd75a','#5fd0e0','#8f6bd8','#2f6b46','#58a04c','#8a5a34','#5c5f70'])add(h,0);if(this.values.markers)add(MARKERS.friendly.goal,0);
    const L=box.map(x=>lab(...x)),n=32,d=new Uint8Array(n**3*4);let i=0;for(let b=0;b<n;b++)for(let g=0;g<n;g++)for(let r=0;r<n;r++){const q=lab(r/31,g/31,b/31);let best=9,at=0;for(let k=0;k<L.length;k++){const x=L[k],e=(q[0]-x[0])**2+((q[1]-x[1])**2+(q[2]-x[2])**2)*2.2;if(e<best){best=e;at=k}}for(let k=0;k<3;k++)d[i++]=Math.round(box[at][k]*255);d[i++]=255}
    this.u.tL.value?.dispose();const t=this.u.tL.value=new T.Data3DTexture(d,n,n,n);t.format=T.RGBAFormat;t.type=T.UnsignedByteType;t.minFilter=t.magFilter=T.NearestFilter;t.unpackAlignment=1;t.needsUpdate=true;this.colours=box.length}
  // ---- buffers
  target(w,h,o={}){const t=new T.WebGLRenderTarget(w,h,{type:T.UnsignedByteType,format:T.RGBAFormat,depthBuffer:false,stencilBuffer:false,...o});t.texture.internalFormat='RGBA8';return t}
  buffers(){
    const S=this.style,O=this.r.getDrawingBufferSize(this.size),light=this.quality==='light',mips=!!S.mips||this.values.flash;let w=O.x,h=O.y;
    if(S.lines){const rows=S.lines*(.7+.6*this.values.sharp),k=Math.max(1,Math.round(Math.min(w,h)/rows));w=Math.ceil(w/k);h=Math.ceil(h/k)}else if(light){w=Math.round(w*.8);h=Math.round(h*.8)}
    const samples=light&&!S.lines?0:4,key=[w,h,samples,mips,!!S.pre,O.x,O.y].join();if(key===this.key)return;this.free();this.key=key;
    const depth=new T.DepthTexture(w,h,T.UnsignedIntType);depth.minFilter=depth.magFilter=T.NearestFilter;
    const m=this.main=this.target(w,h,{depthBuffer:true,depthTexture:depth,samples,generateMipmaps:mips,minFilter:mips?T.LinearMipmapLinearFilter:T.LinearFilter,magFilter:T.LinearFilter});
    m.texture.colorSpace=T.SRGBColorSpace;m.isXRRenderTarget=true; // asks Three.js for the same tone mapping and screen colours as on the canvas. The format stays plain RGBA8, so nothing is converted twice
    if(S.pre)this.pre=this.target(w,h,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter});
  }
  free(){this.main?.depthTexture?.dispose();this.main?.dispose();this.pre?.dispose();this.main=this.pre=null;this.key=''}
  resize(){this.free()}
  pass(id,to){const light=this.quality==='light',key=id+(light?'l':'');let m=this.programs.get(key);if(!m){const body=id==='sheet'?SHEET:id==='meter'?METER:COMMON+(id==='lines'?LINES:LOOK[id]+`\nvoid main(){gl_FragColor=vec4(${id===3?'uFlags.x+uFlags.z>.5?done(look()):look()':'done(look())'},1.);}`);
      m=new T.ShaderMaterial({uniforms:this.u,vertexShader:QUAD,fragmentShader:body,depthTest:false,depthWrite:false,toneMapped:false,fog:false,blending:T.NoBlending,defines:{TAPS:light?4:id===6?7:10,...light?{LIGHT:1}:{}}});this.programs.set(key,m)}
    this.quad.material=m;this.r.setRenderTarget(to);this.r.render(this.flatScene,this.flatCam)}
  meter(){this.lum??=[0,1].map(()=>this.target(1,1,{minFilter:T.NearestFilter,magFilter:T.NearestFilter}));const t=this.view.time.value,dt=Math.min(.1,Math.max(0,t-(this.lastT??t)));this.u.uStep.value=this.lastT===undefined?-1:dt*.5;this.lastT=t;this.u.tM.value=this.lum[0].texture;this.pass('meter',this.lum[1]);this.lum.reverse();this.u.tM.value=this.lum[0].texture}
  // ---- draw one frame
  render(scene,cam){
    const r=this.r,V=this.view,v=this.values,S=this.style;if(scene!==this.scene){for(const f of this.undo.reverse())f();this.undo=[];this.dress(scene)}
    if(v.calm>0){V.wind.value*=1-v.calm*.85;if(v.calm>.5)V.shake=0}if(v.flash)V.shake=0;
    if(v.markers&&V.eyes){const a=Math.min(1,V.w?.alarm??0);for(const m of V.eyes){m.material.color.set(MARKERS.friendly.calm).lerp(this.dangerC??=new T.Color(MARKERS.friendly.danger),a);m.material.opacity=.24+.4*a}}
    if(this.plain){if(this.main)this.free();r.setRenderTarget(null);r.render(scene,cam);return}
    this.buffers();const U=this.u,O=this.size,m=this.main,k=m.height/O.y;
    // round things that are sized in pixels must shrink with the buffer
    const dots=k===1?[]:[V.hU,V.sm,V.sh,V.rh,V.motes?.material.uniforms.z].filter(Boolean);for(const d of dots)d.value*=k;
    r.setRenderTarget(m);r.render(scene,cam);for(const d of dots)d.value/=k;
    if(!this.sheet){this.sheet=this.target(512,512,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping});this.pass('sheet',this.sheet)}
    const sky=V.eraTo?.b,l=sky?sky.r*.3+sky.g*.59+sky.b*.11:.6,fog=scene.fog;
    U.tP.value=this.sheet.texture;U.tC.value=m.texture;U.tD.value=m.depthTexture;U.uR.value.set(m.width,m.height);U.uO.value.copy(O);U.uN.value=cam.near;U.uF.value=cam.far;U.uFar.value=fog?.far??170;U.uDark.value=Math.min(1,Math.max(0,1-l*3.2));U.uDot.value=Math.max(.6,Math.min(O.x*1.1,O.y)/720);
    U.uFocus.value=V.w?.player?Math.max(2,Math.hypot(cam.position.x-V.w.player.x,cam.position.y-V.w.player.y-.7,cam.position.z-V.w.player.z)):7;U.uIP.value.copy(cam.projectionMatrixInverse);U.uCW.value.copy(cam.matrixWorld);
    U.uA.value.set(Math.min(1.2,slide(S.out,v.outline)+(v.contrast?.3:0)),slide(S.grain,v.grain),S.sat*(v.colour<.5?v.colour*2:1+(v.colour-.5)*1.4),S.lift*(.6+v.bright*.8));U.uB.value.set(v.sharp,v.calm,0,0);U.uFlags.value.set(v.contrast?1:0,v.markers?1:0,v.flash?1:0);
    if(S.lines)this.palette();if(v.flash)this.meter();if(S.pre){this.pass('lines',this.pre);U.tE.value=this.pre.texture}
    this.pass(S.id,null)
  }
  dispose(){this.restore();this.free();this.sheet?.dispose();this.lum?.forEach(t=>t.dispose());this.u.tL.value?.dispose();for(const m of this.programs.values())m.dispose();this.programs.clear();this.quad.geometry.dispose();this.r.domElement.removeEventListener('webglcontextrestored',this.lost)}
}

// The choice screen: pictures, sliders and three switches, built with plain page elements. saved(name, values) is called after every change.
export function chooser(styles,saved=()=>{}){
  const el=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k);return e},box=el('div',{className:'styles'}),tell=()=>saved(styles.name,{...styles.values});
  const cards=el('div',{className:'slots looks-grid'});for(const [k,s] of Object.entries(STYLES)){const b=el('button',{className:styles.name===k?'on':'',onclick:()=>{styles.set(k);for(const x of cards.children){x.className=x===b?'on':'';x.setAttribute('aria-pressed',x===b)}tell()}},el('img',{src:`./art/style-${k}.jpg`,alt:'',width:320,height:180,loading:'lazy'}),el('b',{textContent:s.title}),el('small',{textContent:s.about}));b.setAttribute('aria-pressed',styles.name===k);cards.append(b)}
  const tune=el('div',{className:'looks-tune'}),fill=()=>{tune.replaceChildren(...SLIDERS.map(s=>{const i=el('input',{type:'range',min:0,max:1,step:.05,value:styles.values[s.id],oninput:()=>{styles.tune({[s.id]:+i.value});tell()}});i.setAttribute('aria-label',`${s.label}, from ${s.low} to ${s.high}`);return el('label',{},el('b',{textContent:s.label}),i,el('span',{},el('small',{textContent:s.low}),el('small',{textContent:s.high})))}),
    ...CHOICES.map(c=>{const i=el('input',{type:'checkbox',checked:styles.values[c.id],onchange:()=>{styles.tune({[c.id]:i.checked});tell()}});return el('label',{className:'pick'},i,el('b',{textContent:c.label}),el('small',{textContent:c.about}))}),el('button',{textContent:'Put the sliders back',onclick:()=>{styles.tune(defaults());fill();tell()}}))};
  fill();box.append(cards,tune);return box}

// Lets a scene of its own (a runner, a ride) use every style. S gives: r, cam, scene, small, time, colors(), hero(), rebuild(fur)
export function styled(S,name,values){const V={get r(){return S.r},get cam(){return S.cam},get scene(){return S.scene},small:S.small,time:S.time,wind:S.wind??{value:1},shake:0,fluffy:true,w:null,wear:null,sets:null,show(){S.rebuild(V.fluffy)},shift:null};
  const st=new Styles(V,name,values);st.sync=()=>{const c=S.colors(),p=S.hero_?.()??S.hero();V.fluffy=st.style.fur;V.eraTo={a:new T.Color(c.sky[0]),b:new T.Color(c.sky[1]),c:new T.Color(c.sky[2])};V.w={place:c.id,time:'now',player:p,terrain:{low:c.ground[0],high:c.ground[1],path:c.path,steep:c.steep??c.ground[0],sea:c.water},sky:{top:c.sky[0],edge:c.sky[1],sun:c.sky[2],power:c.power??3,fill:c.fill??1.4}}};st.grass=()=>st.style.grass;return st}
