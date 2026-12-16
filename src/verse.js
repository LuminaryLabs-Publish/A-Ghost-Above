import * as T from 'three';
import {generateKestrel} from '../../NexusFactory-Kits/src/kestrel/index.js';
import {buildModel} from '../../NexusFactory-Kits/src/kestrel/view.js';
import {ship} from './models.js';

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
function exterior(){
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
  const track=new T.Group(),craft=ship();
  // Retract the landing feet and ramp for the orbital portrait.
  for(const part of craft.children)if(part.position.y<1)part.visible=false;
  sky.add(track);track.add(craft,camera);
  const sun=new T.DirectionalLight(0xffd097,3.6);sun.position.set(8,6,-4);
  sky.add(sun,new T.HemisphereLight(0xc5eaff,0x45668b,1.2));
  const glow=decal(craft,1,1,1.92,1.57,2.64,128);
  const g=glow.ctx.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'white');g.addColorStop(.45,'#69faff');g.addColorStop(1,'#00cfff00');
  glow.ctx.fillStyle=g;glow.ctx.fillRect(0,0,128,128);
  const twin=craft.children.at(-1).clone();twin.position.x*=-1;craft.add(twin);
  camera.position.set(0,54,17);camera.lookAt(0,50,0);
  return (renderer,t)=>{
    track.rotation.z=-t*.009;
    craft.position.set(4,51.2+.45*Math.sin(t*.32),0);
    craft.rotation.set(.14,-.85+.19*Math.sin(t*.17),-.22);
    planet.material.uniforms.time.value=t;
    renderer.render(sky,camera);
  };
}

export function verseConsole(renderer){
  const room=new T.Scene(),flat=new T.OrthographicCamera(),eye=new T.PerspectiveCamera(65,1,.02,12);
  room.background=new T.Color(0x070e15);
  const rig=new T.Group(),monitor=hardware('display');
  rig.add(monitor);room.add(rig);
  monitor.traverse(o=>{if(['flight-graphics','label'].includes(o.name))o.visible=false});
  for(const side of [-1,1]){
    const dial=hardware('dial');
    dial.scale.setScalar(.067);dial.position.set(.41*side,-.235,.055);rig.add(dial);
  }
  const key=new T.DirectionalLight(0xffdbab,2);key.position.set(-2,4,3);
  room.add(key,new T.HemisphereLight(0xc5e2ff,0x486274,1.3));
  const {ctx}=decal(rig,.62,.044,0,.268,.084);
  ctx.fillStyle='#101b22';ctx.fillRect(0,0,1024,74);
  ctx.fillStyle='#ffe3a5';ctx.font='bold 39px monospace';ctx.textAlign='center';
  ctx.fillText('✦   A GHOST FROM ABOVE',512,50);
  const target=new T.WebGLRenderTarget(1248,640);
  const view=new T.Mesh(new T.PlaneGeometry(.78,.4),new T.MeshBasicMaterial({map:target.texture}));
  view.position.z=.089;rig.add(view);
  const overlay=decal(rig,.78,.4,0,0,.09,1560),feed=exterior();
  let previous='',last=-Infinity;
  let session;
  return (now,label,caption,frame)=>{
    const xr=renderer.xr.isPresenting;
    const buttons=[...document.querySelectorAll('#contents button')].map(el=>el.textContent);
    const home=document.getElementById('panel').classList.contains('home');
    const id=JSON.stringify([xr,home,buttons,label,caption]);
    if(id!==previous){
      previous=id;
      const c=overlay.ctx;
      c.clearRect(0,0,1560,800);
      const fade=c.createLinearGradient(0,0,870,0);
      fade.addColorStop(0,'#04151dfc');fade.addColorStop(.55,'#04151ddf');fade.addColorStop(1,'#04151d00');
      c.fillStyle=fade;c.fillRect(0,0,1560,800);
      c.fillStyle='#92efda';c.font='bold 42px monospace';c.fillText('VERSECONSOLE',68,88);
      c.font='bold 24px monospace';c.fillText('●  LIVE   /   KESTREL',1190,80);
      if(xr&&home){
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
    if(now-last>33||now<last){
      last=now;
      const old=renderer.getRenderTarget(),enabled=renderer.xr.enabled;
      try{renderer.xr.enabled=false;renderer.setRenderTarget(target);feed(renderer,now/1000)}
      finally{renderer.setRenderTarget(old);renderer.xr.enabled=enabled}
    }
    if(!xr){
      rig.rotation.y=0;
      rig.position.set(0,innerWidth<=650&&innerHeight>innerWidth?innerHeight/(4*innerWidth):0,0);
    }
    const scale=Math.min(innerWidth*.97,innerHeight*1.55);
    flat.right=innerWidth/(2*scale);flat.left=-flat.right;
    flat.top=innerHeight/(2*scale);flat.bottom=-flat.top;
    flat.position.z=1;flat.updateProjectionMatrix();
    if(xr&&frame&&session!==frame.session){
      const pose=frame.getViewerPose(renderer.xr.getReferenceSpace());
      if(pose){
        session=frame.session;
        const rotation=new T.Euler().setFromQuaternion(new T.Quaternion().copy(pose.transform.orientation),'YXZ');
        // WebXR replaces the camera pose. Anchor the monitor once per session.
        rig.rotation.y=rotation.y;
        rig.position.set(0,0,-.95).applyQuaternion(rig.quaternion).add(pose.transform.position);
      }
    }
    renderer.render(room,xr?eye:flat);
  };
}
