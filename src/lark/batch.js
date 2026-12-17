// Bake static furnishings into shared material batches. Keep moving objects separate.
export function batch(T,room,door){
 room.updateMatrixWorld(true)
 const groups=new Map()
 const remove=[]
 room.traverse(obj=>{
 if(!obj.isMesh||obj.material.transparent)return
 for(let p=obj;p;p=p.parent)if(p===door||p.name==='journal'||p.name==='orange')return
 const m=obj.material
 const key=[m.type,m.side,m.map?.uuid,m.bumpMap?.uuid].join('/')
 if(!groups.has(key))groups.set(key,{m,positions:[],normals:[],uv:[],colors:[],idx:[]})
 const b=groups.get(key),g=obj.geometry.clone().applyMatrix4(obj.matrixWorld)
 const off=b.positions.length/3
 for(const [key,field] of [['position','positions'],['normal','normals'],['uv','uv']])
 for(const x of g.attributes[key].array)b[field].push(x)
 for(let i=0;i<g.attributes.position.count;i++)b.colors.push(m.color.r,m.color.g,m.color.b)
 if(g.index){for(const x of g.index.array)b.idx.push(x+off)}
 else for(let i=0;i<g.attributes.position.count;i++)b.idx.push(off+i)
 remove.push(obj);g.dispose()
 })
 remove.forEach(o=>o.removeFromParent())
 for(const b of groups.values()){
 const g=new T.BufferGeometry(),m=b.m.clone()
 m.vertexColors=true;m.color.set(0xffffff)
 for(const [key,data,size] of [['position',b.positions,3],['normal',b.normals,3],['uv',b.uv,2],['color',b.colors,3]])
 g.setAttribute(key,new T.Float32BufferAttribute(data,size))
 g.setIndex(b.idx)
 const a=new T.Mesh(g,m);a.castShadow=a.receiveShadow=!m.isMeshBasicMaterial;room.add(a)
 }
}
