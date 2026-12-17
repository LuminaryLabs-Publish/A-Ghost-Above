import * as T from 'three';
import {createXRRig,sampleDesktop,sampleGamepad,sampleWebXR} from 'nexusengine/domains/xr';
import {integrateFruit,walkHold} from './hold.js';
import {holdView} from './hold-view.js';
import {story} from './journey.js';
import {award} from './progress.js';

const {clamp}=T.MathUtils;
const vector=xyz=>new T.Vector3().fromArray(xyz);
const hands=['left','right'];

// The hold is the first four Threadwater decisions embodied in ship space.
// Only the existing campaign producer commits choices, memory and consequences.
export function awakening(s,renderer,{save,finish,note,chime}) {
  const a=s.hold, view=holdView(s.seed), {eye,scene}=view;
  view.update(a,s.elapsed,0); // Place saved fixtures before the first interaction query.
  const rig=createXRRig({locomotion:{mode:a.power?'grounded':'zero-gravity'}});
  const rotation=new T.Quaternion(), tracking=new T.Vector3(), vrEye=new T.PerspectiveCamera(70,1,.024,24);
  const origin=new T.Group();origin.add(vrEye);scene.add(origin);
  let side=null,selection=0,changing=false,approach=null,retired=false,down=false,cycle=false;
  const assisted=new Set();
  const choice=()=>s.journey.choices.length;
  const beat=()=>story.data.beats[choice()];
  function describe(){
    if(side)return ['orange','Release orange'];
    if(!a.grabbed)return ['orange','Take orange'];
    if(!a.rail)return ['handrail','Pull along rail'];
    if(choice()===2&&!a.power)return ['lever','Restore gravity'];
    if(choice()<4)return [['loop','cell','tool','button'][choice()],beat().options[selection].label];
    return a.open?['seat','Pilot seat']:['door','Open flight hatch'];
  }
  function point(id){
    if(id==='loop')return view.loop.position.clone();
    if(id==='seat')return new T.Vector3(0,1.35,.16);
    const model=view.fixtures.get(id);
    return model.localToWorld(vector(model.userData.interaction.anchors[0].position));
  }
  const choices=()=>!side&&!approach&&!changing&&describe()[0]===['loop','cell','tool','button'][choice()]&&beat().options.length>1;
  function cycleChoice(){
    if(choices())selection=(selection+1)%beat().options.length;
  }
  const narrate=()=>{
    const b=beat();
    if(choice()<4)note((choice()===3?'The Signal · ':'')+b.actor+' · '+b.line,8500);
    else note('The relay falls silent. A light blinks over the flight hatch.',4600);
  };
  async function advance(){
    const i=choice(),picked=selection;
    changing=true;
    try{
      const result=await story.act(s.journey,picked,'cabin');
      if(retired)return;
      s.journey=result.state;
      if(i===2)award(s.profile,'chapter/2',150);
      selection=0;
      chime();
      const consequence=s.journey.memory[story.data.beats[i].site];
      if(choice()<4&&i!==1)note(consequence+(choice()===3?' · The Signal · ':' · ')+beat().actor+' · '+beat().line,10500);
      else note(consequence,5400);
      await save();
    }catch(e){note(e.message);}
    finally{changing=false;}
  }
  function moveTo(p){
    approach=[0,1.49,clamp(p.z+.65,.8,6.06)];
    a.velocity.fill(0);
  }
  function near(p){
    return vector(a.eye).distanceTo(p)<1.27;
  }
  function release(velocity=[0,0,0]){
    a.grabbed=true; side=null;
    a.drift=velocity.map(v=>clamp(v,-3,3));
  }
  function interact(event,state){
    if(changing||retired||approach)return;
    const {targetId:id,type,interactorId:key}=event;
    if(side===key&&id==='orange'){
      if(type==='release')release(state.hands[key].velocity);
      if(type==='cancel')release();
      return;
    }
    if(id!==describe()[0]||!['activate','grab'].includes(type))return;
    const p=point(id);
    if(!near(p)){moveTo(p);return}
    if(id==='orange'){side=key;return}
    chime();
    if(id==='handrail'){
      a.rail=true;
      moveTo(view.loop.position);
    } else if(id==='lever'){
      a.power=true;
      narrate();
    } else if(id==='door'){
      a.open=true;
    } else if(id==='seat'){
      a.complete=true;
      finish();
      return;
    } else {advance();return}
    save();
  }
  const command=()=>{
    if(approach||changing)return null;
    const [id,label]=describe();
    return {id,label:side||near(point(id))?label:'Approach '+id,run:()=>activate(id)};
  };
  function track(sample){
    const result=rig.update({...sample,mode:a.power?'grounded':'zero-gravity',teleport:a.eye,move:[0,0,0]});
    for(const event of result.events)interact(event,result.state);
    return result.state;
  }
  // Non-tracked inputs latch the fruit until the second tap. Both edges go
  // through the same ownership reducer as a tracked grip.
  function activate(id){
    if(retired||changing||approach||renderer.xr.isPresenting)return;
    const hand=rig.hands.right;
    const position=hand?.position??a.eye;
    const input=pressed=>track(sampleDesktop({targetId:id,point:position,grab:pressed&&id==='orange',use:pressed}));
    if(!side)input(true);
    if(!side||side&&hand?.heldTargetId)input(false);
  }
  function glance(dx,dy){
    a.heading-=dx*.005;
    a.pitch=clamp(a.pitch-dy*.005,-1.32,1.32);
  }
  function step(dt,keys,frame){
    const key=k=>Number(keys.has(k));
    const pad=navigator.getGamepads?.()?.find(p=>p?.connected);
    const xr=frame&&renderer.xr.isPresenting;
    const input=xr?sampleWebXR(frame,renderer.xr.getReferenceSpace(),{dt}):
      pad?sampleGamepad(pad,{dt}):sampleDesktop({keys,dt});
    if(!xr){
      const pressed=!!pad&&(pad.buttons[2]?.pressed||pad.buttons[7]?.pressed);
      if(pressed&&!down)command()?.run();
      down=pressed;
      const toggle=!!pad?.buttons[3]?.pressed;
      if(toggle&&!cycle)cycleChoice();
      cycle=toggle;
      if(pad)glance(...[2,3].map(i=>Math.abs(pad.axes[i])>.14?pad.axes[i]*dt*265:0));
      if(retired)return;
    }
    if(approach){
      const p=vector(a.eye),delta=vector(approach).sub(p);
      p.addScaledVector(delta,Math.min(1,dt*1.34/Math.max(delta.length(),.0001)));
      a.eye=p.toArray();
      if(delta.length()<.035){
        a.eye=approach;approach=null;
        if(!a.power&&choice()===0)narrate();
      }
    }else{
      if(!xr)a.heading+=(key('ArrowLeft')-key('ArrowRight'))*dt*1.6;
      walkHold(a,dt,input.move[0],input.move[2],input.move[1],key('KeyX'));
    }
    rotation.setFromEuler(new T.Euler(xr?0:a.pitch,xr?0:a.heading,0,'YXZ'));
    view.cue.visible=false;
    if(xr){
      origin.position.fromArray(a.eye);
      const id=describe()[0],p=point(id);
      for(const name of hands){
        const h=input.hands[name];
        if(!h.tracked){assisted.delete(name);continue}
        // Keep a trigger selection through the release frame even if aim drifts.
        if(h.pressed&&h.intent==='select')assisted.add(name);
        const usePrompt=assisted.has(name);
        if(!h.pressed)assisted.delete(name);
        h.position=vector(h.position).add(origin.position).toArray();
        const direct=vector(h.position).distanceTo(p)<.24;
        const ray=h.ray??h;
        const dir=new T.Vector3(0,0,-1).applyQuaternion(new T.Quaternion().fromArray(ray.rotation));
        const sight=vector(ray.position);
        if(h.ray)sight.add(origin.position);
        const aligned=new T.Ray(sight,dir).distanceToPoint(p)<Math.max(.2,sight.distanceTo(p)*.105);
        h.targetId=usePrompt||direct||aligned||side===name?id:null;
        h.intent=id==='orange'?'grab':'select';
        h.method=direct?'direct':'ray';
        if(!side&&!approach&&h.targetId){
          view.cue.visible=true;
          view.cue.position.copy(p).lerp(sight,.12);
          view.cue.lookAt(origin.position);
        }
      }
      if(input.head.tracked)input.head.position=vector(input.head.position).add(origin.position).toArray();
      const button=Array.from(frame.session.inputSources).some(i=>i.gamepad?.buttons[4]?.pressed);
      if(button&&!cycle)cycleChoice();cycle=button;
    }else{
      input.head={position:a.eye,rotation:rotation.toArray()};
      for(const [i,name] of hands.entries()){
        const holding=side===name;
        const reach=Math.min(.18,.125*innerWidth/innerHeight);
        tracking.set(i?reach:-reach,holding?-.09:-.208,-.325).applyQuaternion(rotation).add(vector(a.eye));
        input.hands[name]={position:tracking.toArray(),rotation:rotation.toArray(),pressed:holding,
          targetId:holding?'orange':null,intent:holding?'grab':'select'};
      }
    }
    const state=track(input);
    if(retired)return;
    for(const [i,name] of hands.entries()){
      const h=state.hands[name],obj=view.hands[i];
      obj.visible=h.tracked;
      obj.position.fromArray(h.position);
      obj.quaternion.fromArray(h.rotation);
      for(let j=0;j<4;j++){
        const curl=h.curls[j+1];
        const finger=obj.children[j+3];
        finger.rotation.x=Math.PI/2-curl*1.42;
        finger.position.y=.028*curl;
        finger.position.z=-.064+.023*curl;
      }
      if(side===name){
        a.fruit=vector(h.position).add(new T.Vector3(0,.047,-.025).applyQuaternion(obj.quaternion)).toArray();
        a.fruit[0]=clamp(a.fruit[0],-.77,.77);a.fruit[1]=clamp(a.fruit[1],.065,2.36);a.fruit[2]=clamp(a.fruit[2],.23,6.22);
      }
    }
    if(!side)integrateFruit(a,dt);
    eye.position.fromArray(a.eye);eye.quaternion.copy(rotation);
    eye.aspect=innerWidth/innerHeight;eye.updateProjectionMatrix();
    view.update(a,s.elapsed,dt);
    renderer.render(scene,xr?vrEye:eye);
  }
  function suspend(){
    if(side)release();
    assisted.clear();
    rig.suspend();rig.resume();
  }
  return {step,glance,command,cycleChoice,choices,narrate,suspend,
    dispose(){retired=true;rig.dispose();view.dispose()}};
}
