import test from 'node:test';
import assert from 'node:assert/strict';
import {initialHold,integrateFruit,checkHold,walkHold} from '../src/hold.js';

test('Kestrel · drifting orange and gravity contacts reproduce across display rates and saves',()=>{
  const play=fps=>{
    let hold=initialHold();
    hold.drift=[-2.2,.85,-3];
    for(let i=0;i<fps*4;i++){
      if(i===fps)hold.power=true;
      if(i===Math.round(fps*1.2))hold=JSON.parse(JSON.stringify(hold));
      integrateFruit(hold,1/fps);
      const [x,y,z]=hold.fruit;
      assert.ok(Math.abs(x)<=.77&&y>=.065&&y<=2.36&&z>=.23&&z<=6.22);
    }
    assert.equal(hold.fruit[1],.065);
    assert.deepEqual(hold.drift,[0,0,0]);
    return [hold.fruit,hold.angle];
  };
  assert.deepEqual(play(72),play(90));
});
test('Kestrel · wall contact preserves free drift until gravity, braking and powered movement',()=>{
  const h=initialHold();
  h.fruit[0]=.76;h.drift=[1,0,0];integrateFruit(h,.02);
  assert.ok(h.drift[0]<0);
  const y=h.fruit[1];
  integrateFruit(h,.3);
  assert.equal(h.fruit[1],y);
  walkHold(h,.2,0,-1,1,false);
  const before=h.eye.slice();
  walkHold(h,.2,0,0,0,false);
  assert.ok(h.eye[2]<before[2]&&h.eye[1]>before[1]);
  walkHold(h,.1,0,0,0,true);
  assert.deepEqual(h.velocity,[0,0,0]);
  h.power=true;
  for(let i=0;i<250;i++)walkHold(h,.02,1,-1,0,false);
  assert.ok(h.eye[0]===.54&&Math.abs(h.eye[1]-1.55)<1e-9&&h.eye[2]===.74);
});
test('Kestrel · malformed hold saves and broken story gates rejected without affecting old saves',()=>{
  const s={id:2713,reality:0,journey:{choices:[]}};
  const h=initialHold();
  checkHold(undefined,s);
  checkHold(h,s);
  for(const change of [{power:true},{rail:true},{complete:true},{open:true},{remainder:-1},{eye:[0,0,10]},{drift:[NaN,0,0]}]){
    assert.throws(()=>checkHold({...h,...change},s),/Invalid Kestrel/);
  }
  s.journey.choices=[0,1];
  assert.throws(()=>checkHold(h,s));
  Object.assign(h,{grabbed:true,rail:true,power:true});
  checkHold(h,s);
  s.journey.choices.push(0,0);
  Object.assign(h,{open:true,complete:true});
  checkHold(h,{...s,reality:1,id:21});
});
