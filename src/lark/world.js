import {bridgeOffsets} from "../lark-scale.js";
import {createFactoryService} from '../../../NexusEngine/src/core-domains/factory/services.js'
import {kit} from './home.js'
import {createSeededRandom} from '../../../NexusFactory-Kits/src/foundation/random.js'
const recipe=LARK_SOURCE
const quay={id:'quay',version:'1',inputs:{home:'object'},outputs:{world:'object'},execute({home}){
 const seed=home.seed,r=createSeededRandom(seed+'/quay'),blocks=[]
 const bridges=[...bridgeOffsets]
 for(const s of [-1,1])for(let j=-10;j<=22;j++)for(let k=0;k<10;k++){
 const x=s*(30+22*k+2*r()),z=20-j*21
 if(!k&&(bridges.includes(z)||(s<0&&j>=0&&j<=3)))continue
 const hero=k===0&&((s===1&&j===5)||(s===-1&&j===12))
 blocks.push({x,z,w:12+r()*5,d:14+r()*4,h:hero?49:9+r()*17+Math.min(k,4)*r()*11,hero})
 }
 const trees=[[-26,10],[-25,-10],[-28,-20],[-24,-35],[-33,12],[-35,-18],[-35,-32]]
 return {world:{home,seed,blocks,bridges,trees,origin:{x:-24,z:20}}}
}}
const kits={[kit.id]:kit,quay}
export const produce=seed=>createFactoryService(id=>kits[id]).openDocument(recipe).produce({seed})
export function walker({blocks,bridges,trees,origin:o,home}){
 const state={x:o.x,z:o.z+2.04,yaw:0,pitch:-.119,seated:true,door:0}
 const obstacles=[...trees.map(([x,z])=>[x,z,1,1]),...blocks.map(({x,z,w,d})=>[x,z,w/2+.48,d/2+.48])]
 function solid(x,z){
 if(Math.abs(x)>244||z>245||z< -457)return true
 if(Math.abs(x)<18.37&&!bridges.some(b=>Math.abs(z-b)<2.53))return true
 const X=x-o.x,Z=z-o.z
 if(Math.abs(X)<3.65&&Z>-1.45&&Z<3.92){
 if(Math.abs(X)<3.54&&(Math.abs(Z-home.plan.depth)<.44||Math.abs(Z-3.44)<.43))return true
 if(Z>home.plan.depth-.33&&Z<3.8&&(Math.abs(X+3)<.42||
 (Math.abs(X-3)<.42&&(Z<1.6||Z>2.4||state.door<.92))))return true
 if(Math.abs(X)<1.65&&Z<.93&&Z>home.plan.depth)return true
 if(Math.abs(X)<3&&Z<home.plan.depth+.83&&Z>home.plan.depth)return true
 }
 return obstacles.some(([a,b,u,v])=>Math.abs(x-a)<u&&Math.abs(z-b)<v)
 }
 function move(dx,dz){
 const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.09))
 for(let i=0;i<n;i++){
 if(!solid(state.x+dx/n,state.z))state.x+=dx/n
 if(!solid(state.x,state.z+dz/n))state.z+=dz/n
 }}
 function step(dt,forward,right,run){
 if(state.seated)return
 const k=dt*(run?8:3.5)/Math.max(1,Math.hypot(forward,right))
 const {yaw,x,z}=state
 const open=Math.abs(x-o.x-3)<2&&Math.abs(z-o.z-2)<1.05
 state.door=Math.min(1,Math.max(0,state.door+(open?1:-1)*dt*3.7))
 move(k*(right*Math.cos(yaw)-forward*Math.sin(yaw)),k*(-forward*Math.cos(yaw)-right*Math.sin(yaw)))
 }
 function use(){
 if(state.seated){state.seated=false;return}
 if(Math.hypot(state.x-o.x,state.z-o.z-2.04)<1.55&&state.z>o.z+.8)
 Object.assign(state,{seated:true,x:o.x,z:o.z+2.04,yaw:0,pitch:-.119})
 }
 return {state,step,use,solid,floor:()=>1.31+Math.max(0,2.5*(1-(state.x/18)**2))}
}
