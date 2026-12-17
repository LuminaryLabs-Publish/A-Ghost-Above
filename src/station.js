import { looks } from "./visual-language.js";
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {buildModel} from '../../NexusFactory-Kits/src/kestrel/view.js';
import {openStation} from './producer.js';

const clamp=T.MathUtils.clamp, degree=T.MathUtils.degToRad;
const dynamic=new Set(['gauge-needle','flight-graphics','flight-screen','left-hand','right-hand',
  'stick-grip','throttle-grip','scope-focus','scope-drawtube','scope-eyepiece','lever-pivot','plunger','switch-pivot','dial-shaft','hatch','airlock-aperture']);

// Draw the fixed airframe as material batches. Leave moving joints and interactive
// surfaces in their own local frames, so picking and actuation stay in agreement.
function batch(root) {
  const buckets=new Map(), retire=new Set();
  root.updateMatrixWorld(true);
  const visit=(obj,frame)=>{
    if(obj.userData.action||dynamic.has(obj.name))frame=obj;
    if(obj.isMesh && frame!==obj && !obj.material.transparent){
      if(!buckets.has(frame))buckets.set(frame,new Map());
      const list=buckets.get(frame);
      if(!list.has(obj.material))list.set(obj.material,[]);
      list.get(obj.material).push(obj);
    }
    for(const child of obj.children)visit(child,frame);
  };
  visit(root,root);
  for(const [parent,byMaterial] of buckets){
    const inverse=parent.matrixWorld.clone().invert();
    for(const [material,items] of byMaterial){
      if(items.length<2)continue;
      const source=items.map(obj=>obj.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,obj.matrixWorld)));
      const merged=mergeGeometries(source);
      for(const g of source)g.dispose();
      if(!merged)continue;
      for(const obj of items){obj.removeFromParent();retire.add(obj.geometry)}
      parent.add(new T.Mesh(merged,material));
    }
  }
  root.traverse(obj=>retire.delete(obj.geometry));
  for(const geometry of retire)geometry.dispose();
}

function dispose(root){
  const resources=new Set();
  root.traverse(obj=>{
    if(obj.geometry)resources.add(obj.geometry);
    if(obj.material){resources.add(obj.material);if(obj.material.map)resources.add(obj.material.map)}
  });
  for(const resource of resources)resource.dispose();
}

function display(screen,graphics) {
  if(graphics)graphics.visible=false;
  const face=document.createElement('canvas');face.width=768;face.height=388;
  const p=face.getContext('2d'),texture=new T.CanvasTexture(face);
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  const surface=new T.Mesh(new T.PlaneGeometry(.78,.40),new T.MeshBasicMaterial({map:texture,toneMapped:false}));
  surface.position.z=.006;screen.add(surface);
  let prev='';
  return ({alt,speed,drive,hull,auto,reality,parked,roll,power})=>{
    const state=parked?'PARKED':auto==='land'?'GEAR DOWN':auto==='down'?'DESCENT':auto?'CLIMB':'MANUAL';
    const level=Math.round(alt), rate=Math.round(speed), tilt=Math.round(roll*100)/100;
    const key=[level,rate,state,tilt,reality,Math.round(drive),hull,power].join('/');
    if(key===prev)return;
    prev=key;
    p.fillStyle='#03191e';p.fillRect(0,0,768,388);
    const mint='#6ef4d4',warm='#ffbd61',white='#e5fff7';
    function text(x,y,msg,size,col=white) {
      p.fillStyle=col;p.font='bold '+size+'px monospace';p.fillText(msg,x,y);
    }
    p.lineWidth=3;p.strokeStyle='#315956';p.beginPath();p.moveTo(0,67);p.lineTo(768,67);
    p.moveTo(0,320);p.lineTo(768,320);p.stroke();
    text(26,47,'K / '+('ABC'[reality]),41,mint);text(322,47,state,40,warm);
    p.save();p.translate(157,195);
    p.strokeStyle=mint;p.lineWidth=5;p.beginPath();p.arc(0,0,103,0,Math.PI*2);p.stroke();p.clip();
    p.rotate(-tilt);p.fillStyle='#0d4a52';p.fillRect(-110,-110,220,110);
    for(let j=-3;j<=3;j++)p.fillRect(-27,j*26,54,3);
    p.fillStyle=white;p.fillRect(-105,-2,210,5);p.restore();
    p.fillStyle=warm;p.fillRect(114,192,86,9);
    text(309,114,'ALT    /    M',29,mint);text(302,193,String(level),85);
    text(309,236,'SPEED  /  M/S',29,mint);text(302,303,String(rate),74);
    text(25,366,'HULL '+Math.round(hull)+'%',37,hull<25?'#ff6754':white);
    text(386,366,'PWR '+Math.round(drive)+'%',37,drive<20?warm:mint);
    if(!power){p.fillStyle='#0007';p.fillRect(0,0,768,388)}
    texture.needsUpdate=true;
  };
}

