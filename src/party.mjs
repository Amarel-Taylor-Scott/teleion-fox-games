// The party on the screen. The rules decide everything (core/rules.mjs). This file shows what they say, one event after the other,
// and then asks the player what the current phase needs. So a player who comes back in the middle sees the right thing at once.
import {arenaScore} from './net.mjs';
import {icon,spaceIcon} from './party-icons.mjs';
const COAT=['#ffffff','#ff8f86','#8fb4ff','#a6f08a','#ffe25a','#c993ff','#7fe8dc','#ffa3cf'],PEN=['#ff9d3c','#ff6a5a','#6fa8ff','#8fe06a','#ffd24a','#c78aff','#5fe0d0','#ff8fc0'];
const {sin,cos,atan2,hypot,PI,min,max,tan}=Math,touch=matchMedia('(pointer:coarse)').matches;
// the keys each kind of small game uses, besides walking
const KEYS={race:['jump'],trail:['jump'],slide:['jump'],fly:['jump'],hop:['jump'],thinice:['jump'],douse:['act'],dig:['act'],channel:['act'],beam:['act'],echo:['act'],cache:['act','sniff'],soccer:['tail'],mice:['pounce'],salmon:['pounce','tail'],tag:['pounce'],push:[],herd:[],gather:[],freeze:[]};
const KEY={move:['WASD','Walk and steer'],jump:['Space','Jump'],act:['E','Use'],pounce:['Q','Pounce'],tail:['F','Tail'],sniff:['Z','Sniff (hold)']};
const SAY={home:'Home. Four coins.',coin:'Coins!',thorn:'Ouch, thorns.',gift:'A present!',plain:'A quiet spot.',spot:'A star place. Not today.',luck:'Luck!',duel:'A duel!',shop:'The shop.',warp:'Down the fox hole.',mud:'Mud. Sticky paws.',secret:'A secret! Eight coins.'};

