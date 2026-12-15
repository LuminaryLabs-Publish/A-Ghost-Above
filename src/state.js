export const schema = "ghost/1";
export const initial = () => ({
  schema,
  seed: "Aster-17",
  id: 2713,
  reality: 0,
  logs: {},
  cargo: null,
  year: 0,
});
export function restore(json) {
  const s = JSON.parse(json);
  if (
    s.schema !== schema ||
    !(typeof s.seed === "string" && /^[A-Za-z0-9_-]{1,40}$/.test(s.seed)) ||
    !Number.isInteger(s.id) ||
    s.id < 0 ||
    s.id >= 100000 ||
    ![0, 1, 2].includes(s.reality) ||
    !Number.isSafeInteger(s.year) ||
    s.year < 0 ||
    !s.logs ||
    Object.getPrototypeOf(s.logs) !== Object.prototype
  )
    throw Error("Unsupported save");
  const valid = (k) =>
    k.startsWith(s.seed + "/") &&
    /^[A-Za-z0-9_-]+\/S\d{1,5}\/P1\/R[012]$/.test(k);
  for (const [key, l] of Object.entries(s.logs))
    if (
      !valid(key) ||
      !l ||
      ![0, 1, 2].includes(l.stage) ||
      !Number.isInteger(l.year) ||
      l.year < 0 ||
      l.year > s.year ||
      (l.origin && !valid(l.origin))
    )
      throw Error("Invalid record");
  if (s.cargo !== null && (!valid(s.cargo) || s.logs[s.cargo]?.stage !== 2))
    throw Error("Invalid sample");
  return s;
}
export function interact(s, w, distance) {
  if (
    s.id !== w.id ||
    s.reality !== w.reality ||
    !(distance >= 0 && distance < 6)
  )
    return false;
  const l = (s.logs[w.key] ??= { stage: 0, year: s.year });
  if (l.stage === 0) {
    l.stage++;
    return true;
  }
  if (l.stage === 1) {
    l.stage++;
    l.year = s.year;
    if (!s.cargo && w.suitability) s.cargo = w.key;
    return true;
  }
  if (s.cargo && s.cargo !== w.key && !l.origin && w.suitability > 0.1) {
    l.origin = s.cargo;
    s.cargo = null;
    return true;
  }
  return false;
}
