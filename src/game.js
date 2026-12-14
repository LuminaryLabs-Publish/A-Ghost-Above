import * as T from "three";
import {
  catalog,
  resolve,
  expedition,
  sample,
  history,
} from "kits/continuum.js";
import { createSeededRandom } from "kits/foundation/random.js";
import { grove, tick as advance, treeArtifact } from "kits/ecology.js";
import { terrain } from "kits/solar.js";
import { assemble, designs } from "kits/atlas.js";
import { createFactoryService } from "engine/core-domains/factory/services.js";
import { initial, restore, interact } from "./state.js";
const $ = (id) => document.getElementById(id),
  V = (...v) => new T.Vector3(...v),
  C = (h, s, l) => new T.Color().setHSL(h / 360, s, l);
let s = initial(),
  storage = "Auto-save";
try {
  const json = localStorage.getItem(s.schema);
  if (json) s = restore(json);
} catch {
  storage = "Session only";
}
const c = catalog(s.seed),
  engine = createFactoryService(expedition(c)),
  renderer = new T.WebGLRenderer({ antialias: true }),
  canvas = renderer.domElement,
  cam = new T.PerspectiveCamera(54, 1, 0.01, 5000),
  scene = new T.Scene();
document.body.append(canvas);
renderer.setPixelRatio(Math.min(1.4, devicePixelRatio));
function resize() {
  renderer.setSize(innerWidth, innerHeight);
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
}
onresize = resize;
resize();
const stars = new T.BufferGeometry();
stars.setAttribute(
  "position",
  new T.BufferAttribute(new Float32Array(c.xyz.length), 3),
);
const background = new T.Points(
  stars,
  new T.PointsMaterial({
    size: 1.3,
    color: 0x8696b9,
    sizeAttenuation: false,
    transparent: true,
    opacity: 0.65,
  }),
);
background.frustumCulled = false;
scene.add(background);
function backdrop() {
  const p = locationOf(w.id),
    v = V(),
    a = stars.attributes.position;
  for (let i = 0; i < a.count; i++) {
    v.fromArray(c.xyz, i * 3)
      .sub(p)
      .normalize()
      .multiplyScalar(1900);
    if (i === w.id) v.set(0, 0, 2000);
    a.setXYZ(i, v.x, v.y, v.z);
  }
  a.needsUpdate = true;
}
const sky = new T.Color(0x030511),
  sun = new T.DirectionalLight(0xffe2bd, 2.4);
sun.position.set(-45, 28, 22);
scene.add(sun, new T.HemisphereLight(0xc3e6ff, 0x755345, 1.2));
const map = new T.Group(),
  body = new T.Group(),
  land = new T.Group();
scene.add(map, body, land);
function clear(g) {
  g.traverse((o) => {
    o.geometry?.dispose();
    o.material?.dispose();
    if (o.isInstancedMesh) o.dispose();
  });
  g.clear();
}
function mesh(parent, g, color, lit = true) {
  const o = new T.Mesh(
    g,
    lit
      ? new T.MeshStandardMaterial({ color, roughness: 0.84 })
      : new T.MeshBasicMaterial({ color }),
  );
  parent.add(o);
  return o;
}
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
const halo = mesh(map, new T.RingGeometry(0.85, 1.04, 48), 0xffda88, false);
halo.material.depthTest = false;
halo.renderOrder = 4;
halo.material.transparent = true;
let w,
  t,
  cloud,
  mode = "chart",
  angle = 0,
  pitch = 0.83,
  zoom = 1,
  target = s.id,
  px = 0,
  pz = 0,
  alt = 0,
  quest = 12,
  start = 0,
  from = V(),
  motion = "",
  keys = new Set(),
  drag,
  icons = [],
  fleet = [],
  marker;
const locationOf = (i) => V().fromArray(c.xyz, i * 3),
  log = () => s.logs[w?.key],
  dist = () => Math.hypot(px, pz + quest);
