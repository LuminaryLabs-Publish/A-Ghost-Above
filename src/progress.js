export const skills = [
  "Piloting",
  "Exploration",
  "Biology",
  "Engineering",
  "Survival",
  "Diplomacy",
  "Reality",
];
export function threshold(level) {
  if (!Number.isSafeInteger(level) || level < 1 || level > 214)
    throw RangeError("XP limit");
  const step = BigInt(level - 1),
    scale = 100n ** step;
  return Number((1000n * 115n ** step + scale / 2n) / scale);
}
export function character(
  name = "Wayfarer",
  background = "Surveyor",
  difficulty = "Standard",
) {
  return {
    name,
    background,
    difficulty,
    level: 1,
    xp: 0,
    points: 0,
    skills: Object.fromEntries(skills.map((k) => [k, 0])),
    rewards: {},
    inventory: { "Field scanner": 1, Medkit: 2 },
    equipped: "Field scanner",
    quests: {},
    relations: {},
    memory: {},
    health: 100,
    stamina: 100,
    discoveries: {},
    drive: 100,
    hull: 100,
    active: "",
    echo: null,
  };
}
export function award(p, id, amount) {
  if (!id || !Number.isSafeInteger(amount) || amount <= 0 || amount > 1000000)
    throw RangeError("Invalid reward");
  if (Object.hasOwn(p.rewards, id)) return false;
  let xp = p.xp + amount,
    level = p.level;
  while (xp >= threshold(level)) {
    xp -= threshold(level);
    level++;
  }
  p.rewards[id] = amount;
  p.points += level - p.level;
  p.level = level;
  p.xp = xp;
  return true;
}
export function train(p, key) {
  if (!skills.includes(key) || !p.points) return false;
  p.skills[key]++;
  p.points--;
  return true;
}
export const awards = [50, 75, 100, 125, 150, 150, 150, 200];
export function objective(r, index) {
  return [
    "Accept transmission",
    "Decode beacon",
    "Speak to the keeper",
    r.wet ? "Identify declining species" : "Identify dormant spores",
    "Follow migration trail",
    "Appease guardian",
    "Collect living sample",
    r.wet ? "Restore the grove" : "Establish shelter",
    "Expedition complete",
  ][index];
}
export function next(p, r) {
  return p.quests[r.key]?.index || 0;
}
export function advanceQuest(p, r, index, event) {
  if (
    !Number.isInteger(index) ||
    index < 0 ||
    index !== next(p, r) ||
    index >= 8
  )
    return false;
  const allowed = [
    ["accept"],
    ["decode"],
    ["speak"],
    ["scan"],
    ["track"],
    ["offer", "wait"],
    ["sample"],
    ["restore", "shelter"],
  ][index];
  if (!allowed.includes(event) || (index === 7 && !p.inventory[r.key]))
    return false;
  if (!award(p, r.key + "/" + index, awards[index])) return false;
  const q = (p.quests[r.key] ??= { index: 0, events: [] });
  q.events.push(event);
  q.index++;
  p.active = r.key;
  if (index === 3) p.discoveries[r.key] = r.wet ? "Fanleaf" : "Moon spore";
  if (index === 6) p.inventory[r.key] = 1;
  if (index === 7) {
    delete p.inventory[r.key];
    p.inventory["Trail boots"] = 1;
    p.relations[r.faction] = (p.relations[r.faction] || 0) + 1;
    p.echo ??= {
      origin: r.key,
      destination: r.key.replace(
        /R[012]\/(?=field\/1$)/,
        "R" + r.nextReality + "/",
      ),
      sample: false,
    };
  }
  return true;
}
export function echo(p, r) {
  const e = p.echo;
  if (!e) return false;
  if (e.destination === r.key && !e.sample) {
    e.sample = true;
    return "Echo recorded. Return to the original beacon.";
  }
  if (e.origin === r.key && e.sample && award(p, "echo/" + e.origin, 750)) {
    p.inventory["Echo compass"] = 1;
    p.echo = null;
    return "Timelines reconciled · +750 XP";
  }
  return false;
}
