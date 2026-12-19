// A4d: the fit notes' wording (Drew's seventh set, ruling 8), read note by note, both hands. The same rules run on a
// planted bad note, which must fail; v14/analytics/a4/plant_note.mjs also plants one into fit_notes.ts itself and shows
// this file failing, then passing again once it is taken out.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FIT_NOTES, CLOSING, fitNotes, fitVisible, type FitPitch } from "./fit_notes.ts";

const NUMBER_WORDS = /\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|half|halves|double|twice|triple|percent|percentage|dozen|first|second|third)\b/i;
/** every way a note can break ruling 8's wording rules; empty when it's fine */
export function wordingProblems(text: string): string[] {
  const out: string[] = [];
  // the arm slot's own name is the only place a number word may appear (it is one of the four picks, not a number)
  const t = text.replace(/\blow three-quarters\b|\bthree-quarters\b/gi, "slotname");
  if (!text.endsWith(" " + CLOSING) && text !== CLOSING) out.push("doesn't end with the closing line");
  if (text.split(CLOSING).length > 2) out.push("the closing line appears more than once");
  const body = text.slice(0, text.length - CLOSING.length);
  if (/\d/.test(t)) out.push("has a digit");
  if (/%|percent/i.test(t)) out.push("has a percentage");
  if (NUMBER_WORDS.test(t)) out.push(`has a number word (${t.match(NUMBER_WORDS)![0]})`);
  if (/\b(from|between)\b[^.]*\b(to|and)\b[^.]*\b(mph|inches|feet|rpm)\b|\b(mph|inches|inch|feet|ft|rpm|degrees?)\b/i.test(t)) out.push("has a unit or a range");
  const banned = body.match(/\b(would|will|should|must|won't|wouldn't|shouldn't|mustn't|has to|have to|ought to)\b|\bneeds? to\b|'ll\b/i);
  if (banned) out.push(`uses "${banned[0]}"`);
  if (!/\b(could|often|tends to)\b/i.test(body)) out.push('uses none of "could", "often", "tends to"');
  if (/\b(grip|grips|gripping|fingers?|seams?|knuckle|pressure points?)\b/i.test(body)) out.push("talks about a grip");
  // advice is a verb aimed at his (or your) arm, slot, release or grip, or an order opening a sentence; "the lower
  // release" (describing an over-the-top or low slot) is not advice
  if (/\b(change|changing|adjust|raise|lower|drop|move|try|switch|work on|fix|lengthen|shorten)\s+(his|your)\s+(arm|slot|arm slot|release|angle|grip)\b/i.test(body)
    || /(^|[.;:!?]\s+)(change|adjust|raise|lower|drop|move|switch|fix|lengthen|shorten)\b/i.test(body)) out.push("gives arm-slot or grip advice");
  if (/\b(try|start|stop|throw it|use it more|use it less|go to|lean on|ditch|drop the)\b/i.test(body)) out.push("tells him what to do");
  return out;
}

const ALL = FIT_NOTES.flatMap((n) => (["R", "L"] as const).map((h) => ({ id: `${n.id} (${h})`, text: n.text[h] })));

test("every note passes the wording rules, both hands", () => {
  for (const n of ALL) assert.deepEqual(wordingProblems(n.text), [], `${n.id}: ${n.text}`);
});

test("a planted bad note fails the same rules", () => {
  const bad = [
    "This sweeper will get 3 more strikeouts. General baseball rule of thumb, not from your data.",
    "He should drop his arm slot for the slider; it often helps. General baseball rule of thumb, not from your data.",
    "A curve often pairs with a riding fastball. Change his grip to a spike grip.",
    "A sweeper tends to work about half the time. General baseball rule of thumb, not from your data.",
    "A running fastball needs to set up the sweeper, often. General baseball rule of thumb, not from your data.",
  ];
  for (const t of bad) assert.ok(wordingProblems(t).length > 0, `should fail: ${t}`);
  assert.deepEqual(wordingProblems(bad[0]).sort(), ['has a digit', 'uses "will"', 'uses none of "could", "often", "tends to"'].sort());
});

test("only the pairings Drew named, and their lefty mirrors", () => {
  assert.deepEqual(FIT_NOTES.map((n) => n.id), ["run_fb_sweeper", "ride_fb_12_6", "over_top_curve", "low_34_slider"]);
  for (const n of FIT_NOTES) {
    // the lefty text is the righty text with the hitter's hand swapped, nothing else
    assert.equal(n.text.L, n.text.R.replace(/right-handed/g, "left-handed"), n.id);
  }
});

const P = (kind: string, card: string | null, logged = false): FitPitch => ({ kind, card, logged });
test("a note shows only when he has every pitch it names, and for a slot note that arm slot", () => {
  const ids = (ps: FitPitch[], slot: string | null, hand = "R") => fitNotes(ps, slot, hand).map((n) => n.id);
  assert.deepEqual(ids([P("FB", "FB runs"), P("SL", "SL sweeper")], null), ["run_fb_sweeper"]);
  assert.deepEqual(ids([P("SI", "SI run"), P("SL", "SL sweeper")], null), ["run_fb_sweeper"]);
  assert.deepEqual(ids([P("FB", "FB runs"), P("SL", null, true)], null), [], "a logged slider has no shape: no sweeper note");
  assert.deepEqual(ids([P("FB", "FB rides"), P("CB", "CB 12-6")], null), ["ride_fb_12_6"]);
  assert.deepEqual(ids([P("CB", null, true)], "over the top"), ["over_top_curve"], "a logged curve counts for a slot note");
  assert.deepEqual(ids([P("CB", "CB slow")], "over the top"), ["over_top_curve"], "so does a curve he described");
  assert.deepEqual(ids([P("CB", null, false)], "over the top"), [], "a curve in his arsenal with nothing logged or said doesn't");
  assert.deepEqual(ids([P("CB", null, true)], null), [], "no arm slot, no slot note");
  assert.deepEqual(ids([P("CB", null, true)], "sidearm"), []);
  assert.deepEqual(ids([P("SL", null, true)], "low three-quarters", "L"), ["low_34_slider"]);
  assert.match(fitNotes([P("SL", null, true)], "low three-quarters", "L")[0].text, /left-handed hitter/);
  assert.deepEqual(ids([], "over the top"), []);
});

test("who sees them (ruling 9): coaches always, him and his parent only with the switch on, HS and travel only", () => {
  for (const level of ["hs", "travel"]) {
    assert.equal(fitVisible(level, false, false, true), true, `${level} coach, switch off`);
    assert.equal(fitVisible(level, true, false, true), false, `${level} player, switch off`);
    assert.equal(fitVisible(level, true, true, true), true, `${level} player, switch on`);
    assert.equal(fitVisible(level, false, true, false), false, `${level}, team not active`);
  }
  for (const level of ["college", "pro", null, undefined, ""]) assert.equal(fitVisible(level, false, true, true), false, `level ${level}`);
});
