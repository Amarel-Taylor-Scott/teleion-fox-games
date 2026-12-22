// Writes core/ids.json: every place, game, task and hero a room may name. Run it again when the packs change.
//   node tools/ids.mjs [folder of the game]
import {readFileSync,writeFileSync} from 'node:fs';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
const root=resolve(process.argv[2]??'../teleion-world-foundry'),get=f=>import(pathToFileURL(`${root}/src/engine/${f}`));
const {Ontology}=await get('ontology.mjs'),{PACKS}=await get('load.mjs'),o=new Ontology(PACKS.map(p=>JSON.parse(readFileSync(`${root}/src/packs/${p}.json`))));
const real=k=>Object.keys(o.types).filter(t=>!o.types[t].abstract&&o.isA(t,k)).sort(),games=real('Minigame');
const out={places:real('Place'),games:Object.fromEntries(games.map(g=>[g,{seconds:o.part(g,'Arena').seconds}])),tasks:real('Task'),
  looks:Object.keys(o.types).filter(t=>!o.types[t].abstract&&o.part(t,'Hero')&&!o.isA(t,'Neighbour')).sort()};
for(const [k,v] of Object.entries(out))if(!Object.keys(v).length)throw Error('no '+k+' found');
writeFileSync(new URL('../core/ids.json',import.meta.url),JSON.stringify(out,null,1)+'\n');
console.log(out.places.length,'places',games.length,'games',out.tasks.length,'tasks',out.looks.length,'heroes');
