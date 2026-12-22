// What a computer fox does. Level 1 dreams, 2 plays along, 3 looks ahead. It sees only what every player can see.
import {R,BOARDS} from './data.mjs';
import {ways,distance,costOf,standings} from './party.mjs';
const P=R.party,WORTH={coin:3,thorn:-3,gift:4,luck:3,duel:1,shop:2,mud:-2,home:4,spot:0,plain:0,secret:1,warp:0};
export function decide(s,i,rand=Math.random,level=s.seats[i].bot||2){
  const me=s.seats[i],any=L=>L[Math.floor(rand()*L.length)],b=BOARDS[s.set.board],rich=me.coins>=costOf(s),others=s.order.filter(j=>j!==i),D=j=>distance(s,s.seats[j].at),dream=rand()<[0,.7,.25,.04][level];
  switch(s.phase){
    case'twist':return{t:'twist',id:dream?any(Object.keys(P.twists)):me.coins>=P.saleCost&&!rich?'sale':'sprint'};
    case'way':{const W=ways(s,me.at);if(dream)return{t:'way',to:any(W)};
      const left=s.step.left,score=to=>{let at=to,v=0;for(let k=1;k<=left+4;k++){const q=b.spaces[at];if(k===left)v+=WORTH[q.k];else v+=WORTH[q.k]*.18;if(s.honey[at]!==undefined&&k===left&&s.honey[at]!==i)v-=5;at=ways(s,at)[0]}const d=distance(s,to);return v-d*(rich?1.6:me.coins>=costOf(s)-6?.5:.1)};
      return{t:'way',to:W.reduce((a,w)=>score(w)>score(a)?w:a)}}
    case'shop':{const offers=s.step.shop,spare=me.coins-costOf(s),d=D(i);if(dream)return rand()<.5?{t:'pass'}:{t:'buy',item:any(offers)};
      const like=level===3?['map','twin','careful','leaf','spring','swap','basket','honey','wind','lure']:['twin','leaf','map','spring','honey','basket','careful','swap','wind','lure'],item=like.filter(k=>offers.includes(k)).find(k=>P.items[k].price<=Math.max(spare,rich&&d<=12?0:me.coins-3)&&(k!=='map'||d<20));
      return item?{t:'buy',item}:{t:'pass'}}
    case'rival':return{t:'rival',on:dream?any(others):others.reduce((a,j)=>s.seats[j].coins>s.seats[a].coins?j:a)};
    case'duel':return{t:'sign',sign:any(R.signs)};
    case'roll':{if(s.step.used||!me.pack.length)return{t:'roll'};const has=k=>me.pack.includes(k),use=(item,on=-1)=>({t:'use',item,on}),d=D(i);
      if(dream){const L=me.pack.filter(k=>!P.items[k].passive&&!P.items[k].needs&&!(k==='honey'&&s.honey[me.at]!==undefined));return rand()<.5&&L.length?use(any(L)):{t:'roll'}}
      if(rich){if(has('careful')&&d<=6)return use('careful',Math.max(1,d));if(d<=5)return{t:'roll'};if(has('map')&&d<=13)return use('map');if(has('spring')&&d<=11)return use('spring');if(has('twin'))return use('twin');
        const near=others.reduce((a,j)=>D(j)<D(a)?j:a);if(has('swap')&&D(near)<d-5)return use('swap',near)}
      else if(has('lure')&&others.some(j=>s.seats[j].coins>=costOf(s)&&D(j)<=8))return use('lure');
      if(has('honey')&&s.honey[me.at]===undefined)return use('honey');if(has('basket'))return use('basket');if(has('wind')&&rand()<.4)return use('wind');
      if(me.pack.length===P.packSize){if(has('spring'))return use('spring');if(has('twin'))return use('twin')}
      return{t:'roll'}}
    case'play':return{t:'score',score:0};
    default:return{t:'ready'}
  }
}
