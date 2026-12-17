import {test} from 'node:test'
import {readFileSync} from 'node:fs'
globalThis.LARK_SOURCE=readFileSync(new URL('../content/lark.nexus',import.meta.url),'utf8')
const {produce,walker}=await import('../src/lark/world.js')
import assert from 'node:assert/strict'
test('Lark desk to all bridges and back across ten seeds', async()=>{
for(let i=1;i<=10;i++){
 const seed=String(i).padStart(2,'0'),{outputs:{world:w},receipt}=await produce(seed)
 assert.equal(receipt.digest,(await produce(seed)).receipt.digest)
 const {use,state:p,step,solid}=walker(w)
 use()
 function go(x,z){
 for(let j=0;j<4000;j++){
 const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)
 if(d<.11)return
 step(.025,-dz/d,dx/d,false)
 }
 throw Error(JSON.stringify([p,x,z]))
 }
 go(-19,22)
 for(const z of w.bridges){go(-19,z);go(20,z);go(-19,z)}
 go(-19,22);go(-24,22);use();assert(p.seated)
 assert(solid(-24,20));assert(solid(0,0))
 }
})
