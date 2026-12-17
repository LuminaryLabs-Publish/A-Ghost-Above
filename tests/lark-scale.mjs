import test from "node:test";
import assert from "node:assert/strict";
import { Group, Vector3 } from "three";
import { cube, globe, point, savePoint } from "../src/geo.js";
import { landscape, dispose } from "../src/landscape.js";
import { riverX, threadwater } from "../src/lark-geography.js";
import { LARK_RADIUS, LARK_SCALE, bridgeOffsets, bridgeHeight, cityToLark, flightCeiling, orbitAltitude, orbitRate } from "../src/lark-scale.js";
const sample={id:2713,key:"Aster-17/S2713/P1/R0",reality:0,radius:.8,suitability:.9,water:.55,gravity:1,temperature:284,hue:114};
function globeFor(universe){return globe(sample,{expanded:true,universe});}
const a=globeFor("Aster-17");
test("near-Earth scale is isolated from legacy checkpoints, story positions are still in metres",()=>{
 const old=globe(sample);
 assert.equal(a.R,LARK_RADIUS); assert(old.R<10000);
 const state={id:2713}; assert.equal(flightCeiling(state),70000);
 assert(flightCeiling({...state,planetScale:LARK_SCALE})>orbitAltitude(a));
 assert.equal(flightCeiling({id:2714,planetScale:LARK_SCALE}),70000);
 for(const dest of [threadwater.bank,threadwater.boat,threadwater.sight,threadwater.landing,threadwater.ridge]){
  const n=a.site(...dest);
  assert(Math.abs(n.x*a.R-dest[0])<.001);
  assert(Math.abs(n.z*a.R-dest[1])<.001);
  const oldN=old.site(...dest);
  assert(Math.abs(old.elevation(oldN)-a.elevation(n))<.13);
  const f=new Vector3(0,0,-1).projectOnPlane(n).normalize();
  assert.deepEqual(point(savePoint(n,f)).n.toArray(),n.toArray());
 }
 assert(a.elevation(a.site(...threadwater.boat))<0);
 assert.equal(a.safe(a.site(...threadwater.landing)),"");
});
test("quay bridge occupies the same seeded catchment and supports traversal over water",()=>{
 for (const z of bridgeOffsets) {
  for(const x of [-12,0,9]){
   const n=a.site(...cityToLark(x,z,riverX));
   assert(a.elevation(n)<0);
   assert(Math.abs(a.ground(n)-bridgeHeight(x))<.0001);
  }
 }
});
test("two universe seeds change broad terrain and cover but not the authored bends",()=>{
 const b=globeFor("Aster-17"),c=globeFor("Forest-23");
 let different=0,coverDifferent=0;
 for(let i=0;i<160;i++){
  const n=cube(i%6,Math.sin(i*1.41),Math.cos(i*3.1));
  const h=a.elevation(n);assert.equal(h,b.elevation(n));
  assert.equal(a.cover(n,h),b.cover(n,h));
  if(Math.abs(c.elevation(n)-h)>1) different++;
  if(Math.abs(a.cover(n,h)-c.cover(n,h))>.02)coverDifferent++;
 }
 assert(different>145);assert(coverDifferent>25);
 for(const z of bridgeOffsets)assert.equal(a.ground(a.site(...cityToLark(0,z,riverX))),c.ground(c.site(...cityToLark(0,z,riverX))));
});
test("camera-local terrain, forest eviction and returns are deterministic at map scale",()=>{
 const root=new Group(), t=landscape(root,a,sample);
 const n=a.site(180,-45);
 t.update(n,3,true);
 const first=root.children.filter(o=>o.visible).map(o=>o.position.toArray().join(",")).sort();
 assert(root.children.some(o=>o.isGroup&&o.userData.colliders?.length));
 assert(root.children.some(o=>o.isMesh&&o.children.length));
 assert(root.children.filter(o=>o.visible).length<900);
 for(const alt of [100,1200,70000,orbitAltitude(a)])t.update(n,alt,true);
 t.update(cube(1,.2,.55),1,true);
 for(let i=0;i<16;i++) t.update(cube(1,.2,.55),3+i,true);
 t.update(n,3,true);
 assert.deepEqual(root.children.filter(o=>o.visible).map(o=>o.position.toArray().join(",")).sort(),first);
 assert(root.children.some(o=>o.isGroup&&o.userData.colliders?.length));
 t.close();dispose(root);
});
test("surface assists keep the original speed, while both flight modes have an Earth-scale ascent budget",()=>{
 assert.equal(orbitRate(50,true),orbitRate(50,false));
 assert.equal(orbitRate(50,true,true),orbitRate(50,false,true));
 for(const assist of [true,false]){
  let t=0,h=25;
  for(;h<orbitAltitude(a)&&t<240;t+=.05)h+=orbitRate(h,true,assist)*.05;
  assert(t<100);
 }
});