function save() {
  if (storage === "Auto-save")
    try {
      localStorage.setItem(s.schema, JSON.stringify(s));
    } catch {
      storage = "Session only";
    }
}
function action(label, cb) {
  const b = document.createElement("button");
  b.textContent = label;
  b.onclick = cb;
  $("actions").append(b);
}
function hud() {
  const a = mode === "chart",
    o = mode === "orbit",
    l = mode === "ground",
    p = a ? resolve(c, target, s.reality) : w,
    stage = log()?.stage || 0;
  $("actions").replaceChildren();
  $("tag").textContent = a
    ? "01   /   PERSEUS SURVEY    +    100,000 SYSTEMS"
    : o
      ? "02   /   LOW ORBIT"
      : l
        ? "03   /   FIELD SURVEY"
        : "IN TRANSIT";
  $("title").textContent = p.name;
  $("info").innerHTML =
    "<em>REALITY " +
    "ABC"[s.reality] +
    "  /  YEAR " +
    s.year +
    "</em><br>" +
    p.gravity.toFixed(2) +
    " g　" +
    p.temperature +
    " K　" +
    p.pressure.toFixed(2) +
    " bar<br>" +
    Object.values(s.logs).filter((v) => v.stage === 2).length +
    " surveyed · " +
    storage +
    (!a
      ? "<br>" +
        Math.round(w.herd) +
        " grazers · " +
        Math.round(w.food) +
        " forage"
      : "") +
    (s.cargo
      ? "<br>Seed aboard · S" +
        (Number(s.cargo.split("/S")[1].split("/")[0]) + 1)
      : "");
  $("aim").textContent = l ? "＋" : "";
  $("help").textContent = a
    ? "Select a star or enter its number · Drag to rotate · Scroll to zoom"
    : o
      ? p.mass.toFixed(2) +
        " solar masses · " +
        p.au.toFixed(2) +
        " AU · " +
        p.period.toFixed(0) +
        " day orbit · Drag to inspect"
      : l
        ? ""
        : "Approach in progress";
  if (a) {
    action("Fly to system", () => travel(target, s.reality));
    action("Next star", () => {
      target = (target + 1) % 100000;
      hud();
    });
    const input = document.createElement("input");
    input.type = "number";
    input.min = 1;
    input.max = 100000;
    input.value = target + 1;
    input.ariaLabel = "System number";
    $("actions").append(input);
    const go = () => {
      const i = input.valueAsNumber;
      if (Number.isInteger(i) && i >= 1 && i <= 100000) {
        target = i - 1;
        hud();
      } else input.reportValidity();
    };
    input.required = true;
    input.onkeydown = (e) => {
      if (e.key === "Enter") go();
    };
    action("Locate", go);
  } else if (o) {
    action("Descend", () => {
      mode = "descent";
      start = performance.now();
      angle = 0;
      pitch = 0;
      hud();
    });
    action("Pilot", () => {
      mode = "flight";
      px = 0;
      pz = 65;
      pitch = -0.42;
      angle = 0;
      alt = 44;
      hud();
    });
    action("Star chart", () => {
      mode = "chart";
      pitch = 0.83;
      angle = 0;
      hud();
    });
    action("Shift to " + "BCA"[s.reality], () =>
      travel(s.id, (s.reality + 1) % 3),
    );
    action("Journal", journal);
  } else if (mode === "flight") {
    $("tag").textContent = "03   /   SURVEY SKIFF";
    action("Land here", () => {
      mode = "ground";
      alt = 0;
      pitch = 0;
      motion = "";
      hud();
    });
    action("Return to orbit", () => {
      mode = "orbit";
      pitch = angle = 0;
      motion = "";
      hud();
    });
    action("Face signal", () => {
      angle = Math.atan2(-px, pz + quest);
      pitch = -Math.atan2(alt, dist());
    });
    action("Hold forward", () => {});
    const b = $("actions").lastChild;
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId);
      motion = "forward";
    };
    b.onlostpointercapture = () => (motion = "");
  } else if (l) {
    if (
      stage < 2 ||
      (s.cargo && s.cargo !== w.key && !log().origin && w.suitability > 0.1)
    )
      action(
        stage === 0
          ? "Scan [E]"
          : stage === 1
            ? w.suitability
              ? "Restore grove"
              : "Place relay"
            : "Plant carried seed",
        use,
      );
    action("Face signal", () => {
      angle = Math.atan2(-px, pz + quest);
      pitch = 0;
    });
    action("Lift off", () => {
      mode = "orbit";
      angle = pitch = 0;
      hud();
    });
    action("Journal", journal);
    action("Hold forward", () => {});
    const b = $("actions").lastChild;
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId);
      motion = "forward";
    };
    b.onlostpointercapture = () => (motion = "");
  }
}
function journal() {
  const d = document.createElement("dialog");
  d.style =
    "background:#101829;color:white;border:1px solid #697885;border-radius:18px;max-height:60vh";
  const b = document.createElement("button");
  b.textContent = "Close";
  b.onclick = () => d.close();
  d.append(b);
  for (const [k, v] of Object.entries(s.logs).reverse()) {
    const p = document.createElement("p");
    p.textContent =
      k +
      " · " +
      (v.stage === 2 ? "Surveyed" : "Scanned") +
      " · Year " +
      v.year +
      (v.origin ? " · Imported " + v.origin : "");
    d.append(p);
  }
  if (!Object.keys(s.logs).length)
    d.append(" Land and approach a signal to begin.");
  document.body.append(d);
  d.onclose = () => d.remove();
  d.showModal();
}
function use() {
  if (mode === "ground" && interact(s, w, dist())) {
    motion = "";
    save();
    surface();
    hud();
  }
}
const height = (x, z) => Math.max(0, sample(t, x / 4000, z / 4000)) * 160;
function planet() {
  clear(body);
  t = terrain(w.address, 512, 256);
  const g = new T.BufferGeometry(),
    col = [];
  arr(g, "position", t.xyz);
  g.setIndex(new T.BufferAttribute(t.index, 1));
  g.computeVertexNormals();
  for (let i = 0; i < t.elevation.length; i++) {
    const h = t.elevation[i],
      polar = Math.abs(t.xyz[3 * i + 1] / 25);
    const tone =
      h < 0
        ? C(207 + 15 * w.reality, 0.76, 0.16 + 0.27 * Math.exp(h * 5))
        : polar + h * 0.21 >
            Math.max(0.48, 0.84 + (w.temperature - 273) * 0.004)
          ? C(202, 0.28, 0.89)
          : h < 0.12
            ? C(40, 0.43, 0.61)
            : C(w.suitability ? 95 + w.hue * 0.22 : 27, 0.32, 0.27 + 0.13 * h);
    col.push(tone.r, tone.g, tone.b);
  }
  arr(g, "color", new Float32Array(col));
  const globe = mesh(body, g, 0xffffff);
  globe.material.vertexColors = true;
  cloud = mesh(body, new T.SphereGeometry(27.3, 112, 64), 0xffffff, false);
  const data = document.createElement("canvas");
  data.width = 512;
  data.height = 256;
  const ctx = data.getContext("2d"),
    rand = createSeededRandom(w.key);
  ctx.fillStyle = "rgba(255,255,255,.14)";
  for (let i = 0; i < 160 * w.water + 40; i++) {
    const x = rand() * 512,
      y = rand() * 256;
    for (let k = 0; k < 130; k++) {
      const dx = (rand() + rand() - 1) * 35;
      ctx.beginPath();
      ctx.ellipse(
        (x + dx + 512) % 512,
        y + Math.sin(dx * 0.09 + x) * 4 + (rand() + rand() - 1) * 7,
        rand() * 5,
        rand() * 1.9,
        0,
        0,
        7,
      );
      ctx.fill();
    }
  }
  cloud.material.map = new T.CanvasTexture(data);
  cloud.material.transparent = true;
  cloud.material.depthWrite = false;
  const air = mesh(body, new T.SphereGeometry(27.6, 96, 48), 0, false);
  air.material.dispose();
  air.material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader:
      "varying float a;void main(){vec4 v=modelViewMatrix*vec4(position,1.);a=pow(1.-abs(dot(normalize(-v.xyz),normalMatrix*normal)),3.);gl_Position=projectionMatrix*v;}",
    fragmentShader:
      "varying float a;void main(){gl_FragColor=vec4(.24,.62,1.,a*.78);}",
  });
}
const shapes = {
  box: () => new T.BoxGeometry(),
  cone: () => new T.ConeGeometry(1, 1, 7),
  stem: () => new T.CylinderGeometry(0.75, 1, 1, 6),
  leaf: () => new T.IcosahedronGeometry(1, 0),
  gem: () => new T.OctahedronGeometry(),
  cap: () => new T.SphereGeometry(1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2),
  ring: () => new T.TorusGeometry(1, 0.13, 6, 24),
};
function surface() {
  clear(land);
  fleet = [];
  const g = new T.PlaneGeometry(900, 900, 300, 300);
  g.rotateX(-Math.PI / 2);
  const a = g.attributes.position,
    colors = [];
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i),
      z = a.getZ(i),
      h = height(x, z);
    a.setY(i, h);
    const v = C(
      w.suitability ? 87 + w.hue * 0.24 : 25,
      0.3,
      0.25 + 0.001 * h + 0.035 * Math.sin(x * 7 + z),
    );
    colors.push(v.r, v.g, v.b);
  }
  arr(g, "color", new Float32Array(colors));
  g.computeVertexNormals();
  mesh(land, g, 0xffffff).material.vertexColors = true;
  const rand = createSeededRandom(w.key),
    n = Math.floor(w.suitability * 4500);
  const trunk = new T.InstancedMesh(
      shapes.stem(),
      new T.MeshStandardMaterial({ color: 0x47362b }),
      n,
    ),
    pine = new T.InstancedMesh(
      shapes.cone(),
      new T.MeshStandardMaterial({ flatShading: true }),
      n,
    );
  land.add(trunk, pine);
  const tmp = new T.Object3D();
  let k = 0;
  for (let i = 0; i < n; i++) {
    const x = (rand() - 0.5) * 410,
      z = (rand() - 0.5) * 410;
    if (Math.abs(x) < 5 && Math.abs(z) < 30) continue;
    const h = height(x, z),
      r = (2 + rand() * 8) / Math.sqrt(w.gravity);
    tmp.position.set(x, h + r * 0.12, z);
    tmp.scale.set(0.04 * r, 0.9 * r, 0.04 * r);
    tmp.updateMatrix();
    trunk.setMatrixAt(k, tmp.matrix);
    tmp.position.y = h + 0.63 * r;
    const width = 0.16 + r * 0.012;
    tmp.scale.set(width * r, 0.84 * r, width * r);
    tmp.updateMatrix();
    pine.setMatrixAt(k, tmp.matrix);
    pine.setColorAt(
      k++,
      C(100 + w.hue * 0.21 + rand() * 31, 0.42, 0.14 + rand() * 0.19),
    );
  }
  pine.count = trunk.count = k;
  function object(id, x, z, size) {
    const group = new T.Group();
    land.add(group);
    group.position.set(x, height(x, z), z);
    group.scale.setScalar(size);
    for (const p of assemble(id)) {
      const m = mesh(
        group,
        shapes[p.type](),
        C(designs[id].hue + p.tint, 0.59, 0.51),
      );
      m.position.set(p.x, p.y, p.z);
      m.scale.set(p.a, p.b, p.c);
      m.rotation.set(p.lean, p.yaw, 0, "YXZ");
    }
    return group;
  }
  const done = log()?.stage === 2;
  if (w.suitability) {
    const groveState = advance(grove(w.key, 7), {
      steps: 18 + (s.year % 30),
      water: Math.min(1, w.water + (done ? 0.22 : 0)),
      wind: 0.2,
      light: 0.86,
    });
    for (const tree of groveState.trees) {
      const x = tree.x + (tree.x > 0 ? 3 : -3),
        z = -quest - 5 - tree.z;
      for (const part of treeArtifact(tree).meshes) {
        const geom = new T.BufferGeometry();
        geom.setAttribute(
          "position",
          new T.Float32BufferAttribute(part.positions, 3),
        );
        geom.setIndex(part.indices);
        geom.computeVertexNormals();
        const o = mesh(
          land,
          geom,
          part.material === "leaf"
            ? C(w.hue + tree.species * 39, 0.6, 0.48)
            : 0x52312a,
        );
        o.position.set(x, height(x, z) - 0.12, z);
      }
    }
  }
  object(w.designs[w.suitability ? 0 : 3], 0, -quest, 2.2);
  if (done)
    object(
      w.designs[w.suitability ? 1 : 3],
      3,
      -quest,
      1 + Math.min(2, (s.year - log().year) * 0.2),
    );
  if (log()?.origin)
    object(
      resolve(c, Number(log().origin.split("/S")[1].split("/")[0]), 0)
        .designs[0],
      -3,
      -quest,
      1,
    );
  if (w.suitability)
    for (let i = 0; i < Math.min(5, w.herd); i++)
      fleet.push(object(w.designs[2], 8 + i * 6, -quest, 1));
  marker = mesh(
    land,
    new T.TorusGeometry(0.45, 0.04, 8, 28),
    done ? 0x91ff95 : 0xffd780,
    false,
  );
  marker.position.set(0, height(0, -quest) + 6, -quest);
}
async function travel(id, r) {
  if (mode === "transit") return;
  mode = "transit";
  from.copy(cam.position);
  const result = await engine.produce("expedition", { id, reality: r });
  w = result.outputs.world;
  if (cloud) cloud.material.map.dispose();
  s.year++;
  s.id = target = id;
  s.reality = r;
  quest = 10 + ((w.id + 3 * w.reality) % 9);
  w = history(w, Math.min(300, s.year));
  backdrop();
  planet();
  surface();
  save();
  hud();
  start = performance.now();
}
function orbit(d) {
  cam.position.set(
    d * Math.sin(angle) * Math.cos(pitch),
    d * Math.sin(pitch),
    d * Math.cos(angle) * Math.cos(pitch),
  );
  cam.lookAt(0, 0, 0);
}
function step(dt) {
  const v =
    (keys.has("KeyW") || keys.has("ArrowUp") || motion === "forward" ? 1 : 0) -
    (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0);
  const u = +keys.has("KeyD") - keys.has("KeyA");
  angle += (+keys.has("ArrowRight") - keys.has("ArrowLeft")) * dt * 1.6;
  const flying = mode === "flight";
  const speed = flying
    ? (dt * 29) / (0.65 + 0.28 * w.pressure)
    : (dt * 6) / Math.sqrt(w.gravity);
  if (flying)
    alt = T.MathUtils.clamp(
      alt +
        (dt * 24 * (+keys.has("Space") - keys.has("ShiftLeft"))) /
          Math.sqrt(w.gravity),
      3,
      115,
    );
  px = T.MathUtils.clamp(
    px + (u * Math.cos(angle) + v * Math.sin(angle)) * speed,
    -175,
    175,
  );
  pz = T.MathUtils.clamp(
    pz + (u * Math.sin(angle) - v * Math.cos(angle)) * speed,
    -175,
    175,
  );
  cam.position.set(px, height(px, pz) + 2 + (flying ? alt : 0), pz);
  cam.rotation.set(pitch, -angle, 0, "YXZ");
  if (flying) {
    $("help").textContent =
      Math.round(alt) +
      " m AGL · Signal " +
      Math.round(dist()) +
      " m · WASD to fly · Space / Shift altitude · Drag to look";
    return;
  }
  const d = dist(),
    stage = log()?.stage || 0;
  $("help").textContent =
    (stage === 2
      ? "Survey complete · " +
        (log().origin
          ? "Seed planted"
          : w.suitability
            ? "Grove restored"
            : "Relay online")
      : stage === 1
        ? w.suitability
          ? "Native sample acquired · Restore this grove"
          : "Barren site · Install a survey relay"
        : designs[w.designs[w.suitability ? 0 : 3]].name +
          " · " +
          Math.ceil(d) +
          " m" +
          (d < 6 ? " · In range" : " · Approach gold ring")) +
    "  /  WASD or hold forward · Drag to look";
}

