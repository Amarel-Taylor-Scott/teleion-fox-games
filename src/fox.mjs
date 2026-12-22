// Foxfire • hand-built ring sections. All distances are in scene units.
// The root belongs to the controller. Every child transform is time-addressable.
import * as T from 'three';
const PI=Math.PI, TAU=2*PI, {sin,cos,hypot,acos,atan2}=Math;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const V=(x,y,z)=>new T.Vector3(x,y,z);
const fur=0xfb641a, copper=0xd9470f, flame=0xff8327, amber=0xffa43d;
const ivory=0xfff1cf, light=0xfffaea, warm=0xf6ce9e, ink=0x221928, coal=0x37212a;
// One body, many animals. BODY holds what differs: dye (color for color), ears, head, girth, tail, mask, tufts.
let BODY={};const dyed=c=>BODY.dye?.['#'+c.toString(16).padStart(6,'0')]??c;
function group(parent,name,x=0,y=0,z=0){
  const g=new T.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g;
}

// Assemble all patches on one moving joint into one vertex-painted draw.
// Section rows contain a centre, two radii, then a ring colour or colour function.
// Continuous combed streaks live in rest coordinates so they bend with the tail.
function fibres(){
  const tex=document.createElement('canvas');tex.width=tex.height=512
  const c=tex.getContext('2d')
  c.fillStyle='#f5f2eb';c.fillRect(0,0,512,512)
  let seed=531
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  for(let i=0;i<12500;i++){
    const x=random()*512,y=random()*512,l=6+random()*25,k=5*sin(y*.0245+x*.01227)+random()*4
    c.strokeStyle=i%4?'#ffffffac':'#8b4c286b';c.lineWidth=.55+random()*1.4
    for(const yy of y+l>512?[y,y-512]:[y]){
      c.beginPath();c.moveTo(x,yy);c.quadraticCurveTo(x+k,yy+l*.6,x+k*.8,yy+l);c.stroke()
    }
  }
  const map=new T.CanvasTexture(tex);map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4
  map.colorSpace=T.SRGBColorSpace
  return map
}
class Coat {
  constructor(){this.p=[];this.c=[];this.idx=[]}
  rings(rows,n=12,axis='y',warp=null){
    const first=this.p.length/3;
    for(let i=0;i<rows.length;i++){
      const [x,y,z,rx,ry,paint]=rows[i];
      for(let j=0;j<n;j++){
        const a=j*TAU/n, u=cos(a),v=sin(a);
        // x cross (-z) = y, x cross y = z.
        const p=axis==='y'?[x+rx*u,y,z-ry*v]:[x+rx*u,y+ry*v,z];
        if(warp)warp(p,i,j,u,v);
        this.p.push(...p);
        const pick=typeof paint==='function'?paint(u,v,j,i):paint;
        const c=new T.Color(dyed(pick)).multiplyScalar(.987+.038*sin(j*11.71+i*16.5));
        this.c.push(c.r,c.g,c.b);
        if(i){
          const l=first+(i-1)*n+j,r=first+(i-1)*n+(j+1)%n;
          this.idx.push(l,r,l+n,l+n,r,r+n);
        }
      }
    }
    const end=first+(rows.length-1)*n;
    for(let j=1;j<n-1;j++) this.idx.push(first,first+j+1,first+j,end,end+j,end+j+1);
    return this;
  }
  oval(x,y,z,a,b,c,color,n=12){
    return this.rings([-.49,-.36,-.2,0,.2,.36,.49].map(t=>[x,y+b*sin(t*PI),z,a*cos(t*PI),c*cos(t*PI),color]),n);
  }
  lock(p,q,r,c,d=c){
    const a=V(...p), delta=V(...q).sub(a);
    const right=V(1,0,0); if(Math.abs(delta.x)>.86*delta.length())right.set(0,0,1);
    const up=delta.clone().normalize(),across=right.cross(up).normalize(),side=up.clone().cross(across);
    this.rings([[0,0,0,r*.7,r*.55,c],[0,0,0,r,r*.72,c],[0,0,0,.0007,.0007,d]],7,'y',(xyz,i)=>{
      const v=a.clone().addScaledVector(delta,[0,.32,1][i]).addScaledVector(across,xyz[0]).addScaledVector(side,-xyz[2]);
      v.toArray(xyz);
    });return this;
  }
  line(points,r,c){
    const path=new T.CatmullRomCurve3(points.map(x=>V(...x)));
    const tube=new T.TubeGeometry(path,10,r,5,false), pos=tube.attributes.position;
    const start=this.p.length/3,clr=new T.Color(c);
    for(let i=0;i<pos.count;i++){
      this.p.push(pos.getX(i),pos.getY(i),pos.getZ(i));this.c.push(clr.r,clr.g,clr.b);
    }
    for(const i of tube.index.array)this.idx.push(start+i);
    tube.dispose();return this;
  }
  mount(parent,name,material){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
    geo.setIndex(this.idx);geo.computeVertexNormals();
    if(material.map){
      const uv=[],tail=name.startsWith('Brush'),body=name.startsWith('Cinnamon')
      for(let i=0;i<this.p.length;i+=3){
        const [x,y,z]=this.p.slice(i,i+3)
        uv.push(1.12*x+.42*(tail||body?y:z),tail?z*.77:body?z-.48*y:-y+.26*z)
      }
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    }
    const m=new T.Mesh(geo,material);m.name=name;m.castShadow=true;m.receiveShadow=true;
    parent.add(m);return m;
  }
}

