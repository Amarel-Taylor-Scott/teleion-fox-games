// Building for the player: bar of blocks, aim, plans, touch, saves and shared rooms.
//
//   import {attach} from './buildui.mjs';
//   const build=attach({
//     view, canvas,                 the View and its canvas
//     world:()=>world,              the World on the screen
//     playing:()=>playing,          true while the player has control
//     touch,                        true on phones and tablets
//     data:()=>object,              a plain object that is saved with the game. Kept: {places,slots,gather,store}
//     save:()=>{},                  write the game save. Called a little after each change
//     toast:text=>{},               a short line on the screen
//     sound:name=>{},               optional: 'place' 'break' 'pick' 'no' 'open'
//     name:type=>text,              optional: a readable name for a type of the packs
//     net:()=>Net or null           optional: the shared room, see net.mjs. Only rooms of the mode "world" are used
//   });
//   build.show(world)               after every View.show. Gives the world its blocks (world.blocks)
//   build.frame(dt)                 every frame, before view.frame
//   build.toggle(on?)               the B key does this too
//   build.on                        true while building. The game should not treat a tap as a pick then
//
// It listens on the window before the game does, and swallows only the keys and clicks it uses while building.
import {Blocks,BLOCKS,KIND,PLANS,value,turnFor,kindOf,spot,okValue,cell,REACH} from './engine/blocks.mjs';
import {BlockView} from './blockview.mjs';
const el=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k);return e},START=['plank','log','stone','thatch','thatchstair','plankstair','glass','lamp','door'];
const CSS=`#bbar{position:fixed;z-index:3;left:50%;bottom:max(16px,env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;gap:6px;align-items:end;padding:8px;background:#0c2723d9;border:2px solid var(--line);border-radius:18px;max-width:calc(100vw - 16px)}
#bbar button{position:relative;width:66px;height:66px;min-height:0;padding:3px;border-radius:12px;background:#143a35;flex:none;font-size:15px;touch-action:manipulation}#bbar img{width:100%;height:100%;object-fit:contain;pointer-events:none;display:block}#bbar .on{border-color:var(--ember);background:#28685b;box-shadow:0 0 0 2px var(--ember)}#bbar small{position:absolute;left:5px;top:2px;font:700 14px var(--ui);text-shadow:0 1px 3px #000}#bbar i{position:absolute;right:5px;bottom:2px;font:700 14px var(--ui);text-shadow:0 1px 3px #000}#bbar .wide{width:auto;padding:0 14px}
#bname{position:fixed;z-index:3;left:50%;bottom:calc(max(16px,env(safe-area-inset-bottom)) + 94px);transform:translateX(-50%);font:600 20px var(--ui);text-shadow:0 1px 6px #06201c,0 0 3px #06201c;text-align:center;white-space:nowrap;pointer-events:none}#bname span{display:block;font:500 16px var(--ui);color:#ffe9c4}
#bcross{position:fixed;z-index:3;left:50%;top:50%;width:26px;height:26px;margin:-13px;pointer-events:none}#bcross::before,#bcross::after{content:"";position:absolute;background:#fff4dd;box-shadow:0 0 4px #000a;border-radius:2px}#bcross::before{left:12px;top:3px;width:3px;height:21px}#bcross::after{top:12px;left:3px;height:3px;width:21px}
#bpad{position:fixed;z-index:3;right:10px;bottom:188px;display:grid;grid-template-columns:84px;gap:8px}#bpad button{height:54px;min-height:0;padding:4px;border-radius:18px;background:#143a35e0;font-size:16px;touch-action:manipulation}#bpad .on{background:var(--ember);border-color:var(--ember);color:#2a1405}
#bpage{position:fixed;inset:0;z-index:8;background:var(--deep);display:flex;flex-direction:column;gap:14px;padding:18px 24px;overflow:auto}#bpage header{display:flex;gap:10px;align-items:center;flex-wrap:wrap}#bpage h2{font:600 34px/1.1 var(--story);margin:0;flex:1}#bpage h3{font:600 20px var(--ui);margin:6px 0 0}#bpage p{margin:0;color:var(--soft)}
#bpage .g{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(124px,1fr))}#bpage .g.big{grid-template-columns:repeat(auto-fill,minmax(230px,1fr))}#bpage .g button{display:grid;justify-items:center;gap:3px;padding:10px;font-size:16px}#bpage .g img{width:88px;height:88px;object-fit:contain}#bpage .big img{width:100%;height:150px}#bpage .g small{color:var(--soft);font:500 15px/1.3 var(--ui)}#bpage .how{display:flex;gap:10px;align-items:center;flex-wrap:wrap}#bpage .how button{padding:10px 16px;min-height:46px}#bpage .on{border-color:var(--ember);background:#1d5148}
.building #bar,.building #arrow,.building #prompt,.building #quest{display:none!important}.building #line{bottom:150px}.building #pad button:nth-child(n+2){display:none}.building #pad button:first-child{right:10px!important;bottom:108px!important;width:84px;height:70px;border-radius:18px}
@media(max-height:620px){#bpad{grid-template:repeat(3,48px)/repeat(2,84px);grid-auto-flow:column;bottom:104px}#bpad button{height:48px}.building #pad button:first-child{right:196px!important}}
@media(max-width:760px){#bbar{overflow-x:auto;scrollbar-width:none;left:8px;right:8px;transform:none;max-width:none}#bbar button{width:58px;height:58px}#bpage{padding:12px}#bpage h2{font-size:26px;flex-basis:100%}#bpage .g{grid-template-columns:repeat(auto-fill,minmax(98px,1fr))}#bname{font-size:17px;bottom:98px}.building #needs{display:none}}`;

