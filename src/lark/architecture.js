export function shell(ctx,plan){
 const {T,box,mesh,rod,ball,mat,wood,ink,gold,cloth,scene,group,cyl,r,texture}=ctx
 const {width:w,style:k,depth:z,apex:A}=plan,post=plan.metal?ink:wood
 const surface=texture(512,512,(c,w,h)=>{
 c.fillStyle='#d2b99a';c.fillRect(0,0,w,h)
 for(let i=0;i<46000;i++){c.fillStyle=r()<.5?'#27140918':'#fff3d222';c.fillRect(r()*512,r()*512,1+r()*3,1+r()*2)}
 for(let j=0;j<16;j++)for(let i=0;i<12;i++){
 c.strokeStyle='#56311532';c.lineWidth=1.6;c.beginPath();c.ellipse(i*45+22*(j%2),j*32,9,15,0,0,7);c.stroke()}
 })
 const plaster=mat(plan.wall,{map:surface,bumpMap:surface,bumpScale:.006})
 const s=new T.Shape();s.moveTo(-3.1,-1);s.lineTo(3.1,-1);s.lineTo(3.1,5);s.lineTo(-3.1,5);s.closePath()
 const base=.86,cy=(A+base)/2,b=(A-base)/2,round=k===0||k===6,arch=k===1||k===5||k===7
 const profile=[]
 if(round){
 for(let i=0;i<80;i++){let a=i*Math.PI/40;profile.push([w*Math.cos(a),cy+b*Math.sin(a)])}
 }else{
 profile.push([-w,base],[w,base])
 if(arch)for(let j=0;j<=36;j++){let a=j*Math.PI/36;profile.push([w*Math.cos(a),A-.69+.69*Math.sin(a)])}
 else if(k===3)profile.push([w,A-.57],[0,A],[-w,A-.57])
 else if(k===9)profile.push([w,A-.47],[w-.45,A],[-w+.45,A],[-w,A-.47])
 else profile.push([w,A],[-w,A])
 }
 const hole=new T.Path(profile.map(([x,y])=>new T.Vector2(x,y)));hole.closePath();s.holes.push(hole)
 mesh(new T.ExtrudeGeometry(s,{depth:.14,bevelEnabled:false}),plaster,0,0,z-.14)
 const beam=(x,y,X,Y,d,m=post,off=.055)=>rod(scene,[x,y,z+off],[X,Y,z+off],d,m)
 for(let j=0;j<profile.length;j++){
 let [x,y]=profile[j],[X,Y]=profile[(j+1)%profile.length]
 beam(x,y,X,Y,.081,post,.018);beam(x,y,X,Y,.014,gold,.095)
 }
 function bars(xs,thick){
 for(let x of xs){
 let h=round?b*Math.sqrt(1-(x/w)**2):0
 const top=round?cy+h:arch?A-.69+.69*Math.sqrt(1-(x/w)**2):k===3?A-.57*Math.abs(x/w):A
 beam(x,round?cy-h:base,x,top,thick)
 }}
 if(k===0){bars([-.52,.52],.019);beam(-w,cy,w,cy,.016)}
 if(k===1||k===7){
 beam(-w,A-.69,w,A-.69,.043)
 for(let i=1;i<8;i++)beam(0,A-.69,w*Math.cos(i*Math.PI/8),A-.69+.69*Math.sin(i*Math.PI/8),.013)
 if(k===1)bars([-.57,.57],.03)
 else{for(let x of [-.92,.92])beam(x,base,x,A-.69,.087);bars([-.4,.4],.018)}
 }
 if(k===2||k===8){
 bars(Array.from({length:6},(_,i)=>w*(i-2.5)/3.5),.018)
 for(let y=base+.41;y<A;y+=.41)beam(-w,y,w,y,.018)
 if(k===8)for(let x of [-w*.72,w*.72])beam(x,base,x,A,.069)
 }
 if(k===3){bars([-.98,0,.98],.046);for(let x of [-1,1])beam(0,A+.26,x*3,A-.96,.112)}
 if(k===4){bars([-.97,.97],.077);beam(-w,A-.36,w,A-.36,.048)
 for(let x of [-w,w]){const g=group(x,0,z+.045);g.rotation.y=-Math.sign(x)*.96
 for(let j=0;j<18;j++)box(-Math.sign(x)*.285,base+j*.084,0,.57,.074,.048,wood,g).rotation.x=.35}}
 if(k===5){bars([0],.106);for(let x of [-.66,.66]){beam(x,base,x,A-.15,.024);beam(x-.62,A-.88,x+.62,A-.88,.022)}}
 if(k===6){for(let j=0;j<16;j++){let a=j*Math.PI/8;beam(w*.72*Math.cos(a),cy+.72*b*Math.sin(a),w*Math.cos(a),cy+b*Math.sin(a),.018)}
 for(let j=0;j<64;j++){let a=j*Math.PI/32,v=a+Math.PI/32;beam(w*.72*Math.cos(a),cy+.72*b*Math.sin(a),w*.72*Math.cos(v),cy+.72*b*Math.sin(v),.017,gold)}}
 if(k===9){bars([-.7,.7],.038);beam(-w,cy,w,cy,.013);for(let x of [-1,1])beam(.7*x,A-.42,1.36*x,A-.42,.025)}
 box(0,.79,z+.073,7,.13,.36,wood)
 box(0,.4,z+.039,7,.74,.09,wood)
 for(let x=-3;x<=3;x+=.34)box(x,.41,z+.11,.042,.72,.066,post)
 for(let j=0;j<24;j++)box(0,-.017,3.43-j*.19,6.2,.05,.187,wood)
 const span=3.54-z
 box(-3,1.6,z+span/2,.2,3.2,span,plaster)
 box(3,1.6,(z+1.25)/2,.2,3.2,1.25-z,plaster)
 box(3,1.6,3.145,.2,3.2,.79,plaster)
 box(3,2.75,2,.2,.9,1.5,plaster)
 for(const Z of [1.25,2.75])box(3,1.17,Z,.27,2.34,.09,wood)
 box(3,2.34,2,.27,.11,1.6,wood)
 const door=group(3,0,2);door.name='frontDoor'
 box(0,1.147,0,.075,2.29,1.48,wood,door)
 for(const X of [-.05,.05]){
 for(const y of [.53,1.64])for(let d of [-.324,.324]){
 box(X,y,d,.034,.9,.57,gold,door)
 box(X*1.3,y,d,.019,.86,.53,cloth,door)
 }
 ball(X*2,1.07,.54,.065,.065,.065,gold,door)
 }
 box(3,2.66,2,.32,.1,.65,ctx.glow)
 box(0,3.35,1.3,6.52,.22,4.82,wood)
 for(let s of [-1,1])box(s*1.58,3.91,1.3,3.41,.16,4.95,ink).rotation.z=-s*.32
 box(-2,4.02,2,.5,1.86,.55,wood)
 box(0,1.5,3.32,1.65,1.04,.08,wood)
 box(0,1.5,3.27,1.54,.95,.04,cloth)
 for(let j=0;j<14;j++)box(-.7+j*.107,1.37,3.236,.076,.12+r()*.54,.01,gold)

 box(0,3.22,1.3,6,.12,4.6,wood);box(0,1.6,3.44,6,3.2,.12,plaster)
 for(let d of [-1,1]){
 box(d*(w+.17),1.5,z+.057,.115,3,.15,wood)
 if(plan.drapes)curtain(ctx,d*(w+.015),z+.24,d)
 else shelves(ctx,d*(w+.59),z+.27,d)
 }
}
export function curtain({T,mesh,cloth,box,gold},x,z,d){
 const g=new T.PlaneGeometry(1,1,100,34),p=g.attributes.position
 for(let i=0;i<p.count;i++){
 const u=p.getX(i)+.5,v=p.getY(i)+.5,pinch=Math.sin(v*Math.PI)
 p.setXYZ(i,x+d*((u-.34)*(.99-.53*pinch)+.22*pinch),.19+2.65*v,z+.074*Math.cos(49*u)+.013*Math.sin(97*u)+.12*(1-v))
 }
 g.computeVertexNormals();cloth.side=T.DoubleSide;mesh(g,cloth,0,0,0)
 box(x+d*.29,1.5,z+.148,.52,.052,.054,gold)
}
export function shelves({box,wood,mat,gold,r,group},x,z,d){
 const g=group(x,0,z)
 const bindings=[0x53271d,0x243a39,0x663c26,0x293546,0x6c502e].map(v=>mat(v))
 for(let j=0;j<5;j++){
 let y=.54+j*.406;box(0,y,0,.85,.046,.34,wood,g)
 for(let x=-.36;x<.36;){
 let w=.035+r()*.062,h=.22+r()*.15
 box(x,y+h/2+.024,0,w,h,.21,bindings[Math.floor(r()*5)],g)
 for(let q of [.22,.81])box(x,y+.024+h*q,.107,w,.006,.006,gold,g)
 x+=w+.008
 }}
}
