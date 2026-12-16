"""Interactive, observed player goals for field.Pilot. Supply JSON arrays on stdin.
Each decision names the destination or action and its rationale. No game hooks.
E.g. [["mode","onboarding"],["new","Aster-17",1],["click","Accept transmission"]]
"""
from field import *
from controls import action
import traceback
class Expedition(Pilot):
    def wait(self,label):
        action(self.p,label,50000)
        self.p.wait_for_timeout(450)
    def walk(self,names,face="Face objective",sprint=False):
        for turn in range(36):
            state=self.see()
            for k in names.split('|'):
                if k in state['buttons']:return k
            if face not in state['buttons']:break
            state=self.click(face,"find a path to "+names)
            d=distance(state["objective"])
            if face=="Find ship":d=distance(state['stats'])
            key="Shift w" if sprint and (d or 0)>30 else "w"
            target=lambda s:any(k in s["buttons"] for k in names.split('|')) or 'blocked' in s['notice']
            now=self.keys(key,min(8,max(.2,((d or 17)-4)/(10 if 'Shift' in key else 6))),"advance toward "+names,target)
            if target(now) and 'blocked' not in now['notice']:continue
            if 'blocked' in now['notice'] or (d and d<1000 and distance(now['objective'])==d):
                self.keys("a" if turn%6<4 else "d",.7+(turn%4)*.36,"detour around obstacle")
        raise ValueError("No clear footpath to "+names)
    def visit(self,names,face="Face objective",sprint=False):
        self.click(self.walk(names,face,sprint),"complete interaction")
    def contract(self,trade=True):
        for names in ["Meet surveyor","Survey nursery|Restore aquifer|Release pollinators|Reconnect relay|Map fault|Recover archive|Align collector","Report findings"]:
            self.visit(names,"Face route")
        if trade:self.click("Buy medkit","test local supplies")
        self.shot("survey outcome")
    def board(self):
        self.visit("Board ship","Find ship")
        self.click("Take off","depart in the recovered ship")
        self.wait("Land here")
    def restart(self):
        self.click("Menu")
        self.click("Save and return to main menu")
        self.wait("Continue");self.ctx.close();self.open()
        self.click("Continue","resume after closing browser")
        self.wait("Menu");self.p.wait_for_timeout(700)
    def overland(self,seconds,height=200,heading="Face route"):
        if heading:self.click(heading,"orient to the destination")
        left=seconds
        while left>0:
            b=self.see();h=self.height();d=distance(b["objective"])
            if h is None or (d is not None and d<max(220,height*2)):return
            if h<height*.60 or h>height*1.6:
                if not self.altitude(height):raise ValueError("unstable altitude")
            if heading and self.aim(b):self.click(heading,"adjust course")
            step=min(left,8)
            def stop(s):
                alt=distance(s['stats'])
                return alt is None or alt<height*.39 or alt>height*1.8 or 'blocked' in s['notice'] or (distance(s["objective"]) or 99999)<max(220,height*2)
            prev=self.seconds
            self.keys("w",step,"survey terrain along selected bearing",stop)
            left-=step
            if self.seconds-prev<.1:raise ValueError("no visible movement")
        self.keys("x",.55,"halt to review surroundings")
    def trek(self,seconds,direction="w",target=None):
        while seconds>0:
            step=min(8,seconds)
            s=self.see();old=self.seconds
            if s["phase"] not in ("ON FOOT","SWIMMING"):break
            a=self.keys(direction,step,"field traverse",lambda x:('blocked' in x['notice'] or x["phase"] not in ("ON FOOT","SWIMMING") or (target and target in x['buttons'])))
            if target and target in a['buttons']:break
            if 'blocked' in a['notice'] or self.seconds-old<.1:break
            seconds-=step
    def traverse(self,seconds,face,style="w",until="Board ship",radius=10):
        """Follow one chosen bearing, adapting to shoreline crossings and cover."""
        s=self.click(face,"set field bearing for "+until)
        left=seconds;stuck=0
        while left>0:
            s=self.see()
            if until in s['buttons'] or s['phase'] not in ('ON FOOT','SWIMMING'):return
            def remaining(q):
                return distance(q["stats"] if face=="Find ship" else q["objective"])
            d=remaining(s)
            if d is not None and d<radius:return
            if self.aim(s):self.click(face,"recover bearing")
            seconds=min(left,8)
            start=self.seconds
            a=self.keys(style,seconds,"follow bearing toward "+until,lambda q:until in q["buttons"] or "blocked" in q["notice"] or (remaining(q) is not None and remaining(q)<radius))
            left-=seconds
            if until in a["buttons"]:return
            if "blocked" in a["notice"] or self.seconds-start<.25 or (d and d<1000 and remaining(a)==d):
                stuck+=1
                if stuck>8:raise ValueError("Review terrain")
                self.keys("a" if stuck<5 else "d",min(4,1+stuck*.6),"go around obstruction")
                self.click(face,"realign to destination")
            else:stuck=0
    def choose(self,label,value):
        self.p.get_by_label(label,exact=True).select_option(label=value)
    def star(self,num):
        self.click("Star chart")
        self.wait("Locate")
        self.p.locator("#actions input").fill(str(num));self.click("Locate","select stellar destination")
        self.click("Fly to system","start transfer")
    def mode(self,name):self.scenario=name
    def run(self,line):
        orders=json.loads(line)
        self.emit(kind="orders",orders=orders)
        for task,*args in orders:
            if self.errors:raise RuntimeError(self.errors[0])
            if task not in 'mode click wait keys drag shot new altitude route approach land walk visit contract board restart overland trek traverse choose star'.split():raise ValueError(task)
            if task=="keys" and not 0<args[1]<=8:raise ValueError("Limit direct holds to eight seconds")
            result=getattr(self,task)(*args)
            if result is False:raise RuntimeError("Review "+task)
if __name__=="__main__":
 with sync_playwright() as pw:
    a=Expedition(pw,sys.argv[1],sys.argv[2])
    try:
        for line in sys.stdin:
            if line.strip()=="quit":break
            try:a.run(line)
            except Exception as e:
                a.emit(kind="decision needed",issue=str(e)[:400])
                traceback.print_exc()
            a.shot("decision point")
            print("READY",a.credit,a.see(),flush=True)
    finally:a.close()
