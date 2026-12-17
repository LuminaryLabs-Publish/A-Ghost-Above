"""Packaged game, supported import, real steering/actions. Read only observed save telemetry."""
from playwright.sync_api import sync_playwright,expect
from controls import action,reveal
import pathlib,sys,os,math,json,re,hashlib,time
html=pathlib.Path(sys.argv[1]).resolve()
out=pathlib.Path(sys.argv[3]);out.mkdir(exist_ok=True,parents=True)
old=json.loads(pathlib.Path(sys.argv[2]).read_text());R=6120000
def norm(a):
 l=math.sqrt(sum(v*v for v in a));return [x/l for x in a]
def point(x,z):
 n=norm([x,R,z]);return [n,norm([n[2]*n[0],n[2]*n[1],-1+n[2]*n[2]])]
def fstate(x,z,alt,look=0,scale=True):
 s=json.loads(json.dumps(old))
 if scale:s['planetScale']='lark/planet-1'
 s['view']='outside';s['flight'].update(status='flight',loc=point(x,z),park=None,alt=alt,look=look)
 return s
def saved(p):
 return p.evaluate("""async ()=>await new Promise((ok,fail)=>{const r=indexedDB.open('ghost-expeditions',1);
 r.onerror=()=>fail(r.error);r.onsuccess=()=>{const db=r.result,x=db.transaction('slots').objectStore('slots').getAll();x.onerror=()=>fail(x.error);x.onsuccess=()=>{const rows=x.result.flat();db.close();ok(rows.length?JSON.parse(rows.sort((a,b)=>b.at-a.at)[0].data):null);}};})""")
