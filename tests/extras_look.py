"""Opens every small game, starts it with the real Play button, reaches its ending and fails on page errors.

  python3 tests/extras_look.py http://127.0.0.1:8787 [game ...]

PICS=folder keeps pictures. CDP=http://127.0.0.1:9222 uses a browser that is already open. PHONE=0 leaves the phone round out.
Each game is played twice: 1280x720 with keys and mouse, 390x780 with touch. Endings are reached with the game's own
handles for tests: recorded keys (tests/extras_tapes.py), the built-in player, or the real buttons.
"""
import os, sys, time, traceback
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.path.insert(0, str(Path(__file__).parent))
from extras_tapes import tapes

URL = (sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8787').rstrip('/') + '/'
PICS = os.environ.get('PICS')
GAMES = ['two-winters', 'four-seasons', 'nine-realms', 'garden', 'blizzard', 'first', 'foxfire', 'cloudbreak', 'racing']
ARGS = ['--use-gl=angle', '--use-angle=vulkan', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio']


class Table:
    """One game in one window."""
    def __init__(self, browser, game, phone):
        self.game, self.phone, self.bad, self.done = game, phone, [], []
        size = {'width': 390, 'height': 780} if phone else {'width': 1280, 'height': 720}
        self.ctx = browser.new_context(viewport=size, has_touch=phone, is_mobile=phone, device_scale_factor=1, reduced_motion='reduce' if game == 'garden' else 'no-preference')
        p = self.p = self.ctx.new_page(); p.set_default_timeout(90000)
        p.on('pageerror', lambda e: self.bad.append('page error: ' + str(e)[:200]))
        p.on('console', lambda m: self.bad.append('console: ' + m.text[:200]) if m.type == 'error' and 'favicon' not in m.text else None)
        p.on('request', lambda r: self.bad.append('asks outside: ' + r.url[:120]) if r.url.startswith('http') and not r.url.startswith(URL) else None)

    def open(self, more=''): self.p.goto(URL + self.game + '/' + more, wait_until='load'); self.p.wait_for_timeout(700)
    def js(self, code, *arg): return self.p.evaluate(code, *arg)
    def until(self, code, secs=60): self.p.wait_for_function(code, timeout=secs * 1000)
    def press(self, sel): (self.p.tap if self.phone else self.p.click)(sel)
    def text(self, words): self.press(f'button:visible:has-text("{words}") >> nth=0')
    def pic(self, name):
        if PICS: Path(PICS).mkdir(parents=True, exist_ok=True); self.p.screenshot(path=f'{PICS}/{self.game}_{"ph" if self.phone else "pc"}_{name}.png', timeout=60000)
    def ok(self, what, good=True):
        (self.done if good else self.bad).append(what)
        if not good: self.pic('bad')
    def way_back(self, where): self.ok('way back ' + where, self.js("[...document.querySelectorAll('a[href=\"/\"]')].some(a=>{const r=a.getBoundingClientRect(),e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.width>30&&(e===a||a.contains(e))})"))
    def fits(self, where):  # nothing to press may hang over the edge of the window
        off = self.js("[...document.querySelectorAll('button,a')].filter(e=>e.offsetParent&&getComputedStyle(e).visibility!=='hidden'&&!e.closest('.panel,.card,article,#menu,#panel,.scroll')).filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.left<-1||r.right>innerWidth+1)}).map(e=>e.textContent||e.id)")
        self.ok('fits ' + where + (' but not: ' + ', '.join(off) if off else ''), not off)


def platformer(t, title, boss):
    """Two Winters, Four Seasons, Nine Realms"""
    t.open(); t.until("window.game&&game.mode==='title'"); t.pic('1_title'); t.way_back('on the title'); t.fits('title')
    t.press('#start'); t.until("game.mode==='film'"); t.pic('2_film')
    for _ in range(12):  # skip the film with real keys or taps
        if t.js("game.mode==='play'"): break
        t.p.wait_for_timeout(700); t.p.touchscreen.tap(195, 500) if t.phone else t.p.keyboard.press('KeyX')
    t.until("game.mode==='play'&&!game.busy", 90); t.ok('started'); x = t.js('game.w.p.x')
    if t.phone:
        box = t.p.locator('.stick').bounding_box(); s = t.ctx.new_cdp_session(t.p); at = [{'x': box['x'] + 115, 'y': box['y'] + 66}]
        s.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': at}); t.p.wait_for_timeout(900); t.pic('3_play'); s.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    else: t.p.keyboard.down('ArrowRight'); t.p.wait_for_timeout(900); t.pic('3_play'); t.p.keyboard.up('ArrowRight')
    t.ok('walks', t.js('game.w.p.x') > x + 4); t.fits('while playing')
    t.press('#pause') if t.phone else t.p.keyboard.press('Escape'); t.until("game.mode==='pause'"); t.pic('4_pause'); t.ok('pause'); t.way_back('in the pause')
    was = t.js('game.save.sound'); t.text('Sound: '); t.ok('sound switch', t.js('game.save.sound') != was); t.text('Sound: '); t.text('Go on'); t.until("game.mode==='play'"); t.ok('goes on')
    # lose: spend every bit of warmth, wake up at the last nest
    t.ok('loses and wakes at the nest', t.js("()=>{window.__hold=true;const w=game.w;let n=0;while(!w.deaths&&n++<2000){w.p.inv=0;if(n%12===0)w.p.y=w.L.ph+40;game.tick()}window.__hold=false;return w.deaths===1&&w.hp>1}"))
    # rooms, played with recorded keys by the rules in the page
    room = """([id,keys])=>new Promise(async done=>{const nap=()=>new Promise(r=>setTimeout(r,40));while(game.busy||game.mode==='film')await nap();window.__hold=true;await game.go(id);while(game.busy)await nap();
      const w=game.w;game.tape(keys);for(let n=0;n<60*200&&!w.done;n++)game.tick();window.__hold=false;done(w.done)})"""
    if not t.phone:
        for i in tapes[t.game]:
            if i != boss: t.ok(f'room {i}', t.js(room, [i, tapes[t.game][i]]))
        t.p.wait_for_timeout(1200)
    t.ok('last room', t.js(room, [boss, tapes[t.game][boss]]))
    for _ in range(40):
        if t.js("game.mode==='end'"): break
        t.p.wait_for_timeout(700); t.p.touchscreen.tap(195, 600) if t.phone else t.p.keyboard.press('KeyX')
    t.until("game.mode==='end'"); t.pic('5_end'); t.ok('real ending'); t.way_back('at the end')
    t.open(); t.until("game.mode==='title'"); t.ok('progress stays', t.p.inner_text('#start') == 'Go on' and t.js('game.save.done')); t.pic('6_again')


def garden(t):
    t.open(); t.until("!document.getElementById('hello').hidden"); t.pic('1_title'); t.way_back('on the title')
    t.press('#helloGo'); t.p.wait_for_timeout(500); t.pic('2_play'); t.fits('while playing'); t.ok('started', t.js("document.getElementById('hello').hidden&&!document.getElementById('kin').hidden"))
    t.press('#kinPause'); t.p.wait_for_timeout(300); t.pic('3_pause'); t.ok('pause'); t.way_back('in the pause'); t.press('#kinMute'); t.ok('sound switch', t.p.inner_text('#kinMute') == 'Sound on'); t.press('#kinMute'); t.press('#resume')
    want = [[0, 1], [2, 0], [1, 2], [0, 2]]; seen = set()
    for n in range(260):  # the big button always does the next step
        if not t.js("document.getElementById('hello').hidden"): break
        s = t.js("({s:document.getElementById('kStatus').textContent,q:!document.getElementById('scent').hidden,n:document.getElementById('scentName').textContent,h:document.querySelectorAll('#kScaffold .on').length})")
        if s['s'] == 'Eight buildings': t.p.wait_for_timeout(500); continue
        if s['q']:
            if s['h'] == 0 and 'wrong' not in seen: seen.add('wrong'); t.press('[data-scent="2"]'); t.ok('a wrong scent lets you try again', t.js("!document.getElementById('scent').hidden"))
            for k in want[s['h']]: t.press(f'[data-scent="{k}"]'); t.p.wait_for_timeout(120)
        else: t.press('#kinGo')
        if s['h'] not in seen: seen.add(s['h']); t.pic(f'4_house{s["h"]}')
        t.p.wait_for_timeout(180)
    t.until("document.querySelector('#hello h1').textContent==='The village is finished'", 30); t.pic('5_end'); t.ok('real ending'); t.press('#helloGo')
    t.open(); t.until("!document.getElementById('hello').hidden"); t.ok('progress stays', t.p.inner_text('#helloGo') == 'Go on')
    t.press('#helloGo'); t.press('#kinPause'); t.press('#again'); t.press('#again'); t.p.wait_for_timeout(2500); t.until("!document.getElementById('hello').hidden"); t.ok('starts again', t.p.inner_text('#helloGo') == 'Play')


def blizzard(t):
    t.open(); t.until('window.__GAME__&&__GAME__.ready'); t.pic('1_title'); t.way_back('on the title'); t.fits('title')
    t.press('.main'); t.until("__GAME__.mode==='play'"); t.ok('started'); a = t.js('__GAME__.getState()')
    if t.phone:
        box = t.p.locator('#stick').bounding_box(); s = t.ctx.new_cdp_session(t.p); at = [{'x': box['x'] + 70, 'y': box['y'] + 6}]
        s.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': at}); t.p.wait_for_timeout(1000); t.pic('2_play'); s.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); t.p.tap('#bPounce')
    else: t.p.keyboard.down('KeyW'); t.p.wait_for_timeout(1000); t.pic('2_play'); t.p.keyboard.up('KeyW'); t.p.keyboard.press('Space')
    b = t.js('__GAME__.getState()'); t.ok('walks', abs(b['x'] - a['x']) + abs(b['z'] - a['z']) > 1); t.ok('pounces', b['stamina'] < 99); t.fits('while playing')
    t.press('#pause'); t.until("__GAME__.mode==='pause'"); c = t.js('__GAME__.getState().simT'); t.p.wait_for_timeout(400); t.ok('pause', c == t.js('__GAME__.getState().simT')); t.pic('3_pause'); t.way_back('in the pause')
    t.text('Sound: '); t.ok('sound switch', 'off' in t.p.inner_text('button:has-text("Sound: ")')); t.text('Sound: '); t.text('Go on')
    t.js('__GAME__.manual=true'); t.js('__GAME__.step(150)'); t.ok('loses in the cold', t.js('__GAME__.getState().end') == 'lost'); t.pic('4_lost')
    t.text('Try again'); t.ok('retry', t.js('__GAME__.mode') == 'play'); t.js('__GAME__.step(90,true)'); t.pic('5_middle'); t.js('__GAME__.step(120,true)'); t.ok('real ending', t.js('__GAME__.getState().end') == 'won'); t.pic('6_end'); t.way_back('at the end')
    t.open(); t.ok('progress stays', 'saw the morning' in t.p.inner_text('#card'))


def first(t):
    step = "import('./engine/sim.mjs').then(m=>{const w=foundry.world;let n=0;while(!w.done&&n++<60*400)w.step(m.guide(w));return w.done})"
    t.open(); t.until('window.foundry'); t.p.wait_for_timeout(1500); t.pic('1_title'); t.way_back('on the title'); t.fits('title')
    t.text('Play as Rowan')
    for k in range(5):
        t.until("document.querySelector('#card.on small')?.textContent.startsWith('Chapter %d')" % (k + 1)); t.p.wait_for_timeout(1300); t.text('Begin'); t.p.wait_for_timeout(700)
        if k == 0:
            t.ok('started'); t.pic('2_play'); t.fits('while playing'); a = t.js('foundry.world.player.dist')
            if t.phone:
                s = t.ctx.new_cdp_session(t.p); s.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': 90, 'y': 520}]}); s.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': 90, 'y': 450}]}); t.p.wait_for_timeout(1000); s.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
            else: t.p.keyboard.down('KeyW'); t.p.wait_for_timeout(1000); t.p.keyboard.up('KeyW')
            t.ok('walks', t.js('foundry.world.player.dist') > a + .5)
            t.press('#hold'); t.p.wait_for_timeout(300); t.pic('3_pause'); t.ok('pause', t.p.inner_text('#card h1') == 'Paused'); t.way_back('in the pause'); t.text('Sound: '); t.ok('sound switch', t.p.inner_text('#card button:has-text("Sound: ")') == 'Sound: on'); t.text('Go on')
        if k == 1:
            t.js("()=>{foundry.world.player.warm=.01;const w=foundry.world;w.rain=1;w.player.x=40;w.player.z=40;for(let i=0;i<600&&!w.events.some(e=>e.kind==='cold');i++)w.step({})}"); t.p.wait_for_timeout(500); t.ok('too cold, wakes at the fire', t.js('foundry.world.player.warm') > 50)
        t.ok(f'chapter {k + 1}', t.js(step)); t.p.wait_for_timeout(600); t.pic(f'4_chapter{k + 1}')
        if k < 4: t.until("document.querySelector('#card.on button')?.textContent==='Go on'", 20); t.p.wait_for_timeout(1200); t.pic(f'5_after{k + 1}'); t.text('Go on')
        if k == 2:
            t.until("document.querySelector('#card.on small')?.textContent.startsWith('Chapter 4')"); t.js("history.replaceState(null,'',location.pathname)"); t.open(); t.p.wait_for_timeout(1200); t.ok('progress stays', 'Go on: The High Shrine' in t.p.inner_text('#card')); t.pic('6_again'); t.text('Go on: ')
    t.until("document.querySelector('#card.on h1')?.textContent==='Home'"); t.p.wait_for_timeout(1000); t.pic('7_end'); t.ok('real ending'); t.way_back('at the end')


