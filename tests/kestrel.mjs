import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { openStation } from "../src/producer.js";
import { walkParts } from "../../NexusFactory-Kits/src/kestrel/index.js";

const source = fs.readFileSync("content/kestrel.nexus","utf8");

test("Kestrel crew station survives a fresh Nexus producer and quality switch",async()=>{
  for (const universe of ["Aster-17","Vale_8","47"]) {
    const ids=[];
    for(const detail of [0,1]) {
      const result=await openStation(source).produce({universe,detail});
      const replay=await openStation(source).reproduce(JSON.parse(JSON.stringify(result.receipt)));
      assert.equal(replay.receipt.digest,result.receipt.digest);
      const ship = replay.outputs.station;
      assert.equal(ship.id,"interior");
      assert.equal(ship.params.lod,detail);
      ids.push(ship.seed);
      const actions = new Set(Array.from(walkParts(ship.parts),part=>part.action));
      for(const action of ["gear","chart","survey","power","scope","journal","shift","story","view","cruise","stick","throttle"])
        assert.ok(actions.has(action),action);
    }
    assert.equal(ids[0],ids[1]);
  }
});
test("Shipyard rejects unknown hulls, stale receipts and unavailable kit providers",async()=>{
  const session=openStation(source);
  const a=await session.produce({universe:"Aster-17",detail:0});
  const b=await session.produce({universe:"The-Last-Day",detail:0});
  assert.notEqual(a.outputs.station.seed,b.outputs.station.seed);
  await assert.rejects(session.reproduce({...a.receipt,digest:"mismatch"}));
  await assert.rejects(session.produce({universe:"Aster-17",detail:99}));
  await assert.rejects(session.produce({universe:"",detail:0}));
  assert.throws(()=>openStation(source.replace('"Kestrel"','"Unknown"')));
  assert.throws(()=>openStation(source.replace('"assembleStation"','"missing"')));
  assert.throws(()=>openStation(source.replace('"version": "1", "bind"','"version": "2", "bind"')));
});
