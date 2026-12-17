import * as T from 'three';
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
 const warm=r()<.32
 c.fillStyle=warm?'#ffce75':'#293542';c.fillRect(x,y+13,26,40)
 const glass=c.createLinearGradient(x,y+13,x+18,y+53)
 glass.addColorStop(0,warm?'#fff2ad95':'#8da2ad70');glass.addColorStop(.46,'#0b1b2800');glass.addColorStop(1,warm?'#87372186':'#0e223180')
 c.fillStyle=glass;c.fillRect(x,y+13,26,40)
 c.fillStyle=warm?'#f8be7250':'#b6c7cf48';c.fillRect(x+2,y+15,1,35)
 c.fillStyle='#544338';c.fillRect(x+12,y+13,2,40);c.fillRect(x,y+24,26,2)
 c.fillStyle='#e1c6a8';c.fillRect(x-4,y+53,34,3)
 }}
 })
}
