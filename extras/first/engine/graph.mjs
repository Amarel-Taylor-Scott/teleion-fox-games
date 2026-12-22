// One typed edge store, used twice: for the ontology (types) and for the running world (things).
// An edge is {from, rel, to, data, by}. Relations have rules and can themselves have parents:
// asking for "interacts_with" also finds "fears" when fears is a kind of interacts_with.
export class Graph{
  constructor(relations={}){this.rel=relations;this.out=new Map();this.in=new Map();this.size=0;this.kin=new Map()}
  family(rel){ // a relation and every relation below it
    let f=this.kin.get(rel);if(f)return f;f=[rel];
    for(let i=0;i<f.length;i++)for(const [k,r] of Object.entries(this.rel))if([].concat(r.is??[]).includes(f[i])&&!f.includes(k))f.push(k);
    this.kin.set(rel,f);return f
  }
  #slot(side,id,rel){let a=side.get(id);if(!a)side.set(id,a=new Map());let b=a.get(rel);if(!b)a.set(rel,b=new Map());return b}
  add(from,rel,to,data=null,by=''){
    const R=this.rel[rel]??{},o=this.#slot(this.out,from,rel);
    if(R.max===1&&!o.has(to))for(const old of [...o.keys()])this.cut(from,rel,old); // one at a time: the new edge replaces the old
    const e=o.get(to);if(e){e.data=data;return e}
    const x={from,rel,to,data,by};o.set(to,x);this.#slot(this.in,to,rel).set(from,x);this.size++;
    if(R.both&&!this.out.get(to)?.get(rel)?.has(from))this.add(to,rel,from,data,by);
    return x
  }
  cut(from,rel,to){const e=this.out.get(from)?.get(rel)?.get(to);if(!e)return false;this.out.get(from).get(rel).delete(to);this.in.get(to).get(rel).delete(from);this.size--;if(this.rel[rel]?.both)this.cut(to,rel,from);return true}
  #read(side,id,rel){const a=side.get(id);if(!a)return[];const L=rel?this.family(rel):[...a.keys()],o=[];for(const r of L)for(const e of a.get(r)?.values()??[])o.push(e);return o}
  from(id,rel){return this.#read(this.out,id,rel)}
  to(id,rel){return this.#read(this.in,id,rel)}
  one(id,rel){return this.from(id,rel)[0]?.to}
  has(from,rel,to){return this.family(rel).some(r=>this.out.get(from)?.get(r)?.has(to))}
  reach(id,rel,back=false){const seen=new Set([id]),q=[id];for(let i=0;i<q.length;i++)for(const e of back?this.to(q[i],rel):this.from(q[i],rel)){const n=back?e.from:e.to;if(!seen.has(n)){seen.add(n);q.push(n)}}q.shift();return q}
  // Removing a thing never leaves a loose edge. A relation may say the other end goes too (gone:"follow").
  drop(id){const gone=[id],seen=new Set(gone);for(let i=0;i<gone.length;i++){const n=gone[i];
      for(const e of this.to(n)){if(this.rel[e.rel]?.gone==='follow'&&!seen.has(e.from)){seen.add(e.from);gone.push(e.from)}this.cut(e.from,e.rel,e.to)}
      for(const e of this.from(n))this.cut(e.from,e.rel,e.to);this.out.delete(n);this.in.delete(n)}return gone}
}