def engine(t, play, lose, win, saved):
    """Foxfire, Cloudbreak, Rattlewood Rally: first by hand, then with the player that is built in (?qa)"""
    t.open(); t.until("document.body.dataset.mode==='menu'"); t.p.wait_for_timeout(900); t.pic('1_title'); t.way_back('on the title'); t.fits('title')
    was = t.p.get_attribute('#sound', 'aria-pressed'); t.press('#sound'); t.ok('sound switch', t.p.get_attribute('#sound', 'aria-pressed') != was); t.press('#sound')
    t.press('#go'); t.until("document.body.dataset.mode==='play'"); t.ok('started'); t.p.wait_for_timeout(1200); t.pic('2_play'); t.fits('while playing'); t.p.wait_for_timeout(300)
    t.press('#pause') if t.phone else t.p.keyboard.press('KeyP'); t.until("document.body.dataset.mode==='paused'"); t.pic('3_pause'); t.ok('pause'); t.text('Go on'); t.until("document.body.dataset.mode==='play'"); t.ok('goes on')
    t.press('#pause'); t.text('Home'); t.until("document.body.dataset.mode==='menu'")
    t.open('?qa'); t.until('window.FF')
    t.js(play); t.pic('4_middle')
    if lose: t.js(lose); t.ok('loses', t.js("document.body.dataset.mode==='over'")); t.pic('5_lost'); t.press('#acts .primary'); t.ok('retry', t.js("document.body.dataset.mode==='play'"))
    t.js(win); t.ok('real ending', t.js("document.body.dataset.mode==='over'")); t.pic('6_end'); print('      ', t.p.inner_text('#head'))
    t.open(); t.p.wait_for_timeout(400); t.ok('progress stays', t.js(saved))


