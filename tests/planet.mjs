import test from "node:test";
import assert from "node:assert/strict";
import { V, cube, globe, advance, savePoint, point } from "../src/geo.js";
import { catalog, resolve } from "../../NexusFactory-Kits/src/continuum.js";
import { landscape, dispose } from "../src/landscape.js";
import { Group } from "three";
const c = catalog("Aster-17"),
  w = resolve(c, 2713, 0),
  body = globe(w);
test("all 12 shared cube edges agree and all eight corners meet", () => {
  const hits = new Map();
  for (let face = 0; face < 6; face++)
    for (let i = -8; i <= 8; i++)
      for (let j = -8; j <= 8; j++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== 8) continue;
        const n = cube(face, i / 8, j / 8),
          k = n.toArray().join(),
          e = body.elevation(n);
        if (hits.has(k)) assert.equal(hits.get(k)[0], e);
        hits.set(k, [e, 1 + (hits.get(k)?.[1] || 0)]);
      }
  assert.equal([...hits.values()].filter((x) => x[1] === 3).length, 8);
  assert.equal([...hits.values()].filter((x) => x[1] === 2).length, 12 * 15);
});
test("cross both poles and return to the same heading after a great circle", () => {
  const n = V(0, 1, 0),
    f = V(0, 0, -1),
    step = body.R * Math.tan((2 * Math.PI) / 4096);
  for (let i = 0; i < 4096; i++) {
    advance(n, f, 0, step, body.R);
    assert(Math.abs(n.dot(f)) < 1e-9);
    if (i === 2047) assert(n.y < -0.99999);
  }
  assert(n.distanceTo(V(0, 1, 0)) * body.R < 1e-5);
  assert(f.distanceTo(V(0, 0, -1)) < 1e-8);
});
test("stream across old boundary and six faces; evict stale geometry", () => {
  const g = new Group(),
    t = landscape(g, body, w);
  let max = 0;
  for (let i = 0; i < 50; i++) {
    const n = i < 30 ? body.site(i * 45, 0) : cube(i % 6, 0.2, -0.2);
    t.update(n, 0, true);
    max = Math.max(max, g.children.length);
    assert(g.children.some((m) => m.visible && m.isMesh));
  }
  assert(max < 800);
  console.log("maximum terrain and forest groups", max);
  t.close();
  dispose(g);
});
test("30 different bodies and three realities: landing checks, deterministic geometry and water", () => {
  let unsafe = 0;
  for (let i = 0; i < 30; i++)
    for (let j = 0; j < 3; j++) {
      const w = resolve(c, i * 3319, j),
        planet = globe(w);
      assert.equal(planet.safe(V(0, 1, 0)), "");
      for (let k = 0; k < 80; k++) {
        const n = cube(k % 6, Math.sin(k), Math.cos(k));
        assert.equal(planet.ground(n), globe(w).ground(n));
        if (planet.elevation(n) < 0) {
          assert(planet.safe(n));
          unsafe++;
        }
      }
    }
  assert(unsafe > 0);
});
test("reject invalid frames; preserve independent ship and pedestrian positions", () => {
  const p = point(savePoint(V(0, 1, 0), V(1, 0, 0))),
    ship = p.n.clone();
  advance(p.n, p.f, 0, 250, body.R);
  assert(p.n.distanceTo(ship) * body.R > 240);
  assert.deepEqual(point(savePoint(p.n, p.f)), p);
  assert.throws(() =>
    point([
      [0, 0, 0],
      [1, 0, 0],
    ]),
  );
  assert.throws(() =>
    point([
      [0, 0, 1],
      [0, 0, 1],
    ]),
  );
});
