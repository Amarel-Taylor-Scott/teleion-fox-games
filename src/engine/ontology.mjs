// World Foundry ontology: a graph, not a tree. Pure data in, resolved types out.
// `is` may name several parents. C3 linearization (the rule Python uses) gives one clear order of who wins.
// Packs add types, components and relations, and may patch types from other packs without editing them.
import {Graph} from './graph.mjs';
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v),own=(o,k)=>Object.prototype.hasOwnProperty.call(o??{},k),arr=v=>v===undefined?[]:[].concat(v);
const FIELD={
  number:(v,f)=>typeof v==='number'&&Number.isFinite(v)&&(f.min===undefined||v>=f.min)&&(f.max===undefined||v<=f.max),
  text:v=>typeof v==='string',flag:v=>typeof v==='boolean',color:v=>/^#[0-9a-f]{6}$/i.test(v),
  parts:(v,f,o)=>obj(v)&&Object.values(v).every(p=>obj(p)&&['box','ball','cone','tube','dome','ring','disc'].includes(p.geo)&&o.isA(p.mat,'Material')&&p.size?.length===3&&p.at?.length===3),
  scatter:(v,f,o)=>obj(v)&&Object.values(v).every(i=>o.isA(i.type,'Object')&&!o.types[i.type].abstract),
  vec3:v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite),choice:(v,f)=>f.of.includes(v),
  type:(v,f,o)=>typeof v==='string'&&(v===''||own(o.types,v)&&o.isA(v,f.to)),map:v=>obj(v)
};
const targets=L=>Array.isArray(L)?Object.fromEntries(L.map(t=>[t,{}])):L;
export function orderPacks(packs,on){
  const by=Object.fromEntries(packs.map(p=>[p.id,p])),out=[],mark={},issues=[];
  const visit=(id,from)=>{
    if(!own(by,id)){issues.push({rule:'pack-missing',where:from,say:`${from} needs the pack "${id}", which is not here.`});return}
    if(mark[id]===2)return;if(mark[id]===1){issues.push({rule:'pack-loop',where:id,say:`Packs need each other in a circle at "${id}".`});return}
    mark[id]=1;for(const n of by[id].needs??[])visit(n,id);mark[id]=2;out.push(by[id])};
  for(const p of packs)if(!p.optional||on.includes(p.id))visit(p.id,p.id);
  return {order:out,issues}
}
export class Ontology{
  constructor(packs,on=[],edits={}){
    const {order,issues}=orderPacks(packs,on);
    Object.assign(this,{issues,packs:order,types:{},components:{},relations:{is:{from:'Thing',to:'Thing',loops:false,say:'is a kind of'}},patches:{},home:{},cache:new Map(),lines:new Map()});
    const add=(kind,p)=>{for(const [k,v] of Object.entries(p[kind]??{})){
      if(own(this[kind],k))issues.push({rule:'name-taken',where:k,say:`"${k}" is defined twice. The second is in "${p.id}".`});
      else{this[kind][k]=v;this.home[kind+':'+k]=p.id}}};
    for(const p of order){for(const k of ['components','relations','types'])add(k,p);for(const [t,x] of Object.entries(p.patches??{}))(this.patches[t]??=[]).push({by:p.id,...x})}
    for(const [t,set] of Object.entries(edits))(this.patches[t]??=[]).push({by:'you',set});
    this.graph=new Graph(this.relations);
    for(const id of Object.keys(this.types))for(const p of this.parents(id))this.graph.add(id,'is',p,null,this.home['types:'+id]);
    for(const id of Object.keys(this.types))for(const [rel,L] of Object.entries(this.get(id).own))for(const [to,x] of Object.entries(L))this.graph.add(id,rel,to,x.data,x.by);
  }
  parents(id){return [...arr(this.types[id]?.is),...(this.patches[id]??[]).flatMap(p=>arr(p.is))]}
  line(id){ // every ancestor once, strongest first
    if(this.lines.has(id))return this.lines.get(id);
    const busy=this.busy??=new Set();if(busy.has(id)){this.looped=id;return[id]}busy.add(id);
    const P=this.parents(id).filter(p=>own(this.types,p)),lists=[...P.map(p=>this.line(p).slice()),P.slice()],out=[id];let bad=false;
    for(;;){const live=lists.filter(l=>l.length);if(!live.length)break;
      let pick=live.map(l=>l[0]).find(h=>!live.some(l=>l.indexOf(h)>0));if(pick===undefined){bad=true;pick=live[0][0]}
      if(!out.includes(pick))out.push(pick);for(const l of lists)for(let i;(i=l.indexOf(pick))>=0;)l.splice(i,1)}
    if(bad)(this.tangled??=new Set()).add(id);busy.delete(id);this.lines.set(id,out);return out
  }
  isA(id,kind){return own(this.types,id)&&this.line(id).includes(kind)}
  below(id){return this.graph.reach(id,'is',true)}
  depth(id){const P=this.parents(id).filter(p=>own(this.types,p)&&p!==id);return 1+(P.length?Math.max(...P.map(p=>this.line(p).includes(id)?0:this.depth(p))):0)}
  // Weakest ancestor first, the type itself last, and pack patches right after the type they change.
  // `why` keeps every step, so any value can be traced to what set it.
  get(id){
    if(this.cache.has(id))return this.cache.get(id);
    const r={id,line:this.line(id),set:{},links:{},own:{},needs:[],why:{},sealed:{},broken:[]};this.cache.set(id,r);
    const put=(path,node,key,v,by,at)=>{
      if(own(r.sealed,path)){r.broken.push({path,by});return}
      if(v===null){delete node[key];(r.why[path]??=[]).push({by,at,v:null});return}
      if(obj(v)){if(!obj(node[key]))node[key]={};for(const [k,x] of Object.entries(v))put(path+'.'+k,node[key],k,x,by,at);return}
      node[key]=Array.isArray(v)?v.slice():v;(r.why[path]??=[]).push({by,at,v})};
    const apply=(x,by,at)=>{
      for(const [c,f] of Object.entries(x.set??{}))put(c,r.set,c,f,by,at);
      for(const rel of Object.keys(x.links??{}))if(this.relations[rel]?.max===1)r.links[rel]={}; // only one allowed: the stronger type replaces it
      for(const [rel,L] of Object.entries(x.links??{}))for(const [to,data] of Object.entries(targets(L))){
        if(data===null){delete r.links[rel]?.[to];continue}
        const e={to,data:{...r.links[rel]?.[to]?.data,...data},by,at};(r.links[rel]??={})[to]=e;if(at===id)(r.own[rel]??={})[to]=e}
      for(const n of x.needs??[])if(!r.needs.includes(n))r.needs.push(n)};
    for(const at of r.line.slice().reverse()){const t=this.types[at];if(!t)continue;apply(t,at,at);for(const p of this.patches[at]??[])apply(p,p.by,at);for(const s of t.sealed??[])r.sealed[s]=at}
    return r
  }
  part(id,comp){const s=this.get(id).set[comp];if(!s)return null;const o={};for(const [k,f] of Object.entries(this.components[comp].fields))o[k]=s[k]===undefined?f.default:s[k];return o}
  edges(id,rel){const L=this.get(id).links;return (rel?this.graph.family(rel):Object.keys(this.relations)).flatMap(r=>{const out=Object.values(L[r]??{}).map(e=>({...e,rel:r}));
    if(this.relations[r]?.both)for(const e of this.graph.from(id,r))if(!out.some(x=>x.to===e.to))out.push({to:e.to,data:e.data??{},by:e.by,at:e.to,rel:r});return out})} // inherited edges included
  links(id,rel){return this.edges(id,rel).map(e=>e.to)}
  between(a,rel,b){ // the edge that applies from a to b: the most specific target wins
    const B=this.line(b);let best=null,rank=1e9;for(const e of this.edges(a,rel)){const i=B.indexOf(e.to);if(i>=0&&i<rank){rank=i;best=e}}return best}
  // Pattern search with unknowns: ask([['?a','is','Animal'],['?a','fears','?b']])
  ask(pattern,limit=500){
    let rows=[{}];const names=Object.keys(this.types),v=x=>typeof x==='string'&&x[0]==='?';
    for(const [s,rel,o] of pattern){const next=[];
      for(const row of rows){const S=v(s)?row[s]??null:s,O=v(o)?row[o]??null:o;
        for(const a of S?[S]:names)if(own(this.types,a)&&!(this.types[a].abstract&&v(s)&&!S))
          for(const b of rel==='is'?this.line(a).slice(1):this.links(a,rel))if(!O||b===O||rel!=='is'&&this.isA(b,O))next.push({...row,...v(s)&&{[s]:a},...v(o)&&!O&&{[o]:b}})}
      rows=[...new Map(next.map(r=>[JSON.stringify(r),r])).values()].slice(0,limit)}
    return rows
  }
  check(){
    const out=[...this.issues],bad=(rule,where,say,level='error')=>out.push({rule,where,say,level}),clashOf={};
    const clashes=id=>clashOf[id]??=Object.entries(this.get(id).why).flatMap(([path,w])=>{const z=w.at(-1),x=w.at(-2);
      return x&&z.at!==id&&JSON.stringify(x.v)!==JSON.stringify(z.v)&&!this.isA(z.at,x.at)&&!this.isA(x.at,z.at)?[{path,a:x.at,b:z.at}]:[]});
    for(const [id,t] of Object.entries(this.types)){
      for(const p of this.parents(id))if(!own(this.types,p))bad('parent-missing',id,`${id} is a "${p}", but there is no such type.`);
      if(this.parents(id).some(p=>p===id||this.graph.reach(p,'is').includes(id))){bad('family-loop',id,`${id} is its own ancestor.`);continue}
      if(this.tangled?.has(id))bad('order-conflict',id,`The parents of ${id} disagree about which comes first.`);
      const r=this.get(id);
      for(const [c,f] of Object.entries(r.set)){const C=this.components[c];if(!C){bad('component-missing',id,`${id} uses the component "${c}", which no pack defines.`);continue}
        for(const [k,v] of Object.entries(f)){const F=C.fields[k];if(!F)bad('field-missing',id,`${c} has no field "${k}".`);else if(!FIELD[F.type]?.(v,F,this))bad('bad-value',id,`${id}: ${c}.${k} cannot be ${JSON.stringify(v)}.`)}}
      for(const [rel,L] of Object.entries(r.links)){const R=this.relations[rel],E=Object.values(L);if(!R){bad('relation-missing',id,`No pack defines the relation "${rel}".`);continue}
        if(!this.isA(id,R.from))bad('wrong-source',id,`Only a ${R.from} can have "${rel}". ${id} is not one.`);
        if(R.max&&E.length>R.max)bad('too-many',id,`${id} has ${E.length} "${rel}" links. The most is ${R.max}.`);
        for(const e of E){if(!own(this.types,e.to))bad('link-missing',id,`${id} ${rel} "${e.to}", which does not exist.`);else if(!this.isA(e.to,R.to))bad('wrong-target',id,`"${rel}" must point to a ${R.to}. ${e.to} is not one.`);
          for(const [k,v] of Object.entries(e.data)){const F=R.fields?.[k];if(!F||!FIELD[F.type](v,F,this))bad('bad-edge-value',id,`${id} ${rel} ${e.to}: ${k} cannot be ${JSON.stringify(v)}.`)}}}
      for(const b of r.broken)bad('sealed',id,`${b.by} tries to change ${b.path}, which ${r.sealed[b.path]} fixed for its whole family.`);
      const above=new Set(this.parents(id).flatMap(p=>clashes(p).map(c=>c.path)));
      for(const c of clashes(id))if(!above.has(c.path))bad('parents-differ',id,`${c.a} and ${c.b} both set ${c.path} for ${id}. ${c.b} wins because it is listed first.`,'note');
      if(!t.abstract)for(const n of r.needs)if(!r.set[n])bad('need-unmet',id,`${id} must have the component ${n}.`)
    }
    for(const t of Object.keys(this.patches))if(!own(this.types,t))bad('patch-target',t,`A pack changes "${t}", but there is no such type.`);
    for(const [k,R] of Object.entries(this.relations))for(const p of arr(R.is))if(!own(this.relations,p))bad('relation-parent',k,`The relation "${k}" has the unknown parent "${p}".`);
    for(const [rel,R] of Object.entries(this.relations))if(R.loops===false&&rel!=='is'){const s={},walk=(id,path)=>{if(s[id]===2)return;if(s[id]===1){bad('relation-loop',id,`"${rel}" goes in a circle: ${[...path,id].join(' > ')}.`);return}s[id]=1;for(const t of this.links(id,rel))if(own(this.types,t))walk(t,[...path,id]);s[id]=2};for(const id of Object.keys(this.types))walk(id,[])}
    return out.map(x=>({level:'error',...x}))
  }
  stats(){const T=Object.keys(this.types);return{packs:this.packs.length,types:T.length,ready:T.filter(k=>!this.types[k].abstract).length,components:Object.keys(this.components).length,relations:Object.keys(this.relations).length,edges:this.graph.size,manyParents:T.filter(k=>this.parents(k).length>1).length,levels:Math.max(...T.map(k=>this.depth(k)))}}
}
