import {Run,guide,dt,KINDS,POWERS,MODES,LAP,clamp} from './sim.mjs';
import {makeView,COATS,FLAMES} from './view.mjs';
import {makeSound} from './sound.mjs';
import {GOALS,load,save,progress,check} from './goals.mjs';
const $=id=>document.getElementById(id),qs=new URLSearchParams(location.search),QA=qs.has('qa'),fmt=n=>Math.floor(n).toLocaleString('en-US'),esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const S=load(),touch=matchMedia('(pointer:coarse)').matches,still=()=>S.set.motion??matchMedia('(prefers-reduced-motion:reduce)').matches;
let view;try{view=makeView($('view'),{lite:qs.has('lite')||touch&&Math.min(screen.width,screen.height)<500,calm:still()})}catch(e){$('loading').textContent='This game draws with WebGL 2. Please switch on graphics acceleration, or try another browser.';throw e}
const sound=makeSound();let mode='menu',run=new Run({seed:7}),daily=false,t=0,debt=0,last=0,pace=1,ratio=1,slow=0,wait=0,call=0,paw=0,events=[],bot=null,lesson=null,learned=0,shown={},pad='';
const day=()=>new Date().toISOString().slice(0,10),daySeed=d=>[...d].reduce((a,c)=>Math.imul(a,31)+c.charCodeAt(0)|0,17);
const go=m=>{mode=m;document.body.dataset.mode=m;$('home').hidden=m!=='menu';$('hud').hidden=m!=='play'&&m!=='over';sound.mood({play:m==='play'});sound.hush(m==='paused')};
function fit(){const w=innerWidth,h=innerHeight;view.resize(w,h,Math.min(devicePixelRatio||1,2,Math.sqrt(2.1e6/Math.max(1,w*h)))*ratio)}
function prefs(){document.documentElement.toggleAttribute('data-still',still());view.calm(still());$('sound').setAttribute('aria-pressed',S.set.sound);$('pad').hidden=!S.set.pad;sound.set(S.set.sound,S.set.music)}

// ---- home
function goalHTML(i,stats){if(i===null)return'';const done=i<0,k=done?-1-i:i,G=GOALS[k],p=done?G.need:progress(S,k,stats);return`<div class="goal${done?' done':''}"><span>${G.text}</span><i><b style="width:${100*p/G.need}%"></b></i></div>`}
function home(){run=new Run({seed:7});view.reset();go('menu');$('modal').hidden=true;$('wallet').textContent=fmt(S.lights);$('best').textContent=fmt(S.best[S.mode]??0);$('best').parentElement.hidden=S.mode==='calm';
  $('modes').innerHTML=[['run','Normal'],['easy','Easy'],['calm','Calm']].map(([k,n])=>`<button role="radio" data-m="${k}" aria-checked="${S.mode===k}">${n}</button>`).join('');$('go').textContent='Play';
  $('goals').innerHTML=S.goals.on.map(i=>goalHTML(i)).join('')||'<div class="goal done"><span>Every goal is reached. The road is yours.</span></div>';fresh=true;if(!touch)$('go').focus({preventScroll:true})}
let fresh=true;
function start({seed=(Math.random()*1e9)|0,m=S.mode,day:d=false,from=0,plan}={}){
  sound.open();sound.play('tap');daily=d;const teach=!S.taught&&!d&&!from;run=new Run({seed:teach?7:seed,mode:m,start:from,plan,time:1+(d?0:.2*S.up.fire),teach});run.powerTime=1+(d?0:.2*S.up.time);run.left=0;t=debt=wait=paw=0;pace=1;lesson=null;learned=0;shown={};pad='';view.reset();fresh=true;$('modal').hidden=true;go('play');$('view').focus({preventScroll:true});document.activeElement?.blur?.();
  say(KINDS[run.at.kind].name,daily?'Road of '+day():m==='calm'?'Nothing can stop you':'',1.7);hud(true)}
