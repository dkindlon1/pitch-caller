// A4d: the fit notes' wording (Drew's seventh set, ruling 8), read note by note, both hands. The same rules run on a
// planted bad note, which must fail; v14/analytics/a4/plant_note.mjs also plants one into fit_notes.ts itself and shows
// this file failing, then passing again once it is taken out.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FIT_NOTES, CLOSING, fitNotes, fitVisible, type FitPitch } from "./fit_notes.ts";

const NUMBER_WORDS = /\b(zero|one|once|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|(twent|thirt|fort|fift|sixt|sevent|eight|ninet)(y|ies)|hundreds?|thousands?|dozens?|half|halves|quarters?|double|twice|triple|couple|percent|per cent|percentage|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|teens)\b/i;
const ACTIONS = "drop|drops|raise|raises|lower|lowers|come|comes|go|goes|going|move|moves|throw|throws|get|gets|stay|stays|try|tries|use|uses|switch|switches|change|changes|adjust|adjusts|lengthen|shorten|fix|work|hold|holds|spread|spreads|choke|chokes|take|takes|taking|have|has";
const BODY_PART = "(arm|slot|arm slot|angle|arm angle|release|release point|grip|hand|ball|wrist|fingers?)";
/** every way a note (or, with title: true, a note's title) can break ruling 8's wording rules; empty when it's fine.
 *  slotName is the note's own arm slot, which may appear by name (it is one of the four picks, not a number). */
