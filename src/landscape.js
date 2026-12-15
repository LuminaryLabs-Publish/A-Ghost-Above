import * as T from "three";
import { cube, V, rand, noise, clamp } from "./geo.js";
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
export function landscape(group, world, w) {
  const { R, seed, elevation } = world,
    cache = new Map(),
    woods = new Map();
  const material = new T.MeshLambertMaterial({
    vertexColors: true,
    flatShading: false,
  });
  const stone = color(28, 0.17, 0.42),
    ice = color(198, 0.18, 0.9),
    sand = color(39, 0.4, 0.64),
    climate = w.suitability > 0;
  const green = color(
    climate ? 77 + w.hue * 0.18 : 28,
    climate ? 0.4 : 0.35,
    0.38,
  );
  const bark = new T.CylinderGeometry(0.5, 1, 1, 5),
    fir = new T.ConeGeometry(1, 1, 6),
    rock = new T.DodecahedronGeometry(1),
    foliage = new T.MeshLambertMaterial({ flatShading: true });
  const obj = new T.Object3D(),
    up = V(0, 1, 0);
  function tile(face, x, y, size) {
    const positions = [],
      colors = [],
      indices = [],
      N = 12,
      stride = N + 1;
    const line = [];
    for (let j = 0; j <= N; j++)
      for (let i = 0; i <= N; i++) {
        const n = cube(face, x + (i / N) * size, y + (j / N) * size),
          h = elevation(n);
        const shade = noise(n.x * 680, n.y * 680, n.z * 680, seed);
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
        c.lerp(sand, clamp(1 - h / 6, 0, 1)).multiplyScalar(
          0.72 + shade * 0.48,
        );
        colors.push(c.r, c.g, c.b);
        positions.push(...n.multiplyScalar(R + h).toArray());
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
        v = V().fromArray(positions, 3 * a);
      positions.push(...v.setLength(v.length() - size * R * 0.045).toArray());
      colors.push(...colors.slice(a * 3, a * 3 + 3));
      indices.push(a, first + k, b, b, first + k, first + next);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    const m = new T.Mesh(g, material);
    group.add(m);
    return m;
  }
  function forest(face, x, y, size) {
    const root = new T.Group(),
      count = 78,
      base = new T.InstancedMesh(bark, foliage, count),
      crown = new T.InstancedMesh(climate ? fir : rock, foliage, count * 2);
    let j = 0;
    const colliders = [];
    for (let i = 0; i < count; i++) {
      const random = (k) => rand(x * 256, y * 256, i * 31 + k, seed + face);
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
      if (random(4) > (climate ? 0.36 + w.suitability * 0.54 : 0.22)) continue;
      const r = climate
        ? (3 + random(3) * 8) / Math.sqrt(w.gravity)
        : 0.55 + random(3) * 1.5;
      const position = n.clone().multiplyScalar(R + h);
      obj.quaternion.setFromUnitVectors(up, n);
      function stamp(inst, index, offset, width, height, tone) {
        obj.position.copy(position).addScaledVector(n, offset * r);
        obj.scale.set(width * r, height * r, width * r);
        obj.updateMatrix();
        inst.setMatrixAt(index, obj.matrix);
        inst.setColorAt(index, tone);
      }
      if (climate) {
        stamp(base, j, 0.15, 0.045, 0.83, stone);
        const tone = color(
          113 + w.hue * 0.22 + random(5) * 16,
          0.38,
          0.16 + 0.18 * random(6),
        );
        stamp(crown, 2 * j, 0.56, 0.25, 0.64, tone);
        stamp(
          crown,
          2 * j + 1,
          0.83,
          0.165,
          0.53,
          tone.clone().multiplyScalar(1.27),
        );
      } else stamp(crown, j, 0.24, 0.73, 1, stone);
      colliders.push({ n, r: climate ? 0.44 : r * 0.6, h: r * 1.1 });
      j++;
    }
    base.count = climate ? j : 0;
    crown.count = climate ? j * 2 : j;
    root.add(base, crown);
    root.userData.colliders = colliders;
    group.add(root);
    return root;
  }
  let last = V(),
    previous = -1,
    frame = 0;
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
      if (level === 8 && d < 260 && alt < 300) {
        if (!woods.has(key)) woods.set(key, forest(face, x, y, size));
        woods.get(key).userData.used = frame;
      }
      if (
        level < 2 ||
        (level < 10 &&
          Math.hypot(d, alt) < span * (level < 8 ? 2.2 : 1.55) &&
          (alt < 1200 || level < 6))
      ) {
        const a = size / 2;
        for (const u of [x, x + a])
          for (const v of [y, y + a]) walk(face, u, v, a, level + 1);
        return;
      }
      if (alt < 900 && d > Math.sqrt(2 * R * (alt + 650)) + span) return;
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
      for (const g of [bark, fir, rock, material, foliage]) g.dispose();
    },
  };
}