function say(a,b='',secs=1.6){$('call').innerHTML=esc(a)+(b?`<small>${esc(b)}</small>`:'');$('call').classList.add('on');call=secs}
const put=(id,v)=>{if(shown[id]!==v){shown[id]=v;return true}};
function hud(){
  if(put('h',run.hearts+'/'+run.most)){$('lives').innerHTML=Array.from({length:run.most},(_,i)=>`<i class="${i<run.hearts?'':'off'}"></i>`).join('');$('lives').setAttribute('aria-label',run.hearts+' hearts')}
  const sc=run.mode==='calm'?fmt(run.dist)+' m':fmt(run.score);if(put('s',sc))$('score').textContent=sc;if(put('l',run.lights))$('lights').textContent=fmt(run.lights);
  if(put('p',run.at.key+run.at.name))$('place').textContent=run.at.name;const L=run.at.index%LAP;if(put('lap',run.at.index))$('lap').innerHTML=Array.from({length:LAP},(_,i)=>`<i class="${i<L?'on':i===L?'now':''}${i===LAP-1?' great':''}"></i>`).join('');
  const hunt=run.at.kind==='chase'&&!run.caught;if(put('c',hunt))$('hunt').hidden=!hunt;if(hunt)$('hunt').firstChild.style.width=run.catch*100+'%';
  const k=run.boost>0?run.boost/run.boostTime:run.charge;if(put('k',Math.round(k*60)))$('fire').style.setProperty('--k',k);const st=run.boost>0?'hot':run.charge>=1?'ready':'';if(put('f',st)){$('fire').className=st;$('fire').querySelector('b')?.remove();if(st==='ready'&&!touch){const b=document.createElement('b');b.innerHTML='<kbd>F</kbd>';$('fire').append(b)}}
  const o=run.options,near=o&&run.s>run.at.forkAt-run.speed*1.6,side=run.lane<0?0:run.lane>0?1:-1;if(put('o',near?o[0].key+':'+side:'')){$('fork').hidden=!near;if(near)[...$('fork').children].forEach((e,i)=>{const g=o[i].gift;e.className='way'+(i===side?' on':'');e.innerHTML=`${i?'':'&#8592; '}${o[i].name}${i?' &#8594;':''}<small>${g==='heart'?'One heart':g==='lights'?'20 lights':POWERS[g].name}</small>`})}
  $('flash').style.opacity=still()?run.hurt*.5:run.hurt*1.4}
const SKY={rain:'Rain: the road is slippery',snow:'Snow: the road is slippery',wind:'Wind: it pushes you over',mist:'Mist: look closely'};
const WHY={dodge:'Go around the purple mark',jump:'Jump over the gold arrow',duck:'Duck under the white arrow',gap:'Jump before the edge',water:'Pick a lane with a stone'};
function react(){const E=run.events.splice(0);events.push(...E);for(const e of E){sound.play(e.kind==='fork'?'tap':e.kind);
    if(e.kind==='stretch'){if(!E.some(x=>x.kind==='shrine'))say(e.seg.name,(e.clean?'Clean run +150. ':'')+(learnedKind(e.seg.kind)?'':KINDS[e.seg.kind].rule+'. ')+(SKY[e.seg.weather]??''),e.clean||!learnedKind(e.seg.kind)?2.3:1.5);S.known=[...new Set([...(S.known??[]),e.seg.kind])]}
    if(e.kind==='shrine')say('Great shrine '+e.n,run.hearts<run.most?'+1000 and a heart. The road goes on, faster':'+1000. The road goes on, faster',2.6);
    if(e.kind==='caught')say('The lamp is back','+500 and 25 lights',2);if(e.kind==='gift')say(e.gift==='heart'?'A heart':e.gift==='purse'?'20 lights':POWERS[e.gift].name,POWERS[e.gift]?.text??'',1.3);
    if(e.kind==='hurt'){cue(WHY[e.why],1.4);navigator.vibrate?.(60)}if(e.kind==='gust'&&!run.blown){run.blown=true;cue('The wind moves you one lane',1.3)};if(e.kind==='ready'&&run.stats.flares===0)cue(touch?'Tap the flame button':'<kbd>F</kbd> Foxfire is ready',2.4);
    if(e.kind==='close')cue('Close! +40',.7)}
  if(QA&&qs.has('nogoal'))return;for(const i of check(S,run.stats)){save(S);sound.play('goal');toast=2.2;$('call').innerHTML=esc('Goal reached')+`<small>${esc(GOALS[i].text)} +${GOALS[i].pay} lights</small>`;$('call').classList.add('on');call=2.2}}
