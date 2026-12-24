"""Is the evening of a number the same in Node and in real browsers? same_look.py URL   tries every browser that is installed"""
import sys,subprocess,os
from playwright.sync_api import sync_playwright
U=sys.argv[1]; R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); J="const {make}=await import('%s');let h=5381;for(const l of [1,2,3,4])for(let s=1;s<=300;s++)for(const c of JSON.stringify(make(s,l)))h=(h*33^c.charCodeAt(0))>>>0;"
n=subprocess.check_output(['node','--input-type=module','-e',J%(os.path.abspath(R)+'/src/lobby/rules.mjs')+'console.log(h)'],text=True).strip(); bad=0; tried=0; print('node    ',n)
with sync_playwright() as p:
    for k in ('chromium','firefox','webkit'):
        try: b=getattr(p,k).launch()
        except Exception: print(k.ljust(8),'is not installed'); continue
        g=b.new_page(); g.goto(U+'lobby/'); v=str(g.evaluate('async()=>{'+J%'./rules.mjs'+'return h}')); tried+=1; bad+=v!=n; print(k.ljust(8),v,'the same' if v==n else 'ANOTHER ONE'); b.close()
sys.exit(1 if bad or not tried else 0)
