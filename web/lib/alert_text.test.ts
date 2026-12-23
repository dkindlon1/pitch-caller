import test from "node:test";
import assert from "node:assert/strict";
import { PROBLEMS, alertKey, alertMail, cleanDetail, isProblem, type Problem } from "./alert_text.ts";

const ORG = "0b9c2f6e-1111-4222-8333-444455556666";
test("only ids, codes and places get into an alert: never a name, an address, a key or an error's words", () => {
  const bad = { org: "Lakeside High", team: "Varsity", event: "evt_1 Sam Ortiz", code: "Sam Ortiz", type: "Sam OrtizError", at: "Sam:1", app: "v1 Sam", failed: "3 kids",
    message: "null value for Sam Ortiz", key: "sk_live_abc", email: "sam@school.edu", name: "Sam Ortiz", url: "https://x/?token=abc" };
  assert.deepEqual(cleanDetail(bad), []);
  for (const p of Object.keys(PROBLEMS) as Problem[]) {
    const m = alertMail(p, bad, 2, new Date(0), "owner@test.local");
    assert.doesNotMatch(m.subject + m.text + m.html, /Sam|Ortiz|sk_live|school|token|Lakeside|Varsity/);
    assert.match(m.text, /2 more times/);
  }
  assert.deepEqual(cleanDetail({ org: ORG, event: "evt_1A", code: "23505", type: "TypeError", at: "120:33", app: "1.6.0", failed: 3 }),
    [`org: ${ORG}`, "event: evt_1A", "code: 23505", "type: TypeError", "at: 120:33", "app: 1.6.0", "failed: 3"]);
});

test("one key per problem; a double payment is a problem per organization", () => {
  assert.equal(alertKey("email", { org: ORG }), "email");
  assert.equal(alertKey("second_subscription", { org: ORG }), `second_subscription:${ORG}`);
  assert.equal(alertKey("second_subscription", { org: "x" }), "second_subscription");
  assert.ok(isProblem("email") && !isProblem("toString") && !isProblem(null));
});
