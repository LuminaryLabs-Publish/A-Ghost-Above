import test from "node:test";
import { initial, restore } from "../src/state.js";
import {
  character,
  threshold,
  award,
  advanceQuest,
  echo,
  train,
} from "../src/progress.js";
import { hydrate, unpack } from "../src/save.js";
import { region, decision } from "../../NexusFactory-Kits/src/frontier.js";
import { drift, cruise, freeStep, nearest } from "../src/flight.js";
const world = {
  id: 2713,
  key: "Aster-17/S2713/P1/R0",
  reality: 0,
  suitability: 1,
};
const r = region(world);
const make = () => ({ ...initial(), elapsed: 0, profile: character() });
const check = (ok, label = "assertion") => {
  if (!ok) throw Error(label);
};
function reject(f) {
  let threw = false;
  try {
    f();
  } catch {
    threw = true;
  }
  check(threw, "Expected rejection");
}
test("15 percent compound growth with exact half-up rounding", () => {
  check(
    [1000, 1150, 1323, 1521, 1749, 2011, 2313, 2660, 3059, 3518].every(
      (x, i) => threshold(i + 1) === x,
    ),
  );
  reject(() => threshold(0));
  reject(() => threshold(2.1));
});
test("multiple levels, overshoot, duplicate prevention and point spending", () => {
  const p = character();
  check(award(p, "multi", 3500));
  check(p.level === 4 && p.points === 3 && p.xp === 27);
  check(!award(p, "multi", 3500));
  check(train(p, "Engineering") && p.points === 2);
  check(!train(p, "Technology"));
  reject(() => award(p, "negative", -1));
});
for (const branch of ["shelter", "restore"])
  for (const choice of ["wait", "offer"])
    test(
      "Eight objectives with reload at every boundary · " +
        choice +
        " · " +
        branch,
      () => {
        let s = make();
        const events = [
          "accept",
          "decode",
          "speak",
          "scan",
          "track",
          choice,
          "sample",
          branch,
        ];
        check(!advanceQuest(s.profile, r, 7, branch));
        events.forEach((e, i) => {
          check(advanceQuest(s.profile, r, i, e));
          s = hydrate(JSON.stringify(s));
          check(!advanceQuest(s.profile, r, i, e));
        });
        const p = s.profile;
        check(
          p.level === 2 && p.points === 1 && p.xp === 0 && !p.inventory[r.key],
        );
        const other = region({
          ...world,
          key: world.key.replace("R0", "R1"),
          reality: 1,
        });
        check(!echo(p, r));
        check(echo(p, other));
        check(!echo(p, other));
        check(echo(p, r));
        check(!echo(p, r) && p.xp === 750);
        check(hydrate(JSON.stringify(s)).profile.equipped === "Field scanner");
      },
    );
test("legacy import, corrupt reward, schema and save isolation", () => {
  const saved = JSON.stringify(initial());
  check(hydrate(saved, true).profile.name === "Planetfall");
  check(JSON.stringify(restore(saved)) === saved);
  reject(() => unpack({ version: "future", data: saved }));
  const s = make();
  s.seed = "Moss_99";
  s.profile.name = "Mira";
  const copy = hydrate(JSON.stringify(s));
  copy.profile.xp++;
  check(s.profile.xp === 0);
  reject(() => hydrate(JSON.stringify(copy)));
  s.profile.skills.Biology = 8;
  reject(() => hydrate(JSON.stringify(s)));
  reject(() => hydrate("{"));
});
test("independent locations across 300,000 reality addresses", () => {
  for (let id = 0; id < 100000; id++)
    for (let reality = 0; reality < 3; reality++) {
      const key = "Aster-17/S" + id + "/P1/R" + reality;
      const site = region({ id, key, reality, suitability: id % 2 });
      check(
        site.key === key + "/field/1" &&
          site.nextReality !== reality &&
          site.stops.length === 7,
      );
      check(
        site.stops.every(([x, z]) => Number.isFinite(x) && Number.isFinite(z)),
      );
    }
});
test("prioritized warnings, recognition, self-preservation, group behavior", () => {
  const sense = { range: 4 };
  let state = decision("warden", sense);
  check(state.action === "warn");
  for (let i = 1; i <= 3; i++) state = decision("warden", sense, state);
  check(state.action === "guard" && state.visits === 1);
  check(
    decision("warden", { ...sense, permit: true }, state).action === "allow",
  );
  check(
    decision("hunter", { ...sense, wounded: true }, state).action ===
      "withdraw",
  );
  check(decision("hunter", sense, state).action === "pursue");
  check(decision("grazer", sense).action === "flee");
  check(decision("keeper", sense).action === "greet");
  reject(() => decision("missing", sense));
  reject(() => decision("hunter", { range: NaN }));
});
test("pitched thrust and roll, inertia and braking", () => {
  let drifted = drift([0, 0, 0], -Math.PI / 4, 0, 1, 0, 0, 100, 0.1, 0, false);
  check(drifted[2] < 0 && drifted[1] > 0);
  const bank = drift([0, 0, 0], 0, Math.PI / 2, 0, 1, 0, 20, 0.1, 0, false);
  check(bank[2] > 0 && Math.abs(bank[0]) < 1e-6);
  for (let i = 0; i < 60; i++)
    drifted = drift(drifted, 0, 0, 0, 0, 0, 20, 1 / 60, 0, true);
  check(Math.hypot(...drifted) < 0.0001);
});
test("accelerated transit responds to lateral input, pause and resume", () => {
  const route = { speed: 1, x: 0, y: 0, t: 0, length: 27, paused: false };
  cruise(route, 0.1, 1, -1, true, false);
  check(route.speed > 1 && route.x > 0 && route.y < 0);
  route.paused = true;
  const t = route.t;
  cruise(route, 9, 1, 1, true, false);
  check(route.t === t);
  const copy = JSON.parse(JSON.stringify(route));
  copy.paused = false;
  for (let i = 0; i < 600; i++) cruise(copy, 1 / 60, 0, 0, false, false);
  check(copy.t === 1 && route.t === t);
});

test("manual cruise moves off axis and catches a swept star", () => {
  const a = { pos: [0, 0, 0], yaw: 0, pitch: 0, velocity: 0 };
  freeStep(a, 1, Math.PI / 2, 0, 1, 0, 0, true, false);
  check(a.pos[0] > 4 && Math.abs(a.pos[2]) < 0.0001);
  const hit = nearest([2, 0.01, 0, 10, 0, 0], [0, 0, 0], a.pos);
  check(hit.star === 0 && Math.abs(hit.distance - 0.01) < 1e-6);
});

test("independent frames, velocity and parked ship survive save roundtrip", () => {
  const s = make();
  s.flight = {
    body: world.key,
    loc: [
      [1, 0, 0],
      [0, 1, 0],
    ],
    park: [
      [0, 0, 1],
      [1, 0, 0],
    ],
    alt: 0,
    look: 0,
    status: "foot",
    motion: [1, 0, 3],
  };
  const v = hydrate(JSON.stringify(s));
  check(
    v.flight.park[0][2] === 1 &&
      v.flight.loc[0][0] === 1 &&
      v.flight.motion[2] === 3,
  );
  s.flight.loc[1] = s.flight.loc[0];
  reject(() => hydrate(JSON.stringify(s)));
});
