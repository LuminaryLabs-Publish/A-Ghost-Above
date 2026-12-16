"""Feedback-driven field pilot. Only visible player controls and HUD are exposed."""
import json, re, time, datetime, hashlib, pathlib, os, sys, math, random
from playwright.sync_api import sync_playwright
from controls import action, reveal
url='https://luminarylabs-publish.github.io/A-Ghost-Above/'
def utc():return datetime.datetime.now(datetime.timezone.utc).isoformat()
def distance(text):
    m=re.search(r'([\d.]+) (km|m)\b',text)
    return float(m[1])*(1000 if m[2]=='km' else 1) if m else None
class Pilot:
    def __init__(self,engine,path,folder):
        self.engine=engine
        self.data=pathlib.Path(path).read_bytes()
        self.sha=hashlib.sha256(self.data).hexdigest()
        self.folder=pathlib.Path(folder).resolve()
        self.folder.mkdir(parents=True,exist_ok=False)
        self.log=(self.folder/'play.jsonl').open('x')
        self.seconds=0; self.errors=[];self.frame=0;self.last=-100
        self.credit={};self.scenario="practice"
        self.emit(kind="start",build=self.sha)
        self.open()
    def emit(self,**data):
        x=dict(utc=utc(),mode=self.scenario,active=round(self.seconds,3),**data)
        print(json.dumps(x,ensure_ascii=False),file=self.log,flush=True)
        if 'reason' in x:print(x['utc'][11:19],self.scenario,round(self.seconds),x['reason'],x.get('action',''),x['outcome']['phase'],x['outcome']['objective'],x['outcome']['stats'][:65],flush=True)
    def problem(self,e):
        self.errors.append(str(e)[:500]);self.emit(kind="runtime error",message=self.errors[-1])
        print(self.errors[-1],flush=True)
    def open(self):
        self.ctx=self.engine.chromium.launch_persistent_context(str(self.folder/'browser'),executable_path=os.environ.get("BROWSER_PATH"),headless=True,viewport={'width':850,'height':555},args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
        self.p=p=self.ctx.pages[0] if self.ctx.pages else self.ctx.new_page()
        p.set_default_timeout(20000)
        p.route(url,lambda req:req.fulfill(body=self.data,content_type='text/html'))
        p.on('pageerror',self.problem)
        p.on('console',lambda m:self.problem(m.text) if m.type=='error' else None)
        p.goto(url);p.bring_to_front()
        p.get_by_role("button",name="New game",exact=True).wait_for()
    def close(self):
        self.emit(kind='end',credits=self.credit,errors=self.errors[:10]);self.ctx.close()
    def see(self):
        reveal(self.p)
        return self.p.evaluate("""() => {
          const dlg=document.querySelector('dialog[open]'), scope=dlg||document;
          const t=id=>document.getElementById(id).innerText;
          return {visible:document.visibilityState==='visible'&&document.hasFocus(),dialog:dlg?.id||'',
             phase:t('phase'),world:t('title'),stats:t('stats').split('\\n').join(' '),objective:t('objective'),
             notice:t('note'), buttons:Array.from(scope.querySelectorAll('button')).filter(b=>b.offsetWidth).map(b=>b.innerText),
             panel:dlg?.innerText.slice(0,1400)||''};
          }""")
    def shot(self,why):
        self.frame+=1;file=f'{self.frame:05d}.jpg'
        self.p.screenshot(type="jpeg",path=self.folder/file,quality=68)
        self.last=time.monotonic()
        self.emit(kind="image",image=file,label=why)
    def record(self,why,action,before,dt=0):
        after=self.see()
        self.emit(reason=why,action=action,observation=before,outcome=after,credited=round(dt,4))
        if time.monotonic()-self.last>32:self.shot(why)
        return after
    def click(self,name,why="interact"):
        b=self.see()
        action(self.p,name).click()
        self.p.wait_for_timeout(420)
        return self.record(why,name,b)
    def keys(self,keys,seconds,why,until=None):
        s=self.see();prev=s;total=0;last=time.monotonic()
        pressed=keys.split()
        for k in pressed:self.p.keyboard.down(k)
        begin=time.monotonic()
        try:
            while time.monotonic()-begin<seconds:
                self.p.wait_for_timeout(max(20,min(450,int((seconds-time.monotonic()+begin)*1000))))
                now=self.see()
                stamp=time.monotonic()
                active=all(q["visible"] and not q['dialog'] and q['phase'] not in ('LOADING','STAR CHART') for q in (prev,now))
                # Only motion confirmed by a changing HUD during foreground input.
                moved=any(prev[k]!=now[k] for k in ('phase','objective','stats'))
                if moved and active and 'Path blocked' not in now['notice']:
                    total+=min(.8,stamp-max(begin,last))
                prev=now;last=stamp
                if until and until(now):break
        finally:
            for k in pressed:self.p.keyboard.up(k)
        self.seconds+=total
        self.credit[self.scenario]=self.credit.get(self.scenario,0)+total
        return self.record(why,keys,s,total)
    def drag(self,x,y,why):
        b=self.see()
        # A pointer down outside the open drawer dismisses it without turning.
        toggle=self.p.locator('#controls[aria-expanded="true"]:visible')
        if toggle.is_visible():toggle.click()
        m=self.p.mouse;m.move(418,252);m.down()
        try:m.move(418+x,252+y,steps=4)
        finally:m.up()
        self.p.wait_for_timeout(250)
        return self.record(why,[x,y],b)
    def aim(self,info=None):
        b=info or self.see()
        m=re.search(r'(Right|Left) (\d+)°',b['objective'])
        if m:
            direction=1 if m[1]=='Right' else -1
            self.drag(direction*min(290,round(math.radians(int(m[2]))/.005)),0,"align bearing")
        return bool(m)
    def new(self,seed="Aster-17",slot=1):
        self.click("New game","choose background")
        self.p.get_by_label("Universe",exact=True).fill(seed)
        self.click("Begin expedition","confirm universe")
        self.click("Empty slot "+str(slot),"start independent expedition")
        action(self.p,"Descend to surface")
        self.p.wait_for_timeout(700);self.shot("new flight")
    def height(self):
        return distance(self.see()['stats'])
    def altitude(self,h):
        for i in range(30):
            v=self.height()
            if v is None:return False
            if abs(v-h)<max(10,h*.25):return True
            up=v<h
            k="Space" if up else "Control"
            self.keys(k,min(6,max(.15,1.12*abs(h-v)/(18+v*.72))),"climb" if up else "descend",lambda a:((distance(a['stats']) or 0)>=h*.9 if up else (distance(a['stats']) or 0)<=h*1.1))
            self.keys("x",.46,"arrest vertical motion")
            if h<=10 and (self.height() or 1)<=15:return True
        return False
    def route(self,index):
        menu=self.click("Routes","compare survey commissions")
        offered=[x for x in menu['buttons'] if x not in ('Resume',) and not x.startswith(('Campaign','Parked ship'))]
        if not offered:self.click('Resume');return False
        self.click(offered[index%len(offered)],"set course for a new settlement")
        return True
    def approach(self):
        for turn in range(65):
            s=self.see()
            dist=distance(s['objective'])
            if dist is None:
                if "Face route" in s["buttons"]:self.click("Face route");continue
                return False
            if dist<8: return True
            if self.aim(s):
                if "Face route" in s["buttons"]:self.click("Face route","trim approach")
                continue
            h=self.height()
            target=min(1000,max(37 if dist<55 else 115,dist*.18))
            if not .59*target<h<1.70*target:
                self.altitude(target)
                continue
            self.keys("w",min(8,max(.1,.75*dist/(18+.72*h)-.04)),"close on waypoint",lambda a:(distance(a["objective"]) or 0)<max(8,dist*.35) or "blocked" in a["notice"])
            self.keys("x",.39,"check terrain and braking distance")
            if 'blocked' in self.see()['notice']:self.altitude(40)
        return False
    def land(self):
        if (self.height() or 0)>50:self.altitude(35)
        for i in range(8):
            if 'Land here' in self.see()['buttons']:
                self.click("Land here","check landing clearance")
                for _ in range(20):
                    v=self.see()
                    if "Exit ship" in v['buttons']:
                        self.click("Exit ship","disembark at landing site")
                        self.shot("field");return True
                    if "Land here" in v["buttons"] and 'Stop approach' not in v['buttons']:break
                    self.p.wait_for_timeout(400)
            self.keys(["a","s","d","w"][i%4],.55+i*.2,"seek a clear landing patch")
            self.keys("x",.32,"brake")
        return False
if __name__=='__main__':
 with sync_playwright() as pw:
    a=Pilot(pw,sys.argv[1],sys.argv[2])
    try:
        a.new();a.route(0)
        assert a.approach()
        assert a.land()
        print("PASS",a.seconds)
    finally:a.close()
