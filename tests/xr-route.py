from playwright.sync_api import sync_playwright
from pathlib import Path
import os,sys,hashlib
live=len(sys.argv)>1
with sync_playwright() as pw:
 b=pw.chromium.launch(proxy={'server':os.environ['HTTPS_PROXY']} if live and os.environ.get('HTTPS_PROXY') else None,executable_path=os.getenv('BROWSER_PATH'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(ignore_https_errors=True,viewport={'width':680,'height':440})
 errors=[]
 p.on('pageerror',lambda e:(errors.append(str(e)),print('ERROR',e)))
 p.add_init_script(path=os.environ['XR_EMULATOR'])
 url='https://luminarylabs-publish.github.io/A-Ghost-Above/'
 if not live:p.route(url,lambda r:r.fulfill(path='index.html'))
 data=p.goto(url).body()
 print(hashlib.sha256(data).hexdigest())
 assert data==Path('index.html').read_bytes()
 p.set_default_timeout(90000)
 p.locator('#start-vr').click()
 p.wait_for_function('ticks>=10 && eyes.join()==="left,right"')
 focus="document.getElementById('enter-vr').dataset.xrFocus"
 def label():return p.evaluate(focus)
 def wait(n=3):p.wait_for_function('t=>ticks>=t',arg=p.evaluate('ticks')+n)
 def press(k='trigger'):
  for v in [1,0]:
   p.evaluate('([k,v])=>device.controllers.right.updateButtonValue(k,v)',[k,v])
   wait()
 def choose(name):
  for i in range(28):
   if label().startswith(name):
    print('use',label());press();wait(3);return
   press('a-button')
  raise Exception((name,label()))
 def stick(y,n):
  p.evaluate("y=>device.controllers.left.updateAxes('thumbstick',0,y)",y);wait(n)
  p.evaluate("device.controllers.left.updateAxes('thumbstick',0,0)");wait()
 try:
  for angle in [1.55,3.14,0]:
   p.evaluate('a=>device.quaternion.set(0,Math.sin(a/2),0,Math.cos(a/2))',angle)
   wait(3)
   assert label().startswith('Awakening')
  print('Head turn and menu focus passed')
  for name in ['Awakening','Begin expedition','Empty slot 1']:choose(name)
  for i in range(22):
   p.wait_for_function("!!"+focus)
   msg=label();print(msg)
   if 'Orra' in msg:break
   press();wait(4)
  assert 'Orra' in msg
  press();wait(5)
  choose('Mark Threadwater');choose('Resume exploration')
  print('flight',label())
  stick(-.65,6)
  speed=p.locator('#stats').text_content()
  print('manual',speed)
  import re
  assert int(re.search(r'(\d+) m/s',speed)[1])>0
  press('b-button');choose('Descend to surface')
  p.wait_for_function("()=>"+focus+"?.includes('Land here')",timeout=180000)
  press()
  p.wait_for_function("()=>"+focus+"?.includes('Exit ship')",timeout=180000)
  print('landed');press();wait()
  print('foot',label())
  assert 'Board ship' in p.locator('#actions').text_content()
  p.evaluate("device.controllers.left.updateAxes('thumbstick',0,-1)")
  p.wait_for_function("!document.getElementById('actions').textContent.includes('Board ship')")
  stick(0,3)
  print('outside boarding range')
  print('walk',p.locator('#stats').text_content())
  press('b-button');choose('Find ship')
  p.evaluate("device.controllers.left.updateAxes('thumbstick',0,-1)")
  p.wait_for_function("document.getElementById('actions').textContent.includes('Board ship')")
  stick(0,3)
  press('b-button');choose('Board ship')
  assert 'Take off' in p.locator('#actions').text_content()
  press('b-button');choose('Menu')
  choose('Save and return to main menu')
  p.wait_for_function("()=>"+focus+"==='Continue'")
  choose('Continue')
  p.wait_for_function("document.getElementById('actions').textContent.includes('Take off')")
  press('b-button');choose('Take off')
  assert not errors, errors
  p.wait_for_function("document.getElementById('actions').textContent.includes('Land here')")
  print('PASS',p.evaluate('[eyes,ticks]'))
 except:
  print(label(),p.locator('body').inner_text()[:340],errors)
  raise
 finally:b.close()
