import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { campaign } from "../src/threadwater.js";
import { hydrate } from "../src/save.js";
import { initial } from "../src/state.js";
import { character } from "../src/progress.js";
const text = fs.readFileSync("content/threadwater.nexus", "utf8");
for (let ending = 0; ending < 5; ending++)
  test("Resume through ending " + ending, async () => {
    const story = campaign(text);
    let s = story.begin();
    for (const [i, b] of story.data.beats.entries()) {
      const a = await story.act(s, i === 27 ? ending : 0, b.zone);
      assert.equal(
        (await story.session.fork().reproduce(a.receipt)).receipt.digest,
        a.receipt.digest,
      );
      s = JSON.parse(JSON.stringify(a.state));
    }
    assert.equal(s.choices[27], ending);
    assert.equal(new Set(story.data.beats.map((x) => x.site)).size, 24);
    assert.equal(new Set(story.data.beats.map((x) => x.chapter)).size, 20);
    assert.equal(story.data.promises.length, 7);
    assert.throws(() => story.validate({ ...s, memory: {} }));
  });
test("blocked crossings and missing providers", async () => {
  const a = campaign(text);
  await assert.rejects(a.act(a.begin(), 0, "wrong"));
  assert.throws(() => campaign(text.replace("resolveChoice", "unavailable")));
  const choices = Array(27).fill(1);
  choices[23] = 2;
  assert.deepEqual(a.choices(choices, 27), [0, 3]);
  assert.deepEqual(a.choices(choices, 13), [0, 1]);
});

test("ship memories remain accessible from orbit after returning from the city", () => {
  const { beats } = campaign(text).data;
  assert.equal(beats.find((b) => b.chapter === 11).zone, "cabin");
});
test("Authored access rules and recovery sites", async () => {
  const doc = JSON.parse(text),
    b = doc.data.beats;
  assert.deepEqual(b[10].point, b[24].point);
  assert.equal(doc.data.aftermath.length, 5);
  const story = campaign(text);
  assert.deepEqual(story.choices(Array(13).fill(1), 13), [0, 1]);
  const state = story.begin();
  state.choices = Array(13).fill(1);
  await assert.rejects(
    story.session.produce({
      state,
      choice: 2,
      context: { index: 13, zone: "city", allowed: [0, 1, 2] },
    }),
  );
  b[13].options[2].requires[0].beat = 16;
  assert.throws(() => campaign(JSON.stringify(doc)), /prior choice/);
});

test("One expedition survives Awakening, The Signal, every chapter and each ending", async () => {
  const { initialHold } = await import("../src/hold.js");
  const { award } = await import("../src/progress.js");
  globalThis.THREADWATER_SOURCE = text;
  const story = campaign(text);
  for (let ending = 0; ending < 5; ending++) {
    let s = {
      ...initial(), seed: "Crossing-17", elapsed: 27,
      profile: character("Vale", "Pilot"), hold: initialHold(), journey: story.begin()
    };
    const reload = () => hydrate(JSON.stringify(s));
    s = reload();
    s.hold.grabbed = s.hold.rail = true;
    for (const [i, b] of story.data.beats.entries()) {
      if (i === 2) s.hold.power = true;
      if (i === 4) {
        s.hold.open = s.hold.complete = true;
        s = reload();
        assert.equal(b.zone, "scope");
        assert.equal(s.profile.xp, 150);
      }
      s.journey = (await story.act(s.journey, i === 27 ? ending : 0, b.zone)).state;
      if (i === 2) award(s.profile, "chapter/2", 150);
      if (i === 27) s.law = ending;
      const restored = reload();
      assert.deepEqual(restored, s);
      s = restored;
    }
    assert.equal(s.seed, "Crossing-17");
    assert.equal(s.profile.name, "Vale");
    assert.equal(s.law, ending);
  }
});

test("Earlier survey and Signal saves retain their original progress", async () => {
  globalThis.THREADWATER_SOURCE = text;
  const s = { ...initial(), elapsed: 175, profile: character("Vale") };
  assert.deepEqual(hydrate(JSON.stringify(s)), s);
  const story = campaign(text);
  s.journey = (await story.act(story.begin(), 0, "cabin")).state;
  assert.deepEqual(hydrate(JSON.stringify(s)), s);
});
