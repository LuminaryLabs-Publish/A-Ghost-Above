import * as T from 'three';
import {createXRRig, sampleWebXR, sampleGamepad} from 'nexusengine/domains/xr';

// XR projections and the local head pose belong to the headset. Supply the
// same body anchor to the cockpit and planet, each in its own coordinate frame.
export function immersive(renderer,button,note) {
  const xr=renderer.xr;
  xr.enabled=true;
  xr.setReferenceSpaceType('local');
  const origin=new T.Group(), eye=new T.PerspectiveCamera(), labels=new T.Scene();
  const labelEye=new T.PerspectiveCamera(65,1,.03,8), canvas=document.createElement('canvas');
  origin.add(eye);
  canvas.width=1024;canvas.height=256;
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const plate=new T.Mesh(new T.PlaneGeometry(1,.25),new T.MeshBasicMaterial({map,transparent:true,depthTest:false}));
  labels.add(plate);
  let previous='',padHeld=false,flightKeys=[],rig=createXRRig();
  const supported=navigator.xr?.isSessionSupported?.('immersive-vr');
  supported?.then(ok=>button.hidden=!ok).catch(()=>{button.hidden=true});
  const start=document.getElementById('start-vr');
  supported?.then(ok=>start.hidden=!ok).catch(()=>{});
  start.onclick=()=>button.click();
  button.onclick=async()=>{
    let session;
    try{
      session=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['hand-tracking']});
      await xr.setSession(session);
    } catch {
      if(session)await session.end().catch(()=>{});
      note('VR unavailable. Continue on this screen.');
    }
  };
  function draw(scene,camera){
    if(!xr.isPresenting){renderer.render(scene,camera);return}
    origin.position.copy(camera.position);origin.quaternion.copy(camera.quaternion);
    origin.updateMatrixWorld(true);
    eye.near=camera.near;eye.far=camera.far;
    renderer.render(scene,eye);
  }
  function prompt(frame,label,caption,menu=false){
    if(!frame||!xr.isPresenting)return;
    const viewer=frame.getViewerPose(xr.getReferenceSpace());if(!viewer)return;
    const detail=Array.from(frame.session.inputSources).some(s=>s.gamepad?.buttons[5]?.pressed);
    if(!detail&&!menu)caption='';
    if(label)label=(label.startsWith('Release')?'':'◈  ')+label;
    if(!menu&&label&&!detail)label+='    · B ☰';
    const key=menu+'|'+label+'|'+caption;
    button.dataset.xrFocus=label.replace(/^◈  /,'');
    if(key!==previous){
      previous=key;
      const ctx=canvas.getContext('2d');
      ctx.clearRect(0,0,1024,256);
      ctx.textAlign='center';ctx.font='bold 42px sans-serif';
      if(label){
        ctx.fillStyle='#081724eb';ctx.fillRect(192,182,640,74);
        ctx.fillStyle='#ffde9a';ctx.fillText(label,512,235,610);
      }
      if(caption){
        ctx.fillStyle='#081724eb';ctx.fillRect(0,0,1024,171);
        ctx.fillStyle='#fff';ctx.font='32px sans-serif';
        const lines=caption.match(/.{1,55}(?:\s|$)/g)||[];
        lines.slice(0,4).forEach((l,i)=>ctx.fillText(l,512,37+i*40,1004));
      }
      map.needsUpdate=true;
    }
    plate.quaternion.copy(viewer.transform.orientation);
    plate.position.set(0,menu?0:-.36,-1.34).applyQuaternion(plate.quaternion).add(viewer.transform.position);
    renderer.autoClear=false;
    renderer.render(labels,labelEye);
    renderer.autoClear=true;
  }
  // Mirror the real story actions so headset input follows every authored
  // condition and save gate. The secondary button cycles available choices.
  let requireNeutral=true,cursor=0,cycled=false,lastPanel=null;
  function dialog(frame,dt,keys,panel){
    const actions=Array.from(panel.querySelectorAll('button'));
    if(!actions.length)return;
    if(lastPanel!==actions[0]){
      lastPanel=actions[0];
      cursor=actions[0].textContent==='Manifest'?actions.length-1:0;
    }
    const pads=frame?Array.from(frame.session.inputSources,x=>x.gamepad):Array.from(navigator.getGamepads?.()??[]);
    const pressed=pads.some(p=>p?.buttons[frame?4:3]?.pressed);
    if(pressed&&!cycled)cursor=(cursor+1)%actions.length;
    cycled=pressed;
    const action=actions[cursor];
    const caption=Array.from(panel.children).filter(n=>n.tagName!=='BUTTON').map(n=>n.textContent).join(' · ');
    prompt(frame,action.textContent+(actions.length>1?'  · A/X next':''),caption.slice(-192));
    controls(frame,dt,keys,{id:'dialog'},()=>action.click(),null,true);
  }
  function controls(frame,dt,keys,action,invoke,turn,dialog=false){
    for(const code of flightKeys)keys.delete(code);
    flightKeys=[];
    const pad=navigator.getGamepads?.().find(p=>p?.connected);
    if(!frame&&!pad){if(padHeld){rig.suspend();rig.resume();padHeld=false}return}
    const input=frame?sampleWebXR(frame,xr.getReferenceSpace(),{dt}):sampleGamepad(pad,{dt});
    if(!frame)padHeld=true;
    if(requireNeutral){
      if(Object.values(input.hands).some(h=>h.pressed))return;
      requireNeutral=false;
    }
    for(const h of Object.values(input.hands)){
      if(frame&&h.intent==='grab'&&!Object.keys(h.joints??{}).length)h.pressed=false;
      h.targetId=action?.id??null;h.intent='select';
    }
    const {events}=rig.update({...input,mode:'vehicle'});
    if(events.some(e=>e.type==='activate'&&e.targetId===action?.id))invoke();
    if(dialog)return;
    const axes=frame?Array.from(frame.session.inputSources).find(s=>s.handedness==='right')?.gamepad?.axes:pad.axes;
    if(axes&&axes.length>=2){
      const apply=i=>Math.abs(axes.at(i))>.18?axes.at(i)*dt*260:0;
      turn?.(apply(-2),apply(-1));
    }
    const [x,y,z]=input.move;
    if(frame)for(const source of frame.session.inputSources){
      const buttons=source.gamepad?.buttons;
      const add=code=>{if(!keys.has(code)){keys.add(code);flightKeys.push(code)}};
      if(buttons?.[3]?.pressed)add(source.handedness==='left'?'ShiftLeft':'KeyX');
      if(buttons?.[1]?.pressed)add(source.handedness==='left'?'ControlLeft':'Space');
    }
    for(const [axis,neg,pos] of [[x,'KeyA','KeyD'],[y,'ControlLeft','Space'],[z,'KeyW','KeyS']]){
      if(Math.abs(axis)<.24)continue;
      const code=axis>0?pos:neg;
      if(!keys.has(code)){flightKeys.push(code);keys.add(code)}
    }
  }
  const backdrop=new T.Scene();
  backdrop.background=new T.Color(0x08121c);
  function menu(frame,label,caption){
    renderer.render(backdrop,labelEye);
    prompt(frame,label,caption,true);
  }
  return {draw,prompt,controls,dialog,menu,reset(){requireNeutral=true;rig.reset();lastPanel=null;cycled=false;flightKeys=[];padHeld=false}};
}
