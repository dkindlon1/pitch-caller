// Projected v1 (A3c): the background job's cache key and decisions (projected_job.ts). The database side (the switch, who
// reads the cache) is tested against local Docker in tests/projected_access_e2e.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cacheKey, dataVersion, projectedLevel, readCache, stepFor } from "./projected_job.ts";
import type { ArsenalPitch, ProjRow, Projection } from "./projected.ts";

const B = JSON.parse(readFileSync(new URL("./engine_v14_bundle.json", import.meta.url), "utf8"));
const ARS: ArsenalPitch[] = [{ id: "fb", name: "Fastball", kind: "FB", shape: null, strike_grade: 6, confidence_grade: 5 }];
const rows = (n: number): ProjRow[] => Array.from({ length: n }, (_, i) => ({ pa: "a" + Math.floor(i / 3), pitch_id: "fb", cnt: ["0-0", "1-0", "1-1"][i % 3], side: i % 2 ? "same" : "opp", intent: "strike", res: (["ball", "called", "inplay"] as const)[i % 3] }));
const fake = (tag: string) => (() => ({ model: tag, pitches: 0, pas: 0, levers: [], biggest: null, resamples: 0 }) as Projection);

test("cache key: the bundle's own hash plus his data version; the same input gives the same key", () => {
  const k = cacheKey(B, ARS, rows(60));
  assert.ok(k.startsWith("09a3ab6a95e30123a7e323de9a7e12a1dbfc722982eabe0c1f8d47629014a25d:"));
  assert.equal(k, cacheKey(B, ARS, rows(60)));
});

test("the data version changes with a new called pitch or a grade change, not with pitches the projection can't use", () => {
  const v = dataVersion(ARS, rows(60));
  assert.notEqual(dataVersion(ARS, rows(61)), v);
  assert.notEqual(dataVersion([{ ...ARS[0], strike_grade: 7 }], rows(60)), v);
  assert.equal(dataVersion(ARS, [...rows(60), { pa: "x", pitch_id: "kn", cnt: "0-0", side: "same", intent: "strike", res: "ball" }]), v);
});

test("a bundle change rebuilds the cache (new key, so the stored result is recomputed)", () => {
  const stored = { cache_key: cacheKey(B, ARS, rows(60)), data: fake("old")(), built_at: "2026-12-17T00:00:00Z" };
  assert.deepEqual(stepFor(B, ARS, rows(60), stored, fake("new")), { kind: "skip" });
  const B2 = { ...B, hash: "f".repeat(64) };
  const s = stepFor(B2, ARS, rows(60), stored, fake("new"));
  assert.equal(s.kind, "write");
  assert.ok(s.kind === "write" && s.cache_key.startsWith("f".repeat(64)) && s.data.model === "new");
});

test("a failed run keeps the last good result and its date; the dashboard shows it, marked as not the latest", () => {
  const stored = { cache_key: "old", data: fake("good")(), built_at: "2026-12-16T10:00:00Z" };
  const s = stepFor(B, ARS, rows(60), stored, () => { throw new Error("boom"); });
  assert.deepEqual(s, { kind: "fail", cache_key: cacheKey(B, ARS, rows(60)), reason: "boom" });
  const r = readCache({ ...stored, failed_at: "2026-12-17T10:00:00Z", fail_reason: "boom" });
  assert.equal(r.state, "result");
  assert.ok(r.state === "result" && r.built_at === "2026-12-16T10:00:00Z" && r.stale);
  // never a good result: nothing to show ("not enough yet" on the card)
  assert.deepEqual(readCache({ cache_key: "k", data: null, built_at: null, failed_at: "2026-12-17T10:00:00Z", fail_reason: "boom" }), { state: "none" });
  assert.deepEqual(readCache(null), { state: "none" });
  // a failed key is retried on the next run
  assert.equal(stepFor(B, ARS, rows(60), { cache_key: cacheKey(B, ARS, rows(60)), data: fake("good")(), built_at: "x", failed_at: "y" }, fake("new")).kind, "write");
});

test("HS and travel only (ruling 8)", () => {
  assert.deepEqual(["hs", "travel", "college", "other", null, ""].map(projectedLevel), [true, true, false, false, false, false]);
});

// ---------------------------------------------------------------- the job's input (projected_input.ts)
import { arsenalOf, grade, projRowsOf } from "./projected_input.ts";
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";

