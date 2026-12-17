"""Real game and save importer. Preset checkpoints, not a continuous playthrough."""
from playwright.sync_api import sync_playwright,expect
from controls import action,reveal
import pathlib,os,sys,math,json
root=pathlib.Path(sys.argv[3]);root.mkdir(exist_ok=True,parents=True)
base=json.loads(pathlib.Path(sys.argv[2]).read_text())
data=json.loads(pathlib.Path('source/content/threadwater.nexus').read_text())['data']
url=pathlib.Path(sys.argv[1]).absolute().as_uri()
pump=data['beats'][13]
def point(x,z):
 n=[x,6600,z];L=math.sqrt(sum(q*q for q in n));n=[q/L for q in n]
 f=[0,0,-1];dot=-n[2];f=[v-dot*q for v,q in zip(f,n)];L=math.sqrt(sum(q*q for q in f))
 return [n,[q/L for q in f]]
def fixture(wheel=0):
 s=json.loads(json.dumps(base));s['id']=2713;s['reality']=1;s['elapsed']=45;s['flight']['body']='Aster-17/S2713/P1/R1'
 x,z=pump['point'];s['flight']['loc']=point(x,z+1.5);s['flight']['park']=point(x-35,z+15);s['flight']['look']=0
 choices=[0]*8+[wheel]+[0]*4;s['journey'].update(choices=choices,memory={data['beats'][k]['site']:data['beats'][k]['options'][i]['result'] for k,i in enumerate(choices)});s['view']='outside'
 return s
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['BROWSER_PATH'],args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 for i in [-1,0,1,2]:
  errors=[];c=b.new_context(viewport={'width':900,'height':600})
  try:
   p=c.new_page();p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(65000);p.goto(url)
   action(p,'Load game').click()
   p.locator('#contents input[type=file]').set_input_files({'name':'pump-review.json','mimeType':'application/json','buffer':json.dumps(fixture(1 if i<0 else 0)).encode()})
   action(p,'Empty slot 1').click()
   expect(p.get_by_role('button',name='Controls',exact=False).or_(p.locator('#controls')).first).to_be_attached()
   p.wait_for_timeout(1000);p.keyboard.press('j')
   q=p.locator('#journey[open]')
   expect(q).to_contain_text('Pump house',timeout=45000)
   third=q.get_by_role('button',name='Time both sluices with the wheel',exact=True)
   if i<0:
    expect(third).to_have_count(0);expect(q).to_contain_text('still broken')
    print('PASS third choice locked in unrepaired fixture',flush=True);continue
   label=pump['options'][i]['label']
   expect(third).to_be_visible()
   action(p,label).click()
   expect(q).to_contain_text(pump['options'][i]['result'])
   action(p,'Resume exploration').click()
   reveal(p);expect(p.locator('#objective')).to_contain_text('Market')
   action(p,'Menu').click();action(p,'Save and return to main menu').click()
   action(p,'Continue').wait_for();p.reload();action(p,'Continue').click()
   reveal(p);expect(p.locator('#objective')).to_contain_text('Market',timeout=45000)
   assert not errors,errors
   print('PASS',label,'and reloaded the Market objective',flush=True)
  finally:c.close()
 b.close()
