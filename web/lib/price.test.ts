import test from "node:test";
import assert from "node:assert/strict";
import { perTeam, todayTotal } from "./price.ts";

test("the price as a coach reads it", () => {
  assert.equal(perTeam({ cents: 29900, currency: "usd" }), "$299 per team per year");
  assert.equal(perTeam({ cents: 29950, currency: "usd" }), "$299.50 per team per year");
  assert.equal(todayTotal({ cents: 29900, currency: "usd" }, 1), "1 team: $299 today, and the same each year until you cancel");
  assert.equal(todayTotal({ cents: 29900, currency: "usd" }, 12), "12 teams: $3,588 today, and the same each year until you cancel");
});
