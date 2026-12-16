"""Agent-directed Playwright driver. Run interactively against an isolated candidate.
python tests/player.py index.html exploration evidence/run01
Each input is one JSON line, e.g. {"why":"Follow the river", "hold":["w"], "seconds":3}
Use {"click":"New Game"}, {"fill":["Name","Aster"]}, {"drag":[0,35]},
{"key":"Escape"}, {"reload":true}, {"observe":true}, {"quit":true}.
"""
from playwright.sync_api import sync_playwright
from controls import action
import json, time, sys, os, pathlib, hashlib, datetime
path=pathlib.Path(sys.argv[1]).resolve()
mode=sys.argv[2]
minutes={"onboarding":45,"exploration":60,"progression":60,"realities":45,"recovery":30}[mode]
out=pathlib.Path(sys.argv[3]).resolve()
out.mkdir(parents=True,exist_ok=False)
raw=path.read_bytes()
identity=hashlib.sha256(raw).hexdigest()
url="https://luminarylabs-publish.github.io/A-Ghost-Above/"
events=open(out/"actions.jsonl","x",encoding="utf-8")
def emit(**data):
    line=json.dumps(dict(utc=datetime.datetime.now(datetime.timezone.utc).isoformat(),**data),ensure_ascii=False)
    print(line,flush=True)
    print(line,file=events,flush=True)
def status(p):
    return p.evaluate("""() => ({
      visible:document.visibilityState==='visible' && document.hasFocus(),
      playing: !document.querySelector('dialog[open]') &&
          !['LOADING','STAR CHART'].includes(document.querySelector('#phase')?.innerText),
      view:document.body.innerText.slice(0,2600)})""")
def drive(p,a):
    seconds=float(a.get("seconds",.12))
    if not .01<=seconds<=8: raise ValueError("Use a short intentional action")
    if "click" in a:
        visible=p.get_by_role("button",name=a["click"],exact=True)
        (visible if visible.is_visible() else action(p,a["click"])).click()
    elif "fill" in a:p.get_by_label(a["fill"][0],exact=True).fill(str(a["fill"][1]))
    elif "key" in a:p.keyboard.press(a["key"])
    elif "drag" in a:
        dx,dy=a["drag"]
        p.mouse.move(590,320)
        p.mouse.down()
        try:p.mouse.move(590+dx,320+dy,steps=15)
        finally:p.mouse.up()
    elif "hold" in a:
        if not a["hold"]:raise ValueError("No keys supplied")
        for k in a["hold"]:p.keyboard.down(k)
        try:
            credit=0
            start=time.monotonic()
            before=status(p)
            while time.monotonic()-start<seconds:
                then=time.monotonic()
                p.wait_for_timeout(min(250,max(1,int((seconds-(then-start))*1000))))
                now=status(p)
                elapsed=min(.3,time.monotonic()-then)
                if all(v["visible"] and v["playing"] for v in [before,now]): credit+=elapsed
                before=now
            return min(seconds,credit)
        finally:
            for k in reversed(a["hold"]):p.keyboard.up(k)
    elif a.get("reload"):p.reload()
    elif not a.get("observe"):raise ValueError("Unknown player action")
    return 0
with sync_playwright() as pw:
    ctx=pw.chromium.launch_persistent_context(str(out.parent/("profile-"+identity)),headless=True,
        executable_path=os.getenv("BROWSER_PATH") or None,viewport={"width":1280,"height":800},
        args=["--enable-unsafe-swiftshader","--use-angle=swiftshader"],record_video_dir=str(out))
    p=ctx.pages[0] if ctx.pages else ctx.new_page()
    p.set_default_timeout(12000)
    p.route(url,lambda route:route.fulfill(body=raw,content_type="text/html"))
    p.on("pageerror",lambda e:emit(issue=str(e)))
    p.on("console",lambda m:emit(issue=m.text[:500]) if m.type=="error" else None)
    p.goto(url)
    p.bring_to_front()
    p.get_by_role("button",name="New Game",exact=True).wait_for()
    emit(build=identity,scenario=mode,required=minutes*60,initial=status(p))
    active=0
    try:
        for i,line in enumerate(sys.stdin):
            try:
                a=json.loads(line)
                if a.get("quit"):break
                if not a.get("why") and not a.get("observe"):raise ValueError("Record the goal of each decision")
                before=status(p)
                credit=drive(p,a)
                p.wait_for_timeout(150)
                after=status(p)
                active+=credit
                image=str(i).zfill(6)+".jpg"
                p.screenshot(path=out/image,quality=68)
                emit(observation=before,decision=a,outcome=after,image=image,activeSeconds=active,interval=credit)
            except Exception as error:emit(issue=str(error),activeSeconds=active)
    finally:
        ctx.close()
        emit(build=identity,activeSeconds=active,required=minutes*60,review="Manual review required. Discount repeated or ineffective input.")
        events.close()