test("input: only PitchIQ-called pitches (source engine, a V1.4 aim) are used; results map to the engine's words; at-bats split", () => {
  const P = [{ id: "fb", name: "Fastball", kind: "FB" }, { id: "sl", name: "Slider", kind: "SL" }];
  const ev = (n: number, o: Record<string, unknown>) => ({ id: "e" + n, type: "pitch", gameId: "g1", n, pitchId: "fb", pitchName: "Fastball", ph: "R", bs: "R", source: "engine", aim: { intent: "strike", spot: "low_away" }, ...o });
  const evs = [
    ev(1, { count: "0-0", res: "ball" }), ev(2, { count: "1-0", res: "cstrike" }), ev(3, { count: "1-1", res: "play", paEnd: "out" }),
    ev(4, { count: "0-0", res: "whiff", bs: "L", pitchId: "sl", pitchName: "Slider", aim: { intent: "chase_down", spot: null } }),
    ev(5, { count: "0-1", res: "foul", source: "manual" }),                       // the coach's own call: left out
    ev(6, { count: "0-2", res: "hbp", aim: null }),                               // no call: left out
    ev(7, { count: "0-0", res: "ball", gameId: "g2" }),                           // another game: a new at-bat
  ];
  const { rows, left } = projRowsOf(evs as never, P, "R");
  assert.deepEqual(rows.map((r) => [r.pa, r.pitch_id, r.cnt, r.side, r.intent, r.res]), [
    ["g1#e1", "fb", "0-0", "same", "strike", "ball"], ["g1#e1", "fb", "1-0", "same", "strike", "called"], ["g1#e1", "fb", "1-1", "same", "strike", "inplay"],
    ["g1#e4", "sl", "0-0", "opp", "chase_down", "whiff"], ["g2#e7", "fb", "0-0", "same", "strike", "ball"]]);
  // a pitch added before others (here a hand-called one starting an at-bat) renames no later at-bat
  const more = projRowsOf([ev(0, { count: "0-0", res: "ball", source: "manual", gameId: "g0" }), ...evs] as never, P, "R");
  assert.deepEqual(more.rows, rows);
  assert.deepEqual(left, { not_pitchiq: 1, no_call: 1, no_count: 0, no_side: 0 });
});

test("input: grades read as the game app's adapter reads them; pitches without an id are not in the arsenal", () => {
  assert.deepEqual([grade(6), grade("7"), grade(""), grade(null), grade(0), grade(-1), grade("x")], [6, 7, null, null, null, null, null]);
  assert.deepEqual(arsenalOf([{ id: "fb", name: "Fastball", kind: "FB", strike_grade: "6" }, { name: "No id" }]),
    [{ id: "fb", name: "Fastball", kind: "FB", shape: null, strike_grade: 6, confidence_grade: null }]);
});

test("never computed on a page: no file under app/ but the job's route imports the projection, the job or the store", () => {
  const APP = join(import.meta.dirname, "../app");
  const walk = (d: string): string[] => readdirSync(d).flatMap((w) => { const f = join(d, w); return statSync(f).isDirectory() ? walk(f) : /\.[mc]?[jt]sx?$/.test(w) ? [f] : []; });
  const VALUE = /import\s+(?!type\b)[^;]*from\s+["'](@\/lib\/|\.\.?\/[^"']*)(projected|projected_job|projected_store|projected_tables|projected_input)(\.ts)?["']/;   // the computation (dash_fetch.test.ts also follows imports through every file)
  const users = walk(APP).filter((f) => VALUE.test(readFileSync(f, "utf8"))).map((f) => f.slice(APP.length + 1).replace(/\\/g, "/"));
  assert.deepEqual(users, ["api/projections/run/route.ts"]);
});

test("the card's labels (projected_view.ts) equal the projection's own minimums and measured coverage", async () => {
  const P = await import("./projected.ts"), V = await import("./projected_view.ts");
  assert.deepEqual({ ...V.MIN_VIEW }, P.MIN);
  assert.deepEqual(JSON.parse(JSON.stringify(V.MEASURED_COVERAGE_VIEW)), P.MEASURED_COVERAGE);
});

test("loadProjected on a failed read: a coach is told it couldn't be read; a player gets nothing (never an empty box)", async () => {
  const { loadProjected } = await import("./projected_view.ts");
  // a stand-in client: programs reads answer `prog`, projections reads answer `proj`
  const stub = (prog: unknown, proj: unknown) => ({ from: (t: string) => { const q = { select: () => q, eq: () => q, limit: async () => (t === "programs" ? prog : proj) }; return q; } });
  const fail = { data: null, error: { message: "boom", code: "XX000" } }, on = { data: [{ projected_players: true }], error: null };
  const ok = { data: [{ cache_key: "k", data: null, built_at: "2026-12-18T00:00:00Z", failed_at: null, fail_reason: null }], error: null };
  const L = (sb: unknown, asPlayer: boolean, level = "hs", active = true) => loadProjected(sb as any, "t", level, "p", asPlayer, active);
  assert.deepEqual(await L(stub(on, fail), false), { show: true, state: "error" });
  assert.deepEqual(await L(stub(on, fail), true), { show: false });
  assert.deepEqual(await L(stub(fail, ok), true), { show: false });
  assert.deepEqual(await L(stub({ data: [{ projected_players: false }], error: null }, ok), true), { show: false });
  assert.deepEqual(await L(stub(on, ok), false, "college"), { show: false });
  assert.equal((await L(stub(on, ok), true) as { show: boolean }).show, true);
});

