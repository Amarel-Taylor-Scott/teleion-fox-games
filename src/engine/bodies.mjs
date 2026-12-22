// Bodies are long: a line from chest to hip with a thickness around it. Nobody stands inside somebody.
const {sin,cos,hypot,max,min}=Math;
export function bodyOf(w,e){const R=w.info(e.type).Rig,up=!R&&/Rabbit|Hare|Frog|Panda|Owl|Mouse|Otter|Beaver/.test(e.type);return up?{l:.08*e.size,r:.24*e.size}:{l:.36*e.size,r:.23*e.size}}
// shortest way between two such lines on the ground, and where on each of them it starts
export function between(a,A,b,B){const ux=-sin(a.rot)*A.l,uz=-cos(a.rot)*A.l,vx=-sin(b.rot)*B.l,vz=-cos(b.rot)*B.l;let best={d:1e9};
  const dx=a.x-b.x,dz=a.z-b.z,uu=ux*ux+uz*uz||1e-9,vv=vx*vx+vz*vz||1e-9,uv=ux*vx+uz*vz,ud=ux*dx+uz*dz,vd=vx*dx+vz*dz,D=uu*vv-uv*uv;const c=q=>max(-1,min(1,q));
  const tryIt=(s,t)=>{const x=dx+ux*s-vx*t,z=dz+uz*s-vz*t,d=hypot(x,z);if(d<best.d)best={d,x,z}};
  if(D>1e-9){const s=c((uv*vd-vv*ud)/D);tryIt(s,c((uv*s+vd)/vv))}for(const s of [-1,1])tryIt(s,c((uv*s+vd)/vv));for(const t of [-1,1])tryIt(c((uv*t-ud)/uu),t);return best}
// Moves one body out of the others, gently and the same way on every computer. The player is never pushed: the others make room.
export function apart(w,e){let mx=0,mz=0;const A=bodyOf(w,e);
  for(const o of w.crowd){if(o===e||o.on===false||o.held)continue;const far=A.l+A.r+1.3*o.size;if(o.x-e.x>far||e.x-o.x>far||o.z-e.z>far||e.z-o.z>far||o.y-e.y>1.2||e.y-o.y>1.2)continue;
    const B=bodyOf(w,o),q=between(e,A,o,B),into=A.r+B.r+.03-q.d;if(into<=0)continue;let x=q.x,z=q.z,d=q.d;if(d<.02){const a=(e.id*2.4)%6.283;x=cos(a);z=sin(a);d=1} // exactly on top: every one has a side of its own
    const k=min(into,.5)*(o===w.player||o.hero?.3:.16)/d;mx+=x*k;mz+=z*k}
  const m=hypot(mx,mz),top=.055;if(m>top){mx*=top/m;mz*=top/m}return[mx,mz]}
