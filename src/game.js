import * as T from "three";
import { catalog, resolve, expedition, history } from "kits/continuum.js";
import { createSeededRandom } from "kits/foundation/random.js";
import { createFactoryService } from "engine/core-domains/factory/services.js";
import { initial, restore, interact } from "./state.js";
import {
  V,
  advance,
  point,
  savePoint,
  globe,
  rand,
  clamp,
  noise,
} from "./geo.js";
import { landscape, dispose } from "./landscape.js";
import { solid, ship, station } from "./models.js";
const $ = (id) => document.getElementById(id);
window.addEventListener("error", (e) => {
  $("note").textContent = "Flight interrupted. Reload to resume. " + e.message;
});
let s = initial(),
  storage = true;
const key = "ghost/planetfall/2";
try {
  const json = localStorage.getItem(key) || localStorage.getItem(s.schema);
  if (json) s = restore(json);
} catch {
  storage = false;
}
s.elapsed = Number.isFinite(s.elapsed) && s.elapsed >= 0 ? s.elapsed : 0;
const c = catalog(s.seed),
  engine = createFactoryService(expedition(c));
const renderer = new T.WebGLRenderer({
  antialias: true,
  logarithmicDepthBuffer: true,
});
const canvas = renderer.domElement,
  scene = new T.Scene(),
  cam = new T.PerspectiveCamera(62, 1, 0.08, 130000);
document.body.append(canvas);
const gl = renderer.getContext(),
  ext = gl.getExtension("WEBGL_debug_renderer_info"),
  lite = /swiftshader|software|llvmpipe/i.test(
    ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "",
  );
function resize() {
  renderer.setPixelRatio(Math.min(lite ? 0.69 : 1.5, devicePixelRatio));
  renderer.setSize(innerWidth, innerHeight);
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
}
window.onresize = resize;
resize();
const sun = new T.DirectionalLight(0xffe5bf, 2.35),
  ambient = new T.HemisphereLight(0xe1f6ff, 0xb49780, 1.48);
const map = new T.Group(),
  planet = new T.Group(),
  skiff = ship();
scene.add(sun, ambient, map, planet, skiff);
const arr = (g, k, v, n = 3) => g.setAttribute(k, new T.BufferAttribute(v, n));
function galaxy() {
  const g = new T.BufferGeometry(),
    col = [],
    size = [],
    rnd = createSeededRandom("light");
  arr(g, "position", c.xyz);
  for (let i = 0; i < 100000; i++) {
    const r = V()
        .fromArray(c.xyz, i * 3)
        .length(),
      warm = r < 9 || c.bodies[i * 5] < 0.64;
    col.push(
      ...(warm ? [1, 0.54, 0.23] : r < 22 ? [0.52, 0.56, 1] : [0.26, 0.57, 1]),
    );
    size.push(0.8 + 3 * rnd() ** 6 + (i % 17 === 0 ? 13 : 0));
  }
  arr(g, "tone", new Float32Array(col));
  arr(g, "radius", new Float32Array(size), 1);
  map.add(
    new T.Points(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader:
          "attribute vec3 tone;attribute float radius; varying vec3 v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(radius*128./max(1.,-p.z),1.,55.);v=tone*(radius>10.?0.027:radius<1.1?.21:.83);}",
        fragmentShader:
          "varying vec3 v;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(v,exp(-d*d*17.));}",
      }),
    ),
  );
}

galaxy();
const halo = solid(
  map,
  new T.RingGeometry(0.85, 1, 48),
  0xffce75,
  0,
  0,
  0,
  false,
);
halo.material.depthTest = false;
halo.material.transparent = true;
halo.renderOrder = 4;
const coords = (i) => V().fromArray(c.xyz, 3 * i);
const stars = new T.BufferGeometry(),
  positions = new Float32Array(c.xyz.length);
