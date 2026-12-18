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