test("loadProjected on a team that isn't switched on (billing locked): no card for anyone, never 'not enough yet' (sixth set, ruling 4)", async () => {
  const { loadProjected } = await import("./projected_view.ts");
  let reads = 0;
  const stub = (rows: unknown[]) => ({ from: () => { const q = { select: () => q, eq: () => q, limit: async () => { reads++; return { data: rows, error: null }; } }; return q; } });
  const none: unknown[] = [];   // what the read rule returns on a locked team
  const row = [{ cache_key: "k", data: { levers: [] }, built_at: "2026-12-18T00:00:00Z", failed_at: null, fail_reason: null, projected_players: true }];
  for (const asPlayer of [false, true]) for (const rows of [none, row]) {
    assert.deepEqual(await loadProjected(stub(rows) as any, "t", "hs", "p", asPlayer, false), { show: false });
    assert.deepEqual(await loadProjected(stub(rows) as any, "t", "travel", "p", asPlayer, false), { show: false });
  }
  assert.equal(reads, 0, "a locked team reads nothing");
  // the same coach on a switched-on team with no cached result does get "not enough yet" (the state the locked team no longer shows)
  assert.deepEqual(await loadProjected(stub(none) as any, "t", "hs", "p", false, true), { show: true, state: "none" });
});

test("cardAxis: one axis per card, 0 up to the next round number above the largest range, extended left below 0 (sixth set, ruling 3)", async () => {
  const { cardAxis } = await import("./projected_view.ts");
  const A = (e: number[]) => cardAxis(e);
  assert.deepEqual(A([0.3, 1.3]), { lo: 0, hi: 2, ticks: [0, 0.5, 1, 1.5, 2] });
  assert.deepEqual(A([0.2, 0.7]), { lo: 0, hi: 1, ticks: [0, 0.2, 0.4, 0.6, 0.8, 1] });
  assert.deepEqual(A([1, 3.4]), { lo: 0, hi: 5, ticks: [0, 1, 2, 3, 4, 5] });
  assert.deepEqual(A([4.2, 6.1]), { lo: 0, hi: 10, ticks: [0, 2, 4, 6, 8, 10] });
  assert.deepEqual(A([0.05, 0.3]), { lo: 0, hi: 0.5, ticks: [0, 0.1, 0.2, 0.3, 0.4, 0.5] });
  // a range below 0: the axis reaches left by whole ticks so it shows; the top is still a round number
  assert.deepEqual(A([-0.4, 1.3]), { lo: -0.5, hi: 1.5, ticks: [-0.5, 0, 0.5, 1, 1.5] });
  assert.deepEqual(A([-0.3, 2.2, 0.4, 1.6]), { lo: -1, hi: 3, ticks: [-1, 0, 1, 2, 3] });
  assert.deepEqual(A([-0.8, 0.9]), { lo: -1, hi: 1, ticks: [-1, -0.5, 0, 0.5, 1] });   // never crowded (review 1)
  assert.deepEqual(A([-4.2, 3.4]), { lo: -6, hi: 4, ticks: [-6, -4, -2, 0, 2, 4] });   // the top on the same ticks
  assert.deepEqual(A([-2.6, 0.5]), { lo: -3, hi: 1, ticks: [-3, -2, -1, 0, 1] });
  assert.deepEqual(A([-0.3, -0.1]), { lo: -0.3, hi: 0, ticks: [-0.3, -0.2, -0.1, 0] });
  // every range end inside the axis, at most 5 spaces between labelled ticks, for any input
  for (let i = 0; i < 5000; i++) {
    const e = Array.from({ length: 1 + (i % 7) }, (_, k) => Math.sin(i * 7.3 + k * 1.9) * 10 ** ((i % 5) - 2));
    const a = A(e);
    assert.ok(e.every((x) => x >= a.lo - 1e-9 && x <= a.hi + 1e-9) && a.ticks[0] === a.lo && a.ticks[a.ticks.length - 1] === a.hi && a.ticks.includes(0) && a.ticks.length <= 6, JSON.stringify([e, a]));
  }
});

test("in turns: the same numbers as in one go, and the server gets a turn all the way through (Firebase: one server answers everyone)", async () => {
  const { project, projectInTurns } = await import("./projected.ts"), { stepInTurns } = await import("./projected_job.ts");
  const whole = project(B, ARS, rows(400)); assert.ok(whole.levers.some((l) => l.ranges), "it computes something");
  let worst = 0, last = Date.now(), turns = 0;
  const tick = setInterval(() => { const n = Date.now(); worst = Math.max(worst, n - last); last = n; turns++; }, 1);
  const t0 = Date.now(), s = await stepInTurns(B, ARS, rows(400), null), took = Date.now() - t0; clearInterval(tick);
  assert.deepEqual(s, stepFor(B, ARS, rows(400), null)); assert.deepEqual(await projectInTurns(B, ARS, rows(400)), whole);
  assert.ok(turns >= 5 && worst < took / 2, `took ${took} ms, longest wait ${worst} ms, ${turns} turns`);
  assert.deepEqual(await stepInTurns(B, ARS, rows(60), { cache_key: cacheKey(B, ARS, rows(60)), data: fake("old")(), built_at: "x" }), { kind: "skip" });
  assert.equal((await stepInTurns(B, ARS, rows(60), null, () => { throw new Error("boom"); })).kind, "fail");
});
