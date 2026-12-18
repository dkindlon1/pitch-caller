// Projected v1 (A3b): the rules around the numbers. The numbers themselves are checked in v14/analytics/a3 (the engine's
// own explain(), an independent Python recompute, A0's chain, and the planted-improvement proof).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { project, usable, MIN, EARLY_UNTIL, MEASURED_COVERAGE, METRICS, widenAt, curveAt, type ArsenalPitch, type ProjRow } from "./projected.ts";

const bundleText = readFileSync(new URL("./engine_v14_bundle.json", import.meta.url), "utf8");
const B = JSON.parse(bundleText);
const sha = (s: string | Buffer) => createHash("sha256").update(s).digest("hex");

test("the web's bundle is the game app's bundle, byte for byte (read only)", () => {
  const game = readFileSync(new URL("../../app/engine_v14_bundle.json", import.meta.url));
  assert.equal(sha(readFileSync(new URL("./engine_v14_bundle.json", import.meta.url))), sha(game));
  assert.equal(sha(game), "cbe488ab24fe2c54afbda71333307fb031c3ed51033f46bb0f32b415e0dc7705");
});

// a small deterministic pitcher: fastball, slider; at-bats cycle through a fixed pattern
const ARS: ArsenalPitch[] = [
  { id: "fb", name: "Fastball", kind: "FB", shape: null, strike_grade: 6, confidence_grade: 5 },
  { id: "sl", name: "Slider", kind: "SL", shape: "gyro", strike_grade: 4, confidence_grade: 6 },
  { id: "kn", name: "Knuckler", kind: "KN", shape: null, strike_grade: 5, confidence_grade: 5 },
];
function rows(nFb: number, nSl: number): ProjRow[] {
  const out: ProjRow[] = [];
  const res: ProjRow["res"][] = ["ball", "called", "foul", "ball", "whiff", "inplay"];
  let a = 0, fb = 0, sl = 0, k = 0;
  while (fb < nFb || sl < nSl) {
    // one at-bat: up to 3 pitches, ends in play
    const side = a % 3 === 0 ? "opp" : "same";
    const counts = ["0-0", "1-0", "1-1"];
    for (let j = 0; j < 3; j++) {
      const useFb = fb < nFb && (sl >= nSl || (k % 3) !== 2);
      const id = useFb ? "fb" : "sl";
      if (useFb) fb++; else sl++;
      out.push({ pa: "a" + a, pitch_id: id, cnt: counts[j], side, intent: j === 2 && !useFb ? "chase_down" : "strike", res: j === 2 ? "inplay" : res[k % 4] });
      k++;
      if (fb >= nFb && sl >= nSl) break;
    }
    a++;
  }
  return out;
}
const lever = (p: ReturnType<typeof project>, l: string, id: string) => p.levers.find((x) => x.lever === l && x.pitch_id === id)!;

test("minimums (ruling 6): under its minimum a lever has its count and no number", () => {
  const p = project(B, ARS, rows(49, 30), { resamples: 20 });
  for (const l of ["command", "missing_bats", "velocity"]) {
    const x = lever(p, l, "fb");
    assert.deepEqual([x.status, x.n, x.ranges, x.coverage, x.counts, x.top], ["not enough yet", 49, null, null, null, null]);
  }
  assert.equal(lever(p, "command", "sl").status, "not enough yet");
  assert.equal(p.biggest, null, "nothing shown, no biggest lever");
  assert.deepEqual([MIN.command, MIN.missing_bats, EARLY_UNTIL("command"), EARLY_UNTIL("missing_bats")], [50, 100, 100, 200]);
});

test("command from 50 (early until 100), missing bats from 100 (early until 200)", () => {
  const p = project(B, ARS, rows(60, 120), { resamples: 20 });
  assert.equal(lever(p, "command", "fb").status, "early");
  assert.equal(lever(p, "missing_bats", "fb").status, "not enough yet");
  assert.equal(lever(p, "velocity", "fb").status, "not enough yet");
  assert.equal(lever(p, "command", "sl").status, "shown", "120 sliders: past command's early limit of 100");
  assert.equal(lever(p, "missing_bats", "sl").status, "early");
  const q = project(B, ARS, rows(100, 200), { resamples: 20 });
  assert.equal(lever(q, "command", "fb").status, "shown");
  assert.equal(lever(q, "missing_bats", "sl").status, "shown");
  assert.equal(lever(q, "missing_bats", "fb").status, "early");
});