PLAY = {
    'two-winters': lambda t: platformer(t, 'Two Winters', '4-4'), 'four-seasons': lambda t: platformer(t, 'Four Seasons', '4-6'), 'nine-realms': lambda t: platformer(t, 'Nine Realms', 'last-1'),
    'garden': garden, 'blizzard': blizzard, 'first': first,
    'foxfire': lambda t: engine(t, "FF.start({seed:9});FF.step(24,{},10)", "FF.S.taught=true;FF.start({seed:9});FF.step(120,null,10)", "FF.start({seed:9});FF.step(70,{},10);FF.step(120,null,10)", "+document.getElementById('best').textContent.replace(',','')>0"),
    'cloudbreak': lambda t: engine(t, "FF.start({mission:'ledge',seed:15});FF.step(30,{},10)", "FF.S.knows={heli:1,glider:1,plane:1};FF.start({mission:'first',seed:8});FF.step(60,null,10)", "(()=>{['first','ledge','mail','rise','loops','narrow','hut','summit','cables','boats','stormpost','through'].forEach((m,i)=>{FF.start({mission:m,seed:i*7+8});FF.step(130,{},4)})})()", "document.getElementById('wallet').textContent!=='0 / 36'"),
    'racing': lambda t: engine(t, "FF.start({track:'orchard',m:'race',seed:5});FF.step(30,true,10)", None, "FF.start({track:'hay',m:'cup',seed:5});for(let i=0;i<4;i++){FF.step(200,true,5);if(i<3)document.querySelector('#acts .primary').click()}", "Object.keys(JSON.parse(localStorage.rattlewood).cups).length>0"),
}


