from playwright.sync_api import sync_playwright
from controls import action as button, reveal
import os,sys,time,pathlib,re,json,hashlib,math,traceback
root=pathlib.Path(sys.argv[2])
root.mkdir(exist_ok=True,parents=True)
data=pathlib.Path(sys.argv[1]).read_bytes()
print('SOURCE',hashlib.sha256(data).hexdigest(),flush=True)
direct=os.getenv("LOCAL_FILE")=="1"
cohesion=os.getenv("THREADWATER_COHESION")=="1"
url=pathlib.Path(sys.argv[1]).resolve().as_uri() if direct else "https://luminarylabs-publish.github.io/A-Ghost-Above/"
errors=[]
active=0
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('BROWSER_PATH','/tmp/chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 c=b.new_context(viewport={'width':860,'height':510})
 p=c.new_page()
 if not direct: p.route(url,lambda r:r.fulfill(body=data,content_type='text/html'))
 p.on('pageerror',lambda e:(print('ERROR',e),errors.append(str(e))))
 p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 p.set_default_timeout(45000)
 def snap(n):print('CAPTURE MARK',n,flush=True)
 def wait(n):return button(p,n,45000)
 def action(n):
  global active
  target=wait(n)
  t=time.monotonic()
  target.press('Enter',timeout=90000)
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
 def read_bearing():
  line=objective()
  match=re.search(r'(?:(Left|Right) (\d+)°|Ahead)',line)
  if not match: raise AssertionError("No bearing: "+line)
  return (int(match[2]) * (-1 if match[1]=="Left" else 1)) if match[1] else 0
 def aim_by_bearing():
  for i in range(8):
   angle=read_bearing()
   if abs(angle)<=3:return
   p.locator('#controls').click()
   pixels=max(-230,min(230,angle*math.pi/0.9))
   p.mouse.move(512,400);p.mouse.down()
   p.mouse.move(512+pixels,400,steps=7);p.mouse.up()
   p.wait_for_timeout(210)
  assert abs(read_bearing())<=3
 def sail():
  from playwright.sync_api import expect
  use=p.locator('#use')
  for step in range(35):
   line=objective()
   d=float(re.findall(r'([0-9.]+) m',line)[-1])
   if p.locator('#controls[aria-expanded="true"]').is_visible():p.locator('#controls').click()
   print("bank approach",step,d,flush=True)
   if d<6.0:
    try:
     expect(use).to_contain_text("Haul up the wet sail",timeout=2200)
     break
    except AssertionError:pass
   action("Face landmark")
   if p.locator('#controls[aria-expanded="true"]').is_visible():p.locator('#controls').click()
   key=('a' if step%2 else 'd') if step%4==3 else 'w'
   p.keyboard.down(key)
   try:p.wait_for_timeout(720 if key!='w' else int(max(450,min(2100,150*(d-2.1)))))
   finally:p.keyboard.up(key)
   p.wait_for_timeout(180)
  else: raise AssertionError("No path to the sheet")
  snap("wet-sail")
  p.keyboard.press("f")
  expect(use).to_contain_text("Read the flood marks",timeout=100000)
  snap("dry-sail")
  use.press('Enter',timeout=90000)
  reveal(p)
  expect(p.locator('#objective')).to_contain_text("Split pass",timeout=15000)
  print("PASS world skiff action: haul, dry, read; next objective Split pass",flush=True)
 try:
  from controls import new_campaign, play_opening
  p.goto(url)
  p.locator('#contents').get_by_role('button',name='New Game',exact=True).wait_for(timeout=90000)
  for label in ['New Game','Begin expedition','Empty slot 1']:
   button(p,label,90000).press('Enter',timeout=90000)
  snap('awakening')
  play_opening(p)
  snap('signal')
  if cohesion:
   assert "Coastal skiff" in objective()
   assert re.search(r"(Left|Right) \d+°|Ahead",objective())
   snap('named-flight-bearing')
  action('Descend to surface');action('Land here');action('Exit ship')
  action('Change view');p.wait_for_timeout(750);snap('foot')
  choices=['Dry the sail','Bring the pencil','Lift the nest to safety','Repair the wheel','Tie the lace to the handle','Hold the crossing ring','Fit the hinges']
  if cohesion:
   sail()
   choices=choices[1:]
  for i,a in enumerate(choices):
   approach();action('Story');wait(a);snap('scene'+str(i));action(a);action('Resume exploration')
   p.wait_for_timeout(850)
  reveal(p)
  assert 'REALITY B' in p.locator('body').inner_text()
  print('PASS continuous opening through the sail, Bell Stair and Ferry Shelter',flush=True)
  action('Menu');action('Save and return to main menu');wait('Continue');p.reload();action('Continue')
  wait('Return to Rain');snap('restored');action('Return to Rain');wait('Face signal')
  p.wait_for_timeout(1000);assert 'REALITY A' in p.locator('body').inner_text()
  assert not errors,errors
  print('PASS',active)
 except:
  if not p.is_closed():
   snap("error");print(p.locator('body').inner_text()[:1000],errors)
  raise
 finally:c.close();b.close()
