import * as T from "three";
import { solid } from "./models.js";
import { V, clamp } from "./geo.js";

// All flight instruments are camera-relative. The person remains in the body frame.
export function instruments(scene, cam, station) {
  const walker = new T.Group(),
    marker = new T.Group();
  scene.add(cam, walker, marker);

  const box = (p, c, x, y, z, a, b, d, lit = true) =>
    solid(p, new T.BoxGeometry(a, b, d), c, x, y, z, lit);
  const rail = 0x38485b,
    trim = 0xc48747;
  for (const side of [-1, 1]) {
    const leg = box(walker, 0x273448, side * 0.13, 0.43, 0, 0.18, 0.85, 0.2);
    leg.name = "leg" + side;
    box(walker, 0xcc713d, side * 0.34, 1.08, 0, 0.155, 0.62, 0.22);
  }
  box(walker, 0xc16a36, 0, 1.11, 0, 0.51, 0.66, 0.33);
  box(walker, rail, 0, 1.12, 0.21, 0.37, 0.48, 0.22);
  solid(walker, new T.SphereGeometry(0.244, 18, 14), 0xdecead, 0, 1.66, 0);
  box(walker, 0x172736, 0, 1.68, -0.175, 0.34, 0.145, 0.14);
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
    "position:absolute;top:63%;max-width:88vw;text-align:center;font:clamp(11px,1.5vw,16px) monospace;background:#08141dc9;padding:9px;border-radius:3px";
  bezel.append(info);
  bezel.style.display = "none";
  let focus = 2,
    scope = false,
    lock = null,
    original = cam.fov;
  function lens(on) {
    scope = on;
    lock = null;
    cam.clearViewOffset();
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
    const seated = !scope && !foot && s.view === "inside";
    // Fit the planet between the glareshield and canopy. Keep targeting on
    // the unshifted optical axis when the actual scope is raised.
    if(seated && !cabinOpen && !station.cabin){
      const height = Math.max(0,base.length()-world.R);
      const orbit = clamp((height/world.R-.18)/1.3,0,1);
      const narrow = clamp((1.2-cam.aspect)/.74,0,1);
      cam.fov = 69+20*narrow + orbit*(18+21*narrow);
      const lift=(.096+.032*orbit)*(1-.5*narrow);
      cam.setViewOffset(innerWidth,innerHeight,0,innerHeight*lift,innerWidth,innerHeight);
    } else if(station.cabin&&!scope){
      cam.fov=79;cam.clearViewOffset();
      cam.rotateY(station.cabin.yaw);cam.rotateX(station.cabin.pitch);
    } else if(!scope && (cam.view?.enabled || cam.fov!==original)) {
      cam.fov=original;cam.clearViewOffset();
    }
    walker.visible = !!(foot && s.view === "outside" && !scope);
    if (seated || scope || cabinOpen || station.cabin) {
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
    marker.scale.setScalar(scope && point ? Math.max(1,(base.length()-world.R)/260) : 1);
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
      station.visual(t);
    },
    get active() {
      return scope;
    },
    get lock() {
      return lock;
    },
    adjust(d) {
      focus = clamp(focus + Math.sign(d), 0, 5);
      station.focus(focus/5);
      cam.fov = [48, 40, 30, 23, 18, 10][focus];
      cam.updateProjectionMatrix();
    },
    hide() {
      station.hide();
      marker.visible = walker.visible = false;
      lens(false);
    },
  };
}