def pos(s): return [s['flight']['loc'][0][0]*R,s['flight']['loc'][0][2]*R]
def gate(p,condition,seconds=240):
 until=time.monotonic()+seconds;prev=None
 while time.monotonic()<until:
  p.wait_for_timeout(650);s=saved(p)
  if not s:continue
  f=s['flight']; key=(int(f['alt']//20),f['status'],round(pos(s)[1]/20))
  if key!=prev and (prev is None or abs(key[0]-prev[0])>75):print('state',f['status'],round(f['alt']),[round(q,2) for q in pos(s)],flush=True);prev=key
  if condition(s):return s
 raise AssertionError('condition not reached: '+str((s['flight'],pos(s))))
def click(p,n): action(p,n,90000).press('Enter',timeout=90000)
def hide(p):
 q=p.locator('#controls[aria-expanded=true]')
 if q.is_visible():q.click()
def snap(p,n):hide(p);p.screenshot(path=str(out/(n+'.jpg')),quality=85,timeout=60000)
def load(p,s):
 p.goto(html.as_uri())
 click(p,'Load game')
 p.locator('#contents input[type=file]').set_input_files({'name':'world-review.json','mimeType':'application/json','buffer':json.dumps(s).encode()})
 click(p,'Empty slot 1')
 p.locator('#controls').wait_for(timeout=90000)
 p.wait_for_timeout(1100)
def drag(p,dy):
 p.mouse.move(420,215);p.mouse.down();p.mouse.move(420,215+dy,steps=6);p.mouse.up()
def key_until(p,k,pred,sec=90):
 hide(p);p.keyboard.down(k)
 try:return gate(p,pred,sec)
 finally:p.keyboard.up(k)
def brake(p):
 p.keyboard.down('x');p.wait_for_timeout(570);p.keyboard.up('x')
print('SOURCE',hashlib.sha256(html.read_bytes()).hexdigest(),flush=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['BROWSER_PATH'],args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 c=b.new_context(viewport={'width':650,'height':420});p=c.new_page();p.set_default_timeout(120000);errors=[]
 p.on('pageerror',lambda e:(errors.append(str(e)),print('PAGE ERROR',e,flush=True)))
 p.on('console',lambda e:(errors.append(e.text),print('CONSOLE ERROR',e.text,flush=True)) if e.type=='error' else None)
 mode=os.getenv('PROOF','route')
 if mode=='legacy':
  load(p,old);assert saved(p).get('planetScale') is None
  expect(p.locator('#use')).to_contain_text('Haul up the wet sail',timeout=60000)
  snap(p,'legacy-bank');assert not errors,errors
  print('PASS legacy bank and skiff action preserved',flush=True)
 elif mode=='landing':
  load(p,fstate(52,-12,14));click(p,'Land here')
  print('Land control invoked:',p.locator('#note').text_content(timeout=8000),flush=True)
  park=gate(p,lambda s:s['flight']['status']=='parked',90)
  assert math.dist(pos(park),[52,-12])<.25
  print('Landing verified at',pos(park),flush=True)
  click(p,'Menu');click(p,'Save and return to main menu');action(p,'Continue',90000).wait_for(timeout=90000);p.reload();click(p,'Continue')
  res=gate(p,lambda t:t['flight']['status']=='parked',90)
  assert math.dist(pos(res),pos(park))<.25 and res['planetScale']=='lark/planet-1'
  snap(p,'landing-reload');assert not errors,errors
  print('PASS authored Threadwater apron landing and same-position reload from imported flight checkpoint',flush=True)
 elif mode=='manual':
  load(p,fstate(52,-12,62500,-.2));start=pos(saved(p))
  high=key_until(p,'Space',lambda s:s['flight']['alt']>150000,95);brake(p)
  assert math.dist(pos(high),start)<.25
  low=key_until(p,'Control',lambda s:s['flight']['alt']<67000,95);brake(p)
  assert math.dist(pos(low),start)<.25 and not errors,errors
  print('PASS manual climb through old ceiling and return on same track',flush=True)
 elif mode=='images':
  for name,args in [('city',(48,1010,100,-.44)),('outskirts',(26,390,100,-.46)),('forest',(58,85,55,-.3)),('canopy',(52,-12,1550,-1.05)),('orbit',(52,-12,5400000,-1.54))]:
   q=b.new_context(viewport={'width':950,'height':590})
   pp=q.new_page();pp.on('pageerror',lambda e:print('ERROR',e,flush=True))
   pp.on('console',lambda e:print(e.text,flush=True) if e.type=='error' else None)
   load(pp,fstate(*args));snap(pp,name);print('CAPTURE',name,flush=True);q.close()
 else:
  # Manual flight from city airspace into Threadwater before beginning the out-and-back.
  load(p,fstate(52,945,90,0))
  snap(p,'01-quay')
  key_until(p,'w',lambda s:pos(s)[1]<470)
  brake(p);snap(p,'02-outskirts')
  # Brake off the live objective distance rather than 2-second autosave samples.
  # The authored landing marker is the safe apron (52,-12), not the water or nearby ridge.
  p.keyboard.down('w')
  try:
   p.wait_for_function(r"()=>{const m=document.querySelector('#objective').textContent.match(/ · ([0-9]+) m/);return m&&Number(m[1])<13}",timeout=90000)
   p.keyboard.down('x')
  finally:p.keyboard.up('w')
  p.wait_for_timeout(800);p.keyboard.up('x')
  s=gate(p,lambda s:math.dist(pos(s),[52,-12])<16,28)
  snap(p,'03-threadwater')
  # Move along the unchanged safe landing x, then ascend and descend without moving laterally.
  click(p,'Ascend to orbit')
  lift=gate(p,lambda s:s['flight'].get('auto')=='orbit',100)
  top=gate(p,lambda s:s['flight']['alt']>=5400000,300)
  assert math.dist(pos(top),pos(lift))<.25
  hide(p);drag(p,290);snap(p,'04-orbit')
  click(p,'Descend to surface')
  down=gate(p,lambda s:10<=s['flight']['alt']<22 and s['flight'].get('auto')=='',300)
  assert math.dist(pos(down),pos(top))<.25
  snap(p,'05-return')
  click(p,'Land here')
  park=gate(p,lambda s:s['flight']['status']=='parked',95)
  assert math.dist(pos(park),pos(top))<.25
  click(p,'Menu');click(p,'Save and return to main menu')
  p.reload();click(p,'Continue');res=gate(p,lambda t:t['flight']['status']=='parked',120)
  assert math.dist(pos(res),pos(park))<.25 and res['planetScale']=='lark/planet-1'
  snap(p,'06-reload')
  assert not errors,errors
  print('PASS single play session from city outskirts to Threadwater, orbit, return, land, reload',flush=True)
 b.close()