arr(stars, "position", positions);
const sky = new T.Points(
  stars,
  new T.PointsMaterial({
    color: 0xc5e5ff,
    size: 1.32,
    sizeAttenuation: false,
    transparent: true,
    depthWrite: false,
    fog: false,
  }),
);
sky.frustumCulled = false;
sky.renderOrder = -2;
scene.add(sky);
const moon = solid(scene, new T.IcosahedronGeometry(1340, 3), 0xb4c6d8);
const skyLight = solid(
  scene,
  new T.SphereGeometry(870, 32, 24),
  0xfff1c2,
  0,
  0,
  0,
  false,
);
skyLight.material.fog = false;
moon.material.fog = false;
const keys = new Set(),
  fog = new T.FogExp2(),
  space = new T.Color(0x020613);
let lastAge = 0,
  w,
  world,
  terrain,
  outpost,
  cloud,
  air,
  water,
  signal,
  sitePos;
let status = "flight",
  n = V(0, 1, 0),
  f = V(0, 0, -1),
  park = null,
  alt = 17000,
  look = 0,
  velocity = 0,
  bounce = 0,
  auto = "",
  messageTime = 0,
  elapsedSave = 0,
  paused = false,
  opening = false,
  moveSpeed = 0;
let chart = false,
  target = s.id,
  rotation = 0,
  incline = 0.89,
  zoom = 1,
  route = null,
  drag = null;
const dist = (a, b) => Math.acos(clamp(a.dot(b), -1, 1)) * world.R;
const record = () => s.logs[w.key],
  done = () => record()?.stage === 2;
const meters = (x) =>
  x > 1000 ? (x / 1000).toFixed(1) + " km" : Math.round(x) + " m";