test("every shown result: a range for each measure (low <= middle <= high), its sample and its evidence label, nothing else", () => {
  const p = project(B, ARS, rows(120, 120), { resamples: 30 });
  for (const x of p.levers.filter((y) => y.ranges)) {
    for (const m of METRICS) { const r = x.ranges![m]; assert.ok(r.lo <= r.mid && r.mid <= r.hi, `${x.lever} ${m}`); }
    assert.equal(x.evidence, x.lever === "velocity" ? "HS data" : "measured");
    assert.equal(x.coverage, MEASURED_COVERAGE[x.lever]);
    assert.deepEqual(Object.keys(x).sort(), ["counts", "coverage", "evidence", "kind", "lever", "min", "n", "pitch", "pitch_id", "ranges", "status", "top"]);
  }
  assert.ok(!/clear/i.test(JSON.stringify(p)), "no 'clear' anywhere");
});

test("velocity is a fastball lever only; a pitch family the engine doesn't know is left out", () => {
  const p = project(B, ARS, rows(120, 120), { resamples: 10 });
  assert.ok(!p.levers.some((x) => x.lever === "velocity" && x.pitch_id !== "fb"));
  assert.ok(!p.levers.some((x) => x.pitch_id === "kn"));
  assert.equal(usable(ARS, [{ pa: "x", pitch_id: "kn", cnt: "0-0", side: "same", intent: "strike", res: "ball" }]).length, 0);
  assert.equal(usable(ARS, [{ pa: "x", pitch_id: "fb", cnt: "4-0", side: "same", intent: "strike", res: "ball" }]).length, 0);
});

test("a command gain is split over the counts (shares add to 1) and the counts holding half of it are named", () => {
  const p = project(B, ARS, rows(120, 60), { resamples: 10 });
  const c = lever(p, "command", "fb");
  assert.ok(Math.abs(c.counts!.reduce((a, x) => a + x.share, 0) - 1) < 1e-9);
  const sorted = c.counts!.slice().sort((a, b) => b.share - a.share);
  let acc = 0; const want: string[] = [];
  for (const x of sorted) { if (acc >= 0.5) break; want.push(x.cnt); acc += x.share; }
  assert.deepEqual(c.top, want);
});

test("the biggest lever is the largest drop in runs per 7 among those shown, listed first", () => {
  const p = project(B, ARS, rows(220, 220), { resamples: 10 });
  const shown = p.levers.filter((x) => x.ranges);
  const best = shown.reduce((a, x) => (x.ranges!.runs_per_7.mid < a.ranges!.runs_per_7.mid ? x : a));
  assert.deepEqual(p.biggest, { lever: best.lever, pitch_id: best.pitch_id });
  assert.deepEqual([p.levers[0].lever, p.levers[0].pitch_id], [best.lever, best.pitch_id]);
  assert.ok(shown.every((x) => x.ranges!.runs_per_7.mid < 0), "every lever lowers runs per 7");
});

test("the same input gives the same output (fixed seed)", () => {
  const a = project(B, ARS, rows(80, 40), { resamples: 15 }), b = project(B, ARS, rows(80, 40), { resamples: 15 });
  assert.equal(JSON.stringify(a), JSON.stringify(b));
});

test("the widening is a smooth function of his pitch count, held between the minimum and 400; velocity is never narrowed", () => {
  const c = { a: 0.1, b: -0.2 };
  assert.equal(curveAt(c, 100, 50), Math.exp(0.1));
  assert.equal(curveAt(c, 30, 50), curveAt(c, 50, 50), "under the minimum it uses the minimum");
  assert.equal(curveAt(c, 1000, 50), curveAt(c, 400, 50), "past 400 it uses 400");
  assert.ok(curveAt(c, 200, 50) < curveAt(c, 100, 50) && curveAt(c, 100, 50) < curveAt(c, 50, 50), "smooth and monotone in n");
  for (const n of [100, 250, 400, 2000]) assert.equal(widenAt("velocity", "runs_per_7", n), 1);
});

test("the sheet's measured coverage is Drew's range across sizes (fifth set, ruling 3), tested up to 400", () => {
  assert.deepEqual(MEASURED_COVERAGE, {
    command: { lo: 78, hi: 85, tested_to: 400 }, missing_bats: { lo: 78, hi: 85, tested_to: 400 }, velocity: { lo: 79, hi: 88, tested_to: 400 } });
});
