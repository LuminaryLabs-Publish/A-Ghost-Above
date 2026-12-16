import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {generateKestrel} from '../../NexusFactory-Kits/src/kestrel/index.js';
import {buildModel} from '../../NexusFactory-Kits/src/kestrel/view.js';

// Keep the original landing datum and boarding envelope. One assembly supplies
// the orbital tracking camera and the surface/flight model.
export function ship(seed=17){
  const hull=new T.Group(),groups=new Map();
  const gear=new T.Group();gear.name='landing-gear';hull.add(gear);
  let destination=hull;
  let state=seed;
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const grain=new Uint8Array(128*128*4);
  for(let i=0;i<grain.length;i+=4){
    const v=225+rand()*30-(rand()<.018?75:0);
    grain.set([v,v,v,255],i);
  }
  const skin=new T.DataTexture(grain,128,128);
  skin.magFilter=T.LinearFilter;skin.minFilter=T.LinearMipmapLinearFilter;
  skin.generateMipmaps=true;skin.needsUpdate=true;
  const metal=(color,roughness=.59,metalness=.36)=>new T.MeshStandardMaterial({color,roughness,metalness,map:skin,bumpMap:skin,bumpScale:.002});
  const bone=metal(0xd9d4bf), ash=metal(0x938e80), iron=metal(0x454e54,.46,.65),
    dark=metal(0x151e26),copper=metal(0xad5031),glass=metal(0x173747,.16,.48),
    cool=new T.MeshBasicMaterial({color:0x93ecff}),warm=new T.MeshBasicMaterial({color:0xffc17a});
  function part(mat,geo,x,y,z,rx=0,ry=0,rz=0){
    geo.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz))).translate(x,y,z);
    if(!groups.has(destination))groups.set(destination,new Map());
    const bucket=groups.get(destination);
    if(!bucket.has(mat))bucket.set(mat,[]);
    bucket.get(mat).push(geo.index?geo.toNonIndexed():geo);
  }
  const box=(m,x,y,z,w,h,d,...angles)=>part(m,new RoundedBoxGeometry(w,h,d,1,Math.min(.085,w*.18,h*.18,d*.18)),x,y,z,...angles);
  const tube=(m,x,y,z,r,len,r2=r)=>part(m,new T.CylinderGeometry(r,r2,len,24),x,y,z,Math.PI/2);
  // Ribbed pressure vessel, recessed observation deck and cargo spine.
  tube(iron,0,1.43,0,1.09,6.52);
  box(dark,0,1.38,-3,1.92,1.42,1.93);
  box(bone,0,1.18,-3.32,2.01,.73,1.63,.12);
  box(glass,0,1.79,-3.56,1.94,.57,.82,-.32);
  box(bone,0,2.08,-3.23,1.99,.14,1.4,-.14);
  for(let i=-2;i<=2;i++)box(iron,i*.44,1.79,-3.97,.05,.61,.09,-.32);
  for(let i=0;i<8;i++){
    const z=-2.45+i*.74;
    tube(i===1||i===6?copper:i%3?bone:ash,0,1.44,z,1.14,.69);
    box(iron,0,2.53,z,.8,.26,.72);
    box(i%2?ash:bone,0,2.68,z,.68,.09,.65);
    for(let k=-2;k<=2;k++)box(dark,k*.098,2.73,z,.049,.018,.42);
  }
  tube(dark,0,1.44,3.35,.94,.3);
  tube(ash,0,1.44,3.53,.76,.17);
  tube(iron,0,1.44,3.62,.63,.06);
  box(iron,0,1.4,3.67,.04,1.22,.05);
  for(const side of [-1,1]){
    const x=side*2.26;
    box(iron,side*1.4,1.37,.37,1.78,.68,4.87);
    for(let j=0;j<5;j++){
      const z=-1.93+j*.91;
      box(j===3?copper:bone,side*1.04,1.59,z,.44,1.01,.865);
      box(dark,side*1.27,1.88,z,.06,.28,.69);
      box(warm,side*1.306,1.91,z,.015,.09,.43);
      box(ash,side*1.57,1.77,z,.49,.14,.8);
    }
    for(let j=0;j<3;j++)tube(j===1?copper:iron,side*(.62+j*.115),2.42-j*.084,.19,.046,5.48);
    tube(dark,x,1.44,.52,.647,5.1);
    tube(ash,x,1.44,-2.17,.66,.6,.38);
    for(let j=0;j<6;j++){
      const z=-1.59+j*.59;
      tube(j===1?copper:j%2?ash:bone,x,1.44,z,.69,.56);
      box(iron,x,2.121,z,.35,.07,.45);
    }
    for(let j=0;j<9;j++)tube(j%3?iron:ash,x,1.44,1.84+j*.117,.686-j*.013,.065);
    tube(iron,x,1.44,3.07,.68,.75,.44);
    tube(dark,x,1.44,3.46,.62,.042);
    tube(cool,x,1.44,3.49,.48,.025);
    tube(iron,x,1.44,3.51,.37,.025);
    tube(cool,x,1.44,3.54,.25,.04);
    for(let j=0;j<16;j++){
      const a=j*Math.PI/8;
      box(ash,x+.592*Math.cos(a),1.44+.592*Math.sin(a),3.09,.058,.074,.77,0,.294,a);
    }
    box(iron,side*2.94,1.4,1.18,1.41,.18,2.58,0,-side*.25);
    box(copper,side*3.53,1.47,1.34,.17,.21,2.35,0,-side*.25);
    box(ash,x,2.29,1.52,.12,1.41,1.03,.52);
    box(warm,x,2.99,1.93,.12,.05,.21);
    destination=gear;
    for(const z of [-1.5,1.63]){
      box(iron,side*1.48,.64,z,.17,1.07,.28,0,0,side*.22);
      box(dark,side*1.59,.095,z,.53,.19,.81);
    }
    destination=hull;
    box(iron,side*.55,1.18,-4.14,.72,.33,.09,.12);
    for(let i=0;i<6;i++)box(dark,side*(.31+i*.09),1.18,-4.19,.05,.24,.038,.12);
    box(warm,side*.86,1.38,-4.14,.15,.07,.04);
    for(let i=0;i<4;i++)box(iron,side*1.1,1.2,-2.11+i*1.19,.23,.14,.69);
    tube(iron,x,1.44,-2.49,.285,.09);
    tube(dark,x,1.44,-2.55,.212,.04);
  }
  // Factory fasteners sit on the aft docking ring.
  const fastener=buildModel(T,generateKestrel('fastener',{seed,lod:1,wear:.5}));
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,b=fastener.clone();
    b.position.set(.698*Math.cos(a),1.44+.698*Math.sin(a),3.62);
    b.scale.setScalar(.09);hull.add(b);
  }
  for(const [parent,bucket] of groups)for(const [mat,list] of bucket){
    parent.add(new T.Mesh(mergeGeometries(list),mat));
    list.forEach(g=>g.dispose());
  }
  return hull;
}