// The ship is a second, metre-scale scene. It shares the world camera's forward
// direction without inheriting planet-scale near/far clipping or stellar fog.
export function pilotStation(renderer,source){
  const session=openStation(source), scene=new T.Scene();
  const eye=new T.PerspectiveCamera(68,1,.025,12),ray=new T.Raycaster();
  const lamp=new T.PointLight(0xffc781,1.08,3),cool=new T.PointLight(0x52bfc3,.29,2.2);
  lamp.position.set(-.39,.38,-.19);cool.position.set(.43,.22,-.33);
  const sky=new T.HemisphereLight(looks.origin.fill,0x624d40,1.14),sun=new T.DirectionalLight(looks.meridian.key,1.19);
  scene.add(lamp,cool,sky,sun);
  let lockSign, hatches=[], hatchOpen=0, lockRequested=false;
  let inspection=null, joints=[], meters=[], glass=[], polarized=false;
  let root,nodes,updateScreen,sourceKey='',receipt;
  let active=false,passenger=false,walking=null,power=true,thrust=0,steer=0,pitch=0,time=0;
  const get=id=>nodes.get(id);
  async function prepare(universe,detail){
    const key=universe+'/'+detail;
    walking=null;inspection=null;lockRequested=false;power=true;polarized=false;steer=thrust=pitch=0;
    if(sourceKey===key)return;
    const result=await session.produce({universe,detail});
    const next=buildModel(T,result.outputs.station);
    if(root){root.removeFromParent();dispose(root)}
    root=next;receipt=result.receipt;scene.add(root);
    nodes=new Map();lockSign=null;hatches=[];hatchOpen=0;joints=[];meters=[];glass=[];
    root.traverse(obj=>{
      if(obj.name&&!nodes.has(obj.name))nodes.set(obj.name,obj);
      if(obj.name==='label'&&obj.position.z>3.8&&obj.parent===root)lockSign=obj;
      if(obj.name==='hatch')hatches.push([obj,obj.position.x]);
      if(obj.name==='laminate')glass.push([obj.material,obj.material.opacity]);
      if(['switch-pivot','dial-shaft'].includes(obj.name)){
        let mount=obj;
        while(mount&&!mount.userData.action)mount=mount.parent;
        if(mount)joints.push([obj,mount.userData.action]);
      }
      if(obj.name==='gauge-reading'){
        const canvas=document.createElement('canvas');
        canvas.width=144;canvas.height=80;
        const map=new T.CanvasTexture(canvas);
        map.colorSpace=T.SRGBColorSpace;
        obj.material=obj.material.clone();obj.material.map=map;
        const ink=canvas.getContext('2d');
        ink.font='bold 74px monospace';ink.fillStyle='#fff';ink.textAlign='center';ink.textBaseline='middle';
        let previous=-1;
        meters.push(state=>{
          const v=Math.round(clamp(obj.parent.name==='energy'?state.drive:state.speed/65,0,100));
          if(v===previous)return;
          previous=v;ink.clearRect(0,0,144,80);ink.fillText(String(v).padStart(3,'0'),72,42,144);map.needsUpdate=true;
        });
      }
    });
    for(const name of ['speed','energy'])nodes.set(name+'-arm',get(name).getObjectByName('gauge-needle'));
    updateScreen=display(get('flight-screen'),get('flight-graphics'));
    // Preserve the world already rendered through the opening. The inner
    // doors are closer than this depth mask, the closed bulkhead is behind it.
    if(hatches.length!==2)throw Error('Kestrel needs two airlock panels');
    const port=new T.Mesh(new T.PlaneGeometry(1.08,1.71),
      new T.MeshBasicMaterial({colorWrite:false,depthWrite:true}));
    port.renderOrder=-10;
    port.position.set(0,-.26,3.925);port.rotation.y=Math.PI;
    port.name='airlock-aperture';port.visible=false;
    root.add(port);nodes.set(port.name,port);
    // Match the pressure-frame walls. Instruments here are local service
    // panels, isolated from the pilot's forward picking volume.
    for(const sign of [-1,1]){
      const rack=new T.Group();
      rack.rotation.y=-sign*Math.PI/2;
      rack.position.set(sign*1.286,.035,-.13);
      const housing=new T.MeshStandardMaterial({color:0x222d36,metalness:.38,roughness:.66});
      const cover=new T.Mesh(new T.BoxGeometry(.83,.412,.065),housing);
      rack.add(cover);
      const trim=new T.MeshStandardMaterial({color:0x555c61,metalness:.56,roughness:.42});
      for(let i=0;i<13;i++){
        const slat=new T.Mesh(new T.BoxGeometry(.617,.013,.051),trim);
        slat.position.set(0,-.158+i*.026,.045);slat.rotation.x=.44;rack.add(slat);
      }
      for(let i=0;i<5;i++){
        const conduit=new T.Mesh(new T.CylinderGeometry(.014,.014,.93,10),trim);
        conduit.rotation.z=Math.PI/2;conduit.position.set(0,.237+i*.045,.025);
        rack.add(conduit);
      }
      for(const side of [-1,1]){
        const tie=new T.Mesh(new T.BoxGeometry(.05,.245,.07),trim);
        tie.position.set(side*.265,.33,.022);rack.add(tie);
      }
      rack.traverse(o=>delete o.userData.action);
      root.add(rack);
    }
    const finishes=new Set();
    root.traverse(o=>{
      const m=o.material;
      if(!m?.isMeshStandardMaterial||!m.map||finishes.has(m))return;
      finishes.add(m);
      m.bumpMap=m.map;m.bumpScale=.0015;
      m.emissiveIntensity=Math.min(m.emissiveIntensity,.018);
    });
    batch(root);sourceKey=key;
  }

  const prop=new T.Group();
  scene.add(prop);
  const orange=new T.Mesh(new T.SphereGeometry(.105,44,24),new T.MeshStandardMaterial({roughness:.8,color:0xff862a}));
  prop.add(orange);
  for(let i=0;i<4;i++){
    const seam=new T.Mesh(new T.TorusGeometry(.105,.0024,6,48),new T.MeshStandardMaterial({color:0x210f0a}));
    seam.rotation.y=Math.PI*i/4;prop.add(seam);
  }
  const leaf=new T.Mesh(new T.SphereGeometry(.023,10,8),new T.MeshStandardMaterial({color:0x617641}));
  leaf.position.set(.018,.1,0);leaf.scale.set(1.5,.36,.8);leaf.rotation.z=-.38;prop.add(leaf);

  const aim=new T.Vector3(),direction=new T.Vector3();
  function visual(t){
    prop.position.set(-.18,.256+.034*Math.sin(t*1.73),2.094);
    prop.rotation.set(.23,t*.31,.55);
  }
  const walkSpeed=1.52;
  function walk(dt,keys) {
    const held=k=>Number(keys.has(k)),p=walking;
    if(!p)return;
    p.yaw+=(held('ArrowLeft')-held('ArrowRight'))*dt*1.7;
    const forward=held('KeyW')+held('ArrowUp')-held('KeyS')-held('ArrowDown');
    const right=held('KeyD')-held('KeyA');
    const amount=dt*walkSpeed/Math.max(1,Math.hypot(forward,right));
    p.z=clamp(p.z-amount*(forward*Math.cos(p.yaw)+right*Math.sin(p.yaw)),.67,3.58);
    p.x=clamp(p.x+amount*(right*Math.cos(p.yaw)-forward*Math.sin(p.yaw)),-.364,.364);
    p.stride+=Math.abs(amount)*(Math.abs(forward)+Math.abs(right))*5;
  }

  function update({inside,cabin,scope,foot,keys,state,dt,light,worldCamera,solar}) {
    active=!scope&&!foot&&(inside||cabin||!!walking);
    if(!active||!root)return;
    passenger=!!cabin;
    time=state.elapsed;
    const seated=!walking&&!passenger&&inspection===null;
    for(const name of ['left-hand','right-hand'])get(name).visible=seated;
    prop.visible=passenger;
    if(passenger)visual(time);
    eye.aspect=innerWidth/innerHeight;
    const ratio=eye.aspect;
    eye.fov=passenger||walking?79:clamp(2*Math.atan(.857/ratio)*180/Math.PI,68,109);
    eye.near=inspection!==null?.213:.025;
    eye.position.set(0,0,ratio<.8?.13:0);
    eye.rotation.set(0,0,0);
    if(passenger){
      eye.position.set(0,.287,2.898);
      eye.lookAt(-.042,.218,1.63);
    } else if(walking){
      eye.position.set(walking.x,.413+.01*Math.sin(walking.stride),walking.z);
      eye.rotation.set(walking.pitch,walking.yaw,0,'YXZ');
    }
    if(inspection!==null){
      const side=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
      inspection=clamp(inspection+side*dt*.82,-.613,.613);
      eye.fov=clamp(2*Math.atan(.4/ratio)*180/Math.PI,49,85);
      // Lean in and turn towards the outer switches. Translating the head
      // all the way to the edge would put it behind the side console.
      eye.position.set(inspection*.72,-.268,-.46);
      eye.lookAt(inspection,-.355,-.934);
    }
    eye.updateProjectionMatrix();
    const ease=1-Math.exp(-10*dt);
    if(!walking || !state.parked || walking.z<2.62)lockRequested=false;
    hatchOpen=clamp(hatchOpen+(lockRequested?1:-1)*dt*1.55,0,1);
    const slide=hatchOpen*hatchOpen*(3-2*hatchOpen);
    for(const [panel,datum] of hatches)panel.position.x=datum+Math.sign(datum)*.54*slide;
    get('airlock-aperture').visible=hatchOpen>.01;
    if(lockSign)lockSign.visible=hatchOpen<=.01;

    thrust+=((keys.has('KeyW')?1:state.auto ? .58:clamp(state.speed/5000,0,.76))-thrust)*ease;
    steer+=(Number(keys.has('KeyD'))-Number(keys.has('KeyA'))-steer)*ease;
    pitch+=(Number(keys.has('Space'))-Number(keys.has('ControlLeft'))-pitch)*ease;
    const grip=get('stick-grip'),l=get('left-hand'),r=get('right-hand');
    grip.rotation.set(.365*pitch,0,-.26*steer);
    aim.set(0,.109,0).applyEuler(grip.rotation).add(grip.position).add(get('stick').position);
    r.position.copy(aim);
    const carriage=get('throttle-grip');
    carriage.position.z=.07-.14*thrust;
    l.position.copy(get('throttle').position);l.position.z+=carriage.position.z;l.position.y+=.225;
    get('energy-arm').rotation.z=(.5-clamp(state.drive/100,0,1))*Math.PI*1.5;
    get('speed-arm').rotation.z=(.5-clamp(state.speed/6500,0,1))*Math.PI*1.5;
    get('lever-pivot').rotation.x+=((state.parked||state.auto==='land'?-.52:.52)-get('lever-pivot').rotation.x)*ease;
    for(const [mat,normal] of glass)mat.opacity=polarized?.4:normal;
    for(const meter of meters)meter(state);
    for(const [joint,action] of joints){
      if(action==='power')joint.rotation.z+=((power?-.72:1.5)-joint.rotation.z)*ease;
      else {
        const on=action==='gear'?(state.parked||state.auto==='land'):!!state.auto;
        joint.rotation.x+=((on?-.39:.39)-joint.rotation.x)*ease;
      }
    }
    lamp.intensity=(power?.94:.14)*(passenger||walking?1.46:1);
    lamp.position.z=passenger?1.97:walking?walking.z-.56:-.19;
    cool.intensity=power?.34:.08;
    sky.intensity=power?1.28:.79;
    direction.copy(solar).applyQuaternion(worldCamera.quaternion.clone().invert());
    sun.position.copy(direction);sun.intensity=.39+1.36*light;
    updateScreen({...state,power});
    eye.updateMatrixWorld();
  }
  function draw(drawScene){
    if(!active||!root)return;
    const clear=renderer.autoClear;
    renderer.autoClear=false;
    renderer.clearDepth();
    if(drawScene)drawScene(scene,eye);else renderer.render(scene,eye);
    renderer.autoClear=clear;
  }
  function pick(x,y) {
    if(!active||walking||passenger||!root)return null;
    ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},eye);
    // Match the visible camera frustum, including the inspection near clip.
    const cosine=ray.ray.direction.dot(eye.getWorldDirection(direction));
    ray.near=eye.near/cosine;ray.far=eye.far/cosine;
    for(const hit of ray.intersectObject(root,true)){
      let obj=hit.object,action=null,skip=false;
      while(obj){
        if(!obj.visible||obj.userData.finish==='glass')skip=true;
        action ||= obj.userData.action;
        obj=obj.parent;
      }
      if(!skip)return action;
    }
    return null;
  }
  return {
    prepare,update,draw,pick,walk,visual,scene,
    bridge(){
      const seat=get('seat-carriage');
      const height=seat.position.y;
      seat.position.y-=.42;
      prop.visible=false;
      lamp.position.z=-.19;
      lamp.intensity=.48;
      cool.intensity=.32;
      sky.intensity=.78;
      sun.position.set(2,4,-3);
      sun.intensity=1.9;
      updateScreen({alt:315000,speed:7100,drive:96,hull:100,reality:0,roll:0,power:true});
      return ()=>{seat.position.y=height};
    },
    get receipt(){return receipt},
    get cabin(){return walking},
    get active(){return active},
    hide(){active=false;inspection=null},
    get inspecting(){return inspection!==null},
    inspect(){inspection=0},
    stand(){inspection=null;walking={x:0,z:2.88,yaw:0,pitch:-.21,stride:0}},
    sit(){inspection=null;walking=null;lockRequested=false},
    get doorOpen(){return hatchOpen>=1 && lockRequested},
    get atDoor(){return !!walking&&walking.z>=2.62&&Math.cos(walking.yaw)<-.74},
    turnAft(){if(walking){walking.yaw=Math.PI;walking.pitch=-.32;walking.x=0;walking.z=2.88}},
    openDoor(){if(this.atDoor)lockRequested=true},
    glance(dx,dy){if(inspection!==null)inspection=clamp(inspection-dx*.85/innerWidth,-.613,.613);if(walking){walking.yaw-=dx*.005;walking.pitch=clamp(walking.pitch-dy*.005,-1.26,1.26)}},
    shade(){polarized=!polarized;return polarized},
    illuminate(){power=!power;return power},
    focus(value){
      if(!root)return;
      const stroke=.12*value;
      get('scope-focus').rotation.z=-Math.PI*.8*value;
      get('scope-eyepiece').position.z=.56+stroke;
      get('scope-drawtube').position.z=.485+stroke/2;
      get('scope-drawtube').scale.z=(.16+stroke)/.22;
    },
    press(action){
      if(!active||!root)return;
      let button;
      root.traverse(obj=>{if(obj.userData.action===action)button??=obj.getObjectByName('plunger')});
      if(!button||button.userData.pressed)return;
      button.userData.pressed=true;
      const home=button.position.z;button.position.z-=.042;
      setTimeout(()=>{button.position.z=home;button.userData.pressed=false},165);
    }
  };
}
