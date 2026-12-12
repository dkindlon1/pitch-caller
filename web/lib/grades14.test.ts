import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { box14, cleanGrade10, coachBoxes, confirmed14, formBoxes, idOk, playerBoxes, rowOf, shown14, suggest14, v14Level } from "./grades14.ts";
import { newPitch, type Pitch } from "./docs.ts";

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

test("saving a confirmed pitch again fills nothing: a blank confidence stays blank, and boxes can be cleared (review 1)", () => {
  const d = { ...newPitch("Slider"), grade: 4, command: 3, strike_grade: 7, confidence_grade: "" as const, strike_confirmed: true };
  assert.deepEqual(coachBoxes(d, { strike: "7", confidence: "", ok: true }), { strike_grade: 7, confidence_grade: "", strike_confirmed: true }, "a save for something else");
  assert.deepEqual(coachBoxes({ ...d, confidence_grade: 5 }, { strike: "7", confidence: "", ok: true }), { strike_grade: 7, confidence_grade: "", strike_confirmed: true }, "confidence cleared");
  assert.deepEqual(coachBoxes(d, { strike: "", confidence: "", ok: true }), { strike_grade: "", confidence_grade: "", strike_confirmed: false }, "strike cleared: nothing to confirm");
  // the iPad agrees: typing a strike grade confirms it and leaves confidence blank; only Confirm fills it
  const ip = { ...newPitch("Slider"), grade: 4, command: 3 };
  G.setGrade(ip, "strike_grade", 7);
  assert.equal(ip.confidence_grade, "");
  assert.deepEqual(coachBoxes(ip, { strike: "7", confidence: "", ok: true }), { strike_grade: 7, confidence_grade: "", strike_confirmed: true });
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

// review 2: boxes by pitch id, and a form opened before someone else's save leaves that pitch's numbers alone
const form = (o: Record<string, string>) => { const m = new Map(Object.entries(o)); return { has: (k: string) => m.has(k), get: (k: string) => m.get(k) ?? null }; };
const row = (d: Pitch, strike: string, confidence: string, ok: boolean, shownFrom: Pitch = d) => {
  const k = box14(d.id);
  return { [k.shown]: shown14(shownFrom), [k.strike]: strike, [k.confidence]: confidence, ...(ok ? { [k.ok]: "on" } : {}) };
};
test("a pitch removed on the iPad while the page was open: the other pitch's boxes still go to the other pitch", () => {
  const A = { ...newPitch("Fastball"), id: "pA", strike_grade: 5 as const, strike_confirmed: true };
  const B = { ...newPitch("Slider"), id: "pB", strike_grade: 8 as const, strike_confirmed: false };
  const f = form({ ...row(A, "5", "", true), ...row(B, "8", "", false) });
  // the iPad removed A: the stored list is now [B]; B is read by its own id, not by row 0
  const out = formBoxes(f, B, B, "coach");
  assert.equal(out.stale, false);
  assert.deepEqual([out.pitch.strike_grade, out.pitch.strike_confirmed], [8, false], "B keeps the player's 8, unconfirmed");
  assert.deepEqual(D14.missingGrades({ pitches: [out.pitch] }), ["Slider"]);
});
test("a form opened before someone else saved that pitch keeps the newer numbers and says so", () => {
  const before = { ...newPitch("Slider"), id: "pB", strike_grade: 7 as const, strike_confirmed: true };
  const now = { ...before, strike_grade: 9 as const, strike_confirmed: false };   // the player changed it since
  const coach = formBoxes(form(row(now, "7", "", true, before)), now, now, "coach");
  assert.equal(coach.stale, true);
  assert.deepEqual([coach.pitch.strike_grade, coach.pitch.strike_confirmed], [9, false], "the coach's old 7 doesn't come back, and nothing is confirmed");
  const blankBefore = { ...before, strike_grade: "" as const, strike_confirmed: false };
  assert.equal(formBoxes(form(row(now, "", "", false, blankBefore)), now, now, "coach").pitch.strike_grade, 9, "a blank box shown before doesn't clear the player's 9");
  const coachNow = { ...before, strike_grade: 5 as const };   // the coach set 5 after the player opened his page
  const pl = formBoxes(form(row(coachNow, "7", "", false, before)), coachNow, coachNow, "player");
  assert.deepEqual([pl.stale, pl.pitch.strike_grade, pl.pitch.strike_confirmed], [true, 5, true], "the player's old 7 doesn't undo the coach's confirmed 5");
  // and when nothing changed in between, the form is used
  const fresh = formBoxes(form(row(now, "9", "", true)), now, now, "coach");
  assert.deepEqual([fresh.stale, fresh.pitch.strike_grade, fresh.pitch.strike_confirmed], [false, 9, true]);
});
test("no boxes for a pitch (another level, or a pitch added after the page opened): the pitch is left as it is", () => {
  const d = { ...newPitch("Changeup"), id: "pC", strike_grade: 6 as const, strike_confirmed: true };
  assert.deepEqual(formBoxes(form({}), d, d, "coach"), { pitch: d, stale: false });
});

test("every row is matched to its pitch by id: a removed or added pitch never takes another row (review 3)", () => {
  const f = form({ rows14: "id", pid_0: "pA", name_0: "Heater", pid_1: "pB", name_1: "Sweeper" });
  const at = rowOf(f);
  assert.equal(at("pB", 0), 1, "the iPad removed pA: pB, now first, still reads row 1");
  assert.equal(at("pA", 0), 0);
  assert.equal(at("pNew", 2), undefined, "a pitch added since the page opened has no row: saved as it is");
  assert.equal(rowOf(form({ name_0: "x" }))("pZ", 3), 3, "a page from before this build (no ids) keeps matching by row");
  assert.equal(rowOf(form({ rows14: "id" }))("pNew", 0), undefined, "a page opened with no pitches: pitches added since keep everything (review 6)");
});

test("a pitch with no id, or a second pitch with the same id, has no row of its own (review 4)", () => {
  const ps = [{ id: "pA" }, {}, { id: "pA" }, { id: "pB" }];
  assert.deepEqual(ps.map((_, j) => idOk(ps, j)), [false, false, false, true], "every copy of a shared id is locked, the first too (review 6)");
  assert.equal(idOk([{ id: "pA" }], 0), true, "once the other copy is gone, the id is its own again, and its locked row matches nothing");
  assert.equal(rowOf(form({ rows14: "id", pid_0: "", pid_1: "", pid_2: "pB" }))("pA", 0), undefined, "a locked row (empty id) never matches");
});
