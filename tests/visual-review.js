// Evidence only. Not bundled into the game. Fixtures are static, not gameplay.
import * as T from 'three';
import { company } from '../src/company.js';
import { valley } from '../src/valley.js';
import { holdView } from '../src/hold-view.js';
import { neighborhood } from '../src/lark/visit.js';
import { city } from '../src/lark/city.js';
import { produce } from '../src/lark/world.js';
import { globe } from '../src/geo.js';
import { landscape, dispose } from '../src/landscape.js';
import { catalog, resolve } from 'kits/continuum.js';
import { atmosphere, looks, worldLook } from '../src/visual-language.js';
const beats=JSON.parse(THREADWATER_SOURCE).data.beats, seed='Aster-17', c=catalog(seed);
const host=new T.WebGLRenderer({antialias:true, logarithmicDepthBuffer:true,preserveDrawingBuffer:true});
host.setSize(960,600);document.body.style.margin=0;document.body.append(host.domElement);
const camera=new T.PerspectiveCamera(59,1.6,.055,80000);
const up=new T.Vector3(0,1,0);
const before=()=>typeof BASELINE !== 'undefined' && BASELINE;
let staged,stageKey, viewport;
let lampDirection=new T.Vector3(-.6,.99,.5).normalize();
const positions = {bank:[89,-12],wood:[14,-39],station:[14.4,-57.1],pools:[18,-65],city:[14,-80],market:[55,-16],archive:[62,-26],salt:[14,-64],lamp:[14,-25],origin:[-10,-29],bell:[20,-86]};
function ground(id,r,choices){
 const result=resolve(c,id,r),w=id===2713?{...result,water:[.55,.34,.015][r],temperature:[284,293,310][r],suitability:[.9,.4,0][r],hue:[114,19,36][r]}:result;
 const world=globe(w), scene=new T.Scene(), layer=new T.Group(),grade=worldLook(id,r);
 const sun=new T.DirectionalLight(before()?0xffe5bf:grade.key,2.35);sun.position.copy(lampDirection);
 const fill=new T.HemisphereLight(before()?0xe1f6ff:grade.fill,before()?0xb49780:grade.ground,before()?1.7:1.45);
 scene.add(layer,sun,fill);
 const sea=new T.Mesh(new T.SphereGeometry(world.R,128,80),new T.MeshStandardMaterial({color:before()?0x11668a:0x2b687c,roughness:.34}));layer.add(sea);
 const terrain=landscape(layer,world,w), d=before()?null:atmosphere(36000,grade);
 if(d)scene.add(d.dome);
 const bg=before()?0x8ec6e0:grade.horizon;
 scene.background=new T.Color(bg);scene.fog=new T.FogExp2(bg,before()?.00245:grade.density);
 if(id===2713)valley(layer,w,world,{choices});
 if(id===2713||id===2714)company(layer,world,{seed,journey:{choices}},w,beats);
 return {scene,terrain,world,grade,d,clean(){terrain.close();dispose(scene);}};
}
function orbit(which,range) {
 const scene=new T.Scene(), geo=new T.SphereGeometry(2,48,32);
 // Campaign-independent reference: actual seeded world color as a scene locator.
 const body=resolve(c,2715,0),q=new T.Mesh(geo,new T.MeshStandardMaterial({color:0x345273,roughness:.89}));scene.add(q);
 const sunlight=new T.DirectionalLight(0xffdda8,2.2);sunlight.position.set(-3,2,5);
 scene.add(sunlight,new T.HemisphereLight(0xc4d9f0,0x2e3f58,1.1));scene.background=new T.Color(0x040b1a);
 camera.position.set(range*.2,range*.09,range);camera.lookAt(0,0,0);
 return {scene,clean:()=>dispose(scene)};
}
window.stage=async ({name,range='mid',outcome=-1,phase=45})=>{
 const ranges={close:5,mid:19,far:76}, dist=ranges[range],key=name+':'+outcome;
 if(stageKey!==key){
   staged?.clean?.();
   if(name==='quay'){
     const w=(await produce(seed)).outputs.world,view=city(w);staged={...view, clean(){dispose(view.scene)}};
   }else if(name==='kestrel'){
     const view=holdView(seed);staged={...view,clean:view.dispose};
   }else{
     const id=name==='lamp'?2714:name==='origin'?2715:2713, r=name==='lamp'||name==='salt'?2:['city','market','archive'].includes(name)?1:0;
     const choices=outcome===-1?Array(13).fill(0):Array(14).fill(0);
     if(outcome!==-1)choices[13]=outcome;
     staged=ground(id,r,choices);
   }
   stageKey=key;
 }
 const shot=()=>{
 if(name==='quay'){
   const v={close:[-22.8,3.3,25,-19.7,3,19.1],mid:[-32,6,44,-8,5,-5],far:[-14,69,118,0,13,-90]}[range];
   camera.position.set(...v.slice(0,3));camera.up.copy(up);camera.lookAt(...v.slice(3));
   staged.animate(phase);staged.sky.position.copy(camera.position);
 }else if(name==='kestrel'){
   const v={close:[.17,1.38,6.02,-.46,1.47,5.94],mid:[.43,1.54,5.72,0,1.48,2.46],far:[0,1.62,6.71,0,1.22,.73]}[range];
   camera.position.set(...v.slice(0,3));camera.up.copy(up);camera.lookAt(...v.slice(3));
 }else{
   const {world,terrain,d,grade}=staged;
   const [x,z]=positions[name], n=world.site(x-dist*.48,z+dist*.88);
   const here=world.pos(n,range==='far'?20:range==='mid'?4.2:1.8);
   camera.up.copy(n);camera.position.copy(here);camera.lookAt(world.pos(world.site(x,z),1.23));
   terrain.update(n,range==='far'?20:3.3);
   d?.update(here,n,lampDirection,phase,grade,.99,.95);
 }
 host.render(staged.scene,camera);
 };
 shot();const stats={...host.info.render};const times=[];
 for(let i=0;i<5;i++){const st=performance.now();shot();host.getContext().finish();times.push(performance.now()-st);}
 times.sort((a,b)=>a-b);return {name,range,outcome,drawCalls:stats.calls,triangles:stats.triangles,medianMs:times[2],maxOf5Ms:times[4]};
};
