import * as T from "three";
import { V, rand } from "./geo.js";
import {
  grove,
  tick,
  treeArtifact,
} from "../../NexusFactory-Kits/src/ecology.js";
export function solid(parent, g, color, x = 0, y = 0, z = 0, lit = true) {
  const m = new T.Mesh(
    g,
    lit
      ? new T.MeshStandardMaterial({ color, flatShading: true })
      : new T.MeshBasicMaterial({ color }),
  );
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
function box(p, c, x, y, z, a, b, d) {
  return solid(p, new T.BoxGeometry(a, b, d), c, x, y, z);
}
function orb(p, c, x, y, z, a, b, d) {
  const m = solid(p, new T.IcosahedronGeometry(1, 1), c, x, y, z);
  m.scale.set(a, b, d);
  return m;
}
const ivory = 0xe8e5d6,
  dark = 0x243143,
  gold = 0xff792b,
  glass = 0x193955,
  lit = 0x83fffb;
export function ship() {
  const g = new T.Group();
  orb(g, ivory, 0, 1.38, 0, 1.58, 0.88, 3.7);
  orb(g, glass, 0, 1.98, -1, 1.11, 0.72, 1.88);
  box(g, gold, 0, 2.18, 1, 0.5, 0.26, 2.45);
  for (const side of [-1, 1]) {
    const fin = box(g, ivory, 2.2 * side, 1.34, 0.58, 3.5, 0.24, 2.5);
    fin.rotation.y = -side * 0.33;
    box(g, gold, side * 3.69, 1.35, 1.07, 0.44, 0.29, 2.65).rotation.y =
      -side * 0.33;
    const x = side * 1.92;
    solid(
      g,
      new T.CylinderGeometry(0.57, 0.46, 4, 12),
      dark,
      x,
      1.57,
      0.58,
    ).rotation.x = Math.PI / 2;
    solid(
      g,
      new T.CylinderGeometry(0.59, 0.59, 0.64, 12),
      gold,
      x,
      1.57,
      1.85,
    ).rotation.x = Math.PI / 2;
    solid(g, new T.CircleGeometry(0.39, 24), lit, x, 1.57, 2.6, false);
    box(g, ivory, x, 2.45, 1.96, 0.16, 1.65, 1.18).rotation.x = 0.45;
    for (const z of [-1.2, 1.2]) {
      box(g, dark, 1.1 * side, 0.49, z, 0.18, 1.2, 0.18);
      box(g, ivory, 1.1 * side, 0.13, z, 0.51, 0.2, 0.94);
    }
  }
  box(g, dark, 0, 0.51, 3.17, 1.35, 0.14, 2.35).rotation.x = 0.39;
  return g;
}
export function station(group, w, world, s, region, engine) {
  const { site, pos } = world,
    blocks = [],
    creatures = [],
    village = new T.Group();
  group.add(village);
  function anchor(x, z) {
    const n = site(x, z),
      g = new T.Group();
    village.add(g);
    g.position.copy(pos(n));
    g.quaternion.setFromUnitVectors(V(0, 1, 0), n);
    return g;
  }
  const wet = !!w.suitability,
    stage = s.logs[w.key]?.stage || 0,
    restored = stage === 2;
  const signal = anchor(0, -21);
  box(signal, dark, 0, 1.1, 0, 1.35, 2.2, 1.35);
  box(signal, ivory, 0, 2.31, 0, 1.52, 0.24, 1.52);
  solid(
    signal,
    new T.OctahedronGeometry(0.6),
    restored ? lit : 0xffb556,
    0,
    3.3,
    0,
    false,
  );
  box(signal, gold, 0, 1.4, 0.7, 1, 0.54, 0.1);
  blocks.push([0, -21, 1]);
  for (let i = 0; i < 3 + (w.id % 4); i++) {
    const x = (i % 2 ? 1 : -1) * (23 + rand(i, w.id, 5) * 13),
      z = -33 + Math.floor(i / 2) * 21;
    const g = anchor(x, z),
      diameter = 4 + rand(i, w.id, 2) * 2;
    solid(
      g,
      new T.CylinderGeometry(diameter, diameter, 4, 10),
      ivory,
      0,
      1.65,
      0,
    );
    solid(
      g,
      new T.CylinderGeometry(diameter + 0.1, diameter + 0.1, 0.86, 10),
      glass,
      0,
      2.62,
      0,
    );
    solid(
      g,
      new T.CylinderGeometry(1.65, diameter + 0.34, 1.5, 10),
      w.reality === 1 ? gold : dark,
      0,
      4.36,
      0,
    );
    box(g, gold, 0, 1.08, diameter * 0.97, 1.9, 2.35, 0.47);
    box(g, dark, 0, 5.83, 0, 0.13, 2, 0.13);
    solid(g, new T.OctahedronGeometry(0.24), lit, 0, 6.95, 0, false);
    blocks.push([x, z, diameter + 0.35]);
  }
  // Open field laboratory with an accessible central aisle.
  const lab = anchor(0, -40);
  for (const x of [-5, 5]) {
    for (const z of [-4, 4]) {
      box(lab, dark, x, 2, z, 0.45, 4, 0.45);
      blocks.push([x, z - 40, 0.36]);
    }
    if (x < 0) continue; // Leave the trail-facing side open.
    box(lab, ivory, x, 1.2, 0, 0.24, 2.4, 8);
    for (let z = -3; z <= 3; z++) blocks.push([x, z - 40, 0.5]);
  }
  box(lab, ivory, 0, 4, 0, 11, 0.42, 9);
  box(lab, gold, 0, 3.74, 4.4, 10, 0.35, 0.3);
  box(lab, dark, 2, 0.6, -2, 5, 1.2, 1.3);
  box(lab, glass, 2, 1.8, -2.35, 3.8, 1.3, 0.2);
  for (let x = 0; x <= 4; x++) blocks.push([x, -42, 0.8]);
  if (wet || s.logs[w.key]?.resolution === "restore") {
    const age = Math.min(63, 19 + Math.floor(s.elapsed / 45));
    const trees = tick(grove(w.key, 7), {
      steps: age,
      water: Math.min(1, w.water + (restored ? 0.24 : 0)),
      light: 0.86,
      wind: 0.12,
    });
    for (const tree of trees.trees) {
      const x = tree.x + Math.sign(tree.x || 1) * 9,
        z = -15 + tree.z;
      const g = anchor(x, z);
      blocks.push([x, z, 0.7]);
      for (const p of treeArtifact(tree).meshes) {
        const geo = new T.BufferGeometry();
        geo.setAttribute(
          "position",
          new T.Float32BufferAttribute(p.positions, 3),
        );
        geo.setIndex(p.indices);
        geo.computeVertexNormals();
        solid(
          g,
          geo,
          p.material === "leaf"
            ? new T.Color().setHSL(
                (w.hue + tree.species * 36) / 360,
                0.65,
                0.46,
              )
            : 0x60352a,
        );
      }
    }
    for (
      let i = 0;
      i < Math.min(9, Math.floor(w.herd) + (restored ? 3 : 0));
      i++
    ) {
      const g = anchor(0, 0);
      orb(g, 0xc28f62, 0, 0.93, 0, 0.48, 0.5, 0.93);
      orb(g, 0x523c35, 0, 1.43, -0.73, 0.32, 0.4, 0.49);
      for (const side of [-1, 1]) {
        box(g, ivory, side * 0.2, 1.95, -0.71, 0.09, 0.7, 0.1).rotation.z =
          -side * 0.31;
        for (const z of [-0.5, 0.5])
          box(g, dark, side * 0.28, 0.4, z, 0.14, 0.85, 0.14);
      }
      creatures.push(g);
    }
  }
  if (s.logs[w.key]?.resolution === "shelter") {
    const building = anchor(7, -31);
    for (const x of [-2, 2])
      for (const z of [-2, 2]) box(building, gold, x, 1.4, z, 0.18, 2.8, 0.18);
    box(building, ivory, 0, 2.9, 0, 5, 0.2, 5);
    for (let i = -1; i <= 1; i++)
      orb(building, 0x5ddc98, i, 1, 0, 0.45, 0.95, 0.45);
  }
  if (restored) {
    const g = anchor(4, -21);
    box(g, ivory, 0, 0.78, 0, 0.4, 1.6, 0.4);
    orb(g, wet ? 0x45ab61 : gold, 0, 1.74, 0, 1, 0.89, 1);
  }
  if (s.logs[w.key]?.origin) {
    const g = anchor(-4, -21);
    box(g, 0x63412f, 0, 1, 0, 0.22, 2, 0.22);
    orb(g, 0xc66cf2, 0, 2, 0, 1.25, 1, 1.25);
  }
  const memory = s.profile.memory,
    actors = [];
  function inhabit(role, g, x, z, index = "") {
    const id = region.key + "/" + role + index;
    const state = (memory[id] ??= { x, z, trust: false });
    actors.push({ id, g, role, state, x, z, phase: actors.length });
  }
  creatures.forEach((g, i) => inhabit("grazer", g, 16 + i * 1.2, 19, i));
  for (const role of region.inhabitants) {
    if (role === "grazer") continue;
    const [x, z] =
      region.stops[role === "keeper" ? 1 : role === "warden" ? 4 : 3];
    const g = anchor(x, z);
    if (role === "keeper") {
      box(g, ivory, 1, 1, 0, 0.68, 1.65, 0.65);
      orb(g, glass, 1, 2, 0, 0.46, 0.46, 0.46);
      box(g, gold, 1, 1.44, 0, 0.84, 0.17, 0.8);
    } else if (role === "warden") {
      solid(g, new T.OctahedronGeometry(1.2), glass, 0, 2.6, 0);
      for (const side of [-1, 1])
        box(g, gold, side * 1.25, 2.6, 0, 1, 0.12, 0.38);
    } else {
      orb(g, dark, 0, 0.9, 0, 0.69, 0.74, 1.5);
      for (const side of [-1, 1])
        for (const a of [-1, 0, 1])
          box(g, gold, side * 0.55, 0.6, a, 0.12, 1.3, 0.15);
    }
    inhabit(role, g, x, z);
  }
  for (const [i, [x, z]] of region.stops.entries()) {
    if (i < 2 || i === 6) continue;
    const g = anchor(x, z);
    solid(
      g,
      new T.OctahedronGeometry(0.44),
      i === 5 ? 0x80fdb3 : gold,
      0,
      1.9,
      0,
      false,
    );
    box(g, dark, 0, 0.75, 0, 0.1, 1.5, 0.1);
  }
  const source = engine.open("frontierAgent");
  for (const actor of actors) actor.brain = source.fork();
  let busy = false,
    last = -1;
  function update(t, player) {
    if (
      busy ||
      t - last < 0.45 ||
      player.distanceTo(signal.getWorldPosition(V())) > 520
    )
      return;
    last = t;
    busy = true;
    Promise.all(
      actors.map(async (a) => {
        const p = a.state,
          range = player.distanceTo(pos(site(p.x, p.z)));
        const trusted =
          p.trust || (s.profile.quests[region.key]?.index || 0) > 5;
        const { outputs } = await a.brain.produce({
          role: a.role,
          state: p,
          sense: {
            range,
            permit: trusted,
            hungry: Math.floor(t / 19 + a.phase) % 3 === 0,
            storm: w.pressure > 1.2 && Math.floor(t / 66) % 4 === 3,
          },
        });
        if (memory[a.id] !== p || !village.parent) return;
        Object.assign(p, outputs.state);
        if (a.role === "warden" && range >= 4 && range < 11) {
          p.patience = (p.patience || 0) + 1;
          if (p.patience >= Math.max(2, 7 - s.profile.skills.Diplomacy))
            p.trust = true;
        }
        if (p.action === "pursue" && range < 3)
          s.profile.health = Math.max(
            0,
            s.profile.health -
              (s.profile.difficulty === "Story"
                ? 1
                : s.profile.difficulty === "Frontier"
                  ? 6
                  : 3),
          );
        if (a.role === "warden" || a.role === "keeper") return;
        const theta = t * 0.37 + a.phase,
          u = p.x - player.x,
          v = p.z - player.z,
          dist = Math.hypot(u, v) || 1;
        const fleeing = p.action === "flee",
          chasing = p.action === "pursue";
        const tx = fleeing
          ? p.x + (u * 4) / dist
          : chasing
            ? player.x
            : a.x + Math.cos(theta) * (p.action === "forage" ? 4 : 9);
        const tz = fleeing
          ? p.z + (v * 4) / dist
          : chasing
            ? player.z
            : a.z + Math.sin(theta) * 6;
        const speed = fleeing ? 0.7 : 0.32;
        const x =
          a.x + Math.max(-22, Math.min(22, p.x + (tx - p.x) * speed - a.x));
        const z =
          a.z + Math.max(-22, Math.min(22, p.z + (tz - p.z) * speed - a.z));
        if (world.elevation(site(x, z)) > 0) {
          p.x = x;
          p.z = z;
        }
      }),
    )
      .catch((e) => console.error("Frontier decision", e))
      .finally(() => {
        busy = false;
      });
  }
  const obstacles = blocks.map(([x, z, r]) => [site(x, z), r]);
  return {
    village,
    signal,
    blocked(n, r) {
      return obstacles.some(([p, a]) => p.distanceTo(n) * world.R < a + r);
    },
    animate(t, player) {
      signal.children[2].rotation.y = t;
      update(t, player);
      for (const a of actors) {
        const target = pos(site(a.state.x, a.state.z)),
          delta = target.clone().sub(a.g.position);
        a.g.position.lerp(target, 0.1);
        if (delta.lengthSq() > 0.001)
          a.g.rotation.y = Math.atan2(delta.x, delta.z);
        if (a.role === "warden")
          a.g.rotation.y = t * (a.state.action === "warn" ? 3 : 0.3);
      }
    },
  };
}
