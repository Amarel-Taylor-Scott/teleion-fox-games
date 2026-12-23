// The way into the game: one question at a time, never more than four answers, the most loved one first and already chosen.
// A screen is data: {ask, note, answers:[{t, s, to}], foot}. `to` is the name of the next screen or something to do.
export const MOST=4;
export function attachFront(A){ // A: $, el, wake, sv, on, plain, heroes, act (everything that starts something), sheet, sound
  const {el,act}=A;let trail=[],who=null;
  const start=(what,then)=>{who=then;return()=>go(what)};
  const S={
    home:()=>({title:'The Lamp on the Mountain',note:'A light kept every small lost thing safe. Last night it went out.',answers:[
      A.on()?{t:`Go on as ${A.sv().hero}`,s:`${A.plain(A.sv().at)}, ${A.sv().saved.length} of 9 lands saved`,to:act.goOn}:{t:'Play',s:'Begin the story. Nine lands, one missing fox',to:'whoStory'},
      {t:'Play with others',s:'Online, with a five-letter code',to:'others'},{t:'Something else',s:'A longer journey, a quick game, or a quiet walk',to:'mood'}],foot:true}),
    whoStory:()=>({ask:'Who are you?',note:'One of you went up the mountain. The other one goes looking.',answers:[{t:'Rowan',s:'Looks for Lark',to:()=>act.story('Rowan')},{t:'Lark',s:'Looks for Rowan',to:()=>act.story('Lark')}]}),
    others:()=>({ask:'Did a friend send you a code?',answers:[{t:'No, start a new room',s:'You get a code to send to them',to:'room'},{t:'Yes, I have a code',s:'Five letters',to:'code'}]}),
    room:()=>({ask:'What do you want to do together?',answers:[{t:'Play a party game',s:'A big board and many small games. Two to eight players',to:start('who',h=>act.party(h,'new'))},{t:'Explore together',s:'Walk, climb and build in one land. Up to eight',to:start('who',h=>act.visit(h))}]}),
    partyHow:()=>({ask:'Who is playing?',note:'Four boards and many small games. Most stars win.',answers:[{t:'Just me',s:'You against three computer foxes',to:start('who',h=>act.party(h,null))},{t:'Friends online',s:'You get a code to send to them',to:start('who',h=>act.party(h,'new'))},{t:'I have a code',s:'Five letters from a friend',to:'code'}]}),
    worldHow:()=>({ask:'Alone or together?',note:'All nine lands are open.',answers:[{t:'Alone',s:'No tasks, no hurry',to:start('who',h=>act.roam(h))},{t:'With friends',s:'You get a code to send to them',to:start('who',h=>act.visit(h))},{t:'I have a code',s:'Five letters from a friend',to:'code'}]}),
    code:()=>({ask:'Type the code',note:'Your friend sees it on their screen.',code:true,answers:[]}),
    who:()=>({ask:'Who do you want to be?',animals:A.heroes(),answers:[]}),
    mood:()=>({ask:'What are you in the mood for?',answers:[{t:'A longer journey',s:'Saving the Fox Realms: nine dark towers, one small light',to:act.kingdom},{t:'Something short',s:'A few minutes',to:'short'},{t:'Just wandering',s:'No tasks, no hurry',to:'calm'},{t:'Show me everything',s:'Looks, films, versions and older games',to:()=>A.sheet('everything')}]}),
    short:()=>({ask:'Something short',answers:[{t:'Run a trail',s:'Fox Trails: 400 letters, one or two minutes each',to:act.trails},{t:'Today’s land',s:'New every day, the same for everybody',to:act.today},{t:'One small game',s:'Five rounds of one you have not won yet',to:act.any},{t:'The party board',s:'You against three computer foxes',to:start('who',h=>act.party(h,null))}]}),
    calm:()=>({ask:'Just wandering',answers:[{t:'The open world',s:'All nine lands are open',to:start('who',h=>act.roam(h))},{t:'The shared grove',s:'Plant a tree. Strangers will water it',to:act.grove},{t:'Watch the fox play',s:'Lean back',to:act.watch}]})
  };
  function draw(){const name=trail.at(-1),q=S[name](),d=el('div',{className:'front',id:'front'});d.dataset.at=name;
    if(trail.length>1)d.append(el('button',{type:'button',className:'back',textContent:'Back',onclick:back}));
    d.append(el(name==='home'?'h1':'h2',{textContent:q.title??q.ask}));if(q.note)d.append(el('p',{textContent:q.note}));
    const g=el('div',{className:'answers'});q.answers.slice(0,MOST).forEach((a,i)=>g.append(el('button',{type:'button',className:i?'':'first',onclick:A.wake(()=>typeof a.to==='string'?go(a.to):a.to())},el('b',{textContent:a.t}),el('small',{textContent:a.s}))));
    if(q.animals){g.classList.add('animals');q.animals.forEach((h,i)=>g.append(el('button',{type:'button',className:i?'':'first',onclick:A.wake(()=>{const f=who;f(h.id)})},el('b',{textContent:h.name}),el('small',{textContent:h.line}))))}
    if(q.code){const box=el('input',{id:'code',maxLength:5,autocomplete:'off',spellcheck:false,autocapitalize:'characters'}),join=A.wake(()=>act.join(box.value));box.setAttribute('aria-label','Room code');box.addEventListener('keydown',e=>{if(e.key==='Enter')join()});g.classList.add('codes');g.append(box,el('button',{type:'button',className:'first',onclick:join},el('b',{textContent:'Join'})))}
    d.append(g);if(q.foot)d.append(el('div',{className:'foot'},el('button',{type:'button',textContent:'Settings',onclick:A.wake(()=>A.sheet('settings'))}),el('button',{type:'button',textContent:A.sound()?'Sound is on':'Sound is off',onclick:e=>{A.setSound(!A.sound());e.currentTarget.textContent=A.sound()?'Sound is on':'Sound is off'}}),el('a',{href:'/',textContent:'All games'})));
    const c=A.$('card');c.replaceChildren(d);c.classList.remove('clear');c.classList.add('on');(d.querySelector('input')??d.querySelector('.first'))?.focus({preventScroll:true})}
  function go(name){trail.push(name);draw()}
  function back(){if(trail.length>1)trail.pop();draw()}
  return{home(){trail=['home'];draw()},again(){trail.length?draw():this.home()},go,back,get deep(){return trail.length>1},screens:S}
}
