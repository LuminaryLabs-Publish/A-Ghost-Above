export function desk({T,h,scene,box,mesh,rod,ball,mat,wood,ink,gold,cloth,glow,cream,group,cyl,r,texture,add,S}){
 for(let i=0;i<6;i++)box(0,.754,-.317+i*.165,2.6,.09,.163,wood)
 box(0,.802,.21,1.29,.007,.68,cloth)
 for(const z of [-.107,.525])box(0,.807,z,1.23,.002,.003,gold)
 for(const x of [-.616,.616])box(x,.807,.21,.003,.002,.634,gold)

}
export function journalKit({T,h,scene,box,mesh,rod,ball,mat,wood,ink,gold,cloth,glow,cream,group,cyl,r,texture,add,S}){
 const journal=group(0,.939,.236);journal.name='journal';journal.rotation.x=.56
 box(0,-.028,0,.578,.032,.372,mat(0x42241e),journal)
 for(let side of [-1,1]){
 let page=group(side*.137,0,0,journal);page.rotation.z=side*.071
 box(0,-.01,0,.27,.031,.344,cream,page)
 const print=texture(540,688,(c,w,H)=>{
 c.fillStyle='#f4ddb1';c.fillRect(0,0,w,H);c.strokeStyle='#ad7345';c.lineWidth=2;c.strokeRect(28,28,484,632);c.textAlign='center';c.fillStyle='#432b22'
 if(side===1){c.font='bold 43px serif';['New Game','Load Game','Settings','Credits'].forEach((t,i)=>c.fillText(t,270,210+i*97));c.fillText('✦',270,113)}
 else{c.font='bold 47px serif';c.fillText('A Ghost Above',270,160);c.font='italic 24px serif';c.fillText('Before the Sky',270,585)
 for(let d of [42,106,141]){c.beginPath();c.arc(270,366,d,0,7);c.stroke()}
 for(let i=0;i<32;i++){let a=i*Math.PI/16;c.beginPath();c.moveTo(270+Math.cos(a)*47,366+Math.sin(a)*47);c.lineTo(270+Math.cos(a)*(i%4?90:165),366+Math.sin(a)*(i%4?90:165));c.stroke()}}
 })
 mesh(new T.PlaneGeometry(.269,.343),mat(0xffffff,{map:print}),0,.006,0,page).rotation.x=-Math.PI/2
 }

}
export function orange({T,h,scene,box,mesh,rod,ball,mat,wood,ink,gold,cloth,glow,cream,group,cyl,r,texture,add,S}){
 const fruit=ball(-S*.424,.889,.302,.085,.082,.085,mat(0xec5907));fruit.name='orange'
 ball(-S*.31,1.05,.02,.56,.11,.24,mat(0x547537),fruit).rotation.z=-.38

}
export function lampKit({T,h,scene,box,mesh,rod,ball,mat,wood,ink,gold,cloth,glow,cream,group,cyl,r,texture,add,S}){
 const lamp=group(-S*.69,.8,-.035);lamp.name='lamp'
 cyl(0,.02,0,.137,.04,gold,lamp,.15);cyl(0,.32,0,.016,.6,gold,lamp)
 for(let y of [.075,.145,.45,.63])ball(0,y,0,.04,.076,.04,gold,lamp)
 ball(0,.51,0,.105,.082,.105,glow,lamp)
 cyl(0,.61,0,.075,.17,mat(h.shade,{roughness:.23}),lamp,.195);cyl(0,.525,0,.2,.015,gold,lamp);cyl(0,.51,0,.191,.009,glow,lamp)
 add(lamp,new T.PointLight(0xffae51,1.6,2),0,.425,0)

}
export function telescope({T,h,scene,box,mesh,rod,ball,mat,wood,ink,gold,cloth,glow,cream,group,cyl,r,texture,add,S}){
 const scope=group(S*.59,.8,-.063);scope.name='telescope'
 for(let j=0;j<3;j++)rod(scope,[0,.37,0],[.176*Math.sin(j*2.094),0,.176*Math.cos(j*2.094)],.013,gold)
 ball(0,.37,0,.048,.048,.048,ink,scope)
 const barrel=group(0,.432,0,scope);barrel.rotation.z=-S*1.13;barrel.rotation.y=S*.47
 cyl(0,0,0,.054,.45,gold,barrel);cyl(0,-.276,0,.03,.135,ink,barrel)
 for(let y of [-.33,-.22,-.156,.16,.235])cyl(0,y,0,y<-.3?.041:.061,.025,y===.16?ink:gold,barrel)

}
export function books({T,h,scene,box,mesh,rod,ball,mat,wood,ink,gold,cloth,glow,cream,group,cyl,r,texture,add,S}){
 for(let i=0;i<4;i++){
 let b=group(S*.865,.836+i*.073,.277);b.rotation.y=r()*.55
 box(0,0,0,.32,.061,.226,cream,b)
 for(let y of [-.032,.032])box(0,y,0,.34,.009,.244,i%2?cloth:wood,b)
 box(0,0,.116,.34,.065,.02,i%2?cloth:wood,b)
 for(let x of [-.125,.125])box(x,0,.127,.011,.064,.002,gold,b)
 }

}
export function herbs({T,h,scene,box,mesh,rod,ball,mat,wood,ink,gold,cloth,glow,cream,group,cyl,r,texture,add,S}){
 for(let j=0;j<2;j++){
 let plant=group((j?1:-1)*(1.04+r()*.18),.87,h.plan.depth+.12)
 cyl(0,.081,0,.1,.16,wood,plant,.073)
 for(let i=0;i<20;i++){
 let ang=i*2.4,y=.17+r()*.34,x=.155*Math.cos(ang),z=.135*Math.sin(ang)
 rod(plant,[0,.14,0],[x,y,z],.003,ink)
 ball(x,y,z,.043,.101,.018,mat(i%2?0x526636:0x315142),plant).rotation.set(.3,ang,Math.sin(ang)*1.24)
 }}

}
export function finish({T,h,scene,box,mesh,rod,ball,mat,wood,ink,gold,cloth,glow,cream,group,cyl,r,texture,add,S}){
 const shade=texture(128,128,c=>{let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#1a0904e6');g.addColorStop(.58,'#13070877');g.addColorStop(1,'#00000000');c.fillStyle=g;c.fillRect(0,0,128,128)})
 function ao(x,z,w,d,y=.808){
 let o=mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}),x,y,z);o.rotation.x=-1.571}
 ao(-S*.424,.31,.235,.17);ao(0,.33,.84,.41);ao(-S*.69,-.035,.51,.44,.801);ao(S*.865,.28,.56,.42,.801)
 for(let x of [-1.17,1.17]){
 box(x,.38,.04,.14,.73,.82,wood)
 for(let j=0;j<3;j++){
 box(x,.59-j*.22,.537,.32,.206,.072,wood)
 ball(x,.59-j*.22,.591,.032,.032,.028,gold)
 }}
 box(0,.665,.476,2.44,.13,.09,wood)
 box(0,.66,.53,1.4,.012,.008,gold)
 const mug=group(-S*.91,.803,.312)
 cyl(0,.077,0,.078,.15,cream,mug,.065)
 cyl(0,.153,0,.071,.003,mat(0x291708),mug)
 cyl(0,.146,0,.079,.006,gold,mug)
 mesh(new T.TorusGeometry(.048,.011,10,32),cream,-S*.078,.08,0,mug)
 ao(-S*.91,.312,.28,.21,.801)
 for(let j=0;j<3;j++){
 let paper=box(-S*.44,.809+j*.001,-.002,.208,.001,.135,cream)
 paper.rotation.y=j*.11-.17
 }
 rod(scene,[-S*.535,.818,.053],[-S*.36,.818,-.031],.008,ink)
 for(let y of [.08,.12,.37,.45])cyl(-S*.69,.8+y,-.035,.025,.008,gold)
 const fruit=scene.getObjectByName('orange')
 fruit.material.bumpMap=texture(128,128,c=>{for(let i=0;i<8600;i++){c.fillStyle='hsl(0,0%,'+r()*100+'%)';c.fillRect(r()*128,r()*128,2,2)}});fruit.material.bumpScale=.003
 wood.bumpMap=wood.map;wood.bumpScale=.0018
 const pool=texture(128,128,c=>{const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#ffce76b0');g.addColorStop(.34,'#ff9b3933');g.addColorStop(1,'#ffab4500');c.fillStyle=g;c.fillRect(0,0,128,128)})
 const light=mesh(new T.PlaneGeometry(.83,.83),new T.MeshBasicMaterial({map:pool,transparent:true,blending:T.AdditiveBlending,depthWrite:false}),-S*.69,1.315,.154)
}
