"""Exercise the journal and save a walk without game-state hooks."""
from pathlib import Path
import os,sys,hashlib
from playwright.sync_api import sync_playwright,expect
from controls import action
live='live' in sys.argv
url='https://luminarylabs-publish.github.io/A-Ghost-Above/'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('BROWSER_PATH'),proxy={'server':os.environ['HTTPS_PROXY']} if live and os.getenv('HTTPS_PROXY') else None,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':800,'height':520},ignore_https_errors=bool(os.getenv('PROXY_CA_OVERRIDE')))
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.set_default_timeout(120000)
 if not live:p.route(url,lambda r:r.fulfill(path='index.html'))
 data=p.goto(url).body()
 print(hashlib.sha256(data).hexdigest())
 assert data==Path('index.html').read_bytes()
 def click(name):
  action(p,name).click()
  print(name)
 use=p.locator('#use')
 def wait(name):
  expect(use).to_be_visible(timeout=90000)
  expect(use).to_contain_text(name,timeout=90000)
 def capture(name):
  if os.getenv('LARK_CAPTURE'):p.screenshot(path=os.environ['LARK_CAPTURE']+name+'.jpg')
 expect(p.get_by_role('button',name='New Game',exact=True)).to_have_count(1,timeout=90000)
 p.wait_for_timeout(900);capture('journal')
 for label in ['Load game','Back','Settings','Apply','Credits','Back','New Game','Begin expedition','Empty slot 1']:click(label)
 wait('Pocket the orange');capture('desk');use.click()
 wait('Stand up');use.click()
 p.keyboard.down('d')
 try:wait('Catch the hill tram')
 finally:p.keyboard.up('d')
 p.keyboard.press('m')
 expect(p.locator('#quayMap')).to_be_visible()
 p.keyboard.press('m')
 expect(p.locator('#quayMap')).to_be_hidden()
 capture('quay')
 p.keyboard.press('Escape');click('Save and return to main menu')
 action(p,'Continue');p.reload();click('Continue')
 wait('Catch the hill tram');use.click()
 wait('Wind the clock');print('Resumed at tram and reached observatory')
 if live:
  from controls import finish_opening
  finish_opening(p)
  action(p,'Descend to surface')
 assert not errors,errors
 print('PASS')
 b.close()
