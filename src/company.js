import * as T from "three";
import { solid } from "./models.js";
import { V } from "./geo.js";
import { staging } from "kits/staging.js";
const iron = 0x26354b,
  brass = 0xc58545,
  canvas = 0xefe1b7,
  oak = 0x74503a,
  sea = 0x298a88;
export function company(planet, world, s, w, beats) {
  const zone =
    w.id === 2714 && w.reality === 2
      ? "lamp"
      : w.id === 2713
        ? ["rain", "city", "salt"][w.reality]
        : null;
  const root = new T.Group();
  planet.add(root);
  const players = [];
  if (!zone) return root;
  const cast = staging({
    seed: s.seed,
    beats,
    zone,
    choices: s.journey.choices,
  });
  function place(x, z) {
    const g = new T.Group(),
      n = world.site(x, z);
    root.add(g);
    g.position.copy(world.pos(n));
    g.quaternion.setFromUnitVectors(V(0, 1, 0), n);
    return g;
  }
  const box = (g, c, x, y, z, a, b, d) =>
    solid(g, new T.BoxGeometry(a, b, d), c, x, y, z);
  const tube = (g, c, x, y, z, r, h, r2 = r) =>
    solid(g, new T.CylinderGeometry(r, r2, h, 12), c, x, y, z);
  const wheel = (g, r, y) =>
    solid(g, new T.TorusGeometry(r, 0.055, 7, 28), brass, 0, y, 0);
  const ball = (g, c, x, y, z, a, b = a, d = a) => {
    const o = solid(g, new T.SphereGeometry(1, 12, 9), c, x, y, z);
    o.scale.set(a, b, d);
    return o;
  };
  for (const {
    site,
    actor,
    point: [x, z],
    appearance: a,
    prop,
    answer,
  } of cast) {
    const g = place(x + 2.4, z - 1.1);
    g.name = site;
    const hit = answer !== null;
    const shelter = () => {
      for (const side of [-1, 1])
        tube(g, oak, side * 1.34, 1.22, 0, 0.075, 2.44);
      box(g, hit ? sea : canvas, 0, 2.38, 0, 3.3, 0.15, 2.2).rotation.x = 0.19;
      box(g, oak, 0, 0.82, 0, 2.8, 0.12, 1.1);
    };
    switch (prop) {
      case "boat":
      case "ferry":
        ball(g, oak, 0, 0.32, 0, 1.85, 0.47, 0.68);
        tube(g, iron, 0, 1.98, 0, 0.052, 3.6);
        if (answer !== 1)
          solid(
            g,
            new T.CircleGeometry(1.26, 3),
            canvas,
            0.46,
            2.31,
            0.08,
          ).rotation.z = 0.5;
        break;
      case "aerial":
      case "beacon":
      case "column": {
        const h = prop === "beacon" ? 15 : 5;
        tube(g, prop === "beacon" ? canvas : iron, 0, h / 2, 0, 0.58, h, 1.3);
        for (const y of [0.32, 0.78, 1]) tube(g, brass, 0, h * y, 0, 1.04, 0.3);
        ball(g, answer === 0 ? iron : 0xffd089, 0, h + 0.68, 0, 0.75);
        tube(g, iron, 0, h + 1.65, 0, 0.04, 0.94, 1.12);
        break;
      }
      case "nest":
        tube(g, oak, 0, 1.15, 0, 0.22, 2.3, 0.42);
        for (let k = 0; k < 6; k++)
          ball(
            g,
            0x59714c,
            Math.cos(k),
            2.9,
            0.89 * Math.sin(k),
            1.08,
            0.8,
            1.02,
          );
        ball(g, brass, 0, 1.97, 0.47, 0.52, 0.18, 0.5);
        for (let k = -1; k <= 1; k++)
          ball(g, canvas, 0.18 * k, 2.12, 0.6, 0.092, 0.14, 0.1);
        break;
      case "pump":
      case "wheel":
        box(g, oak, 0, 0.86, -0.42, 1.64, 1.72, 0.74);
        if (answer !== 1) {
          wheel(g, 0.84, 1.05);
          for (let k = 0; k < 6; k++)
            box(g, brass, 0, 1.05, 0, 1.67, 0.08, 0.08).rotation.z =
              (k * Math.PI) / 6;
        }
        break;
      case "bell":
        tube(g, iron, 0, 1.81, 0, 0.095, 3.62);
        box(g, oak, 0, 3.4, 0, 2.15, 0.13, 0.15);
        for (const side of [-1, 1])
          tube(g, brass, 0.65 * side, 2.92, 0, 0.14, 0.68, 0.4);
        break;
      case "pool":
      case "well":
        tube(g, iron, 0, 0.12, 0, 1.37, 0.64);
        tube(g, sea, 0, 0.45, 0, 1.16, 0.04);
        if (hit) tube(g, brass, 0.99, 0.85, 0, 0.045, 1.6);
        break;
      case "tent":
      case "camp":
        tube(g, canvas, 0, 1.12, 0, 0.26, 2.44, 1.9);
        box(g, iron, 0, 0.7, 1.2, 0.75, 1.45, 0.2);
        ball(g, 0xff904b, 0, 0.25, 2.44, 0.39, 0.54, 0.39);
        break;
      default:
        shelter();
        for (let j = 0; j < 7; j++) {
          if (prop === "laundry")
            box(
              g,
              [canvas, sea, brass][j % 3],
              (j - 3) * 0.38,
              1.72,
              0.14,
              0.34,
              0.82,
              0.04,
            );
          else if (prop === "shelf")
            box(
              g,
              j % 2 ? iron : brass,
              (j - 3) * 0.34,
              1.23,
              0,
              0.24,
              0.74,
              0.38,
            );
          else
            ball(
              g,
              prop === "stove" ? iron : 0xf68d29,
              (j - 3) * 0.32,
              1.01,
              0,
              0.15,
            );
        }
    }
    const flooded =
      zone === "city" &&
      ((prop === "stall" && s.journey.choices[13] === 0) ||
        (prop === "shelf" && s.journey.choices[13] === 1));
    if (flooded) box(g, 0x217090, 0, 0.51, 0, 4.4, 0.98, 4.8);
    if (["Radio", "Vale", "The Architects"].includes(actor)) continue;
    const person = place(x - 1.15, z - 0.35),
      body = new T.Group();
    person.add(body);
    body.scale.setScalar(actor === "Fen" ? 0.79 : a.height);
    const c = actor === "The Ghost" ? 0x94cfd3 : a.coat;
    const arms = [];
    for (const sign of [-1, 1]) {
      tube(body, iron, 0.11 * sign, 0.48, 0, 0.106, 0.84, 0.082);
      box(body, 0x241c19, 0.11 * sign, 0.077, 0.046, 0.18, 0.148, 0.32);
      const arm = new T.Group();
      arm.position.set(0.254 * sign, 1.36, 0);
      body.add(arm);
      tube(arm, c, 0, -0.246, 0, 0.09, 0.51, 0.07);
      ball(arm, a.skin, 0, -0.56, 0.046, 0.067, 0.097, 0.073);
      arms.push(arm);
    }
    tube(body, c, 0, 1.04, 0, 0.246, 0.81, 0.3);
    tube(body, brass, 0, 0.94, 0, 0.285, 0.07);
    const head = new T.Group();
    head.position.y = 1.59;
    body.add(head);
    ball(head, a.skin, 0, 0, 0, 0.165, 0.218, 0.17);
    ball(head, 0x302422, 0, 0.094, -0.048, 0.188, 0.154, 0.184);
    for (const sign of [-1, 1])
      ball(head, iron, 0.066 * sign, 0.015, 0.155, 0.017, 0.013, 0.012);
    ball(head, a.skin, 0, -0.011, 0.166, 0.029, 0.036, 0.031);
    tube(body, canvas, 0, 1.39, 0, 0.218, 0.114, 0.262);
    players.push({ person, head, arms, phase: a.phase });
  }
  root.userData.animate = (t, base) => {
    const near =
      base.distanceToSquared(world.pos(world.site(12, -54))) < 320 * 320;
    root.visible = near;
    if (!near) return;
    for (const { person, head, arms, phase } of players) {
      const delta = base.clone().sub(person.position);
      if (delta.lengthSq() > 30 * 30) continue;
      const close = delta.lengthSq() < 49;
      person.children[0].rotation.y = Math.atan2(delta.x, delta.z);
      head.rotation.x = 0.08 * Math.cos(2 * t + phase);
      arms[0].rotation.x = close
        ? -0.94 + 0.27 * Math.sin(t * 2 + phase)
        : 0.09;
      arms[1].rotation.z = 0.13 + 0.09 * Math.sin(2 * t + phase);
    }
  };
  return root;
}
