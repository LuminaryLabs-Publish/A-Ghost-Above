import { regionKit,behaviorKit,behaviorProducer } from "./frontier.js";
import { createSeededRandom } from "./foundation/random.js";
import { planet, climate } from "./atlas.js";
export const count = 100000;
export function catalog(seed) {
  if (typeof seed !== "string" || !seed.length) throw Error("Missing seed");
  const random = createSeededRandom(seed + "/galaxy/1"),
    xyz = new Float32Array(count * 3),
    bodies = new Float32Array(count * 5);
  const spread = () => random() + random() + random() - 1.5;
  for (let i = 0; i < count; i++) {
    const core = random() < 0.18,
      r = core ? random() ** 1.7 * 10 : 3 + random() ** 1.37 * 53,
      angle = core
        ? random() * 6.283
        : ((i % 4) * Math.PI) / 2 +
          3.65 * Math.log(1 + r / 9) +
          spread() * (0.36 + 1 / (1 + r)) +
          (random() < 0.14 ? random() * 2 : 0);
    xyz.set(
      [
        r * Math.sin(angle),
        spread() * (core ? 6 : 1.35 + 3 * Math.exp(-r * 0.13)),
        r * Math.cos(angle),
      ],
      3 * i,
    );
    // Stellar mass in suns, distance in AU, radius in Earth radii, density relative to Earth, atmosphere in bar
    const m = 0.5 + random() * 0.96;
    bodies.set(
      [
        m,
        m ** 1.75 * (0.82 + random() * 0.46),
        0.55 + random() * 1.1,
        0.68 + random() * 0.59,
        0.32 + random() * 1.28,
      ],
      5 * i,
    );
  }
  return { seed, xyz, bodies };
}
export function habitat({ temperature, pressure, water, gravity }) {
  if (
    ![temperature, pressure, water, gravity].every(Number.isFinite) ||
    gravity <= 0 ||
    pressure < 0 ||
    water < 0 ||
    water > 1
  )
    throw RangeError("Invalid environment");
  if (pressure < 0.15 || temperature < 243 || temperature > 345 || water < 0.06)
    return 0;
  return (
    (Math.min(1, water * 1.6) * Math.exp(-((temperature - 292) ** 2) / 1600)) /
    Math.sqrt(Math.max(0.5, gravity))
  );
}
export function resolve(c, id, reality) {
  if (
    !Number.isInteger(id) ||
    id < 0 ||
    id >= count ||
    ![0, 1, 2].includes(reality)
  )
    throw RangeError("Address");
  const [mass, au, radius, density, pressure] = c.bodies.slice(
    5 * id,
    5 * id + 5,
  );
  const address = c.seed + "/S" + id + "/P1",
    key = address + "/R" + reality,
    random = createSeededRandom(key);
  const w = planet(id % 10000),
    gravity = radius * density,
    water = Math.min(1, w.water * [1, 0.13, 1.8][reality]),
    temperature = Math.round(
      (255 * mass ** 0.875) / Math.sqrt(au) +
        pressure * 31 +
        [0, 38, -42][reality] +
        random() * 6,
    );
  const suitability = habitat({ gravity, water, temperature, pressure });
  return {
    ...w,
    id,
    address,
    key,
    reality,
    mass,
    au,
    radius,
    gravity,
    pressure,
    water,
    temperature,
    suitability,
    hue: (w.hue + reality * 80) % 360,
    period: 365.25 * Math.sqrt(au ** 3 / mass),
    food: Math.round(w.food * suitability),
    herd: Math.round(w.herd * suitability),
    name: w.name.split(" ")[0] + " " + String(id + 1).padStart(6, "0"),
  };
}
export function history(w, years) {
  if (!Number.isInteger(years) || years < 0 || years > 4096)
    throw RangeError("Years");
  return w.suitability ? climate(w, years) : { ...w, food: 0, herd: 0 };
}
export function sample(t, x, z) {
  const u = Math.max(
      0,
      Math.min(t.width - 1e-7, (0.5 + x / (2 * Math.PI)) * t.width),
    ),
    v = Math.max(0, Math.min(t.height - 1e-7, (0.5 - z / Math.PI) * t.height)),
    i = Math.floor(u),
    j = Math.floor(v),
    a = j * (t.width + 1) + i,
    s = u - i,
    b = v - j,
    flip = s + b > 1;
  return (
    t.elevation[flip ? a + t.width + 2 : a] * Math.abs(1 - s - b) +
    t.elevation[a + 1] * (flip ? 1 - b : s) +
    t.elevation[a + t.width + 1] * (flip ? 1 - s : b)
  );
}
export function expedition(c) {
  const climateKit = {
    id: "survey",
    version: "1",
    inputs: { id: "integer", reality: "integer" },
    outputs: { world: "object" },
    execute: ({ id, reality }) => ({ world: resolve(c, id, reality) }),
  };
  const producer = {
    kind: "producer",
    id: "expedition",
    version: "2",
    inputs: climateKit.inputs,
    outputs: {world:"object",region:"object"},
    steps: [
      {
        id: "sample",
        use: "survey",
        version: "1",
        bind: { id: "input.id", reality: "input.reality" },
      },
      {id:"sites",use:regionKit.id,version:"1",bind:{world:"sample.world"}},
    ],
    publish: { world: "sample.world",region:"sites.region" },
  };
  return (id) => ({ survey: climateKit, expedition: producer,frontierRegion:regionKit,frontierSense:behaviorKit,frontierAgent:behaviorProducer })[id];
}
