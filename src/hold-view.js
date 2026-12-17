import { finish } from './visual-language.js';
import * as T from 'three';
import {generateFixture} from '../../NexusFactory-Kits/src/kestrel/fixtures.js';
import {buildModel} from '../../NexusFactory-Kits/src/kestrel/view.js';
import {hashSeed} from '../../NexusFactory-Kits/src/foundation/random.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function holdView(seed) {
  const scene=new T.Scene(), eye=new T.PerspectiveCamera(70,1,.024,24);
  scene.background=new T.Color(0x010918);
  const steel=0x304658, black=0x0a1a27, amber=0xf1a057, ivory=0xc6c6ac, copper=0xa94d29, mint=0x7fffe0;
  const materials=new Map(),shell=new T.Group();
  function make(where,geometry,color,x,y,z,lit=false){
    const key=color+(lit?'lit':'');
    if(!materials.has(key))materials.set(key,lit?new T.MeshBasicMaterial({color}):
      new T.MeshStandardMaterial({color,roughness:.65,metalness:.22}));
    const mesh=new T.Mesh(geometry,materials.get(key));if(!lit)finish(mesh,color===copper?'brass':color===steel?'iron':'ceramic');mesh.position.set(x,y,z);where.add(mesh);
    return mesh;
  }
  const box=(x,y,z,w,h,d,color,lit=false)=>make(shell,new T.BoxGeometry(w,h,d),color,x,y,z,lit);
  function lettering(text,x,y,z,w,h,angle=0,color='#ffdda9'){
    const img=document.createElement('canvas');img.width=768;img.height=128;
    const ctx=img.getContext('2d');ctx.font='bold 86px monospace';ctx.textAlign='center';ctx.fillStyle=color;ctx.fillText(text,384,97,742);
    const map=new T.CanvasTexture(img);map.colorSpace=T.SRGBColorSpace;
    const sign=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true}));
    sign.position.set(x,y,z);sign.rotation.y=angle;scene.add(sign);return sign;
  }
  const fixtures=new Map();
  function fixture(id,x,y,z,angle=0){
    const model=generateFixture(id,{seed:hashSeed(seed+'/'+id),value:0,wear:.58});
    const obj=buildModel(T,model);obj.position.set(x,y,z);obj.rotation.y=angle;
    obj.userData.interaction=model.interaction;scene.add(obj);fixtures.set(id,obj);return obj;
  }
  // Seven empty berths and paired service rails lead forward to the control bay.
  for(let i=0;i<8;i++){
    const z=.4+i*.8;
    box(0,-.03,z,3,.08,.795,steel);
    box(0,2.49,z,3,.06,.795,black);
    box(0,2.42,z,.34,.06,.65,steel);
    box(0,2.385,z,.2,.012,.52,ivory,true);
    box(0,2.35,z+.375,2.82,.12,.07,steel);
    for(const side of [-1,1]){
      const f=side;
      box(f*1.39,1.25,z,.1,2.5,.8,steel);
      box(f*.88,1.25,z+.375,.085,2.4,.064,black);
      box(f*.88,2.17,z+.375,.105,.05,.08,amber,true);
      box(f*.87,.1,z,.09,.16,.795,black);
      box(f*.824,.14,z,.012,.024,.61,mint,true);
      box(f*.59,.012,z,.016,.005,.72,amber,true);
      box(f*.93,2.14,z,.18,.32,.79,steel).rotation.z=-f*.68;
      if(i>=3&&i<=6&&(i!==6||f<0)){
        box(f*1.1,1.11,z,.41,1.67,.715,black);
        box(f*1.07,.42,z,.46,.13,.704,ivory);
        box(f*1.09,.54,z+.2,.39,.115,.22,copper);
        box(f*1.11,1.56,z,.39,.54,.68,steel);
        box(f*.892,1.48,z,.055,.29,.12,amber);
        lettering('0'+(1+2*(i-3)+(f>0?1:0)),f*.852,1.74,z,.19,.08,-f*Math.PI/2);
        for(const shoe of [-.09,.09])box(f*.88,.21,z+shoe,.27,.16,.132,copper);
      }else{
        box(f*1.095,.66,z,.48,1.17,.725,copper);
        box(f*.847,.64,z,.03,.72,.63,black);
        for(const yy of [.37,.9])box(f*.82,yy,z,.025,.074,.65,ivory);
        for(let j=0;j<4;j++)box(f*.812,1.06,z-.16+.11*j,.03,.12,.032,black);
      }
    }
  }
  box(0,1.2,6.4,2.8,2.45,.09,steel);
  lettering('HOLD   /   07',0,1.5,6.34,1.22,.21,Math.PI);
  for(const side of [-1,1]){
    box(side*.94,1.24,.015,.92,2.45,.09,black);
    box(side*.36,.56,-.52,.096,.39,.67,steel);
    box(side*.36,.79,-.52,.112,.074,.69,copper);
    box(side*.84,1.37,-1.34,.074,2.6,.09,black).rotation.z=side*.36;
  }
  box(0,.05,-.78,2.4,.1,1.77,steel);
  box(0,2.27,.015,1,.44,.09,black);
  box(0,1.32,-1.54,3.4,2.8,.08,0x15385b,true);
  make(shell,new T.SphereGeometry(1.52,40,28),0x347fa6,-.32,-.1,-1.51,true);
  box(0,.48,-.38,.56,.21,.72,steel);
  box(0,.96,-.22,.57,.93,.13,black);
  box(0,1.46,-.22,.37,.18,.14,copper);
  box(0,1.46,-.143,.21,.011,.021,mint,true);
  box(0,2.16,.115,1.63,.24,.11,steel);
  lettering('01  /  FLIGHT DECK',0,2.16,.176,1.34,.145);
  for(const x of [-.56,.56])box(x,1.12,.082,.065,1.92,.09,amber,true);
  const door=fixture('door',0,1.03,.182);
  const handrail=fixture('handrail',-.52,1.22,5.35,Math.PI/2);
  box(-.71,1.12,5.35,.34,.046,.72,steel);
  box(-.63,1.16,5.35,.21,.072,.08,amber);
  const loop=make(scene,new T.TorusGeometry(.104,.018,10,35),0xffbd10,-.42,1.34,3.85,true);
  box(-.67,1.52,3.88,.42,.055,.08,black);
  box(-.46,1.475,3.85,.033,.1,.035,amber);
  const power=fixture('lever',.59,1.33,2.45,-.2);
  power.scale.setScalar(.28);
  box(.665,1.33,2.29,.36,.51,.32,black);
  box(.625,1.645,2.29,.38,.095,.32,copper);
  lettering('GRAVITY',.582,1.645,2.463,.32,.07);
  const cell=fixture('cell',.531,1.79,2.37);
  const fruit=fixture('orange',0,0,0);
  fixture('container',.63,.26,5.7);
  fixture('button',-.58,1.25,1.27).scale.setScalar(.14);
  box(-.699,1.46,1.865,.38,.41,.071,black);
  box(-.699,1.35,1.905,.38,.04,.061,copper);
  fixture('tool',-.53,1.46,1.94);
  box(-.68,1.21,1.17,.56,.51,.17,steel);
  lettering('RELAY',-.636,1.395,1.263,.3,.063);
  // Side porthole with a backlit blue world.
  const viewport=make(shell,new T.CircleGeometry(.334,56),0x17395a,1.27,1.685,5.225,true);
  viewport.rotation.y=-Math.PI/2;
  const rim=make(shell,new T.TorusGeometry(.33,.024,12,50),ivory,1.24,1.685,5.225);rim.rotation.y=-Math.PI/2;
  make(shell,new T.SphereGeometry(.211,48,24),0x328ba6,1.25,1.62,5.246);
  // Copper support collars follow each run and repeat the Meridian optical family's bands.
  for(const z of [1.7,3.16,4.62,6.08]){
    box(-1.05,2.08,z,.31,.075,.071,black);
    box(-1.05,2.13,z,.31,.025,.020,copper);
  }
  for(let j=0;j<9;j++){
    const pipe=box(-1.18+j*.033,2.07,3.2,.022,.024,6.4,j%3?black:copper);
    pipe.position.y+=j*.032;
  }
  // One draw per shell material.
  for(const mat of materials.values()){
    const parts=shell.children.filter(m=>m.material===mat);
    if(!parts.length)continue;
    const g=parts.map(m=>{m.updateMatrix();return m.geometry.applyMatrix4(m.matrix)});
    scene.add(new T.Mesh(mergeGeometries(g),mat));
    g.forEach(a=>a.dispose());
  }
  const sun=new T.HemisphereLight(0xa9dbff,0x42566b,1.6);
  const lamps=[new T.PointLight(0xfc7633,1.62,4),new T.PointLight(0x82d9ff,3.4,4),new T.PointLight(0xff9841,2.55,4)];
  lamps[0].position.set(-.42,1.85,5.83);
  lamps[1].position.set(.36,1.8,3.55);
  lamps[2].position.set(-.28,1.63,1.9);
  scene.add(sun,...lamps);
  const hands=[-1,1].map(side=>{
    const hand=new T.Group();scene.add(hand);
    make(hand,new T.BoxGeometry(.081,.033,.093),steel,0,0,0);
    make(hand,new T.BoxGeometry(.087,.036,.036),copper,0,0,.033);
    make(hand,new T.BoxGeometry(.044,.003,.013),mint,0,.019,.03,true);
    for(let i=0;i<4;i++)make(hand,new T.CapsuleGeometry(.009,.048-i*.003,4,7),black,(i-1.5)*.021,0,-.064).rotation.x=Math.PI/2;
    make(hand,new T.CapsuleGeometry(.012,.031,4,7),steel,-side*.043,0,-.014).rotation.x=Math.PI/2;
    return hand;
  });
  const cue=make(scene,new T.TorusGeometry(.024,.002,6,24),mint,0,0,0,true);
  cue.visible=false;
  const hinge=door.getObjectByName('door-hinge');
  const pivot=power.getObjectByName('lever-pivot');
  function update(a,elapsed,dt){
    fruit.position.fromArray(a.fruit);fruit.rotation.set(.2,a.angle,-.48);
    loop.position.y=a.rail?1.22:1.34;
    const brightness=a.power?2.8:1.15;
    sun.intensity+=Math.min(dt*4,1)*(brightness-sun.intensity);
    lamps[2].intensity=a.power?2.4:1.25+.48*Math.sin(elapsed*3);
    if(hinge)hinge.rotation.y+=Math.min(1,dt*6)*((a.open?-1.49:0)-hinge.rotation.y);
    if(pivot)pivot.rotation.x=a.power?-.45:.45;
    cell.position.y=a.power?1.754:1.814;
  }
  function dispose(){
    scene.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()});
  }
  return {scene,eye,cue,hands,handrail,fruit,loop,fixtures,update,dispose};
}
