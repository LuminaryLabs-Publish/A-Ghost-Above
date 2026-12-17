import { finish, floodLook, lantern } from "./visual-language.js";
import * as T from "three";
import { solid } from "./models.js";
import { V } from "./geo.js";
import { staging } from "kits/staging.js";
import { threadwater, isSkiffBeat } from "./lark-geography.js";
import { sheetKey, threadwaterSkiffKit } from "./threadwater-skiff.js";
import { mountThreadwaterSkiff } from "./threadwater-skiff-model.js";
const iron = 0x26354b,
  brass = 0xc58545,
  canvas = 0xefe1b7,
  oak = 0x74503a,
  sea = 0x298a88;
export function company(planet, world, s, w, beats) {
  const zone =
    w.id === 2714 && w.reality === 2
      ? "lamp"
      : w.id === 2713
        ? ["rain", "city", "salt"][w.reality]
        : null;
  const root = new T.Group();
  planet.add(root);
  const players = [];
  const waterState = floodLook(s.journey.choices);
  if (!zone) return root;
  const cast = staging({
    seed: s.seed,
    beats,
    zone,
    choices: s.journey.choices,
  });
  function place(x, z) {
    const g = new T.Group(),
      n = world.site(x, z);
    root.add(g);
    g.position.copy(world.pos(n));
    g.quaternion.setFromUnitVectors(V(0, 1, 0), n);
    return g;
  }
  const materialKind = c => c===brass?'brass':c===iron?'iron':c===oak?'oak':c===canvas?'cloth':'ceramic';
  const part=(g,geo,c,x,y,z)=>finish(solid(g,geo,c,x,y,z),materialKind(c));
  const box = (g, c, x, y, z, a, b, d) => part(g,new T.BoxGeometry(a,b,d),c,x,y,z);
  const tube = (g, c, x, y, z, r, h, r2 = r) => part(g,new T.CylinderGeometry(r,r2,h,12),c,x,y,z);
  const wheel = (g, r, y) => part(g,new T.TorusGeometry(r,.055,8,32),brass,0,y,0);
  const joint = (g,x,y,z,r) => tube(g,brass,x,y,z,r,.082).rotateX(Math.PI/2);
  const lensCase = (g,y,r) => {
    joint(g,0,y,.105,r);joint(g,0,y,.16,r*.82);
  };
  const ball = (g, c, x, y, z, a, b = a, d = a) => {
    const o = solid(g, new T.SphereGeometry(1, 12, 9), c, x, y, z);
    o.scale.set(a, b, d);
    return o;
  };
  for (const {
    site,
    actor,
    point: [x, z],
    appearance: a,
    prop,
    answer,
  } of cast) {
    const isSkiff = isSkiffBeat({site, prop, zone});
    const g = isSkiff ? place(...threadwater.boat) : place(x + 2.4, z - 1.1);
    g.name = site;
    const hit = answer !== null;
    const shelter = () => {
      for (const side of [-1, 1])
        tube(g, oak, side * 1.34, 1.22, 0, 0.075, 2.44);
      box(g, hit ? sea : canvas, 0, 2.38, 0, 3.3, 0.15, 2.2).rotation.x = 0.19;
      box(g, oak, 0, 0.82, 0, 2.8, 0.12, 1.1);
      for(const side of [-1,1]){
        box(g,iron,side*1.34,.2,0,.24,.3,.3);
        joint(g,side*1.34,1.83,.084,.093);
      }
      lantern(g,-1.16,2.19,.38,0xffce88,.72);
    };
    if (isSkiff) {
      const dock = place(...threadwater.bank);
      dock.name = threadwater.id + "/landing";
      for(let i=0;i<37;i++) box(dock, i%4===0 ? 0x735949 : oak, .22+i*.54,.20, .0,.52,.16,2.2);
      for(let i=0;i<5;i++) for(const side of [-1,1]) tube(dock,iron,i*4.9,-2.5,side*1.03,.23,5.7);
      for(const at of [1.1,18.5]){tube(dock, oak, at,.65,-.86,.18,1.05);box(dock, iron, at,.94,-.86,.53,.10,.13);}
      // The sail tackle terminates at a visible bank-side capstan, not at the ship.
      const capstan=place(threadwater.bank[0]-.7,threadwater.bank[1]-.42);
      capstan.name=threadwater.id+"/sail-tackle";
      tube(capstan,iron,0,.16,0,.32,.28,.43);tube(capstan,oak,0,.50,0,.21,.61,.29);
      tube(capstan,brass,0,.81,0,.30,.10,.30);
      for(let i=0;i<4;i++)tube(capstan,oak,0,.83,0,.045,1.0).rotateZ(Math.PI/2).rotateOnWorldAxis(V(0,1,0),i*Math.PI/4);
      lantern(capstan,0,.97,0,0xffcb88,.78);
      const b=world.pos(world.site(...threadwater.boat),.5), tip=b.sub(dock.position).applyQuaternion(dock.quaternion.clone().invert());
      const line=new T.CatmullRomCurve3([V(18.5,.95,-.86),V((18.5+tip.x)*.5,(.95+tip.y)*.5-.21,-.4),tip]);
      solid(dock,new T.TubeGeometry(line,10,.035,6,false),0xc9ac78);
      const beacon=place(...threadwater.ridge);beacon.name=threadwater.id;
      for(let i=0;i<3;i++)solid(beacon,new T.TorusGeometry(3.4-i*.44,.31,7,18,Math.PI),i===0?iron:oak,i*2.8,1.5,-i*.8).rotation.y=-.36;
      tube(beacon,iron,0,5.1,0,.76,10.2,1.16);box(beacon,brass,0,10.4,0,1.45,1.2,1.45);
      g.rotateY(-Math.PI/2 + .29);
      const start = beats.findIndex(b => b.site === site && b.zone === zone);
      const { skiff: recipe } = threadwaterSkiffKit.execute({
        stage: { site, prop, zone, point: threadwater.bank }, downstream: beats.slice(start + 1, start + 5),
      });
      root.userData.skiff = {
        center: world.site(...threadwater.bank),
        ...mountThreadwaterSkiff(g, recipe, answer),
      };
    } else switch (prop) {
      case "boat":
      case "ferry":
        ball(g, oak, 0, 0.32, 0, 1.85, 0.47, 0.68);
        tube(g, iron, 0, 1.98, 0, 0.052, 3.6);
        if (answer !== 1)
          solid(
            g,
            new T.CircleGeometry(1.26, 3),
            canvas,
            0.46,
            2.31,
            0.08,
          ).rotation.z = 0.5;
        break;
      case "aerial":
      case "beacon":
      case "column": {
        const h = prop === "beacon" ? 15 : 5;
        tube(g, prop === "beacon" ? canvas : iron, 0, h / 2, 0, 0.58, h, 1.3);
        for (const y of [0.32, 0.78, 1]) tube(g, brass, 0, h * y, 0, 1.04, 0.3);
        ball(g, answer === 0 ? iron : 0xffd089, 0, h + 0.68, 0, 0.75);
        for(const y of [.47,.89])lensCase(g,h*y,.22);
        if(answer!==0)lantern(g,0,h+.61,.70,0xffc783,1.4);
        tube(g, iron, 0, h + 1.65, 0, 0.04, 0.94, 1.12);
        break;
      }
      case "nest":
        tube(g, oak, 0, 1.15, 0, 0.22, 2.3, 0.42);
        for (let k = 0; k < 6; k++)
          ball(
            g,
            0x59714c,
            Math.cos(k),
            2.9,
            0.89 * Math.sin(k),
            1.08,
            0.8,
            1.02,
          );
        ball(g, brass, 0, 1.97, 0.47, 0.52, 0.18, 0.5);
        for (let k = -1; k <= 1; k++)
          ball(g, canvas, 0.18 * k, 2.12, 0.6, 0.092, 0.14, 0.1);
        break;
      case "pump":
      case "wheel": {
        const station=prop==='wheel', spent=station&&waterState.wheel==='spent', y=1.12;
        box(g, oak,0,.86,-.42,1.64,1.72,.74);
        box(g,iron,0,.14,-.38,1.92,.24,1.14);
        box(g,iron,0,1.72,-.43,1.82,.12,.78);
        for(const x of [-.62,.62]){
          tube(g,iron,x,.75,-.01,.085,1.42);
          joint(g,x,.24,.082,.11);joint(g,x,1.44,.082,.11);
        }
        // The missing axle is a real opening in the hub assembly, not a caption.
        wheel(g,.29,y);
        if(!spent){
          joint(g,0,y,.11,.22);joint(g,0,y,.22,.11);
          const usable=station ? waterState.wheel==='repaired' : true;
          const rim=wheel(g,usable?.8:.63,y);
          rim.material.color.setHex(usable?brass:0x806649);
          for(let k=0;k<(usable?6:2);k++){
            const spoke=box(g,brass,0,y,.08,usable?1.53:1.13,.058,.062);
            spoke.rotation.z=k*Math.PI/6;
          }
          if(usable)lantern(g,.54,1.57,.12,0xffce88,.61);
        }else{
          // Ring left open; detached rim rests against the base casting.
          const loose=wheel(g,.57,.6); loose.position.x=.68;loose.position.z=.26;loose.rotation.set(.32,-.26,-.19);
          box(g,iron,-.53,.43,.14,.26,.17,.13).rotation.z=.36;
        }
        g.userData.wheelState=station?waterState.wheel:'pump';
        break;
      }
      case "bell": {
        for(const x of [-1.03,1.03]){
          box(g,iron,x,.19,0,.54,.36,.64);
          tube(g,oak,x,1.7,0,.112,3.15);
          joint(g,x,2.89,.14,.13);
        }
        box(g,oak,0,3.22,0,2.38,.23,.32);
        for(const side of [-1,1]){
          const x=side*.50;
          tube(g,iron,x,2.79,0,.051,.61);
          tube(g,brass,x,2.31,0,.18,.58,.39);
          tube(g,brass,x,1.99,0,.42,.095);
          ball(g,iron,x,1.95,0,.082);
        }
        lantern(g,1.03,1.76,.19,0xfbd19c,.72);
        break;
      }
      case "pool":
      case "well": {
        const well=prop==='well';
        tube(g,iron,0,.12,0,1.37,.64);
        const basin=part(g,new T.TorusGeometry(1.15,.15,8,34),iron,0,.49,0);
        basin.rotateX(Math.PI/2);
        const pool=tube(g,sea,0,.425,0,1.12,.04);
        pool.material.roughness=.23;
        pool.material.emissive.setHex(well?0x1b2438:0x17383a);
        pool.material.emissiveIntensity=.55;
        for(let i=0;i<8;i++){
          const a=i*Math.PI/4;
          tube(g,brass,1.15*Math.cos(a),.529,1.15*Math.sin(a),.032,.023);
        }
        if(well){
          for(const x of [-.85,.85])tube(g,oak,x,1.13,-.25,.103,2.1);
          box(g,oak,0,2.17,-.25,2.09,.19,.24);
          joint(g,0,1.96,-.14,.27);
          lantern(g,.85,1.71,-.075,0xffcf8d,.7);
        }else if(hit)tube(g,brass,.99,.85,0,.045,1.6);
        break;
      }
      case "tent":
      case "camp": {
        // The same rib, strap and transit-light construction as the quay shelters.
        const fabric=part(g,new T.ConeGeometry(2.18,2.68,5),canvas,0,1.34,0);
        fabric.rotation.y=Math.PI/5;
        for(let i=0;i<5;i++){
          const a=i/5*Math.PI*2+Math.PI/5;
          tube(g,oak,2.25*Math.cos(a),.12,2.25*Math.sin(a),.053,.26);
          const rail=new T.CatmullRomCurve3([V(0,2.73,0),V(1.14*Math.cos(a),1.26,1.14*Math.sin(a)),V(2.2*Math.cos(a),.045,2.2*Math.sin(a))]);
          part(g,new T.TubeGeometry(rail,5,.027,4,false),brass,0,0,0);
        }
        box(g, iron,0,.7,1.2,.75,1.45,.2);
        lantern(g,.80,1.17,1.42,0xffad6b,.87);
        ball(g,iron,0,.16,2.55,.45,.24,.42);
        break;
      }
      default:
        shelter();
        for (let j = 0; j < 7; j++) {
          if (prop === "laundry")
            box(
              g,
              [canvas, sea, brass][j % 3],
              (j - 3) * 0.38,
              1.72,
              0.14,
              0.34,
              0.82,
              0.04,
            );
          else if (prop === "shelf")
            box(
              g,
              j % 2 ? iron : brass,
              (j - 3) * 0.34,
              1.23,
              0,
              0.24,
              0.74,
              0.38,
            );
          else if(prop === "stove"){
            if(j===0){
              tube(g,iron,.08,.94,0,.39,.24); ball(g,iron,.08,1.14,0,.35,.27,.35);
              joint(g,.08,1.14,.21,.24);box(g,brass,.08,1.44,0,.21,.075,.08);
              tube(g,brass,.46,1.14,.06,.043,.22).rotateZ(-.58);
            }
          } else
            ball(
              g,
              0xf68d29,
              (j - 3) * 0.32,
              1.01,
              0,
              0.15,
            );
        }
    }
    const flooded =
      zone === "city" &&
      ((prop === "stall" && waterState.market) ||
        (prop === "shelf" && waterState.archive));
    if(flooded){
      const wet=box(g,0x387782,0,.44,0,4.4,.81,4.8);
      Object.assign(wet.material,{transparent:true,opacity:.69,depthWrite:false,roughness:.36});
      for(let i=0;i<3;i++)box(g,0xa4c6c0,.20-i*.24,.854,1.31-i*.91,2.9+i*.17,.006,.036);
    }
    if (["Radio", "Vale", "The Architects"].includes(actor)) continue;
    const person = place(x - 1.15, z - 0.35),
      body = new T.Group();
    person.add(body);
    body.scale.setScalar(actor === "Fen" ? 0.79 : a.height);
    const c = actor === "The Ghost" ? 0x94cfd3 : a.coat;
    const arms = [];
    for (const sign of [-1, 1]) {
      tube(body, iron, 0.11 * sign, 0.48, 0, 0.106, 0.84, 0.082);
      box(body, 0x241c19, 0.11 * sign, 0.077, 0.046, 0.18, 0.148, 0.32);
      const arm = new T.Group();
      arm.position.set(0.254 * sign, 1.36, 0);
      body.add(arm);
      tube(arm, c, 0, -0.246, 0, 0.09, 0.51, 0.07);
      ball(arm, a.skin, 0, -0.56, 0.046, 0.067, 0.097, 0.073);
      arms.push(arm);
    }
    tube(body, c, 0, 1.04, 0, 0.246, 0.81, 0.3);
    tube(body, brass, 0, 0.94, 0, 0.285, 0.07);
    const head = new T.Group();
    head.position.y = 1.59;
    body.add(head);
    ball(head, a.skin, 0, 0, 0, 0.165, 0.218, 0.17);
    ball(head, 0x302422, 0, 0.094, -0.048, 0.188, 0.154, 0.184);
    for (const sign of [-1, 1])
      ball(head, iron, 0.066 * sign, 0.015, 0.155, 0.017, 0.013, 0.012);
    ball(head, a.skin, 0, -0.011, 0.166, 0.029, 0.036, 0.031);
    tube(body, canvas, 0, 1.39, 0, 0.218, 0.114, 0.262);
    players.push({ person, head, arms, phase: a.phase });
  }
  root.userData.animate = (t, base) => {
    const near =
      base.distanceToSquared(world.pos(world.site(12, -54))) < 320 * 320;
    root.visible = near;
    if (!near) return;
    root.userData.skiff?.refresh(t, s.profile.memory[sheetKey]);
    for (const { person, head, arms, phase } of players) {
      const delta = base.clone().sub(person.position);
      if (delta.lengthSq() > 30 * 30) continue;
      const close = delta.lengthSq() < 49;
      person.children[0].rotation.y = Math.atan2(delta.x, delta.z);
      head.rotation.x = 0.08 * Math.cos(2 * t + phase);
      arms[0].rotation.x = close
        ? -0.94 + 0.27 * Math.sin(t * 2 + phase)
        : 0.09;
      arms[1].rotation.z = 0.13 + 0.09 * Math.sin(2 * t + phase);
    }
  };
  return root;
}
