import { createFactoryService } from "../../NexusEngine/src/core-domains/factory/services.js";
import { generateKestrel } from "../../NexusFactory-Kits/src/kestrel/index.js";
import { hashSeed } from "../../NexusFactory-Kits/src/foundation/random.js";

export function openStation(source) {
  const {data} = JSON.parse(source);
  if(data.kit!=="interior" || data.ship!=="Kestrel")throw Error("Unknown crew station");
  const supplies = {
    fitStation: {
      id:"fitStation", version:"1", inputs:{universe:"string",detail:"integer"}, outputs:{recipe:"object"},
      execute({universe,detail}) {
        if (!/^[\w-]{1,40}$/.test(universe)) throw Error("Invalid universe");
        // The same hull crosses realities. Keep hardware and wear stable.
        return {recipe:{seed:hashSeed(universe+"/"+data.ship),lod:detail,value:data.value,gravity:data.gravity,wear:data.wear}};
      }
    },
    assembleStation: {
      id:"assembleStation",version:"1",inputs:{recipe:"object"},outputs:{station:"object"},
      execute({recipe}) { return {station:generateKestrel(data.kit,recipe)}; }
    }
  };
  return createFactoryService(id=>Object.hasOwn(supplies,id)?supplies[id]:undefined).openDocument(source);
}
