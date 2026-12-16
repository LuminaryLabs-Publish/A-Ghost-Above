import {solveCoupled} from '../../NexusEngine/src/core-domains/physics/solver/index.js';

const step=1/120;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function initialHold(){
  return {version:1,grabbed:false,rail:false,power:false,open:false,complete:false,
    eye:[0,1.46,5.9],heading:0,pitch:-.04,velocity:[0,0,0],
    fruit:[.036,1.445,5.47],drift:[.002,.004,-.003],angle:0,remainder:0};
}
export function checkHold(a,s){
  if(a===undefined)return;
  const v=(p,max)=>Array.isArray(p)&&p.length===3&&p.every(x=>Number.isFinite(x)&&Math.abs(x)<=max);
  const inside=p=>v(p,7)&&Math.abs(p[0])<=1.4&&p[1]>=0&&p[1]<=2.6&&p[2]>=0&&p[2]<=6.4;
  const n=s.journey?.choices?.length;
  if(a?.version!==1||!Number.isFinite(a.remainder)||a.remainder<0||a.remainder>=step||!Number.isInteger(n)||
     !['grabbed','rail','power','open','complete'].every(k=>typeof a[k]==='boolean')||
     !inside(a.eye)||!inside(a.fruit)||!v(a.velocity,6)||!v(a.drift,12)||
     ![a.heading,a.pitch,a.angle].every(Number.isFinite)||Math.abs(a.pitch)>1.5||
     (a.rail&&!a.grabbed)||(n>0&&!a.rail)||(a.power&&n<2)||(n>2&&!a.power)||
     (a.open&&n<4)||(a.complete&&!a.open)||(!a.complete&&(n>4||s.reality!==0||s.id!==2713||
       (s.flight&&(s.flight.status!=='flight'||s.flight.route)))))
    throw Error('Invalid Kestrel hold');
}
// The hold supplies contact planes. Core resolves impacts, friction and rebound.
export function integrateFruit(a,seconds){
  const count=Math.floor((a.remainder+seconds)/step+1e-9);
  a.remainder=Math.max(0,a.remainder+seconds-count*step);
  for(let tick=0;tick<count;tick++){
    const p=a.fruit,v=a.drift,contacts=[];
    if(a.power)v[1]-=9.81*step;
    for(let i=0;i<3;i++){
      const min=[-.77,.065,.23][i],max=[.77,2.36,6.22][i],next=p[i]+v[i]*step;
      if(next>=min&&next<=max)continue;
      const normal=[0,0,0];
      normal[i]=next<min?1:-1;
      p[i]=next<min?min:max;
      contacts.push({a:'hold',b:'fruit',normal,restitution:a.power?.38:.82,
        threshold:.14,friction:a.power&&i===1?.25:0});
    }
    if(contacts.length){
      const result=solveCoupled({step,bodies:[
        {id:'hold',position:[0,0,0],velocity:[0,0,0],inverseMass:0},
        {id:'fruit',position:p,velocity:v,inverseMass:1/.18}
      ],contacts});
      if(!result.ok){a.drift=[0,0,0];continue}
      const body=result.bodies.find(b=>b.id==='fruit');
      a.fruit=body.position;a.drift=body.velocity;
    }else for(let i=0;i<3;i++)p[i]+=v[i]*step;
    a.angle+=step*(a.power?Math.hypot(a.drift[0],a.drift[2])/.041:.35);
  }
}
export function walkHold(a,dt,x,z,y,brake){
  const v=a.velocity,p=a.eye,c=Math.cos(a.heading),d=Math.sin(a.heading);
  const axes=[x*c+z*d,y,z*c-x*d];
  for(let i=0;i<3;i++){
    if(brake)v[i]=0;
    else if(a.power)v[i]=i===1?clamp((1.55-p[i])*5,-1,1):axes[i]*1.43;
    else v[i]=clamp(v[i]+axes[i]*dt*1.8,-1.55,1.55);
    const next=p[i]+v[i]*dt;
    p[i]=clamp(next,[-.54,.67,.74][i],[.54,1.94,6.06][i]);
    if(next!==p[i])v[i]=0;
  }
}
