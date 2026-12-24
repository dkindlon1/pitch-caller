/*
 * Firebase readiness 4 and 5: the site behind a proxy that rewrites the address. Firebase App Hosting hands each request
 * to the server under an internal name, so the browser's address (SITE_URL) and the Host header differ. This puts the
 * built site behind a small proxy that does the same, and checks that sign-in, billing and invites (Server Actions) work,
 * that another site's forms are still refused, and that every link and redirect carries the visitor's address.
 * Needs the built site and the local Supabase; it makes its own accounts and puts them away again.
 *   node web/tests/host_e2e.js          (SITE_IMAGE=... runs it against the Firebase bundle: built with this SITE_URL)
 */
const { chromium } = require("playwright");
const { Client } = require("pg");
const http = require("http"), path = require("path"), { execFileSync } = require("child_process");
const fake = require("./fake_stripe"), fakeMail = require("./fake_resend"), { serve } = require("./serve");
const ROOT = path.join(__dirname, "../.."), PORT = 3298, FRONT = 3299, SITE = `http://localhost:${FRONT}`, INNER = "t-1---web-abcdefgh-uc.a.run.app";
const FAKE_PORT = 12151, MAIL_PORT = 12152, PASS = "test-pass-1234", TAG = Date.now().toString(36);
let fails = 0, checks = 0;
const check = (ok, msg) => { checks++; console.log((ok ? "  ok   " : "  FAIL ") + msg); if (!ok) fails++; };

