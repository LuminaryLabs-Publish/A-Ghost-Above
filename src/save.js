import { LARK_SCALE, flightCeiling } from "./lark-scale.js";
import { checkHold } from "./hold.js";
import { campaign } from "./threadwater.js";
let narrative;
import { restore } from "./state.js";
import { character, threshold, skills, awards } from "./progress.js";
const version = "expedition/1";
export function hydrate(source, legacy = false) {
  const s = restore(source);
  if (s.planetScale !== undefined && s.planetScale !== LARK_SCALE) throw Error("Unsupported world scale");
  checkHold(s.hold,s);
  if(s.dawn!==undefined){
    const a=s.dawn;
    if(a?.walk!==undefined){
      const p=a.walk;
      if(!p||a.step>1||![p.x,p.z,p.yaw,p.pitch,p.door].every(Number.isFinite)||
        Math.abs(p.x)>244||p.z< -457||p.z>245||Math.abs(p.pitch)>1.41||
        p.door<0||p.door>1||typeof p.seated!=="boolean")
        throw Error("Invalid Lark location");
    }
    if(!a||!s.hold||!Number.isInteger(a.step)||a.step<0||a.step>14||
       ![a.x,a.z,a.yaw,a.pitch].every(Number.isFinite)||
       (a.step<12&&(s.hold.grabbed||s.journey?.choices.length))||
       (a.step<13&&s.hold.complete)||(a.step>=13&&!s.hold.complete))
      throw Error("Invalid opening checkpoint");
  }
  if (s.journey) {
    (narrative ??= campaign(THREADWATER_SOURCE)).validate(s.journey);
    if (
      s.law !== s.journey.choices[27] ||
      (s.tether && (s.reality !== 1 || s.flight?.status !== "foot"))
    )
      throw Error("Invalid journey checkpoint");
  }
  if (
    s.pin &&
    (!Number.isInteger(s.pin.body) ||
      s.pin.body < 0 ||
      s.pin.body >= 100000 ||
      (s.pin.site &&
        (!Array.isArray(s.pin.site) ||
          s.pin.site.length !== 3 ||
          !s.pin.site.every(Number.isFinite))))
  )
    throw Error("Invalid bearing");
  if (legacy && !s.profile) {
    s.profile = character("Planetfall");
    s.elapsed ??= 0;
  }
  const p = s.profile;
  if (
    !p ||
    typeof p.name !== "string" ||
    p.name.length > 40 ||
    !Number.isFinite(s.elapsed) ||
    s.elapsed < 0 ||
    !Number.isSafeInteger(p.xp) ||
    p.xp < 0 ||
    p.xp >= threshold(p.level)
  )
    throw Error("Damaged character");
  for (const key of [
    "skills",
    "rewards",
    "inventory",
    "quests",
    "relations",
    "memory",
    "discoveries",
  ])
    if (!p[key] || Object.getPrototypeOf(p[key]) !== Object.prototype)
      throw Error("Invalid " + key);
  let total = p.xp;
  for (let k = 1; k < p.level; k++) total += threshold(k);
  if (
    !Number.isSafeInteger(p.points) ||
    p.points < 0 ||
    skills.some((k) => !Number.isSafeInteger(p.skills[k]) || p.skills[k] < 0) ||
    skills.reduce((n, k) => n + p.skills[k], p.points) !== p.level - 1 ||
    Object.values(p.rewards).some((n) => !Number.isSafeInteger(n) || n <= 0) ||
    Object.values(p.rewards).reduce((a, b) => a + b, 0) !== total
  )
    throw Error("Experience ledger mismatch");
  for (const [key, q] of Object.entries(p.quests)) {
    if (
      !key.startsWith(s.seed + "/") ||
      !Array.isArray(q.events) ||
      q.events.length !== q.index ||
      q.index > 8 ||
      q.events.some((e, i) => p.rewards[key + "/" + i] !== awards[i])
    )
      throw Error("Damaged expedition");
  }
  for (const key of ["drive", "health", "stamina", "hull"])
    if (!Number.isFinite(p[key]) || p[key] < 0 || p[key] > 100)
      throw Error("Invalid condition");
  if (s.flight) {
    const f = s.flight;
    const frame = (v) =>
      Array.isArray(v) &&
      v.length === 2 &&
      v.every(
        (a) =>
          Array.isArray(a) &&
          a.length === 3 &&
          a.every(Number.isFinite) &&
          Math.abs(Math.hypot(...a) - 1) < 0.0001,
      ) &&
      Math.abs(v[0].reduce((sum, n, i) => sum + n * v[1][i], 0)) < 0.0001;
    if (
      !["flight", "foot", "parked"].includes(f.status) ||
      !frame(f.loc) ||
      (f.status !== "flight" && !frame(f.park)) ||
      f.body !== s.seed + "/S" + s.id + "/P1/R" + s.reality ||
      !Number.isFinite(f.alt) ||
      f.alt < 0 ||
      f.alt > flightCeiling(s) ||
      !Number.isFinite(f.look)
    )
      throw Error("Invalid flight checkpoint");
  }
  return s;
}
export function unpack(row) {
  if (row?.version !== version) throw Error("Unsupported checkpoint");
  return hydrate(row.data);
}
export function rotate(history, write) {
  const rows = [write, ...history].slice(0, 5),
    pinned = history.find((r) => r.manual);
  if (!write.manual && pinned && !rows.includes(pinned)) rows[4] = pinned;
  const origin = history.find((r) => r.origin);
  if (origin && !rows.includes(origin) && !write.origin) rows.push(origin);
  return rows;
}
export async function vault() {
  const db = await new Promise((ok, fail) => {
    const r = indexedDB.open("ghost-expeditions", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("slots");
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error);
  });
  const access = (id, write) =>
    new Promise((ok, fail) => {
      const tx = db.transaction("slots", write ? "readwrite" : "readonly"),
        store = tx.objectStore("slots");
      const query = store.get(id);
      let result;
      query.onsuccess = () => {
        result = query.result || [];
        if (write) {
          result = rotate(result, write);
          store.put(result, id);
        }
      };
      tx.oncomplete = () => ok(result);
      tx.onabort = () => fail(tx.error || Error("Storage cancelled"));
    });
  return {
    read: (id) => access(id),
    write: (id, s, manual = false) => {
      const data = JSON.stringify(s);
      hydrate(data);
      return access(id, {
        version,
        data,
        at: Date.now(),
        manual,
        origin: manual && s.journey?.choices.length === 27,
      });
    },
  };
}
