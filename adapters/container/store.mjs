// What must survive a restart, in one SQLite file (built into Node, nothing to install). Another database needs only these functions.
import {DatabaseSync} from 'node:sqlite';import {mkdirSync} from 'node:fs';import {dirname} from 'node:path';
export function open(file){
  if(file!==':memory:')mkdirSync(dirname(file),{recursive:true});
  const db=new DatabaseSync(file);db.exec('pragma journal_mode=wal;pragma synchronous=normal;pragma busy_timeout=4000;create table if not exists kv(space text,key text,value text,primary key(space,key)) without rowid;create table if not exists alarm(space text primary key,at integer) without rowid');
  const q=Object.fromEntries(Object.entries({get:'select value from kv where space=? and key=?',put:'insert into kv values(?,?,?) on conflict do update set value=excluded.value',del:'delete from kv where space=? and key=?',list:'select key,value from kv where space=? and key>=? and key<? order by key',wipe:'delete from kv where space=?',alarm:'insert into alarm values(?,?) on conflict do update set at=excluded.at',calm:'delete from alarm where space=?',alarms:'select space,at from alarm'}).map(([k,s])=>[k,db.prepare(s)]));
  return{
    space:s=>({get:k=>{const r=q.get.get(s,k);return r?JSON.parse(r.value):undefined},put:(k,v)=>{q.put.run(s,k,JSON.stringify(v))},del:k=>{q.del.run(s,k)},list:p=>q.list.all(s,p,p+'\uffff').map(r=>[r.key,JSON.parse(r.value)]),wipe:()=>{q.wipe.run(s)},alarm:t=>{t?q.alarm.run(s,Math.round(t)):q.calm.run(s)}}),
    alarms:()=>q.alarms.all(),ok:()=>{db.prepare('select 1').get();return true},close:()=>db.close()}
}
