"""Candidate smoke: production build, no hooks, a labeled imported bank checkpoint."""
import pathlib,os,sys,hashlib
from playwright.sync_api import sync_playwright,expect
from controls import action,reveal
html=pathlib.Path(sys.argv[1]).absolute()
print('SOURCE',hashlib.sha256(html.read_bytes()).hexdigest(),flush=True)
out=pathlib.Path(sys.argv[3]);out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['BROWSER_PATH'],args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 for choice in ('sail','bowline'):
  c=b.new_context(viewport={'width':640,'height':420})
  try:
   p=c.new_page();p.set_default_timeout(65000);errors=[]
   p.on('pageerror',lambda e: errors.append(str(e)))
   p.on('console',lambda m: (print('CONSOLE',m.text,flush=True),errors.append(m.text)) if m.type=='error' else None)
   p.goto(html.as_uri());action(p,'Load game').click()
   p.locator('#contents input[type=file]').set_input_files(sys.argv[2]);action(p,'Empty slot 1').click()
   use=p.locator('#use')
   expect(use).to_contain_text('Haul up the wet sail',timeout=60000)
   if choice=='sail':
    use.click(timeout=100000)
    expect(use).to_contain_text('Read the flood marks',timeout=100000)
    use.click(timeout=100000)
   else:
    p.keyboard.press('j');action(p,'Secure the bowline').click();action(p,'Resume exploration').click()
   reveal(p);expect(p.locator('#objective')).to_contain_text('Split pass',timeout=40000)
   action(p,'Menu').click();action(p,'Save and return to main menu').click();action(p,'Continue').wait_for()
   p.reload();action(p,'Continue').click();reveal(p)
   expect(p.locator('#objective')).to_contain_text('Split pass',timeout=45000)
   assert not errors,errors
   print('PASS',choice,'production browser, terrain shader and reload',flush=True)
  finally:c.close()
 b.close()
