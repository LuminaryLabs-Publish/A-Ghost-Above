import * as T from "three";
import { V, rand } from "./geo.js";
import { grove, tick, treeArtifact } from "kits/ecology.js";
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
export function station(group, w, world, s) {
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
    box(lab, ivory, x, 1.2, 0, 0.24, 2.4, 8);
    for (let z = -3; z <= 3; z++) blocks.push([x, z - 40, 0.5]);
  }
  box(lab, ivory, 0, 4, 0, 11, 0.42, 9);
  box(lab, gold, 0, 3.74, 4.4, 10, 0.35, 0.3);
  box(lab, dark, 0, 0.6, -2, 5, 1.2, 1.3);
  box(lab, glass, 0, 1.8, -2.35, 3.8, 1.3, 0.2);
  for (let x = -2; x <= 2; x++) blocks.push([x, -42, 0.8]);
  if (wet) {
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
    for (let i = 0; i < Math.min(9, Math.floor(w.herd)); i++) {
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
  const obstacles = blocks.map(([x, z, r]) => [site(x, z), r]);
  return {
    village,
    signal,
    blocked(n, r) {
      return obstacles.some(([p, a]) => p.distanceTo(n) * world.R < a + r);
    },
    animate(t, player) {
      signal.children[2].rotation.y = t;
      creatures.forEach((g, i) => {
        const a = t * 0.12 + 2 * i,
          x = 17 * Math.cos(a),
          z = 22 + 8 * Math.sin(a);
        g.position.copy(pos(site(x, z)));
        g.rotation.y = a + Math.PI / 2;
        g.position.y += 0.08 * Math.sin(t * 5 + i);
        if (g.position.distanceTo(player) < 5) g.rotation.y += Math.PI;
      });
    },
  };
}
