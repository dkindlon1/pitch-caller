import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { cleanGrade10, coachBoxes, confirmed14, playerBoxes, suggest14, v14Level } from "./grades14.ts";
import { newPitch } from "./docs.ts";

const require = createRequire(import.meta.url);
const G = require("../../app/v14_game.js"), D14 = require("../../app/v14_data.js");
const ODD = ["", null, undefined, 0, 1, 2, 2.5, 3, 4, 5, 5.4, 6, 11, -1, "3", "x", 7.6, 10, 10.4];

test("the same rules as the iPad: suggestion, clean grade, confirmed, levels", () => {
  for (const grade of ODD) for (const command of ODD) {
    const d = { grade, command } as never;
    assert.deepEqual(suggest14(d), G.prefill(d), `suggestion for stuff ${grade}, command ${command}`);
  }
  for (const v of ODD) assert.equal(cleanGrade10(v), D14.cleanGrade(v), `clean grade ${v}`);
  for (const s of ODD) for (const ok of [true, false, undefined, "true"]) {
    const d = { strike_grade: s, strike_confirmed: ok } as never;
    assert.equal(confirmed14(d), G.confirmed(d), `confirmed for ${s} / ${ok}`);
  }
  assert.deepEqual(["hs", "travel", "college_d3", "college_d1", "pro", null, ""].map(v14Level), [true, true, false, false, false, false, false]);
  assert.deepEqual(["hs", "travel"].map((l) => G.isOn(l)), [true, true]);
});

test("a coach ticks Confirmed: blank boxes take the suggestion, as the iPad's Confirm does", () => {
  const d = { ...newPitch("Slider"), grade: 4, command: 2 };
  const ipad = G.confirm({ ...d });
  assert.deepEqual(coachBoxes(d, { strike: "", confidence: "", ok: true }),
    { strike_grade: ipad.strike_grade, confidence_grade: ipad.confidence_grade, strike_confirmed: true });
  assert.deepEqual(coachBoxes(d, { strike: "", confidence: "", ok: true }), { strike_grade: 4, confidence_grade: 8, strike_confirmed: true });
  // his own numbers win over the suggestion
  assert.deepEqual(coachBoxes(d, { strike: "7", confidence: "", ok: true }), { strike_grade: 7, confidence_grade: 8, strike_confirmed: true });
});

test("a coach types his own strike grade: confirmed by typing it, as on the iPad", () => {
  const d = { ...newPitch("Slider"), grade: 3, command: 3 };
  const ipad = { ...d }; G.setGrade(ipad, "strike_grade", "6");
  assert.equal(ipad.strike_confirmed, true);
  assert.deepEqual(coachBoxes(d, { strike: "6", confidence: "", ok: false }), { strike_grade: 6, confidence_grade: "", strike_confirmed: true });
  // confidence alone doesn't confirm anything
  assert.deepEqual(coachBoxes(d, { strike: "", confidence: "9", ok: false }), { strike_grade: "", confidence_grade: 9, strike_confirmed: false });
});

test("a coach leaves a confirmed pitch alone, unticks it, or clears it", () => {
  const d = { ...newPitch("Changeup"), strike_grade: 5, confidence_grade: 7, strike_confirmed: true };
  assert.deepEqual(coachBoxes(d, { strike: "5", confidence: "7", ok: true }), { strike_grade: 5, confidence_grade: 7, strike_confirmed: true });
  assert.deepEqual(coachBoxes(d, { strike: "5", confidence: "7", ok: false }), { strike_grade: 5, confidence_grade: 7, strike_confirmed: false }, "unticked: not confirmed");
  assert.deepEqual(coachBoxes(d, { strike: "", confidence: "", ok: false }), { strike_grade: "", confidence_grade: "", strike_confirmed: false }, "cleared");
});

test("a player's number not yet confirmed stays unconfirmed until the coach ticks it or types another", () => {
  const d = { ...newPitch("Changeup"), strike_grade: 8, strike_confirmed: false };
  assert.equal(coachBoxes(d, { strike: "8", confidence: "", ok: false }).strike_confirmed, false);
  assert.equal(coachBoxes(d, { strike: "8", confidence: "", ok: true }).strike_confirmed, true);
  assert.equal(coachBoxes(d, { strike: "7", confidence: "", ok: false }).strike_confirmed, true);
});

test("out of range or junk keeps what was there; blank clears", () => {
  const d = { ...newPitch("Curveball"), strike_grade: 5, confidence_grade: 4, strike_confirmed: true };
  assert.deepEqual(coachBoxes(d, { strike: "12", confidence: "abc", ok: true }), { strike_grade: 5, confidence_grade: 4, strike_confirmed: true });
  assert.deepEqual(playerBoxes(d, { strike: "0", confidence: "-3" }), { strike_grade: 5, confidence_grade: 4, strike_confirmed: true });
  assert.deepEqual(coachBoxes(d, { strike: "6.6", confidence: " ", ok: false }), { strike_grade: 7, confidence_grade: "", strike_confirmed: true });
});

test("a player changes his numbers: a changed strike grade waits for the coach, an unchanged one keeps its confirmation", () => {
  const d = { ...newPitch("Four-seam"), strike_grade: 6, confidence_grade: 6, strike_confirmed: true };
  assert.deepEqual(playerBoxes(d, { strike: "6", confidence: "9" }), { strike_grade: 6, confidence_grade: 9, strike_confirmed: true });
  assert.deepEqual(playerBoxes(d, { strike: "8", confidence: "6" }), { strike_grade: 8, confidence_grade: 6, strike_confirmed: false });
  assert.deepEqual(playerBoxes(d, { strike: "", confidence: "6" }), { strike_grade: "", confidence_grade: 6, strike_confirmed: false });
  const blank = newPitch("Four-seam");
  assert.deepEqual(playerBoxes(blank, { strike: "7", confidence: "" }), { strike_grade: 7, confidence_grade: "", strike_confirmed: false });
});

test("what the portal saves is what the iPad reads: a game starts only once every pitch in use is confirmed", () => {
  const p = { name: "Ace", pitches: [{ ...newPitch("Four-seam"), command: 4 }, { ...newPitch("Slider"), command: 2 }, { ...newPitch("Changeup"), active: false }] };
  const save = (pitches: typeof p.pitches, f: (d: (typeof p.pitches)[0]) => object) => pitches.map((d) => ({ ...d, ...f(d) }));
  // the player sets numbers: the iPad still holds the game
  let docs = save(p.pitches, (d) => playerBoxes(d, { strike: "7", confidence: "5" }));
  const pull = (pitches: object[]) => JSON.parse(JSON.stringify({ ...p, pitches }));   // through the server and back, as JSON
  assert.ok(D14.missingGrades(pull(docs)).length === 2, "player's numbers wait for the coach");
  assert.deepEqual(docs.map((d) => D14.pitchGrades(d)), docs.map(() => ({ strike_grade: 7, confidence_grade: 5, strike_confirmed: false })));
  // the coach ticks Confirmed on the two in use
  docs = save(docs, (d) => (d.active === false ? {} : coachBoxes(d, { strike: String(d.strike_grade), confidence: String(d.confidence_grade), ok: true })));
  assert.deepEqual(D14.missingGrades(pull(docs)), [], "every pitch in use confirmed: the iPad lets the game start");
  assert.ok(pull(docs).pitches.slice(0, 2).every((d: object) => G.confirmed(d)));
});