def main():
    games = sys.argv[2:] or GAMES; failed = 0
    with sync_playwright() as pw:
        cdp = os.environ.get('CDP'); b = pw.chromium.connect_over_cdp(cdp) if cdp else pw.chromium.launch(args=ARGS)
        for g in games:
            for phone in ([False, True] if os.environ.get('PHONE') != '0' else [False]):
                if os.environ.get('PHONE') == 'only' and not phone: continue
                t0, t = time.time(), Table(b, g, phone)
                try: PLAY[g](t)
                except Exception as e: t.bad.append('stopped: ' + str(e).split('\n')[0][:300]); t.pic('bad') if PICS else None; os.environ.get('DEBUG') and traceback.print_exc()
                print(('BAD ' if t.bad else 'ok  ') + g, 'phone' if phone else 'desktop', f'{time.time() - t0:.0f}s', '|', ', '.join(d for d in t.done if not d.startswith('room ')), f'| {sum(d.startswith("room ") for d in t.done)} rooms' if any(d.startswith('room ') for d in t.done) else '', flush=True)
                for x in dict.fromkeys(t.bad): print('     !', x, flush=True)
                failed += bool(t.bad); t.ctx.close()
        if not cdp: b.close()
    sys.exit(1 if failed else 0)


if __name__ == '__main__': main()
