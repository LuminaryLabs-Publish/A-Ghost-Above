// Shared geography, in metres in the planetary tangent frame.
export const threadwater = Object.freeze({
  id: "lark/threadwater-bend", system: 2713, reach: 36,
  sight: Object.freeze([114.5283, -12]),
  bank: Object.freeze([80, -12]),
  boat: Object.freeze([101, -12]),
  landing: Object.freeze([52, -12]),
  ridge: Object.freeze([157, -33]),
  quay: Object.freeze({ riverX: 0, bendZ: -350, scale: .72 }),
  hill: Object.freeze({ riverX: 20, bendZ: -47, scale: .46 }),
});
export const riverX = z => 118 + 29 * Math.sin(z / 100);
export function projectLandmark(frame, [x,z]) {
  return [frame.riverX + (x-threadwater.sight[0])*frame.scale,
    frame.bendZ + (z-threadwater.sight[1])*frame.scale];
}
export function threadwaterLock(lock, world) {
  if (lock?.body !== threadwater.system || !Array.isArray(lock.site) ||
      lock.site.length !== 3 || !lock.site.every(Number.isFinite)) return false;
  const p=world.site(...threadwater.sight), [x,y,z]=lock.site;
  return Math.abs(Math.hypot(x,y,z)-1)<1e-4 &&
    Math.hypot(x-p.x,y-p.y,z-p.z)*world.R <= threadwater.reach;
}
export const isSkiffBeat = b => b?.zone === "rain" && b.prop === "boat" && b.site === "Coastal skiff";
