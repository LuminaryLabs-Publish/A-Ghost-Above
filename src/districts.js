import * as T from "three";
import { districts } from "../../NexusFactory-Kits/src/frontier.js";
import { V } from "./geo.js";
import { solid } from "./models.js";
import { award } from "./progress.js";

export function populate(world, w, profile) {
  profile.contracts ??= {};
  profile.funds ??= 0;
  profile.market ??= {};
  profile.routes ??= {};
  const paths = new Map();
  world.districts = districts(w, (raw) => {
    const point = V(...raw);
    if (point.y > 0.95 || world.safe(point)) return false;
    const axis = V()
      .crossVectors(point, V(0, 1, 0))
      .normalize();
    for (let i = 0; i < 8; i++) {
      const east = axis.clone().applyAxisAngle(point, (i * Math.PI) / 4);
      const steps = Array.from({ length: 35 }, (_, k) =>
        point
          .clone()
          .multiplyScalar(world.R)
          .addScaledVector(east, k + 1)
          .normalize(),
      );
      if (
        steps.every(
          (q, k) =>
            world.elevation(q) > 0 &&
            Math.abs(world.ground(q) - world.ground(k ? steps[k - 1] : point)) <
              0.8,
        )
      ) {
        paths.set(raw, steps.at(-1));
        return true;
      }
    }
    return false;
  }).map((d) => ({ ...d, point: V(...d.normal), field: paths.get(d.normal) }));
  world.grade(world.districts);
  world.districts.forEach((d) => {
    d.bases = [];

    const heading = d.field.clone().projectOnPlane(d.point).normalize();
    for (let i = 0; i < 3 + d.style; i++) {
      const dir = heading
        .clone()
        .applyAxisAngle(d.point, 0.8 + (i * 4.7) / (2 + d.style));
      d.bases.push(
        d.point
          .clone()
          .multiplyScalar(world.R)
          .addScaledVector(dir, 17)
          .normalize(),
      );
    }
  });
}
export function decorate(village, world, profile) {
  for (const d of world.districts) {
    const g = new T.Group();
    village.add(g);
    g.position.copy(world.pos(d.point));
    g.quaternion.setFromUnitVectors(V(0, 1, 0), d.point);
    const tint = [0x99ecd1, 0xff9b63, 0xb0baff, 0xffecb7][d.style];
    const ready = profile.contracts[d.key] === 2;
    solid(
      g,
      new T.RingGeometry(8, 8.35, 36),
      ready ? 0x4bf2a2 : tint,
      0,
      0.6,
      0,
      false,
    ).rotation.x = -Math.PI / 2;
    const marker = new T.Group();
    village.add(marker);
    marker.position.copy(world.pos(d.field));
    marker.quaternion.setFromUnitVectors(V(0, 1, 0), d.field);
    solid(marker, new T.CylinderGeometry(0.2, 0.4, 4, 5), 0x456078, 0, 2, 0);
    solid(
      marker,
      new T.OctahedronGeometry(1.3),
      ready ? 0x61fab2 : tint,
      0,
      5,
      0,
      false,
    );
    solid(g, new T.CapsuleGeometry(0.35, 1, 4, 8), tint, -4, 1, 0);
    solid(g, new T.SphereGeometry(0.32, 8, 6), 0x253747, -4, 1.95, 0);
    for (const [i, base] of d.bases.entries()) {
      const hut = new T.Group();
      village.add(hut);
      hut.position.copy(world.pos(base));
      hut.quaternion.setFromUnitVectors(V(0, 1, 0), base);
      const x = 0,
        z = 0,
        h = 4 + ((i + d.style) % 3) * 2;
      solid(
        hut,
        new T.CylinderGeometry(2.1, 3, h + 3, 6 + d.style),
        0x273e4c,
        x,
        (h - 3) / 2,
        z,
      );
      solid(
        hut,
        new T.CylinderGeometry(2.4, 2.2, 0.8, 6 + d.style),
        tint,
        x,
        h,
        z,
        false,
      );
      solid(
        hut,
        new T.ConeGeometry(3, 2 + d.style, 6 + d.style),
        0x597685,
        x,
        h + 1.5,
        z,
      );
    }
    solid(g, new T.CylinderGeometry(0.12, 0.25, 16, 6), 0x415864, 11, 7, 0);
    solid(
      g,
      new T.OctahedronGeometry(1.65),
      ready ? 0x4bf2a2 : tint,
      11,
      16,
      0,
      false,
    );
    if (ready)
      for (let i = 0; i < 12; i++)
        solid(
          g,
          new T.IcosahedronGeometry(0.86),
          0x45af7c,
          11 * Math.cos(i),
          0.95,
          11 * Math.sin(i),
        );
  }
}
export function transact(p, d, kind) {
  const phase = p.contracts[d.key] || 0;
  if (kind === "inspect" && !phase) {
    p.contracts[d.key] = 1;
    return "Survey logged · resolve the local request";
  }
  if (kind === "sample" && phase === 1) {
    p.contracts[d.key] = 3;
    return "Field readings collected · return to the surveyor";
  }
  if (kind === "resolve" && phase === 3 && award(p, d.key, d.reward)) {
    p.contracts[d.key] = 2;
    p.funds += 40;
    p.discoveries[d.key] = d.name + " · " + d.job;
    p.market[d.key] = d.stock;
    return d.name + " · +" + d.reward + " XP · +40 credits";
  }
  if (kind === "trade" && phase === 2 && p.funds >= 15 && p.market[d.key] > 0) {
    p.funds -= 15;
    p.market[d.key]--;
    p.inventory.Medkit++;
    return "Medkit acquired · 15 credits";
  }
  return "No exchange available";
}
