import test from "node:test";
import assert from "node:assert/strict";
import { HANDOFF_MS, gameAppUrl, seal, unseal } from "./handoff.ts";

const h = { hash: "a1b2c3", user: "u-1", email: "coach@test.local" }, T = 1_800_000_000_000;

test("a sealed sign-in opens for two minutes, then never", () => {
  const box = seal(h, "secret", T);
  assert.deepEqual(unseal(box, "secret", T + 1000), h);
  assert.deepEqual(unseal(box, "secret", T + HANDOFF_MS), h);
  assert.equal(unseal(box, "secret", T + HANDOFF_MS + 1), null);
  assert.equal(unseal(box, "secret", T - 60000), null);
});

test("changed, made with another key, or not a box: nothing", () => {
  const box = seal(h, "secret", T), last = box.endsWith("0") ? "1" : "0";
  for (const bad of [box.slice(0, -1) + last, box.slice(0, -2), "", "zz".repeat(40), null, 5, "ab".repeat(3000)]) assert.equal(unseal(bad, "secret", T), null);
  assert.equal(unseal(box, "other", T), null);
});

test("the address shows neither the token nor who it's for", () => {
  const u = gameAppUrl({ team: "t", name: "Lakeview Varsity" }, seal(h, "secret", T));
  assert.match(u, /^\/app\/game\/\?team=t&name=Lakeview\+Varsity#pq=[0-9a-f]+$/);
  assert.ok(!u.includes(h.hash) && !u.includes("coach"));
});
