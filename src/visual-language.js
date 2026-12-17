// Appearance-only recipes. Geographic identity, physics, story and saves stay upstream.
import * as T from 'three';

const look=(horizon,zenith,fill,ground,key,density,haze,clouds)=>Object.freeze({horizon,zenith,fill,ground,key,density,haze,clouds});
export const looks=Object.freeze({
  meridian:look(0xe1ad94,0x365a84,0xffecd4,0x858291,0xffd19a,.0078,.92,.37),
  rain:look(0x94b3b1,0x253f55,0xcde4e3,0x6a7a5a,0xffdfa8,.00245,.87,.65),
  city:look(0xb29d98,0x444862,0xc6d0ea,0x86716a,0xffc895,.00212,.85,.53),
  salt:look(0xe2bc94,0x47617c,0xffe4bd,0xa38b64,0xffdcac,.00165,.7,.24),
  lamp:look(0x788baf,0x282f51,0xa8bfdc,0x615362,0xffd099,.00193,.84,.43),
  origin:look(0x88abc4,0x293750,0xbfd7ef,0x535b6a,0xe3eeff,.0012,.72,.29),
  local:look(0x9bc6db,0x345984,0xd8ebf5,0x907b68,0xffe5bf,.0024,.85,.42)
});
export function worldLook(id,reality){
  if(id===2713)return [looks.rain,looks.city,looks.salt][reality]??looks.rain;
  if(id===2714)return reality===2?looks.lamp:looks.rain;
  if(id===2715)return looks.origin;
  return looks.local;
}
const surfaceProfiles={
 brass:{roughness:.4,metalness:.37}, iron:{roughness:.61,metalness:.28},
 oak:{roughness:.91,metalness:0}, cloth:{roughness:.94,metalness:0},
 ceramic:{roughness:.74,metalness:.045}
};
export function finish(mesh,kind){
  const m=mesh.material, profile=surfaceProfiles[kind]; if(!profile || !m.isMeshStandardMaterial)return mesh;
  Object.assign(m,profile);
  if(mesh.geometry.type!=='DodecahedronGeometry'&&mesh.geometry.type!=='IcosahedronGeometry') m.flatShading=false;
  return mesh;
}
export function lantern(parent,x,y,z,color,scale=1){
  // One emissive mesh, no per-fixture light; architecture retains the scene's light budget.
  const m=new T.Mesh(new T.CapsuleGeometry(.12*scale,.22*scale,2,8),
    new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.55,roughness:.45}));
  m.position.set(x,y,z);parent.add(m);return m;
}
export function atmosphere(radius,profile){
 const uniforms={up:{value:new T.Vector3(0,1,0)},lightDir:{value:new T.Vector3(-.32,.18,-1).normalize()},
  horizon:{value:new T.Color(profile.horizon)},zenith:{value:new T.Color(profile.zenith)},warm:{value:new T.Color(profile.key)},
  cover:{value:profile.clouds},phase:{value:0},density:{value:1}};
 const dome=new T.Mesh(new T.SphereGeometry(radius,32,20),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,transparent:true,fog:false,uniforms,
   vertexShader:'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`
    varying vec3 v; uniform vec3 up,lightDir,horizon,zenith,warm; uniform float phase,cover,density;
    void main(){
      vec3 d=normalize(v); float alt=dot(d,up), height=max(0.,alt);
      float sun=max(0.,dot(d,lightDir)), aureole=pow(sun,19.)*.27;
      vec3 c=mix(horizon,zenith,smoothstep(.01,.46,height));
      float rolls=sin(dot(d,vec3(12.,7.,-16.))+phase+sin(dot(d,vec3(7.,15.,2.))));
      rolls+=sin(dot(d,vec3(23.,-13.,8.))-phase*.7)*.34;
      rolls+=sin(dot(d,vec3(-35.,16.,-12.))+phase*.42)*.16;
      float bands=smoothstep(.2,.91,rolls)*smoothstep(.035,.17,height)*(1.-smoothstep(.55,.99,height));
      c=mix(c,mix(horizon,vec3(.77,.81,.83),.34+sun*.18),bands*cover);
      c+=warm*(aureole+.49*smoothstep(.9988,.9998,sun)*smoothstep(.015,.07,alt));
      gl_FragColor=vec4(c,density);
      #include <colorspace_fragment>
    }`
 }));
 // Draw behind the existing clouds, stars and solar disc; no depth or light pass.
 dome.renderOrder=-4; dome.frustumCulled=false;
 return {dome, update(position,up,sun,time,p=profile,opacity=1,brightness=1){
   dome.position.copy(position);dome.visible=opacity>.015;
   uniforms.up.value.copy(up);
   uniforms.lightDir.value.copy(sun).normalize();
   uniforms.horizon.value.setHex(p.horizon).multiplyScalar(brightness);
   uniforms.zenith.value.setHex(p.zenith).multiplyScalar(brightness);
   uniforms.warm.value.setHex(p.key);uniforms.cover.value=p.clouds;
   uniforms.phase.value=(time*.018)%(2*Math.PI); uniforms.density.value=opacity;
 }};
}
// These are existing campaign beat IDs; the prerequisite remains owned by the story.
export function floodLook(choices=[]){
 const repair=choices[8]===0, outcome=choices[13];
 const drained=repair&&outcome===2;
 return {wheel:drained?'spent':repair?'repaired':choices.length>8?'stalled':'waiting',
   channel:!drained,market:outcome===0,archive:outcome===1,drained};
}
