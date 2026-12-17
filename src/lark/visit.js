import * as T from 'three'
import {produce,walker} from './world.js'
import {buildModel} from './home.js'
import {city} from './city.js'
import {batch} from './batch.js'

const clamp=T.MathUtils.clamp
const tram={x:-19.7,z:19.1}
function car(scene){
 const group=new T.Group()
 group.position.set(tram.x,1.31,tram.z)
 function box(x,y,z,w,h,d,color){
  const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color}))
  m.position.set(x,y,z);group.add(m)
 }
 for(const x of [-.57,.57])box(x,.015,0,.06,.03,18,0x42372c)
 box(0,.21,0,1.55,.4,4,0x292727)
 box(0,.72,0,1.66,.92,4.1,0x932f1b)
 box(0,1.17,0,1.69,.085,4.14,0xc79542)
 box(0,1.78,0,1.54,1.19,3.99,0xffd184)
 for(let i=-2;i<=2;i++)box(0,1.78,i,1.63,1.22,.072,0x3b2822)
 for(let x of [-.74,0,.74])box(x,1.78,0,.077,1.22,4.06,0x3b2822)
 box(0,2.46,0,1.96,.2,4.43,0x20363a)
 box(0,2.64,0,1.41,.16,3.53,0x76542e)
 for(let x of [-.52,.52])box(x,.85,2.08,.23,.23,.07,0xffe19e)
 scene.add(group)
}

