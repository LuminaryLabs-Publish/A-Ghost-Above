import { flightCeiling, planetFlight, orbitAltitude, orbitRate, cityOriginZ } from './lark-scale.js';
import { produce as produceQuay } from './lark/world.js';
import { flightCorridor } from './lark/corridor.js';
import {beforeSky} from './before-sky.js';
import {neighborhood} from './lark/visit.js';
import { awakening } from "./awakening.js";
import { immersive } from "./immersive.js";
import { pilotStation } from "./station.js";
import { localStudy } from "./outings.js";
import { atmosphere as skydome, looks, worldLook } from "./visual-language.js";
import { valley } from "./valley.js";
import { company } from "./company.js";
import { commitBeat, panel, destinationOf, story } from "./journey.js";
import { threadwater, threadwaterLock } from "./lark-geography.js";
import { bellPattern, sailState, sheetKey, skiffStory } from "./threadwater-skiff.js";
import { instruments } from "./instruments.js";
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
import { solid, ship, station as fieldStation } from "./models.js";
const $ = (id) => document.getElementById(id);
window.addEventListener("error", (e) => {
  $("note").textContent = "Flight interrupted. Reload to resume. " + e.message;
});
import { populate, decorate, transact } from "./districts.js";
import { shell } from "./interface.js";
import {
  character,
  threshold,
  objective,
  awards,
  advanceQuest,
  next,
  echo,
} from "./progress.js";
import { drift, cruise, freeStep, nearest } from "./flight.js";
const settings = {
  sound: "On",
  assist: "Manual",
  quality: "Full",
  sensitivity: "Normal",
  hud: "Normal",
};
try {
  Object.assign(
    settings,
    JSON.parse(localStorage.getItem("ghost/settings") || "{}"),
  );
} catch {}
document.body.classList.toggle("large", settings.hud === "Large");
let s = { ...initial(), elapsed: 0, profile: character() },
  storage = true,
  screen,
  region,
  running = false;
let c = catalog(s.seed),
  engine = createFactoryService(expedition(c)),
  roll = 0,
  motion = [0, 0, 0],
  audio;
function chime() {
  if (settings.sound !== "On" || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    const osc = audio.createOscillator(),
      amp = audio.createGain();
    osc.frequency.value = 523;
    osc.connect(amp);
    amp.connect(audio.destination);
    amp.gain.value = 0.06;
    amp.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.45);
    osc.start();
    osc.stop(audio.currentTime + 0.5);
  } catch {}
}
function threadwaterBell(volume, pan = 0) {
  if (settings.sound !== "On" || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if (audio.state !== "running") audio.resume().catch(() => {});
    const direction = audio.createStereoPanner();
    direction.pan.value = clamp(pan, -1, 1);
    direction.connect(audio.destination);
    const t = audio.currentTime;
    for (const gap of bellPattern) {
      for (const [pitch, strength] of [[392, 1], [1046, .22]]) {
        const tone = audio.createOscillator(), amp = audio.createGain();
        tone.frequency.value = pitch;
        tone.connect(amp); amp.connect(direction);
        amp.gain.setValueAtTime(volume * strength, t + gap);
        amp.gain.exponentialRampToValueAtTime(.0001, t + gap + .41);
        tone.start(t + gap); tone.stop(t + gap + .42);
      }
    }
    setTimeout(() => direction.disconnect(), 1500);
  } catch {}
}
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
  if(renderer.xr.isPresenting)return;
  renderer.setPixelRatio(
    Math.min(lite || settings.quality === "Eco" ? 0.69 : 1.5, devicePixelRatio),
  );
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
const horizon = skydome(50000, looks.local);
scene.add(horizon.dome);
const tint = new T.Color();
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
const ascentGoal = () => world.expanded&&s.dawn?.step===13 ? 16000 : orbitAltitude(world);
const dist = (a, b) => Math.acos(clamp(a.dot(b), -1, 1)) * world.R;
const record = () => s.logs[w.key],
  done = () => record()?.stage === 2;
const meters = (x) =>
  x > 1000 ? (x / 1000).toFixed(1) + " km" : Math.round(x) + " m";
function note(str, ms = 3600) {
  $("note").textContent = str;
  messageTime = performance.now() + ms;
}
async function save(manualSave = false) {
  if (!running || !world || opening) return false;
  s.flight = {
    status,
    loc: savePoint(n, f),
    park: park ? savePoint(park.n, park.f) : null,
    alt,
    look,
    body: w.key,
    motion: [...motion],
    roll,
    velocity,
    bounce,
    auto,
    route: route?.free
      ? { ...route, pos: [...route.pos] }
      : route
        ? {
            target,
            t: route.t,
            speed: route.speed,
            x: route.x,
            y: route.y,
            paused: route.paused,
          }
        : null,
  };
  storage = await screen.save(manualSave === true);
  if (!storage) note("Session only · export your save before leaving");
  return storage;
}
window.addEventListener("pagehide", () => save());
document.addEventListener("visibilitychange", () => {
  if (document.hidden) save();
});
let larkDistrict=null;
let scenery = null,
  actors = null;
