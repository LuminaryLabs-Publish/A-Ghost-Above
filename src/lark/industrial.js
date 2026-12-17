import * as T from 'three';
import { threadwater, projectLandmark } from '../lark-geography.js';

const brass=0xc2874d, iron=0x26373a, wood=0x5f4837;
function mount(parent,geometry,color,pos,emissive=0) {
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({
    color, metalness:color===brass?.54:.13, roughness:.52, emissive, emissiveIntensity:.6,
  }));
  mesh.position.set(...pos); parent.add(mesh); return mesh;
}
const box=(p,c,x,y,z,w,h,d,e)=>mount(p,new T.BoxGeometry(w,h,d),c,[x,y,z],e);
export function hillTram(parent,x,y,z) {
  const g=new T.Group(); g.name='lark/meridian-tram'; g.position.set(x,y,z); parent.add(g);
  box(g,iron,0,.22,0,1.55,.4,4);
  box(g,0x932f1b,0,.72,0,1.66,.92,4.1);
  box(g,brass,0,1.17,0,1.69,.08,4.14);
  box(g,0xffcb80,0,1.76,0,1.54,1.12,3.99,0x6b4115);
  for(let i=-2;i<=2;i++)box(g,wood,0,1.76,i,1.63,1.18,.075);
  for(const x of [-.74,.74])box(g,wood,x,1.76,0,.07,1.18,4.06);
  box(g,iron,0,2.46,0,1.96,.2,4.43); box(g,wood,0,2.64,0,1.41,.16,3.53);
  for(const x of [-.52,.52]) box(g,brass,x,.85,2.08,.22,.22,.07,0xffce72);
  return g;
}
export function meridianOptics(parent) {
  const base=new T.Group(), gimbal=new T.Group(), tube=new T.Group(), focus=new T.Group();
  base.name='meridian-optical-family'; parent.add(base); base.add(gimbal); gimbal.add(tube); tube.add(focus);
  gimbal.position.y=1.49; gimbal.rotation.x=.24;
  box(base,iron,0,.12,0,.87,.24,.67); box(base,wood,0,.73,0,.27,1.4,.26);
  const barrel=(p,c,r,h,z)=>{const m=mount(p,new T.CylinderGeometry(r,r,h,24),c,[0,0,z]);m.rotation.x=Math.PI/2;return m;};
  const ring=(p,c,r,z,major=.032)=>mount(p,new T.TorusGeometry(r,major,8,32),c,[0,0,z]);
  ring(gimbal,brass,.39,0,.065); barrel(tube,iron,.166,1.63,0);
  for(const z of [-.64,-.1,.55])ring(tube,brass,.18,z);
  for(let i=0;i<12;i++){const a=i*Math.PI/6;box(tube,brass,Math.cos(a)*.18,Math.sin(a)*.18,-.10,.027,.027,.15);}
  barrel(focus,brass,.127,.56,.90);ring(focus,iron,.129,1.13);
  const glass=mount(tube,new T.SphereGeometry(.14,18,10),0x70aeb0,[0,0,-.81],0x164349);glass.scale.z=.12;
  return {tube:gimbal,focus};
}
// Three distinct masonry arches and a copper head are recognizable at distance.
export function bendBeacon(parent,frame) {
  const [x,z]=projectLandmark(frame,threadwater.ridge);
  const g=new T.Group();g.name=threadwater.id;g.position.set(x,.1,z);parent.add(g);
  const s=frame.scale;
  for(let i=0;i<3;i++) {
    const m=mount(g,new T.TorusGeometry((3.4-i*.44)*s,.31*s,7,18,Math.PI),i===0?iron:wood,[i*2.8*s,1.5*s,-i*.8*s]);
    m.rotation.y=-.36;
  }
  const stack=mount(g,new T.CylinderGeometry(.76*s,1.16*s,10.2*s,10),iron,[0,5.1*s,0]);
  box(g,brass,stack.position.x,10.3*s,0,1.45*s,1.2*s,1.45*s,0xd69243);
  return g;
}
