// Gives out the files of dist/ the way the asset store of a cloud does: the rules of dist/_headers, folder addresses, short "not changed"
// answers, parts of films, and packed text. Every file is known from the start, so an address can never lead outside the folder.
import {accessSync,constants as may,readdirSync,readFileSync,statSync,createReadStream} from 'node:fs';import {join} from 'node:path';import {createHash} from 'node:crypto';import {brotliCompressSync,gzipSync,constants} from 'node:zlib';import {Readable} from 'node:stream';
const TYPE={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',mjs:'text/javascript; charset=utf-8',js:'text/javascript; charset=utf-8',json:'application/json',svg:'image/svg+xml',txt:'text/plain; charset=utf-8',jpg:'image/jpeg',png:'image/png',webp:'image/webp',mp3:'audio/mpeg',ogg:'audio/ogg',wav:'audio/wav',mp4:'video/mp4',woff2:'font/woff2',wasm:'application/wasm',glb:'model/gltf-binary',ico:'image/x-icon',webmanifest:'application/manifest+json'},TEXT=/^(text\/|application\/(json|manifest|wasm)|image\/svg|model\/)/;
export function rules(text){const L=[];let r=null;for(const line of text.split('\n')){if(!line.trim()||line[0]==='#')continue;if(!/^\s/.test(line)){L.push(r={at:new RegExp('^'+line.trim().split('*').map(s=>s.replace(/[.+?^${}()|[\]\\]/g,'\\$&')).join('.*')+'$'),off:[],set:[]});continue}const t=line.trim();if(t[0]==='!')r.off.push(t.slice(1).trim());else{const i=t.indexOf(':');r.set.push([t.slice(0,i).trim(),t.slice(i+1).trim()])}}return L}
export function files(root,{origin}={}){
  const F=new Map(),walk=(d,p)=>{for(const f of readdirSync(d,{withFileTypes:true}))f.isDirectory()?walk(join(d,f.name),p+f.name+'/'):F.set(p+f.name,{path:join(d,f.name)})};walk(root,'/');for(const f of F.values())accessSync(f.path,may.R_OK); // a file that cannot be read stops the start, not a player
  const H=rules(F.has('/_headers')?readFileSync(join(root,'_headers'),'utf8'):'');F.delete('/_headers');
  const ready=f=>{if(f.tag)return f;const s=statSync(f.path),b=readFileSync(f.path);f.size=s.size;f.type=TYPE[f.path.split('.').pop().toLowerCase()]??'application/octet-stream';f.tag='"'+createHash('sha256').update(b).digest('base64url').slice(0,22)+'"';if(s.size<3e6)f.body=b;f.text=TEXT.test(f.type)&&s.size>900;return f};
  const packed=(f,how)=>f[how]??=how==='br'?brotliCompressSync(f.body??readFileSync(f.path),{params:{[constants.BROTLI_PARAM_QUALITY]:5}}):gzipSync(f.body??readFileSync(f.path));
  return{count:F.size,async fetch(request){
    if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}});
    const u=new URL(request.url);let p;try{p=decodeURIComponent(u.pathname)}catch{return new Response('Not found',{status:404})}
    const go=to=>new Response(null,{status:307,headers:{Location:to+u.search}});let f=F.get(p.endsWith('/')?p+'index.html':p);
    if(f&&p.endsWith('/index.html'))return go(p.slice(0,-10));if(!f&&F.has(p+'/index.html'))return go(p+'/');if(!f&&F.has(p+'.html'))f=F.get(p+'.html');
    if(!f)return new Response('Not found',{status:404,headers:{'Content-Type':'text/plain; charset=utf-8'}});ready(f);
    const h=new Headers({'Content-Type':f.type,ETag:f.tag,'Cache-Control':'public, max-age=0, must-revalidate','Accept-Ranges':'bytes'});for(const r of H)if(r.at.test(p)){for(const n of r.off)h.delete(n);for(const [n,v] of r.set)h.set(n,v)}
    const csp=h.get('Content-Security-Policy');if(csp&&origin)h.set('Content-Security-Policy',csp.replace("connect-src 'self'",`connect-src 'self' ${origin.replace(/^http/,'ws')}`));if(f.text)h.set('Vary','Accept-Encoding');
    if((request.headers.get('If-None-Match')??'').split(',').some(t=>t.trim().replace(/^W\//,'')===f.tag))return new Response(null,{status:304,headers:h});
    const m=/^bytes=(\d*)-(\d*)$/.exec(request.headers.get('Range')??''),head=request.method==='HEAD';
    if(m&&(m[1]||m[2])){let a=m[1]?+m[1]:Math.max(0,f.size-m[2]),b=m[1]&&m[2]?Math.min(+m[2],f.size-1):f.size-1;if(a>b||a>=f.size)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${f.size}`}});h.set('Content-Range',`bytes ${a}-${b}/${f.size}`);h.set('Content-Length',b-a+1);return new Response(head?null:f.body?f.body.subarray(a,b+1):Readable.toWeb(createReadStream(f.path,{start:a,end:b})),{status:206,headers:h})}
    const want=request.headers.get('Accept-Encoding')??'',how=f.text&&f.size<8e6?/\bbr\b/.test(want)?'br':/\bgzip\b/.test(want)?'gzip':'':'';
    if(how){const b=packed(f,how);h.set('Content-Encoding',how);h.set('Content-Length',b.length);return new Response(head?null:b,{headers:h})}
    h.set('Content-Length',f.size);return new Response(head?null:f.body??Readable.toWeb(createReadStream(f.path)),{headers:h})}}
}
