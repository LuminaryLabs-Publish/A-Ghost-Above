// Story-local Factory recipe. The shared staging kit supplies identity, zone
// selection and the authored point. This kit adds the skiff's playable rules.
export const sheetKey = "threadwater/skiff-sheet";
export const bellPattern = Object.freeze([0, 0.23, 0.79]);
export const skiffStory = (beat) => beat?.zone === "rain" &&
  beat.prop === "boat" && beat.site === "Coastal skiff";

export function skiffRecipe(stage, downstream) {
  if (!skiffStory(stage) ||
      stage.point?.length !== 2 || !stage.point.every(Number.isFinite))
    throw TypeError("Expected the staged Coastal skiff");
  const points = [stage.point, ...downstream.map(({point}) => point)];
  if (points.length < 2 || points.some(p => p?.length !== 2 || !p.every(Number.isFinite)))
    throw TypeError("Expected a downstream chart");
  const extent = Math.max(1, ...points.map(([x, z]) =>
    Math.max(Math.abs(x - stage.point[0]), Math.abs(z - stage.point[1]))));
  return {
    point: [...stage.point],
    mast: 3.6,
    reach: 5.4, // Both sides of the bank-side tackle; still inside the 6 m story gate.
    // Game-time seconds. The cloth, audible response and available action
    // all use this state; no second progress counter or quest is introduced.
    drySeconds: 2.3,
    bellCycle: 4.2,
    hull: [2.04, 0.5, 0.73],
    chart: points.map(([x, z]) => [(x - stage.point[0]) / extent, (stage.point[1] - z) / extent]),
  };
}
export function sailState(recipe, elapsed, sheet, choice) {
  if (choice === 0) return { raised: true, dry: 1, action: null };
  if (choice === 1) return { raised: false, dry: 0, action: null };
  const raised = Number.isFinite(sheet) && sheet >= 0 && sheet <= elapsed;
  const dry = raised ? Math.min(1, (elapsed - sheet) / recipe.drySeconds) : 0;
  return { raised, dry, action: !raised ? "raise" : dry === 1 ? "read" : null };
}

export const threadwaterSkiffKit = {
  id: "threadwaterSkiff",
  version: "1",
  inputs: { stage: "object", downstream: "array" },
  outputs: { skiff: "object" },
  execute: ({ stage, downstream }) => ({ skiff: skiffRecipe(stage, downstream) }),
};