let toast=0,cueT=0;const learnedKind=k=>(S.known??[]).includes(k),cue=(h,secs)=>{$('cue').innerHTML=h;cueT=secs};
// the first run waits for you at each new move
const TEACH=[['dodge',touch?'Swipe left or right':'<kbd>&#8592;</kbd><kbd>&#8594;</kbd> Go around'],['jump',touch?'Tap or swipe up':'<kbd>&#8593;</kbd> or <kbd>Space</kbd> Jump'],['duck',touch?'Swipe down':'<kbd>&#8595;</kbd> Duck']];
function teach(){pace=1;if(!run.teach||learned>=3){return}const [act,text]=TEACH[learned],row=run.at.items.find(i=>i.act===act&&i.s>run.s);if(!row||run.at.index>0)return;const d=(row.s-run.s)/run.speed;if(d>1.7)return;$('cue').innerHTML=text;cueT=.15;const ok=act==='dodge'?!run.at.items.some(i=>i.s===row.s&&i.act==='dodge'&&i.lane===run.lane):act==='jump'?run.y>.1:run.duck>0;
  if(ok){learned++;cue('Good',.6);if(learned===3){S.taught=true;save(S)}return}const lim=act==='dodge'?.55:act==='jump'?.36:.22;if(d<lim+.35)pace=Math.max(.05,(d-lim)/.35)}

// ---- the end of a run
function panel(head,body,acts){$('head').textContent=head;$('body').innerHTML=body;$('acts').replaceChildren(...acts.map(([n,f],i)=>{const b=document.createElement('button');b.className=i?'plain':'primary';b.textContent=n;b.onclick=()=>{sound.play('tap');f()};return b}));$('modal').firstElementChild.classList.toggle('wide',head==='Fox den');$('modal').hidden=false;$('modal').firstElementChild.scrollTop=0;$('acts').firstElementChild?.focus({preventScroll:true})}
function finish(){
  const calm=run.mode==='calm',sc=run.score,key=run.mode,rec=daily?sc>(S.daily.day===day()?S.daily.best:0):!calm&&sc>(S.best[key]??0),st=run.stats,before=[...S.goals.on];
  if(daily){if(rec)S.daily={day:day(),best:sc}}else if(rec)S.best[key]=sc;S.lights+=run.lights;S.far=Math.max(S.far,st.stretches);S.runs++;check(S,st,true);save(S);go('over');$('flash').style.opacity=0;
  const seed=run.seed,m=run.mode,d=daily;panel(calm?'A good walk':daily?'Road of the day':run.end?'The flame went out':'Run ended',
    `<div class="big">${calm?fmt(run.dist)+' m':fmt(sc)}</div><p>${rec?'A new best.':calm?'':'Best '+fmt(daily?S.daily.best:S.best[key])+'.'} ${run.why?WHY[run.why]+'.':''}</p>
    <div class="facts"><div><b>${st.stretches}</b>stretches</div><div><b>${fmt(run.dist)}</b>metres</div><div><b>${run.lights}</b>lights</div><div><b>${st.clean}</b>clean</div><div><b>${st.close}</b>close calls</div><div><b>${st.flares}</b>foxfires</div></div>
    ${before.map(i=>goalHTML(i,GOALS[i<0?0:i]?.kind==='one'&&i>=0?st:null)).join('')}`,
    [[calm?'Walk again':'Run again',()=>start({m,day:d,seed:d?seed:undefined})],...(d||calm?[]:[['Same road',()=>start({m,seed})]]),['Home',home]])}
function pause(){if(mode!=='play'||run.end)return;go('paused');$('hud').hidden=true;panel('Paused',settingsHTML(),[['Go on',resume],[run.mode==='calm'?'End walk':'End run',()=>finish()],['Home',home],['All games',leave]]);wire()}
const leave=()=>{location.href='/'};
function resume(){$('modal').hidden=true;go('play');last=0;debt=0;shown={};wait=0}
const settingsHTML=()=>`<div class="line"><span>Sound</span><button class="plain" data-s="sound" aria-pressed="${S.set.sound}">${S.set.sound?'On':'Off'}</button></div><div class="line"><span>Music</span><button class="plain" data-s="music" aria-pressed="${S.set.music}">${S.set.music?'On':'Off'}</button></div><div class="line"><span>Still camera</span><button class="plain" data-s="motion" aria-pressed="${still()}">${still()?'On':'Off'}</button></div><div class="line"><span>Buttons on the screen</span><button class="plain" data-s="pad" aria-pressed="${!!S.set.pad}">${S.set.pad?'On':'Off'}</button></div>
  <div class="line"><span>${touch?'Swipe left, right, up or down. Tap to jump. The flame button lights the foxfire.':'Arrow keys or WASD, Space to jump, F for foxfire, P to pause. A gamepad works too.'}</span></div>`;
