import { atmosphere, looks } from "./visual-language.js";
import * as T from 'three';
import {createSeededRandom} from 'kits/foundation/random.js';

import { threadwater, projectLandmark } from './lark-geography.js';
import { hillTram, meridianOptics, bendBeacon } from './lark/industrial.js';

// Keep the ridge, water and observatory foundation fixed across the crossing.
const beats=[
 ['Pocket the orange','Lark · Home','Iona knocks twice. “You’re late, Vale. Bring the orange. We’ll split it on the last ferry.”'],
 ['Catch the hill tram','Lower Quay','The morning fleet is coming in. Beyond the clouds, no one has ever flown.'],
 ['Wind the clock','Meridian Hill','Iona · “The observatory lost a minute again. Can you fix it before the bell?”'],
 ['Align the telescope','West observatory','The same light, three nights in a row. Each night it crosses twice as much glass.'],
 ['Turn the brass dial','West observatory','Iona · “That isn’t a star. Look at the shadow on the moon.”'],
 ['Answer the receiver','The second moon','The bell stops mid-strike. The tide rises into the air. A voice slips through the clock wire.'],
 ['Reach for Iona','The fracture','Your own voice · “Vale, get away from the window! I tried to bring you through together.”'],
 ['Call out for Iona','The other shore','The river bends in exactly the same place. The city is gone. The orange is still in your pocket.'],
 ['Measure the tracks','Meridian ruins','One broken heel. The same nail missing as yours. The prints lead away from the tower.'],
 ['Follow the footprints','The clearing','Beyond the cedars lies the shape that passed over the city. Someone has cut your initials into its hull.'],
 ['Touch the hatch','Kestrel','“Welcome back, Captain.” Eight faces on the crew plate. Yours and seven strangers.'],
 ['Step inside','Kestrel','The hatch opens. You hear Iona knocking twice, somewhere deep inside.']
];
export function beforeSky(s,renderer,model,{save,note,chime,board}){
 const state=s.dawn, scene=new T.Scene(), eye=new T.PerspectiveCamera(65,1,.035,400);
 const origin=new T.Group(),head=new T.PerspectiveCamera(70,1,.035,400);
 scene.add(origin);origin.add(head);
 const group=parent=>{const g=new T.Group();parent.add(g);return g};
 const city=group(scene),wild=group(scene),house=group(city),scope=group(city),crowd=group(city);
 const random=createSeededRandom(s.seed+'/meridian');
 const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,16,10),peak=new T.ConeGeometry(1,1,8);
 const mats=new Map();
 function part(parent,color,x,y,z,w,h,d,geo=cube,lit=false){
   const key=color+'/'+lit;
   if(!mats.has(key))mats.set(key,lit?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.79}));
   const obj=new T.Mesh(geo,mats.get(key));
   obj.scale.set(w,h,d);obj.position.set(x,y,z);parent.add(obj);return obj;
 }
 const lamp=(p,x,y,z,r)=>part(p,0xffdb91,x,y,z,r,r,r,ball,true);
 const grade=looks.meridian, dome=atmosphere(330,grade);
 scene.background=new T.Color(grade.horizon);
 scene.fog=new T.FogExp2(grade.horizon,.0105);
 scene.add(dome.dome);
 const sun=new T.DirectionalLight(grade.key,2.65);sun.position.set(-10,12,-18);
 const skyUp=new T.Vector3(0,1,0), skyRay=new T.Vector3(-.32,.17,-1);
 scene.add(sun,new T.HemisphereLight(grade.fill,grade.ground,1.55));
 part(scene,0x486453,0,-.35,0,160,.68,170);
 const [river,bend]=projectLandmark(threadwater.hill,threadwater.sight);
 for(let z=-86;z<=58;z+=6){const off=Math.sin((z-bend)/25)*4;part(scene,0x468797,river+off,.012,z,15,.025,6.1).rotation.y=.15*Math.cos((z-bend)/25);}
 bendBeacon(scene,threadwater.hill);
 for(let i=0;i<26;i++){
   let h=12+random()*35;
   part(scene,0x485769,-112+i*9,h*.29,-81-random()*20,17,h,19,peak);
 }
 part(scene,0xffefca,-18,25,-103,7,7,7,ball,true);
 const twin=part(scene,0x7be3e7,0,26,-102,6,6,6,ball,true);
 const brass=0xb87d41,wood=0x623e30,slate=0x23394a;
 for(let i=0;i<62;i++){
   const x=(i%2?1:-1)*(6+random()*34),z=9-random()*66,h=3+random()*9;
   if(x>12&&x<28)continue;
   part(city,[0xbb7760,0xd1aa7f,0x756465][i%3],x,h/2,z,4,h,4);
   part(city,slate,x,h+1,z,3.2,2.5,3.2,peak);
   for(let j=1;j<h;j+=2.4)part(city,0xffce79,x-Math.sign(x)*2.02,j,z,.03,.73,2.5,cube,true);
 }
 part(city,0x987c65,0,0,-14,6,.08,48);
 for(const x of [-.72,.72])part(city,slate,x,.055,-9,.068,.04,29);
 const tram=hillTram(city,0,0,-7);
 for(let i=0;i<14;i++){
   const person=group(i===0?city:crowd);
   person.userData.iona=i===0;
   person.position.set(i===0?-1.35:(i%2?2:-2),0,-2-i*1.8);
   part(person,[0x963d2e,0x2d4147,0x446a73][i%3],0,.76,0,.31,1.48,.3,peak);
   part(person,0xc48b64,0,1.54,0,.16,.21,.17,ball);
   part(person,slate,0,1.69,0,.19,.12,.19,ball);
   part(person,brass,0,1.32,0,.42,.11,.4);
 }
 const airship=group(city);
 part(airship,0xd0a46f,0,0,0,5,1.64,1.57,ball);
 part(airship,wood,0,-1.73,0,2,.67,.76);
 for(let i=-2;i<=2;i++)part(airship,slate,i*1.4,0,0,.06,1.67*Math.sqrt(1-i*i*.075),1.6*Math.sqrt(1-i*i*.075),ball);
 part(house,wood,0,.02,4,7,.13,7);
 for(const x of [-3,3])part(house,0x874c36,x,1.6,4,.2,3.2,7);
 part(house,wood,0,3.35,4,7,.18,7);
 part(house,wood,0,1.61,7.4,7,3.3,.18);
 for(const x of [-2.2,2.2])part(house,0xe8af73,x,1.6,.6,1.5,3.2,.14);
 part(house,wood,0,.85,3.31,2.45,.12,.97);
 for(const x of [-1,1])part(house,wood,x,.42,3.31,.12,.84,.66);
 part(house,0xff7818,0,1.05,3.4,.14,.145,.14,ball);
 part(house,0x476730,.05,1.19,3.4,.08,.025,.04,ball);
 lamp(house,-.86,1.22,3.44,.13);
 part(city,slate,-4,6,-19,3,12,3);
 part(city,brass,-4,13,-19,2.1,3,2.1,peak);
 part(city,0xffdda3,-4,10,-17.44,1,1,.06,ball,true);
 const hand=part(city,slate,-4,10,-17.36,.08,1.63,.05);
 scope.position.set(0,0,-18);
 const optics=meridianOptics(scope);
 lamp(scope,.35,1,0,.08);
 for(let i=0;i<105;i++){
   let x=(i%2?1:-1)*(2.7+random()*32),z=5-random()*64,h=3+random()*12;
   if(x>12&&x<28)continue;
   part(wild,wood,x,h*.25,z,.25,h*.5,.25);
   part(wild,i%2?0x214e40:0x427359,x,h*.65,z,h*.19,h*.92,h*.19,peak);
 }
 for(let i=0;i<25;i++)part(wild,0x192f28,i%2?.14:-.14,.012,-17-i*.52,.103,.015,.21,ball);
 for(let i=0;i<9;i++)part(wild,0x657066,-4,.5,-17-i,1,1+random()*3,1);
 const ship=model.clone();ship.position.set(0,0,0);ship.rotation.set(0,.45,0);ship.visible=true;
 const hull=group(scene);hull.add(ship);
 const box=new T.Box3().setFromObject(ship);
 ship.position.sub(box.getCenter(new T.Vector3()));
 hull.scale.setScalar(16/Math.max(...box.getSize(new T.Vector3()).toArray()));
 const door=group(wild);door.position.set(0,0,-29);
 for(const x of [-1.1,1.1])part(door,slate,x,1.55,0,.16,3.1,.3);
 part(door,0x77efdc,0,3.04,0,2.3,.09,.24,cube,true);
 const hatch=part(door,0x334658,0,1.5,0,2,3,.12);
 const wires=group(city);
 for(const x of [-2.8,2.8]){
   part(wires,wood,x,2.6,-10,.14,5.2,.14);
   part(wires,slate,x,5.13,-10,.032,.032,34);
 }
 const echo=group(scene);
 for(let i=0;i<21;i++){
   const x=(i%2?1:-1)*(4+random()*14),h=8+random()*22;
   part(echo,0x28425d,x,h/2,-26-i,2,h,2);
   part(echo,0x97e8fe,x,h/2,-24.95-i,.08,h,.09,cube,true);
 }
 const drops=Array.from({length:65},()=>lamp(scene,random()*16-8,0,-17-random()*12,.025+random()*.05));
 let age=0,pressed=true,disposed=false;
 const narrate=()=>note(beats[state.step][2],14000);
 function act(){
   if(disposed||age<.45||(state.step===6&&age<2))return;
   chime();
   if(state.step===11){state.step=12;board();return}
   state.step++;age=0;
   const z=[5,4,-4,-15.5,-15.5,-15.5,-15.5,-15.5,-16,-20,-26,-26][state.step];
   state.z=z;state.x=0;state.yaw=0;state.pitch=state.step===8?-.72:state.step===4?.23:state.step===5?.18:0;
   narrate();save();
 }
 function step(dt,keys,frame){
   if(disposed)return;
   age+=dt;
   const i=state.step,t=s.elapsed,xr=frame&&renderer.xr.isPresenting;
   const pads=xr?Array.from(frame.session.inputSources,v=>v.gamepad).filter(Boolean):
     Array.from(navigator.getGamepads?.()||[]).filter(Boolean);
   const pad=pads[0],axes=pad?.axes||[],axis=n=>Math.abs(axes[n]||0)>.15?axes[n]:0;
   const trigger=pads.some(p=>p.buttons[xr?0:2]?.pressed||p.buttons[xr?4:7]?.pressed);
   if(trigger&&!pressed)act();
   pressed=trigger;if(disposed||state.step!==i)return;
   const forward=Number(keys.has('KeyW'))-Number(keys.has('KeyS'))-axis(axes.length>=4?3:1);
   const right=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))+axis(axes.length>=4?2:0);
   const {sin,cos}=Math;
   const bounds=[[4,6.8],[-3,5],[-15,-3],[-16,-12],[-16,-12],[-16,-12],[-16,-12],[-17,-12],[-20,-14],[-27,-15],[-28,-19],[-28,-19]][i];
   state.x=T.MathUtils.clamp(state.x+dt*2*(right*cos(state.yaw)-forward*sin(state.yaw)),-1.9,1.9);
   state.z=T.MathUtils.clamp(state.z-dt*2*(forward*cos(state.yaw)+right*sin(state.yaw)),...bounds);
   echo.visible=i===6&&age>.35;
   echo.position.y=-18*Math.exp(-age*3);
   city.visible=i<7;wild.visible=i>=7;house.visible=i===0;
   tram.visible=i===1;tram.position.z=-7+Math.sin(t*.4)*3;
   airship.position.set(Math.sin(t*.09)*14,9,-32);
   city.children.find(g=>g.userData.iona)?.position.set(-1.1,0,i<2?-2:-17);
   crowd.children.forEach((p,j)=>p.position.z=-12+10*sin(t*.22+j));
   hand.rotation.z=i>=5?0:-t;
   optics.tube.rotation.y=i>=4?-.32:.12;optics.focus.position.z=i>=5?.23:0;
   twin.visible=i>=5&&i<=6;twin.position.x=-18+Math.min(17,age*7);
   hull.visible=i>=5;hull.position.set(0,i<7?7:2,i<7?-40:-35);
   hatch.position.y=i===11?1.5+Math.min(3,age*2):1.5;
   drops.forEach((p,j)=>{p.visible=i===5||i===6;p.position.y=(j*.71+t*1.6)%10});
   scene.background.set(i>=7?0x9fc9bf:i>=5?0x605879:0xfad1a6);
   scene.fog.color.copy(scene.background);
   if(i===6)scene.fog.density=.013+Math.min(1,age/2)*.26;
   else scene.fog.density=i===7?.018+.24*Math.exp(-age*2):.013;
   origin.position.set(state.x,0,state.z);
   eye.position.set(state.x,1.6,state.z);
   eye.rotation.set(state.pitch,state.yaw,0,'YXZ');
   eye.aspect=innerWidth/innerHeight;eye.fov=i===4?36:65;eye.updateProjectionMatrix();
   dome.update(eye.position,skyUp,skyRay,t);
   renderer.render(scene,xr?head:eye);
 }
 return {step,narrate,choices:()=>false,cycleChoice(){},suspend(){pressed=true},
   command:()=>age<.45||(state.step===6&&age<2)?null:{id:'dawn'+state.step,label:beats[state.step][0],run:act},
   glance(dx,dy){state.yaw-=dx*.005;state.pitch=T.MathUtils.clamp(state.pitch-dy*.005,-1.34,1.34)},
   dispose(){disposed=true;cube.dispose();ball.dispose();peak.dispose();for(const m of mats.values())m.dispose()}
 };
}