let last = performance.now();
function tick(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  const t0 = T.MathUtils.smoothstep(now - start, 0, 2400);
  map.visible = mode === "chart" || mode === "transit";
  land.visible =
    mode === "flight" || mode === "ground" || (mode === "descent" && t0 > 0.62);
  body.visible = !map.visible && !land.visible;
  background.visible = body.visible;
  scene.background = land.visible ? C(202 + w.reality * 18, 0.4, 0.64) : sky;
  scene.fog = land.visible ? new T.Fog(scene.background, 30, 210) : null;
  if (mode === "chart") {
    orbit((110 * zoom) / Math.min(1, cam.aspect));
    halo.position.copy(locationOf(target));
    halo.quaternion.copy(cam.quaternion);
    halo.scale.setScalar(cam.position.distanceTo(halo.position) * 0.015);
  } else if (mode === "transit") {
    const p = locationOf(target);
    cam.position.lerpVectors(from, p, t0 * 0.999);
    cam.lookAt(p);
    if (t0 === 1) {
      mode = "orbit";
      angle = pitch = 0;
      hud();
    }
  } else if (mode === "orbit") {
    orbit(80);
    cloud.rotation.y += dt * 0.032;
  } else if (mode === "descent") {
    if (t0 <= 0.62) orbit(80 - 82 * t0);
    else {
      cam.position.set(0, height(0, 0) + 2 + (1 - t0) * 375, (1 - t0) * 156);
      cam.lookAt(0, height(0, -quest) + 2, -quest);
    }
    if (t0 === 1) {
      mode = "ground";
      px = pz = 0;
      hud();
    }
  } else {
    step(dt);
    marker.lookAt(cam.position);
    fleet.forEach((o, i) => {
      o.position.z = -quest + Math.sin(now * 0.0007 + i) * 7;
      o.position.y = height(o.position.x, o.position.z);
      o.rotation.y = Math.cos(now * 0.0007 + i) > 0 ? 0 : Math.PI;
    });
  }
  renderer.render(scene, cam);
  requestAnimationFrame(tick);
}
canvas.onpointerdown = (e) => {
  drag = [e.clientX, e.clientY, e.clientX, e.clientY];
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove = (e) => {
  if (!drag || !["chart", "orbit", "ground", "flight"].includes(mode)) return;
  angle -= (e.clientX - drag[0]) * 0.005;
  pitch = T.MathUtils.clamp(
    pitch + (e.clientY - drag[1]) * 0.005 * (land.visible ? -1 : 1),
    -1.48,
    1.48,
  );
  drag[0] = e.clientX;
  drag[1] = e.clientY;
};
canvas.onpointerup = (e) => {
  if (
    drag &&
    mode === "chart" &&
    Math.hypot(e.clientX - drag[2], e.clientY - drag[3]) < 5
  ) {
    let best = 144;
    const p = V();
    for (let i = 0; i < 100000; i++) {
      p.fromArray(c.xyz, 3 * i).project(cam);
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
canvas.onwheel = (e) => {
  if (mode === "chart")
    zoom = T.MathUtils.clamp(zoom * Math.exp(0.001 * e.deltaY), 0.35, 2);
};
onkeydown = (e) => {
  if (e.target.tagName === "INPUT" || document.querySelector("dialog")) return;
  keys.add(e.code);
  if (e.code === "KeyE" && !e.repeat) use();
};
onkeyup = (e) => keys.delete(e.code);
onblur = () => {
  keys.clear();
  motion = "";
};
hud();
requestAnimationFrame(tick);