(async () => {
  const S = JSON.parse(execFileSync("npx", ["-y", "supabase@2.122.1", "status", "-o", "json"], { cwd: ROOT, stdio: ["ignore", "pipe", "ignore"] }).toString());
  if (!/127\.0\.0\.1|localhost/.test(S.API_URL)) throw new Error("refusing to run against a non-local Supabase: " + S.API_URL);
  const db = new Client({ connectionString: S.DB_URL }); await db.connect();
  const api = async (url, { key = S.PUBLISHABLE_KEY, token, body }) => { const r = await fetch(S.API_URL + url, { method: "POST", headers: { apikey: key, authorization: `Bearer ${token || key}`, "content-type": "application/json" }, body: JSON.stringify(body) }); const j = await r.json().catch(() => null); if (!r.ok) throw new Error(`${url}: ${r.status} ${JSON.stringify(j)}`); return j; };
  const email = `host-${TAG}@test.local`, uid = (await api("/auth/v1/admin/users", { key: S.SECRET_KEY, body: { email, password: PASS, email_confirm: true } })).id;
  const token = (await api("/auth/v1/token?grant_type=password", { body: { email, password: PASS } })).access_token;
  const org = await api("/rest/v1/rpc/pc_create_org", { token, body: { name: `Host ${TAG}`, level: "hs" } });
  const team = await api("/rest/v1/rpc/pc_create_team", { token, body: { org, name: `Host ${TAG}`, level: "hs", timezone: "America/New_York", join_as: "head" } });
  await db.query("update public.organizations set billing_status = 'active', stripe_customer_id = $2, stripe_subscription_id = $3 where id = $1", [org, `cus_${TAG}`, `sub_${TAG}`]);
  await db.query("update public.programs set status = 'active' where id = $1", [team]);
  await db.query("insert into public.pitchers (program_id, id, doc) values ($1, 'pit_1', $2)", [team, { id: "pit_1", name: "Host Tester", hand: "R", pitches: [], updatedAt: 1 }]);
  const G = "gam_host0000000000000001";
  await db.query("insert into public.games (program_id, id, doc) values ($1, $2, $3)", [team, G, { id: G, date: "2026-12-23", status: "planned", updatedAt: 1 }]);
  const F = await fake.start({ port: FAKE_PORT, webhookUrl: `http://localhost:${PORT}/api/stripe/webhook`, secret: "whsec_test_host" }), M = await fakeMail.start({ port: MAIL_PORT });
  const web = serve(PORT, { SUPABASE_URL: S.API_URL, SUPABASE_PUBLISHABLE_KEY: S.PUBLISHABLE_KEY, SUPABASE_SERVICE_ROLE_KEY: S.SECRET_KEY, SITE_URL: SITE,
    STRIPE_SECRET_KEY: "sk_test_fake_e2e", STRIPE_WEBHOOK_SECRET: "whsec_test_host", STRIPE_PRICE_ID: "price_team_year", STRIPE_FAKE_API: `http://localhost:${FAKE_PORT}`,
    RESEND_API_KEY: "re_test_fake_e2e", RESEND_FAKE_API: `http://127.0.0.1:${MAIL_PORT}`, EMAIL_FROM: "PitchIQ <data@test.local>" }, { stdio: "ignore" });
  await web.ready();
  // the host's proxy: the server sees its internal name, in Host and in x-forwarded-host
  let how = "both";
  const front = http.createServer((req, res) => {
    const headers = { ...req.headers, host: INNER, "x-forwarded-proto": "https", "x-forwarded-for": `${req.headers["x-forwarded-for"] || ""}203.0.113.9, 34.8.0.1, 34.8.0.2` };
    delete headers["x-forwarded-host"]; if (how === "both") headers["x-forwarded-host"] = INNER;
    const up = http.request({ host: "localhost", port: PORT, path: req.url, method: req.method, headers }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
    up.on("error", () => res.destroy()); req.pipe(up);
  }).listen(FRONT);
  const browser = await chromium.launch();
  try {
    for (how of ["both", "host only"]) {
      console.log(`The host rewrites ${how === "both" ? "Host and x-forwarded-host" : "Host, and sends no x-forwarded-host"}`);
      const p = await (await browser.newContext({ viewport: { width: 1180, height: 900 } })).newPage(), seen = []; p.on("request", (r) => { if (r.isNavigationRequest()) seen.push(new URL(r.url()).host); });
      await p.goto(SITE + "/app/billing");
      check(p.url().startsWith(`${SITE}/login?next=`), `signed out, /app/billing goes to sign-in on the visitor's address (${p.url()})`);
      const f = p.getByRole("form", { name: "Sign in" });
      await f.getByLabel("Email").fill(email); await f.getByLabel("Password").fill(PASS); await f.getByRole("button", { name: "Sign in" }).click();
      await p.waitForURL((u) => u.pathname === "/app/billing", { timeout: 15000 }).catch(() => {});
      check(p.url().startsWith(SITE + "/app/billing"), `sign-in works (${p.url()})`);
      await p.goto(`${SITE}/app/billing?org=${org}`, { waitUntil: "networkidle" });
      await p.getByRole("form", { name: "Card and invoices" }).getByRole("button").first().click(); await p.waitForURL((u) => u.port === String(FAKE_PORT), { timeout: 15000 }).catch(() => {});
      const call = F.S.calls.filter((c) => c.path === "/v1/billing_portal/sessions").pop();
      check(call && call.body.return_url.startsWith(SITE + "/app/billing"), `billing works, and Stripe comes back to the visitor's address (${call && call.body.return_url})`);
      M.inbox.length = 0;
      await p.goto(`${SITE}/app/t/${team}/staff`, { waitUntil: "networkidle" });
      const inv = p.locator("form", { has: p.locator('input[type="email"]') }).first();
      await inv.locator('input[type="email"]').fill(`asst-${TAG}@test.local`); await inv.getByRole("button").last().click();
      const link = await p.locator(".invite-box code").innerText({ timeout: 15000 }).catch(() => "none");
      check(link.startsWith(SITE + "/join/"), `the staff page's invite link carries the visitor's address (${link.slice(0, 60)})`);
      check(M.inbox.length === 1 && M.inbox[0].text.includes(SITE + "/join/") && !M.inbox[0].text.includes(INNER), "so does the invite email");
      await p.goto(`${SITE}/app/t/${team}/roster?invite=${"a".repeat(32)}&for=pit_1`, { waitUntil: "networkidle" });
      const rl = await p.locator(".invite-box code").innerText({ timeout: 8000 }).catch(() => "none");
      check(rl.startsWith(SITE + "/join/"), `and the roster page's (${rl.slice(0, 60)})`);
      const cookie = (await p.context().cookies(SITE)).map((c) => `${c.name}=${c.value}`).join("; ");
      const loc = async (u) => (await fetch(SITE + u, { redirect: "manual", headers: { cookie } })).headers.get("location") || "none";
      const bad = [];
      for (const u of [`/app/t/${team}/games/${G}/open`, `/app/t/${team}/games/nope/open`, "/auth/confirm?code=x"]) { const l = await loc(u); if (new URL(l, SITE).origin !== SITE) bad.push(`${u} -> ${l}`); }
      check(!bad.length, `starting a game and the email link's page redirect on the visitor's address (${bad.join("; ") || "all"})`);
      check(!seen.some((h) => /run\.app|0\.0\.0\.0/.test(h)), "the browser was never sent to the server's internal name");
      await p.context().close();
    }
    console.log("Another site's form");
    // a real Server Action id, taken from the sign-in page's own form
    const html = await (await fetch(SITE + "/login")).text(), id = (html.match(/name="(\$ACTION_ID_[0-9a-f]+)"/) || [])[1];
    const send = (origin) => { const b = new FormData(); b.set(id || "none", ""); b.set("email", "nobody@test.local"); b.set("password", "x"); return fetch(SITE + "/login", { method: "POST", body: b, redirect: "manual", headers: { origin } }).then((r) => r.status); };
    const own = await send(SITE), evil = await send("https://evil.example"), near = await send(`http://localhost:${PORT + 5}`);
    check(!!id && own === 303 && evil === 500 && near === 500, `the site's own is taken (${own}); a form on another site (${evil}) or another port (${near}) is refused`);
  } catch (e) { fails++; console.error(e); }
  finally {
    await browser.close(); web.kill(); front.close(); front.closeAllConnections(); await F.close(); await M.close();
    await db.query("delete from public.programs where org_id = $1", [org]); await db.query("delete from public.organizations where id = $1", [org]); await db.query("delete from auth.users where id = $1", [uid]); await db.end();
  }
  console.log(fails ? `\n${fails} of ${checks} host check(s) FAILED` : `\nall ${checks} host checks passed`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
