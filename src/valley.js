import { finish, floodLook, lantern } from "./visual-language.js";
import * as T from "three";
import { solid } from "./models.js";
import { V, rand } from "./geo.js";
export function valley(group, w, world, q) {
  const { pos, site } = world;
  const root = new T.Group();
  group.add(root);
  function spot(x, z) {
    const g = new T.Group(),
      n = site(x, z);
    root.add(g);
    g.position.copy(pos(n));
    g.quaternion.setFromUnitVectors(V(0, 1, 0), n);
    return g;
  }
  function block(g, c, x, y, z, a, b, d) {
    return solid(g, new T.BoxGeometry(a, b, d), c, x, y, z);
  }
  const copper = 0xb66636,
    slate = 0x293340,
    cloth = 0xdac9a0;
  const floodState = floodLook(q.choices);
  const rain = w.reality === 0,
    city = w.reality === 1;
  const threshold = spot(18, -85);
  if (w.reality !== 2) {
    solid(
      threshold,
      new T.CylinderGeometry(1, 2.4, 13, 13),
      rain ? 0x584331 : 0x3f3c47,
      0,
      6,
      0,
    );
    for (let i = 0; i < 14; i++) {
      const t = 2.4 * i,
        r = 3 + Math.sin(i) * 0.8;
      const branch = solid(
        threshold,
        new T.CylinderGeometry(0.25, 0.52, 6, 8),
        rain ? 0x684937 : slate,
        0,
        7 + i * 0.32,
        0,
      );
      branch.rotation.z = 1;
      branch.rotateOnWorldAxis(V(0, 1, 0), t);
      if (rain)
        solid(
          threshold,
          new T.DodecahedronGeometry(r, 1),
          i % 2 ? 0x346652 : 0x60834c,
          -Math.cos(t) * 3,
          10 + i * 0.4,
          Math.sin(t) * 3,
        );
    }
  }
  block(threshold, copper, -1.94, 1.3, 0, 0.19, 2.6, 1.65);
  solid(
    threshold,
    new T.TorusGeometry(1.28, 0.11, 7, 36),
    0xe3bc74,
    -2,
    1.42,
    0,
  ).rotation.y = 1.57;
  for (let i = 0; i < 14; i++) {
    const z = -53 - i * 6,
      side = i % 2 ? 1 : -1,
      g = spot(13 + side * 10, z);
    if (city) {
      const h = 5 + rand(i, w.id, 1, 2) * 19;
      block(g, 0x8b513c, 0, h / 2, 0, 7, h, 5);
      block(g, slate, 0, h, 0, 7.6, 0.5, 5.5);
      for (let j = 2; j < h; j += 3)
        block(g, 0xffce83, -side * 3.51, j, 0, 0.15, 0.84, 3.8);
      finish(block(g, copper, -side * 4.3, 4, 0, 1.4, 0.2, 6),'brass');
      for(const k of [-2,0,2])block(g,slate,-side*3.43,h*.51,k,.12,h*.92,.12);
      if(i%2===0)lantern(g,-side*4.5,4.31,.72,0xffc58c,.9);
      if (i % 4 === 0) block(g, slate, -side * 10, 5, 0, 16, 0.5, 1.6);
    } else if (!rain) {
      const roof = solid(
        g,
        new T.ConeGeometry(3.4, 3, 4),
        i % 2 ? cloth : copper,
        0,
        1.5,
        0,
      );
      roof.rotation.y = 0.785;
      block(g, slate, 0, 1, 2.42, 1.4, 2, 0.1);
      finish(block(g,cloth,0,.55,2.5,.9,1.1,.09),'cloth');
      if(i%3===0)lantern(g,.71,1.89,2.54,0xffc783,.65);
    } else {
      const bird = solid(
        g,
        new T.SphereGeometry(0.28, 10, 8),
        0xb5e3cd,
        side * -6,
        1.5,
        0,
      );
      bird.scale.z = 1.6;
      for (const sign of [-1, 1])
        solid(
          g,
          new T.ConeGeometry(0.14, 0.68, 6),
          0x417c77,
          side * -6 + 0.31 * sign,
          1.52,
          0,
        ).rotation.z = sign * 1.35;
    }
  }
  if (city && floodState.channel) {
    const flood = spot(13, -80);
    const water = block(
      flood,
      0x24778a,
      0,
      0.19,
      0,
      12,
      0.08,
      56,
    );
    water.material.transparent = true;
    water.material.opacity = 0.66;
    water.material.depthWrite = false;
    water.material.roughness = .31;
  }
  if (q.choices[23] === 0) {
    const hall = spot(23, -111);
    for (const x of [-3, 3])
      for (const z of [-3, 3]) block(hall, copper, x, 2, z, 0.25, 4, 0.25);
    block(hall, cloth, 0, 4, 0, 7, 0.3, 7);
  }
  return root;
}
