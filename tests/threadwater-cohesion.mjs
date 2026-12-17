import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import {cube, globe, surfaceNormal, V} from "../src/geo.js";
import {bellPattern, sailState, skiffRecipe} from "../src/threadwater-skiff.js";
const beats = JSON.parse(fs.readFileSync("content/threadwater.nexus", "utf8")).data.beats;

test("Factory skiff inherits the story landmark and charts the authored route", () => {
  const recipe = skiffRecipe(beats[5], beats.slice(6, 10));
  assert.deepEqual(recipe.point, [80, -12]);
  assert.deepEqual(recipe.chart[0], [0, 0]);
  assert.ok(recipe.chart.at(-1)[1] > 0);
  assert.equal(Math.max(...recipe.chart.flat().map(Math.abs)),1);
  assert.deepEqual(recipe, skiffRecipe(beats[5], beats.slice(6, 10)));
  assert.throws(() => skiffRecipe(beats[7], beats.slice(6, 10)));
  assert.deepEqual([...bellPattern].sort((a, b) => a-b), bellPattern);
  assert.ok(bellPattern.at(-1) < recipe.bellCycle);
});

test("Wet, hauled, dry and committed skiff states are distinct and deterministic", () => {
  const r = skiffRecipe(beats[5], beats.slice(6, 10));
  assert.deepEqual(sailState(r, 5), { raised:false, dry:0, action:"raise" });
  assert.deepEqual(sailState(r, 5, 10), sailState(r, 5));
  assert.deepEqual(sailState(r, 6, 5).action, null);
  assert.ok(sailState(r, 6, 5).dry > 0 && sailState(r, 6, 5).dry < 1);
  assert.equal(sailState(r, 8, 5).action, "read");
  assert.deepEqual(sailState(r, 8, undefined, 0), { raised:true, dry:1, action:null });
  assert.deepEqual(sailState(r, 8, undefined, 1), { raised:false, dry:0, action:null });
});

test("Shared spherical normals agree at cube faces, tile seams and shared mixed-LOD vertices", () => {
  for (const w of [{id:2713,radius:.9,water:.55},{id:314,radius:1.1,water:.23}]) {
    const {R, elevation} = globe(w);
    const compare = (a,b) => {
      assert.ok(a.distanceTo(b) < 1e-12);
      const n = surfaceNormal(a,R,elevation), m = surfaceNormal(b,R,elevation);
      assert.ok(n.distanceTo(m) < 1e-8);
      assert.ok(n.dot(a) > 0);
      assert.ok(Math.abs(n.length()-1) < 1e-10);
    };
    for (let k=0;k<=12;k++) {
      const u=-1+k/6;
      compare(cube(0, -1, u),cube(4, 1, u));
      compare(cube(1, 1, u),cube(4,-1,u));
      compare(cube(2, u,-1),cube(4,u,1));
      compare(cube(2, .25, -.5+k/24),cube(2,.125+.125,-.5+(k*2)/48));
    }
    const radial = V(0,1,0);
    assert.ok(surfaceNormal(radial,R,()=>12).distanceTo(radial)<1e-10);
  }
});

test("Physical skiff use commits the same story choice and XP across reload", async () => {
  globalThis.THREADWATER_SOURCE = fs.readFileSync("content/threadwater.nexus","utf8");
  const {commitBeat, destinationOf, story} = await import("../src/journey.js");
  const {initial} = await import("../src/state.js");
  const {character} = await import("../src/progress.js");
  const {hydrate} = await import("../src/save.js");
  let s = { ...initial(), elapsed:10, profile:character("Vale"), journey:story.begin() };
  for (let i=0;i<5;i++)
    s.journey = (await story.act(s.journey,0,beats[i].zone)).state;
  s.profile.memory["threadwater/skiff-sheet"] = 5;
  let saved, applied = 0, blocked = true;
  const api = { state:()=>s, requirement:()=>blocked ? "Out of reach" : "",
    save:()=>{saved=JSON.stringify(s);return true;}, apply:(i,j)=>{
      assert.deepEqual([i,j],[5,0]); applied++;
    }};
  await assert.rejects(commitBeat(api,destinationOf(5),0), /Position changed/);
  assert.equal(s.journey.choices.length,5);
  blocked = false;
  await commitBeat(api,destinationOf(5),0);
  s = hydrate(saved);
  assert.equal(s.journey.choices.length,6);
  assert.equal(s.journey.memory["Coastal skiff"],beats[5].options[0].result);
  assert.equal(destinationOf(s.journey.choices.length).b.site,"Split pass");
  assert.equal(s.profile.rewards["chapter/5"],250);
  assert.equal(s.profile.memory["threadwater/skiff-sheet"],5);
  assert.equal(applied,1);
});

test("Actual terrain mesh normals match at shared top vertices without including skirts", async () => {
  const {Group} = await import("three");
  const {landscape, dispose} = await import("../src/landscape.js");
  const region = {id:2713,radius:.9,water:.55,suitability:.9,hue:114,temperature:284};
  const group = new Group(), earth = globe(region), mesh = landscape(group,earth,region);
  // Sample orbit and close enough to generate mixed-detail neighbors.
  for (const alt of [2400, 430]) {
    const common = new Map();
    let overlaps = 0;
    mesh.update(earth.site(12,-12),alt,true);
    for (const tile of group.children.filter(node=>node.visible && node.isMesh)) {
      const {position,normal} = tile.geometry.attributes;
      for(let y=0; y<=12; y++) for(let x=0; x<=12; x++){
        if(x!==0 && x!==12 && y!==0 && y!==12)continue;
        const i=y*13+x;
        const key=[position.getX(i),position.getY(i),position.getZ(i)].join(",");
        const n=V(normal.getX(i),normal.getY(i),normal.getZ(i));
        if(common.has(key)){assert.ok(n.distanceTo(common.get(key))<1e-6);overlaps++;}
        else common.set(key,n);
      }
    }
    assert.ok(overlaps>300,"expected a real mesh seam sample");
  }
  mesh.close();dispose(group);
});
