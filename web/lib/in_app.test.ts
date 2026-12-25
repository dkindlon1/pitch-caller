import { test } from "node:test";
import assert from "node:assert/strict";
import { hiddenInApp, isAppAgent } from "./in_app.ts";

test("only the iPad app's user agent counts", () => {
  assert.equal(isAppAgent("Mozilla/5.0 (iPad; CPU OS 26_2 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 PitchIQApp"), true);
  assert.equal(isAppAgent("Mozilla/5.0 (iPad; CPU OS 26_2 like Mac OS X) Version/26.2 Safari/604.1"), false);
  assert.equal(isAppAgent(null), false);
});

test("the home page, new organization and billing are hidden; sign-in, teams and the game are not", () => {
  for (const p of ["/", "/app/new", "/app/billing", "/app/billing/"]) assert.equal(hiddenInApp(p), true, p);
  for (const p of ["/app", "/login", "/app/game/", "/app/newer", "/app/t/x", "/join/x", "/privacy"]) assert.equal(hiddenInApp(p), false, p);
});
