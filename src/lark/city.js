import * as T from 'three'
import {createSeededRandom as rng} from '../../../NexusFactory-Kits/src/foundation/random.js'
export function paint(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
export function facade(r){
 return paint(256,512,c=>{
 c.fillStyle='#b19a83';c.fillRect(0,0,256,512)
 for(let y=0;y<512;y+=4)for(let x=-8;x<256;x+=12){
 c.fillStyle='rgba(70,29,14,'+r()*.22+')';c.fillRect(x+y%8,y,11,3)}
 for(let k=0;k<8;k++){
 let y=k*64;c.fillStyle='#493939';c.fillRect(0,y,256,6);c.fillStyle='#d9c3aa';c.fillRect(0,y,256,2)
 for(let j=0;j<5;j++){
 let x=13+j*49;c.fillStyle='#70564a';c.fillRect(x-4,y+11,34,47)
 c.fillStyle='#e4d2b6';c.fillRect(x-2,y+10,30,43)
 c.fillStyle=r()<.32?'#ffce75':'#293542';c.fillRect(x,y+13,26,40)
 c.fillStyle='#544338';c.fillRect(x+12,y+13,2,40);c.fillRect(x,y+24,26,2)
 c.fillStyle='#e1c6a8';c.fillRect(x-4,y+53,34,3)
 }}
 })
}
export function city({seed,blocks,bridges,trees}){
 const r=rng(seed+'/meridian'),scene=new T.Scene(),camera=new T.PerspectiveCamera(54,16/9,.15,1350)
 const batches=new Map(),cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,12,8),round=new T.CylinderGeometry(1,1,1,10),cone=new T.CylinderGeometry(.06,1,1,12),roof=new T.CylinderGeometry(.6,1,1,4)
 roof.rotateY(Math.PI/4);roof.scale(Math.SQRT2,1,Math.SQRT2)
 const brick=new T.MeshLambertMaterial({map:facade(r)}),plain=new T.MeshLambertMaterial(),lit=new T.MeshBasicMaterial()
 const ob=new T.Object3D()
 function place(geo,x,y,z,w,h,d,col,m=plain,rot=0){
 const id=geo.id+'/'+m.id+'/'+(w>60?'base':Math.floor(x/92)+'/'+Math.floor(z/92))
 if(!batches.has(id))batches.set(id,{geo,m,parts:[]})
 ob.position.set(x,y,z);ob.rotation.set(0,0,rot);ob.scale.set(w,h,d);ob.updateMatrix()
 batches.get(id).parts.push([ob.matrix.clone(),new T.Color(col)])
 }
 const box=(...a)=>place(cube,...a),cyl=(...a)=>place(round,...a),orb=(...a)=>place(sphere,...a)
 const slate=0x344250,brass=0xc88443,stone=0xba9881,night=0x263643,copper=0x387370
 function tower(x,z,y,size,clock=false){
 const w=size
 cyl(x,y+w*.6,z,w*.71,w*1.2,w*.71,stone)
 for(let k=0;k<12;k++){let a=k*Math.PI/6;box(x+.68*w*Math.sin(a),y+.55*w,z+.68*w*Math.cos(a),.12*w,.94*w,.12*w,slate)}
 cyl(x,y+w*1.24,z,w*.84,.13*w,w*.84,brass)
 orb(x,y+w*1.3,z,w*.79,w*.96,w*.79,copper)
 for(let i=0;i<4;i++)cyl(x,y+w*(1.38+i*.3),z,w*(.79-i*i*.033),.038*w,w*(.79-i*i*.033),brass)
 place(cone,x,y+2.8*w,z,w*.15,w*1.5,w*.15,brass)
 orb(x,y+w*3.55,z,w*.077,w*.077,w*.077,0xffdfa2,lit)
 if(clock){
 for(let [Z,R,C,M] of [[.73,.51,night,plain],[.77,.46,brass,plain],[.81,.415,0xffdf9b,lit]])orb(x,y+.58*w,z+w*Z,R*w,R*w,.05*w,C,M)
 for(let i=0;i<12;i++){let a=i*Math.PI/6;box(x+w*.35*Math.sin(a),y+w*(.58+.35*Math.cos(a)),z+w*.87,.019*w,.071*w,.016*w,night,plain,-a)}
 for(let a of [-.9,1.1])box(x+.153*w*Math.sin(a),y+w*(.58+.153*Math.cos(a)),z+.89*w,.029*w,.33*w,.025*w,night,plain,-a)
 }}
 function building(x,z,w,d,h,hero=false){
 const color=[0xe7ac89,0xaaaac0,0xffe6c8,0xdb9680,0xfcdeac][Math.floor(r()*5)]
 box(x,h*.5,z,w,h,d,color,brick)
 box(x,h-.67,z,w+.5,.66,d+.5,night)
 box(x,h,z,w+.82,.46,d+.82,stone)
 box(x,1.31,z,w+.25,.24,d+.25,slate)
 box(x,2.72,z+d/2+.06,2.1,2.9,.15,night)
 box(x,4.25,z+d/2+.22,2.65,.21,.7,stone)
 box(x,3.74,z+d/2+.18,1.55,.45,.05,0xffcd86,lit)
 if(hero||r()<.18)tower(x,z,h,w*.67,hero)
 else{
 place(roof,x,h+1.55,z,(w+.5)/2,3,(d+.5)/2,r()<.72?slate:copper)
 box(x,h+3.11,z,w*.63,.27,d*.63,night)
 if(r()<.6){let H=3+r()*8;cyl(x+w*.25,h+H*.5+1,z,.65,H,.65,0x80443b);cyl(x+w*.25,h+H+1,z,.86,.56,.86,night)}
 }
 }
 function bridge(z){
 for(let j=-18;j<18;j++){
 const x=j+.5,y=1.31+2.5*(1-(x/18)**2),a=Math.atan(-5*x/324)
 box(x,y-.28,z,1.06,.56,6,stone,plain,a)
 for(let s of [-1,1]){
 box(x,y+.96,z+2.9*s,1.065,.09,.09,brass,plain,a)
 box(x,y+.47,z+2.9*s,.08,1,.08,night)
 if(j%6===0){cyl(x,y+1.6,z+s*2.9,.073,3.2,.073,night);orb(x,y+3.3,z+s*2.9,.22,.34,.22,0xffdb8a,lit)}
 }}
 for(let x of [-13,-6,6,13])box(x,1.14,z,1.3,2.28,5.7,slate)
 }
 for(const {x,z,w,d,h,hero} of blocks)building(x,z,w,d,h,hero)
 const pave=new T.MeshLambertMaterial({map:paint(256,256,c=>{
 c.fillStyle='#555359';c.fillRect(0,0,256,256)
 for(let y=0;y<8;y++)for(let x=-1;x<5;x++){
 c.fillStyle='hsl(24,9%,'+(45+r()*10)+'%)';c.fillRect(x*64+y%2*32,y*32,63,31)}
 })})
 pave.map.wrapS=pave.map.wrapT=T.RepeatWrapping;pave.map.repeat.set(56,150)
 for(let s of [-1,1]){
 box(s*141,.06,-110,246,2.5,740,0xffffff,pave)
 for(let j=-460;j<=254;j+=2){
 if(bridges.some(b=>Math.abs(j-b)<4))continue
 box(s*18,1.78,j,.1,.95,.085,night)
 box(s*18,2.24,j,.12,.09,2.02,brass)
 if(j%14===0){cyl(s*18,3.4,j,.083,4.3,.083,night);orb(s*18,5.6,j,.25,.42,.25,0xffe1a4,lit)}
 }}
 for(const z of bridges)bridge(z)
  for(const [x,z] of trees){
 cyl(x,3.15,z,.19,3.7,.19,0x654237)
 cyl(x,1.48,z,.74,.34,.74,stone)
 for(let i=0;i<5;i++)orb(x+Math.sin(i*2.4),5.45+i*.39,z+Math.cos(i*2.4),1.35,1.66,1.35,[0x60733d,0x758146,0x858340,0x365640,0x988744][i])
 }
 for(let i=0;i<60;i++){let a=i*.105;place(cone,Math.cos(a)*551,-5,Math.sin(a)*551,75+r()*135,180+r()*327,110,0x5b6679)}
 for(let i=0;i<17;i++){
 const x=(i%2?1:-1)*(6+7*r()),z=109-i*21;
 orb(x,.23,z,1.7,.9,5,night);box(x,1.13,z,2.3,1.3,4,stone);box(x,1.86,z,2.8,.25,4.6,slate);cyl(x,4,z,.074,7,.074,brass)
 }
 for(const {geo,m,parts} of batches.values()){const batch=new T.InstancedMesh(geo,m,parts.length)
 parts.forEach(([mat,col],i)=>{batch.setMatrixAt(i,mat);batch.setColorAt(i,col)});batch.computeBoundingSphere();scene.add(batch)}
 const sky=new T.Mesh(new T.SphereGeometry(1050,48,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 v;
 void main(){vec3 d=normalize(v);float s=length(d-normalize(vec3(-.32,.17,-1.)));
 vec3 c=mix(vec3(1.,.58,.31),vec3(.08,.25,.41),smoothstep(.015,.59,d.y));
 c+=vec3(1.,.65,.23)*exp(-s*6.)+vec3(1.)*(1.-smoothstep(.037,.04,s));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`}))
 scene.add(sky)
 scene.fog=new T.FogExp2(0xe7ae89,.008)
 const sun=new T.DirectionalLight(0xffce91,2.35);sun.position.set(-5,4,-3);scene.add(sun,new T.HemisphereLight(0xffede0,0x938199,1.07))
 const water=new T.Mesh(new T.PlaneGeometry(47,900),new T.MeshBasicMaterial({map:paint(512,2048,(c,w,h)=>{
 const g=c.createLinearGradient(0,0,w,0);['#293747','#58818c','#f4b576','#789096','#273d4d'].forEach((v,i)=>g.addColorStop(i/4,v));c.fillStyle=g;c.fillRect(0,0,w,h)
 for(let j=0;j<30000;j++){c.fillStyle=r()<.5?'#17354845':'#fff0ac4f';c.fillRect(r()*w,r()*h,1+r()*19,.3+r()*1.2)}
 })}));water.rotation.x=-Math.PI/2;water.position.z=-92;scene.add(water)
 const fleet=[]
 function dirigible(x,y,z,scale){
 const g=new T.Group();scene.add(g)
 function add(geo,col,X,Y,Z,w,h,d){let o=new T.Mesh(geo,new T.MeshLambertMaterial({color:col}));o.scale.set(w,h,d);o.position.set(X,Y,Z);g.add(o)}
 add(sphere,0xe7b271,0,0,0,18,5,5)
 for(let j=-4;j<=4;j++){let radius=Math.sqrt(1-j*j/25)*5.04
 const ring=new T.Mesh(new T.TorusGeometry(radius,.108,6,36),new T.MeshLambertMaterial({color:night}));ring.rotation.y=1.571;ring.position.x=j*3.6;g.add(ring)}
 add(cube,night,0,-5.9,0,11,1.5,2.6);add(cube,brass,-16,0,0,3,8,.32)
 for(let j=-4;j<=4;j++)add(cube,0xffe3aa,j,-5.8,1.33,.6,.65,.18)
 g.scale.setScalar(scale);fleet.push({x,y,z,g})
 }
 dirigible(-42,53,-61,1.1);dirigible(56,78,-225,1.8);dirigible(-75,97,-330,1.6)
 function animate(t){t=75*Math.sin(t*.012);for(let a of fleet)a.g.position.set(a.x+t*.85,a.y+Math.sin(t*.32),a.z)}
 function fly(t){
 animate(t)
 const ease=u=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,u)))
 const y=88-70*ease(t/12)+89*ease((t-15)/15),z=141-t*12,x=10*Math.sin(t*.29)
 camera.position.set(x,y,z);camera.lookAt(14*Math.sin(t*.29+.63),y-9-29*(1-ease(t/10))-33*ease((t-19)/11),z-69)
 camera.rotateZ(.032*Math.sin(t*.29));sky.position.copy(camera.position)
 }
 animate(0);return {scene,camera,animate,sky}
}
