// A4f (Drew's eighth set, ruling 2): the words follow who set the pick. Every case, plus the measured-wins and
// developing rules the labels sit on.
import { test } from "node:test";
import assert from "node:assert/strict";
import { saidLabel, clearLabel, pitchShape, type ShapeRow } from "./perceived.ts";

test("ruling 2: the label follows who set the pick and whose screen it is", () => {
  assert.equal(saidLabel(true, "player"), "You said", "his own pick, on his screen");
  assert.equal(saidLabel(false, "player"), "He said", "his own pick, on a coach's screen");
  assert.equal(saidLabel(true, "coach"), "Your coach said", "a coach's pick, on his screen");
  assert.equal(saidLabel(false, "coach"), "Coach set", "a coach's pick, on a coach's screen");
  // a parent signed in on his account is that account (asPlayer is true for it), so there is no separate case here; the
  // browser test (perceived_interact.mjs section 6c) checks it on screen
  for (const t of [saidLabel(true, "coach"), saidLabel(false, "coach"), saidLabel(true, "player"), saidLabel(false, "player")])
    assert.doesNotMatch(t, /set by/, "the old \"(set by a coach)\" form is gone");
});

test("merge pass (ninth set, ruling 2): the clear button follows who set the pick, as the label does", () => {
  assert.equal(clearLabel(true, "player"), "Clear your pick", "his own pick, on his screen");
  assert.equal(clearLabel(false, "player"), "Clear his pick", "his own pick, on a coach's screen");
  assert.equal(clearLabel(true, "coach"), "Clear your coach’s pick", "a coach's pick, on his screen");
  assert.equal(clearLabel(false, "coach"), "Clear the coach’s pick", "a coach's pick, on a coach's screen");
  // the button names the same person the chip beside it does
  for (const me of [true, false]) {
    assert.equal(/coach/i.test(clearLabel(me, "coach")), /coach/i.test(saidLabel(me, "coach")));
    assert.equal(/coach/i.test(clearLabel(me, "player")), false);
  }
});

const row = (card: string, set_as: "player" | "coach"): ShapeRow => ({ pitch_id: "p1", card, how_much: null, set_as, updated_at: "" });
test("who set it travels with the pick, in both states (said and measured)", () => {
  const s = pitchShape({ id: "p1", kind: "SL" }, [row("SL sweeper", "coach")], 0);
  assert.equal(s.state, "said"); assert.equal(s.state === "said" && s.by, "coach");
  const b = pitchShape({ id: "p1", kind: "SL" }, [row("SL sweeper", "player")], 3);
  assert.equal(b.state, "both"); assert.equal(b.state === "both" && b.by, "player");
});