function wire(){for(const b of $('body').querySelectorAll('[data-s]'))b.onclick=()=>{const k=b.dataset.s;S.set[k]=k==='motion'?!still():!S.set[k];save(S);prefs();$('body').innerHTML=settingsHTML();wire();$('body').querySelector(`[data-s=${k}]`).focus()}}
function settings(){panel('Settings',settingsHTML(),[['Done',()=>{$('modal').hidden=true}]]);wire()}
const STEPS=[100,250,500];
function den(focus){
  const item=(k,x,own,sel,c)=>`<button data-b="${k}:${x.id}" aria-pressed="${sel}" class="${own||S.lights>=x.cost?'':'far'}"><i class="dot" style="background:${c}"></i>${x.name}<span>${sel?'On':own?'Put on':x.cost+' lights'}</span></button>`,up=(k,n)=>{const l=S.up[k];return`<button data-b="up:${k}" class="${l<3&&S.lights>=STEPS[l]?'':'far'}">${n}<span>${l<3?`Step ${l+1} of 3: ${STEPS[l]}`:'Full'}</span></button>`};
  panel('Fox den',`<p>You have ${fmt(S.lights)} lights.</p><h3>Coats</h3><div class="shop">${COATS.map(c=>item('coat',c,S.coats.includes(c.id),S.coat===c.id,c.dye?c.dye.fb641a:'#fb641a')).join('')}</div><h3>Foxfire</h3><div class="shop">${FLAMES.map(c=>item('flame',c,S.flames.includes(c.id),S.flame===c.id,c.a)).join('')}</div><h3>Skills</h3><div class="shop">${up('fire','Longer foxfire')}${up('time','Longer flames')}</div>`,[['Done',home]]);
  for(const b of $('body').querySelectorAll('[data-b]'))b.onclick=()=>{const [k,id]=b.dataset.b.split(':');if(k==='up'){const l=S.up[id];if(l>2||S.lights<STEPS[l])return;S.lights-=STEPS[l];S.up[id]++;sound.play('gift')}else{const own=S[k+'s'],x=(k==='coat'?COATS:FLAMES).find(q=>q.id===id);if(!own.includes(id)){if(S.lights<x.cost)return;S.lights-=x.cost;own.push(id);sound.play('gift')}else sound.play('tap');S[k]=id;view.dress(S.coat,S.flame)}save(S);const y=$('modal').firstElementChild.scrollTop;den(b.dataset.b);$('modal').firstElementChild.scrollTop=y};
  if(focus)$('body').querySelector(`[data-b="${focus}"]`)?.focus({preventScroll:true})}

// ---- hands
$('go').onclick=()=>start();$('daily').onclick=()=>start({seed:daySeed(day()),m:'run',day:true});$('den').onclick=()=>den();$('gear').onclick=settings;$('pause').onclick=pause;$('sound').onclick=()=>{S.set.sound=!S.set.sound;save(S);prefs();sound.open()};
$('modes').onclick=e=>{const m=e.target.dataset.m;if(!m)return;S.mode=m;save(S);sound.open();sound.play('tap');home();$('modes').querySelector(`[data-m=${m}]`).focus()};
const press=k=>{if(mode==='play'&&!bot)run.input(k)};$('fire').onpointerdown=e=>{e.preventDefault();press('flame')};$('fire').onclick=e=>{if(e.detail===0)press('flame')};
for(const b of $('pad').children){b.onpointerdown=e=>{e.preventDefault();press(b.dataset.k)};b.onclick=e=>{if(e.detail===0)press(b.dataset.k)}}
const KEYS={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'jump',KeyW:'jump',Space:'jump',ArrowDown:'duck',KeyS:'duck',KeyF:'flame',ShiftLeft:'flame',ShiftRight:'flame',Enter:'flame'};
const box=()=>!$('modal').hidden?$('modal'):mode==='menu'?$('home'):null;
function focusMove(d){const L=[...(box()?.querySelectorAll('button,a[href]')??[])].filter(b=>b.offsetParent);if(!L.length)return;const i=L.indexOf(document.activeElement);L[(i+d+L.length)%L.length].focus()}
const back=()=>{if(mode==='paused')resume();else if(!$('modal').hidden)home();else if(mode==='play')pause()};
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();if(!e.repeat)back();return}
  if(mode==='play'){const k=KEYS[e.code];if(!k||k==='flame'&&e.code==='Enter'&&e.target.tagName==='BUTTON')return;e.preventDefault();if(!e.repeat)press(k);return}
  if(['ArrowLeft','ArrowUp'].includes(e.code)){e.preventDefault();focusMove(-1)}if(['ArrowRight','ArrowDown'].includes(e.code)){e.preventDefault();focusMove(1)}});
