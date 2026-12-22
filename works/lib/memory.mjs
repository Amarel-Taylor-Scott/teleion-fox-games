// What was tried and how it went. One line for each try, only ever added to. Each worker writes its own file, everybody reads all of them.
import {appendFileSync,readFileSync,readdirSync,existsSync,mkdirSync,writeFileSync,renameSync} from 'node:fs';
import {Histogram,Belief} from './belief.mjs';
const HOME=new URL('../',import.meta.url).pathname;
export class Memory{
  constructor(domain,worker='a',home=HOME){this.domain=domain;this.home=home;this.dir=`${home}memory/`;mkdirSync(this.dir,{recursive:true});this.file=`${this.dir}${domain}.${worker}.jsonl`;this.after=new Histogram();this.fix={};this.made={};this.piece={};
    for(const f of readdirSync(this.dir))if(f.startsWith(domain+'.')&&f.endsWith('.jsonl'))for(const l of readFileSync(this.dir+f,'utf8').split('\n'))if(l)try{this.learn(JSON.parse(l))}catch{/* a half written line from a stopped worker */}}
  learn(e){ // the same function reads the file and takes in news
    if(e.t==='kept')e.steps.forEach((s,i)=>this.after.count(i?e.steps[i-1]:'start',s,e.level/100));
    if(e.t==='fix')(this.fix[e.fault+'>'+e.fix]??=new Belief()).add(e.better);
    if(e.t==='made')(this.made[e.engine]??=new Belief()).add(e.ok);
    if(e.t==='piece')for(const [k,[good,bad]] of Object.entries(e.of)){const b=this.piece[k]??=new Belief();b.good+=good;b.bad+=bad}}
  add(e){this.learn(e);if(this.off)return;appendFileSync(this.file,JSON.stringify(e)+'\n')}
}
export const shelf={ // finished work, one file each
  dir:(d,home=HOME)=>`${home}shelf/${d}/`,
  all(d,home){const p=this.dir(d,home);return existsSync(p)?readdirSync(p).filter(f=>f.endsWith('.json')).sort().map(f=>JSON.parse(readFileSync(p+f,'utf8'))):[]},
  put(d,x,home){const p=this.dir(d,home);mkdirSync(p,{recursive:true});const f=`${p}${x.id}.json`;writeFileSync(f+'.part',JSON.stringify(x)+'\n');renameSync(f+'.part',f)}
};
