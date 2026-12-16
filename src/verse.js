import * as T from 'three';
import {generateKestrel} from '../../NexusFactory-Kits/src/kestrel/index.js';
import {buildModel} from '../../NexusFactory-Kits/src/kestrel/view.js';


function hardware(id,seed=17){
  return buildModel(T,generateKestrel(id,{seed,lod:0,wear:.46,value:.68}));
}
function decal(parent,w,h,x,y,z,width=1024){
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=Math.round(width*h/w);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const surface=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
  surface.position.set(x,y,z);parent.add(surface);
  return {ctx:canvas.getContext('2d'),map};
}

// The camera follows the orbital radius. Only the feed moves, never the headset.
function exterior(model){
  const sky=new T.Scene(), camera=new T.PerspectiveCamera(40,1.95,.1,500);
  sky.background=new T.Color(0x030918);
  let seed=938;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const stars=new T.BufferGeometry(),points=[];
  for(let i=0;i<4600;i++)points.push(...new T.Vector3().setFromSphericalCoords(210,Math.acos(2*random()-1),random()*6.283).toArray());
  stars.setAttribute('position',new T.Float32BufferAttribute(points,3));
  sky.add(new T.Points(stars,new T.PointsMaterial({size:.44,color:0x91b6db})));
  const planet=new T.Mesh(new T.SphereGeometry(50,96,64),new T.ShaderMaterial({
    uniforms:{time:{value:0}},
    vertexShader:`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 p;uniform float time;
    float hash(vec3 a){a=fract(a*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
    float noise(vec3 a){
      vec3 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);
      vec2 v=vec2(0.,1.);
      return mix(mix(mix(hash(i),hash(i+v.yxx),f.x),mix(hash(i+v.xyx),hash(i+v.yyx),f.x),f.y),
        mix(mix(hash(i+v.xxy),hash(i+v.yxy),f.x),mix(hash(i+v.xyy),hash(i+v.yyy),f.x),f.y),f.z);}
    float fb(vec3 q){float n=0.,w=.52;for(int i=0;i<6;i++){n+=w*noise(q);q=q.yzx*2.12;w*=.5;}return n;}
    void main(){
      vec3 n=normalize(p);float rim=pow(1.-max(dot(n,normalize(cameraPosition-p)),0.),4.);
      float light=smoothstep(-.22,.55,dot(n,normalize(vec3(.85,.39,-.44))));
      float land=fb(n*8.);
      float clouds=smoothstep(.46,.68,fb(n*31.+land*4.+vec3(time*.014,0.,0.)));
      vec3 c=mix(vec3(.008,.076,.21),vec3(.12,.24,.19),smoothstep(.51,.54,land));
      c=mix(c,vec3(.85,.92,1.),clouds)*(.055+light);
      gl_FragColor=vec4(c+rim*vec3(.28,.69,1.)*(.25+light),1.);
    }`
  }));
  sky.add(planet);
  const track=new T.Group(),craft=model.clone();
  craft.getObjectByName('landing-gear').visible=false;
  sky.add(track);track.add(craft,camera);
  const sun=new T.DirectionalLight(0xffd097,3.6);sun.position.set(8,6,-4);
  sky.add(sun,new T.HemisphereLight(0xc5eaff,0x45668b,1.2));
  camera.position.set(0,55,17);camera.lookAt(0,50,0);
  const windowEye=new T.PerspectiveCamera(65,1,.025,500);
  const windowMount=new T.Group();
  track.add(windowMount);windowMount.add(windowEye);
  windowMount.position.set(0,51.7,0);
  windowMount.rotation.set(-.47,0,.21);
  return (renderer,t,head)=>{
    if(head){
      windowEye.position.set(0,0,0);
      windowEye.quaternion.copy(head.quaternion);
      windowEye.fov=head.fov;windowEye.aspect=head.aspect;
      windowEye.updateProjectionMatrix();
      craft.visible=false;
      renderer.render(sky,windowEye);
      craft.visible=true;
      return;
    }
    track.rotation.z=-t*.009;
    craft.position.set(4.3,51.2+.45*Math.sin(t*.32),0);
    craft.rotation.set(.14,-1.16+.49*Math.sin(t*.15),-.22);
    planet.material.uniforms.time.value=t;
    renderer.render(sky,camera);
  };
}

