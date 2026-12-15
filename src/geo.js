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
export function globe(w) {
  const R = 5200 + Math.round(w.radius * 2400),
    seed = Math.imul(1 + w.id, 1429591);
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
      R *
        (land +
          0.094 * peak +
          0.009 * N(40) +
          0.004 * N(99) +
          0.0018 * N(260)) +
      0.86 * N(830);
    // Flat survey apron surrounded by a valley and a continuous winding channel.
    if (y < 0.95) return h;
    const d = Math.hypot(x, z) * R;
    const river = Math.abs(x * R - 118 - 29 * Math.sin((z * R) / 100));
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
  const ground = (n) => Math.max(0, elevation(n));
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
  return { R, seed, elevation, ground, pos, site, safe, grade };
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
