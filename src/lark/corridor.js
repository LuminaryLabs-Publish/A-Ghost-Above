import {createSeededRandom} from 'kits/foundation/random.js';
import {facade} from './facade.js';
import * as T from 'three';
import { bridgeOffsets, bridgeHeight, cityOriginZ, cityToLark, towpath, works } from '../lark-scale.js';
import { riverX } from '../lark-geography.js';
import { rand, V } from '../geo.js';

// One repeatable part list, used by the opening quay and by the flight surface.
export function crossingParts(z, put) {
 for(let j=-18;j<18;j++){
  const x=j+.5,y=bridgeHeight(x),a=Math.atan(-5*x/324);
  put('box',x,y-.28,z,1.06,.56,6,0xba9881,a);
  for(const s of [-1,1]){
   put('box',x,y+.96,z+2.9*s,1.065,.09,.09,0xc88443,a);
   put('box',x,y+.47,z+2.9*s,.08,1,.08,0x263643);
   if(j%6===0){put('post',x,y+1.6,z+s*2.9,.073,3.2,.073,0x263643);put('lamp',x,y+3.3,z+s*2.9,.22,.34,.22,0xffdb8a);}
  }
 }
 for(const x of [-13,-6,6,13])put('box',x,1.14,z,1.3,2.28,5.7,0x344250);
}
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
export function corridorParts(seed, put, ground=()=>1.31) {
 for(let z=-424;z>=-735;z-=7){
  const x=towpath(z),y=ground(x,z);
  put('box',x,y+.045,z,4,.08,7.1,0x8e7761,0);
  if(z%3===0)put('post',x+2.8,y+1.25,z,.09,2.6,.09,0x33332e);
 }
 for(const [x,z,w,h,d,kind] of works){
  const y=ground(x,z), edge=kind==='mill'||kind==='pump';
  put('box',x,y+h/2,z,w,h,d,edge?0x9d765e:0x72624f);
  put('roof',x,y+h+1,z,w*.74,2.1,d*.74,0x38575b);
  put('box',x,y+1.8,z+d*.51,.9,2.7,.13,0x302928);
  put('lamp',x-2,y+h*.54,z+d*.51,.43,.36,.11,0xffcb75);
  if(edge){
   put('post',x+w*.33,y+h+2,z,.55,6,.55,0x73584d);
   put('box',x+w*.48,y+.81,z,5,.55,2.2,0x594235);
  }
 }
}
export function flightCorridor(world, blocks, wet=true) {
 const root=new T.Group(),ob=new T.Object3D(),batches={};
 const at=(x,z)=>world.site(...cityToLark(x,z,riverX));
 root.position.copy(world.pos(at(0,-330)));
 function place(tag,x,y,z,w,h,d,c,a=0){
   const v=at(x,z),p=v.clone().multiplyScalar(world.R+y);
   ob.position.copy(p).sub(root.position);
   ob.quaternion.setFromUnitVectors(V(0,1,0),v);ob.rotateZ(a);
   ob.scale.set(w,h,d);ob.updateMatrix();
   (batches[tag]??=[]).push([ob.matrix.clone(),new T.Color(c)]);
 }
 const ground=(x,z)=>world.ground(at(x,z));
 for (const b of blocks) {
  const {x,z,w,d,h,hero}=b,y=Math.max(1.31,ground(x,z));
  const i=Math.floor(rand(Math.floor(x),z,9,world.seed)*4);
  place('facade',x,y+h*.5,z,w,h,d,[0xc7ab93,0xcfc2b4,0xc2b2af,0xe4c0a4][i]);
  place('roof',x,y+h+1,z,w*.72,2,d*.72,hero?0x477777:0x364b55);
  place('box',x,y+h*.74,z+d*.51,w*.7,.7,.13,0xcc9b73);
  if(hero){place('post',x,y+h+8,z,w*.33,16,w*.33,0x457372);place('roof',x,y+h+18,z,w*.27,4,w*.27,0x294c5c);}
 }
 const paver=wet?0x575961:0x7c6a5f;
 for(const side of [-1,1]) for(let z=-426;z<=245;z+=21){
  place('box',side*128,1.29,z,218,.25,21.15,paver);
  place('box',side*17.4,1.13,z,1.1,2.65,21.15,0x788083);
 }
 bridgeOffsets.forEach(z=>crossingParts(z,place));
 corridorParts(world.seed,place,ground);
 for (const [tag,items] of Object.entries(batches)) {
  const geo=tag==='post'?new T.CylinderGeometry(.65,1,1,6):tag==='roof'?new T.CylinderGeometry(.5,1,1,4):tag==='lamp'?new T.SphereGeometry(1,6,4):new T.BoxGeometry();
  if(tag==='roof')geo.rotateY(Math.PI/4);
  const m = tag==='facade'?new T.MeshLambertMaterial({map:facade(createSeededRandom('lark/facade/'+world.seed))}):tag==='lamp'?new T.MeshBasicMaterial({color:0xffffff}):new T.MeshLambertMaterial({color:0xffffff});
  const mesh=new T.InstancedMesh(geo,m,items.length);
  items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)});
  mesh.computeBoundingSphere();root.add(mesh);
 }
 return root;
}
