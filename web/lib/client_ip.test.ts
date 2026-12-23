import test from "node:test";
import assert from "node:assert/strict";
import { clientIp } from "./client_ip.ts";
const h = (o: Record<string, string>) => new Headers(o);

test("Firebase: the visitor's address is the second from the right, whatever he puts in front or in other headers", () => {
  const env = { K_SERVICE: "web" };
  assert.equal(clientIp(h({ "x-forwarded-for": "203.0.113.9, 34.8.0.1" }), env), "203.0.113.9");
  assert.equal(clientIp(h({ "x-forwarded-for": "1.1.1.1, 2.2.2.2,203.0.113.9,34.8.0.1", "x-vercel-forwarded-for": "9.9.9.9", "x-real-ip": "8.8.8.8" }), env), "203.0.113.9");
  assert.equal(clientIp(h({ "x-forwarded-for": "1.1.1.1, 2001:DB8::1, 34.8.0.1" }), env), "2001:db8::1");
  assert.equal(clientIp(h({ "x-forwarded-for": "1.1.1.1, 203.0.113.9, 34.8.0.1, 10.0.0.1" }), { ...env, TRUSTED_PROXIES: "2" }), "203.0.113.9");
});
test("Vercel: its own header, never the one a visitor can send", () => {
  const env = { VERCEL: "1" };
  assert.equal(clientIp(h({ "x-forwarded-for": "1.1.1.1", "x-vercel-forwarded-for": "203.0.113.9" }), env), "203.0.113.9");
  assert.equal(clientIp(h({ "x-forwarded-for": "1.1.1.1" }), env), "unknown");
});
test("no address to trust: one shared count, never a free pass", () => {
  assert.equal(clientIp(h({ "x-forwarded-for": "1.1.1.1" }), { K_SERVICE: "web" }), "unknown");
  assert.equal(clientIp(h({}), { K_SERVICE: "web" }), "unknown");
  assert.equal(clientIp(h({ "x-forwarded-for": "1.1.1.1, 2.2.2.2", "x-vercel-forwarded-for": "3.3.3.3" }), {}), "unknown");
  assert.equal(clientIp(h({ "x-forwarded-for": "<script>, 34.8.0.1" }), { K_SERVICE: "web" }), "unknown");
});
