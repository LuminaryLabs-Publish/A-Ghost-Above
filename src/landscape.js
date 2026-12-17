import * as T from "three";
import { cube, V, rand, noise, clamp, surfaceNormal } from "./geo.js";
const color = (h, s, l) => new T.Color().setHSL(h / 360, s, l);
export function dispose(root) {
  const materials = new Set(),
    geometry = new Set();
  root.traverse((o) => {
    if (o.geometry) geometry.add(o.geometry);
    if (o.material) materials.add(o.material);
    if (o.isInstancedMesh) o.dispose();
  });
  for (const g of geometry) g.dispose();
  for (const m of materials) {
    m.map?.dispose();
    m.normalMap?.dispose();
    m.dispose();
  }
  root.clear();
}
// One texture lookup per terrain pixel, using a seam-free world projection.
function terrainSurface(material, radius, trail) {
  const size=64,pixels=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=(y*size+x)*4, grit=rand(x,y,21,4127);
    const cluster=.5+.5*Math.sin(x*.63+Math.cos(y*.81)*1.8)*Math.cos(y*.78);
    const v=Math.floor(152+grit*65+cluster*36);
    pixels.set([v,v,v,255],i);
  }
  const grain=new T.DataTexture(pixels,size,size);
  grain.wrapS=grain.wrapT=T.RepeatWrapping;
  grain.minFilter=T.LinearMipmapLinearFilter;grain.magFilter=T.LinearFilter;
  grain.generateMipmaps=true;grain.needsUpdate=true;
  material.map=grain;
  material.onBeforeCompile=(shader)=>{
    shader.uniforms.terrainRadius={value:radius};
    shader.uniforms.trailMode={value:trail?1:0};
    shader.vertexShader='varying vec3 vSoil;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vSoil=(modelMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader='varying vec3 vSoil; uniform float terrainRadius; uniform float trailMode;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 soilUV=(vSoil.xz+vSoil.yy*vec2(.31,.57))*.27;
      float grain=texture2D(map,soilUV).r;
      float closeSoil=1.-smoothstep(65.,185.,vViewPosition.z);
      diffuseColor.rgb*=mix(1.,.71 + grain*.44,closeSoil);
      if(trailMode>.5 && vSoil.y>.96*terrainRadius && vSoil.z<8. && vSoil.z>-123.){
        float xline=12.+sin(vSoil.z*.065)*1.25;
        float edges=abs(vSoil.x-xline)+.25*(grain-.6);
        float path=(1.-smoothstep(.64,1.5,edges))*closeSoil*
          smoothstep(-123.,-113.,vSoil.z)*(1.-smoothstep(-2.,8.,vSoil.z));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.25,.196,.134)*(.78 + .23*grain),path*.65);
      }
    `);
  };
  return grain;
}
// Layered, asymmetric branch whorls. Two instanced tiers reuse this silhouette.
function firCrown(){
 const g=new T.BufferGeometry(),p=[],colors=[],ix=[],N=7;
 const rows=[[-.49,.84],[-.37,1],[-.13,.58],[.06,.64],[.29,.24],[.5,.013]];
 for(let j=0;j<rows.length;j++){
   const [y,r]=rows[j];
   for(let k=0;k<N;k++){
     const a=k*2*Math.PI/N+.21*j;
     const fan=r*(.81+.13*Math.sin(k*2.3+j*.54)+.072*Math.cos(k*4.1-j));
     p.push(Math.cos(a)*fan,y+.031*Math.sin(k*2.7+j),Math.sin(a)*fan);
     const shade=(j%2===0?.72:.96)+.14*j/rows.length+.07*Math.sin(k*4.1+j);
     colors.push(shade,shade,shade);
     if(j+1<rows.length){
       const u=j*N+k,v=j*N+(k+1)%N;
       ix.push(u,u+N,v,v,u+N,v+N);
     }
   }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 g.setIndex(ix);g.computeVertexNormals();return g;
}
export function landscape(group, world, w) {
  const { R, seed, elevation, expanded } = world,
    cache = new Map(),
    woods = new Map();
  const material = new T.MeshLambertMaterial({
    vertexColors: true,
    flatShading: false,
  });
  const grain=terrainSurface(material,R,w.id===2713&&w.reality===0);
  const stone = color(w.id===2713&&w.reality===1?220:28, 0.14, 0.37),
    soil = color(26,.28,.21), wetGravel=color(197,.18,.24),
    barkBrown=color(29,.38,.215),
    ice = color(198, 0.18, 0.9),
    sand = color(37, 0.35, w.id===2713&&w.reality===2?.63:.49),
    climate = w.suitability > 0;
  const green = color(
    climate ? 77 + w.hue * 0.18 : 28,
    climate ? 0.4 : 0.35,
    0.38,
  );
  const bark = new T.CylinderGeometry(0.5, 1, 1, 5),
    fir = firCrown(),
    farFir = expanded ? new T.CylinderGeometry(.16,1,1,7,1) : new T.ConeGeometry(1,1,6),
    copse = new T.IcosahedronGeometry(1,0),
    rock = new T.DodecahedronGeometry(1),
    foliage = new T.MeshLambertMaterial({ flatShading: true }),
    leaves = new T.MeshLambertMaterial({vertexColors:true,flatShading:false});
  const obj = new T.Object3D(),
    up = V(0, 1, 0);
  const oceanMaterial = expanded ? new T.MeshPhongMaterial({color:w.reality===1?0x39737a:0x287182, shininess:35,specular:0x335368}) : null;
  const canopy = color(122, .39, .23);
  function tile(face, x, y, size) {
    const origin=expanded?cube(face,x+size/2,y+size/2).multiplyScalar(R):V();
    const sea=[], heights=[];
    const positions = [],
      colors = [],
      indices = [],
      N = 12,
      stride = N + 1;
    const line = [], edgeNormals = new Map();
    for (let j = 0; j <= N; j++)
      for (let i = 0; i <= N; i++) {
        const n = cube(face, x + (i / N) * size, y + (j / N) * size),
          h = elevation(n);
        if (i === 0 || i === N || j === 0 || j === N)
          edgeNormals.set(j * stride + i, surfaceNormal(n, R, elevation));
        const shade = noise(n.x * 680, n.y * 680, n.z * 680, seed);
        const band = noise(n.x * 1170, n.y * 1170, n.z * 1170, seed + 17);
        const c = green
          .clone()
          .lerp(stone, clamp((h - 80) / 220, 0, 1))
          .lerp(
            ice,
            clamp(
              (h - 320) / 120 +
                Math.max(0, -n.y - 0.78) * 6 +
                (245 - w.temperature) / 80,
              0,
              1,
            ),
          );
        c.lerp(soil,clamp((band-.49)*.57,0,.23));
        c.lerp(w.water>.18?wetGravel:sand,clamp(1-h/8,0,1));
        c.multiplyScalar(.73 + shade*.44 + band*.06);
        if(expanded && h>1.8) c.lerp(canopy,world.cover(n,h)*.78);
        colors.push(c.r, c.g, c.b);
        if(expanded){heights.push(h);sea.push(...n.clone().multiplyScalar(R+.06).sub(origin).toArray());}
        positions.push(...n.multiplyScalar(R + h).sub(origin).toArray());
        const k = j * stride + i;
        if (i < N && j < N)
          indices.push(k, k + 1, k + stride, k + 1, k + stride + 1, k + stride);
      }
    for (let i = 0; i < N; i++) line.push(i);
    for (let i = 0; i < N; i++) line.push(i * stride + N);
    for (let i = N; i > 0; i--) line.push(N * stride + i);
    for (let i = N; i > 0; i--) line.push(i * stride);
    const first = positions.length / 3;
    for (let k = 0; k < line.length; k++) {
      const a = line[k],
        next = (k + 1) % line.length,
        b = line[next],
        v = V().fromArray(positions, 3 * a).add(origin);
      positions.push(...v.setLength(v.length() - size * R * 0.045).sub(origin).toArray());
      colors.push(...colors.slice(a * 3, a * 3 + 3));
      indices.push(a, first + k, b, b, first + k, first + next);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    const normals = g.getAttribute("normal");
    for (const [index, n] of edgeNormals) normals.setXYZ(index, n.x, n.y, n.z);
    const m = new T.Mesh(g, material);
    if(expanded){
      m.position.copy(origin);
      const waterIndices=[];
      for(let i=0;i<N*N*6;i+=3)
        if(heights[indices[i]]<0||heights[indices[i+1]]<0||heights[indices[i+2]]<0)
          waterIndices.push(indices[i],indices[i+1],indices[i+2]);
      if(waterIndices.length){
        const water=new T.BufferGeometry();
        water.setAttribute('position',new T.Float32BufferAttribute(sea,3));
        water.setIndex(waterIndices);water.computeVertexNormals();
        m.add(new T.Mesh(water,oceanMaterial));
      }
    }
    group.add(m);
    return m;
  }
  function forest(face, x, y, size, near, middle=false) {
    const root = new T.Group(),
      count = !expanded?78:middle?45:56,
      base = new T.InstancedMesh(bark, foliage, count),
      crown = new T.InstancedMesh(climate ? middle?copse:near ? fir : farFir : rock, climate && near ? leaves : foliage, count * (middle?4:2));
    if(expanded)root.position.copy(cube(face,x+size/2,y+size/2).multiplyScalar(R));
    let j = 0;
    const colliders = [];
    for (let i = 0; i < count; i++) {
      const random = (k) => rand(x * (expanded?2**19:256), y * (expanded?2**19:256), i * 31 + k, seed + face);
      const n = cube(face, x + size * random(1), y + size * random(2)),
        h = elevation(n);
      if (
        (w.id === 2713 &&
          n.y > 0.98 &&
          Math.abs(n.x * R - 12) < 6 &&
          n.z * R > -125 &&
          n.z < 0) ||
        world.districts?.some(
          (d) => n.distanceToSquared(d.point) * R * R < 42 * 42,
        ) ||
        h < 2 ||
        h > 370 ||
        (n.y > 0.99 &&
          (Math.hypot(n.x, n.z) * R < 58 ||
            (n.x * R > -70 &&
              n.x * R < 8 &&
              n.z * R < 0 &&
              n.z * R > -230 &&
              Math.abs(n.x * R - n.z * R * 0.27) < 8)))
      )
        continue;
      if (random(4) > (expanded ? climate ? world.cover(n,h) : .14 : climate ? 0.36 + w.suitability * 0.54 : 0.22)) continue;
      const r = climate
        ? (expanded ? 7 + random(3) * 22 : 3 + random(3) * 8) / Math.sqrt(w.gravity)
        : 0.55 + random(3) * 1.5;
      const position = n.clone().multiplyScalar(R + h).sub(root.position);
      obj.quaternion.setFromUnitVectors(up, n);
      obj.rotateY(random(7)*Math.PI*2);
      function stamp(inst, index, offset, width, height, tone,spread=1) {
        obj.position.copy(position).addScaledVector(n, offset * r);
        obj.scale.set(width * r, height * r, width * r * spread);
        obj.updateMatrix();
        inst.setMatrixAt(index, obj.matrix);
        inst.setColorAt(index, tone);
      }
      if (middle) {
        const tone=color(112+w.hue*.14+random(5)*18,.33,.16+.16*random(6));
        const side=V().crossVectors(n,up).normalize();
        const along=V().crossVectors(side,n).normalize();
        for(let k=0;k<4;k++){
          obj.position.copy(position).addScaledVector(side,(random(11+k)-.5)*r*2.8)
            .addScaledVector(along,(random(21+k)-.5)*r*2.8).addScaledVector(n,r*(.24+random(16+k)*.25));
          obj.scale.set(r*(.44+random(28+k)*.34),r*(.34+random(33+k)*.23),r*(.42+random(38+k)*.32));
          obj.updateMatrix();crown.setMatrixAt(j*4+k,obj.matrix);
          crown.setColorAt(j*4+k,tone.clone().multiplyScalar(.80+random(43+k)*.45));
        }
      } else if (climate) {
        stamp(base, j, .29, .047, .74, barkBrown.clone().multiplyScalar(.79+random(8)*.42));
        const tone = color(
          113 + w.hue * 0.22 + random(5) * 16,
          0.38,
          0.16 + 0.18 * random(6),
        );
        stamp(crown, 2*j, .54, .205+random(8)*.072, .63, tone, .79+random(9)*.35);
        stamp(
          crown,
          2 * j + 1,
          0.83,
          0.165,
          0.53,
          tone.clone().multiplyScalar(1.11+random(4)*.16),
          .83+random(10)*.23,
        );
      } else stamp(crown, j, 0.24, 0.73, 1, stone);
      if(!middle)colliders.push({ n, r: climate ? 0.44 : r * 0.6, h: r * 1.1 });
      j++;
    }
    base.count = climate && !middle ? j : 0;
    crown.count = climate ? j * (middle?4:2) : j;
    root.add(base, crown);
    root.userData.colliders = colliders;
    root.userData.near = near;
    group.add(root);
    return root;
  }
  let last = V(),
    previous = -1,
    frame = 0;
  const surveyCenter=expanded?world.site(115,450):null;
  function update(n, alt, force = false) {
    if (
      !force &&
      Math.abs(previous - alt) < Math.max(4, alt * 0.14) &&
      last.distanceTo(n) * R < Math.max(5, alt * 0.12)
    )
      return;
    last.copy(n);
    previous = alt;
    frame++;
    const walk = (face, x, y, size, level) => {
      const center = cube(face, x + size / 2, y + size / 2),
        d = center.distanceTo(n) * R,
        span = size * R;
      const key = [face, level, x, y].join("/");
      if (expanded && climate && level===15 && d<3200 && (d>420||alt>=260) && alt<1450) {
        const k=key+"/crowns";
        if(!woods.has(k)) woods.set(k,forest(face,x,y,size,false,true));
        woods.get(k).userData.used=frame;
      }
      if (level === (expanded?18:8) && d < (expanded?420:260) && alt < (expanded?260:300)) {
        if (!woods.has(key)) woods.set(key,forest(face,x,y,size,d<65&&alt<34));
        const patch=woods.get(key),near=d<(patch.userData.near?72:59)&&alt<34;
        if(climate&&near!==patch.userData.near){
          patch.children[1].geometry=near?fir:farFir;
          patch.children[1].material=near?leaves:foliage;
          patch.userData.near=near;
        }
        patch.userData.used=frame;
      }
      const keepCatchment=expanded && alt>175 && alt<3500 && level<16 &&
        n.distanceTo(surveyCenter)*R<6000 &&
        center.distanceTo(surveyCenter)*R<Math.max(690,span*.7+480);
      if (
        level < 2 || keepCatchment ||
        (expanded
          ? level < 20 && Math.hypot(d,alt) < span*(level<15?2.65:1.65)
          : level < 10 && Math.hypot(d, alt) < span * (level < 8 ? 2.2 : 1.55) &&
          (alt < 1200 || level < 6))
      ) {
        const a = size / 2;
        for (const u of [x, x + a])
          for (const v of [y, y + a]) walk(face, u, v, a, level + 1);
        return;
      }
      if (alt < (expanded?450000:900) && d > Math.sqrt(2 * R * (alt + (expanded?4000:650))) + span) return;
      if (!cache.has(key)) cache.set(key, tile(face, x, y, size));
      const m = cache.get(key);
      m.visible = true;
      m.userData.used = frame;
    };
    for (let face = 0; face < 6; face++) walk(face, -1, -1, 2, 0);
    for (const [key, m] of cache) {
      m.visible = m.userData.used === frame;
      if (!m.visible && (cache.size > 600 || frame - m.userData.used > 14)) {
        group.remove(m);
        m.geometry.dispose();
        m.children.forEach(x=>x.geometry.dispose());
        cache.delete(key);
      }
    }
    for (const [key, g] of woods)
      if (g.userData.used !== frame) {
        group.remove(g);
        g.children.forEach((m) => m.dispose());
        woods.delete(key);
      }
  }
  function blocked(n, pad = 0, alt = 0) {
    for (const g of woods.values())
      for (const p of g.userData.colliders)
        if (alt < p.h && p.n.distanceToSquared(n) * R * R < (pad + p.r) ** 2)
          return true;
    return false;
  }
  return {
    update,
    blocked,
    close() {
      for (const g of [bark, fir, farFir, copse, rock, material, foliage, leaves, grain,oceanMaterial]) g?.dispose();
    },
  };
}
