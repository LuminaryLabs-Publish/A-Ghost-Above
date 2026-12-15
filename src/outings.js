import { investigation, system } from "kits/survey.js";
import { V } from "./geo.js";
import { award } from "./progress.js";
export function localStudy(s, world, w, n, foot, face, note, save) {
  const log = s.profile.discoveries,
    key = "active/" + w.key,
    cell =
      log[key]?.cell ??
      Math.floor((n.y + 1) * 120) * 1000 +
        Math.floor((Math.atan2(n.z, n.x) + Math.PI) * 120);
  const lead = investigation(w, cell),
    stage = log[lead.id] || 0;
  if (stage === 3) return note(lead.stages[3]);
  if (!foot) {
    const spec = system(s.seed, s.id);
    return note(
      spec.planets.length +
        " planets · " +
        spec.planets.reduce((sum, p) => sum + p.moons.length, 0) +
        " moons · " +
        lead.name +
        " detected below",
      5600,
    );
  }
  if (stage === 0) {
    const tangent = V(
      Math.sin(lead.bearing),
      0,
      Math.cos(lead.bearing),
    ).projectOnPlane(n);
    if (tangent.lengthSq() < 0.01) tangent.set(0, 1, 0).projectOnPlane(n);
    const goal = n
      .clone()
      .addScaledVector(tangent.normalize(), lead.offset / world.R)
      .normalize();
    log[key] = { cell, goal: goal.toArray() };
    face(goal);
  } else {
    const goal = V(...log[key].goal),
      distance = goal.distanceTo(n) * world.R;
    if (distance > 6) {
      face(goal);
      return note(
        lead.name +
          " · walk ahead " +
          Math.ceil(distance) +
          " m, then survey again",
      );
    }
  }
  log[lead.id] = stage + 1;
  if (stage === 2) {
    award(s.profile, lead.id, 100);
    delete log[key];
  }
  note(
    lead.name +
      " · " +
      lead.stages[stage] +
      (stage === 0
        ? " · follow this bearing " + lead.offset + " m"
        : stage === 2
          ? " · +100 XP · " + lead.stages[3]
          : " · survey once more to complete"),
    7000,
  );
  save();
}
