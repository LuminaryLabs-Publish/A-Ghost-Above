import {shell} from './architecture.js'
import * as props from './props.js'
import {createSeededRandom as rng} from '../../../NexusFactory-Kits/src/foundation/random.js'
export const kit={id:'lark-home',version:'2',inputs:{seed:'string'},outputs:{home:'object'},execute({seed}){
 const r=rng('Lark/'+seed+'/desk'),pick=a=>a[Math.floor(r()*a.length)]
 const style=(Number.isInteger(+seed)&&+seed>0?((+seed-1)%10):Math.floor(r()*10))
 const plan={style,width:[1.06,1.21,1.61,1.56,1.42,1.28,1.49,1.57,1.22,1.48][style],apex:[2.64,2.35,2.52,2.53,2.23,2.56,2.46,2.32,2.34,2.31][style],metal:[2,6,8].includes(style),depth:-.62-r()*.37,drapes:[1,4,5,7].includes(style),wall:pick([0xacc2b2,0xc8b2a4,0x9fb4ce,0xfdd396])}
 return {home:{seed,plan,side:r()<.5?-1:1,wood:pick([0x75381f,0x532923,0x593525,0x80452d]),cloth:pick([0x134646,0x762b27,0x344156,0x475332]),panes:pick([2,3,4]),shade:pick([0x1b604c,0x972e1e,0x244363,0xe59c47]),light:pick([
 ['#718fab','#ffcf9b','#be8467','#473642'],['#626792','#ffb68c','#956572','#302b44'],['#6199ad','#fff1be','#80a19a','#183849'],['#4b5e78','#dac6ad','#77858d','#24313a'],['#ab604c','#ffdb87','#bc673b','#452837']])}}
}}
export function buildModel(T,h){
 const scene=new T.Group(),camera=new T.PerspectiveCamera(49,16/9,.01,40),r=rng(h.seed+'/objects'),S=h.side;
 camera.position.set(0,1.48,2.04);camera.lookAt(0,1.24,0);
 const add=(p,m,x,y,z)=>{m.position.set(x,y,z);p.add(m);return m}
 const group=(x,y,z,p=scene)=>add(p,new T.Group(),x,y,z)
 function texture(w,H,draw){
 let c=document.createElement('canvas');c.width=w;c.height=H;draw(c.getContext('2d'),w,H);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
 const mat=(color,extra={})=>new T.MeshStandardMaterial({color,...extra})
 const wood=mat(h.wood,{map:texture(1024,512,(c,w,H)=>{
 c.fillStyle='#f2cfb2';c.fillRect(0,0,w,H);
 for(let i=0;i<3400;i++){let y=r()*H;c.strokeStyle=r()<.52?'#2f130915':'#fff5e019';c.beginPath();for(let x=-5;x<1030;x+=10)c.lineTo(x,y+Math.sin(y+x*.012)*1.3+Math.sin(x*.035)*.6+r());c.stroke()}
 })}),ink=mat(0x171f22),gold=mat(0xc88a43,{metalness:.52,roughness:.32}),cream=mat(0xf8dfae),cloth=mat(h.cloth),glow=new T.MeshBasicMaterial({color:0xffedaa});
 function mesh(geo,m,x,y,z,p=scene){let o=add(p,new T.Mesh(geo,m),x,y,z);o.receiveShadow=o.castShadow=!m.isMeshBasicMaterial;return o}
 const box=(x,y,z,w,a,d,m,p)=>mesh(new T.BoxGeometry(w,a,d),m,x,y,z,p)
 const ball=(x,y,z,w,a,d,m,p)=>{let o=mesh(new T.SphereGeometry(1,18,12),m,x,y,z,p);o.scale.set(w,a,d);return o}
 const cyl=(x,y,z,w,a,m,p,b=w)=>mesh(new T.CylinderGeometry(w,b,a,16),m,x,y,z,p)
 function rod(p,A,B,w,m){let a=new T.Vector3(...A),b=new T.Vector3(...B),mid=a.clone().lerp(b,.5),o=cyl(...mid.toArray(),w,a.distanceTo(b),m,p);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());return o}
 const ctx={T,h,scene,box,mesh,rod,ball,mat,wood,ink,gold,cloth,glow,cream,group,cyl,r,texture,add,S}
 shell(ctx,h.plan)
 for(const name of ['desk','journalKit','orange','lampKit','telescope','books','herbs'])props[name]({...ctx,r:rng(h.seed+'/'+name)})
 props.finish(ctx)
 return {scene,camera}
}