function note(str, ms = 3600) {
  $("note").textContent = str;
  messageTime = performance.now() + ms;
}
function save() {
  if (!storage || !world || opening) return;
  s.flight = {
    status,
    loc: savePoint(n, f),
    park: park ? savePoint(park.n, park.f) : null,
    alt,
    look,
    body: w.key,
  };
  try {
    localStorage.setItem(key, JSON.stringify(s));
  } catch {
    storage = false;
    note("Storage unavailable · progress is temporary");
  }
}
window.addEventListener("pagehide", save);
function traffic() {
  if (outpost) {
    planet.remove(outpost.village);
    dispose(outpost.village);
  }
  lastAge = Math.floor(s.elapsed / 45);
  outpost = station(planet, w, world, s);
}
async function enter(id, r, first = false) {
  opening = true;
  const production = await engine.produce("expedition", { id, reality: r });
  s.year = Math.min(4096, Math.max(s.year, Math.floor(s.elapsed / 45)));
  w = history(production.outputs.world, s.year);
  s.id = target = id;
  s.reality = r;
  world = globe(w);
  const { R } = world;
  if (terrain) terrain.close();
  dispose(planet);
  outpost = null;
  terrain = landscape(planet, world, w);
  water = solid(planet, new T.SphereGeometry(R, 256, 160), 0x11668a);
  water.material.roughness = 0.32;
  const data = document.createElement("canvas");
  data.width = 512;
  data.height = 256;
  const ctx = data.getContext("2d"),
    random = createSeededRandom(w.key);
  ctx.fillStyle = "rgba(255,255,255,.16)";
  for (let i = 0; i < 50 + 115 * w.water; i++) {
    const x = random() * 512,
      y = random() * 256;
    for (let j = 0; j < 104; j++) {
      const dx = (random() + random() - 1) * 28;
      ctx.beginPath();
      ctx.ellipse(
        (x + dx + 512) % 512,
        y + Math.sin(dx * 0.12 + x) * 3 + (random() + random() - 1) * 7,
        random() * 6,
        random() * 1.5,
        0,
        0,
        7,
      );
      ctx.fill();
    }
  }
  cloud = solid(planet, new T.SphereGeometry(R + 615, 96, 60), 0xffffff);
  Object.assign(cloud.material, {
    map: new T.CanvasTexture(data),
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    opacity: 0.8,
  });
  air = solid(
    planet,
    new T.SphereGeometry(R + 500, 80, 48),
    0x539ae4,
    0,
    0,
    0,
    false,
  );
  air.material.dispose();
  air.material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { opacity: { value: 1 } },
    vertexShader:
      "varying float a;void main(){vec4 v=modelViewMatrix*vec4(position,1.);a=pow(1.-abs(dot(normalize(-v.xyz),normalMatrix*normal)),3.);gl_Position=projectionMatrix*v;}",
    fragmentShader:
      "varying float a;uniform float opacity;void main(){gl_FragColor=vec4(.18,.52,1.,opacity*a);}",
  });
  const here = coords(id);
  for (let i = 0; i < 100000; i++)
    coords(i)
      .sub(here)
      .normalize()
      .multiplyScalar(76000)
      .toArray(positions, i * 3);
  stars.attributes.position.needsUpdate = true;
  signal = world.site(0, -21);
  sitePos = world.site(0, -40);
  traffic();
  status = "flight";
  n = V(0, 1, 0);
  f = V(0, 0, -1);
  park = null;
  alt = 2.12 * R;
  look = velocity = bounce = 0;
  auto = "";
  if (first && s.flight) {
    try {
      const v = s.flight,
        p = point(v.loc),
        q = v.park && point(v.park);
      if (
        v.body !== w.key ||
        !["flight", "parked", "foot"].includes(v.status) ||
        (v.status !== "flight" && !q) ||
        !Number.isFinite(v.alt) ||
        v.alt < 0 ||
        v.alt > 40000 ||
        !Number.isFinite(v.look)
      )
        throw Error();
      n = p.n;
      f = p.f;
      status = v.status;
      park = q;
      alt = v.alt;
      look = v.look;
    } catch {
      note("Saved coordinates invalid · returned to orbit");
    }
  }
  terrain.update(n, alt, true);
  opening = false;
  save();
  hud();
}
function basis(up, dir) {
  return new T.Matrix4().makeBasis(
    V().crossVectors(dir, up).normalize(),
    up,
    dir.clone().negate(),
  );
}
function face(p) {
  const dir = p.clone().projectOnPlane(n);
  if (dir.lengthSq() > 1e-12) f.copy(dir.normalize());
  look = 0;
}
function blocked(v, pad, h) {
  return terrain.blocked(v, pad, h) || (h < 8 && outpost.blocked(v, pad));
}
function reason() {
  return world.safe(n) || (blocked(n, 5, 0) ? "Obstructed landing area" : "");
}
function land() {
  if (status !== "flight") return;
  if (alt > 55) {
    auto = "down";
    hud();
    return;
  }
  const why = reason();
  if (why) {
    auto = "";
    note(why + " · move to level open ground");
    hud();
    return;
  }
  auto = "land";
  look = 0;
  hud();
}
function act() {
  if (status === "flight") {
    land();
    return;
  }
  if (status === "parked") {
    let exit;
    for (const [dx, dz] of [
      [7, 0],
      [-7, 0],
      [0, 7],
      [0, -7],
    ]) {
      const v = n.clone();
      advance(v, f.clone(), dx, dz, world.R);
      if (!blocked(v, 0.5, 0) && world.elevation(v) > 0) {
        exit = v;
        break;
      }
    }
    if (!exit) {
      note("Exit blocked · take off and reposition");
      return;
    }
    n = exit;
    status = "foot";
    face(signal);
    look = 0;
    note("On foot · walk around the ship or use Face signal");
  } else if (dist(n, park.n) < 8) {
    status = "parked";
    n = park.n.clone();
    f = park.f.clone();
    look = 0;
    bounce = 0;
    note("Aboard · ready for launch");
  } else {
    scan();
    return;
  }
  auto = "";
  velocity = 0;
  hud();
  save();
}
function scan() {
  if (status !== "foot") return;
  const d = dist(n, signal);
  if (d >= 6) {
    face(signal);
    note("Approach the orange survey beacon · " + meters(d));
    return;
  }
  if (interact(s, w, d)) {
    if (done() && !record().completedAt) record().completedAt = s.elapsed;
    traffic();
    note(
      done()
        ? record().origin
          ? "Specimen planted"
          : "Survey complete · logged in journal"
        : "Signal decoded · interact again to repair",
    );
    hud();
    save();
  } else note("Field record complete");
}
function launch() {
  if (status !== "parked") return;
  status = "flight";
  park = null;
  auto = "up";
  look = 0;
  hud();
  save();
}
function manual() {
  if (auto) {
    auto = "";
    hud();
  }
}
function guide(next) {
  if (status !== "flight") return;
  auto = auto === next ? "" : next;
  look = 0;
  hud();
}
function toggleChart() {
  if (status !== "flight" || route || opening) return;
  if (alt < 1000 && !chart) {
    note("Ascend above 1 km to navigate");
    return;
  }
  chart = !chart;
  drag = null;
  auto = "";
  target = s.id;
  keys.clear();
  hud();
}
function trip() {
  if (target === s.id) {
    toggleChart();
    return;
  }
  const origin = coords(s.id),
    end = coords(target);
  route = { origin, end, t: 0, paused: false, length: origin.distanceTo(end) };
  chart = false;
  hud();
}
function journal() {
  keys.clear();
  paused = true;
  $("entries").textContent = "";
  const rows = [
    "Drag to steer. W flies forward, S reverses, A/D strafe. Space climbs, Ctrl or left Shift descends. Scroll toward a planet to approach. Press E to land, exit, board or interact. On foot, Space jumps and Shift runs. M opens navigation above 1 km.",
    "Survey the beacon, restore the site and carry a seed to another suitable world. Visit the field laboratory behind the beacon to catalog local conditions.",
    ...Object.entries(s.logs)
      .reverse()
      .map(
        ([k, v]) =>
          k +
          " · " +
          (v.stage === 2 ? "Complete" : "Scanned") +
          (v.origin ? " · seed from " + v.origin : "") +
          (v.lab ? " · research filed" : ""),
      ),
  ];
  for (const line of rows) {
    const p = document.createElement("p");
    p.textContent = line;
    $("entries").append(p);
  }
  $("book").showModal();
}
$("close").onclick = () => $("book").close();
$("book").onclose = () => {
  paused = false;
};
function button(label, cb, hold) {
  const b = document.createElement("button");
  b.textContent = label;
  if (hold) {
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId);
      keys.add(hold);
    };
    b.onlostpointercapture = () => keys.delete(hold);
  } else b.onclick = cb;
  $(hold ? "nav" : "actions").append(b);
}
let prev = "";
function hud() {
  if (!world) return;
  $("actions").replaceChildren();
  $("nav").replaceChildren();
  const a = button;
  if (route) {
    a(route.paused ? "Resume" : "Brake", () => {
      route.paused = !route.paused;
      hud();
    });
    a("Cancel route", () => {
      route = null;
      chart = true;
      hud();
    });
    return;
  }
  if (chart) {
    a(target === s.id ? "Resume flight" : "Fly to system", trip);
    const el = document.createElement("input");
    el.type = "number";
    el.min = 1;
    el.max = 100000;
    el.value = target + 1;
    el.ariaLabel = "Star number";
    $("actions").append(el);
    const locate = () => {
      if (el.reportValidity() && el.value) {
        target = el.valueAsNumber - 1;
        hud();
      }
    };
    el.onkeydown = (e) => {
      if (e.key === "Enter") locate();
    };
    a("Locate", locate);
    a("Next star", () => {
      target = (target + 1) % 100000;
      hud();
    });
    a("Close chart", toggleChart);
  } else if (status === "flight") {
    if (auto)
      a("Stop approach", () => {
        auto = "";
        velocity = 0;
        hud();
      });
    else if (alt > 55) a("Descend to surface", () => guide("down"));
    else a("Land here", land);
    if (!auto && alt < world.R * 2) a("Ascend to orbit", () => guide("orbit"));
    if (alt >= 1000) {
      a("Star chart", toggleChart);
      a("Shift to " + "BCA"[s.reality], () => enter(w.id, (s.reality + 1) % 3));
    }
    if (!auto && alt < 1000) a("Face base", () => face(signal));
    a("Forward", null, "KeyW");
    a("Climb", null, "Space");
    a("Lower", null, "ControlLeft");
  } else if (status === "parked") {
    a("Exit ship", act);
    a("Take off", launch);
  } else {
    const near = dist(n, park.n) < 8;
    if (near) a("Board ship", act);
    const d = dist(n, signal);
    if (d < 6)
      a(
        !record()?.stage
          ? "Scan"
          : !done()
            ? w.suitability
              ? "Restore grove"
              : "Place relay"
            : s.cargo &&
                s.cargo !== w.key &&
                !record().origin &&
                w.suitability > 0.1
              ? "Plant seed"
              : "Read beacon",
        scan,
      );
    if (done() && dist(n, sitePos) < 5 && !record().lab)
      a("File research", () => {
        record().lab = true;
        save();
        hud();
        note("Field research archived");
      });
    a("Face signal", () => face(signal));
    a("Find ship", () => face(park.n));
    a("Walk", null, "KeyW");
    a("Back", null, "KeyS");
  }
  a("Journal", journal);
}
function ui() {
  const foot = status === "foot",
    flying = status === "flight",
    near = park ? dist(n, park.n) : 0,
    d = dist(n, signal);
  const signature = [
    status,
    chart,
    !!route,
    auto,
    alt >= 1000,
    alt > 55,
    alt < world.R * 2,
    near < 8,
    d < 6,
    dist(n, sitePos) < 5,
  ].join();
  if (signature !== prev) {
    prev = signature;
    // Navigation controls are rebuilt explicitly. Preserve an in-progress star number.
    if (!chart && !route) hud();
  }
  if (performance.now() > messageTime) $("note").textContent = "";
  $("title").textContent =
    chart || route ? resolve(c, target, s.reality).name : w.name;
  $("phase").textContent = chart
    ? "STAR CHART"
    : route
      ? "STELLAR TRANSIT"
      : foot
        ? "ON FOOT"
        : !flying
          ? "LANDED"
          : alt > 1400
            ? "IN SPACE"
            : alt > 180
              ? "ATMOSPHERE"
              : "LOW FLIGHT";
  $("stats").innerHTML =
    "<small>REALITY " +
    "ABC"[s.reality] +
    "</small><br>" +
    (chart
      ? "100,000 stars"
      : route
        ? Math.round(route.t * 100) + "%"
        : flying
          ? meters(alt) + " AGL · " + Math.round(moveSpeed) + " m/s"
          : foot
            ? "Ship " + meters(near)
            : "Engines idle") +
    "<br>" +
    w.temperature +
    " K · " +
    w.gravity.toFixed(2) +
    " g" +
    (storage ? "" : "<br>Session only");
  $("objective").textContent = chart
    ? "STELLAR NAVIGATION"
    : route
      ? "CRUISE"
      : foot
        ? done()
          ? record().lab
            ? "RESEARCH FILED"
            : "FIELD LAB · " + meters(dist(n, sitePos))
          : "SIGNAL · " + meters(d)
        : !flying
          ? "TOUCHDOWN CONFIRMED"
          : auto === "land"
            ? "LANDING"
            : auto === "down"
              ? "DESCENDING"
              : auto
                ? "CLIMBING"
                : alt <= 55
                  ? reason() || "LANDING AVAILABLE"
                  : "SURVEY SKIFF";
  $("tip").textContent = chart
    ? "Select a star or enter its number · Drag to rotate · Scroll to zoom"
    : route
      ? "Use Brake to pause flight or cancel to return."
      : foot
        ? "WASD to walk · Drag to look · E to interact · Space to jump · Shift to run"
        : !flying
          ? "E to exit the spacecraft · Take off to fly again"
          : alt > 55
            ? "Fly down with Ctrl or scroll · Space climbs · WASD steers · Drag to look"
            : "Move to clear ground · E to land · Space climbs · Drag to steer";
  $("cross").textContent = foot ? "＋" : "";
  const mark = $("mark");
  mark.textContent = "";
  if (!chart && !route && alt < 360) {
    let base = done() && !record().lab ? sitePos : signal;
    let p = world.pos(base, done() ? 5 : 4);
    if (foot && near > 8 && park.n.dot(f) > base.dot(f) && park.n.dot(f) > 0)
      p = world.pos(park.n, 4);
    p.project(cam);
    if (p.z < 1 && p.z > 0 && Math.abs(p.x) < 0.96 && Math.abs(p.y) < 0.83) {
      mark.textContent = "◇";
      mark.style.left = 50 + p.x * 50 + "%";
      mark.style.top = 50 - p.y * 50 + "%";
    }
  }
}
function physics(dt) {
  const foot = status === "foot";
  if (status === "parked") return;
  const held = (k) => +keys.has(k);
  const z = held("KeyW") + held("ArrowUp") - held("KeyS") - held("ArrowDown"),
    x = held("KeyD") - held("KeyA");
  f.applyAxisAngle(n, (held("ArrowLeft") - held("ArrowRight")) * 1.6 * dt);
  if (foot) {
    velocity -= 9.81 * w.gravity * dt;
    bounce = Math.max(0, bounce + velocity * dt);
    if (!bounce) velocity = 0;
  } else {
    const up = held("Space") - Math.max(held("ShiftLeft"), held("ControlLeft"));
    if (up) manual();
    const rate = Math.min(6800, 8 + alt * 1.02);
    let demand = up * rate;
    if (auto === "down") demand = -rate;
    if (auto === "up" || auto === "orbit") demand = rate;
    if (auto === "land") demand = -Math.min(19, 1.1 + alt * 0.78);
    velocity += (demand - velocity) * (1 - Math.exp(-dt * 8));
    alt = clamp(alt + dt * velocity, auto === "land" ? 0 : 2.6, world.R * 3.4);
    if (auto === "down" && alt <= 15) {
      alt = Math.min(alt, 14);
      velocity = 0;
      manual();
      note("Hovering · choose Land here");
    }
    if (
      (auto === "up" && alt > 25) ||
      (auto === "orbit" && alt >= world.R * 2.12)
    ) {
      velocity = 0;
      manual();
    }
    if (auto === "land" && alt <= 0.03) {
      if (reason()) {
        alt = 9;
        manual();
        note("Landing aborted · obstruction");
        return;
      }
      alt = velocity = 0;
      status = "parked";
      park = { n: n.clone(), f: f.clone() };
      auto = "";
      look = 0;
      hud();
      save();
      return;
    }
    if (!auto && alt < 16 && blocked(n, 3, alt)) alt += dt * 18;
  }
  const speed = foot
    ? held("ShiftLeft")
      ? 11
      : 5.6
    : Math.min(2900, (24 + alt * 0.67) / (0.78 + w.pressure * 0.22));
  moveSpeed = Math.hypot(x, z) ? speed : Math.abs(velocity);
  if ((!x && !z) || auto === "land") return;
  const norm = (dt * speed) / Math.max(1, Math.hypot(z, x)),
    a = n.clone(),
    b = f.clone();
  advance(a, b, x * norm, z * norm, world.R + world.ground(n) + alt);
  if (
    foot &&
    (dist(a, park.n) < 4.35 ||
      Math.abs(world.ground(a) - world.ground(n)) > norm * 1.2 + 0.1)
  )
    return;
  if (alt < 20 && blocked(a, foot ? 0.36 : 3, alt)) return;
  n = a;
  f = b;
}
function camera() {
  const up = n,
    base = world.pos(n, alt),
    foot = status === "foot";
  const downward = clamp(
    Math.log(1 + alt / 45) / Math.log(1 + world.R / 45),
    0,
    1,
  );
  const pitch = clamp(look - (foot ? 0 : 0.26 + downward * 1.305), -1.57, 1.27);
  const aim = f
    .clone()
    .multiplyScalar(Math.cos(pitch))
    .addScaledVector(up, Math.sin(pitch));
  cam.up.copy(up);
  cam.position.copy(base).addScaledVector(up, foot ? 1.75 + bounce : 2.6);
  if (!foot)
    cam.position
      .addScaledVector(aim, -19 - 14 * downward)
      .addScaledVector(up, 2.2)
      .addScaledVector(f, downward * 8);
  if (!foot) {
    const dir = cam.position.clone().normalize();
    cam.position.setLength(
      Math.max(cam.position.length(), world.R + world.ground(dir) + 1),
    );
  }
  cam.lookAt(cam.position.clone().add(aim));
  const p = park || { n, f };
  skiff.position.copy(world.pos(p.n, alt));
  skiff.quaternion.setFromRotationMatrix(basis(p.n, p.f));
  const atmosphere = clamp(1 - alt / 2400, 0, 1),
    t = s.elapsed;
  sun.position
    .set(-0.6, Math.cos(t / 440), Math.sin(t / 440) + 0.4)
    .normalize();
  const light = clamp(0.38 + n.dot(sun.position), 0.22, 1);
  skyLight.position.copy(sun.position).multiplyScalar(59000);
  moon.position.set(
    Math.cos(t / 118) * 27800,
    8200,
    Math.sin(t / 118) * 27800 - 11900,
  );
  sky.position.copy(cam.position);
  sky.material.opacity = 1 - atmosphere * light;
  sky.visible = sky.material.opacity > 0.05;
  cloud.rotation.y = t * 0.006;
  cloud.material.opacity = 0.76 * clamp(Math.abs(alt - 604) / 160, 0.12, 1);
  air.material.uniforms.opacity.value = 1 - atmosphere;
  air.visible = alt > 560;
  ambient.intensity = 0.7 + light;
  const mist = Math.exp(-(((alt - 600) / 100) ** 2));
  const tint = new T.Color(0x8ec6e0)
    .multiplyScalar(light)
    .lerp(new T.Color(0xeaf4ff), mist * 0.9);
  scene.background = space.clone().lerp(tint, atmosphere);
  fog.color.copy(scene.background);
  fog.density =
    atmosphere * (0.00026 + 0.0024 * Math.exp(-alt / 185)) + 0.008 * mist;
  scene.fog = alt < 2400 ? fog : null;
}
let last = performance.now();
function tick(now) {
  const dt = clamp((now - last) / 1000, 0, 0.25);
  last = now;
  if (!opening && !paused && !document.hidden) {
    s.elapsed += dt;
    const navigating = !!route || chart;
    map.visible = navigating;
    planet.visible =
      skiff.visible =
      skyLight.visible =
      moon.visible =
        !navigating;
    if (navigating) {
      scene.background = space;
      scene.fog = null;
      sky.visible = false;
      halo.visible = chart;
      cam.up.set(0, 1, 0);
      if (chart) {
        const d = (116 * zoom) / Math.min(1, cam.aspect);
        cam.position.set(
          d * Math.cos(incline) * Math.sin(rotation),
          d * Math.sin(incline),
          d * Math.cos(incline) * Math.cos(rotation),
        );
        cam.lookAt(0, 0, 0);
        halo.position.copy(coords(target));
        halo.quaternion.copy(cam.quaternion);
        halo.scale.setScalar(1.6 * zoom);
      } else {
        if (!route.paused)
          route.t = Math.min(1, route.t + dt / (3 + route.length * 0.06));
        cam.position.lerpVectors(route.origin, route.end, route.t * 0.999);
        cam.lookAt(route.end);
        if (route.t === 1) {
          route = null;
          enter(target, s.reality);
        }
      }
    } else {
      for (let remaining = dt; remaining > 0; remaining -= 1 / 60)
        physics(Math.min(remaining, 1 / 60));
      if (Math.floor(s.elapsed / 45) > lastAge) {
        const age = Math.min(4096, Math.floor(s.elapsed / 45));
        s.year = Math.max(s.year, age);
        w = history(resolve(c, s.id, s.reality), s.year);
        traffic();
      }
      terrain.update(n, alt);
      camera();
      outpost.animate(s.elapsed, cam.position);
    }
    if (!opening) {
      cam.updateMatrixWorld();
      ui();
      renderer.render(scene, cam);
      if ((elapsedSave += dt) > 2) {
        elapsedSave = 0;
        save();
      }
    }
  }
  requestAnimationFrame(tick);
}
canvas.onpointerdown = (e) => {
  drag = [e.clientX, e.clientY, e.clientX, e.clientY];
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove = (e) => {
  if (!drag || opening || route) return;
  const dx = e.clientX - drag[0],
    dy = e.clientY - drag[1];
  if (chart) {
    rotation -= dx * 0.006;
    incline = clamp(incline + dy * 0.005, -1.5, 1.5);
  } else if (status !== "parked") {
    f.applyAxisAngle(n, -dx * 0.005);
    look = clamp(look - dy * 0.005, -1.38, 1.52);
  }
  drag[0] = e.clientX;
  drag[1] = e.clientY;
};
canvas.onpointerup = (e) => {
  if (
    chart &&
    drag &&
    Math.hypot(e.clientX - drag[2], e.clientY - drag[3]) < 6
  ) {
    let best = 180;
    const p = V();
    for (let i = 0; i < 100000; i++) {
      p.fromArray(c.xyz, i * 3).project(cam);
      if (Math.abs(p.z) > 1) continue;
      const d =
        (((p.x + 1) * innerWidth) / 2 - e.clientX) ** 2 +
        (((1 - p.y) * innerHeight) / 2 - e.clientY) ** 2;
      if (d < best) {
        best = d;
        target = i;
      }
    }
    hud();
  }
  drag = null;
};
canvas.onpointercancel = () => (drag = null);
canvas.onwheel = (e) => {
  if (chart) zoom = clamp(zoom * Math.exp(e.deltaY * 0.001), 0.4, 2);
  else if (status === "flight" && !route && !opening) {
    if (e.deltaY < 0 && alt <= 15) return;
    auto = e.deltaY < 0 ? "down" : "orbit";
    look = 0;
    hud();
  }
};
window.onkeydown = (e) => {
  if (opening || paused || e.target.tagName === "INPUT") return;
  if (["Space", "ArrowUp", "ArrowDown"].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys.add(e.code);
  if (e.code === "KeyM") toggleChart();
  if (route || chart) return;
  if (e.code === "KeyE") act();
  if (e.code === "KeyF") scan();
  if (e.code === "Escape") manual();
  if (e.code === "Space" && status === "foot" && bounce === 0) velocity = 5.7;
};
window.onkeyup = (e) => keys.delete(e.code);
window.onblur = () => {
  keys.clear();
  drag = null;
  save();
};
enter(s.id, s.reality, true)
  .then(() => requestAnimationFrame(tick))
  .catch((e) => {
    $("note").textContent = "Unable to load planet · " + e.message;
  });