export function attach(A){
  const bv=new BlockView(A.view),D=()=>{const d=A.data();if(!d.places||typeof d.places!=='object')d.places={};if(!Array.isArray(d.slots)||d.slots.length!==9||d.slots.some(s=>!KIND[s]))d.slots=[...START];if(!d.store||typeof d.store!=='object')d.store={};return d},say=(k)=>A.sound?.(k),nameOf=A.name??(t=>t);
  let on=false,slot=0,plan=null,turn=null,mode='place',locked=false,page=null,target=null,planned=null,held=null,mouse=null,tapAt=null,keep=null,w=null,home=null,timer=0,shared=null,looked=0;
  document.head.append(el('style',{textContent:CSS}));
  const bar=el('div',{id:'bbar',hidden:true}),label=el('div',{id:'bname',hidden:true}),cross=el('div',{id:'bcross',hidden:true}),pad=el('div',{id:'bpad',hidden:true}),sheet=el('section',{id:'bpage',hidden:true});document.body.append(bar,label,cross,pad,sheet);
  const PIC={},pic=id=>PIC[id]??=bv.picture([[cell(0,0,0),value(id,id==='chest'?0:KIND[id].turns?1:0)]]),planPic=id=>PIC['p_'+id]??=(()=>{const L=new Blocks({height:()=>0,rim:99}).plan(id,0,0).list;return bv.picture(L,230,150)})();
  // ---- which grid this place uses: the one at home, or the one of the room
  const here=()=>{const n=A.net?.();return n?.room?.mode==='world'&&n.state!=='off'?n:null};
  const watch=B=>B.listen(L=>{if(L.some(([,a,b])=>a&&kindOf(a).thing||b&&kindOf(b).thing)&&w?.blocks===B)B.enter(w)});
  const later=()=>{clearTimeout(timer);timer=setTimeout(write,700)};
  function write(){clearTimeout(timer);timer=0;if(home&&home.owner===A.data()){const s=home.save(),P=D().places;if(home.count)P[home.place]=s;else delete P[home.place]}A.save()}
  function show(world){
    if(timer)write();w=world;const ok=w.tale&&!w.arena;if(!ok){toggle(false);bv.use(null);return} // small games and the party board stay as they are
    if(home?.place!==w.place||home.owner!==A.data()){home=new Blocks(w.land);home.place=w.place;home.owner=A.data();const s=D().places[w.place];if(s&&!home.load(s))A.toast('What you built here could not be read.');watch(home);home.listen(later)}
    home.land=w.land;w.gathering=!!D().gather&&!here();choose()
  }
  function choose(){if(!w?.tale||w.arena)return;const n=here(),B=n&&shared&&n.room.place===w.place?shared.B:home;B.land=w.land;w.blocks=B;B.enter(w);bv.use(B)}
  // ---- shared rooms. Changes show at once and are sent in small groups. The room sends every change back to all, in one order.
  function join(n){
    const B=new Blocks(w?.land,{limit:6000}),S=shared={n,B,out:new Map(),air:new Map(),epoch:-1,purse:900,at:performance.now(),off:[],seed:null,next:0};watch(B);
    B.listen((L,why)=>{if(why==='net'||why==='load')return;for(const [c,,v] of L){S.out.delete(c);S.out.set(c,v)}});
    const pull=()=>{S.epoch=n.room.epoch;S.ready=false;S.air.clear();S.out.clear();B.load('b1');n.do('blocks',{e:S.epoch,after:-1})};S.pull=pull;
    const pairs=c=>{const L=[];for(let i=0;i<c.length;i+=2)if(!S.out.has(c[i])&&!S.air.get(c[i])&&okValue(c[i+1]))L.push([c[i],c[i+1]]);return L};
    S.off.push(n.on('blocks',m=>{if(m.e!==S.epoch)return;B.edit(pairs(m.c),'net');if(m.next!==null)n.do('blocks',{e:S.epoch,after:m.next});else{S.ready=true;if(S.seed&&n.isHost&&!B.count&&home?.place===n.room.place&&home.count){for(const [c,v] of home.cells())if(S.out.size<6000)S.out.set(c,v);B.edit([...S.out],'net')}S.seed=null}}),
      n.on('build',m=>{if(m.e!==S.epoch)return;if(m.i===n.me)for(let i=0;i<m.c.length;i+=2){const k=(S.air.get(m.c[i])??0)-1;k>0?S.air.set(m.c[i],k):S.air.delete(m.c[i])}B.edit(pairs(m.c),'net')}),
      n.on('no',m=>{if(m.move!=='build')return;A.toast(m.why==='full'?'This room has as many blocks as it can hold.':'Slow down a little. Some blocks were not placed.');pull()}),
      n.on('state',s=>{if(s==='on')pull()}),n.on('room',r=>{if(r.epoch!==S.epoch){pull();choose()}}));
    S.seed=n.isHost;if(n.room.place)pull();choose();draw()
  }
  function part(){for(const f of shared.off)f();shared=null;choose();draw()}
  function flush(){const S=shared,t=performance.now();S.purse=Math.min(900,S.purse+(t-S.at)/1000*56);S.at=t;if(!S.ready||!S.out.size||t<S.next||S.purse<Math.min(128,S.out.size))return;const c=[];for(const [k,v] of S.out){c.push(k,v);if(c.length>=256)break}if(S.n.do('build',{e:S.epoch,c})){S.next=t+110;S.purse-=c.length/2;for(let i=0;i<c.length;i+=2){S.out.delete(c[i]);S.air.set(c[i],(S.air.get(c[i])??0)+1)}}}
  // ---- gathering. Off: everything is free. On: things come from the pack and the chest, and go back there
  const have=i=>(w.pack[i]??0)+(D().store[i]??0),gather=()=>D().gather&&!here();
  function pay(p){if(!gather())return true;const miss=Object.entries(p).filter(([i,n])=>n>have(i));if(miss.length){A.toast('You need '+miss.map(([i,n])=>`${n-have(i)} more ${nameOf(i).toLowerCase()}`).join(' and '));say('no');return false}const S=D().store;for(const [i,n] of Object.entries(p)){if(n<0){S[i]=(S[i]??0)-n;continue}const a=Math.min(n,w.pack[i]??0);if(a)w.drop(i,a);if(n>a)S[i]-=n-a}return true}
  function change(list){const B=w.blocks;if(!list?.length)return false;if(B.count+list.length>B.limit&&B.count+list.filter(([c,v])=>v&&!B.at(c)).length>B.limit){A.toast('That is as many blocks as this land can hold.');return false}const p=B.price(list);if(!pay(p))return false;return !!B.edit(list)}
  const step=back=>{const B=w.blocks,L=B.peek(back);if(!L){A.toast(back?'Nothing to undo':'Nothing to do again');return}if(pay(B.price(L))){back?B.undo():B.redo();say(back?'break':'place')}};
  // ---- aiming. From the middle of the screen, or from the finger or pointer
  function look(px=0,py=0){
    const c=A.view.cam,p=w.player,o=c.position,v=o.clone().set(px,py,.5).unproject(c).sub(o).normalize(),t=Math.max(0,(p.x-o.x)*v.x+(p.y+.9-o.y)*v.y+(p.z-o.z)*v.z-.6);const B=w.blocks,hit=B.aim(o.x+v.x*t,o.y+v.y*t,o.z+v.z*t,v.x,v.y,v.z,REACH);if(hit||v.y>.3)return hit;
    const l=Math.hypot(v.x,v.z)||1,far=plan?8:5,x=Math.floor(p.x+v.x/l*far),z=Math.floor(p.z+v.z/l*far);let y=B.base(x,z);while(B.get(x,y,z))y++;return{hit:null,x,y,z} // a look at the far hills still finds the ground ahead
  }
  const near=()=>[...w.solid.values()].flat().filter(s=>w.list[s.id]?.on),facing=()=>turnFor(A.view.yaw),turned=()=>((turn??0)+facing())%4;
  const WHY={edge:'Too close to the edge of the land.',steep:'The ground is too steep here.',thing:'Something is in the way.',far:'No bank in reach. Aim across the water.',full:'Too many blocks here already.'};
  function aim(){
    const at=tapAt??(locked||A.touch||!mouse?[0,0]:mouse);target=look(...at);planned=null;
    if(plan){if(target){const P=PLANS[plan],f=facing(),L=P.layers[0],deep=P.near?0:((turned()-f)&1?L[0].length:L.length)>>1;target.x-=[0,deep,0,-deep][f];target.z-=[deep,0,-deep,0][f]; // the aimed spot is the near edge, so a house does not land on the fox
      const k=[plan,target.x,target.z,turned(),w.blocks.count].join();if(k!==planKey||performance.now()-solidsT>1500){planKey=k;planNow=w.blocks.plan(plan,target.x,target.z,turned(),planned_solids(),w.terrain.water)}planned=planNow}return}
    if(target){const b=KIND[D().slots[slot]];target.value=value(b.id,turned());target.free=!w.blocks.refuses(target.x,target.y,target.z)&&!w.blocks.get(target.x,target.y,target.z)&&!w.blocks.blocked(target.x,target.y,target.z,target.value,w.player)}
  }
  let planKey='',planNow=null,solids=null,solidsT=0;function planned_solids(){const t=performance.now();if(!solids||t-solidsT>1500){solids=near();solidsT=t}return solids}
  function act(what){
    if(!w?.blocks)return;aim();const h=target?.hit;
    if(what==='remove'){if(plan){choosePlan(null);return}if(!h)return;if(change([[cell(h.x,h.y,h.z),0]]))say('break');return}
    if(what==='pick'){if(h){const b=kindOf(h.value),i=D().slots.indexOf(b.id);if(i>=0)slot=i;else D().slots[slot]=b.id;plan=null;say('pick');draw()}return}
    if(plan){if(!planned)return;if(planned.why){A.toast(WHY[planned.why]);say('no');return}const t=w.player;if(change(planned.list)){say('place');A.toast(PLANS[plan].title+' built. Z takes it back.'.replace('Z',A.touch?'Undo':'Z'));if(!A.keepPlan)choosePlan(null)}return}
    if(!target)return;if(h&&kindOf(h.value).opens&&!tapAt?.force){w.blocks.use(h.x,h.y,h.z);say('open');return}
    if(!target.free){say('no');return}if(change([[cell(target.x,target.y,target.z),target.value]]))say('place')
  }
  // ---- the bar and the pages
  function draw(){
    bar.hidden=label.hidden=!on||!!page;cross.hidden=!on||!!page||!!(mouse&&!locked&&!A.touch);pad.hidden=!on||!A.touch||!!page;sheet.hidden=!page;document.body.classList.toggle('building',on);if(!on)return;
    const S=D().slots,k=t=>A.touch?'':el('small',{textContent:t});
    bar.replaceChildren(...S.map((id,i)=>{const b=el('button',{className:i===slot&&!plan?'on':'',title:KIND[id].title,ariaLabel:KIND[id].title,onclick:()=>{slot=i;plan=null;say('pick');draw()}},el('img',{src:pic(id),alt:''}),k(i+1));if(gather())b.append(el('i',{textContent:Math.min(...Object.entries(KIND[id].cost).map(([c,n])=>Math.floor(have(c)/n)))}));return b}),el('button',{className:'wide',onclick:()=>open('blocks')},'Blocks',k('T')),el('button',{className:'wide'+(plan?' on':''),onclick:()=>open('plans')},'Plans',k('P')));
    const b=KIND[S[slot]];label.replaceChildren(plan?PLANS[plan].title:b.title,el('span',{textContent:A.touch?(plan?'Tap the ground to build it':mode==='place'?'Tap to place':'Tap to remove'):plan?'Right click or E builds it. R turns it. Left click puts it away':'Left click removes. Right click or E places. R turns. Z undoes. B is done'}));
    pad.replaceChildren(...[['Place',()=>{mode='place';draw()},mode==='place'],['Remove',()=>{mode='remove';plan=null;draw()},mode==='remove'],['Turn',()=>{turn=((turn??0)+1)%4;solids=null},false],['Undo',()=>step(true),false],['Again',()=>step(false),false],['Done',()=>toggle(false),false]].map(([t,f,o])=>el('button',{textContent:t,className:o?'on':'',onclick:f})))
  }
  function choosePlan(id){plan=id;turn=null;solids=null;if(id)mode='place';draw()}
  function open(k){page=k;unlock();const d=D(),close=()=>{page=null;draw();lock()},G=(big,...k)=>el('div',{className:'g'+(big?' big':'')},...k),cost=c=>gather()?Object.entries(c).map(([i,n])=>`${n} ${nameOf(i).toLowerCase()}`).join(', '):'';
    const head=t=>el('header',{},el('h2',{textContent:t}),el('button',{textContent:k==='blocks'?'Plans':'Blocks',onclick:()=>open(k==='blocks'?'plans':'blocks')}),el('button',{textContent:'Close',className:'main',onclick:close}));
    if(k==='blocks')sheet.replaceChildren(head('Blocks'),el('p',{textContent:`Pick one for place ${slot+1} in your bar.`}),G(false,...BLOCKS.map(b=>el('button',{className:d.slots.includes(b.id)?'on':'',onclick:()=>{d.slots[slot]=b.id;plan=null;later();say('pick');close()}},el('img',{src:pic(b.id),alt:''}),b.title,el('small',{textContent:cost(b.cost)})))));
    else sheet.replaceChildren(head('Plans'),el('p',{textContent:'Pick one, look at a good spot, and it stands there at once.'}),G(true,...Object.entries(PLANS).map(([id,P])=>el('button',{onclick:()=>{choosePlan(id);close()}},el('img',{src:planPic(id),alt:''}),P.title,el('small',{textContent:P.about}),el('small',{textContent:cost(new Blocks({height:()=>0,rim:99}).plan(id,0,0).cost)})))));
    const n=here(),how=el('div',{className:'how'});how.append(...(n?[el('button',{textContent:'Keep a copy',onclick:()=>{D().places[n.room.place]=shared.B.save();if(home?.place===n.room.place)home=null;A.save();A.toast('Kept. You will find it when you are on your own.');close()}}),el('p',{textContent:'Puts what you all built here into your own land. It replaces what you built there alone.'})]:[...[false,true].map(g=>el('button',{className:!!d.gather===g?'on':'',textContent:g?'Gather first':'Build freely',onclick:()=>{d.gather=g;w.gathering=g;later();open(k)}})),el('p',{textContent:d.gather?'Swing your tail near a tree for wood, near a rock for stone. Leaf piles give leaves.':'Every block is free.'})]));sheet.children[1].before(how);
    draw();sheet.querySelector('button')?.focus({preventScroll:true})
  }
  const lock=()=>{if(A.touch||!on||page)return;try{const p=A.canvas.requestPointerLock?.();p?.catch?.(()=>{})}catch{}},unlock=()=>{if(document.pointerLockElement){held=null;letGo=true;document.exitPointerLock()}};let letGo=false;
  function toggle(to=!on){
    to=!!to&&!!w?.blocks&&A.playing();if(to===on)return;on=to;const v=A.view;if(on){keep={dist:v.dist,tilt:v.tilt};v.shoulder=A.touch?.5:1.15;v.dist=4.6;v.tilt=A.touch?.5:.38;turn=null;lock();say('pick')}else{v.shoulder=0;v.dist=keep.dist;v.tilt=Math.max(-.05,keep.tilt);v.held=0;plan=null;page=null;held=null;mouse=null;tapAt=null;unlock();bv.ghost(null);bv.outline(null);if(timer)write()}draw()
  }
  function frame(dt){
    const n=here();if(n&&shared?.n!==n){if(shared)part();join(n)}else if(!n&&shared)part();if(shared)flush();if(w&&w.blocks&&w.gathering!==!!gather())w.gathering=!!gather();
    if(on&&!A.playing())toggle(false);
    if(on&&!page){const v=A.view;v.held=1;v.dist=v.tilt<-.08?Math.max(1.5,Math.min(4.6,1.05/Math.sin(-v.tilt))):4.6;if(held&&performance.now()>held.next){held.next=performance.now()+170;act(held.what)}
      aim();if(plan){bv.outline(null);bv.ghost(planned?.list,!planned?.why)}else{const h=target?.hit;bv.outline(h&&(!A.touch||mode==='remove')?h:null);bv.ghost(target&&mode==='place'&&!(h&&kindOf(h.value).opens)?[[cell(target.x,target.y,target.z),target.value]]:null,target?.free);}}
    else if(!on){bv.ghost(null);bv.outline(null)}
    bv.frame(dt)
  }
  // ---- input. Runs before the game, and stops what it has used
  const eat=e=>{e.stopImmediatePropagation();e.preventDefault()},onView=e=>e.target===A.canvas;
  addEventListener('keydown',e=>{
    if(e.target.matches?.('input,select')||e.altKey)return;
    if(e.code==='KeyB'&&!e.ctrlKey&&!e.metaKey&&!e.repeat&&(on||A.playing())&&w?.blocks){eat(e);page?(page=null,draw(),lock()):toggle();return}
    if(!on)return;if((e.ctrlKey||e.metaKey)&&e.code==='KeyZ'){eat(e);step(!e.shiftKey);return}if((e.ctrlKey||e.metaKey)&&e.code==='KeyY'){eat(e);step(false);return}if(e.ctrlKey||e.metaKey)return;
    if(page){if(e.code==='Escape'){eat(e);page=null;draw();lock()}else if(e.code!=='Tab'&&e.code!=='Enter'&&e.code!=='Space')e.stopImmediatePropagation();return}
    const d=/^(Digit|Numpad)([1-9])$/.exec(e.code);if(d){eat(e);slot=+d[2]-1;plan=null;say('pick');draw();return}
    const f={KeyE:()=>{act('place')},Enter:()=>act('place'),KeyX:()=>act('remove'),KeyR:()=>{turn=((turn??0)+1)%4},KeyZ:()=>step(true),KeyY:()=>step(false),KeyT:()=>open('blocks'),KeyP:()=>open('plans'),KeyL:()=>{},Escape:()=>plan?choosePlan(null):toggle(false)}[e.code];if(f){eat(e);if(!e.repeat||e.code==='KeyE'||e.code==='KeyX')f()}
  },true);
  addEventListener('pointerdown',e=>{if(!on||page||!onView(e))return;if(e.pointerType!=='mouse')return;const what=e.button===2?'place':e.button===1?'pick':'remove';if(locked){eat(e);act(what);held=what==='pick'||plan?null:{what,next:performance.now()+330}}else{mouse=xy(e);if(e.button!==0){eat(e);act(what)}}},true);
  addEventListener('pointerup',e=>{held=null;if(!on||page||!onView(e))return;if(e.pointerType==='mouse'){if(locked)eat(e);return}},true);
  // a short tap: the finger did not move. The game keeps its own idea of drags and sticks, so this one only listens
  let down=null;const xy=e=>[e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2];
  A.canvas.addEventListener('pointerdown',e=>{if(on)down={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now()}});
  A.canvas.addEventListener('pointerup',e=>{const p=down;if(!on||page||locked||p?.id!==e.pointerId)return;down=null;if(performance.now()-p.t>350||Math.hypot(e.clientX-p.x,e.clientY-p.y)>10||e.pointerType==='mouse'&&e.button!==0)return;tapAt=xy(e);act(e.pointerType==='mouse'?'remove':mode);tapAt=null});
  addEventListener('pointermove',e=>{if(!on||page)return;if(locked){eat(e);const v=A.view;const c=x=>Math.max(-150,Math.min(150,x||0));v.yaw-=c(e.movementX)*.0024;v.tilt=Math.max(-.85,Math.min(1.35,v.tilt+c(e.movementY)*.0022))}else if(e.pointerType==='mouse')mouse=xy(e)},true);
  addEventListener('contextmenu',e=>{if(on&&onView(e))eat(e)},true);
  addEventListener('wheel',e=>{if(!on||page||!onView(e))return;e.stopImmediatePropagation();const t=performance.now();if(t-looked<45)return;looked=t;plan=null;slot=(slot+Math.sign(e.deltaY)+9)%9;say('pick');draw()},{capture:true,passive:true});
  document.addEventListener('pointerlockchange',()=>{const was=locked;locked=document.pointerLockElement===A.canvas;held=null;if(was&&!locked&&!letGo&&on&&!page)toggle(false);letGo=false;if(on)draw()});
  addEventListener('pagehide',()=>{if(timer)write()});
  return{get on(){return on},toggle,show,frame,view:bv,open,act,plan:choosePlan,get target(){return target},get planned(){return planned},get shared(){return shared},set slot(i){slot=i;plan=null;draw()},write}
}
