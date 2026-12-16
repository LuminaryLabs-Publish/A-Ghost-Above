from playwright.sync_api import sync_playwright
from controls import action as button, reveal
import os,sys,time,pathlib,re,json,hashlib,math,traceback
root=pathlib.Path(sys.argv[2])
root.mkdir(exist_ok=True,parents=True)
data=pathlib.Path(sys.argv[1]).read_bytes()
print('SOURCE',hashlib.sha256(data).hexdigest(),flush=True)
url="https://luminarylabs-publish.github.io/A-Ghost-Above/"
errors=[]
active=0
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('BROWSER_PATH','/tmp/chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':1024,'height':680})
 p.route(url,lambda r:r.fulfill(body=data,content_type='text/html'))
 p.on('pageerror',lambda e:(print('ERROR',e),errors.append(str(e))))
 p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 p.set_default_timeout(45000)
 def snap(n):p.screenshot(type="jpeg",path=str(root/(n+'.jpg')),quality=79)
 def wait(n):return button(p,n,45000)
 def action(n):
  global active
  target=wait(n)
  t=time.monotonic()
  target.click()
  active+=min(time.monotonic()-t,1)
  print(round(active,1),n,flush=True)
 def objective():
  reveal(p)
  return p.locator('#objective:visible').inner_text()
 def approach():
  global active
  for i in range(55):
   line=objective()
   d=float(re.findall(r'([0-9.]+) m',line)[-1])
   if d<5.5:return
   action("Face landmark")
   key=('a' if i%2 else 'd') if i%5==4 else 'w'
   p.keyboard.down(key)
   t=time.monotonic()
   try:p.wait_for_timeout(740 if key!='w' else min(3400,145*d))
   finally:p.keyboard.up(key)
   held=time.monotonic()-t
   p.wait_for_timeout(160)
   current=objective()
   if line!=current:active+=held
   print(current)
  raise RuntimeError('No path')
 try:
  p.goto(url);action('New journey · The Signal');action('Begin expedition');action('Empty slot 1')
  wait('Pull the yellow loop');snap('awakening')
  for a in ['Pull the yellow loop','Heat the glass','Lift out the hammer','Call for help','Guide me']:action(a)
  p.wait_for_timeout(1000);snap('scope')
  action('Story');action('Mark Threadwater');action('Resume exploration')
  action('Descend to surface');action('Land here');action('Exit ship')
  action('Change view');p.wait_for_timeout(750);snap('foot')
  for i,a in enumerate(['Dry the sail','Bring the pencil','Lift the nest to safety','Repair the wheel','Tie the lace to the handle','Hold the crossing ring','Fit the hinges']):
   approach();action('Story');wait(a);snap('scene'+str(i));action(a);action('Resume exploration')
   p.wait_for_timeout(850)
  reveal(p)
  assert 'REALITY B' in p.locator('body').inner_text()
  action('Menu');action('Save and return to main menu');wait('Continue');p.reload();action('Continue')
  wait('Return to Rain');snap('restored');action('Return to Rain');wait('Face signal')
  p.wait_for_timeout(1000);assert 'REALITY A' in p.locator('body').inner_text()
  assert not errors,errors
  print('PASS',active)
 except:
  snap("error");print(p.locator('body').inner_text()[:1000],errors);raise
 finally:b.close()
