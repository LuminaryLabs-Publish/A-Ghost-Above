"""Five authored aftermaths via supported save import. Staged branch evidence."""
from playwright.sync_api import sync_playwright,expect
from controls import action,reveal
import pathlib,sys,os,json,math
html=pathlib.Path(sys.argv[1]).absolute()
base=json.loads(pathlib.Path(sys.argv[2]).read_text())
d=json.loads(pathlib.Path('source/content/threadwater.nexus').read_text())['data']
out=pathlib.Path(sys.argv[3]);out.mkdir(exist_ok=True,parents=True)
def frame(x,z):
 n=[x,6600.,z];l=math.sqrt(sum(q*q for q in n));n=[q/l for q in n];f=[q*n[2]+v for q,v in zip(n,[0,0,-1])]
 l=math.sqrt(sum(q*q for q in f));return [n,[q/l for q in f]]
def fixture(law):
 s=json.loads(json.dumps(base)); s['law']=law;s['view']='outside'
 choices=[0]*29;choices[27]=law
 s['journey'].update(choices=choices,memory={d['beats'][i]['site']:d['beats'][i]['options'][a]['result'] for i,a in enumerate(choices)})
 f=s['flight']
 if law>2:f.update(status='flight',alt=12600,loc=frame(0,0));f.pop('park')
 else:
  x,z=d['beats'][[8,10,23][law]]['point'];f.update(status='foot',alt=0,loc=frame(x,z+1.2),park=frame(x+12,z+9))
 return s
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['BROWSER_PATH'],args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 for j,(label,hint,result) in enumerate(d['aftermath']):
  c=b.new_context(viewport={'width':850,'height':530})
  try:
   p=c.new_page();p.set_default_timeout(70000);p.goto(html.as_uri());action(p,'Load game').click()
   p.locator('#contents input[type=file]').set_input_files({'name':'ending-review.json','mimeType':'application/json','buffer':json.dumps(fixture(j)).encode()})
   action(p,'Empty slot 1').click()
   action(p,'Story',65000).click()
   action(p,label).click()
   expect(p.locator('#journey')).to_contain_text(result)
   action(p,'Resume exploration').click()
   reveal(p);expect(p.locator('#objective')).to_contain_text('Expedition complete')
   print('PASS aftermath',j,label,flush=True)
  finally:c.close()
 b.close()
