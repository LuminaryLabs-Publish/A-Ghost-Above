import test from "node:test";
import assert from "node:assert/strict";
import { initial, restore, interact } from "../src/state.js";
import {
  catalog,
  resolve,
  expedition,
  habitat,
  sample,
  history,
} from "../../NexusFactory-Kits/src/continuum.js";
import { terrain } from "../../NexusFactory-Kits/src/solar.js";
import { createFactoryService } from "../../NexusEngine/src/core-domains/factory/services.js";
const s = initial(),
  c = catalog(s.seed);
test("all stellar coordinates unique, finite, same seed repeatable, alternate seed different", () => {
  assert.deepEqual(c, catalog(s.seed));
  assert.notDeepEqual(c.xyz.slice(0, 10), catalog("B").xyz.slice(0, 10));
  const positions = new Set();
  for (let i = 0; i < 100000; i++)
    positions.add(c.xyz.slice(i * 3, i * 3 + 3).join("/"));
  assert.equal(positions.size, 100000);
  assert(c.xyz.every(Number.isFinite));
  assert(c.bodies.every((x) => x > 0 && Number.isFinite(x)));
});
test("300000 addresses and environment summaries across three realities", () => {
  for (let i = 0; i < 100000; i++) {
    const base = resolve(c, i, 0);
    for (const r of [0, 1, 2]) {
      const w = resolve(c, i, r);
      assert.equal(base.address, w.address);
      assert.equal(base.gravity, w.gravity);
      assert.equal(w.key, w.address + "/R" + r);
      assert(
        w.temperature > 0 && w.suitability >= 0 && Number.isFinite(w.period),
      );
      if (!w.suitability) assert.equal(history(w, 10).herd, 0);
    }
  }
});
test("Engine sequence resolves a pinned world, deterministic receipt", async () => {
  const api = createFactoryService(expedition(c));
  const a = await api.produce("expedition", { id: s.id, reality: 0 });
  assert.deepEqual(a.outputs.world, resolve(c, s.id, 0));
  assert.deepEqual(
    (await api.produce("expedition", { id: s.id, reality: 0 })).receipt,
    a.receipt,
  );
});
test("reject invalid addresses, invalid pressure, no plants in vacuum", () => {
  for (const i of [-1, 1.2, 100000, NaN]) assert.throws(() => resolve(c, i, 0));
  const w = resolve(c, s.id, 0);
  assert.throws(() => habitat({ ...w, pressure: -1 }));
  assert.equal(habitat({ ...w, pressure: 0 }), 0);
});
test("local and orbit elevations agree at shared sample points", () => {
  const t = terrain("tree", 64, 32);
  for (let i = 10; i < 50; i++)
    assert(
      Math.abs(
        sample(t, (i / 64 - 0.5) * Math.PI * 2, 0) - t.elevation[16 * 65 + i],
      ) < 1e-6,
    );
});
test("survey, save, carry, transfer once, isolate branches and reload", () => {
  const a = resolve(c, s.id, 0);
  assert(!interact(s, a, 18));
  assert(interact(s, a, 1));
  assert(interact(s, a, 1));
  assert.equal(s.cargo, a.key);
  const b = restore(JSON.stringify(s));
  b.reality = 1;
  assert(!interact(b, a, 1));
  let dest;
  for (let i = 0; i < 10000; i++) {
    dest = resolve(c, i, 1);
    if (dest.suitability > 0.1) break;
  }
  b.id = dest.id;
  for (let i = 0; i < 3; i++) assert(interact(b, dest, 1));
  assert(!interact(b, dest, 1));
  assert.equal(b.cargo, null);
  assert.equal(restore(JSON.stringify(b)).logs[dest.key].origin, a.key);
  assert.deepEqual(s.logs[a.key], b.logs[a.key]);
  assert.throws(() => restore("{}"));
});
