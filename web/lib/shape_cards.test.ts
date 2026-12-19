// A4b: the perceived shape cards (Drew's seventh set, rulings 2, 4 and 5). The second, separate check of every card
// against the frozen bundle's own tag list is v14/analytics/a4/check_cards.mjs (it reads the bundle and the engine text).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { CARDS, cardsFor, sideWords, SLOTS4, HOW_MUCH, wordsOnly } from "./shape_cards.ts";
import { pitchShape, slotView, type ShapeRow } from "./perceived.ts";

const ROOT = join(import.meta.dirname, "../..");
const sql = readFileSync(join(ROOT, "supabase/migrations/20261219000000_perceived_shape.sql"), "utf8");

test("the database's card list is the same as the portal's, card for card", () => {
  const body = sql.slice(sql.indexOf("create function private.pc_shape_cards()"), sql.indexOf(") as c(card, kind, tag, side)"));
  const rows = [...body.matchAll(/\('([^']+)', '([A-Z]{2})', (null|'[^']*'), '(arm|glove|none)'\)/g)].map((m) => ({ id: m[1], kind: m[2], tag: m[3] === "null" ? null : m[3].slice(1, -1), side: m[4] }));
  assert.deepEqual(rows, CARDS.map((c) => ({ id: c.id, kind: c.kind, tag: c.tag, side: c.side })));
  assert.equal(rows.length, 24);
});

test("the four arm slots and the three how-much words are the database's", () => {
  for (const s of SLOTS4) assert.ok(sql.includes(`'${s}'`), s);
  assert.ok(sql.includes("slot in ('over the top', 'three-quarters', 'low three-quarters', 'sidearm')"));
  assert.ok(sql.includes("how_much in ('a little', 'normal', 'a lot')") && HOW_MUCH.join() === "a little,normal,a lot");
});

test("every card belongs to one kind; ids are unique; exactly two are words only (fastball sinking, curve slurve)", () => {
  assert.equal(new Set(CARDS.map((c) => c.id)).size, CARDS.length);
  assert.deepEqual(CARDS.filter(wordsOnly).map((c) => c.id), ["FB words:sinking", "CB words:slurve"]);
  for (const k of ["FB", "SI", "FC", "SL", "CB", "CH"]) assert.ok(cardsFor(k).length >= 3, k);
  assert.deepEqual(cardsFor("XX"), []);
  // words only: no card's words carry a number other than the 12-6 name itself
  for (const c of CARDS) assert.ok(!/\d/.test(c.help), c.id);
});

test("ruling 4: stored as arm side or glove side, never left or right; a lefty's sweeper mirrors a righty's", () => {
  for (const c of CARDS) { assert.ok(["arm", "glove", "none"].includes(c.side), c.id); assert.ok(!/\b(left|right)\b/i.test(c.help + c.word), c.id); }
  const sw = CARDS.find((c) => c.id === "SL sweeper")!;
  // the same row value for both hands: a card is a card, whoever throws it
  const row = (hand: "L" | "R"): ShapeRow => ({ pitch_id: "p1", card: sw.id, how_much: null, set_as: "player", updated_at: hand });
  const r = pitchShape({ id: "p1", kind: "SL" }, [row("R")], 0), l = pitchShape({ id: "p1", kind: "SL" }, [row("L")], 0);
  assert.ok(r.state === "said" && l.state === "said" && r.card.side === "glove" && l.card.side === "glove");
  // the words drawn for a hitter are the mirror: away from a right-handed hitter for a righty, a left-handed one for a lefty
  assert.equal(sideWords("glove", "R"), "toward his glove side (away from a right-handed hitter)");
  assert.equal(sideWords("glove", "L"), "toward his glove side (away from a left-handed hitter)");
  assert.equal(sideWords("arm", "R"), "toward his arm side (in on a right-handed hitter)");
  assert.equal(sideWords("arm", "L"), "toward his arm side (in on a left-handed hitter)");
  assert.equal(sideWords("none", "L"), sideWords("none", "R"));
  // on his own screen (A4e review 1)
  assert.equal(sideWords("glove", "L", true), "toward your glove side (away from a left-handed hitter)");
  assert.equal(sideWords("arm", "R", true), "toward your arm side (in on a right-handed hitter)");
  // and the running fastball (arm side) and the sweeper (glove side) break opposite ways for both hands
  const run = CARDS.find((c) => c.id === "FB runs")!;
  for (const h of ["L", "R"]) assert.notEqual(sideWords(run.side, h), sideWords(sw.side, h));
});

test("ruling 5: measured wins: with an upload of that pitch the card is only what he said, never mixed in", () => {
  const rows: ShapeRow[] = [{ pitch_id: "p1", card: "SL sweeper", how_much: "a lot", set_as: "coach", updated_at: "" }];
  assert.deepEqual(pitchShape({ id: "p1", kind: "SL" }, rows, 0), { state: "said", card: CARDS.find((c) => c.id === "SL sweeper"), how: "a lot", by: "coach" });
  const both = pitchShape({ id: "p1", kind: "SL" }, rows, 3);
  assert.equal(both.state, "both");
  assert.deepEqual(pitchShape({ id: "p2", kind: "SL" }, rows, 3), { state: "measured" });
  assert.deepEqual(pitchShape({ id: "p2", kind: "SL" }, rows, 0), { state: "none", stale: null });
  // a card picked when the pitch was another kind isn't his shape now
  const stale = pitchShape({ id: "p1", kind: "CB" }, rows, 0);
  assert.ok(stale.state === "none" && stale.stale?.id === "SL sweeper");
  assert.deepEqual(pitchShape({ id: "p1", kind: "CB" }, rows, 2), { state: "measured" });
  // an unknown how-much is dropped, the card kept
  const odd = pitchShape({ id: "p1", kind: "SL" }, [{ ...rows[0], how_much: "huge" }], 0);
  assert.ok(odd.state === "said" && odd.how === null);
});

test("ruling 3: a measured release height supersedes the arm slot pick", () => {
  const row = { slot: "three-quarters", set_as: "player" as const, updated_at: "" };
  assert.deepEqual(slotView(row, []), { pick: "three-quarters", by: "player", measured: null, superseded: false });
  assert.deepEqual(slotView(row, [{ rel_height_ft: 5.81 }, { rel_height_ft: 5.86 }, { rel_height_ft: 9.9, excluded: true }, { rel_height_ft: null }]),
    { pick: "three-quarters", by: "player", measured: { ft: 5.8, n: 2 }, superseded: true });
  assert.deepEqual(slotView(null, [{ rel_height_ft: 6 }]), { pick: null, by: null, measured: { ft: 6, n: 1 }, superseded: false });
  assert.deepEqual(slotView({ ...row, slot: "submarine" }, []), { pick: null, by: null, measured: null, superseded: false });
});
