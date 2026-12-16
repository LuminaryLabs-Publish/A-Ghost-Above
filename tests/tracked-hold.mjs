import {build} from 'esbuild';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {Vector3} from 'three';
import {character} from '../src/progress.js';
import {campaign} from '../src/threadwater.js';
import {initialHold,checkHold} from '../src/hold.js';

test('Kestrel · synthetic XR frame stream, loss of grip, reach, story, gravity and hatch',async t=>{
  const source=fs.readFileSync('content/threadwater.nexus','utf8');
  const entries=JSON.parse(fs.readFileSync('../NexusEngine/package.json','utf8')).exports;
  const alias=Object.fromEntries(Object.entries(entries)
    .filter(([id,path])=>id.startsWith('./')&&typeof path==='string'&&!id.includes('*'))
    .map(([id,path])=>['nexusengine/'+id.slice(2),'../NexusEngine/'+path]));
  const {outputFiles}=await build({entryPoints:['src/awakening.js'],platform:'node',
    format:'esm',write:false,bundle:true,alias,
    define:{innerWidth:'1280',innerHeight:'720',THREADWATER_SOURCE:JSON.stringify(source)}});
  const {awakening}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
  globalThis.document={createElement:()=>({getContext:()=>({fillText(){}})})};
  t.after(()=>{delete globalThis.document});
  const story=campaign(source),s={seed:42,id:2713,reality:0,elapsed:0,profile:character(),journey:story.begin(),hold:initialHold()};
  let scene,done=false,position=[1.8,0,0],tracked=true;
  const renderer={xr:{isPresenting:true,getReferenceSpace:()=>({})},render(world){scene=world}};
  const grip={pressed:false};
  const right={handedness:'right',gripSpace:{},gamepad:{buttons:[{pressed:false},grip]}};
  const pose=([x,y,z])=>({transform:{position:{x,y,z},orientation:{x:0,y:0,z:0,w:1}}});
  const frame={session:{inputSources:[right]},getViewerPose:()=>pose([0,0,0]),getPose:()=>tracked?pose(position):null};
  const app=awakening(s,renderer,{note(){},chime(){},save(){checkHold(s.hold,s)},finish(){done=true}});
  t.after(()=>app.dispose());
  const tick=()=>{s.elapsed+=1/30;app.step(1/30,new Set(),frame)};
  tick();
  grip.pressed=true;tick();
  assert.equal(app.command().label,'Take orange','aiming away must miss');
  grip.pressed=false;tick();
  function target(id){
    const obj=scene.children.find(o=>o.name===id&&o.userData.interaction);
    const point=id==='loop'?new Vector3(-.42,1.22,3.85):id==='seat'?new Vector3(0,1.35,.16):
      obj.localToWorld(new Vector3(...obj.userData.interaction.anchors[0].position));
    position=point.sub(new Vector3(...s.hold.eye)).toArray();
  }
  target('orange');grip.pressed=true;tick();
  assert.equal(app.command().label,'Release orange');
  tracked=false;tick();
  assert.equal(app.command().id,'handrail');
  assert.deepEqual(s.hold.drift,[0,0,0]);
  app.suspend();tracked=true;grip.pressed=false;tick();
  for(let i=0;i<26&&!done;i++){
    const action=app.command();
    assert.ok(action,'expected reachable action');
    const trigger=right.gamepad.buttons[0];
    if(action.id==="handrail")position=[1.8,0,0];else target(action.id);
    const control=action.id==="handrail"?trigger:grip;
    control.pressed=true;tick();
    if(done)break;
    control.pressed=false;tick();
    await new Promise(r=>setImmediate(r));
    for(let j=0;j<200&&!app.command();j++)tick();
  }
  assert.ok(done&&s.hold.power&&s.hold.open&&s.hold.complete);
  assert.deepEqual(s.journey.choices,[0,0,0,0]);
  story.validate(s.journey);
  assert.equal(s.profile.xp,150);
});