function brush(parent,mat){
  const socket=group(parent,'Caudal pivot',0,.705,.446);
  const tl=BODY.tail??{},LEN=1.43*(tl.length??1),WIDE=tl.width??1,curl=tl.curl??0,rings=23,n=14, profile=[.07,.1,.137,.17,.185,.192,.203,.21,.219,.223,.225,.217,.204,.187,.17,.149,.127,.105,.082,.058,.036,.018,.001].map(r=>r*WIDE);
  const coat=new Coat();
  const rows=profile.map((r,i)=>[0,0,LEN*i/(rings-1),r,r*1.03,(u,v,j)=>{
    if(tl.bands)return (i+([0,0,1][j%3]))%5<2||i>19?coal:v>.2?fur:flame;if(tl.plain)return i<3?copper:v<-.3?copper:v<.45?fur:flame;
    const tip=i+([0,1,-1,2,0,-1,1][j%7]);
    if(tip>=15)return tip>18?light:ivory;
    if(tip===14)return warm;
    return i<3?copper:v<-.3?0xc54213:v<.45?fur:flame;
  }]);
  coat.rings(rows,n,'z',(p,i,j)=>{
    if(i>2&&i<20){const f=sin(i*2.4+j*7.56);p[0]*=1+.046*f;p[1]*=1+.058*f;p[2]+=.034*f*(tl.length??1)}
  });
  const mesh=coat.mount(socket,'Brush · white fire tip',mat);
  const g=mesh.geometry,attr=g.attributes.position,src=attr.array.slice();
  attr.setUsage(T.DynamicDrawUsage);g.boundingSphere=new T.Sphere(V(0,0,.66),1.47);
  const centers=Array.from({length:rings},()=>new T.Vector3());
  const dir=V(0,0,0),right=V(0,0,0),up=V(0,0,0),yaws=new Float32Array(rings);
  return (t,phase,run,jump,lean,hero,rest=0,tuck=0,flat=false,back=1e9)=>{
    // Integrate fixed-length sections so the plume bends without stretching.
    for(let i=1;i<rings;i++){
      const q=i/(rings-1);
      let yaw=(hero?-.73:.12)*(1.2-q)+.35*sin(2.5*t-q*2.7)*(.52+q)+run*.155*sin(phase-q*2.7)-lean*.65*q+jump*.19;
      let pitch=(-.77+1.45*q)*(1-run*.8)+sin(3*t-q*3)*.125+run*.18*sin(phase-2.35*q)+jump*(.18-.31*q)+curl*(1.75-1.15*q-(-.77+1.45*q)*(1-run*.8))*(1-.45*run);
      if(rest>0){const k=clamp(q*1.9);yaw+=(PI*k*k*(3-2*k)+.04*sin(t*1.3-q*2)-yaw)*rest;pitch+=(-.5*(1-clamp(q*3))-pitch)*rest}
      if(tuck>0){yaw*=1-tuck;pitch+=(-.5-2.9*clamp(q*1.5)-pitch)*tuck}
      yaws[i]=yaw;
      dir.set(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch));
      centers[i].copy(centers[i-1]).addScaledVector(dir,LEN/(rings-1));if(flat)centers[i].y=Math.max(centers[i].y,-.66+profile[i]*.9);
      const over=centers[i].z+.446+profile[i]-back;if(over>0){centers[i].z-=over;centers[i].y+=over}
    }
    for(let i=0;i<rings;i++){
      dir.subVectors(centers[Math.min(i+1,rings-1)],centers[Math.max(i-1,0)]).normalize();
      if(tuck>0)right.set(cos(yaws[i]),0,-sin(yaws[i]));else right.set(dir.z,0,-dir.x).normalize();up.crossVectors(dir,right);
      for(let j=0;j<n;j++){
        const k=3*(i*n+j),x=src[k],y=src[k+1],z=src[k+2]-i*LEN/(rings-1);
        for(let a=0;a<3;a++)attr.array[k+a]=centers[i].getComponent(a)+x*right.getComponent(a)+y*up.getComponent(a)+z*dir.getComponent(a);
      }
    }
    attr.needsUpdate=true;g.computeVertexNormals();
  };
}

