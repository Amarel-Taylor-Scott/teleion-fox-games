// A graph is data: nodes, edges between them, and loops with a limit. Every engine writes this one format, and one runner runs it.
// {id, engine, domain, order, nodes:[{id, does, set, from:{port:"node"}, why}], out:"node", loops:[{after, when, to, most}]}
export const KINDS={rule:'always gives the same answer',histogram:'chooses by counting what worked before',heuristic:'scores the choices with a rule of thumb',skill:'asks a person or a model one closed question',graph:'builds and runs another graph'};
export function check(g,catalogue){ // a list of faults in plain words. Empty means it may run
  const F=[],by=new Map(g.nodes.map(n=>[n.id,n]));if(by.size!==g.nodes.length)F.push('two nodes share an id');
  for(const n of g.nodes){const c=catalogue[n.does];if(!c){F.push(`${n.id}: there is no node "${n.does}". Known: ${Object.keys(catalogue).join(', ')}`);continue}
    for(const [port,type] of Object.entries(c.takes??{})){const src=n.from?.[port];if(src===undefined){if(!type.endsWith('?'))F.push(`${n.id} needs "${port}" (${type}) from another node`);continue}
      for(const s of [].concat(src)){const o=by.get(s);if(!o){F.push(`${n.id}.${port} comes from "${s}", which is not here`);continue}const t=catalogue[o.does]?.gives,want=type.replace(/[?*]+$/,'');if(t&&want!=='any'&&t!==want)F.push(`${n.id}.${port} wants ${want}, but ${s} gives ${t}`)}}}
  try{order(g)}catch(e){F.push(e.message)}
  for(const l of g.loops??[]){if(!(l.most>0&&l.most<=500))F.push('a loop without a limit after '+l.after);for(const k of ['after','to'])if(!by.has(l[k]))F.push(`a loop names "${l[k]}", which is not here`)}
  if(!by.has(g.out))F.push('no out node');return F
}
export function order(g){const by=new Map(g.nodes.map(n=>[n.id,n])),mark={},out=[];const go=n=>{if(mark[n.id]===2)return;if(mark[n.id]===1)throw Error('the graph runs in a circle at '+n.id+'. Use loops for that');mark[n.id]=1;for(const s of Object.values(n.from??{}).flat())if(by.has(s))go(by.get(s));mark[n.id]=2;out.push(n)};g.nodes.forEach(go);return out}
export const draw=g=>g.nodes.map(n=>`${n.id.padEnd(9)} ${n.does.padEnd(9)} ${Object.values(n.set??{}).map(v=>typeof v==='object'?JSON.stringify(v):v).join(' ').slice(0,46).padEnd(47)}${n.from?'after '+[...new Set(Object.values(n.from).flat())].join(', ')+'  ':''}${n.why??''}`).join('\n')+(g.loops??[]).map(l=>`\nloop: when ${l.after} says "${l.when}", go to ${l.to}, at most ${l.most} times`).join('');
