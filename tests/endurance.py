"""Four hours of input-confirmed field work. No game hooks or simulated time."""
from expedition_player import Expedition,sync_playwright,sys,os,time,json,pathlib,traceback,distance
import random, hashlib,datetime
# Recover only foreground control time from prior non-overlapping attempts on this exact build.
prior=0;last=None
digest=hashlib.sha256(pathlib.Path(sys.argv[1]).read_bytes()).hexdigest()
for previous in sys.argv[3:]:
 records=[json.loads(row) for row in (pathlib.Path(previous)/'play.jsonl').read_text().splitlines()]
 assert records[0]['build']==digest and records[0]['kind']=='start'
 assert not any(row.get('kind')=='runtime error' for row in records)
 assert last is None or records[0]['utc']>last
 last=records[-1]['utc']
 total=sum(row.get('credited',0) for row in records)
 assert abs(records[-1]['active']-total)<.5
 assert total<=(datetime.datetime.fromisoformat(last)-datetime.datetime.fromisoformat(records[0]['utc'])).total_seconds()
 prior+=min(total,records[-1]['active'])
print('Earlier active seconds',prior,'same build',digest,sys.argv[3:])
rng=random.Random(13611+int(prior))
target=4*3600-prior+1
assert target>0
with sync_playwright() as pw:
 a=Expedition(pw,sys.argv[1],sys.argv[2])
 a.p.set_default_timeout(50000)
 def resume():
  # Story and HUD update in separate frames. Wait for the displayed destination.
  panel=a.see()['panel']
  location=next((line.split(' / ')[0] for line in panel.splitlines() if ' / ' in line and 'KESTREL' not in line),None)
  a.click('Resume exploration')
  a.wait('Story')
  if location and 'End of the first voyage' not in panel:
   for _ in range(80):
    if location in a.see()['objective']:break
    a.p.wait_for_timeout(200)
   else:raise RuntimeError('Missing objective '+location+' '+str(a.see()))
 def has(name):return name in a.see()['buttons']
 def assess():
  if a.errors:raise RuntimeError(a.errors)
  if a.seconds>=target:raise StopIteration
 def press(k,t,desc,stop=None):
  assess()
  return a.keys(k,t,desc,stop)
 def leg(mode,budget,keys,why):
  a.mode(mode)
  start=a.seconds
  stale=0
  while a.seconds-start<budget:
   before=a.seconds
   result=press(rng.choice(keys),rng.uniform(3,7.9),why,lambda x:'blocked' in x['notice'].lower())
   if result['dialog']:raise RuntimeError('Unexpected modal')
   if mode=='Manual interstellar flight' and 'Resume' in result['buttons']:
    a.shot('swept star brake')
    a.click('Enter nearest system','inspect the star where the proximity brake engaged')
    a.wait('Free cruise')
    a.click('Survey')
    a.drag(110,-99,'take a new departure bearing')
    a.click('Free cruise')
    stale=0
    continue
   if mode in ('Surface and swimming','Retrace the landing route') and result['phase']=='LANDED':return
   if mode=='Overland flight' and stale>1:
    press('Space',3.2,'climb clear of ridge')
    a.drag(130,-25,'turn toward basin')
    stale=0
    continue
   stale=stale+1 if a.seconds-before<.15 else 0
   if stale>=5:
    a.shot('inspect obstruction')
    if result['phase'] in ('LANDED','ON FOOT','SWIMMING') and mode in ('Surface and swimming','Retrace the landing route'):return
    raise RuntimeError('No player progress '+str(result))
   if 'blocked' in result['notice'].lower() or stale:
    press('d' if rng.random()<.5 else 'a',1.75,'skirt obstruction')
    a.drag(rng.choice([-175,215]),0,'review path')
 def depart():
  if has('Take off'):pass
  elif not has('Board ship'):
   a.click('Menu');a.click('Recover to ship','exercise recovery from remote fieldwork')
  else:a.click('Board ship')
  a.wait('Take off');a.click('Take off');a.wait('Land here')
 def orbit():
  if not has('Star chart'):
   a.click('Ascend to orbit');a.wait('Star chart')
   a.wait('Descend to surface')
 def down():
  a.click('Descend to surface')
  a.wait('Land here')
  if not a.land():raise RuntimeError('No landing available')
 def check():
  a.click('Menu');a.click('Save and return to main menu');a.wait('Continue')
  a.p.reload();a.click('Continue');a.wait('Menu');a.shot('restored flight')
 try:
  a.mode('Opening and crew')
  for label in ['New journey · The Signal','Begin expedition','Empty slot 1','Pull the yellow loop','Heat the glass','Lift out the hammer','Call for help','Guide me']:
   a.click(label)
  a.wait('Story')
  a.shot('scope')
  a.click('Story');a.click('Mark Threadwater');resume()
  if prior<400:
   down()
   a.click('Change view')
   for label in ['Dry the sail','Bring the pencil','Lift the nest to safety','Repair the wheel','Tie the lace to the handle','Hold the crossing ring','Fit the hinges','Send a pump belt','Time both sluices with the wheel','Open the funeral bill','Give them privacy']:
    for attempt in range(40):
     d=distance(a.see()['objective'])
     if d is None or d<=5:break
     a.click('Face landmark')
     press('w' if attempt%6!=5 else 'd',min(6,max(.25,(d-2)/5.6)),'approach '+label,lambda x:(distance(x['objective']) or 0)<5)
    a.click('Story');a.click(label);resume()
   check();a.click('Return to Rain');a.wait('Face signal')
   depart();orbit()
   a.click('Story');a.click('Invite Iona to witness');a.click('Manifest')
   for label in ['Sign the weather book','Community nursery','Keep a private mark','Use lamp heat','Caravan workshop','Leave a silence','Roadside rescue locker']:a.click(label)
   a.click('Return');resume()
  for i in range(int(prior//380),int(prior//380)+99):
   assess()
   a.mode('Stellar route '+str(i))
   if i%3==0:check()
   a.click('CosmoScope');a.click('Pull out');a.click('Pull out')
   a.drag(154,128,'sweep sky for a bearing')
   a.click('Pin sighting');a.click('Lower scope')
   a.click('Free cruise')
   leg('Manual interstellar flight',105,['w','w a','w d','w Shift','w Space','w Control'],'steer through star field')
   a.click('Cancel route');a.click('Close chart')
   a.star((2715+i*7919)%100000+1)
   a.wait('Descend to surface');a.click('Survey')
   a.click('Shift to '+{'Shift to A':'A','Shift to B':'B','Shift to C':'C'}[next(v for v in a.see()['buttons'] if v.startswith('Shift to '))])
   a.wait('Descend to surface')
   down()
   a.click('Survey');a.click('Change view')
   leg('Surface and swimming',115,['Shift w','w','w a','w d','Shift w d'],'explore beyond the landing zone')
   if not has('Take off'):a.click('Survey');a.click('Find ship')
   if not has('Take off'):leg('Retrace the landing route',55,['w','w','Shift w'],'walk back along ship bearing')
   depart()
   press('Space',3,'gain terrain clearance')
   a.click('Change view')
   leg('Overland flight',105,['w','d','a','w d','w a','w Shift'],'test approach and surface streaming')
   orbit()
 except StopIteration:
  assert a.seconds>=target and not a.errors
  print('PASS',a.seconds,a.credit)
 except Exception:
  a.shot('failure');print(a.see());traceback.print_exc();raise
 finally:a.close()
