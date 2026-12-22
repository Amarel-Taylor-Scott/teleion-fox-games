"""Auditor: opens every address on the front page and says which ones do not answer. links.py https://games.teleionlabs.com/"""
import sys,re,urllib.request,urllib.parse
from concurrent.futures import ThreadPoolExecutor
base=sys.argv[1]; H={'User-Agent':'games-link-check'}
page=urllib.request.urlopen(urllib.request.Request(base,headers=H),timeout=20).read().decode(); L=sorted({urllib.parse.urldefrag(urllib.parse.urljoin(base,u.replace('&amp;','&')))[0] for u in re.findall(r'(?:href|src)="([^"#][^"]*)"',page) if not u.startswith('data:')})
def ask(u):
    try: r=urllib.request.urlopen(urllib.request.Request(u,headers=H),timeout=25); return r.status,len(r.read(400000))
    except Exception as e: return getattr(e,'code',0),str(e)[:60]
with ThreadPoolExecutor(4) as x: R=list(zip(L,x.map(ask,L)))
bad=[(u,s) for u,s in R if s[0]!=200 or s[1]==0]
print(len(R),'addresses,',len(bad),'do not answer'); [print('BAD',u,s) for u,s in bad]; sys.exit(1 if bad else 0)