export function wordingProblems(text: string, opts: { title?: boolean; slotName?: string } = {}): string[] {
  const out: string[] = [];
  const slot = opts.slotName ? opts.slotName.replace(/[-]/g, "[- ]") : null;
  // the slot's own name may appear only as that slot: before "arm slot" in a note, or opening its own title
  // curly apostrophes read as straight ones, so "won’t" and "it’ll" are caught like "won't" and "it'll"
  text = text.replace(/[\u2018\u2019]/g, "'");
  let t = text;
  if (slot) t = t.replace(new RegExp(`\\b${slot}(?= arm slot\\b)`, "gi"), "slotname").replace(opts.title ? new RegExp(`^${slot}\\b`, "i") : /$^/, "slotname");
  if (!opts.title) {
    if (!text.endsWith(" " + CLOSING) && text !== CLOSING) out.push("doesn't end with the closing line");
    if (text.split(CLOSING).length > 2) out.push("the closing line appears more than once");
  }
  const body = opts.title ? t : t.slice(0, t.length - CLOSING.length);
  if (/\d/.test(t)) out.push("has a digit");
  if (/%|percent/i.test(t)) out.push("has a percentage");
  if (NUMBER_WORDS.test(t)) out.push(`has a number word (${t.match(NUMBER_WORDS)![0]})`);
  if (/\b(mph|inches|inch|feet|foot|ft|rpm|degrees?)\b/i.test(t)) out.push("has a unit");
  const banned = body.match(/\b(would|will|should|must|won't|wouldn't|shouldn't|mustn't|has to|have to|ought to|going to|gonna)\b|\bneeds? to\b|'(ll|d)\b/i);
  if (banned) out.push(`uses "${banned[0]}"`);
  const absolute = body.match(/\b(always|guaranteed?|every time|for sure|certainly|definitely|surely)\b/i);
  if (absolute) out.push(`claims too much ("${absolute[0]}")`);
  if (!opts.title && !/\b(could|often|tends to)\b/i.test(body)) out.push('uses none of "could", "often", "tends to"');
  if (/\b(grip|grips|gripping|fingers?|seams?|knuckle\w*|pressure points?|spike|circle change|vulcan|palm ball|split-finger|splitter grip)\b/i.test(body)) out.push("talks about a grip");
  // advice, however it's hedged: a pitcher (he, you, a pitcher) doing an action, an action aimed at an arm, slot, angle,
  // release or grip, the slot-change phrases, and an order opening a sentence. "the lower release" (describing a slot) and
  // "a hitter could be looking" are not advice.
  const advice = [
    new RegExp(`\\b(he|you|a pitcher|the pitcher|pitchers|they)\\s+(could|might|may|can)\\s+(also\\s+)?(${ACTIONS})\\b`, "i"),
    new RegExp(`\\b(${ACTIONS})\\s+(the|a|an|his|your|their)\\s+(higher\\s+|lower\\s+)?${BODY_PART}\\b`, "i"),
    /\b(go|goes|going|come|comes|coming|get|gets|getting)\s+(more\s+|further\s+)?(over the top|to a (higher|lower|different) (arm )?slot)\b/i,
    /\b(arm )?slot (comes|goes|drops|moves|gets) (down|up|lower|higher)\b|\bdown a notch\b|\bhold the ball\b|\bspread (the ball|it) out\b/i,
    /\b(drops?|dropping) down\b|\b(come|comes|coming) (more |further )?over the top\b|\bfrom a (higher|lower|different) (arm )?slot\b|\bget(s|ting)? on top\b|\b(raise|raising|lower|lowering) (it|the arm)\b/i,
    new RegExp(`(^|[.;:!?]\\s+)(${ACTIONS}|throwing|dropping|raising|lowering)\\b`, "i"),
  ];
  // and, whatever the grammar (A4d review 5): any sentence that names his arm slot, arm angle, release point or grip and
  // also has a change word in any form (dropping, a change of, lowered, coming down…) is advice. A slot described as it
  // is ("the lower release", "the high release") is set aside first.
  const CHANGE = /\b(chang\w*|adjust\w*|shorter|longer|drop\w*|lower(ed|ing|s)?|rais\w*|mov\w*|switch\w*|shorten\w*|lengthen\w*|tweak\w*|alter\w*|fix\w*|modif\w*|differen\w*|higher|new)\b|\b(come|comes|coming|go|goes|going|get|gets|getting)\s+(down|up|over|on top|higher|lower)\b|\b(down|up) a (notch|bit|touch)\b/i;
  const SLOTWORD = /\b(arm slot|slot|arm angle|angle|arm action|delivery|mechanics|release point|grip|grips)\b/i;
  const sentences = body.replace(/\b(the|a) (lower|higher|high|low) release\b/gi, "the release").split(/(?<=[.;:!?])\s+/);
  if (advice.some((r) => r.test(body)) || sentences.some((x) => SLOTWORD.test(x) && CHANGE.test(x))) out.push("gives arm-slot or grip advice");
  if (/\b(try|start|stop|throw it|use it more|use it less|go to|lean on|ditch|drop the|tell him to|tells him to|have him|has him|get him to|make him|best thrown|is best)\b/i.test(body)) out.push("tells him what to do");
  return out;
}


test("every note passes the wording rules, both hands, and so does every title", () => {
  for (const n of FIT_NOTES) {
    for (const h of ["R", "L"] as const) assert.deepEqual(wordingProblems(n.text[h], { slotName: n.slot }), [], `${n.id} (${h}): ${n.text[h]}`);
    assert.deepEqual(wordingProblems(n.title, { title: true, slotName: n.slot }), [], `${n.id} title: ${n.title}`);
  }
});

test("a planted bad note fails the same rules", () => {
  const bad = [
    "This sweeper will get 3 more strikeouts. General baseball rule of thumb, not from your data.",
    "He should drop his arm slot for the slider; it often helps. General baseball rule of thumb, not from your data.",
    "A curve often pairs with a riding fastball. Change his grip to a spike grip.",
    "A sweeper tends to work about half the time. General baseball rule of thumb, not from your data.",
    "A running fastball needs to set up the sweeper, often. General baseball rule of thumb, not from your data.",
    // advice dressed in hedges (review 1 of A4d), and a number hiding in a slot name or a contraction
    "A slider could break more if he drops down to a lower slot. General baseball rule of thumb, not from your data.",
    "A pitcher could raise the arm angle to help a curve break from top to bottom. General baseball rule of thumb, not from your data.",
    "He could come more over the top for a sharper curve. General baseball rule of thumb, not from your data.",
    "Throwing from a lower slot could help a slider sweep. General baseball rule of thumb, not from your data.",
    "A slider often works three-quarters of the time. General baseball rule of thumb, not from your data.",
    "A sweeper often works, and it'd always get swings. General baseball rule of thumb, not from your data.",
    // review 3 of A4d: velocity in a coach's words, ordinals, "go" for a slot change, grip advice with no grip word
    "A riding fastball in the high eighties often stays up. General baseball rule of thumb, not from your data.",
    "A slider tends to work in the fourth or fifth inning. General baseball rule of thumb, not from your data.",
    "A couple of sweepers could often set up the fastball. General baseball rule of thumb, not from your data.",
    "A lefty could go over the top for a sharper curve. General baseball rule of thumb, not from your data.",
    "Going to a lower slot could help a slider sweep. General baseball rule of thumb, not from your data.",
    "A slider could sweep more if his arm slot comes down. General baseball rule of thumb, not from your data.",
    "He could hold the ball deeper in his hand for a slower curve. General baseball rule of thumb, not from your data.",
    "A sweeper often pairs with a fastball, and it won’t miss. General baseball rule of thumb, not from your data.",
    "A sweeper is going to pair with a fastball, often. General baseball rule of thumb, not from your data.",
    // review 5 of A4d: advice in -ing and noun forms, in the same "a coach could talk about" voice the notes use
    "A coach could talk about dropping his arm slot for the slider. General baseball rule of thumb, not from your data.",
    "A coach could talk about a change of arm slot for a slider. General baseball rule of thumb, not from your data.",
    "A coach could talk about switching to a lower slot. General baseball rule of thumb, not from your data.",
    "A curve often breaks better with his slot raised. General baseball rule of thumb, not from your data.",
    "A coach could talk about a spike curve instead. General baseball rule of thumb, not from your data.",
    "A coach could tell him to throw the curve more. General baseball rule of thumb, not from your data.",
    "A curve often pairs well with a fastball thrown with a shorter arm action. General baseball rule of thumb, not from your data.",
  ];
  for (const t of bad) assert.ok(wordingProblems(t, { slotName: "low three-quarters" }).length > 0, `should fail: ${t}`);
  for (const t of ["Fastball should ride 3 inches more", "Drop down for the slider", "Fastball in the nineties", "Go over the top"]) assert.ok(wordingProblems(t, { title: true }).length > 0, `title should fail: ${t}`);
  assert.deepEqual(wordingProblems(bad[0]).sort(), ['has a digit', 'uses "will"', 'uses none of "could", "often", "tends to"'].sort());
});

test("each side points the right way: arm side runs in on a same-handed hitter, glove side breaks away", () => {
  const n = Object.fromEntries(FIT_NOTES.map((x) => [x.id, x]));
  for (const h of ["R", "L"] as const) {
    assert.match(n.run_fb_sweeper.text[h], /fastball tends to run in on a same-handed hitter and the sweeper tends to sweep away from him/);
    assert.match(n.low_34_slider.text[h], /slider break across the zone, away from a same-handed hitter/);
  }
  for (const id of ["ride_fb_12_6", "over_top_curve"]) assert.doesNotMatch(n[id].text.R, /handed/, `${id} names no hitter's side`);
});

test("only the pairings Drew named; one text for both hands (A4f, eighth set, ruling 4)", () => {
  assert.deepEqual(FIT_NOTES.map((n) => n.id), ["run_fb_sweeper", "ride_fb_12_6", "over_top_curve", "low_34_slider"]);
  for (const n of FIT_NOTES) {
    // ruling 4: "a same-handed hitter", never a named hand, so the text is right for a lefty and a righty alike
    assert.equal(n.text.L, n.text.R, n.id);
    assert.doesNotMatch(n.text.R, /right-handed|left-handed|righty|lefty/i, `${n.id} names no hand`);
  }
});

const P = (kind: string, card: string | null, logged = false): FitPitch => ({ kind, card, logged, said: card !== null });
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
  assert.match(fitNotes([P("SL", null, true)], "low three-quarters", "L")[0].text, /same-handed hitter/);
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