export function party(A,net){
  const {$,el,view,onto,play,World,guide,FX,toast,wait}=A,home=!!net.home;
  let RULES,R,P,BOARDS,over=false,seats={},bw=null,B=null,world='',pending=0,busy=Promise.resolve(),bots=[],sent=false,practising=false,preview=null,camNow=null,lesson=null,shown={},tween=1;
  const room=()=>net.room,who=i=>room().players.find(p=>p.i===i),name=i=>i===net.me?'You':who(i)?.name??'A fox',has=i=>i===net.me?'You have':name(i)+' has',W=()=>A.world();
  // ---- the frame around the picture
  const ui=el('div',{id:'pty'}),top=el('div',{className:'p-top'}),list=el('div',{className:'p-seats'}),mapBox=el('button',{className:'p-map',title:'See the whole board'}),dock=el('div',{className:'p-dock'}),page=el('main',{className:'p-page',hidden:true}),dice=el('div',{className:'p-dice'}),marks=el('div'),news=el('p',{className:'p-news'}),plop=el('div',{className:'p-plop',hidden:true});
  news.setAttribute('role','status');ui.append(top,list,mapBox,marks,news,dice,dock,plop,page);
  const button=(t,f,c='')=>el('button',{className:c,onclick:()=>{f()}},...(Array.isArray(t)?t:[t]));
  const pic=(html,c='')=>{const s=el('i',{className:'ic '+c});s.innerHTML=html;return s};
  const coins=n=>el('span',{className:'coins'},pic(icon('coin')),String(n)),starsOf=n=>el('span',{className:'stars2'},pic(icon('star')),String(n));
  const tag=i=>el('span',{className:'tag',style:`--c:${PEN[i]}`},name(i));
  const pinBox=el('div'),pins={};ui.prepend(pinBox);let newsT;const tell=(t,s=2.2)=>{news.textContent=t;news.classList.add('on');clearTimeout(newsT);newsT=setTimeout(()=>news.classList.remove('on'),s*1000)};
  const fast=()=>document.hidden||pending>16,pause=s=>fast()?0:wait(s*tween);
  const tick=()=>new Promise(r=>{let d=false;const g=()=>{if(!d){d=true;r()}};requestAnimationFrame(g);setTimeout(g,90)});
  async function glide(ms,f){if(fast()){f(1);return}const t0=performance.now();for(;;){const u=min(1,(performance.now()-t0)/(ms*tween));f(u);if(u>=1)return;await tick()}}
  const queue=f=>{pending++;net.hold=true;busy=busy.then(()=>over?0:f()).catch(e=>console.error(e)).then(()=>{pending--;if(home)net.hold=pending>0||practising})};

  // ---- cameras
  const cam=f=>{camNow=f;view.cam.clearViewOffset();view.size(innerWidth,innerHeight);A.cam(f)};
  const reach=()=>{const X=B.spaces.map(q=>q.x),Z=B.spaces.map(q=>q.z),a=min(...X),b=max(...X),c=min(...Z),d=max(...Z);return[(b-a)/2,(d-c)/2,(a+b)/2,(c+d)/2]};
  const whole=()=>{let t=0;const c=(v,dt)=>{t+=dt;const a=v.cam.aspect,tall=a<1,[rx,rz,cx,cz]=reach(),w=(tall?rz:rx)+6,h=(tall?rx:rz)+3,f=tall?52:44,half=tan(f/2*PI/180),d=max(w/(half*a),h*(tall?1:.93)/half)*(tall?.98:1.02),up=1.02,s=sin(t*.18)*.06+(tall?PI/2:0);
    v.cam.fov=f;v.cam.position.set(cx+sin(s)*d*cos(up),d*sin(up)+3,cz+cos(s)*d*cos(up));v.cam.lookAt(cx+sin(s)*2,-1,cz+cos(s)*1.5);v.scene.fog.near=d*1.1;v.scene.fog.far=d*3.2};c.whole=true;return c};
  const at3=()=>({x:0,y:0,z:0});
  const follow=(e,near=1.3)=>{const g=at3();let first=!camNow?.board;const f=(v,dt)=>{const l=hypot(e.x,e.z)||1,tall=v.cam.aspect<1,r=(tall?10.5:9)*near,ux=e.x/l,uz=e.z/l,k=first?1:min(1,dt*2.6);first=false;const X=e.x+ux*r,Z=e.z+uz*r,Y=e.y+(tall?9:7)*near;v.cam.position.x+=(X-v.cam.position.x)*k;v.cam.position.y+=(Y-v.cam.position.y)*k;v.cam.position.z+=(Z-v.cam.position.z)*k;g.x+=(e.x-ux*2-g.x)*(g.y?k*1.5:1);g.z+=(e.z-uz*2-g.z)*(g.y?k*1.5:1);g.y+=(e.y+.5-g.y)*(g.y?k*1.5:1);v.cam.fov=tall?56:46;v.cam.lookAt(g.x,g.y-(tall&&lesson?3.2:tall?.8:0),g.z);v.scene.fog.near=45;v.scene.fog.far=170};f.board=true;return f};
  const orbit=(e,r=7,h=3)=>{let a=e.rot+2.6;return(v,dt)=>{a+=dt*.16;v.cam.position.set(e.x+sin(a)*r,max(e.y+h,W().land.height(e.x+sin(a)*r,e.z+cos(a)*r)+.8),e.z+cos(a)*r);v.cam.fov=v.cam.aspect<1?58:46;v.cam.lookAt(e.x,e.y+.7,e.z)}};
  // a camera that paints only into one box of a page
  const inBox=box=>{let yaw=null;return(v,dt)=>{const p=W().player,b=box.getBoundingClientRect();yaw??=p.rot;let d=(p.rot-yaw+PI)%(2*PI);if(d<0)d+=2*PI;yaw+=(d-PI)*min(1,dt*1.6);const r=8.5,x=p.x+sin(yaw)*r,z=p.z+cos(yaw)*r;v.cam.position.set(x,max(p.y+4,W().land.height(x,z)+1),z);v.cam.fov=50;v.cam.aspect=b.width/b.height;v.cam.lookAt(p.x,p.y+.8,p.z);v.cam.setViewOffset(b.width,b.height,-b.left,-b.top,innerWidth,innerHeight)}};

  // ---- the board in the world
  // who shares a space stands side by side, facing the way on; five and more make two rows. Nobody stands inside somebody
  const pos=(n,i)=>{const q=B.spaces[n],z=B.spaces[q.next[0]]??q,here=(net.room?.players??[]).filter(p=>p.at===n||p.i===i).map(p=>p.i).sort((a,b)=>a-b),k=Math.max(0,here.indexOf(i)),all=Math.max(1,here.length),rows=all>4?2:1,per=Math.ceil(all/rows),row=Math.floor(k/per),inRow=Math.min(per,all-row*per),side=(k%per-(inRow-1)/2)*.68,back=rows>1?(row-.5)*1.8:0,l=hypot(z.x-q.x,z.z-q.z)||1,ux=(z.x-q.x)/l,uz=(z.z-q.z)/l;return{x:q.x-uz*side-ux*back,z:q.z+ux*side-uz*back,y:bw.land.height(q.x,q.z)+(q.y??0)+.3}};
  const big=look=>onto().part(look,'Look')?.size??1;
  const paint=(f,i)=>{if(!f)return;const seen=new Set();f.root.traverse(m=>{if(!m.isMesh||!(m.material?.map||m.userData.fur)||seen.has(m.material))return;seen.add(m.material);m.material.color.multiply(m.material.color.clone().set(COAT[i]))})};
  const redraw=(...types)=>{for(const s of view.sets)if(!types.length||types.includes(s.im.userData.type)||types.some(t=>typeof t==='function'&&t(s)))view.place(s)};
  const standFox=(e,n,i)=>{Object.assign(e,pos(n,i));const q=B.spaces[n],z=B.spaces[q.next[0]];e.rot=atan2(-(z.x-q.x),-(z.z-q.z));e.speed=0;e.air=0};
  function dress(){if(world!=='board')return;for(const p of room().players){if(!seats[p.i]){const e={id:-50-p.i,type:p.look,x:0,y:0,z:0,rot:0,size:big(p.look)*1.05,on:true,speed:0,dist:0,air:0,lean:0,seed:.3};paint(view.addFox(e),p.i);seats[p.i]=e;standFox(e,running()?p.at:B.home,p.i)}}for(const i of Object.keys(seats))seats[i].on=!!who(+i)}
  const running=()=>room()&&room().phase!=='lobby';
  function board(){
    const id=room().set.board;B=BOARDS[id];seats={};bots=[];preview=null;
    if(bw?.place!==id){bw=new World(onto(),id,room().seed,{hero:who(net.me)?.look??'Rowan'});bw.player.on=false;bw.prize=bw.add('GreatStar',0,0);bw.prize.roll=0;bw.prize.on=false;bw.honeys=Array.from({length:8},()=>{const e=bw.add('HoneyPatch',0,0);e.on=false;return e});bw.guide=bw.add('MarshFrog',B.spaces[B.home].x+2.6,B.spaces[B.home].z+2.2,2.6);bw.guide.on=false;
      const by=new Map(B.spaces.map((q,i)=>[q.x.toFixed(1)+q.z.toFixed(1),i]));bw.on=[];for(const e of bw.list)if(e.type.startsWith('Space')){const i=by.get(e.x.toFixed(1)+e.z.toFixed(1));if(i!==undefined)bw.on[i]=e}
      bw.ice=bw.list.filter(e=>e.type==='IceFloe'||e.type==='PathArrow'&&id==='HolidayLake'&&B.spaces.some(q=>q.g==='ice'&&hypot(q.x-e.x,q.z-e.z)<2.6)).concat(B.spaces.flatMap((q,i)=>q.g==='ice'?[bw.on[i]]:[]));bw.lamps=bw.list.filter(e=>e.type==='SpiritPostLit').map(e=>[e,B.spaces.reduce((a,q)=>q.g&&hypot(q.x-e.x,q.z-e.z)<hypot(a.x-e.x,a.z-e.z)?q:a,{x:1e9,z:0}).g]);bw.big=bw.list.filter(e=>['MarketStall','Cottage','BlueCottage','LanternTree','GreatTrunk','HolidayTree','Well','CanopyPost','BeanUp','BeanDown','LeafSlide'].includes(e.type)||onto().isA(e.type,'Tree'));bw.boat=bw.list.find(e=>e.type==='FerryBoat');bw.stalks=bw.list.filter(e=>e.type==='BeanUp'||e.type==='BeanDown');for(const e of bw.stalks)e.full=e.size;if(bw.boat){bw.boat.y=bw.water-.05;const [p,q]=B.special.dock.map(i=>B.spaces[i]);bw.boat.z=(p.z+q.z)/2}}
    world='board';play(false);A.show(bw);view.foxes.find(f=>f.e===bw.player).root.visible=false;dress();layout(true);
  }
  // the parts of the board that change
  function layout(now){
    const r=room();if(world!=='board'||!r.bonus)return;
    const q=B.spaces[r.star];bw.prize.on=true;if(!bw.prize.fly){bw.prize.x=q.x;bw.prize.z=q.z;bw.prize.y=bw.land.height(q.x,q.z)+(q.y??0)+2.8}
    const H=Object.keys(r.honey).map(Number);bw.honeys.forEach((e,k)=>{e.on=k<H.length;if(e.on){const h=B.spaces[H[k]];Object.assign(e,{x:h.x,z:h.z,y:bw.land.height(h.x,h.z)+(h.y??0)})}});
    const sp=r.sp??{};if(r.set.board==='HolidayLake'){for(const e of bw.ice)e.on=!sp.back;for(const e of bw.ice)if(e.type==='IceFloe')e.char=sp.back?0:.1*(B.special.strength-sp.left)}
    for(const [e,g] of bw.lamps){e.lit=g===sp.dark?0:1;e.size=1;e.char=g===sp.dark?.85:0}
    B.spaces.forEach((s,i)=>{if(['north','middle','south'].includes(s.g)&&bw.on[i])bw.on[i].char=s.g===sp.dark?.6:0});
    if(bw.boat&&!bw.boat.busy){const [a,b]=B.special.dock.map(i=>B.spaces[i]);bw.boat.x=sp.side==='west'?-3:3;bw.boat.z=(a.z+b.z)/2;bw.boat.y=bw.water-.05}
    for(const e of bw.stalks)e.want=e.type==='BeanUp'===(sp.way==='up')?1:.16;if(now)for(const e of bw.stalks)e.size=e.full*e.want;
    redraw();map()
  }
  // ---- the small map: the same graph, drawn flat
  const DOT={home:'#ff9d3c',plain:'#dfe8e2',secret:'#dfe8e2',spot:'#fff0b8',coin:'#f2b52e',thorn:'#d0506a',gift:'#f08ab8',luck:'#4fc06a',duel:'#e0563a',shop:'#3fa0e0',warp:'#a066e8',mud:'#8a6540'};
  const drawMap=(id,r)=>{const b=BOARDS[id],o=n=>[b.spaces[n].x,b.spaces[n].z];let s=`<svg viewBox="-44 -40 90 80" aria-hidden="true">`;b.spaces.forEach((q,i)=>{for(const n of q.next){const g=b.gates[i+'>'+n],[x,z]=o(n),shut=g&&r?.open&&!r.open.includes(g);s+=`<path d="M${q.x} ${q.z}L${x} ${z}" style="fill:none;stroke:${shut?'#ff8a7a':g?'#9fe8ff':'#8fb3a6'};stroke-width:${g?1.1:.8}" ${shut?'stroke-dasharray="1.4 1.6"':''}/>`}});b.spaces.forEach(q=>{s+=`<circle cx="${q.x}" cy="${q.z}" r="1.55" fill="${DOT[q.k]}"/>`});
    if(r?.star!=null){const [x,z]=o(r.star);s+=`<g transform="translate(${x} ${z}) scale(.42)"><path transform="translate(-12 -12)" d="M12 1l3.3 7.2 7.7.9-5.7 5.3 1.5 7.7L12 18.200l-6.800 3.900 1.500-7.700L1 9.100l7.700-.900z" style="fill:#ffe9a0;stroke:#5a3a00;stroke-width:1.6"/></g>`;for(const p of r.players)s+=`<circle cx="${b.spaces[p.at].x+cos(p.i*.8)*1.2}" cy="${b.spaces[p.at].z+sin(p.i*.8)*1.2}" r="2.200" fill="${PEN[p.i]}" stroke="#0c2723" stroke-width=".7"/>`}return s+'</svg>'};
  const map=()=>{mapBox.innerHTML=drawMap(room().set.board,room())};
  let wide=false;mapBox.onclick=()=>{if(world!=='board'||pending)return;wide=!wide;cam(wide?whole():follow(seats[room().turn??net.me]))};

  // ---- score list and top line
  const keepShown=()=>{shown={};for(const p of room().players)shown[p.i]={coins:p.coins,stars:p.stars}};
  function crowd(){
    const r=room(),run=running();list.hidden=mapBox.hidden=top.hidden=!run||world!=='board'||!page.hidden;if(!run)return;
    const L=[...r.players].sort((a,b)=>(shown[b.i]?.stars??0)-(shown[a.i]?.stars??0)||(shown[b.i]?.coins??0)-(shown[a.i]?.coins??0));
    list.replaceChildren(...L.map(p=>el('div',{className:(r.turn===p.i?'turn ':'')+(p.on?'':'off'),style:`--c:${PEN[p.i]}`},el('b',{textContent:name(p.i)}),starsOf(shown[p.i]?.stars??0),coins(shown[p.i]?.coins??0),el('span',{className:'bag'},...p.pack.map(k=>pic(icon(k),'it'))))));
    top.replaceChildren(el('b',{textContent:`Round ${max(1,r.round)} of ${r.set.rounds}`}),...(r.twist?[el('span',{className:'pill hot',textContent:P.twists[r.twist].name})]:[]),button('Rules',()=>rules(),'small'),button('Leave',()=>sure(),'small'),el('span',{className:'bonus'},...r.bonus.map(b=>{const k=P.bonus[b].stat,m=max(...r.players.map(p=>p.st[k])),L=m>0?r.players.filter(p=>p.st[k]===m):[];return el('span',{className:'pill',title:`${P.bonus[b].name}: ${P.bonus[b].say}`},pic(icon('star')),el('span',{className:'w',textContent:P.bonus[b].say}),...L.slice(0,3).map(p=>el('i',{className:'dot',style:`background:${PEN[p.i]}`})))})),)
  }
  const sure=()=>{ask('Leave the party?','A computer fox plays on for you.',[button('Leave',leave,'main'),button('Stay',()=>settle())])};

  // ---- asking the player
  let askedUntil=0,bar=null;
  function ask(title,text,buttons,o={}){
    marks.replaceChildren();points=[];askedUntil=home||lesson?0:room().until;bar=askedUntil?el('i',{className:'time'},el('u')):null;dock.replaceChildren(...(title?[el('h2',{},...[].concat(title))]:[]),...(text?[el('p',{},...[].concat(text))]:[]),el('div',{className:'row '+(o.row??'')},...buttons),...(bar?[bar]:[]));dock.classList.add('on');dock.querySelector('.main')?.focus({preventScroll:true})
  }
  const unask=()=>{dock.classList.remove('on');marks.replaceChildren();points=[]};let points=[];
  const send=(t,d)=>()=>{FX.land?.();unask();if(net.do(t,d)===false)setTimeout(settle,400)};
  const itemCard=(k,f,price)=>button([pic(icon(k),'it big'),el('b',{textContent:P.items[k].name}),el('small',{textContent:P.items[k].say}),...(price?[coins(P.items[k].price)]:[])],f,'item');
  const back=()=>button('Back',()=>settle());
  function useItem(k){const I=P.items[k];
    if(I.needs==='fox')ask(I.name,'Who trades places with you?',[...room().players.filter(p=>p.i!==net.me).map(p=>{const d=RULES.distance(ruleView(),p.at);return button([tag(p.i),el('small',{textContent:d+' to the star'})],send('use',{item:k,on:p.i}),'fox')}),back()]);
    else if(I.needs==='steps')ask(I.name,`How far? The star is ${RULES.distance(ruleView(),who(net.me).at)} steps away.`,[...Array.from({length:P.exactMax},(_,n)=>button(String(n+1),send('use',{item:k,on:n+1}),'num')),back()]);
    else send('use',{item:k,on:-1})()}
  const ruleView=()=>({set:room().set,open:room().open,star:room().star});
  const nameWay=(from,to)=>{const g=B.gates[from+'>'+to],G={ice:'Across the ice',west:'Take the ferry',east:'Take the ferry',north:'The north path',middle:'The middle path',south:'The south path',up:'Up the bean stalk',down:'Down the bean stalk'};if(g)return G[g];const q=B.spaces[from],z=B.spaces[to];if((q.y??0)>(z.y??0)+3)return 'Down the big leaf';
    return q.next.indexOf(to)===0?'Stay on this path':'Take the turn'};

  // What the current phase needs from this player. Safe to call at any time.
  function settle(){
    if(over||!room())return;const r=room(),me=net.me,ph=r.phase;keepShown();if(ph==='lobby')return lobby();
    if(['ready','play'].includes(ph)){if(ph==='ready')return ready();return}
    if(ph==='results'){if(!page.classList.contains('res'))results({ranks:r.game.ranks,points:r.game.points,mode:r.game.mode,id:r.game.id});return waiting()}
    if(ph==='over'){if(!page.classList.contains('end'))ending({bonus:[],standings:RULES.standings({order:r.order,seats:Object.fromEntries(r.players.map(p=>[p.i,p]))})},true);return}
    if(ph==='intro')return intro();
    closePage();dress();layout();crowd();if(world!=='board')return;for(const p of r.players){const f=seats[p.i],q=pos(p.at,p.i);if(f&&hypot(f.x-q.x,f.z-q.z)>.6)standFox(f,p.at,p.i)}
    const t=r.step,turn=r.turn;if(turn!=null&&!wide)cam(camNow?.who===turn?camNow:Object.assign(follow(seats[turn]),{who:turn}));
    if(ph==='twist'){if(r.picker===me)ask('You choose the last rounds',"You are at the back, so this is yours.",Object.entries(P.twists).map(([k,v])=>button([el('b',{textContent:v.name}),el('small',{textContent:v.say})],send('twist',{id:k}),'item')),{row:'flat'});else{unask();tell(`${name(r.picker)} is at the back and chooses a rule for the last rounds`,8)}return}
    if(ph==='duel'){if(t.duel.includes(me)&&!t.signed.includes(me)){const o=t.duel.find(i=>i!==me);ask(['Duel with ',tag(o)],'Paw catches tail. Tail tickles nose. Nose finds paw. Five coins.',R.signs.map(k=>button([pic(icon(k),'it big'),el('b',{textContent:k[0].toUpperCase()+k.slice(1)})],send('sign',{sign:k}),'item')),{row:'flat'})}else{unask();tell(`${name(t.duel[0])} against ${name(t.duel[1])}`,8)}return}
    if(turn!==me){unask();if(!pending)tell(`${name(turn)}: ${({roll:'about to roll',way:'choosing a way',shop:'shopping',rival:'looking for a rival'})[ph]}`,8);return}
    news.classList.remove('on');const mine=who(me);
    if(ph==='roll'){const d=RULES.distance(ruleView(),mine.at),usable=t.used?[]:mine.pack.filter(k=>!P.items[k].passive);
      ask(null,[`The star is ${d} steps away and costs ${r.cost} coins. `,`${has(me)} ${mine.coins}.`,...(mine.mud?[' Your paws are muddy: no die over three.']:[])],[button([pic(icon('dice')),'Roll'],send('roll'),'main'),...usable.map(k=>button([pic(icon(k),'it'),P.items[k].name],()=>useItem(k),'use')),...mine.pack.filter(k=>P.items[k].passive).map(k=>el('span',{className:'pill',title:P.items[k].say},pic(icon(k),'it'),P.items[k].name))])}
    if(ph==='way'){
      ask(t.left===1?'One step left. Which way?':`${t.left} steps left. Which way?`,null,t.ways.map((w,k)=>button([el('b',{textContent:'ABC'[k]+'  '+nameWay(mine.at,w.to)}),el('small',{textContent:w.star===1?'The star is right there':`${w.star} steps to the star`})],send('way',{to:w.to}),'item '+(k?'':'main2'))));points=t.ways.map((w,k)=>({at:w.to,text:'ABC'[k]}));marks.replaceChildren(...points.map(p=>p.el=button(p.text,send('way',{to:p.at}),'p-mark')))}
    if(ph==='shop')ask('The shop',[`${has(me)} ${mine.coins} coins. A star costs ${r.cost}.`],[...t.shop.map(k=>{const b=itemCard(k,send('buy',{item:k}),true);b.disabled=P.items[k].price>mine.coins;return b}),button('Walk on',send('pass'),'main')]);
    if(ph==='rival')ask('A duel! Who will it be?','The winner takes up to five coins.',r.players.filter(p=>p.i!==me).map(p=>button([tag(p.i),coins(p.coins)],send('rival',{on:p.i}),'fox')))
  }

  // ---- pages
  function open(cls,...kids){unask();news.classList.remove('on');page.className='p-page '+cls;page.hidden=false;page.replaceChildren(...kids);page.scrollTop=0;crowd();page.querySelector('.main')?.focus({preventScroll:true})}
  function closePage(){if(page.hidden)return;page.hidden=true;page.className='p-page';page.replaceChildren();crowd()}
  const others=()=>room().players.filter(p=>!p.bot&&p.on);
  function waiting(){const r=room(),row=page.querySelector('.marks');if(!row)return;row.replaceChildren(...others().map(p=>el('span',{className:'tag '+(r.marks.includes(p.i)?'yes':''),style:`--c:${PEN[p.i]}`},(r.marks.includes(p.i)?'✓ ':'')+name(p.i))));row.hidden=others().length<2;const b=page.querySelector('.go');if(b&&r.marks.includes(net.me)){b.disabled=true;b.textContent='Waiting for the others'}}
  const goOn=(t)=>button(t,()=>net.do('ready'),'main go');
  let LV=2;
  function lobby(){
    if(lesson)return;if(world!=='board'||bw?.place!==room().set.board){queue(()=>world==='board'&&bw?.place===room().set.board?0:A.veil(()=>{board();cam(whole())}));queue(()=>{if(room().phase==='lobby'&&!lesson)drawLobby()});if(room().phase==='lobby'&&!page.hidden)drawLobby();return}dress();drawLobby()
  }
  function drawLobby(){
    if(room().phase!=='lobby'||rulesOpen)return;const r=room(),host=net.isHost,nb=r.players.filter(p=>p.bot).length,free=8-r.players.length+nb,lv=r.players.find(p=>p.bot)?.bot??LV,scroll=page.scrollTop;
    const seg=(L,on,f)=>el('div',{className:'seg'},...L.map(([v,t])=>{const b=button(t,()=>f(v),v===on?'on':'');b.disabled=!host;b.setAttribute('aria-pressed',v===on);return b}));
    const minutes=n=>Math.round(n*2.1+(r.players.length-4)*.12*n);
    open('lob',el('header',{},el('div',{},el('h1',{textContent:net.code?`Room ${net.code}`:'Party'}),el('p',{textContent:net.code?'Friends choose Party, then Join a friend, and type these five letters.':'Hop around a board, buy stars, play small games. Most stars win.'})),el('div',{className:'row'},...(home?[button('Learn to play',()=>learn())]:[]),button('Rules',()=>rules()),button('Leave',leave))),
      el('div',{className:'boards'},...Object.entries(BOARDS).map(([k,b])=>{const c=button([el('b',{textContent:b.title}),el('small',{textContent:b.rule[0]})],()=>net.do('set',{board:k,rounds:r.set.rounds}),'card'+(k===r.set.board?' on':''));c.style.setProperty('--art',`url(./art/board-${k}.jpg)`);c.disabled=!host;c.setAttribute('aria-pressed',k===r.set.board);return c})),
      el('div',{className:'opts'},el('div',{},el('h3',{textContent:'Length'}),seg(P.lengths.map(n=>[n,[el('b',{textContent:`${n} rounds`}),el('small',{textContent:`about ${minutes(n)} min`})]]),r.set.rounds,v=>net.do('set',{board:r.set.board,rounds:v}))),
        el('div',{},el('h3',{textContent:'Computer foxes'}),seg(Array.from({length:free+1},(_,n)=>[n,String(n)]),nb,v=>net.do('bots',{n:v,level:lv}))),el('div',{},el('h3',{textContent:'They are'}),seg([1,2,3].map(n=>[n,P.bots[n].name]),lv,v=>{LV=v;net.do('bots',{n:nb,level:v})}))),
      el('div',{className:'foot'},el('div',{className:'tags'},...r.players.map(p=>tag(p.i))),host?(()=>{const b=button(r.players.length<2?'Add a fox to start':'Start the party',()=>net.do('start'),'main');b.disabled=r.players.length<2;return b})():el('p',{textContent:'The host starts the party.'})));page.scrollTop=scroll
  }
  const bonusRow=()=>room().bonus.map(b=>el('li',{},pic(icon('star'),'it'),el('div',{},el('b',{textContent:P.bonus[b].name}),el('small',{textContent:P.bonus[b].say}))));
  function intro(){if(page.classList.contains('int'))return waiting();if(world!=='board')board();dress();layout(true);cam(whole());
    open('int side',el('h1',{textContent:B.title}),...B.rule.map(t=>el('p',{textContent:t})),el('h3',{textContent:'Three bonus stars at the end'}),el('ul',{className:'bon'},...bonusRow()),el('h3',{textContent:'Order'}),el('div',{className:'tags'},...room().order.map(tag)),el('div',{className:'marks tags'}),goOn('Let us go'));waiting()}

  // ---- small games
  const newGame=(g,seed,seconds)=>{const w=new World(onto(),g.id,seed,{fair:true,hero:onto().part(g.id,'Arena').hero||who(net.me)?.look||'Rowan'});w.arena={...w.arena,seconds};return w};
  const teamText=g=>g.mode==='all'?['All against all. The best score gets eight coins.']:g.mode==='pairs'?['Two teams. The better average wins.']:g.teams[0][0]===net.me?['You lead, so you play against everybody. Beat what they score on average.']:[name(g.teams[0][0])+' leads and plays against all of you. Your scores count on average.'];
  function ready(){
    const g=room().game;if(practising)return;if(page.classList.contains('rdy')&&page.game===g.seed)return waiting();
    queue(()=>A.veil(()=>{const g=room().game;if(room().phase!=='ready'||page.game===g.seed&&page.classList.contains('rdy'))return;world='game';seats={};const w=newGame(g,g.seed+1,75);A.show(w);paint(view.foxes.find(f=>f.e===w.player),net.me);preview={w,t:0};
      const a=w.arena,kind=w.tasks[0].kind,box=el('div',{className:'hole'},el('span',{textContent:'A computer fox shows how'})),keys=['move',...KEYS[kind]??[]];
      open('rdy',el('div',{className:'left'},box),el('div',{className:'right'},el('span',{className:'pill',textContent:P.games[g.mode].name}),el('h1',{textContent:a.title}),el('p',{textContent:a.how}),el('p',{className:'soft',textContent:teamText(g)[0]}),
        ...(g.teams?[el('div',{className:'teams'},el('div',{className:'tags'},...g.teams[0].map(tag)),el('b',{textContent:'against'}),el('div',{className:'tags'},...g.teams[1].map(tag)))]:[]),
        el('ul',{className:'keys'},...keys.map(k=>el('li',{},el('kbd',{textContent:touch?({move:'Left thumb',sniff:'Look around'})[k]??KEY[k][1]:KEY[k][0]}),touch&&k!=='move'?'Button on the right':KEY[k][1]))),
        el('div',{className:'row'},goOn('I am ready'),button('Practice, 20 seconds',()=>practice(g))),el('div',{className:'marks tags'})));page.game=g.seed;cam(inBox(box));waiting()}))
  }
  const strip=el('div',{className:'p-strip',hidden:true});ui.append(strip);
  function practice(g){practising=true;net.hold=home;preview=null;closePage();const w=newGame(g,g.seed+2,20);A.show(w);paint(view.foxes.find(f=>f.e===w.player),net.me);cam(null);strip.replaceChildren(el('b',{textContent:'Practice. This does not count.'}),button('Stop',()=>unpractice(),'small'));strip.hidden=false;play(true)}
  function unpractice(){if(!practising)return;practising=false;strip.hidden=true;play(false);if(home)net.hold=pending>0;page.className='p-page';if(room().phase==='ready')ready()}
  const ghosts=new Map(),SKILL={1:.5,2:.68,3:.86};
  async function startGame(){
    const g=room().game;if(!g||room().phase!=='play'||W().gameSeed===g.seed)return;practising=false;strip.hidden=true;play(false);
    await A.veil(()=>{closePage();preview=null;world='game';seats={};bots=[];const sec=(g.end-g.start)/1000,w=newGame(g,g.seed,sec);w.gameSeed=g.seed;A.show(w);crowd();
      if(home)for(const p of room().players.filter(p=>p.bot)){const b={i:p.i,k:SKILL[p.bot]*(.9+Math.random()*.2),a:0};if(bots.length<3){b.w=newGame(g,g.seed,sec);b.e={id:-50-p.i,type:p.look,x:w.player.x,y:w.player.y,z:w.player.z,rot:0,size:big(p.look),on:true,speed:0,dist:0,air:0,lean:0,seed:.4};paint(view.addFox(b.e),p.i)}else{const won=Math.random()<P.bots[p.bot].win;b.at=sec*(won?.45+Math.random()*.5:1);b.v=won?300+Math.floor(sec-b.at):Math.floor(Math.random()*200)}bots.push(b)}
      paint(view.foxes.find(f=>f.e===w.player),net.me);ghosts.clear();sent=false;cam(null)});
    if(home){net.s.game.start=net.t+3200;net.s.game.end=net.s.game.start+(g.end-g.start);net.s.until=net.s.game.end+4000;net.room.game.start=net.s.game.start}
    const w=W();for(let n=3;n>0;n--){const t=home?n:net.until(g.start)/1000;if(t<n-1)continue;if(!home&&t>n)await wait(t-n);A.big(String(n),w.arena.title);FX.land?.();if(home)await wait(1);else await wait(max(0,net.until(g.start)/1000-(n-1)))}
    A.big('');if(home){net.s.game.start=net.t-2500;net.s.game.end=net.s.until=net.t+w.arena.seconds*5000}if(W()===w&&room().phase==='play')play(true)
  }
  function finish(e){
    if(practising){FX[e.kind==='won'?'light':'land']?.();play(false);A.big(e.kind==='won'?'That is how it works!':'Now you know it','');setTimeout(()=>{A.big('');unpractice()},1500);return}
    if(sent)return;sent=true;const w=W(),t=w.tasks[0],s=Math.round(arenaScore({won:e.kind==='won',left:home?w.left??0:min(w.left??0,net.until(room().game.end)/1000),part:t?min(1,t.n/t.count):0}));
    let tries=0;const go=()=>{if(over||room().phase!=='play'||tries++>12)return;const r=home?net.score(0,s):net.do('score',{score:s});if(r===false||r?.ok===false&&r.why==='early')setTimeout(go,700)};go();
    play(false);cam(orbit(w.player,8,4));A.big(e.kind==='won'?'Done!':'Time!','Waiting for the others');if(home&&net.s.phase==='play')net.s.until=min(net.s.until,net.t+15000)
  }
  function results(e){
    A.big('');play(false);practising=false;strip.hidden=true;cam(orbit(W().player,8,4));const top=max(1,...e.ranks.map(r=>r.score)),team=e.points!=null,rows=e.ranks.map((r,k)=>{const li=el('li',{className:r.i===net.me?'me':'',style:`--c:${PEN[r.i]};--d:${k*.14}s`},el('b',{className:'place',textContent:r.rank}),el('div',{},el('b',{textContent:name(r.i)}),el('i',{className:'barr'},el('u',{style:`width:${max(3,r.score/top*100)}%`}))),el('span',{className:'plus'},pic(icon('coin')),'+'+r.coins));return li});
    const draw=team&&e.points[0]===e.points[1],won=e.ranks.filter(r=>r.rank===1&&r.score>0),mine=won.some(r=>r.i===net.me);if(mine)FX.secret?.();else FX.light?.();
    open('res',el('h1',{textContent:!won.length?'Nobody scored':draw?'A draw. Everybody wins!':mine?(team&&won.length>1?'Your team won!':'You won!'):team&&won.length>1?'The other team won':`${name(won[0].i)} won`}),el('p',{className:'soft',textContent:e.mode==='all'?'The longer the bar, the better the score.':`${P.games[e.mode].name}. ${e.points[0]} to ${e.points[1]} on average.`}),el('ol',{className:'rank2'},...rows),el('div',{className:'row'},goOn('Back to the board')),el('div',{className:'marks tags'}))
  }
  async function ending(e,quiet){
    if(world!=='board')await A.veil(()=>{closePage();board();cam(whole())});closePage();
    if(!quiet)for(const b of e.bonus){A.big(P.bonus[b.id].name,`${P.bonus[b.id].say}: ${b.winners.length?b.winners.map(name).join(', ')+` (${b.most})`:'nobody'}`);FX.light?.();await pause(1.1);for(const i of b.winners){shown[i].stars++;const f=seats[i];if(f)view.burst(f.x,f.y+1.4,f.z,'#ffe9a0',26,4)}crowd();FX.secret?.();await pause(1.9)}
    A.big('');const w=e.standings[0],f=seats[w];if(f){cam(orbit(f,5.4,2));for(let k=0;k<8;k++)view.burst(f.x+Math.random()*2-1,f.y+2,f.z+Math.random()*2-1,PEN[k],24,5)}FX.open?.();
    open('end side',el('h1',{textContent:w===net.me?'You win the party!':`${name(w)} wins the party!`}),el('ol',{className:'rank2'},...e.standings.map((i,k)=>el('li',{className:i===net.me?'me':'',style:`--c:${PEN[i]};--d:${k*.12}s`},el('b',{className:'place',textContent:k+1}),el('div',{},el('b',{textContent:name(i)})),starsOf(who(i)?.stars??0),coins(who(i)?.coins??0)))),el('div',{className:'row'},...(net.isHost?[button('Play again',()=>net.do('start'),'main')]:[el('p',{textContent:'The host can start another party.'})]),button('Leave',leave)))
  }

  // ---- one event, one small scene
  const face=n=>el('div',{className:'die'},...[[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]][n-1].map(c=>{const d=el('i');d.style.gridArea=`${(c/3|0)+1}/${c%3+1}`;return d}));
  const spark=(i,c,n=16)=>{const f=seats[i];if(f)view.burst(f.x,f.y+1,f.z,c,n,3)};
  const float=(i,...k)=>{const f=seats[i];if(!f||world!=='board')return;const d=el('div',{className:'p-float'},...k);ui.append(d);let t=0;const g=()=>{t+=1/60;const v=project(f.x,f.y+1.6+t*.8,f.z);d.style.left=v.x+'px';d.style.top=v.y+'px';d.hidden=v.hide;t<1.5?requestAnimationFrame(g):d.remove()};g()};
  const project=(x,y,z)=>{const v=view.cam.position.clone().set(x,y,z).project(view.cam);return{x:(v.x+1)/2*innerWidth,y:(1-v.y)/2*innerHeight,hide:v.z>1}};
  const watch=i=>{const f=seats[i];if(f&&camNow?.who!==i){wide=false;cam(Object.assign(follow(f),{who:i}))}};
  async function hopTo(f,to,ms=260,high=1.1){const x0=f.x,y0=f.y,z0=f.z;f.rot=atan2(-(to.x-x0),-(to.z-z0));await glide(ms,u=>{f.x=x0+(to.x-x0)*u;f.z=z0+(to.z-z0)*u;f.y=y0+(to.y-y0)*u+sin(u*PI)*high;f.air=sin(u*PI);f.dist+=.09});f.air=0}
  const SHOW={
    join(e){dress();if(e.i!==net.me)toast(`${name(e.i)} is here`)},leave(e){dress();toast('A friend went home')},away(e){toast(`${name(e.i)} lost the line`)},back(){},
    start(){wide=false;return A.veil(()=>{closePage();bw=null;board();cam(whole())})},
    async round(e){if(world!=='board')await A.veil(()=>{closePage();board();cam(whole())});closePage();keepRound();wide=false;cam(whole());A.big(`Round ${e.round}`,e.round===e.of?'The last one':`of ${e.of}`);FX.flag?.();await pause(1.5);A.big('')},
    async board(e){cam(whole());tell(e.say,3.4);for(const m of e.moved??[]){const f=seats[m.i];if(f){if(e.what==='break')view.burst(f.x,f.y,f.z,'#bfefff',24,4);await hopTo(f,pos(m.to,m.i),620,2.2);standFox(f,m.to,m.i)}}if(e.what==='break')view.shake=.5;FX[e.what==='break'?'wrong':'flag']?.();layout();await pause(2.2);camNow=null},
    async help(e){tell(`${name(e.i)} ${e.i===net.me?'are':'is'} at the back and get${e.i===net.me?'':'s'} a small wind from behind`,3);await pause(.8)},
    async twist(e){A.big(P.twists[e.id].name,P.twists[e.id].say);FX.open?.();await pause(2.6);A.big('')},
    async use(e){watch(e.i);tell(`${name(e.i)}: ${P.items[e.item].name}`);float(e.i,pic(icon(e.item),'it big'));FX.light?.();layout();await pause(1)},
    async swap(e){const a=seats[e.i],b=seats[e.on];FX.open?.();for(const f of [a,b])view.burst(f.x,f.y+1,f.z,'#c9a0ff',26,4);standFox(a,e.at,e.i);standFox(b,e.to,e.on);await pause(1.1)},
    async dice(e){watch(e.i);unask();const n=e.dice.length;dice.classList.add('on');if(e.i!==net.me)tell(`${name(e.i)} roll${'s'}`);if(!fast())for(let k=0;k<8;k++){dice.replaceChildren(...e.dice.map(()=>face(1+Math.random()*6|0)));FX.land?.();await pause(.05+k*.012)}
      dice.replaceChildren(...e.dice.map(face),...(e.plus?[el('b',{textContent:'+'+e.plus})]:[]),...(n>1||e.plus?[el('b',{className:'sum',textContent:'= '+(e.dice.reduce((a,b)=>a+b,0)+e.plus)})]:[]));FX.struck?.();await pause(.85);dice.classList.remove('on')},
    async walk(e){watch(e.i);const f=seats[e.i];if(!f)return;for(const n of e.path){const to=pos(n,e.i),far=hypot(to.x-f.x,to.z-f.z)>7;await hopTo(f,to,far?900:230,far?(to.y>f.y+2?.4:2):1);FX.land?.();view.burst(f.x,f.y,f.z,'#ffffff',4,1)}standFox(f,e.path.at(-1),e.i)},
    async sail(){if(!bw?.boat)return;const b=bw.boat;b.busy=true;const x0=b.x,x1=-x0;glide(900,u=>{b.x=x0+(x1-x0)*u;redraw('FerryBoat')}).then(()=>{b.busy=false})},
    crack(e){if(e.left>0){tell(e.left===1?'The ice cracks loudly. One more and it breaks.':'The ice cracks.',2.6);FX.wrong?.()}layout()},
    async coins(e){const s=shown[e.i];if(s)s.coins=e.total;crowd();if(!e.n||e.why==='game')return;float(e.i,pic(icon('coin'),'it'),(e.n>0?'+':'')+e.n);FX[e.n>0?'light':'wrong']?.();spark(e.i,e.n>0?'#ffd98a':'#ff8f9a');await pause(e.why==='home'||e.why==='basket'?.35:.6)},
    async land(e){tell(`${e.i===net.me?'':name(e.i)+': '}${SAY[e.k]}`);if(e.k!=='plain')await pause(.45)},
    async stuck(e){tell(`${name(e.i)} stepped in ${e.by===net.me?'your':name(e.by)+"'s"} honey`);await pause(.7);layout()},
    async star(e){const f=seats[e.i],s=shown[e.i];watch(e.i);bw.prize.fly=true;const o={x:bw.prize.x,y:bw.prize.y,z:bw.prize.z};A.big(e.i===net.me?'Your star!':'A star!',e.i===net.me?'':name(e.i));FX.secret?.();await glide(900,u=>{bw.prize.y=o.y+sin(u*PI)*2-(u*1.2);bw.prize.x=o.x+(f.x-o.x)*u;bw.prize.z=o.z+(f.z-o.z)*u;bw.prize.rot=u*12;redraw('GreatStar')});view.burst(f.x,f.y+1.5,f.z,'#ffe9a0',60,6);if(s){s.stars=e.stars;s.coins=e.total}crowd();await pause(1);A.big('')},
    async starmove(e){bw.prize.fly=false;const c=camNow;if(!B)return;const q=B.spaces[e.to],f={x:q.x,z:q.z,y:bw.land.height(q.x,q.z)+(q.y??0)};bw.prize.on=true;Object.assign(bw.prize,{x:f.x,z:f.z,y:f.y+2.8});redraw('GreatStar');map();if(room().phase==='intro')return;cam(follow(f,1.25));tell('The star sits here now');await pause(1.6);cam(c)},
    async item(e){float(e.i,pic(icon(e.item),'it big'));tell(`${e.i===net.me?'You found':name(e.i)+' found'}: ${P.items[e.item].name}`);FX.light?.();await pause(1)},
    async bought(e){const s=shown[e.i];if(s)s.coins=e.total;crowd();tell(`${e.i===net.me?'You bought':name(e.i)+' bought'}: ${P.items[e.item].name}`);float(e.i,pic(icon(e.item),'it big'));FX.light?.();await pause(.9)},
    async warp(e){const f=seats[e.i],s=f.size;view.burst(f.x,f.y+.6,f.z,'#c9a0ff',30,4);FX.open?.();await glide(350,u=>{f.size=s*(1-u)+.02});standFox(f,e.to,e.i);await glide(350,u=>{f.size=s*u+.02});f.size=s;view.burst(f.x,f.y+.6,f.z,'#c9a0ff',30,4);await pause(.4)},
    async luck(e){A.big('Luck',e.say);FX.open?.();await pause(1.9);A.big('')},
    async rival(e){tell(`${name(e.i)} against ${name(e.on)}`);await pause(.7)},
    async duel(e){unask();const c=(k,i)=>el('div',{className:e.won===i?'won':''},tag(i),pic(icon(k),'it huge'),el('b',{textContent:k}));const d=el('div',{className:'p-duel'},c(e.signs[0],e.pair[0]),el('b',{textContent:e.won===null?'same':'against'}),c(e.signs[1],e.pair[1]));ui.append(d);FX.struck?.();await pause(2.3);d.remove()},
    game(){unask();tell('Time for a small game')},done(e){if(world==='game'&&sent)A.big('Done',`${room().game?.done.length??0} of ${room().game?.in.length??0} foxes are back`)},
    async results(e){await pause(.5);results(e)},over:e=>ending(e),mark(){},host(e){if(e.i===net.me)toast('You are the host now')}
  };
  const keepRound=()=>{for(const p of room().players)shown[p.i]??={coins:p.coins,stars:p.stars}};
  // the lesson needs to know when a scene is over
  const waits=[];const seen=(k,r)=>{for(const w of waits.splice(0)){if(w.k===k||w.k==='phase:'+r)w.go();else waits.push(w)}};
  net.on('event',e=>queue(async()=>{if(!RULES)return;await SHOW[e.kind]?.(e);seen(e.kind)}));
  let newest=0;net.on('room',()=>{const n=++newest;queue(async()=>{if(n!==newest||!RULES)return;if(room().phase==='play')await startGame();else settle();seen('',room().phase)})});
  net.on('closed',w=>{if(over)return;leave();toast({gone:'This room is gone.',lost:'The line dropped.',rules:'The room closed the line.',moved:'This party is open in another tab.'}[w]??'You left the room.')});
  net.on('state',s=>{if(!over&&s==='retry')toast('Looking for the line');if(!over&&s==='on'&&RULES){camNow=null;queue(()=>settle())}});
  net.on('no',e=>{if(e.move==='start'&&e.why==='few')toast('A party needs two foxes.');else if(['roll','way','buy','use','rival','sign','twist'].includes(e.move)&&!pending)settle()});

  // ---- the rule book
  let rulesOpen=false;
  function rules(){
    rulesOpen=true;const old=[...page.childNodes],cls=page.className,hid=page.hidden,close=()=>{rulesOpen=false;page.className=cls;page.hidden=hid;page.replaceChildren(...old);crowd();if(room().phase==='lobby')drawLobby();else settle()};
    const cell=(p,n,t,x)=>el('li',{},p,el('div',{},el('b',{textContent:n}),el('small',{textContent:t}),...(x?[x]:[])));
    open('rul',el('header',{},el('h1',{textContent:'How a party works'}),button('Close',close,'main')),el('div',{className:'steps'},...[['dice','Roll two dice','Hop that many spaces. Where the path splits, you choose.'],['star','Buy the star',`Walk over it with ${P.starCost} coins. Then it moves away.`],['race','Play a small game','After every round. The better you do, the more coins you get.'],['crown','Most stars win','Coins decide when stars are equal.']].map(([k,n,t])=>cell(pic(icon(k),'it huge'),n,t))),
      el('h2',{textContent:'Spaces'}),el('ul',{className:'cells'},...Object.entries(P.spaces).map(([k,v])=>cell(pic(spaceIcon(k),'sp'),v.name,v.say))),
      el('h2',{textContent:'Items'}),el('p',{className:'soft',textContent:'Use one before you roll. You can carry three.'}),el('ul',{className:'cells'},...Object.entries(P.items).map(([k,v])=>cell(pic(icon(k),'it big'),v.name,v.say,coins(v.price)))),
      el('h2',{textContent:'Boards'}),el('ul',{className:'cells two'},...Object.entries(BOARDS).map(([k,b])=>{const m=el('i',{className:'mapp'});m.innerHTML=drawMap(k);return cell(m,b.title,b.rule.join(' '))})),
      el('h2',{textContent:'Fair play'}),el('ul',{className:'cells two'},cell(pic(icon('star'),'it big'),'Three bonus stars','You are told at the start what they are for. The line at the top shows who leads.'),cell(pic(icon('wind'),'it big'),'Help from behind','The last fox gets three coins each round, for all to see. It also picks a rule for the last rounds.'),cell(pic(icon('luck'),'it big'),'Kind luck','In the last rounds luck spaces only do nice things.'),cell(pic(icon('paw'),'it big'),'Duels','Paw catches tail. Tail tickles nose. Nose finds paw.'))) 
  }

  // ---- five minutes with Old Plop
  const plopSay=(t,b)=>new Promise(r=>{plop.replaceChildren(pic(icon('frog'),'face'),el('div',{},el('b',{textContent:'Old Plop'}),el('p',{textContent:t}),el('div',{className:'row'},...(b?[button(b,()=>{r();FX.land?.()},'main')]:[]),button('Skip the lesson',()=>endLesson(),'small'))));plop.hidden=false;if(b)plop.querySelector('.main').focus({preventScroll:true});else r()});
  const till=k=>new Promise(go=>waits.push({k,go})),phase=p=>new Promise(r=>{const g=()=>{if(!lesson)return;if(room().phase===p&&!pending)r();else setTimeout(g,120)};g()});
  const setUp=f=>{const s=structuredClone(net.s);f(s);net.s=s;net.room=RULES.show(s);keepShown();for(const p of room().players)if(seats[p.i])standFox(seats[p.i],p.at,p.i);layout();crowd()};
  async function learn(){
    lesson={};net.freeze=true;net.do('bots',{n:2,level:1});net.do('set',{board:'HolidayLake',rounds:5});await phase('lobby');net.do('start');await till('start');closePage();const mine=()=>lesson;const L=lesson;const on=()=>lesson===L;
    const st=async(...a)=>{await plopSay(...a);if(!on())throw 0};
    try{
      setUp(s=>{s.phase='lobby';s.star=6});bw.guide.on=true;redraw('MarshFrog');cam(whole());
      await st('Good evening. I am Plop. I have lost more parties than anybody, so I know all about them.','Hello, Plop');
      const q=B.spaces[6];cam(follow({x:q.x,z:q.z,y:1.2},2));await st('See that star? Whoever has the most stars at the end wins. It costs twelve coins. You buy it by walking over it.','Twelve coins. Fine');
      setUp(s=>{Object.assign(s,{phase:'roll',round:1,turn:0,order:[0,...s.order.filter(i=>i!==0)],step:{i:0,used:null,left:0,exact:5}});s.seats[0].at=0;s.seats[0].coins=8});camNow=null;await st('Your turn. Press Roll and I will hold my breath.');settle();await till('dice');
      await st('The path splits here. The ice is shorter, but it cracks. Each button tells you how far the star is. Choose!');await till('land');await phase('roll');
      setUp(s=>{Object.assign(s,{phase:'roll',turn:0,star:18,step:{i:0,used:null,left:0}});s.seats[0].at=14;s.seats[0].coins=15;s.seats[0].pack=['careful','leaf']});const d=RULES.distance(ruleView(),14);camNow=null;wide=false;await st(`Now you have fifteen coins and two items. The star is ${d} steps away. Use Careful paws, choose ${d}, and then walk.`);settle();await till('dice');plop.hidden=true;await phase('roll');
      const got=who(0).stars>0;setUp(s=>{Object.assign(s,{phase:'lobby'})});await st(got?'Ha! A star. And off it goes, to another place. It never sits still. The umbrella you still have works by itself.':'Nearly! No matter. When somebody takes the star, it moves to another place.','What do the others do?');
      setUp(s=>{Object.assign(s,{phase:'roll',turn:1,step:{i:s.order[1],used:null,left:0},think:net.t+600});for(const i of s.order.slice(1))s.seats[i].at=8});camNow=null;await st('They do the same, one after the other. Watch, this is quick.');settle();net.freeze=false;await till('game');net.freeze=true;
      setUp(s=>{s.game={...s.game,id:'MouseRush',mode:'all',teams:null,seed:77}});await new Promise(r=>{const w=()=>lesson!==L||page.game===77?r():setTimeout(w,100);w()});
      await st('After every round there is a small game. The picture shows how. Try the practice, it does not count. Then say that you are ready.');net.freeze=false;await till('results');plop.hidden=true;await phase('results');net.freeze=true;
      await st('More coins for a better game. Coins buy stars, stars win parties. Three bonus stars wait at the end, and you are told at the start what they are for. No surprises.','And if I am last?');
      await st('Then you get a little wind from behind, and you choose a rule for the last rounds. I know this part very well. That is all. Go and beat somebody.','Thank you, Plop');
      endLesson()
    }catch(e){if(e)console.error(e)}
  }
  function endLesson(){if(!lesson)return;lesson=null;waits.length=0;plop.hidden=true;practising=false;strip.hidden=true;A.big('');play(false);net.freeze=false;unask();if(bw)bw.guide.on=false;closePage();world='';net.begin(3,LV);net.do('look',{look:who(0).look})}

  function leave(){if(over)return;over=true;lesson=null;net.leave();ui.remove();document.body.classList.remove('partying');A.big('');view.cam.clearViewOffset();view.size(innerWidth,innerHeight);$('card').classList.remove('on','clear');play(false);A.party(null);A.home()}
  // ---- called for every step and every frame while a party runs
  const giveScore=(b,s)=>{const go=()=>{const a=net.score(b.i,s);if(!a.ok&&a.why==='early')setTimeout(go,900)};go()};
  function step(){if(practising)return;for(const b of bots){if(b.done)continue;if(!b.w){if((b.t=(b.t??0)+1/60)>=b.at){b.done=true;giveScore(b,b.v)}continue}b.a+=b.k;if(b.a>=1){b.a-=1;b.w.step(guide(b.w));const p=b.w.player;Object.assign(b.e,{x:p.x,y:p.y,z:p.z,rot:p.rot,speed:p.speed,dist:p.dist,air:p.air,lean:p.lean});const e=b.w.events.find(e=>e.kind==='won'||e.kind==='lost');b.w.events.length=0;if(e){b.done=true;const t=b.w.tasks[0];giveScore(b,Math.round(arenaScore({won:e.kind==='won',left:max(0,b.w.arena.seconds-b.w.tick/60/b.k),part:min(1,t.n/t.count)})))}}}}
  // nothing tall may stand between the camera and the fox it follows
  let beat=0;const clear=()=>{const c=view.cam.position,f=camNow?.board&&seats[camNow.who];const T=new Set();for(const e of bw.big){let off=false;if(f){const dx=f.x-c.x,dz=f.z-c.z,L=dx*dx+dz*dz||1,t=((e.x-c.x)*dx+(e.z-c.z)*dz)/L,wide=e.type==='GreatTrunk'?3:e.type==='CanopyPost'?1.2:2.6;off=t>-.1&&t<.93&&hypot(e.x-c.x-dx*t,e.z-c.z-dz*t)<wide&&!(e.type==='CanopyPost'&&f.y>6)}if(!!e.off!==off){e.off=off;e.on=!off;T.add(e.type)}}if(T.size)redraw(...T)};
  let last=performance.now();
  function frame(){
    const n=performance.now(),dt=min(.1,(n-last)/1000);last=n;if(over||!RULES)return;
    if(preview&&W()===preview.w){preview.t+=dt;let k=0;while(preview.t>1/60&&k++<4){preview.t-=1/60;if(!preview.w.done)preview.w.step(guide(preview.w));preview.w.events.length=0}if(k>4)preview.t=0;if(preview.w.done&&(preview.end=(preview.end??0)+dt)>1.5&&room().phase==='ready'){const g=room().game,w=newGame(g,g.seed+1,75);A.show(w);paint(view.foxes.find(f=>f.e===w.player),net.me);preview={w,t:0}}}
    if(world==='board'&&W()===bw){for(const e of bw.movers)if(e!==bw.player)bw.animal(e,n/1000);if(!bw.prize.fly){const far=!!camNow?.whole;bw.prize.rot=far?view.cam.aspect<1?PI/2:0:bw.prize.rot+dt*1.5;bw.prize.roll=far?-.85:0;bw.prize.size+=((far?3.2:1.2)-bw.prize.size)*min(1,dt*5)}redraw('GreatStar');let g=false;for(const e of bw.stalks)if(Math.abs(e.size-e.full*e.want)>.01){e.size+=(e.full*e.want-e.size)*min(1,dt*2.4);g=true}if(g)redraw('BeanUp','BeanDown');for(const i in seats)seats[i].dist+=0}
    if(world==='board'&&W()===bw&&(beat=(beat+1)%8)===0)clear();
    if(sent&&bots.some(b=>!b.done)&&world==='game')for(let k=0;k<5;k++)step()
    // a slow computer runs behind the clock of the room: hand in what there is before the room stops counting
    if(!home&&world==='game'&&!preview&&!practising&&!sent&&W().gameSeed&&room().phase==='play'&&net.until(room().game.end)<200)finish({kind:'lost'});
    if(!home&&world==='game'&&!preview&&!practising){net.send(W().player);for(const o of net.others()){let e=ghosts.get(o.i);if(!e){e={id:-50-o.i,type:o.look,size:big(o.look),on:true,seed:.4,x:o.x,y:o.y,z:o.z,rot:0,speed:0,dist:0,air:0,lean:0};paint(view.addFox(e),o.i);ghosts.set(o.i,e)}Object.assign(e,o,{type:e.type,id:e.id})}}
    if(bar&&askedUntil){const S=R.modes.party.states[room().phase]?.seconds??15;bar.firstChild.style.width=max(0,min(100,net.until(askedUntil)/S/10))+'%'}
    if(world==='board'&&W()===bw&&page.hidden)for(const i in seats){const f=seats[i],e=pins[i]??=pinBox.appendChild(el('i',{className:'p-pin',style:`--c:${PEN[i]}`})),v=project(f.x,f.y+1.75,f.z);e.style.left=v.x+'px';e.style.top=v.y+'px';e.hidden=v.hide||f.on===false}for(const i in pins)if(!seats[i])pins[i].hidden=true;pinBox.hidden=world!=='board'||!page.hidden;
    for(const p of points){const q=B.spaces[p.at],v=project(q.x,bw.land.height(q.x,q.z)+(q.y??0)+1.2,q.z);p.el.style.left=v.x+'px';p.el.style.top=v.y+'px';p.el.hidden=v.hide}
  }
  async function start(){
    if(!document.getElementById('party-css'))document.head.append(el('link',{id:'party-css',rel:'stylesheet',href:'./party.css'}));RULES=await import('./rules/rules.mjs');({R,BOARDS}=RULES);P=R.party;document.body.append(ui);document.body.classList.add('partying');$('card').classList.remove('on');
    await A.veil(()=>{board();cam(whole())});settle();if(room().phase==='play')queue(startGame)
  }
  return{start,step,frame,finish,leave,net,get inGame(){return world==='game'},get debug(){return{room:room(),pending,world,seats,bw,cam,whole,learn,rules,settle}}}
}
