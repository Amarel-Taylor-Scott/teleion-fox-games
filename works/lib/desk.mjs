// The desk: where a node asks somebody. A question is always small and closed, so a small model, a person or a rule can answer it.
// {id, domain, ask, about, choices | words:{min,max,not}, usual}. The usual answer is used until a better one comes, so work never waits.
import {existsSync,mkdirSync,readFileSync,readdirSync,writeFileSync,renameSync} from 'node:fs';
const HOME=new URL('../',import.meta.url).pathname,dir=h=>`${h??HOME}desk/`;
export const NOT=[/—|–/,/\b(AI|lorem|TODO|click|subscribe)\b/i,/[<>{}\[\]]/,/https?:|www\./i,/(^|\s)(very|really|amazing|epic|magical)(\s|$)/i]; // a line for players is plain
export function faults(q,a){ // why an answer cannot be taken. Empty means it is fine
  if(q.choices)return q.choices.includes(a)?[]:[`choose one of: ${q.choices.join(', ')}`];
  const F=[],W=q.words??{},t=String(a??'').trim();if(t.length<(W.min??3))F.push(`too short: ${t.length} letters, at least ${W.min}`);if(t.length>(W.max??90))F.push(`too long: ${t.length} letters, at most ${W.max}`);
  for(const r of NOT){const m=t.match(r);if(m)F.push(`please without "${m[0].trim()}"`)}for(const n of W.not??[])if(new RegExp(`\\b${n}\\b`,'i').test(t))F.push(`"${n}" may not be named here`);if(W.need&&!W.need.some(n=>t.toLowerCase().includes(n.toLowerCase())))F.push(`name one of: ${W.need.join(', ')}`);if(W.end&&!/[.!?]$/.test(t))F.push('end with a full stop');return F}
export const desk={
  all(d,home){const p=dir(home);return existsSync(p)?readdirSync(p).filter(f=>f.endsWith('.json')&&(!d||f.startsWith(d+'.'))).sort().map(f=>JSON.parse(readFileSync(p+f,'utf8'))):[]},
  get(id,home){const f=dir(home)+id+'.json';return existsSync(f)?JSON.parse(readFileSync(f,'utf8')):null},
  put(q,home){mkdirSync(dir(home),{recursive:true});const f=dir(home)+q.id+'.json';writeFileSync(f+'.part',JSON.stringify(q,null,1)+'\n');renameSync(f+'.part',f);return q},
  // what a node calls: gives the answer if there is one, otherwise leaves the question and goes on with the usual answer
  ask(q,home){const old=this.get(q.id,home);if(old?.answer!==undefined&&!faults(q,old.answer).length)return{answer:old.answer,by:old.by??'somebody'};if(!old||JSON.stringify(old.ask)!==JSON.stringify(q.ask))this.put(q,home);return{answer:q.usual,by:'usual'}},
  answer(id,a,by='somebody',home){const q=this.get(id,home);if(!q)return['there is no question '+id];const F=faults(q,a);if(!F.length&&q.words?.unique){const o=this.all(q.domain,home).find(x=>x.id!==id&&x.words?.unique===q.words.unique&&String(x.answer??'').toLowerCase()===String(a).trim().toLowerCase());if(o)F.push('somebody already wrote exactly that: '+o.id)}if(F.length)return F;this.put({...q,answer:typeof a==='string'?a.trim():a,by},home);return[]}
};
