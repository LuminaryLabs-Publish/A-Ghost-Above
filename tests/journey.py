from playwright.sync_api import sync_playwright
import os
from controls import action, reveal
import pathlib,sys,json,hashlib
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('BROWSER_PATH','/tmp/chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':800,'height':500})
 errors=[]
 p.on('pageerror',lambda e:(print('ERROR',e),errors.append(str(e))))
 p.on('console',lambda m:(print(m.text[:300]),errors.append(m.text)) if m.type=='error' else None)
 p.set_default_timeout(90000)
 path=pathlib.Path(sys.argv[1]).absolute()
 url="https://luminarylabs-publish.github.io/A-Ghost-Above/"
 data=path.read_bytes()
 print('HTML',hashlib.sha256(data).hexdigest())
 if len(sys.argv)>2:
  import subprocess
  live=subprocess.check_output(['curl','-fsSL','--retry','3',url+'?verify='+sys.argv[2]])
  assert data==live
  data=live
  print('Pages matched the verified release')
 p.route(url,lambda r:r.fulfill(body=data,content_type='text/html'))
 p.goto(url)
 pathlib.Path("evidence").mkdir(exist_ok=True)
 def snap(name):
  p.wait_for_timeout(400);print(name,p.locator('body').inner_text()[:350]);p.screenshot(type="jpeg",path='evidence/'+name+'.jpg')
 def until(name):action(p,name)
 def click(name):action(p,name).click()
 def walk_to(label):
  reveal(p)
  p.keyboard.down('w')
  try:until(label)
  finally:p.keyboard.up('w')
 click("New game");click("Begin expedition");click("Empty slot 1")
 until("Descend to surface");snap("space")
 click("Descend to surface")
 p.wait_for_timeout(3900);snap("approach")
 until("Land here");snap("hover")
 click("Land here");until("Exit ship");snap("landed")
 click("Exit ship");until("Board ship");snap("foot")
 click("Menu");click("Save and return to main menu");until("Continue");p.reload();click("Continue");until("Board ship");snap("reload")
 p.wait_for_function("document.querySelector('#phase').textContent==='ON FOOT'");click('Face signal');walk_to('Scan');snap('signal')
 click("Scan");click("Restore grove");snap("restored")
 click("Find ship");walk_to('Board ship');click("Board ship");click("Take off");until("Land here");click("Ascend to orbit");until("Star chart");until("Descend to surface");snap("orbit")
 click("Star chart");click("Next star");click("Fly to system");until("Descend to surface");snap("destination")
 p.wait_for_function("document.querySelector('#title').textContent.includes('002715')")
 click('Shift to B');until('Shift to C');snap('branch')
 click('Star chart');until('Locate');p.locator('#actions input').fill('2714');click('Locate');until('Fly to system');assert p.locator('#actions input').input_value()=='2714';click('Fly to system');until('Shift to C')
 click('Shift to C');until('Shift to A');click('Shift to A');until('Shift to B')
 click('Journal');assert 'S2713/P1/R0 · Complete' in p.locator('#entries').inner_text();click('Resume')
 assert not errors
 print('PASS')
 b.close()
