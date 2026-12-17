from playwright.sync_api import sync_playwright,expect
from controls import new_campaign,play_opening,reveal
import os,sys,pathlib,hashlib
expect.set_options(timeout=90000)
html=pathlib.Path(sys.argv[1]).resolve()
print('SOURCE',hashlib.sha256(html.read_bytes()).hexdigest(),flush=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['BROWSER_PATH'],args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':680,'height':440})
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda e:errors.append(e.text) if e.type=='error' else None)
 p.goto(html.as_uri());new_campaign(p);play_opening(p);reveal(p)
 expect(p.locator('#objective')).to_contain_text('Coastal skiff')
 assert not errors,errors
 print('PASS fresh expanded game: original opening, survey ascent, wrong aim rejected, correct scope lock and Threadwater approach',flush=True)
 b.close()