export function makeFox(body=null){
  BODY=body??{};const girth=BODY.girth??1,headSize=BODY.head??1,earSize=BODY.ears??[1,1,1],stout=BODY.legs??1,tall=BODY.tall??1;
  const root=new T.Group();root.name='Foxfire · shrine courier';
  const coat= fibres()
  const matte=new T.MeshStandardMaterial({vertexColors:true,map:coat,roughness:.87,emissive:0x290900,emissiveIntensity:.085,color:new T.Color(1.1,1.12,1.14)});
  const glass=new T.MeshStandardMaterial({vertexColors:true,roughness:.28,metalness:.02});
  const glint=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  const gold=new T.MeshStandardMaterial({vertexColors:true,metalness:.42,roughness:.3,emissive:0xb54c09,emissiveIntensity:.25});
  const torso=group(root,'Back and rib cage');
  const dorsal=(x,y)=>y<-.53?ivory:y<-.23?flame:y>.64?copper:fur;
  const ribs=new Coat().rings([
    [0,.755,-.68,.085,.12,ivory],[0,.728,-.585,.19,.235,ivory],
    [0,.67,-.445,.241,.298,dorsal],[0,.661,-.245,.262,.291,dorsal],
    [0,.676,-.026,.223,.241,dorsal],[0,.69,.162,.197,.198,dorsal],
    [0,.674,.343,.235,.235,dorsal],[0,.653,.48,.228,.244,dorsal],
    [0,.655,.587,.14,.144,fur],[0,.655,.627,.032,.05,copper]],16,'z');
  const bib=(x,f)=>f>.42?light:f>.12?ivory:f>-.18?flame:fur;
  ribs.rings([[0,.365,-.506,.026,.041,warm],[0,.48,-.495,.148,.147,bib],
    [0,.63,-.497,.24,.22,bib],[0,.765,-.478,.255,.219,bib],
    [0,.91,-.493,.229,.183,bib],[0,1.056,-.548,.215,.177,fur]],16);
  for(const s of [-1,1]){
    ribs.lock([s*.094,.688,-.536],[s*.209,.49,-.581],.09,ivory,light);
    ribs.lock([s*.17,.81,-.453],[s*.305,.571,-.337],.083,flame,amber);
    ribs.lock([s*.16,.866,-.35],[s*.292,.734,-.176],.079,fur,flame);
    ribs.lock([s*.157,.775,.402],[s*.22,.693,.647],.063,fur,copper);
    ribs.lock([s*.13,.586,-.025],[s*.154,.476,.222],.047,ivory,warm);
  }
  ribs.lock([0,.611,-.568],[0,.332,-.544],.111,ivory,light);
  ribs.mount(torso,'Cinnamon mantle and cream brisket',matte);

  const neck=group(torso,'Atlas',0,1.041,-.611);
  const eyes=[],ears=[];
  const crown=new Coat();
  crown.rings([[0,-.249,-.051,.102,.105,warm],[0,-.199,-.036,.217,.193,ivory],
    [0,-.137,-.015,.313,.246,light],[0,-.067,.003,.367,.277,(u,v)=>Math.abs(u)>.71?ivory:flame],
    [0,.004,.011,.349,.302,fur],[0,.106,.014,.321,.277,flame],
    [0,.205,.024,.279,.216,fur],[0,.26,.039,.197,.151,fur],
    [0,.294,.036,.093,.081,flame],[0,.303,.036,.017,.022,amber]],20,'y',
    (p,i,j,u,v)=>{if(i===3)p[1]+=.053*(Math.abs(u)-.7);});
  // A continuous bridge, rather than a detached spherical muzzle.
  const mask=(u,v)=>v>.53?flame:v>.18?ivory:light;
  crown.rings([[0,-.079,-.45,.049,.042,ivory],[0,-.092,-.399,.101,.077,mask],
    [0,-.093,-.345,.147,.104,mask],[0,-.071,-.282,.192,.134,mask],
    [0,-.064,-.184,.22,.152,mask]],14,'z');
  crown.oval(0,-.171,-.313,.109,.043,.086,ivory);
  for(const s of [-1,1]){
    crown.lock([s*.198,-.064,.016],[s*.46,.012,.104],.115,fur,flame);
    crown.lock([s*.2,-.091,-.061],[s*.451,-.087,.064],.109,light,ivory);
    crown.lock([s*.181,-.138,-.038],[s*.39,-.199,.067],.088,light,ivory);
    crown.lock([s*.144,-.177,.024],[s*.279,-.258,.11],.071,ivory,warm);
    crown.lock([s*.177,.127,-.201],[s*.108,.129,-.276],.028,amber,light);
    crown.lock([s*.114,.108,.154],[s*.275,.091,.299],.087,fur,flame);
    for(let j=0;j<3;j++){
      crown.oval(s*(.075+.02*j),-.103-.015*(j%2),-.415+.014*j,.006,.006,.006,0xb9653e,6);
    }
    crown.line([[0,-.121,-.447],[s*.027,-.144,-.426],[s*.062,-.15,-.391],[s*.09,-.136,-.382]],.0051,coal);
    // Ear shell, darker folded edges and salmon inset are separate carved surfaces.
    const ear=group(neck,'Pinna '+s,s*.176,.155,.003);ears.push({ear,s});ear.scale.set(...earSize);ear.position.x*=BODY.earsApart??1;
    const pin=new Coat().rings([[0,-.058,.014,.11,.084,fur],[s*.021,.066,0,.155,.103,fur],
      [s*.057,.192,.013,.117,.078,0xb33a11],[s*.092,.305,.027,.067,.047,coal],
      [s*.118,.39,.044,.024,.024,ink],[s*.123,.41,.049,.003,.004,ink]],12);
    pin.rings([[s*.022,.046,-.087,.076,.025,0x6a3035],[s*.04,.094,-.087,.113,.033,0xa1443e],
      [s*.071,.194,-.061,.076,.026,0xf28768],[s*.095,.301,-.022,.028,.014,0xf8a07c],
      [s*.105,.335,-.01,.003,.005,coal]],10);
    pin.lock([s*.009,.059,-.103],[s*.049,.165,-.096],.042,ivory,warm);
    pin.lock([s*.062,.064,-.099],[s*.097,.138,-.112],.033,ivory,amber);
    if(BODY.tufts)for(let j=0;j<3;j++)pin.lock([s*(.1+.018*j),.33,.03],[s*(.14+.055*j),.76-.08*j,.1],.05,fur,copper); // on the ear, so they turn with it
    pin.mount(ear,'Velvet ear '+s,matte);
    const eye=group(neck,'Blink '+s,s*.163,.025,-.231);eyes.push(eye);
    eye.rotation.y=-s*.475;eye.rotation.z=s*.069;
    new Coat().oval(0,0,0,.074,.089,.041,0x2c151e,18)
      .oval(0,-.005,-.017,.061,.077,.035,0x6d351e,16)
      .oval(-s*.004,-.02,-.027,.055,.058,.029,0xc46516,16)
      .oval(-s*.006,.004,-.037,.044,.063,.027,0x100e1c,18).mount(eye,'Amber eye '+s,glass);
    new Coat().oval(-.021,.031,-.06,.0155,.018,.009,0xffffef,10)
      .oval(.016,-.023,-.063,.006,.006,.004,0xffdbac,8)
      .oval(.006,-.058,-.046,.012,.005,.006,0xffb947,8).mount(eye,'Reflected lantern '+s,glint).castShadow=false;
  }
  if(BODY.mask)for(const s of [-1,1]){crown.oval(s*.185,.012,-.196,.15,.098,.068,ink);crown.oval(s*.3,-.04,-.1,.1,.075,.1,ink)}
  crown.lock([-.027,.247,-.044],[.117,.335,.121],.068,fur,flame);
  crown.lock([.04,.221,.012],[.184,.303,.143],.049,flame,amber);
  crown.mount(neck,'Mask, whisker pads and split ruff',matte);
  new Coat().rings([[0,-.123,-.444,.009,.009,ink],[0,-.087,-.448,.061,.036,0x201620],
    [0,-.058,-.447,.074,.043,ink],[0,-.043,-.443,.062,.032,0x392634],[0,-.034,-.44,.018,.012,0x513846]])
    .mount(neck,'Wet nose',glass);

  new Coat().rings([[0,.77,-.49,.249,.229,0x93162d],[0,.789,-.49,.266,.235,0xcf172f],
    [0,.842,-.494,.256,.216,0xf62e32],[0,.861,-.495,.239,.213,0xff5846]],20)
    .mount(torso,'Vermilion cord',matte);
  const bell=group(torso,'Bell pivot',0,.817,-.725);
  new Coat().oval(0,-.069,0,.055,.054,.052,0xffba27)
    .oval(0,-.081,0,.058,.012,.055,0xffe68a)
    .oval(0,-.1,-.044,.011,.01,.009,ink)
    .line([[0,.004,0],[0,-.017,-.009],[0,-.031,0]],.008,amber)
    .mount(bell,'Pilgrim bell',gold);

  const legs=[];
  for(const front of [true,false])for(const s of [-1,1]){
    const id=(front?'Front ':'Back ')+(s<0?'L':'R');
    const a=front?.313:.347,b=front?.295:.302;
    const hip=group(root,id+' · girdle',s*(front?.146:.155),.671,front?-.396:.377);
    const knee=group(hip,id+' · hinge',0,-a,0);
    const ankle=group(knee,id+' · ankle',0,-b,0);
    const radius=front?.106:.135;
    const upper=new Coat().rings([[0,-a-.042,0,.028,.023,front?copper:fur],
      [0,-a,0,radius*.63,radius*.63,front?copper:fur],
      [0,-a*.79,0,radius*.69,radius*.87,fur],[0,-a*.47,0,radius*.90,radius*1.11,flame],
      [0,-a*.18,0,radius,radius*1.28,fur],[0,.046,0,radius*.949,radius*1.18,fur],
      [0,.119,0,radius*.66,radius*.78,fur],[0,.147,0,.023,.04,copper]],10);
    upper.mount(hip,id+' · haunch',matte);
    new Coat().rings([[0,-b-.029,0,.031,.031,ink],
      [0,-b,0,.051,.048,ink],[0,-b*.74,0,.049,.042,coal],
      [0,-b*.51,0,.052,.048,0x43232b],[0,-b*.41,0,.06,.066,front?0x702922:copper],
      [0,-b*.245,0,.068,.074,front?copper:fur],[0,0,0,.071,.076,front?copper:fur],
      [0,.042,0,.054,.063,fur],[0,.067,0,.014,.02,fur]],10,'y',
      (v,i,j)=>{if(i===4)v[1]+=.019*cos(j*3.73)})
      .mount(knee,id+' · tapered black stocking',matte);
    const distal=group(ankle,id+' · pastern');
    const hock=front?.068:.14;
    new Coat().rings([[0,-hock-.014,0,.049,.049,ink],[0,-hock,0,.056,.054,ink],
      [0,-hock*.4,0,.048,.049,ink],[0,0,0,.051,.047,coal],[0,.036,0,.03,.025,coal]],9)
      .mount(distal,id+' · heel',matte);
    const paw=group(distal,id+' · foot',0,-hock,0);
    const toes=new Coat().rings([[0,-.056,-.032,.053,.067,ink],[0,-.041,-.036,.071,.087,ink],
      [0,-.004,-.038,.076,.099,ink],[0,.036,-.021,.068,.072,coal],
      [0,.063,-.008,.042,.049,coal],[0,.074,-.002,.018,.02,coal]],10);
    for(const d of [-1,0,1])toes.oval(.035*d,-.024,-.107+.011*Math.abs(d),.029,.031,.041,0x2b202c,8);
    toes.mount(paw,id+' · toes',matte);
    legs.push({front,s,a,b,hip,knee,ankle,distal,hock,paw});
  }
  const wag=brush(torso,matte);
  const resting=V(0,0,0);
  // The ground sets the rhythm. A step gets longer with speed, the time a paw stays down gets shorter, and a planted paw
  // moves back exactly as fast as the ground does. pace: body speed in lengths of this model. FEET: cycle offsets, walk then gallop.
  const FEET={'Back -1':[0,.504],'Front -1':[-.25,.044],'Back 1':[-.5,-.404],'Front 1':[-.75,-.864]};
  // leaves the ground still moving back, and meets it already moving back
  const swing=(h,m,u)=>h*(4*u*u*u-6*u*u+1)+m*(2*u*u*u-3*u*u+u);
  let turns=0,before=null;
  const pose=({time=0,distance=0,speed=0,pace=speed,air=0,lean=0,hero=false,swim=0,rest=0,tuck=0,flat=false,back=1e9}={})=>{ // rest: lying curled up, 0 to 1. tuck: rolled into a ball, 0 to 1. flat: the ground is right under the feet, the tail stays on it. back: how much room there is behind, the tail bends up before it
    const run=hero?0:clamp(speed/2.9),jump=clamp(air),stride=run*(1-jump);
    const cycle=clamp(.95+.42*pace,.95,3.74),stance=Math.min(.64,.84/cycle),go=clamp(pace/.4)*(1-jump)*(hero?0:1)*(1-.45*swim),g0=clamp((pace-2.6)/2),gallop=g0*g0*(3-2*g0);
    if(before!==null&&Math.abs(distance-before)<2)turns+=(distance-before)/cycle;before=distance;
    const phase=TAU*turns,breathe=sin(3.01*time);
    const bank=clamp(lean,-1,1);
    const sway=sin(phase+.87),bob=.041*stride*sway+.0095*breathe*(1-run);
    const pitch=.059*stride*sin(phase+.41)+jump*.041;
    torso.position.set(.03*bank,bob-.33*rest,0);
    torso.rotation.set(pitch,bank*-.095,-bank*.125);
    torso.scale.set(girth*(1+.012*breathe*(1-run)),tall,(1+.023*cos(phase)*stride)*(1-.2*tuck));neck.position.set(0,1.041-.24*rest-.3*tuck,-.611-.1*rest+.06*tuck);neck.scale.set(headSize/girth,headSize/tall,headSize);
    neck.rotation.set(.018+.082*stride*cos(phase+1.03)+.11*jump+(hero?.024*sin(2*time):0),
      hero?-.124+.087*sin(time*1.2):-.19*bank+.031*stride*sin(phase),
      (hero?.112+.067*sin(time*.94):-.074*bank)-.033*stride*sway);
    if(rest>0){neck.rotation.x+=(-.12-neck.rotation.x)*rest;neck.rotation.y+=(-.95+.03*breathe-neck.rotation.y)*rest;neck.rotation.z+=(.1-neck.rotation.z)*rest}
    if(tuck>0){neck.rotation.x+=(-1.35-neck.rotation.x)*tuck;neck.rotation.y*=1-tuck;neck.rotation.z*=1-tuck}
    const pulse=(period,at,duration)=>Math.max(0,1-Math.abs(time%period-at)/duration);
    const close=Math.max(pulse(4.97,2.32,.115),pulse(8.27,6.56,.097));
    for(const eye of eyes)eye.scale.y=1-.945*close;
    for(const {ear,s} of ears){
      const flick=sin((s*time+1)*14)*pulse(4.61,s>0?3.03:1.06,.30);
      ear.rotation.set(.057+.22*run+.115*stride*sin(phase-.65*s)+.16*jump+.202*flick,
        s*(-.16+.12*sin(time*.98)+.11*flick),
        -s*(.038+.058*run+.093*flick)+.034*sin(time*2+s));
    }
    bell.rotation.set(-.2-.21*stride*cos(phase+.86),0,.47*bank+.13*sin(phase)*stride);
    wag(time,phase,run,jump,bank,hero,rest,tuck,flat,back);
    torso.updateMatrix();
    for(const {hip,knee,ankle,distal,paw,hock,a,b,front,s} of legs){
      resting.set(s*(front?.146:.155),.671,front?-.396:.377).applyMatrix4(torso.matrix);
      hip.position.copy(resting);
      // One lead forepaw and one trailing hindpaw. In stance the foot runs
      // backwards at the track velocity. Recovery follows a soft lifted arc.
      const [wk,gl]=FEET[(front?'Front ':'Back ')+s],q=((turns+wk+(gl-wk)*gallop)%1+1)%1;
      const flight=clamp((q-stance)/(1-stance));
      const lift=sin(PI*flight)**1.15, reach=q<stance?cycle*(q-stance*.5):swing(cycle*stance*.5,Math.min(cycle*(1-stance),1.3),flight),high=go*(.4+.6*clamp(pace/4.5))+swim*.35;
      const nominalZ=front?-.396:.377;
      let dz=(front?-.047:.021)+go*reach+(front?-.355:.409)*jump+(nominalZ-hip.position.z);
      // Outside–inside pass during collection keeps the rear paws off the heels.
      hip.position.x+=s*(front?-.018:.044)*high*lift;
      if(!front)dz+=high*lift*.082;
      if(hero)dz+=(front?.071:-.045)*s*(1-rest);
      if(rest>0)dz-=(front?.16:.1)*rest;
      if(tuck>0)dz+=((front?.2:-.24)-dz)*tuck;
      const footY=.056+.3*tuck+lift*(front?.236:.193)*high+jump*(front?.166:.122);
      const angle=(front?.1:.575)+.18*high*lift-.28*jump;
      const down=hip.position.y-footY-hock*cos(angle);
      const forward=-dz-hock*sin(angle);
      const reach2=hypot(down,forward);
      const ratio=clamp(reach2/(a+b-.0005),1,1.17);
      const r=clamp(reach2/ratio,Math.abs(a-b)+.001,a+b-.0001);
      const aim=atan2(forward,down);
      const bend=front?-1:1;
      const h=aim+bend*acos(clamp((a*a+r*r-b*b)/(2*a*r),-1,1));
      const k=-bend*acos(clamp((r*r-a*a-b*b)/(2*a*b),-1,1));
      hip.rotation.x=h;knee.rotation.x=k;
      // Isotropic compensation only when fully extended, canceled at ankle.
      hip.scale.setScalar(ratio);ankle.scale.setScalar(1/ratio);
      distal.rotation.x=angle-h-k;
      paw.rotation.x=-angle+high*lift*(.49-.84*flight)+jump*(front?-.31:.66);
    }
  };
  if(stout!==1)for(const l of legs)for(const g of [l.hip,l.knee,l.ankle,l.distal,l.paw])for(const m of g.children)if(m.isMesh)m.geometry.scale(stout,1,stout);
  pose({hero:true});BODY={};
  return {root,pose};
}