let finger=null;const V=$('view');V.addEventListener('pointerdown',e=>{if(!e.isPrimary)return;sound.open();finger={x:e.clientX,y:e.clientY,used:false,t:performance.now()};V.setPointerCapture(e.pointerId)});
V.addEventListener('pointermove',e=>{if(!finger||!e.isPrimary)return;const x=e.clientX-finger.x,y=e.clientY-finger.y;if(Math.max(Math.abs(x),Math.abs(y))<30)return;press(Math.abs(x)>Math.abs(y)?x>0?'right':'left':y>0?'duck':'jump');finger.x=e.clientX;finger.y=e.clientY;finger.used=true});
V.addEventListener('pointerup',e=>{if(finger&&e.isPrimary&&!finger.used)press('jump');finger=null});V.addEventListener('pointercancel',()=>finger=null);
const held={};function gamepad(){const g=[...(navigator.getGamepads?.()??[])].find(Boolean);if(!g)return;const b=i=>!!g.buttons[i]?.pressed,x=g.axes[0]??0,y=g.axes[1]??0,now={left:x<-.5||b(14),right:x>.5||b(15),jump:b(0)||y<-.6||b(12),duck:b(1)||y>.6||b(13),flame:b(2)||b(3)||b(5)||b(7),pause:b(9)};
  for(const k in now){if(now[k]&&!held[k]){if(k==='pause')back();else if(mode==='play')press(k);else if(k==='left')focusMove(-1);else if(k==='right')focusMove(1);else if(b(12))focusMove(-1);else if(b(13))focusMove(1);else if(b(0)){sound.open();(box()?.contains(document.activeElement)?document.activeElement:$('go')).click()}else if(b(1)&&!$('modal').hidden)back()}held[k]=now[k]}}
addEventListener('resize',fit);document.addEventListener('visibilitychange',()=>{if(document.hidden&&!QA)pause();last=0});V.addEventListener('webglcontextlost',e=>{e.preventDefault();pause()});

// ---- time
function advance(secs){ // game time, fixed steps
  debt+=secs*pace;while(debt>=dt){if(bot)guide(run,bot);run.step();debt-=dt;t+=dt}
  if(run.airborne||run.hop)paw=run.dist;else if(run.dist-paw>2.1){paw=run.dist;sound.play('paw')}react();teach();if(run.end)wait+=secs}
function draw(secs){if(mode==='menu'){t+=secs;view.render(run,'menu',t,secs,[],fresh)}else view.render(run,'play',t,secs,events.splice(0),fresh);fresh=false}
function clocks(secs){if(call>0&&(call-=secs)<=0)$('call').classList.remove('on');if(cueT>0&&(cueT-=secs)<=0)$('cue').textContent=''}
function loop(now){requestAnimationFrame(loop);const secs=last?Math.min(.1,(now-last)/1000):0;last=now;gamepad();if(mode==='paused'||mode==='over'&&!$('modal').hidden)return;
  if(mode==='play'){advance(secs);clocks(secs);hud();sound.mood({night:view.look.night,rush:run.boost>0||run.at.kind==='chase'?1:clamp(run.at.index/14)*.5,kind:run.at.kind});if(wait>.9)return finish()}draw(secs);
  if(secs>.034&&++slow>40&&ratio>.6){ratio*=.86;slow=0;fit()}else if(secs<.02&&slow>0)slow-=.5}
view.dress(S.coat,S.flame);prefs();fit();home();draw(0);$('load').hidden=true;
if(QA)window.FF={S,start(o){start(o);draw(0)},step(secs,b=null,fps=60){bot=b;for(let i=0;i<secs*fps&&mode==='play';i++){advance(1/fps);clocks(1/fps);hud();if(i%2===0||i>secs*fps-30)draw(i%2===0?2/fps:0);if(wait>.9){finish();break}}bot=null;return this.info()},press,pause,home,den,settings,finish,view,get run(){return run},info:()=>({mode,s:run.s,kind:run.at.kind,index:run.at.index,score:run.score,hearts:run.hearts,end:run.end,look:view.look.name,weather:view.look.weather,calls:view.info.render.calls,tris:view.info.render.triangles})};
else requestAnimationFrame(loop);
