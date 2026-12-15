"""Pilot an expedition using only visible controls. Exercise the ending and level up."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,time,sys,re,hashlib
data=Path(sys.argv[1]).read_bytes()
out=Path(sys.argv[2])
out.mkdir(parents=True,exist_ok=True)
URL='https://luminarylabs-publish.github.io/A-Ghost-Above/'
def click(label):
    print(">",label,flush=True)
    p.get_by_role("button",name=label,exact=True).click()
def buttons():
    return p.locator("button:visible").all_text_contents()
def info():
    return p.locator('#stats').inner_text().replace('\n',' ')
def walk(goal):
    for i in range(35):
        if goal in buttons():return
        click("Face objective" if goal!="Board ship" else "Find ship")
        p.keyboard.down('w')
        try:
            for j in range(16):
                p.wait_for_timeout(160)
                if goal in buttons():return
                if 'blocked' in p.locator('#note').inner_text():break
        finally:p.keyboard.up("w")
        print(p.locator("#objective").inner_text(),info())
        if 'blocked' in p.locator('#note').inner_text():
            k='a' if i%4!=3 else 'd'
            p.keyboard.down(k);p.wait_for_timeout(850);p.keyboard.up(k)
    raise AssertionError("No progress toward "+goal)
def snap(name):
    p.wait_for_timeout(450)
    print(name,info(),p.locator('#objective').inner_text(),flush=True)
    p.screenshot(path=out/(name+'.jpg'))
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get('BROWSER_PATH'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    p=b.new_page(viewport={'width':900,'height':600})
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text[:140]) if m.type=='error' else None)
    p.set_default_timeout(30000)
    p.route(URL,lambda r:r.fulfill(body=data,content_type='text/html'))
    p.goto(URL)
    print("Build",hashlib.sha256(data).hexdigest())
    p.get_by_role("button",name="New game").wait_for()
    snap("title")
    click("New game");click("Begin expedition");click("Empty slot 1")
    click("Accept transmission");snap("start")
    p.keyboard.down("Control")
    try:
        p.get_by_role("button",name="Land here").wait_for(timeout=95000)
        while ' km AGL' in info() or float(re.search(r'([0-9.]+) m AGL',info())[1])>8:p.wait_for_timeout(130)
    finally:p.keyboard.up("Control")
    snap("descent");click("Land here");click("Exit ship")
    for i,goal in enumerate(["Decode beacon","Speak to the keeper","Identify declining species","Follow migration trail","Offer peace","Collect living sample","Restore the grove"]):
        walk(goal);click(goal);snap("stage"+str(i))
        if i==2:
            click("Menu");click("Save and return to main menu")
            p.get_by_role("button",name="Continue",exact=True).wait_for()
            p.reload();click("Continue");p.get_by_role("button",name="Face objective",exact=True).wait_for();p.wait_for_timeout(800)
            assert '350 / 1000' in info()
    p.wait_for_timeout(500)
    assert "Lv 2" in info()
    click("Menu");click("Character & inventory");click("Piloting 0");click("Trail boots × 1");snap("skills");click("Resume")
    walk("Board ship");click("Board ship");click("Take off")
    p.get_by_role("button",name="Land here").wait_for();snap("return")
    assert not errors,errors[:4]
    print("PASS")
    b.close()
