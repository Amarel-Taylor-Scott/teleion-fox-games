// games.teleionlabs.com is the gallery (gallery/games.json). The fox game stands at /fox/. The first address keeps working as it was.
export const HOME='/fox';
// no-transform: Cloudflare must not add its visitor counter to our pages. Nobody is counted here.
const plain=r=>{if(!r.headers.get('Content-Type')?.includes('text/html'))return r;const h=new Headers(r.headers);h.set('Cache-Control','public, max-age=0, must-revalidate, no-transform');return new Response(r.body,{status:r.status,headers:h})};
export async function page(request,assets,gallery){ // gallery: does the bare address show all games? If the host does not say, the name games.* decides
  const u=new URL(request.url),games=gallery??u.hostname.startsWith('games.'),here=u.pathname===HOME||u.pathname.startsWith(HOME+'/');
  if(u.pathname===HOME)return new Response(null,{status:302,headers:{Location:HOME+'/'+u.search}});
  if(games&&u.pathname==='/')return plain(await assets.fetch(new Request(new URL('/gallery/',u),request)));
  if(!here)return plain(await assets.fetch(request));
  u.pathname=u.pathname.slice(HOME.length);
  const r=await assets.fetch(new Request(u,request)),to=r.headers.get('Location'); // asset redirects do not know about /fox
  if(!to?.startsWith('/'))return plain(r);
  const h=new Headers(r.headers);h.set('Location',HOME+to);return new Response(null,{status:r.status,headers:h})
}