export async function neighborhood(renderer,seed){
 const {outputs:{world:w}}=await produce(seed)
 const {scene,animate,sky}=city(w)
 const {scene:room,camera}=buildModel(T,w.home)
 const door=room.getObjectByName('frontDoor'),book=room.getObjectByName('journal'),fruit=room.getObjectByName('orange')
 const o=w.origin
 batch(T,room,door);room.position.set(o.x,1.31,o.z);scene.add(room)
 car(scene)
 const daylight=scene.children.find(a=>a.isDirectionalLight)
 daylight.position.set(o.x-.6,6,o.z-4)
 daylight.target.position.set(o.x,2,o.z);scene.add(daylight.target)
 const head=new T.PerspectiveCamera(70,1,.035,1200),origin=new T.Group()
 scene.add(origin);origin.add(head)
 camera.near=.035;camera.far=1350
 const page=book.children.at(-1).children.at(-1)
 const paper=page.material.map,ctx=paper.image.getContext('2d')
 const panel=document.getElementById('panel')
 let signature=''
 function lettering(labels,selected){
  const next=JSON.stringify([labels,selected]);if(next===signature)return
  signature=next
  ctx.fillStyle='#f4ddb1';ctx.fillRect(32,32,476,624)
  ctx.fillStyle='#573724';ctx.textAlign='center';ctx.font='32px Georgia,serif';ctx.fillText('✦',270,103)
  if(!labels.length){
   ctx.font='italic 39px Georgia,serif';ctx.fillText('Meridian Hill',270,281)
   ctx.font='30px Georgia,serif';ctx.fillText('Meet Iona at the clock.',270,358)
  }else{
   ctx.font='bold 45px Georgia,serif'
   labels.forEach((v,i)=>ctx.fillText((selected===v?'›  ':'')+v,270,224+i*88,417))
  }
  paper.needsUpdate=true
 }
 function draw(x,z,height,yaw,pitch,fov,t,xr){
  animate(t)
  camera.aspect=innerWidth/innerHeight;camera.fov=fov;camera.updateProjectionMatrix()
  camera.position.set(x,height,z);camera.rotation.set(pitch,yaw,0,'YXZ')
  origin.position.set(x,height-1.6,z);origin.rotation.y=yaw
  sky.position.copy(camera.position)
  renderer.render(scene,xr?head:camera)
 }
 function menu(now,selected='',frame){
  const xr=frame&&renderer.xr.isPresenting
  const labels=[...panel.querySelectorAll('#contents button')].map(b=>b.textContent)
  const home=panel.classList.contains('home')
  lettering(home?labels:[],selected);fruit.visible=true
  const aspect=innerWidth/innerHeight
  const distance=.69,angle=Math.PI/2-.56
  const fov=2*Math.atan(Math.max(.37,.468/aspect))*180/Math.PI
  draw(o.x,o.z+(xr?1.22:.236+Math.sin(.56)*distance),1.31+(xr?1.55:.939+Math.cos(.56)*distance),0,xr?0:-angle,fov,now/1000,xr)
  if(home&&!xr){
   panel.querySelectorAll('#contents button').forEach((b,i)=>{
    const point=page.localToWorld(new T.Vector3(0,.343*(.5-(208+88*i)/688),0)).project(camera)
    b.style.left=(point.x+1)*50+'%'
    b.style.top=(1-point.y)*50+'%'
   })
   panel.style.setProperty('--leaf',Math.min(innerWidth*.26,innerHeight*.47)+'px')
  }
 }
 function visit(s,{note,save,chime,ride}){
  const a=s.dawn,rig=walker(w),p=rig.state
  if(a.walk){for(const key of Object.keys(p))p[key]=a.walk[key]}
  else if(a.step===1)rig.use()
  a.walk=p
  lettering([]);fruit.visible=a.step===0
  let height=p.seated?1.48:1.76,pressed=true,retired=false,age=0
  const nearDesk=()=>Math.hypot(p.x-o.x,p.z-o.z-2)<1.42
  const atStop=()=>p.x> -20.58&&Math.hypot(p.x-tram.x,p.z-tram.z)<4.4
  const map=document.createElement('canvas')
  map.id='quayMap';map.width=540;map.height=760;map.hidden=true
  document.body.append(map)
  function toggleMap(){map.hidden=!map.hidden;if(!map.hidden)chart()}
  map.onclick=toggleMap
  let touch=null,dx=0,dz=0
  function stick(e,phase){
   if(!phase)touch={id:e.pointerId,x:e.clientX,y:e.clientY}
   if(touch?.id!==e.pointerId)return false
   if(phase===2){dx=dz=0;touch=null}
   else {dx=clamp((e.clientX-touch.x)/55,-1,1);dz=clamp((touch.y-e.clientY)/55,-1,1)}
   return true
  }
 function chart(){
 const c=map.getContext('2d');c.fillStyle='#101e23';c.fillRect(0,0,540,760)
 c.save();c.translate(270,473);c.fillStyle='#244653';c.fillRect(-18,-460,36,710)
 c.fillStyle='#665745'
 for(const b of w.blocks)c.fillRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d)
 c.fillStyle='#f8ca74';for(const z of w.bridges)c.fillRect(-20,z-3,40,6)
 c.font='bold 15px sans-serif';c.fillText('HOME',o.x-57,o.z+4);c.fillRect(o.x-4,o.z-4,8,8)
 c.fillStyle='#ff9160';c.fillRect(tram.x-2,tram.z-6,6,6);c.fillText('TRAM',5,tram.z-4)
 c.translate(p.x,p.z);c.rotate(-p.yaw);c.fillStyle='#7ef9e5';c.beginPath();c.moveTo(0,-11);c.lineTo(7,7);c.lineTo(0,4);c.lineTo(-7,7);c.fill();c.restore()
 c.fillStyle='#ffdead';c.fillText('MERIDIAN    /    LARK                                              N ↑',20,747)
 }
  function narrate(){
   if(!a.step)note('Iona knocks twice. “You’re late, Vale. Bring the orange. We’ll split it on the last ferry.”',10500)
   else if(p.seated)note('Iona is waiting at the observatory.',5600)
   else if(nearDesk())note('Walk right through the brass door. The red hill tram stops outside.',9000)
   else note('Hill tram · '+Math.round(Math.hypot(p.x-tram.x,p.z-tram.z))+' m · M for the map',5000)
  }
  function act(){
   if(retired)return
   if(!map.hidden){toggleMap();return}
   if(!a.step){a.step=1;fruit.visible=false;chime()}
   else if(atStop()){retired=true;map.remove();chime();ride();return}
   else if(p.seated||nearDesk())rig.use()
   else return
   narrate();save()
  }
  function command(){
   const label=!a.step?'Pocket the orange':p.seated?'Stand up':atStop()?'Catch the hill tram':nearDesk()?'Sit down':null
   return label?{label,id:'quay'+label,run:act}:null
  }
  function glance(dx,dy){p.yaw-=dx*.004;p.pitch=clamp(p.pitch-dy*.004,-1.4,1.4)}
  function step(dt,keys,frame){
   age+=dt
   const xr=frame&&renderer.xr.isPresenting
   const pads=xr?Array.from(frame.session.inputSources,x=>x.gamepad).filter(Boolean):Array.from(navigator.getGamepads?.()||[]).filter(Boolean)
   const trigger=pads.some(g=>g.buttons[xr?0:2]?.pressed||g.buttons[xr?4:7]?.pressed)
   if(trigger&&!pressed)command()?.run()
   pressed=trigger
   if(retired)return
   const k=v=>Number(keys.has(v)),axis=(g,i)=>Math.abs(g?.axes[i]||0)>.16?g.axes[i]:0
   const left=xr?Array.from(frame.session.inputSources).find(v=>v.handedness==='left')?.gamepad:pads[0]
   const right=xr?Array.from(frame.session.inputSources).find(v=>v.handedness==='right')?.gamepad:pads[0]
   glance(375*dt*(k('ArrowRight')-k('ArrowLeft')+axis(right,2)),330*dt*(k('ArrowDown')-k('ArrowUp')+(xr?0:axis(right,3))))
   if(!map.hidden)return
   rig.step(dt,dz+k('KeyW')-k('KeyS')-axis(left,xr?3:1),dx+k('KeyD')-k('KeyA')+axis(left,xr?2:0),k('ShiftLeft')||k('ShiftRight'))
   height+=((p.seated?1.48:1.76)-height)*(1-Math.exp(-7*dt))
   door.position.z=2-p.door*1.56
   const blend=p.seated&&!a.step&&!xr?Math.exp(-age*3):0
   draw(p.x,p.z-blend*1.44,rig.floor()+height+.044*blend,p.yaw,p.pitch-.891*blend,innerWidth<innerHeight?74:54,s.elapsed,xr)
  }
  return {step,stick,toggleMap,command,glance,narrate,city:true,choices:()=>false,cycleChoice(){},suspend(){pressed=true;map.hidden=true;touch=null;dx=dz=0},dispose(){retired=true;map.remove()}}
 }
 return {menu,visit,seed,dispose(){
  scene.traverse(obj=>{obj.geometry?.dispose();obj.material?.map?.dispose();obj.material?.bumpMap?.dispose();obj.material?.dispose();if(obj.isInstancedMesh)obj.dispose()})
 }}
}