function setDressing() {
  if (actors) {
    planet.remove(actors);
    dispose(actors);
    actors = null;
  }
  if (s.journey && (w.id === 2713 || w.id === 2714))
    actors = company(planet, world, s, w, story.data.beats);
}
function traffic() {
  setDressing();
  if (scenery) {
    planet.remove(scenery);
    dispose(scenery);
    scenery = null;
  }
  if (s.journey && w.id === 2713) scenery = valley(planet, w, world, s.journey);
  if (outpost) {
    planet.remove(outpost.village);
    dispose(outpost.village);
  }
  lastAge = Math.floor(s.elapsed / (s.journey ? 86400 : 45));
  outpost = fieldStation(planet, w, world, s, region, engine);
  decorate(outpost.village, world, s.profile);
}
async function enter(id, r, first = false, crossing = false) {
  if (!first && s.law === 0 && s.reality !== r)
    return note("This history is anchored");
  opening = true;
  const production = await engine.produce("expedition", { id, reality: r });
  s.year = Math.min(
    4096,
    Math.max(s.year, Math.floor(s.elapsed / (s.journey ? 86400 : 45))),
  );
  region = production.outputs.region;
  w = history(production.outputs.world, s.year);
  if (s.journey && id === 2713) {
    w = {
      ...w,
      name: "Lark · " + siteNames[r],
      water: [0.55, 0.34, 0.015][r],
      temperature: [284, 293, 310][r],
      suitability: [0.9, 0.4, 0][r],
      hue: [114, 19, 36][r],
    };
  }
  s.id = target = id;
  s.reality = r;
  world = globe(w,{expanded:planetFlight(s),universe:s.seed});
  populate(world, w, s.profile);
  const { R } = world;
  if (terrain) terrain.close();
  dispose(planet);
  actors = null;
  scenery = null;
  outpost = null;
  terrain = landscape(planet, world, w);
  larkDistrict=null;
  if(world.expanded && r===0){
    const {outputs:{world:quay}}=await produceQuay(s.seed);
    larkDistrict=flightCorridor(world,quay.blocks);
    planet.add(larkDistrict);
  }
  water = solid(planet, new T.SphereGeometry(R, 256, 160), 0x11668a);
  if (s.journey) {
    const color = id===2713?[0x286978,0x3a6774,0x39728a][r]:id===2714?0x315676:0x366c89;
    water.material.color.setHex(color);
  }
  water.material.roughness = 0.34;
  water.material.flatShading = false;
  water.material.emissive.setHex(0x03121d);
  const ripples = new Uint8Array(256 * 256 * 4);
  for (let i = 0; i < 256 * 256; i++) {
    const u = ((i % 256) * Math.PI) / 128,
      v = (Math.floor(i / 256) * Math.PI) / 128;
    const a =
      Math.sin(v * 28 + Math.cos(3 * u) + Math.sin(2 * v)) *
      Math.cos(u * 5 + v * 4);
    const b = Math.cos(v * 52 + Math.sin(u * 9) + Math.sin(3 * v));
    ripples.set([128 + 38 * a, 128 + 50 * b, 246, 255], i * 4);
  }
  const map = new T.DataTexture(ripples, 256, 256);
  map.needsUpdate = true;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(110, 55);
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  water.material.normalMap = map;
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
  cloud = solid(planet, new T.SphereGeometry(R + (world.expanded?32000:615), 96, 60), 0xffffff);
  Object.assign(cloud.material, {
    map: new T.CanvasTexture(data),
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    opacity: 0.8,
  });
  air = solid(
    planet,
    new T.SphereGeometry(R + (world.expanded?58000:500), 80, 48),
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
  alt = orbitAltitude(world);
  motion = [0, 0, 0];
  roll = 0;
  route = null;
  chart = false;
  look = velocity = bounce = 0;
  auto = "";
  look = -1.49;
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
        v.alt > flightCeiling(s) ||
        !Number.isFinite(v.look)
      )
        throw Error();
      n = p.n;
      f = p.f;
      status = v.status;
      park = q;
      alt = v.alt;
      look = clamp(v.look, world.expanded?-Math.PI/2+1e-10:-1.56, 1.56);
      if (
        v.motion?.length === 3 &&
        Array.isArray(v.motion) &&
        v.motion.every((i) => Number.isFinite(i) && Math.abs(i) < (world.expanded ? 1300000 : 20000))
      )
        motion = v.motion.slice();
      roll = Number.isFinite(v.roll) ? v.roll : 0;
      velocity = Number.isFinite(v.velocity)
        ? clamp(v.velocity, world.expanded?-620000:-7000, world.expanded?620000:7000)
        : 0;
      bounce = Number.isFinite(v.bounce) ? clamp(v.bounce, 0, 80) : 0;
      if (
        status === "flight" &&
        ["up", "orbit", "down", "land"].includes(v.auto)
      )
        auto = v.auto;
      if (
        v.route?.free &&
        status === "flight" &&
        Array.isArray(v.route.pos) &&
        v.route.pos.length === 3 &&
        [...v.route.pos, v.route.pitch, v.route.yaw, v.route.velocity].every(
          Number.isFinite,
        )
      ) {
        route = {
          free: true,
          pos: v.route.pos.slice(),
          yaw: v.route.yaw,
          pitch: v.route.pitch,
          velocity: v.route.velocity,
          paused: !!v.route.paused,
        };
      } else if (
        v.route &&
        status === "flight" &&
        Number.isInteger(v.route.target) &&
        v.route.target >= 0 &&
        v.route.target < 100000 &&
        v.route.target !== s.id &&
        [v.route.t, v.route.speed, v.route.x, v.route.y].every(Number.isFinite)
      ) {
        target = v.route.target;
        trip();
        Object.assign(route, {
          t: clamp(v.route.t, 0, 1),
          speed: clamp(v.route.speed, 0, 3),
          x: clamp(v.route.x, -1, 1),
          y: clamp(v.route.y, -1, 1),
          paused: !!v.route.paused,
        });
      }
    } catch {
      note("Saved coordinates invalid · returned to orbit");
    }
  }
  terrain.update(n, alt, true);
  opening = false;
  if (running && !crossing) save();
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
  return (
    (h < 11 &&
      world.districts.some((d) =>
        d.bases.some(
          (b) => v.distanceToSquared(b) * world.R ** 2 < (pad + 3) ** 2,
        ),
      )) ||
    terrain.blocked(v, pad, h) ||
    (h < 8 && outpost.blocked(v, pad))
  );
}
function reason() {
  return world.safe(n) || (blocked(n, 5, 0) ? "Obstructed landing area" : "");
}
function land() {
  if (status !== "flight") return;
  motion = [0, 0, 0];
  roll = 0;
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
  station.sit();
  if (s.tether) return note("Return to Rain to board Kestrel");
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
  if (next(s.profile, region) > 0 && next(s.profile, region) < 8) {
    note(mission().title);
    return;
  }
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
  station.sit();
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
  route = {
    origin,
    end,
    x: 0,
    y: 0,
    speed: 1,
    t: 0,
    paused: false,
    length: origin.distanceTo(end),
  };
  chart = false;
  hud();
}
function destination() {
  return world.districts.find((d) => d.key === s.profile.routes[w.key]);
}
function pinnedCourse() {
  const key = s.profile.routes[w.key];
  return !!destination() || (key === "ship" && !!park);
}
function bearingTo(goal) {
  const angle = Math.atan2(goal.dot(V().crossVectors(f, n)), goal.dot(f)) * 180 / Math.PI;
  return Math.abs(angle) < 2 ? "Ahead" :
    (angle < 0 ? "Left " : "Right ") + Math.round(Math.abs(angle)) + "°";
}
function course() {
  const d = destination();
  if (d) return s.profile.contracts[d.key] === 1 ? d.field : d.point;
  if (s.profile.routes[w.key] === "ship" && park) return park.n;
  return mark() || mission().site || signal;
}
function locations() {
  keys.clear();
  paused = true;
  drag = null;
  const el = $("entries");
  el.replaceChildren();
  $("book").querySelector("h2").textContent = "Planetary routes";
  const text = document.createElement("p");
  text.textContent =
    region.faction +
    " · " +
    s.profile.funds +
    " credits · Choose a bearing. Fly above terrain and slow down before landing.";
  el.append(text);
  function pin(label, key, site) {
    const b = document.createElement("button");
    b.textContent = label + " · " + meters(dist(n, site));
    b.onclick = () => {
      s.profile.routes[w.key] = key;
      face(course());
      $("book").close();
      hud();
      save();
    };
    el.append(b);
  }
  pin("Campaign", "", mark() || mission().site || signal);
  if (park) pin("Parked ship", "ship", park.n);
  for (const d of world.districts)
    pin(
      d.name +
        " · " +
        (s.profile.contracts[d.key] === 2 ? "Trading post" : d.job),
      d.key,
      d.point,
    );
  $("book").showModal();
}
function local() {
  return world.districts.find((d) => dist(n, d.point) < 12);
}
function fieldActions(a) {
  a("Routes", locations);
  const dest = destination();
  const d = local() || dest;
  if (status !== "foot" || !d) return;
  const stage = s.profile.contracts[d.key] || 0;
  if (stage === 1 && dist(n, d.field) >= reach()) return;
  if (stage !== 1 && dist(n, d.point) >= 12) return;
  const action = ["inspect", "sample", "trade", "resolve"][stage];
  a(["Meet surveyor", d.job, "Buy medkit", "Report findings"][stage], () => {
    s.profile.routes[w.key] = d.key;
    note(transact(s.profile, d, action));
    traffic();
    save();
    hud();
    chime();
  });
}
function journal() {
  $("book").querySelector("h2").textContent = "Field journal";
  keys.clear();
  paused = true;
  $("entries").textContent = "";
  const rows = [
    "Drag to steer. W flies forward, S reverses, A/D strafe. Space climbs, Ctrl descends. Shift boosts. X brakes. R levels the ship. Scroll toward a planet to approach. Press E to land, exit, board or interact. On foot, Space jumps and Shift runs. M opens navigation above 1 km.",
    "The Forest Beneath the Signal · The grove has fallen silent. Trace the last living spores before the next migration. Earn 1,000 XP and open a path into another history.",
    mission().title,
    ...world.districts
      .filter((d) => s.profile.contracts[d.key])
      .map(
        (d) =>
          d.name +
          " · " +
          d.job +
          " · " +
          ["", "Visit field station", "Complete", "Report findings"][
            s.profile.contracts[d.key]
          ],
      ),
    ...Object.entries(s.profile.discoveries)
      .filter(
        ([k]) =>
          k.includes("/outpost/") && !world.districts.some((d) => d.key === k),
      )
      .map(([k, v]) => v + " · Complete · " + k.split("/outpost/")[0]),
    ...Object.entries(s.profile.quests).map(
      ([key, q]) => key + " · " + q.index + "/8 · " + q.events.join(" → "),
    ),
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
let hold=null;
import {controllerMenu} from './xr-menu.js';
const vr=immersive(renderer,$("enter-vr"),note);
const station = pilotStation(renderer, KESTREL_SOURCE);
let lark;
function displayMenu(frame,label,caption){
  if(!document.querySelector('#panel[open]'))return vr.menu(frame,label,caption);
  $('enter-vr').dataset.xrFocus=label;
  lark.menu(performance.now(),label,frame);vr.prompt(frame,label,caption,true);
}
const headsetMenu=controllerMenu(renderer,displayMenu,drawer,()=>screen.pause());
renderer.xr.addEventListener('sessionstart',()=>{
  headsetMenu.reset();hold?.suspend();keys.clear();vr.reset();focus=null;drawer(false);
});
renderer.xr.addEventListener('sessionend',()=>{
  headsetMenu.reset();hold?.suspend();keys.clear();vr.reset();resize();save();
});

const kit = instruments(scene, cam, station);
// Physical controls, keys, touch and the optional flight log all resolve to
// available actions from the current scene. No clone of the flight simulation.
const use=$('use'), controls=$('controls'), deck=$('deck');
let focus=null, eTap=null, readingSail=false;
let lastBellState, lastBellCycle=-1;
if(matchMedia('(pointer:coarse)').matches)use.querySelector('kbd').textContent='Use';
const actionByName = pattern=>Array.from($('actions').querySelectorAll('button')).find(b=>pattern.test(b.textContent));
const activeUI=()=>running&&!opening&&!paused&&!document.querySelector('dialog[open]');
function drawer(open){
  deck.hidden=!open;
  controls.setAttribute('aria-expanded',String(open));
  controls.textContent=open?'×':'☰';
  focus=null;eTap=null;
  if(!open && deck.contains(document.activeElement))document.activeElement.blur();
  if(open)deck.scrollTop=0;
}
controls.onclick=()=>{if(activeUI())drawer(deck.hidden)};
deck.addEventListener('click',e=>{
  if(e.target.closest('#actions button'))drawer(false);
},true);
function inspect(){
  if(status==='foot'||chart||route||kit.active||station.cabin||s.journey?.choices.length<4||s.view!=='inside')return;
  if(station.inspecting)station.sit();
  else {station.inspect();note('Drag across the panel · H or Use to return',2600)}
  drawer(false);keys.clear();hud();
}
function cabin(){
  if(status==='foot'||chart||route||kit.active||s.journey?.choices.length<4)return;
  if(station.cabin)station.sit();
  else {station.stand();s.view='inside';motion=[0,0,0];velocity=0;manual()}
  drawer(false);keys.clear();hud();
}
function currentAction(){
  if(hold)return hold.command();
  if(s.dawn?.step===13 && status==='flight' && !chart && !route)
    return auto==='orbit'?null:{id:'launch',label:'Ignite engines',run:()=>guide('orbit')};
  const task=(id,label,run)=>({id,label,run});
  const from=(id,match,caption)=>{
    const b=actionByName(match);
    return b?task(id,caption??b.textContent,()=>b.click()):null;
  };
  if(station.atDoor && status==='parked' && !s.tether){
    if(station.doorOpen)return task('gear','Exit ship',act);
    return task('gear','Open airlock',()=>station.openDoor());
  }
  if(station.cabin)return station.cabin.z<1.31?
    task('gear','Pilot seat',cabin):
    task('gear','Approach pilot seat',()=>{station.cabin.yaw=0;station.cabin.z=Math.max(.74,station.cabin.z-.88)});
  if(route||chart)return task('chart',chart?'Star chart':'Flight controls',()=>drawer(true));
  const dest=s.journey?beat():null;
  if(kit.active){
    if(dest?.b.zone==='scope'&&storySight())return task('story',dest.b.site,openJourney);
    return kit.lock?from('scope',/^Pin sighting$/):from('scope',/^Lower scope$/);
  }
  if(dest?.b.zone==='cabin' && !requirement(dest))return task('story',dest.b.site,openJourney);
  if(focus&&station.active){
    const chosen={
      window:()=>task('window','Canopy filter',()=>note(station.shade()?'Filter engaged':'Filter clear',1100)),
      scope:()=>from('scope',/^CosmoScope$/),
      chart:()=>from('chart',/^Star chart$/)??from('chart',/^Ascend to orbit$/),
      survey:()=>from('survey',/^Survey$/),
      shift:()=>from('shift',/^Shift to /),
      cruise:()=>from('cruise',/^Free cruise$/),
      view:()=>from('view',/^Change view$/),
      journal:()=>from('journal',/^Journal$/),
      story:()=>from('story',/^Story$|^Accept transmission$/),
      seat:()=>task('seat','Passenger aisle',cabin),
      power:()=>task('power','Cabin lights',()=>{note(station.illuminate()?'Lights up':'Lights dimmed',1100)}),
      lighting:()=>task('lighting','Cabin lights',()=>note(station.illuminate()?'Lights up':'Lights dimmed',1100)),
      throttle:()=>from('throttle',/^Take off$|^Ascend to orbit$|^Stop approach$/) ??
        task('throttle','Throttle',()=>{keys.add('KeyW');setTimeout(()=>keys.delete('KeyW'),550)}),
      stick:()=>task('stick','Level flight',()=>{roll=look=0;manual()}),
      gear:()=>from('gear',/^Land here$|^Exit ship$|^Stop approach$|^Descend to surface$/)
    }[focus.id]?.();
    if(chosen)return chosen;
  }
  if(station.inspecting)return task('chart','Return to pilot view',inspect);
  if(status==='foot'){
    const skiff = actors?.userData.skiff;
    if (skiff && skiffStory(dest?.b) && !requirement(dest) &&
        dist(n, skiff.center) <= skiff.recipe.reach) {
      const sheet = sailState(skiff.recipe, s.elapsed, s.profile.memory[sheetKey]);
      if (sheet.action === "raise") return task("story", "Haul up the wet sail", () => {
        s.profile.memory[sheetKey] = s.elapsed;
        save();
      });
      if (sheet.action === "read") return task("story", "Read the flood marks in the sail", async () => {
        if (readingSail) return;
        readingSail = true;
        try {
          await commitBeat(journeyAPI, dest, 0);
          note(dest.b.options[0].result);
        } catch (error) { note(error.message); }
        finally { readingSail = false; }
      });
      return null; // Visible cloth, not a progress bar, shows drying.
    }
    if(dest&&!requirement(dest))return task('story',dest.b.site,openJourney);
    const localAction=from('story',/^Record echo$|^Reconcile timelines$|^Return to Rain$|^Report findings$|^Meet surveyor$/);
    if(localAction)return localAction;
    const job=destination()?.job;
    const stage=mission().i;
    const b=Array.from($('actions').children).find(x=>x.textContent===job||(stage>0&&stage<8&&x.textContent===objective(region,stage)));
    if(b)return task('survey',b.textContent,()=>b.click());
    return from('gear',/^Board ship$/)??from('survey',/^Scan$|^Restore grove$|^Place relay$|^Plant seed$|^Read beacon$|^File research$/)??
      from('story',/^Face landmark$|^Face objective$|^Face signal$/);
  }
  if(dest?.b.zone==='scope')return from('scope',/^CosmoScope$/);
  if(dest?.orbit&&!requirement(dest))return task('story',dest.b.site,openJourney);
  if(status==='parked')return from('gear',/^Exit ship$/);
  return from('gear',/^Descend to surface$|^Stop approach$|^Land here$/)??from('chart',/^Star chart$/);
}
const paths={
  gear:'M4 16v3h16v-3M12 3v12m-5-5 5 5 5-5',
  scope:'M2 12h6m8 0h6M12 2v6m0 8v6M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0',
  chart:'M12 2 3 21l9-5 9 5z', story:'M4 4h16v12h-9l-5 4v-4H4z',
  power:'M12 2v10M6 5a9 9 0 1 0 12 0',
  target:'M12 2 22 12 12 22 2 12Z'
};
function prompt(){
  document.body.dataset.view=hold?'hold':station.cabin?'cabin':s.view;
  const a=activeUI()&&deck.hidden?currentAction():null;
  $('other-choice').hidden=!(a&&hold?.choices());
  if(hold)$('use').querySelector("kbd").textContent=matchMedia("(pointer:coarse)").matches?"Use":"F · Use";
  use.hidden=!a;
  if(!a)return;
  if(use.dataset.id!==a.id||use.querySelector('b').textContent!==a.label){
    use.dataset.id=a.id;
    use.querySelector('path').setAttribute('d',paths[a.id]??paths.target);
    use.querySelector('b').textContent=a.label;
    use.setAttribute('aria-label',a.label+' · Use');
  }
  const anchored=!!(focus&&focus.id===a.id&&station.active);
  use.style.left=anchored?clamp(focus.x,use.offsetWidth/2+8,innerWidth-use.offsetWidth/2-8)+'px':'';
  use.style.bottom=anchored?clamp(innerHeight-focus.y+23,15,innerHeight-75)+'px':'';
}
function operate(){
  if(!activeUI()||!deck.hidden)return;
  const a=currentAction();
  if(!a)return;
  if(hold){a.run();prompt();return}
  focus=null;station.press(a.id);if(station.inspecting&&a.run!==inspect&&a.id!=='power'){station.sit();hud()}a.run();prompt();
}
use.onclick=operate;
$('other-choice').onclick=()=>{hold?.cycleChoice();prompt()};
function pointAt(x,y){
  if(hold||!activeUI()||!deck.hidden||!station.active)return;
  const id=station.pick(x,y);
  // Keep the label still as a pointer travels from the part to Use.
  if(focus && (id===focus.id||!id) && Math.abs(x-focus.x)<=use.offsetWidth/2+4 && y<=focus.y+3 && y>=focus.y-84)return;
  focus=id?{id,x,y}:null;prompt();
}


function beat() {
  return s.journey
    ? (destinationOf(s.journey.choices.length) ?? aftermath())
    : null;
}
function mark() {
  const dest = beat();
  if (
    !dest ||
    dest.orbit ||
    dest.system !== s.id ||
    (dest.reality !== null && dest.reality !== s.reality)
  )
    return null;
  return world.site(...(skiffStory(dest.b) && status === "flight" ? threadwater.landing : dest.site));
}
const siteNames = ["Rain", "Bellweather", "Salt"];
function storySight() { return kit.active && threadwaterLock(kit.lock, world); }
function requirement(dest) {
  if (chart || route) return "Complete the current flight first.";
  if (s.id !== dest.system)
    return "Set a course for S" + (dest.system + 1) + " from orbit.";
  if (dest.reality !== null && s.reality !== dest.reality)
    return "Return to orbit and shift to " + siteNames[dest.reality] + ".";
  if (dest.b.zone === "scope" && !storySight())
    return "Look for the three arches at Threadwater’s bend.";
  if (
    dest.orbit &&
    s.journey.choices.length === story.data.beats.length &&
    alt < 1000
  )
    return "Ascend to orbit.";
  if (dest.orbit)
    return status === "foot"
      ? "Board the ship."
      : dest.b.zone === "origin" && alt < 1000
        ? "Ascend to orbit."
        : "";
  if (status !== "foot") return "Descend, land and leave the cockpit.";
  const d = dist(n, mark());
  return d > 6 ? "Walk to " + dest.b.site + " · " + meters(d) : "";
}
function assist(dest) {
  if (route || chart) return;
  if (
    status === "foot" &&
    (dest.system !== s.id ||
      dest.orbit ||
      (dest.reality !== null && dest.reality !== s.reality))
  ) {
    face(park.n);
    note("Board the ship · " + meters(dist(n, park.n)));
    return;
  }
  if (dest.system !== s.id) {
    if (alt < 1000) {
      note("Take off and climb above 1 km");
      return;
    }
    target = dest.system;
    trip();
    return;
  }
  if (dest.reality !== null && s.reality !== dest.reality) {
    note("Shift from orbit to " + siteNames[dest.reality]);
    return;
  }
  if (dest.b.zone === "scope") {
    const ray = world.pos(world.site(...threadwater.sight)).sub(world.pos(n, alt + 2.6)).normalize();
    look = clamp(Math.asin(ray.dot(n)), -Math.PI/2+1e-10, 1.56);
    const horizontal = ray.clone().projectOnPlane(n);
    if (horizontal.lengthSq() > 1e-12) f.copy(horizontal.normalize());
    kit.lens(true);
    hud();
    return;
  }
  const p = mark();
  if (p) {
    if (status === "foot") face(p);
    else note("Land near " + dest.b.site + " and exit");
  }
}
async function thresholdCross(r) {
  const old = point(savePoint(n, f)),
    oldPark = point(savePoint(park.n, park.f));
  const prior = s.reality;
  if (opening || status !== "foot") return false;
  await enter(s.id, r, false, true);
  const safe = !blocked(old.n, 0.45, 0) && world.elevation(old.n) > 0;
  if (!safe) await enter(s.id, prior, false, true);
  status = "foot";
  park = oldPark;
  n = old.n;
  f = old.f;
  alt = 0;
  look = 0;
  if (safe) {
    s.tether = r === 1 ? true : false;
    canvas.animate(
      [
        { filter: "brightness(1)" },
        { filter: "brightness(2.2) sepia(1)" },
        { filter: "brightness(1)" },
      ],
      { duration: 1000 },
    );
  }
  hud();
  if (r === 0) await save();
  return safe;
}
function aftermath() {
  if (
    s.journey?.choices.length !== story.data.beats.length ||
    s.profile.rewards["after/" + s.law]
  )
    return null;
  const i = [8, 10, 23, 16, 16][s.law];
  const dest = destinationOf(i);
  return { ...dest, b: { ...dest.b, title: story.data.aftermath[s.law][0] } };
}
const journeyAPI = {
  aftermath,
  stage(dest) {
    if (status !== "foot" || !dest?.site || requirement(dest)) return;
    const [x, z] = dest.site;
    const v = world.site(x - 1.15, z - 0.35);
    if (dist(n, v) < 0.6) return;
    camera();
    cam.position.copy(world.pos(n, 1.64));
    cam.up.copy(n);
    cam.lookAt(world.pos(v, 1.42));
    cam.rotateY(-0.24);
    kit.hide();
  },
  state: () => s,
  freeze() {
    drawer(false);
    paused = true;
    keys.clear();
    drag = null;
  },
  resume() {
    paused = false;
    last = performance.now();
    hud();
  },
  guide: assist,
  requirement,
  save,
  async apply(i, j) {
    if (i === 4) threadwaterBell(.08);
    else chime();
    if (i === 4) {
      kit.lens(false); // story.choices persists Threadwater; do not overwrite the survey pin.
    }
    if (i === 10 && !(await thresholdCross(1)))
      throw Error("Move to clear ground and retry.");
    if (i === 27) {
      s.law = j;
      if (j === 3) {
        alt = Math.max(alt, 1200);
        auto = "";
        velocity = 0;
      }
    }
    if (i === 13 || i === 23) traffic();
    else if (status === "foot") setDressing();
    hud();
  },
};
const openJourney = panel(journeyAPI);
function optics() {
  station.sit();focus=null;
  kit.lens(!kit.active);
  hud();
}
function perspective() {
  station.sit();focus=null;
  s.view =
    (s.view ?? "inside") === "inside"
      ? "outside"
      : "inside";
  hud();
}
function tools(a) {
  if (chart || route) return;
  if (status !== "foot" && !kit.active && !(s.journey?.choices.length < 4)) a(station.cabin ? "Return to seat" : "Walk cabin",cabin);
  if(status!=="foot"&&s.view==="inside"&&!kit.active&&!(s.journey?.choices.length<4))a(station.inspecting?"Return to pilot view":"Inspect panel",inspect);
  a("Survey", () =>
    localStudy(s, world, w, n, status === "foot", face, note, save),
  );
  if (s.journey) {
    a("Story", openJourney);
    if (mark())
      a("Face landmark", () => {
        face(mark());
        note(beat().b.site + " · " + meters(dist(n, mark())));
      });
    if (s.tether)
      a("Return to Rain", async () => {
        if (!(await thresholdCross(0))) note("Move to clear ground first");
      });
  }
  a(kit.active ? "Lower scope" : "CosmoScope", optics);
  if (kit.active) {
    a("Pull out", () => kit.adjust(1));
    a("Push in", () => kit.adjust(-1));
    a("Pin sighting", () => {
      if (!kit.lock) return note("No target in view");
      s.pin = kit.lock;
      note("Marked S" + (s.pin.body + 1));
      hud();
    });
  } else {
    a("Change view", perspective);
    if (s.pin?.site && s.pin.body === s.id)
      a("Face sighting", () => face(V(...s.pin.site)));
    if (s.pin && s.pin.body !== s.id && alt >= 1000)
      a("Fly to sighting", () => {
        target = s.pin.body;
        trip();
      });
  }
}

let prev = "";
function hud() {
  if (!world) return;
  $("actions").replaceChildren();
  $("nav").replaceChildren();
  const a = button;
  if(hold){
    if(s.dawn?.step<12){
      $("title").textContent="Before the Sky";
      $("phase").textContent=s.dawn.step<7?"LOWER QUAY":"THE OTHER SHORE";
      $("stats").textContent=$("objective").textContent="";
      $("tip").textContent="Drag to look · WASD walk · F interact";
      a("Walk",null,"KeyW");a("Back",null,"KeyS");
      if(hold.city){
        a("Left",null,"KeyA");a("Right",null,"KeyD");
        a("Map",()=>hold.toggleMap())
        $("tip").textContent="Drag to look · WASD walk · Shift run · M map · F interact"
      }
      a("Listen again",()=>hold.narrate());a("Menu",()=>screen.pause());return;
    }
    $("title").textContent="Kestrel";
    $("phase").textContent=s.hold.power?"GRAVITY ONLINE":"ZERO GRAVITY";
    $("tip").textContent="Drag to look · WASD drift · Space / Ctrl up / down · X brake · Q change response";
    $("stats").textContent="";
    $("objective").textContent=beat()?.b.site??"Flight deck";
    a("Forward",null,"KeyW");a("Back",null,"KeyS");a("Brake",null,"KeyX");
    a("Replay message",()=>hold.narrate());a("Menu",()=>screen.pause());return;
  }
  if (station.cabin) {
    a("Return to seat",cabin);
    if(status==="parked"&&!s.tether)a("Face airlock",()=>station.turnAft());
    a("Walk",null,"KeyW"); a("Back",null,"KeyS");
    a("Journal",journal); a("Menu",()=>screen.pause());return;
  }
  if (route) {
    a(route.paused ? "Resume" : "Brake", () => {
      route.paused = !route.paused;
      hud();
    });
    if (route.free)
      a("Enter nearest system", () => {
        const hit = nearest(c.xyz, route.pos, route.pos);
        if (hit.distance > 0.28) return note("Move closer · within 0.28 pc");
        enter(hit.star, s.reality);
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
    else if (alt > 55 && s.law !== 3)
      a("Descend to surface", () => guide("down"));
    else if (s.law !== 3) a("Land here", land);
    if (!auto && alt < orbitAltitude(world)) a("Ascend to orbit", () => guide("orbit"));
    if (
      alt >= Math.max(500, 1000 - s.profile.skills.Reality * 100) &&
      alt < 1000
    )
      if (s.law !== 0)
        a("Shift to " + "BCA"[s.reality], () =>
          enter(w.id, (s.reality + 1) % 3),
        );
    if (alt >= 1000) {
      a("Star chart", toggleChart);
      a("Free cruise", () => {
        const aim = cam.getWorldDirection(V());
        route = {
          free: true,
          pos: coords(s.id).toArray(),
          yaw: Math.atan2(aim.x, -aim.z),
          pitch: Math.asin(aim.y),
          velocity: 0,
          paused: false,
        };
        keys.clear();
        hud();
      });
      if (s.law !== 0)
        a("Shift to " + "BCA"[s.reality], () =>
          enter(w.id, (s.reality + 1) % 3),
        );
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
    if (near && !s.tether) a("Board ship", act);
    const d = dist(n, signal);
    if (d < 6 && (!next(s.profile, region) || next(s.profile, region) === 8))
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
    a("Face signal", () => {
      s.profile.routes[w.key] = "";
      face(signal);
      hud();
    });
    a("Find ship", () => {
      s.profile.routes[w.key] = "ship";
      face(park.n);
      hud();
    });
    a("Walk", null, "KeyW");
    a("Back", null, "KeyS");
  }
  if (!chart && !route && !s.journey) {
    if (destination()) a("Face route", () => face(course()));
    else missionButtons(a);
    fieldActions(a);
  }
  tools(a);
  a("Journal", journal);
  a("Menu", () => screen.pause());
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
    alt >= Math.max(500, 1000 - s.profile.skills.Reality * 100),
    alt > 55,
    alt < orbitAltitude(world),
    near < 8,
    mission().distance <= reach(),
    local()?.key,
    destination() && dist(n, destination().field) < reach(),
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
        ? swimming()
          ? "SWIMMING"
          : "ON FOOT"
        : !flying
          ? "LANDED"
          : alt > (world.expanded?80000:1400)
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
        ? route.free
          ? (route.range ?? 0).toFixed(3) +
            " pc · " +
            route.velocity.toFixed(2) +
            " pc/s"
          : Math.round(route.t * 100) + "%"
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
    "<br>Lv " +
    s.profile.level +
    " · " +
    s.profile.xp +
    " / " +
    threshold(s.profile.level) +
    " XP" +
    (foot
      ? "<br>Health " +
        Math.ceil(s.profile.health) +
        " · Sprint " +
        Math.ceil(s.profile.stamina)
      : "<br>Hull " +
        s.profile.hull +
        " · Energy " +
        Math.ceil(s.profile.drive)) +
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
  if (!chart && !route && (!flying || alt > 55 || !reason()))
    $("objective").textContent = mission().title;
  if (!chart && !route) {
    const goal = course(),
      dest = destination(),
      bearing = bearingTo(goal);
    if (dest || goal === park?.n)
      $("objective").textContent =
        (dest ? dest.name : "Parked ship") + " · " + meters(dist(n, goal));
    if (flying && alt > 55 && $("objective").textContent.endsWith("m"))
      $("objective").textContent += " ground range";
    const nearby = local();
    if (nearby && foot)
      $("objective").textContent =
        nearby.name + " · " + nearby.job + " · " + s.profile.funds + " credits";
    if (dest && s.profile.contracts[dest.key] === 1)
      $("objective").textContent =
        dest.job + " · Field station " + meters(dist(n, dest.field));
    if (dest && s.profile.contracts[dest.key] === 3)
      $("objective").textContent =
        "Return to " + dest.name + " · " + meters(dist(n, dest.point));
    $("objective").textContent += " · " + bearing;
    $("stats").innerHTML +=
      "<br>" +
      ((Math.asin(n.y) * 180) / Math.PI).toFixed(3) +
      "° / " +
      ((Math.atan2(n.x, -n.z) * 180) / Math.PI).toFixed(3) +
      "°";
  }
  if (foot) {
    const h = s.profile.memory[region.key + "/hunter"],
      guardian = s.profile.memory[region.key + "/warden"];
    if (h?.near || guardian?.near)
      $("stats").innerHTML +=
        "<br>" +
        (guardian?.near
          ? "Guardian · " + guardian.action
          : "Hunter · " + h.action);
  }
  $("tip").textContent = chart
    ? "Select a star or enter its number · Drag to rotate · Scroll to zoom"
    : route
      ? route.free
        ? "Drag to aim · W/S thrust · Shift boost · X brake · approach within 0.28 pc to enter"
        : "A/D steer · Space/Ctrl drift · Shift accelerate · Brake to pause"
      : foot
        ? swimming()
          ? "WASD to swim · Shift to swim faster · Find ship for a return bearing"
          : "WASD to walk · Drag to look · E to interact · Space to jump · Shift to run"
        : !flying
          ? "E to exit the spacecraft · Take off to fly again"
          : alt > 55
            ? "Drag to aim · W thrust · X brake · R level · Ctrl descend · M chart"
            : "Move to clear ground · E to land · Space climbs · Drag to steer";
  if(station.cabin){
    $("phase").textContent="PASSENGER AISLE";
    $("tip").textContent="Drag to look around · W/S walk · B return to seat";
  }
  $("cross").textContent = foot ? "·" : "";
  const marker = $("mark");
  marker.textContent = "";
  const storyMark = !chart && !route && !pinnedCourse() && mark();
  if (!chart && !route && alt < (storyMark ? 1200 : 360)) {
    let base = course();
    let p = world.pos(base, done() ? 5 : 4);

    p.project(cam);
    if (p.z < 1 && p.z > 0 && Math.abs(p.x) < 0.96 && Math.abs(p.y) < 0.83) {
      marker.textContent = storyMark ? "◇ " + beat().b.site : "◇";
      marker.style.left = 50 + p.x * 50 + "%";
      marker.style.top = 50 - p.y * 50 + "%";
    }
  }
}
function mission() {
  const p = s.profile,
    i = next(p, region);
  if (p.echo) {
    const key = p.echo.sample ? p.echo.origin : p.echo.destination;
    if (key === region.key)
      return {
        title:
          (p.echo.sample ? "Reconcile timelines" : "Record echo") +
          " · " +
          meters(dist(n, signal)),
        i,
        echo: true,
      };
    if (i === 8) {
      const address = key.match(/\/S(\d+)\/P1\/R([012])/);
      if (address)
        return {
          title:
            "Echo · Visit star " +
            (Number(address[1]) + 1) +
            " · Reality " +
            "ABC"[Number(address[2])],
          i,
        };
    }
  }
  if (!i)
    return { title: "The Forest Beneath the Signal · Accept transmission", i };
  if (i === 8) {
    if (p.echo)
      return {
        title:
          "Echo · " +
          (p.echo.sample ? "Return to " : "Survey ") +
          (p.echo.sample ? p.echo.origin : p.echo.destination).split(
            "/field",
          )[0],
        i,
      };
    return { title: "Survey complete · Explore another star", i };
  }
  const site = world.site(...region.stops[i - 1]);
  const distance = dist(n, site);
  return {
    title: objective(region, i) + " · " + meters(distance),
    i,
    site,
    distance,
  };
}
function processAction(event) {
  const p = s.profile,
    m = mission(),
    old = p.level;
  if (m.i && (status !== "foot" || !m.site || m.distance > reach())) return;
  if (m.i === 5 && event === "wait" && !p.memory[region.key + "/warden"]?.trust)
    return note("Keep 5–10 m away for a few seconds to earn passage.");
  if (!advanceQuest(p, region, m.i, event))
    return note("Check the journal for your next action.");
  s.profile.routes[w.key] = "";
  if (m.i === 7) {
    const rec = (s.logs[w.key] ??= { year: s.year });
    rec.stage = 2;
    rec.year = s.year;
    rec.resolution = event;
    rec.completedAt = s.elapsed;
    traffic();
  }
  const report = [
    "Signal found · locate the amber beacon below",
    "The lab behind the beacon still has power.",
    region.faction +
      " keeper · Our canopy is failing. Scan the last spores west of the lab.",
    "Wind-borne spores mark a migration line. Follow it over the ridge.",
    "Give the guardian room to observe you, or offer peace.",
    "The sentinel yields. Retrieve a seed from the luminous pod.",
    "Return to the amber beacon and choose the habitat.",
  ];
  note(
    "+" +
      awards[m.i] +
      " XP · " +
      (p.level > old
        ? "Level " + p.level + " · spend a point in Character"
        : report[m.i] || mission().title),
    6500,
  );
  chime();
  hud();
  save();
}
function reach() {
  return (
    6 +
    Math.min(
      6,
      s.profile.skills.Exploration +
        (next(s.profile, region) === 3
          ? s.profile.skills.Biology +
            (s.profile.background === "Ecologist" ? 2 : 0)
          : 0) +
        (s.profile.equipped === "Field scanner" ? 1 : 0) +
        (s.profile.background === "Surveyor" ? 1 : 0),
    )
  );
}
function missionButtons(a) {
  const p = s.profile,
    m = mission(),
    e = p.echo;
  if (
    status === "foot" &&
    dist(n, signal) < 6 &&
    e &&
    ((e.destination === region.key && !e.sample) ||
      (e.origin === region.key && e.sample))
  )
    a(e.sample ? "Reconcile timelines" : "Record echo", () => {
      const msg = echo(p, region);
      if (msg) {
        note(msg);
        hud();
        save();
        chime();
      }
    });
  if (m.echo) {
    a("Face objective", () => face(signal));
    return;
  }
  if (!m.i) {
    a("Accept transmission", () => processAction("accept"));
    return;
  }
  if (m.site) {
    a("Face objective", () => {
      s.profile.routes[w.key] = "";
      face(m.site);
    });
    if (status === "foot" && m.distance <= reach()) {
      const ev = [
        "accept",
        "decode",
        "speak",
        "scan",
        "track",
        "wait",
        "sample",
        region.wet ? "restore" : "shelter",
      ][m.i];
      a(objective(region, m.i), () => processAction(ev));
      if (m.i === 5) a("Offer peace", () => processAction("offer"));
      if (m.i === 7)
        a(region.wet ? "Create a sanctuary" : "Restore under glass", () =>
          processAction(region.wet ? "shelter" : "restore"),
        );
    }
  }
}
function recover() {
  if (s.tether) {
    s.profile.health = 100;
    thresholdCross(0);
    return;
  }
  status = park ? "parked" : "flight";
  if (park) {
    n = park.n.clone();
    f = park.f.clone();
    alt = 0;
  } else alt = Math.max(alt, 1000);
  s.profile.health = 100;
  s.profile.hull = 100;
  velocity = bounce = roll = look = 0;
  motion = [0, 0, 0];
  route = null;
  chart = false;
  auto = "";
  hud();
  save();
}
function swimming() {
  return status === "foot" && world.elevation(n) < -0.6 && (!world.expanded||world.ground(n)<.5);
}
function physics(dt) {
  if(station.cabin){ station.walk(dt,keys);return; }
  if(station.inspecting&&!auto)return;
  if (status === "parked") return;
  const foot = status === "foot",
    p = s.profile,
    held = (k) => Number(keys.has(k)),
    z = held("KeyW") + held("ArrowUp") - held("KeyS") - held("ArrowDown"),
    x = held("KeyD") - held("KeyA"),
    vertical = held("Space") - held("ControlLeft");
  let dx = 0,
    dz = 0,
    dy = 0;
  f.applyAxisAngle(n, (held("ArrowLeft") - held("ArrowRight")) * 1.6 * dt);
  if (foot) {
    velocity -= 9.81 * w.gravity * dt;
    bounce = Math.max(0, bounce + velocity * dt);
    if (!bounce) velocity = 0;
    const fast = held("ShiftLeft") && p.stamina > 1 && (x || z);
    p.stamina = clamp(p.stamina + dt * (fast ? -9 : 5), 0, 100);
    const speed =
      (swimming()
        ? fast
          ? 4.4
          : 2.6
        : (fast ? 11 : 5.6) * (p.equipped === "Trail boots" ? 1.25 : 1)) /
      Math.max(1, Math.hypot(x, z));
    dx = x * speed;
    dz = z * speed;
    if (w.temperature < 250 || w.temperature > 335)
      p.health = Math.max(0, p.health - (dt * 0.05) / (1 + p.skills.Survival));
    if (!p.health) {
      recover();
      note("Suit rescue · recovered at ship");
      return;
    }
  } else {
    if (vertical || x || z || held("KeyX")) manual();
    const boost = held("ShiftLeft") && p.drive > 1;
    p.drive = clamp(
      p.drive + dt * (boost ? -8 : 4 + p.skills.Engineering),
      0,
      100,
    );
    if (auto) {
      motion = [0, 0, 0];
      const rate = orbitRate(alt,world.expanded,true);
      const demand =
        auto === "land"
          ? -Math.min(19, 1.1 + alt * 0.78)
          : auto === "down"
            ? -rate
            : rate;
      velocity += (demand - velocity) * (1 - Math.exp(-dt * 8));
      alt = Math.max(0, alt + velocity * dt);
      if (auto === "down" && alt <= 15) {
        alt = 14;
        look = 0;
        velocity = 0;
        manual();
      }
      if (
        (auto === "up" && alt > 25) ||
        (auto === "orbit" && alt >= ascentGoal())
      ) {
        velocity = 0;
        manual();
      }
      if (auto === "land" && alt < 0.04) {
        if (reason()) {
          alt = 9;
          manual();
          note("Landing aborted · " + reason());
          return;
        }
        alt = velocity = roll = look = 0;
        status = "parked";
        park = { n: n.clone(), f: f.clone() };
        auto = "";
        hud();
        save();
      }
      return;
    }
    if (held("KeyE") && eTap) eTap.sampled = true;
    roll += (held("KeyQ") - held("KeyE")) * dt * 1.6;
    if (settings.assist === "Stabilize") roll *= Math.exp(-dt * 2);
    if (held("KeyR")) roll = look = 0;
    const rate =
      orbitRate(alt,world.expanded) *
      (boost ? 1.8 : 1) *
      (1 +
        Math.min(
          1,
          p.skills.Piloting * 0.08 + (p.background === "Pilot" ? 0.1 : 0),
        ));
    motion = drift(
      motion,
      look,
      roll,
      z,
      x,
      0,
      rate,
      dt,
      w.pressure * Math.exp(-alt / 900),
      held("KeyX"),
    );
    if (vertical && !held("KeyX"))
      motion[2] +=
        vertical *
        rate *
        (1 - Math.exp(-dt * (3 + w.pressure * Math.exp(-alt / 900))));
    [dx, dz, dy] = motion;
  }
  const length = Math.hypot(dx, dz, dy) * dt;
  const parts = Math.max(
    1,
    Math.ceil(length / (alt < 100 ? 1 : Math.max(2, alt * 0.05))),
  );
  const sub = dt / parts;
  moveSpeed = length / dt;
  for (let i = 0; i < parts; i++) {
    const a = n.clone(),
      b = f.clone(),
      ground = world.ground(n);
    advance(a, b, dx * sub, dz * sub, world.R + ground + alt);
    const rise = world.ground(a) - ground;
    const clearance = foot ? 0 : alt + dy * sub - rise;
    if (foot && length > 0 && blocked(a, 0.36, 0)) {
      // Slide along a contact while keeping heading. Never skip slope or ship checks.
      const step = Math.hypot(dx, dz) * sub;
      for (const angle of [0.38, -0.38, 0.85, -0.85, 1.27, -1.27]) {
        const test = n.clone(),
          heading = f.clone();
        advance(
          test,
          heading,
          (dx * Math.cos(angle) + dz * Math.sin(angle)) * sub,
          (dz * Math.cos(angle) - dx * Math.sin(angle)) * sub,
          world.R + ground,
        );
        if (
          !blocked(test, 0.36, 0) &&
          dist(test, park.n) >= 4.35 &&
          Math.abs(world.ground(test) - ground) < step * 1.2 + 0.1
        ) {
          n = test;
          f = heading;
          return;
        }
      }
    }
    if (
      (foot &&
        (dist(a, park.n) < 4.35 ||
          Math.abs(rise) > Math.hypot(dx, dz) * sub * 1.2 + 0.1)) ||
      (clearance < 20 && blocked(a, foot ? 0.36 : 2.4, clearance))
    ) {
      moveSpeed = 0;
      motion = [0, 0, 0];
      note("Path blocked · turn or climb", 550);
      return;
    }
    if (!foot) {
      if (clearance < 2) {
        if (dy < -18) p.hull = Math.max(0, p.hull - 8);
        if (!p.hull) {
          recover();
          note("Emergency orbit recovery");
          return;
        }
        motion[2] = 0;
        if (rise > 1) {
          motion = [0, 0, 0];
          note("Terrain ahead · pull up", 700);
          return;
        }
      }
      alt = clamp(clearance, 2, flightCeiling(s));
    }
    n = a;
    f = b;
  }
}
function camera(dt=1/60) {
  const up = n,
    base = world.pos(n, alt),
    foot = status === "foot";
  const downward = clamp(
    Math.log(1 + alt / 45) / Math.log(1 + orbitAltitude(world) / 90),
    0,
    1,
  );
  const pitch = status === "flight" && auto ? -0.26 - downward * 1.28 : look;
  const aim = f
    .clone()
    .multiplyScalar(Math.cos(pitch))
    .addScaledVector(up, Math.sin(pitch));
  cam.up.copy(up);
  if (status === "flight") cam.up.applyAxisAngle(aim, roll);
  cam.position
    .copy(base)
    .addScaledVector(
      up,
      foot
        ? swimming()
          ? 0.76 + 0.08 * Math.sin(s.elapsed * 3)
          : 1.75 + bounce
        : 2.6,
    );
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
  kit.draw({
    s,
    n,
    f,
    world,
    w,
    foot,
    base,
    aim,
    ship: skiff,
    catalog: c,
    point: kit.active && beat()?.b.zone === "scope" ? world.site(...threadwater.sight) : mark(),
    cabinOpen:
      !!s.journey && s.journey.choices.length < 4 && !kit.active && !foot,
    walk: keys.has("KeyW") || keys.has("KeyS"),
  });
  skiff.position.copy(world.pos(p.n, alt));
  skiff.getObjectByName('landing-gear').visible=status!=='flight'||alt<55;
  skiff.quaternion.setFromRotationMatrix(basis(p.n, p.f));
  if (status === "flight") {
    skiff.rotateX(pitch);
    skiff.rotateZ(-roll);
  }
  const atmosphere = clamp(1 - alt / (world.expanded?52000:2400), 0, 1),
    t = s.elapsed;
  water.material.normalMap.offset.y = (t * 0.009) % 1;
  if(world.expanded){
    water.visible=false;
    cloud.visible=alt>30000;
    if(larkDistrict)larkDistrict.visible=alt<4500&&n.distanceTo(world.site(118,cityOriginZ))*world.R<5200;
  }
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
  if(world.expanded){skyLight.position.add(cam.position);moon.position.add(cam.position);}
  if (s.tether) skiff.visible = false;
  sky.position.copy(cam.position);
  sky.scale.setScalar(world.expanded?(world.R*2.04+alt+110000)/76000:1);
  sky.material.opacity = 1 - atmosphere * light;
  sky.visible = sky.material.opacity > 0.05;
  cloud.rotation.y = t * 0.006;
  cloud.material.opacity = 0.76 * clamp(Math.abs(alt - 604) / 160, 0.12, 1);
  air.material.uniforms.opacity.value = 1 - atmosphere;
  air.visible = alt > (world.expanded?76000:560);
  const grade = s.journey ? worldLook(w.id,w.reality) : looks.local;
  sun.color.setHex(grade.key);
  ambient.color.setHex(grade.fill);
  ambient.groundColor.setHex(grade.ground);
  ambient.intensity = 0.60 + light*.85;
  station.update({inside:s.view==="inside",cabin:!!s.journey&&s.journey.choices.length<4&&!foot,scope:kit.active,foot,keys,dt,light,
    state:{alt,speed:status==='parked'?0:auto?Math.abs(velocity):moveSpeed,drive:s.profile.drive,hull:s.profile.hull,auto,reality:s.reality,parked:status==="parked",roll,elapsed:s.elapsed},
    worldCamera:cam,solar:sun.position});
  const mist = Math.exp(-(((alt - 600) / 100) ** 2));
  const brightness = .57 + light*.43;
  tint.setHex(grade.horizon).multiplyScalar(brightness);
  scene.background?.isColor ? scene.background.copy(space).lerp(tint, atmosphere) :
    (scene.background = space.clone().lerp(tint,atmosphere));
  fog.color.copy(tint);
  fog.density = world.expanded ? atmosphere*(.000040+grade.density*.62*Math.exp(-alt/240))+.0014*mist*grade.haze : atmosphere * (.00026 + grade.density * Math.exp(-alt/185)) + .0071 * mist * grade.haze;
  horizon.update(cam.position,n,sun.position,t,grade,atmosphere * .99,brightness);
  scene.fog = alt < 2400 ? fog : null;
}
let last = performance.now();
function tick(now,frame) {
  const dt = clamp((now - last) / 1000, 0, 0.25);
  last = now;
  if(!opening&&headsetMenu.update(frame,keys))return;
  if(!opening&&!document.hidden&&document.querySelector('#panel[open]')){
    lark.menu(now);
    return;
  }
  if (
    running &&
    paused &&
    !opening &&
    document.querySelector("#journey[open]") &&
    !document.hidden
  ) {
    if (s.journey?.choices.length < 4) kit.perform(now / 1000);
    if (status === "foot")
      actors?.userData.animate?.(now / 1000, world.pos(n, alt));
    vr.draw(scene,cam);
    station.draw(vr.draw);
    vr.dialog(frame,dt,keys,$("journey"));
  }
  if (running && !opening && !paused && !document.hidden) {
    s.elapsed += dt;
    if(hold){
      if(performance.now()>messageTime)$("note").textContent="";
      hold.step(dt,keys,frame);
      prompt();
      vr.prompt(frame,(currentAction()?.label??"")+(hold?.choices()?"  · A/X next":""),$("note").textContent);
      if((elapsedSave+=dt)>2){elapsedSave=0;save()}
      return;
    }
    const jumpHeld=keys.has('Space');
    vr.controls(frame,dt,keys,currentAction(),operate,(dx,dy)=>{
      if(route||chart||status==="parked")return;
      f.applyAxisAngle(n,-dx*.005);
      look=clamp(look-dy*.005,-1.56,1.56);
    });
    if(frame&&!jumpHeld&&keys.has('Space')&&status==='foot'&&!swimming()&&bounce===0)velocity=5.7;
    const navigating = !!route || chart;
    const clip = route?.free ? 0.0005 : 0.08;
    const far=world.expanded&&!navigating?world.R*2.1+alt+140000:130000;
    if (cam.near !== clip || (Math.abs(cam.far-far)>Math.max(100,alt*.008) && Number.isFinite(far))) {
      cam.near = clip;cam.far=far;
      cam.updateProjectionMatrix();
    }
    map.visible = navigating;
    planet.visible =
      skiff.visible =
      skyLight.visible =
      moon.visible =
        !navigating;
    if (navigating) {
      kit.hide();
      horizon.dome.visible = false;
      scene.background = space.clone();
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
      } else if (route.free) {
        const held = (k) => Number(keys.has(k));
        const before = route.pos.slice();
        freeStep(
          route,
          dt,
          (held("ArrowRight") - held("ArrowLeft")) * dt,
          (held("ArrowUp") - held("ArrowDown")) * dt,
          held("KeyW") - held("KeyS"),
          held("KeyD") - held("KeyA"),
          held("Space") - held("ControlLeft"),
          held("ShiftLeft"),
          held("KeyX"),
        );
        const hit = nearest(c.xyz, before, route.pos);
        if (hit.star !== s.id && hit.distance < 0.028 && !route.paused) {
          route.paused = true;
          route.velocity = 0;
          route.pos = coords(hit.star).toArray();
          note("Star approach · manual brake");
          hud();
        }
        const near = nearest(c.xyz, route.pos, route.pos);
        target = near.star;
        route.range = near.distance;
        cam.position.fromArray(route.pos);
        cam.lookAt(
          cam.position
            .clone()
            .add(
              V(
                Math.sin(route.yaw) * Math.cos(route.pitch),
                Math.sin(route.pitch),
                -Math.cos(route.yaw) * Math.cos(route.pitch),
              ),
            ),
        );
      } else {
        const held = (k) => Number(keys.has(k));
        cruise(
          route,
          dt,
          held("KeyD") - held("KeyA"),
          held("Space") - held("ControlLeft"),
          held("ShiftLeft"),
          held("KeyX"),
        );
        cam.position.lerpVectors(route.origin, route.end, route.t * 0.999);
        const along = route.end.clone().sub(route.origin).normalize();
        const lateral = V()
          .crossVectors(along, V(0, 1, 0))
          .normalize();
        const spread = Math.sin(route.t * Math.PI) * route.length * 0.23;
        cam.position
          .addScaledVector(lateral, spread * route.x)
          .addScaledVector(V().crossVectors(lateral, along), spread * route.y);
        cam.lookAt(route.end);
        if (route.t === 1) {
          route = null;
          enter(target, s.reality);
        }
      }
    } else {
      for (let remaining = dt; remaining > 0; remaining -= 1 / 60)
        physics(Math.min(remaining, 1 / 60));
      if (Math.floor(s.elapsed / (s.journey ? 86400 : 45)) > lastAge) {
        const age = Math.min(
          4096,
          Math.floor(s.elapsed / (s.journey ? 86400 : 45)),
        );
        s.year = Math.max(s.year, age);
        w = history(resolve(c, s.id, s.reality), s.year);
        traffic();
      }
      if (s.law === 3 && alt < 1050) {
        alt = 1050;
        velocity = 0;
        auto = "";
      }
      if(s.dawn?.step===13 && alt>=ascentGoal()){
        s.dawn.step=14;look=-1.49;chime();note("A GHOST ABOVE",5000);
        const expeditionState=s;
        setTimeout(()=>{
          if(running&&s===expeditionState&&!paused&&s.journey?.choices.length===4)
            note("The Signal · Pip: Raise the CosmoScope to trace the transmission near Orra.",8500);
        },5100);
        save();
      }
      terrain.update(n, alt);
      camera(dt);
      const aligned = beat()?.b.zone === "scope" && storySight();
      if (aligned && !kit.storyChimed) threadwaterBell(.11);
      kit.storyChimed = aligned;
      outpost.animate(s.elapsed, world.pos(n, alt));
      actors?.userData.animate?.(s.elapsed, world.pos(n, alt));
      const skiff = actors?.userData.skiff;
      if (skiff && skiffStory(beat()?.b) && !kit.active && !route && !chart) {
        const d = Math.hypot(dist(n, skiff.center), alt);
        if (d < 155) {
          const cycle = Math.floor(s.elapsed / skiff.recipe.bellCycle);
          if (lastBellState !== s || lastBellCycle !== cycle) {
            lastBellState = s; lastBellCycle = cycle;
            const side = V().crossVectors(f, n);
            const to = skiff.center.clone().projectOnPlane(n).normalize();
            threadwaterBell(.006 + .066 * (1 - d / 155) ** 2, to.dot(side));
          }
        }
      }
    }
    if (!opening) {
      cam.updateMatrixWorld();
      ui();
      if (!navigating && s.journey && !beat()) {
        $("objective").textContent =
          "Expedition complete · Survey nearby or choose a new star";
      } else if (!navigating && s.journey && beat()) {
        const goal = beat(),
          p = mark();
        $("objective").textContent =
          goal.b.title +
          " · " +
          goal.b.site +
          (p ? " · " + meters(dist(n, p)) + (pinnedCourse() ?
            " · Route: " + (destination()?.name ?? "Parked ship") + " · " + bearingTo(course()) :
            " · " + bearingTo(p)) : "") +
          " · J / Story";
        if (s.id === 2713)
          $("title").textContent = "Lark · " + siteNames[s.reality];
      }
      prompt();
      vr.draw(scene,cam);
      station.draw(vr.draw);
      vr.prompt(frame,currentAction()?.label??"",$("note").textContent);
      if ((elapsedSave += dt) > 2) {
        elapsedSave = 0;
        save();
      }
    }
  }
}
canvas.onpointerdown = (e) => {
  if(!activeUI())return;
  if(!deck.hidden){drawer(false);return;}
  focus=null;
  if(hold?.city&&e.pointerType==="touch"&&e.clientX<innerWidth*.42){
    hold.stick(e,0);canvas.setPointerCapture(e.pointerId);return
  }
  drag = [e.clientX, e.clientY, e.clientX, e.clientY];
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove = (e) => {
  if(hold?.city&&hold.stick(e,1))return;
  if(!drag&&e.pointerType==="mouse"){pointAt(e.clientX,e.clientY);return;}
  if (!drag || opening || (route && !route.free) || paused) return;
  const dx = e.clientX - drag[0],
    dy = e.clientY - drag[1];
  if(hold)hold.glance(dx,dy);
  else if(station.cabin||station.inspecting)station.glance(dx,dy);
  else if (route?.free) {
    freeStep(route, 0, dx * 0.005, -dy * 0.005, 0, 0, 0, false, false);
  } else if (chart) {
    rotation -= dx * 0.006;
    incline = clamp(incline + dy * 0.005, -1.5, 1.5);
  } else if (status !== "parked") {
    const gain =
      settings.sensitivity === "Low"
        ? 0.55
        : settings.sensitivity === "High"
          ? 1.7
          : 1;
    f.applyAxisAngle(n, -dx * 0.005 * gain);
    look = clamp(look - dy * 0.005 * gain, -1.56, 1.56);
  }
  drag[0] = e.clientX;
  drag[1] = e.clientY;
};
canvas.addEventListener("lostpointercapture",e=>{if(hold?.city)hold.stick(e,2)});
canvas.onpointerup = (e) => {
  if(hold?.city&&hold.stick(e,2))return;
  if(drag&&!chart&&Math.hypot(e.clientX-drag[2],e.clientY-drag[3])<6)pointAt(e.clientX,e.clientY);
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
  if(hold||!activeUI()||station.cabin||station.inspecting)return;
  if (kit.active) {
    kit.adjust(e.deltaY);
    return;
  }
  if (chart) zoom = clamp(zoom * Math.exp(e.deltaY * 0.001), 0.4, 2);
  else if (status === "flight" && !route && !opening) {
    if (e.deltaY < 0 && alt <= 15) return;
    auto = e.deltaY < 0 ? "down" : "orbit";
    look = 0;
    hud();
  }
};
window.onkeydown = (e) => {
  if(!activeUI())return;
  if(e.code==="Escape"){
    if(!deck.hidden){e.preventDefault();drawer(false);return}
    if(kit.active){e.preventDefault();optics();return}
    if(station.inspecting){e.preventDefault();inspect();return}
    if(station.cabin){e.preventDefault();cabin();return}
    e.preventDefault();screen.pause();return;
  }
  if(e.target.tagName==="INPUT")return;
  if(e.code==="Tab" && (deck.hidden||e.target===document.body||e.target===controls)){
    e.preventDefault(); if(!e.repeat)drawer(deck.hidden);return;
  }
  if (["Space", "ArrowUp", "ArrowDown"].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  if(hold){
    if(hold.city&&e.code==="KeyM"){hold.toggleMap();return}
    keys.add(e.code);
    if(e.code==="KeyF"||e.code==="KeyE")operate();
    if(e.code==="KeyQ"){hold.cycleChoice();prompt()}
    return;
  }
  if(e.code==="KeyH"){inspect();return}
  if(e.code==="KeyB"){cabin();return}
  if(e.code==="KeyE"&&!route&&!chart){
    if(!deck.hidden)return;
    const a=currentAction();
    const heldEvent={time:e.timeStamp,label:a?.label,sampled:false};
    eTap=heldEvent;
    setTimeout(()=>{
      if(eTap===heldEvent&&activeUI()&&!station.cabin&&!station.inspecting)keys.add("KeyE");
    },200);
    return;
  }
  keys.add(e.code);
  if(e.code==="KeyF"&&!chart&&!route){operate();return}
  if(station.cabin)return;
  if (e.code === "KeyI") {
    screen.gear();
    return;
  }
  if (e.code === "KeyV" && !chart && !route) return perspective();
  if (e.code === "KeyC" && !chart && !route) return optics();
  if (e.code === "KeyJ" && s.journey && !chart && !route) return openJourney();
  if (e.code === "KeyJ") {
    journal();
    return;
  }
  if (e.code === "KeyM" && !route) {
    if (status === "foot" || alt < 1000) locations();
    else toggleChart();
    return;
  }
  if (route || chart) return;
  if (e.code === "Space" && status === "foot" && !swimming() && bounce === 0)
    velocity = 5.7;
};
window.onkeyup = e=>{
  keys.delete(e.code);
  if(e.code==="KeyE"&&eTap){
    const tap=eTap;eTap=null;
    const duration=e.timeStamp-tap.time;
    if(!activeUI())return;
    if(duration<200){
      if(!tap.sampled&&tap.label===currentAction()?.label)operate();
    } else if(!tap.sampled&&status==="flight"&&!station.cabin&&!station.inspecting&&
        !chart&&!route&&!auto&&!keys.has("KeyR")&&!keys.has("KeyQ")){
      // A busy renderer can receive both events between physics frames.
      // Apply at most one bounded flight step, only if no frame saw this hold.
      const dt=Math.min(.25,(duration-200)/1000);
      roll-=dt*1.6;
      if(settings.assist==="Stabilize")roll*=Math.exp(-dt*2);
    }
  }
};
window.onblur = () => {
  focus=null;eTap=null;
  keys.clear();
  drag = null;
  save();
};
async function start(state) {
  running = false;
  keys.clear();
  drag = null;
  prev = "";
  hold?.dispose();hold=null;vr.reset();
  s = state;
  s.view=s.view==="outside"?"outside":"inside";
  drawer(false); kit.hide();
  await station.prepare(s.seed,settings.quality==="Eco"?1:0);
  c = catalog(s.seed);
  engine = createFactoryService(expedition(c));
  map.children[0].geometry.attributes.position.array.set(c.xyz);
  map.children[0].geometry.attributes.position.needsUpdate = true;
  try {
    await enter(s.id, s.reality, true);
  } finally {
    opening = false;
  }
  if(s.hold&&!s.hold.complete){
    function aboard(){
      hold=awakening(s,renderer,{save,note,chime,finish(){
      hold.dispose();hold=null;vr.reset();station.sit();focus=null;keys.clear();
      if(s.dawn?.step===12){
        s.dawn.step=13;alt=2;velocity=0;look=0;auto="";motion=[0,0,0];
        prev="";hud();prompt();note("Pip · I can take us above the clouds. Put your hand on the ignition.",9000);
        save();return;
      }
      prev="";hud();prompt();
      note("The Signal · Pip: Raise the CosmoScope to trace the transmission near Orra.",8500);
      save();
    }});
    if(s.hold.rail)hold.narrate();
    else if(!s.hold.grabbed)note(s.dawn?"The orange slips from your pocket. It hangs in the air.":"Pip · Vale? Something is floating beside your hand.",6200);
    }
    function hill(){
      hold=beforeSky(s,renderer,skiff,{save,note,chime,board(){
        hold.dispose();keys.clear();focus=null;vr.reset();aboard();hud();prompt();save();
      }});
      hold.narrate();
    }
    if(s.dawn?.step<2){
      if(lark.seed!==s.seed){
        const next=await neighborhood(renderer,s.seed);lark.dispose();lark=next;
      }
      hold=lark.visit(s,{save,note,chime,ride(){
        hold.dispose();keys.clear();focus=null;vr.reset()
        Object.assign(s.dawn,{step:2,x:0,z:-4,pitch:0,yaw:0});delete s.dawn.walk
        hill();hud();prompt();save()
      }})
      hold.narrate()
    }else if(s.dawn?.step<12)hill()
    else aboard();
  }
  running = true;
  document.body.dataset.playing="true";
  hud();prompt();
  storage = screen.ready;
  if (!hold&&s.journey?.choices.length === 0)
    setTimeout(() => {
      if (running && !paused) openJourney();
    }, 800);
  save();
}
shell({
  start,
  settings,
  checkpoint: save,
  recover,
  objective: () =>
    s.journey ? (beat()?.b.title ?? "Expedition complete") : mission().title,
  freeze(title = false) {
    hold?.suspend();
    drawer(false);
    if (title) {
      running = false;
      document.body.dataset.playing="false";
      kit.hide();
    }
    paused = true;
    keys.clear();
    drag = null;
  },
  resume() {
    paused = false;
    last = performance.now();
  },
})
  .then(async (view) => {
    lark=await neighborhood(renderer,'Aster-17');
    screen = view;
    renderer.setAnimationLoop(tick);
    return screen.home();
  })
  .catch((e) => note(e.message, 60000));
