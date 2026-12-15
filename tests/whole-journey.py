"""A full campaign and the five returns. No game hooks or simulated time."""
from expedition_player import Expedition,sync_playwright,sys,os,time,json,pathlib,traceback,distance
import random
rng=random.Random(13611)
target=4*3600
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
   stale=stale+1 if a.seconds-before<.15 else 0
   if stale>=5:
    a.shot('inspect obstruction')
    if result['phase'] in ('LANDED','ON FOOT','SWIMMING') and mode in ('Surface and swimming','Retrace the landing route'):return
    raise RuntimeError('No player progress '+str(result))
   if 'blocked' in result['notice'].lower() or stale:
    press('d' if rng.random()<.5 else 'a',1.75,'skirt obstruction')
    a.drag(rng.choice([-175,215]),0,'review path')
 def depart():
  if not has('Board ship'):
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
  def interact(label):
   for step in range(36):
    state=a.see();d=distance(state['objective'])
    if d is not None and d<=5:break
    if not has('Face landmark'):raise RuntimeError(state)
    a.click('Face landmark')
    press('w' if step%6!=5 else 'a',min(5,max(.35,((d or 20)-1)/5.6)),label,lambda x:(distance(x['objective']) or 0)<5)
   a.click('Story');a.click(label);resume();a.shot(label)
  def jump(num):
   a.star(num);a.wait("Star chart")
  a.mode('Salt')
  a.click('Shift to B');a.wait('Shift to C');a.click('Shift to C');a.wait('Shift to A')
  down()
  for label in ['Take the ledger','Mark the buried well','Borrow the winter sight']:interact(label)
  depart();orbit();jump(2715);down()
  a.mode('Lighthouse')
  for label in ['Separate the bearings','Transmit the bearing','Lower the microphone']:interact(label)
  depart();orbit();jump(2714);a.click('Shift to A');a.wait('Shift to B');down()
  a.mode('Hearing')
  interact('Sign the ridge agreement');interact('Answer the warning')
  depart();orbit()
  a.click('Story');a.click('Ask who received it');resume()
  jump(2716);a.mode('Origin')
  a.click('Story');a.click('Correct the certificates');a.shot('forecast')
  for end in ['The Anchor','The Crossing','The Convergence','The Departure','The Ghost Above']:
   a.click(end);a.click('Reconsider')
  a.click('The Convergence');a.click('Commit decision');a.click('Sign the ninth square');a.shot('epilogue');resume()
  check();a.click('Story');a.shot('epilogue restored')
  assert 'End of the first voyage' in a.p.locator('#journey').inner_text()
  for ending,work in [('The Convergence','Raise a beam'),('The Anchor','Keep the rain gauge'),('The Crossing','Time the ferry'),('The Departure','Watch the window'),('The Ghost Above','Take the next watch')]:
   a.mode(ending)
   if ending!='The Convergence':
    a.click(ending);a.click('Commit decision');a.click('Sign the ninth square')
   a.click('Resume exploration')
   jump(2714)
   if ending in ['The Departure','The Ghost Above']:
    if ending=='The Departure':assert 'Descend to surface' not in a.see()['buttons']
    a.click('Story');a.click(work);resume()
   else:
    if ending=='The Anchor':assert 'Shift to B' not in a.see()['buttons']
    down();interact(work)
   check();assert 'Expedition complete' in a.see()['objective'],a.see()
   a.shot('after return '+ending)
   if ending=='The Ghost Above':break
   a.click('Menu');a.click('Save and return to main menu');a.click('Load game')
   a.click(next(k for k in a.see()['buttons'] if 'Before the decision' in k))
   a.wait('Story');a.click('Story')
  assert not a.errors,a.errors
  print('PASS',a.seconds,a.credit)
 except Exception:
  a.shot('failure');print(a.see());traceback.print_exc();raise
 finally:a.close()
