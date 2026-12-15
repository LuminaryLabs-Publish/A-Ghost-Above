import { createFactoryService } from "../../NexusEngine/src/core-domains/factory/services.js";
import {
  encounterSupplies,
  availableOptions,
} from "../../NexusFactory-Kits/src/encounter.js";
export function campaign(text) {
  const { data } = JSON.parse(text);
  const supplies = encounterSupplies(data);
  const service = createFactoryService((id) =>
    Object.hasOwn(supplies, id) ? supplies[id] : undefined,
  );
  const session = service.openDocument(text);
  const choices = (a, i) => availableOptions(data.beats, a, i);
  function validate(q) {
    if (
      q?.version !== 1 ||
      !Array.isArray(q.choices) ||
      q.choices.length > data.beats.length ||
      !Array.isArray(q.promises) ||
      q.promises.length !== 7 ||
      q.promises.some((x) => ![-1, 0, 1].includes(x)) ||
      !q.memory ||
      typeof q.memory !== "object"
    )
      throw Error("Invalid journey");
    const expected = {};
    q.choices.forEach((v, i) => {
      if (!choices(q.choices, i).includes(v)) throw Error("Invalid choice");
      const b = data.beats[i];
      expected[b.site] = b.options[v].result;
    });
    if (
      Object.keys(expected).length !== Object.keys(q.memory).length ||
      Object.keys(expected).some((k) => expected[k] !== q.memory[k])
    )
      throw Error("History does not match");
    if (q.choices.length < 17 && q.promises.some((x) => x !== -1))
      throw Error("Passenger record unavailable");
  }
  return {
    data,
    validate,
    choices,
    session,
    begin: () => ({
      version: 1,
      choices: [],
      promises: Array(7).fill(-1),
      memory: {},
    }),
    async act(state, choice, zone) {
      validate(state);
      const index = state.choices.length;
      const { outputs, receipt } = await session.produce({
        state,
        choice,
        context: { index, zone, allowed: choices(state.choices, index) },
      });
      validate(outputs.state);
      return { state: outputs.state, receipt };
    },
  };
}
