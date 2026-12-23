import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { learnedId, learnedOf } from "./learned.ts";
const require = createRequire(import.meta.url);

test("reads the values out of the record the game app writes, and nothing else", () => {
  const doc = { id: "v2:a", pitcherId: "a", at: 1, served: { learner: "2.0", games: ["g"], pitches: { f: { grade: 3.1, coach: 3 } } },
    profile: { at: 9, games: [{ id: "g" }], pitches: { f: { n: 12, nLoc: 4, games: 1, entered: { grade: 3, command: 3 }, talent: { grade: 3.2, command: 2.9 }, strike_rate: 0.6, sd: {}, evidence: { hitters: ["h"] } } } } };
  assert.deepEqual(learnedOf(doc), { at: 9, learner: "2.0", pitches: { f: { n: 12, games: 1, entered: { grade: 3, command: 3 }, talent: { grade: 3.2, command: 2.9 }, strike_rate: 0.6 } } });
  assert.equal(learnedOf(null), null);
  assert.equal(learnedOf({ id: "p:a", pitches: {} }), null);
});

test("the record id is the one the game app uses", () => {
  const src = require("node:fs").readFileSync(new URL("../../app/roster.js", import.meta.url), "utf8");
  assert.match(src, /const m = \{ id: "v2:" \+ pid, pitcherId: pid, profile: r\.profile, served: r\.served/);
  assert.equal(learnedId("x"), "v2:x");
});
