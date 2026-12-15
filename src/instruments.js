import * as T from "three";
import { solid } from "./models.js";
import { V, clamp } from "./geo.js";

// All flight instruments are camera-relative. The person remains in the body frame.
export function instruments(scene, cam) {
  const cockpit = new T.Group(),
    walker = new T.Group(),
    cabin = new T.Group(),
    marker = new T.Group();
  scene.add(cam, walker, marker);
  cam.add(cockpit, cabin);
  const box = (p, c, x, y, z, a, b, d, lit = true) =>
    solid(p, new T.BoxGeometry(a, b, d), c, x, y, z, lit);
  const rail = 0x38485b,
    trim = 0xc48747;
  for (const side of [-1, 1]) {
    box(
      cockpit,
      rail,
      side * 0.65,
      0,
      -0.92,
      0.075,
      2,
      0.11,
      false,
    ).rotation.z = side * 0.28;
    box(
      cockpit,
      trim,
      side * 0.615,
      0,
      -0.89,
      0.007,
      2,
      0.03,
      false,
    ).rotation.z = side * 0.28;
    for (let i = 0; i < 6; i++)
      box(
        cockpit,
        i === 1 ? 0xffbe6a : 0x82c9d0,
        side * (0.09 + i * 0.068),
        -0.366,
        -0.77,
        0.04,
        0.012,
        0.014,
        false,
      );
    const leg = box(walker, 0x273448, side * 0.13, 0.43, 0, 0.18, 0.85, 0.2);
    leg.name = "leg" + side;
    box(walker, 0xcc713d, side * 0.34, 1.08, 0, 0.155, 0.62, 0.22);
    box(cabin, 0x162130, side * 1.5, 0, -1.7, 0.08, 4, 4);
    for (let j = 0; j < 4; j++) {
      box(cabin, 0x43526b, side * 1.32, -0.16, -0.8 - j * 0.88, 0.4, 2.4, 0.75);
      box(
        cabin,
        0x9cdbda,
        side * 1.11,
        0.41,
        -0.8 - j * 0.88,
        0.05,
        0.035,
        0.62,
        false,
      );
    }
  }
  box(cockpit, 0x17222d, 0, -0.49, -0.8, 2, 0.24, 0.16, false);
  box(walker, 0xc16a36, 0, 1.11, 0, 0.51, 0.66, 0.33);
  box(walker, rail, 0, 1.12, 0.21, 0.37, 0.48, 0.22);
  solid(walker, new T.SphereGeometry(0.244, 18, 14), 0xdecead, 0, 1.66, 0);
  box(walker, 0x172736, 0, 1.68, -0.175, 0.34, 0.145, 0.14);
  for (let j = 0; j < 5; j++) {
    const ring = solid(
      cabin,
      new T.TorusGeometry(1.55, 0.075, 8, 8),
      rail,
      0,
      0,
      -0.8 - j * 0.85,
    );
    ring.rotation.z = Math.PI / 8;
  }
  box(cabin, 0x1a2733, 0, -0.69, -1.88, 3, 0.13, 4);
  const lamp = new T.PointLight(0xffd6a3, 2.1, 4);
  lamp.position.set(-0.22, 0.34, -0.45);
  cabin.add(lamp);
  const fruit = new T.Group();
  cabin.add(fruit);
  solid(fruit, new T.SphereGeometry(0.128, 30, 18), 0xf57a15);
  for (let j = 0; j < 4; j++)
    solid(
      fruit,
      new T.TorusGeometry(0.128, 0.0027, 5, 42),
      0x321c15,
    ).rotation.y = (Math.PI * j) / 4;
  box(fruit, 0xcbb47f, 0.142, 0.046, 0, 0.09, 0.06, 0.005);
  solid(
    cabin,
    new T.TorusGeometry(0.095, 0.012, 8, 32),
    0xffc448,
    0.32,
    -0.16,
    -0.68,
    false,
  );
  solid(
    marker,
    new T.TorusGeometry(0.37, 0.022, 6, 28),
    0xffcd76,
    0,
    2.8,
    0,
    false,
  );
  box(marker, trim, 0, 1.18, 0, 0.04, 2.35, 0.04);
  const bezel = document.createElement("div");
  bezel.style.cssText =
    "position:fixed;z-index:1;inset:0;pointer-events:none;background:radial-gradient(circle closest-side,transparent 82%,#b3935c 82.5%,#121a20 83%,#050a10ed 87%);display:grid;place-items:center;color:#ffdc96;font:22px monospace";
  bezel.textContent = "—  +  —";
  document.body.append(bezel);
  const info = document.createElement("span");
  info.style.cssText =
    "position:absolute;top:63%;font:14px monospace;background:#08141dc9;padding:9px;border-radius:3px";
  bezel.append(info);
  bezel.style.display = "none";
  let focus = 2,
    scope = false,
    lock = null,
    original = cam.fov;
  function lens(on) {
    scope = on;
    lock = null;
    bezel.style.display = scope ? "grid" : "none";
    cam.fov = scope ? [48, 40, 30, 23, 18, 10][focus] : original;
    cam.updateProjectionMatrix();
  }
  function draw({
    s,
    n,
    f,
    world,
    w,
    foot,
    base,
    aim,
    ship,
    catalog,
    point,
    cabinOpen,
    walk,
  }) {
    cockpit.visible = !scope && !cabinOpen && !foot && s.view === "inside";
    cabin.visible = cabinOpen;
    fruit.position.set(-0.18, 0.04 + 0.04 * Math.sin(s.elapsed * 1.6), -0.79);
    fruit.rotation.y = s.elapsed * 0.36;
    walker.visible = !!(foot && s.view === "outside" && !scope);
    if (cockpit.visible || scope || cabinOpen) {
      ship.visible = false;
      cam.position.copy(base).addScaledVector(n, foot ? 1.72 : 2.6);
    }
    if (walker.visible) {
      walker.position.copy(base);
      walker.quaternion.setFromRotationMatrix(
        new T.Matrix4().makeBasis(
          V().crossVectors(f, n),
          n,
          f.clone().negate(),
        ),
      );
      for (const side of [-1, 1])
        walker.getObjectByName("leg" + side).rotation.x =
          side * Math.sin(s.elapsed * 10) * 0.38 * Number(walk);
      cam.position
        .copy(base)
        .addScaledVector(n, 2.28)
        .addScaledVector(aim, -4.5);
      const normal = cam.position.clone().normalize();
      cam.position.setLength(
        Math.max(cam.position.length(), world.R + world.ground(normal) + 0.75),
      );
      cam.lookAt(base.clone().addScaledVector(n, 1.5).addScaledVector(aim, 4));
    }
    marker.visible = !!point;
    if (point) {
      marker.position.copy(world.pos(point, 0));
      marker.quaternion.setFromUnitVectors(V(0, 1, 0), point);
    }
    if (!scope) return;
    const ranges = [
      "Hand",
      "Terrain",
      "Horizon",
      "Orbit",
      "Nearby stars",
      "Deep sky",
    ];
    let label = ranges[focus];
    const ray = new T.Ray(cam.position, aim);
    const hit = ray.intersectSphere(new T.Sphere(V(), world.R), V());
    if (hit) {
      const dir = hit.clone().normalize();
      label +=
        " · " +
        w.name +
        " · " +
        ((Math.asin(dir.y) * 180) / Math.PI).toFixed(2) +
        "° / " +
        ((Math.atan2(dir.x, -dir.z) * 180) / Math.PI).toFixed(2) +
        "°";
      lock = { body: w.id, site: dir.toArray() };
    } else if (focus >= 4) {
      const pts = catalog.xyz,
        offset = w.id * 3;
      let best = 0.996,
        selected = null;
      for (let i = 0; i < pts.length; i += 3) {
        const x = pts[i] - pts[offset],
          y = pts[i + 1] - pts[offset + 1],
          z = pts[i + 2] - pts[offset + 2],
          d = Math.sqrt(x * x + y * y + z * z);
        if (!d || (focus === 4 && d > 10)) continue;
        const score = (x * aim.x + y * aim.y + z * aim.z) / d;
        if (score > best) {
          best = score;
          selected = { body: i / 3, range: d };
        }
      }
      lock = selected;
      label += lock
        ? " · S" + (lock.body + 1) + " · " + lock.range.toFixed(2) + " pc"
        : " · sweep to acquire";
    } else {
      lock = null;
      label += " · pull out for stars";
    }
    info.textContent = label;
  }
  return {
    draw,
    lens,
    perform(t) {
      fruit.rotation.y = 0.34 * t;
      fruit.position.y = 0.035 + 0.028 * Math.sin(t * 1.7);
    },
    get active() {
      return scope;
    },
    get lock() {
      return lock;
    },
    adjust(d) {
      focus = clamp(focus + Math.sign(d), 0, 5);
      cam.fov = [48, 40, 30, 23, 18, 10][focus];
      cam.updateProjectionMatrix();
    },
    hide() {
      cabin.visible = marker.visible = walker.visible = cockpit.visible = false;
      lens(false);
    },
  };
}
