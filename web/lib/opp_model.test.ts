// V1.4 app hookup, job H2 (Drew, Dec 11, decision 4): Eye joins power, contact and speed in the opponent ratings, the
// same 1-3 + Unknown style; the cleaner keeps it and refuses anything else.
import { test } from "node:test";
import assert from "node:assert/strict";
import { RATING_KEYS, RATING_LABEL, RATING_WORDS, cleanHitterScouting, ratingText } from "./opp_model.ts";

test("eye is a rating like the others", () => {
  assert.deepEqual(RATING_KEYS, ["power", "contact", "speed", "eye"]);
  assert.equal(RATING_LABEL.eye, "Eye");
  assert.equal(RATING_WORDS.eye.length, 3);
});

test("the cleaner keeps eye 1, 2, 3 or unknown and drops anything else", () => {
  for (const [v, want] of [[1, 1], ["3", 3], [2, 2], ["unknown", "unknown"]] as const)
    assert.deepEqual(cleanHitterScouting({ ratings: { eye: v } }).ratings, { eye: want });
  for (const v of [0, 4, "5", "x", null, 2.5]) assert.equal(cleanHitterScouting({ ratings: { eye: v } }).ratings, undefined);
  assert.deepEqual(cleanHitterScouting({ ratings: { power: 3, contact: 1, eye: 3, speed: "unknown" } }).ratings, { power: 3, contact: 1, speed: "unknown", eye: 3 });
  assert.equal(ratingText(undefined), "Unknown");
});
