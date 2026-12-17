import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { looks, worldLook, floodLook, atmosphere, finish } from '../src/visual-language.js';

test('all existing campaign worlds have a distinct look without changing system identity',()=>{
  assert.equal(worldLook(2713,0),looks.rain);
  assert.equal(worldLook(2713,1),looks.city);
  assert.equal(worldLook(2713,2),looks.salt);
  assert.equal(worldLook(2714,2),looks.lamp);
  assert.equal(worldLook(2715,0),looks.origin);
  assert.equal(worldLook(100,0),looks.local);
  assert.equal(new Set(Object.values(looks).map(p=>p.horizon)).size,Object.keys(looks).length);
});
test('visual flood outcomes follow existing choices; unearned double escape cannot consume an axle',()=>{
  const q=Array(14).fill(0);
  assert.deepEqual(floodLook(q),{wheel:'repaired',channel:true,market:true,archive:false,drained:false});
  q[13]=1;assert.deepEqual(floodLook(q),{wheel:'repaired',channel:true,market:false,archive:true,drained:false});
  q[13]=2;assert.deepEqual(floodLook(q),{wheel:'spent',channel:false,market:false,archive:false,drained:true});
  q[8]=1;assert.deepEqual(floodLook(q),{wheel:'stalled',channel:true,market:false,archive:false,drained:false});
  assert.equal(floodLook([]).wheel,'waiting');
});
test('shared dome follows the camera and disables itself outside atmosphere without a depth pass',()=>{
  const sky=atmosphere(100,looks.rain), p=new T.Vector3(2,3,4),up=new T.Vector3(1,0,0),sun=new T.Vector3(2,0,1);
  sky.update(p,up,sun,100,looks.city,.7,.88);
  assert.deepEqual(sky.dome.position.toArray(),p.toArray());
  assert.deepEqual(sky.dome.material.uniforms.up.value.toArray(),up.toArray());
  assert.equal(sky.dome.material.uniforms.density.value,.7);
  assert.equal(sky.dome.material.depthWrite,false);
  sky.update(p,up,sun,100,looks.rain,0);
  assert.equal(sky.dome.visible,false);
});
test('surface finishes keep visual roughness separate from material shape',()=>{
 const brass=new T.Mesh(new T.TorusGeometry(.5),new T.MeshStandardMaterial({color:0xab641c}));
 const cloth=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial({color:0xc98f5a}));
 finish(brass,'brass');finish(cloth,'cloth');
 assert(brass.material.metalness>cloth.material.metalness);
 assert(brass.material.roughness<cloth.material.roughness);
 assert.equal(brass.geometry.type,'TorusGeometry');
});
