// A4f-2 (Drew's eighth set, ruling 3): the record's own shape tag. The six cases the step names (record only, perceived
// only, both agree, both differ with the notes following the record, none, a record tag with no card), the fit notes
// on top of them, and a check that the new read writes nothing.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { recordTag, compare, fitShape } from "./record_shape.ts";
import { fitNotes, type FitPitch } from "./fit_notes.ts";

test("the record's tag: a bundle tag gets its card; a blank tag is no tag; a tag with no card is words only", () => {
  assert.deepEqual(recordTag({ kind: "FB", shape: "rides" })?.card?.id, "FB rides");
  assert.equal(recordTag({ kind: "FB", shape: "rides" })?.card?.word, "riding");
  assert.equal(recordTag({ kind: "SI", shape: "drop" })?.card?.id, "SI drop", "drop is a sinker tag and a changeup tag: the kind decides");
  assert.equal(recordTag({ kind: "CH", shape: "drop" })?.card?.id, "CH drop");
  assert.equal(recordTag({ kind: "FB", shape: "" }), null);
  assert.equal(recordTag({ kind: "FB", shape: "  " }), null);
  assert.equal(recordTag({ kind: "FB" }), null);
  assert.equal(recordTag({ kind: "FB", shape: null }), null);
  const odd = recordTag({ kind: "FC", shape: "sinking" });
  assert.deepEqual(odd && { tag: odd.tag, card: odd.card }, { tag: "sinking", card: null }, "a cutter tagged sinking: no bundle tag, so no card");
  assert.equal(recordTag({ kind: "FB", shape: "sinking" })?.card, null, "never the words-only card (FB words:sinking)");
  assert.equal(recordTag({ kind: "SL", shape: "12-6" })?.card, null, "a tag of another kind is no card");
});

const rides = recordTag({ kind: "FB", shape: "rides" }), none = null, odd = recordTag({ kind: "FB", shape: "sideways" });
test("the six cases: what the sheet says, and the shape a fit note reads", () => {
  // record only
  assert.equal(compare(rides, null), "record"); assert.equal(fitShape(rides, null), "FB rides");
  // perceived only
  assert.equal(compare(none, "FB runs"), "said"); assert.equal(fitShape(none, "FB runs"), "FB runs");
  // both agree
  assert.equal(compare(rides, "FB rides"), "agree"); assert.equal(fitShape(rides, "FB rides"), "FB rides");
  // both differ: the notes follow the record
  assert.equal(compare(rides, "FB runs"), "differ"); assert.equal(fitShape(rides, "FB runs"), "FB rides");
  // none
  assert.equal(compare(none, null), "none"); assert.equal(fitShape(none, null), null);
  // a record tag with no card: shown in words only, it still is the record's (it differs from any pick) and matches no note
  assert.equal(compare(odd, null), "record"); assert.equal(compare(odd, "FB runs"), "differ");
  assert.equal(fitShape(odd, "FB runs"), "record:sideways");
});

// the fit notes on top: Drew's pairing "a running fastball and a sweeper" and "a riding fastball and a 12-6 curve"
const pitch = (kind: string, rec: ReturnType<typeof recordTag>, said: string | null, logged = false): FitPitch => ({ kind, card: fitShape(rec, said), logged, said: said !== null });
const ids = (ps: FitPitch[], slot: string | null = null) => fitNotes(ps, slot, "R").map((n) => n.id);
test("fit notes follow the record when it has a tag, and the perceived card when it has none", () => {
  const sweep = recordTag({ kind: "SL", shape: "sweeper" }), curve = recordTag({ kind: "CB", shape: "12-6" });
  // perceived only: as in A4
  assert.deepEqual(ids([pitch("FB", null, "FB runs"), pitch("SL", null, "SL sweeper")]), ["run_fb_sweeper"]);
  // record only (and thrown): the record's shapes count
  assert.deepEqual(ids([pitch("FB", rides, null, true), pitch("CB", curve, null, true)]), ["ride_fb_12_6"]);
  // both agree
  assert.deepEqual(ids([pitch("FB", rides, "FB rides"), pitch("CB", curve, "CB 12-6")]), ["ride_fb_12_6"]);
  // both differ: he says it runs, the record says it rides -> the riding note, not the running one
  assert.deepEqual(ids([pitch("FB", rides, "FB runs"), pitch("SL", sweep, "SL sweeper"), pitch("CB", curve, "CB slow")]), ["ride_fb_12_6"]);
  // none: no shape note
  assert.deepEqual(ids([pitch("FB", null, null, true), pitch("SL", null, null, true)]), []);
  // a record tag with no card matches no note, even with a pick that would
  assert.deepEqual(ids([pitch("FB", odd, "FB runs"), pitch("SL", null, "SL sweeper")]), []);
  // a record tag alone (not picked, not thrown: often just the default for its type) doesn't make him have the pitch
  assert.deepEqual(ids([pitch("FB", rides, null, false), pitch("CB", curve, null, false)]), []);
  assert.deepEqual(ids([pitch("CB", curve, null, false)], "over the top"), [], "nor for a slot note");
  assert.deepEqual(ids([pitch("CB", curve, null, true)], "over the top"), ["over_top_curve"]);
});

test("the new read writes nothing: no database call, no write, no pitcher record in record_shape.ts", () => {
  const src = readFileSync(join(import.meta.dirname, "record_shape.ts"), "utf8").replace(/^\s*\/\/.*$/gm, "");
  assert.doesNotMatch(src, /\.(from|rpc|insert|update|upsert|delete)\s*\(|fetch\s*\(|supabase|pitchers|import\s+.*(engine|supabase|server)/i);
});
