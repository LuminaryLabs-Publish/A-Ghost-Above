import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import {globe} from '../src/geo.js';
import {threadwater as t,threadwaterLock,riverX,projectLandmark} from '../src/lark-geography.js';
import {hillTram,meridianOptics} from '../src/lark/industrial.js';
import {Group} from 'three';
for(const body of [{id:2713,radius:.6,water:.48},{id:2713,radius:1.2,water:.56}]) {
  test('The bend has water under the hull and dry land at the player approach',()=>{
    const w=globe(body);
    assert.ok(w.elevation(w.site(...t.boat))<0);
    assert.ok(w.elevation(w.site(...t.bank))>1);
    assert.equal(w.safe(w.site(...t.landing)),'');
    assert.ok(Math.abs(riverX(t.sight[1])-t.sight[0])<.01);
  });
  test('For the story, a Lark hit away from Threadwater is insufficient',()=>{
    const w=globe(body),hit=(body,point)=>({body,site:w.site(...point).toArray()});
    assert.ok(threadwaterLock(hit(2713,t.sight),w));
    assert.ok(threadwaterLock(hit(2713,t.bank),w));
    assert.equal(threadwaterLock(hit(2713,[12,-12]),w),false);
    assert.equal(threadwaterLock(hit(2714,t.sight),w),false);
    assert.equal(threadwaterLock({body:2713,site:[0,.98,0]},w),false);
  });
}
test('Quay and hill preserve downstream orientation and assemble the same tram',()=>{
 for(const f of [t.quay,t.hill]){
  assert.deepEqual(projectLandmark(f,t.sight),[f.riverX,f.bendZ]);
  assert.ok(projectLandmark(f,t.ridge)[0]>f.riverX&&projectLandmark(f,t.ridge)[1]<f.bendZ);
 }
 const root=new Group(),a=hillTram(root,-19.7,1.31,19.1),b=hillTram(root,0,0,-7);
 assert.equal(a.name,b.name);
 assert.deepEqual(a.children.map(m=>[m.position.toArray(),m.material.color.getHex()]),b.children.map(m=>[m.position.toArray(),m.material.color.getHex()]));
 assert.notDeepEqual(a.position.toArray(),b.position.toArray());
 const optic=meridianOptics(root);assert.ok(optic.focus.parent.parent===optic.tube);
});
test('Recorded story progress still resolves the same bank after loading',async()=>{
 globalThis.THREADWATER_SOURCE=fs.readFileSync('content/threadwater.nexus','utf8');
 const {destinationOf,story}=await import('../src/journey.js');
 const {initial}=await import('../src/state.js');
 const {hydrate}=await import('../src/save.js');
 const {character}=await import('../src/progress.js');
 let journey=story.begin();for(const b of story.data.beats.slice(0,5))journey=(await story.act(journey,0,b.zone)).state;
 const pin={body:2713,site:[0,1,0]};
 const fresh=hydrate(JSON.stringify({...initial(),profile:character('Vale'),elapsed:0,journey,pin}));
 assert.deepEqual(fresh.pin,pin);assert.deepEqual(destinationOf(fresh.journey.choices.length).site,t.bank);
 const other=(await story.act(fresh.journey,1,'rain')).state;
 assert.equal(other.choices[5],1);assert.equal(destinationOf(other.choices.length).b.site,'Split pass');
});