export function verseConsole(renderer,station,skiff,lite){
  const room=station.scene,eye=new T.PerspectiveCamera(62,1,.025,500);
  const panel=document.getElementById('panel');
  let yaw=0,pitch=0,drag=null,close=false;
  const center=()=>{
    yaw=pitch=0;drag=null;close=false;
    panel.classList.remove('looking');
  };
  panel.addEventListener('close',center);
  const home=()=>panel.open&&panel.classList.contains('home')&&!renderer.xr.isPresenting;
  panel.addEventListener('pointerdown',e=>{
    if(!home()||e.target.closest('button,input,select'))return;
    panel.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY};
  });
  panel.addEventListener('pointerup',e=>{
    if(!drag||!home()||panel.classList.contains('looking'))return;
    const unit=parseFloat(panel.style.getPropertyValue('--screen'));
    if(Math.abs(e.clientX-innerWidth/2)<47*unit&&Math.abs(e.clientY-innerHeight/2-(close?0:16.67)*unit)<29*unit)close=!close;
  });
  panel.addEventListener('pointermove',e=>{
    if(!drag||!home())return;
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<2)return;
    close=false;
    yaw-=(e.clientX-drag.x)*.006;
    pitch=T.MathUtils.clamp(pitch-(e.clientY-drag.y)*.006,-1.38,1.38);
    drag={x:e.clientX,y:e.clientY};
    panel.classList.add('looking');
  });
  panel.addEventListener('lostpointercapture',()=>drag=null);
  document.addEventListener('keydown',e=>{
    if(!home())return;
    if(e.key==='Escape'||e.key==='Home'){e.preventDefault();center()}
    if(e.key.startsWith('Arrow')){
      close=false;e.preventDefault();panel.classList.add('looking');
      yaw+=e.key==='ArrowLeft'?.12:e.key==='ArrowRight'?-.12:0;
      pitch=T.MathUtils.clamp(pitch+(e.key==='ArrowUp'?.1:e.key==='ArrowDown'?-.1:0),-1.38,1.38);
    }
  });
  document.getElementById('recenter').onclick=center;
  renderer.xr.addEventListener('sessionstart',center);
  const rig=new T.Group(),monitor=hardware('display');
  rig.add(monitor);room.add(rig);
  monitor.traverse(o=>{if(['flight-graphics','label'].includes(o.name))o.visible=false});
  for(const side of [-1,1]){
    const dial=hardware('dial');
    dial.scale.setScalar(.067);dial.position.set(.41*side,-.235,.055);rig.add(dial);
  }
  for(const sign of [-1,1]){
    const strut=new T.Mesh(new T.BoxGeometry(.063,.23,.16),new T.MeshStandardMaterial({color:0x273037,metalness:.56,roughness:.54}));
    strut.position.set(sign*.29,-.29,-.07);rig.add(strut);
  }
  const {ctx}=decal(rig,.62,.044,0,.268,.084);
  ctx.fillStyle='#101b22';ctx.fillRect(0,0,1024,74);
  ctx.fillStyle='#ffe3a5';ctx.font='bold 39px monospace';ctx.textAlign='center';
  ctx.fillText('✦   A GHOST FROM ABOVE',512,50);
  const target=new T.WebGLRenderTarget(lite?624:1248,lite?320:640);
  const view=new T.Mesh(new T.PlaneGeometry(.78,.4),new T.MeshBasicMaterial({map:target.texture}));
  view.position.z=.089;rig.add(view);
  const overlay=decal(rig,.78,.4,0,0,.09,1560),feed=exterior(skiff);
  let previous='',last=-Infinity;

  const pointer=new T.Mesh(new T.RingGeometry(.009,.014,20),new T.MeshBasicMaterial({color:0x98ffe2,depthTest:false,transparent:true}));
  pointer.renderOrder=100;rig.add(pointer);
  const ray=new T.Raycaster();
  function select(frame,source){
    pointer.visible=false;
    if(!source?.targetRaySpace||!panel.classList.contains('home'))return;
    const pose=frame.getPose(source.targetRaySpace,renderer.xr.getReferenceSpace());
    if(!pose)return;
    ray.ray.origin.copy(pose.transform.position);
    ray.ray.direction.set(0,0,-1).applyQuaternion(pose.transform.orientation);
    const hit=ray.intersectObject(view,false)[0];
    if(!hit)return;
    pointer.visible=true;
    pointer.position.set((hit.uv.x-.5)*.78,(hit.uv.y-.5)*.4,.095);
    if(hit.uv.x<.43)return Math.floor(((1-hit.uv.y)*800-130)/75);
  }
  function render(now,label,caption,frame){
    const xr=renderer.xr.isPresenting;
    if(!xr)pointer.visible=false;
    const buttons=[...document.querySelectorAll('#contents button')].map(el=>el.textContent);
    const home=document.getElementById('panel').classList.contains('home');
    const looking=panel.classList.contains('looking');
    const id=JSON.stringify([xr,home,looking,buttons,label,caption]);
    if(id!==previous){
      previous=id;
      const c=overlay.ctx;
      c.clearRect(0,0,1560,800);
      const fade=c.createLinearGradient(0,0,870,0);
      fade.addColorStop(0,'#04151dfc');fade.addColorStop(.55,'#04151ddf');fade.addColorStop(1,'#04151d00');
      c.fillStyle=fade;c.fillRect(0,0,1560,800);
      c.fillStyle='#92efda';c.font='bold 42px monospace';c.fillText('VERSECONSOLE',68,88);
      c.font='bold 24px monospace';c.fillText('●  LIVE   /   KESTREL',1190,80);
      if((xr||looking)&&home){
        buttons.forEach((s,i)=>{
          c.fillStyle=s===label?'#ffce85':'#e1f1ff';c.font='bold 40px sans-serif';
          c.fillText((s===label?'›  ':'   ')+s,54,182+i*75,600);
        });
        c.font='29px monospace';c.fillStyle='#bcdee7';c.fillText(caption||'',68,751,1430);
      }
      if(xr&&!home){
        c.fillStyle='#04101bea';c.fillRect(48,205,1464,430);
        c.fillStyle='#ffdf98';c.font='bold 52px sans-serif';
        c.fillText(label||'',84,328,1380);
        c.fillStyle='#e4f5ff';c.font='36px sans-serif';
        const lines=caption?.match(/.{1,56}(?:\s|$)|.{1,56}/g)||[];
        lines.slice(0,4).forEach((l,i)=>c.fillText(l,84,418+i*48,1380));
      }
      overlay.map.needsUpdate=true;
    }
    if(now-last>(lite?80:33)||now<last){
      last=now;
      const old=renderer.getRenderTarget(),enabled=renderer.xr.enabled;
      try{renderer.xr.enabled=false;renderer.setRenderTarget(target);feed(renderer,now/1000)}
      finally{renderer.setRenderTarget(old);renderer.xr.enabled=enabled}
    }
    const aspect=innerWidth/innerHeight;
    eye.aspect=aspect;
    eye.fov=2*Math.atan(close?Math.max(.31,.52/aspect):Math.max(.56,.55/aspect))*180/Math.PI;
    eye.position.y=close?-.115:0;
    eye.rotation.set(pitch,yaw,0,'YXZ');
    eye.updateProjectionMatrix();
    const scale=.69,depth=.735;
    rig.scale.setScalar(scale);
    rig.position.set(0,-.115,-depth-.09*scale);
    const unit=innerHeight*scale/(2*depth*Math.tan(eye.fov*Math.PI/360))/100;
    panel.style.setProperty('--screen',unit+'px');
    panel.style.setProperty('--offset',close?'-14.5':'2');
    const restore=station.bridge();
    feed(renderer,now/1000,eye);
    renderer.clearDepth();
    const clear=renderer.autoClear;
    renderer.autoClear=false;
    rig.visible=true;
    try{renderer.render(room,eye)}finally{restore();rig.visible=false;renderer.autoClear=clear}
  };
  render.select=select;
  return render;
}
