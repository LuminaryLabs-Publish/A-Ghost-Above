import { test } from "node:test";
import assert from "node:assert/strict";
import { populate, transact } from "../src/districts.js";
import { globe } from "../src/geo.js";
import { catalog, resolve } from "../../NexusFactory-Kits/src/continuum.js";
import { character } from "../src/progress.js";
import { rotate } from "../src/save.js";
test("Accessible destinations and finite trade across realities", () => {
  const c = catalog("Aster-17");
  for (let k = 0; k < 24; k++)
    for (let reality = 0; reality < 3; reality++) {
      const w = resolve(c, k * 3897, reality),
        world = globe(w),
        p = character();
      populate(world, w, p);
      assert.ok(world.districts.length > 0);
      for (const d of world.districts) {
        assert.equal(world.safe(d.point), "");
        assert.ok(world.elevation(d.field) > 0);
        for (let i = 0; i < 16; i++) {
          const edge = d.field
            .clone()
            .projectOnPlane(d.point)
            .normalize()
            .applyAxisAngle(d.point, (Math.PI * i) / 8);
          const pad = d.point
            .clone()
            .multiplyScalar(world.R)
            .addScaledVector(edge, 8)
            .normalize();
          assert.equal(world.safe(pad), "");
          assert.equal(world.ground(pad), world.ground(d.field));
          assert.ok(
            d.bases.every((base) => base.distanceTo(pad) * world.R > 8),
          );
        }
        transact(p, d, "resolve");
        assert.equal(p.contracts[d.key], undefined);
        for (const action of ["inspect", "sample", "resolve", "trade"])
          transact(p, d, action);
        assert.equal(p.market[d.key], d.stock - 1);
        const before = JSON.stringify(p);
        transact(p, d, "resolve");
        assert.equal(JSON.stringify(p), before);
      }
    }
});
test("Manual save remains recoverable across autosave rotation", () => {
  let list = [{ manual: true, at: 1 }];
  for (let at = 2; at < 100; at++) list = rotate(list, { manual: false, at });
  assert.equal(list.length, 5);
  assert.equal(list[4].at, 1);
});
