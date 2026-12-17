import { LARK_RADIUS, cityOriginZ, cityRiverOffset, towpath, bridgeOffsets, bridgeHeight } from "./lark-scale.js";
import { riverX } from "./lark-geography.js";
import { Vector3, MathUtils } from "three";
export const V = (...a) => new Vector3(...a),
  clamp = MathUtils.clamp;
// Orthogonal right-handed face bases. Adjacent faces sample the same unit vector.
export function cube(f, x, y) {
  const v = [
    () => V(1, y, -x),
    () => V(-1, y, x),
    () => V(x, 1, -y),
    () => V(x, -1, y),
    () => V(x, y, 1),
    () => V(-x, y, -1),
  ];
  return v[f]().normalize();
}
export function rand(x, y, z, seed = 0) {
  let h =
    Math.imul(x, 1597334677) ^
    Math.imul(y, 3812015801) ^
    Math.imul(z, 2798796415) ^
    seed;
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const smooth = (x) => x * x * (3 - 2 * x),
  mix = (a, b, t) => a + t * (b - a);
export function noise(x, y, z, seed = 0) {
  const a = Math.floor(x),
    b = Math.floor(y),
    c = Math.floor(z);
  const i = smooth(x - a),
    j = smooth(y - b),
    k = smooth(z - c);
  function row(Y, Z) {
    return mix(rand(a, Y, Z, seed), rand(a + 1, Y, Z, seed), i);
  }
  return mix(
    mix(row(b, c), row(b + 1, c), j),
    mix(row(b, c + 1), row(b + 1, c + 1), j),
    k,
  );
}
// Sample the same world-space surface on either side of a seam. Cube face,
// triangle density and hidden skirts do not participate in the derivative.
export function surfaceNormal(n, radius, height) {
  const axis = Math.abs(n.y) > 0.9 ? V(0, 0, 1) : V(0, 1, 0);
  const u = V().crossVectors(axis, n).normalize();
  const v = V().crossVectors(n, u);
  const sample = (tangent, sign) => {
    const d = n.clone().addScaledVector(tangent, sign / radius).normalize();
    return d.multiplyScalar(radius + height(d));
  };
  return sample(u, 1).sub(sample(u, -1))
    .cross(sample(v, 1).sub(sample(v, -1))).normalize();
}
export function globe(w, { expanded = false, universe = "" } = {}) {
  const compactR = 5200 + Math.round(w.radius * 2400);
  const R = expanded ? LARK_RADIUS : compactR;
  const seed = Math.imul(1 + w.id, 1429591);
  let worldSeed = seed;
  for(const ch of universe) worldSeed = Math.imul(worldSeed^ch.charCodeAt(0),16777619);
  function cover(n, h) {
    if (!expanded || w.suitability<=0 || h<1.8 || h>2500) return 0;
    const a = (f,s=0)=>noise(n.x*f,n.y*f,n.z*f,worldSeed+s);
    const global = smooth(clamp((a(17)*.63+a(53,9)*.37-.32)/.44,0,1));
    if (n.y < .9999999) return global;
    const x = n.x * R, z = n.z * R;
    const cityZ = z - cityOriginZ, side = x-riverX(z)+cityRiverOffset(cityZ);
    if (cityZ > -440 && cityZ < 250 && Math.abs(side)<270) return 0;
    if (cityZ > -710 && cityZ < -408 && side>-88 && side< -12) {
      const open=1-smooth(clamp((-cityZ-412)/300,0,1));
      if (Math.abs(side-towpath(cityZ))<5) return 0;
      return (.75-.66*open)*a(44000,73);
    }
    const mixIn = 1 - smooth(clamp((Math.hypot(x-240,z-70)-2000)/8500,0,1));
    const local = clamp(.40 + .48*a(13200) + .12*a(112000,9),0,1);
    return mix(global,local,mixIn);
  }
  // Grade the actual marked pads and field stations, with a smooth shoulder.
  // Registration follows site selection so it never changes the seeded roster.
  let pads = [];
  function grade(sites) {
    pads = sites.map((d) => ({ point: d.point, height: terrain(d.point) }));
  }
  function elevation(n) {
    for (const pad of pads) {
      const d2 = pad.point.distanceToSquared(n) * R * R;
      if (d2 >= 10000) continue;
      if (d2 <= 40 * 40) return pad.height;
      return mix(pad.height, terrain(n), smooth((Math.sqrt(d2) - 40) / 60));
    }
    return terrain(n);
  }
  function terrain(n) {
    const { x, y, z } = n;
    const N = (f) => noise(x * f, y * f, z * f, seed) - 0.5;
    const land =
      N(4) * 0.096 + N(8) * 0.045 + N(19) * 0.018 + 0.015 - w.water * 0.027;
    const peak =
      Math.pow(1 - Math.abs(N(14) * 1.9), 4) * Math.max(0, N(6) + 0.15);
    const h =
      compactR *
        (land +
          0.094 * peak +
          0.009 * N(40) +
          0.004 * N(99) +
          0.0018 * N(260)) +
      0.86 * N(830);
    if (expanded) {
      const X=n.x*R, Z=n.z*R;
      const B = f=>noise(x*f,y*f,z*f,worldSeed) - .5;
      const relief = 4700*(B(3)*1.15+B(7)*.65+B(18)*.22+.08)
        + 2600*Math.pow(1-Math.abs(B(16)*1.86),5)*Math.max(0,B(6)+.16)
        + 160*B(150) + 66*B(480);
      if(n.y<.99999) return relief;
      const localD=Math.hypot(X,Z), cityZ=Z-cityOriginZ;
      const citySide=X-riverX(Z)+cityRiverOffset(cityZ);
      const zWindow=smooth(clamp((cityZ+560)/150,0,1))*smooth(clamp((330-cityZ)/80,0,1));
      const apron=zWindow*(1-smooth(clamp((Math.abs(citySide)-245)/80,0,1)));
      const channelWidth=mix(7.5,18,zWindow);
      const valley = 12 + Math.max(0,localD-55)*(.08+.12*(noise(X/99,1,Z/99,seed)-.5))
        + Math.min(1,localD/90)*(5*(noise(X/47,1,Z/47,seed)-.5)+1.3*(noise(X/16,1,Z/16,seed)-.5));
      const rolling = 24 + 55*(noise(X/300,2,Z/300,worldSeed)-.5)
        + 32*(noise(X/1120,5,Z/1120,worldSeed)-.5)
        + 65*Math.min(2,localD/1600);
      const hill = mix(valley,Math.max(11,rolling),smooth(clamp((localD-200)/450,0,1)));
      const bank = mix(hill,1.31,apron);
      const dRiver=Math.abs(X-riverX(Z));
      const carved=w.water>.18 ? mix(-3,bank,smooth(clamp((dRiver-channelWidth)/(62-56*zWindow),0,1))) : bank;
      const siteBlend = 1-smooth(clamp((localD-165)/140,0,1));
      const compactN = V(X/compactR,1,Z/compactR).normalize();
      const cn=f=>noise(compactN.x*f,compactN.y*f,compactN.z*f,seed)-.5;
      const cd=Math.hypot(compactN.x,compactN.z)*compactR;
      const cv=12+Math.max(0,cd-55)*(.08+.12*cn(74))+Math.min(1,cd/90)*(5*cn(155)+1.3*cn(450));
      const original=w.water>.18?mix(-3,cv,smooth(clamp((Math.abs(compactN.x*compactR-riverX(compactN.z*compactR))-6)/62,0,1))):cv;
      const foothill = mix(mix(carved,original,siteBlend), relief, smooth(clamp((localD-4400)/23000,0,1)));
      return foothill;
    }
    // Flat survey apron surrounded by a valley and a continuous winding channel.
    if (y < 0.95) return h;
    const d = Math.hypot(x, z) * R;
    const river = Math.abs(x * R - riverX(z * R));
    const valley =
      12 +
      Math.max(0, d - 55) * (0.08 + 0.12 * N(74)) +
      Math.min(1, d / 90) * (5 * N(155) + 1.3 * N(450));
    const carved =
      w.water > 0.18
        ? mix(-3, valley, smooth(clamp((river - 6) / 62, 0, 1)))
        : valley;
    return mix(carved, h, smooth(clamp((d - 260) / 860, 0, 1)));
  }
  const ground = (n) => {
    const h=Math.max(0,elevation(n));
    if(!expanded || n.y < .9999999) return h;
    const z=n.z*R, x=n.x*R-riverX(z);
    if(Math.abs(x)<18.5 && bridgeOffsets.some(b=>Math.abs(z-cityOriginZ-b)<2.65))
      return Math.max(h,bridgeHeight(x));
    return h;
  };
  const pos = (n, h = 0) => n.clone().multiplyScalar(R + ground(n) + h);
  const site = (x, z) => V(x, R, z).normalize();
  function safe(n) {
    const h = elevation(n);
    if (h < 1) return "Water or shoreline";
    const right = V()
      .crossVectors(n, Math.abs(n.y) > 0.9 ? V(0, 0, 1) : V(0, 1, 0))
      .normalize();
    const f = V().crossVectors(right, n);
    for (let i = 0; i < 8; i++) {
      const v = n
        .clone()
        .multiplyScalar(R)
        .addScaledVector(right, 5 * Math.cos((i * Math.PI) / 4))
        .addScaledVector(f, 5 * Math.sin((i * Math.PI) / 4))
        .normalize();
      if (Math.abs(h - elevation(v)) > 1.25) return "Slope too steep";
    }
    return "";
  }
  return { R, seed:expanded?worldSeed:seed, expanded, cover, elevation, ground, pos, site, safe, grade };
}
// Parallel transport through the poles without a longitude discontinuity.
export function advance(n, forward, x, z, radius) {
  const old = n.clone(),
    right = V().crossVectors(forward, n);
  n.multiplyScalar(radius)
    .addScaledVector(right, x)
    .addScaledVector(forward, z)
    .normalize();
  forward
    .addScaledVector(old.clone().add(n), -forward.dot(n) / (1 + n.dot(old)))
    .normalize();
}
export function savePoint(n, f) {
  return [n.toArray(), f.toArray()];
}
export function point(p) {
  if (
    !Array.isArray(p) ||
    p.length !== 2 ||
    !p.every(
      (a) => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite),
    )
  )
    throw Error("Invalid position");
  const [n, f] = p.map((a) => V(...a));
  if (
    Math.abs(n.length() - 1) > 0.0001 ||
    Math.abs(f.length() - 1) > 0.0001 ||
    Math.abs(n.dot(f)) > 0.0001
  )
    throw Error("Invalid frame");
  return { n, f };
}
