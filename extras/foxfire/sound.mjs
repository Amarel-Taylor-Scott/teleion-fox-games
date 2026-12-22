// All sound is made here, in the browser: a small band that follows the run, and the noises of the road.
export function makeSound(){
  let ac=null,noise,out,music,fx,on=true,song=true,next=0,step=0,mood={night:0,rush:0,kind:'shrine',play:false};
  const SC=[0,3,5,7,10],hz=n=>220*2**(n/12),deg=(d,o=0)=>hz(SC[((d%5)+5)%5]+12*(Math.floor(d/5)+o));
  function open(){if(!on)return;try{if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();out=ac.createDynamicsCompressor();out.connect(ac.destination);music=ac.createGain();music.gain.value=.34;music.connect(out);fx=ac.createGain();fx.gain.value=.8;fx.connect(out);
    noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noise.getChannelData(0);let s=9;for(let i=0;i<d.length;i++){s=(Math.imul(s,1664525)+1013904223)>>>0;d[i]=s/2147483648-1}next=ac.currentTime+.1}if(ac.state==='suspended')ac.resume().catch(()=>{})}catch{on=false}}
  function tone(f,t,len,vol,type='triangle',to=music,slide=0,cut=3200){const o=ac.createOscillator(),g=ac.createGain(),l=ac.createBiquadFilter();o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,f*slide),t+len);l.type='lowpass';l.frequency.setValueAtTime(cut,t);l.frequency.exponentialRampToValueAtTime(Math.max(200,cut*.3),t+len);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(l).connect(g).connect(to);o.start(t);o.stop(t+len+.02)}
  function hiss(t,len,vol,f,to=fx,f2=0,type='bandpass',q=1){const s=ac.createBufferSource(),g=ac.createGain(),l=ac.createBiquadFilter();s.buffer=noise;l.type=type;l.Q.value=q;l.frequency.setValueAtTime(f,t);if(f2)l.frequency.exponentialRampToValueAtTime(f2,t+len);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+Math.min(.02,len*.2));g.gain.exponentialRampToValueAtTime(.0001,t+len);s.connect(l).connect(g).connect(to);s.start(t,(step*.137)%.5,len+.05)}
  const drum=(t,v,f=110)=>{tone(f,t,.32,v,'sine',music,.35,900);hiss(t,.05,v*.25,900,music)};
  // sixteen steps a bar, eight bars; the tune is a slow walk over five notes
  const TUNE=[4,-1,-1,5,-1,3,-1,-1,2,-1,-1,3,-1,-1,-1,-1, 5,-1,-1,7,-1,5,-1,4,-1,-1,3,-1,2,-1,-1,-1, 4,-1,-1,5,-1,3,-1,-1,0,-1,2,-1,3,-1,-1,-1, 2,-1,3,-1,5,-1,-1,4,-1,-1,-1,-1,-1,-1,-1,-1],BASS=[0,0,-2,-1,0,3,-2,0];
  function tick(){if(!ac||!on||!song||ac.state!=='running'||document.hidden)return;if(next<ac.currentTime-.3)next=ac.currentTime+.05;
    while(next<ac.currentTime+.16){const n=step%128,b=Math.floor(n/16),i=n%16,t=next,low=mood.kind==='bamboo'||mood.kind==='river';
      if(mood.play||i%2===0){const d=TUNE[(n+(b>3?32:0))%64];if(d>=0&&(mood.play||b%2===0)){tone(deg(d+(b>5?1:0),1),t,.75,.26);tone(deg(d+(b>5?1:0),2),t,.3,.07,'sine')}}
      if(i%8===0)tone(deg(BASS[b],-1),t,.8,.34,'sine');if(low&&i%4===2)tone(deg([0,2,4,2][i>>2],1),t,.4,.08,'sine');
      if(mood.play){if(i===0||i===6||i===10&&b%2)drum(t,.5);if(i===4||i===12)hiss(t,.09,.13,2600,music);if(i%2===0)hiss(t,.03,.045+.03*mood.rush,7200,music,0,'highpass');if(mood.rush>.4){if(i%4===2)drum(t,.32,170);if(i%2===1)tone(deg([0,2,3,2][(n>>1)%4],1),t,.12,.09,'square',music,0,1400)}}
      if(mood.night>.6&&i===8&&b%2===0)tone(deg(7,2),t,1.4,.05,'sine');
      step++;next+=60/(mood.play?116+mood.rush*10:88)/4}}
  setInterval(tick,60);
  const S={step:t=>hiss(t,.06,.1,1500,fx,3000),jump:t=>{hiss(t,.2,.14,600,fx,2600);tone(330,t,.16,.09,'sine',fx,1.8)},land:t=>hiss(t,.09,.3,260,fx,90,'lowpass'),hop:t=>{tone(520+40*(step%3),t,.09,.12,'sine',fx,1.3);hiss(t,.05,.08,900)},duck:t=>hiss(t,.26,.17,1800,fx,500),
    hurt:t=>{tone(160,t,.34,.4,'sawtooth',fx,.4,900);hiss(t,.2,.35,500,fx,120)},fall:t=>hiss(t,.6,.35,700,fx,200),flare:t=>{hiss(t,.8,.4,400,fx,4200);for(let i=0;i<4;i++)tone(deg(i*2,1),t+i*.05,.5,.13,'triangle',fx)},smash:t=>{hiss(t,.18,.4,900,fx,200);tone(120,t,.16,.3,'sine',fx,.5)},
    ready:t=>{for(let i=0;i<3;i++)tone(deg(5+i*2,1),t+i*.07,.4,.13,'sine',fx)},gift:t=>{for(let i=0;i<4;i++)tone(deg(4+i,1),t+i*.055,.35,.13,'triangle',fx)},gate:t=>{tone(deg(7,1),t,.3,.13,'sine',fx);tone(deg(9,1),t+.07,.4,.12,'sine',fx)},ramp:t=>hiss(t,.5,.3,500,fx,3200),gust:t=>hiss(t,.8,.35,700,fx,1500,'bandpass',.6),close:t=>hiss(t,.16,.16,2400,fx,5200),shield:t=>{tone(700,t,.4,.2,'sine',fx,.5);hiss(t,.2,.2,3000)},
    shrine:t=>{for(const [i,d] of [0,2,4,5,7,9].entries())tone(deg(d,1),t+i*.09,1.2,.16,'triangle',fx)},caught:t=>{for(let i=0;i<6;i++)tone(deg(3+i,1),t+i*.06,.6,.14,'triangle',fx)},stretch:t=>{tone(deg(5,0),t,1.4,.14,'sine',fx);tone(deg(9,0),t+.02,1.1,.07,'sine',fx)},lost:t=>{for(const [i,d] of [5,3,2,0].entries())tone(deg(d,0),t+i*.17,.7,.17,'triangle',fx)},tap:t=>tone(500,t,.06,.1,'sine',fx,1.2),goal:t=>{for(const [i,d] of [5,7,9].entries())tone(deg(d,1),t+i*.1,.7,.15,'sine',fx)},paw:t=>hiss(t,.035,.055,380,fx,160,'lowpass')};
  let lit=0,litAt=0;
  return{open,play(k){if(!on||!ac||ac.state!=='running')return;const t=ac.currentTime;if(k==='light'){lit=t-litAt<.6?Math.min(14,lit+1):0;litAt=t;tone(deg(5+lit%10,1),t,.16,.075,'sine',fx);return}S[k]?.(t)},
    set(a,b){on=a;song=b;if(ac){if(!a)ac.suspend();else ac.resume();music.gain.value=b?.34:0}else if(a)open()},mood:m=>Object.assign(mood,m),hush(q){if(music&&ac)music.gain.setTargetAtTime(q?.12:song?.34:0,ac.currentTime,.1)}}
}
