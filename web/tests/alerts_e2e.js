/*
 * Go-live fix 10: when something fails where nobody would see it, PitchIQ's owner gets one plain email per problem per
 * hour, with no names and no keys; and a page that breaks shows a plain error page. Each part is broken on purpose here
 * (a database function or table renamed for a moment, an email service that refuses), against a local Supabase, the
 * built site, a fake Stripe and a fake Resend. Nothing is reset: it makes its own team and puts everything back.
 *   node web/tests/alerts_e2e.js
 */
const { chromium } = require("playwright");
const { Client } = require("pg");
const path = require("path"), crypto = require("crypto"), { spawn, execFileSync } = require("child_process");
const fake = require("./fake_stripe"), fakeMail = require("./fake_resend");
const ROOT = path.join(__dirname, "../.."), WEB = path.join(__dirname, ".."), PORT = 3232, SITE = `http://localhost:${PORT}`;
const FAKE_PORT = 12131, MAIL_PORT = 12132, WHSEC = "whsec_test_alerts", CRON = "cron-secret-for-tests", OWNER = "owner-alerts@test.local", PASS = "test-pass-1234";
const NAME = "Zebediah Quill", TAG = crypto.randomBytes(3).toString("hex");
let fails = 0, checks = 0;
const check = (ok, msg) => { checks++; console.log((ok ? "  ok   " : "  FAIL ") + msg); if (!ok) fails++; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const S = JSON.parse(execFileSync("npx", ["-y", "supabase@2.122.1", "status", "-o", "json"], { cwd: ROOT, stdio: ["ignore", "pipe", "ignore"] }).toString());
  if (!/127\.0\.0\.1|localhost/.test(S.API_URL)) throw new Error("refusing to run against a non-local Supabase: " + S.API_URL);
  const db = new Client({ connectionString: S.DB_URL }); await db.connect();
  const http = async (url, { key = S.PUBLISHABLE_KEY, token, body } = {}) => { const r = await fetch(S.API_URL + url, { method: "POST", headers: { apikey: key, authorization: `Bearer ${token || key}`, "content-type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => null); if (!r.ok) throw new Error(`${url}: ${r.status} ${JSON.stringify(j)}`); return j; };
  const email = `alerts-${TAG}@test.local`, uid = (await http("/auth/v1/admin/users", { key: S.SECRET_KEY, body: { email, password: PASS, email_confirm: true } })).id;
  const token = (await http("/auth/v1/token?grant_type=password", { body: { email, password: PASS } })).access_token;
  const org = await http("/rest/v1/rpc/pc_create_org", { token, body: { name: `Alerts ${TAG}`, level: "hs" } });
  const team = await http("/rest/v1/rpc/pc_create_team", { token, body: { org, name: `Alerts ${TAG}`, level: "hs", timezone: "America/New_York", join_as: "head" } });
  await db.query("update public.organizations set billing_status = 'active', stripe_customer_id = $2, stripe_subscription_id = $3 where id = $1", [org, `cus_${TAG}`, `sub_${TAG}`]);
  await db.query("update public.programs set status = 'active' where id = $1", [team]);
  await db.query("insert into public.pitchers (program_id, id, doc) values ($1, 'pit_1', $2)", [team, { id: "pit_1", name: NAME, hand: "R", pitches: [], updatedAt: 1 }]);
  const hasAlerts = !!(await db.query("select to_regprocedure('public.pc_alert_due(text)') r")).rows[0].r;
  if (hasAlerts) await db.query("delete from private.alerts");

  const F = await fake.start({ port: FAKE_PORT, webhookUrl: `${SITE}/api/stripe/webhook`, secret: WHSEC }), M = await fakeMail.start({ port: MAIL_PORT });
  const web = spawn(process.execPath, [path.join(WEB, "node_modules/next/dist/bin/next"), "start", "-p", String(PORT), "-H", "localhost"], { cwd: WEB, stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, SUPABASE_URL: S.API_URL, SUPABASE_PUBLISHABLE_KEY: S.PUBLISHABLE_KEY, SUPABASE_SERVICE_ROLE_KEY: S.SECRET_KEY, NODE_ENV: "production", SITE_URL: SITE, CRON_SECRET: CRON,
      STRIPE_SECRET_KEY: "sk_test_fake_e2e", STRIPE_WEBHOOK_SECRET: WHSEC, STRIPE_PRICE_ID: "price_team_year", STRIPE_FAKE_API: `http://localhost:${FAKE_PORT}`,
      RESEND_API_KEY: "re_test_fake_e2e", RESEND_FAKE_API: `http://127.0.0.1:${MAIL_PORT}`, EMAIL_FROM: "PitchIQ <data@test.local>", CONTACT_TO: "contact@test.local", ALERT_EMAIL: OWNER } });
  let webLog = ""; web.stdout.on("data", (d) => (webLog += d)); web.stderr.on("data", (d) => (webLog += d));
  for (let i = 0; i < 60; i++) { try { if ((await fetch(SITE + "/login")).ok) break; } catch {} await wait(500); }
  const alerts = () => M.inbox.filter((m) => m.to[0] === OWNER);
  const got = async (n) => { for (let i = 0; i < 40 && alerts().length < n; i++) await wait(250); await wait(400); return alerts(); };
  // one part broken while fn runs, then put back
  const broken = async (off, on, fn) => { await db.query(off); try { return await fn(); } finally { await db.query(on); } };
  const cron = (p) => fetch(SITE + p, { headers: { authorization: `Bearer ${CRON}` } }).then((r) => r.status);
  const stripe = (type, object) => fetch(`http://localhost:${FAKE_PORT}/test/send`, { method: "POST", body: JSON.stringify({ type, object }) }).then((r) => r.json());
  const inv = (st) => ({ id: "in_x", object: "invoice", customer: `cus_${TAG}`, billing_reason: "subscription_cycle", status: st, parent: { type: "subscription_details", subscription_details: { subscription: `sub_${TAG}`, metadata: { org_id: org } } } });
  const fnOff = (sig, name) => [`alter function public.${sig} rename to ${name}_off`, `alter function public.${sig.replace(/^\w+/, name + "_off")} rename to ${name}`];
  let n = 0;
  const one = async (label, subject, doIt, { times = 2, back } = {}) => {
    for (let i = 0; i < times; i++) await doIt(i);
    const a = await got(n + 1), fresh = a.slice(n);
    check(fresh.length === 1 && subject.test(fresh[0].subject), `${label}: one email for ${times} failures (${fresh.map((m) => m.subject).join(" | ") || "none"})`);
    n = a.length; if (back) await back();
    return fresh[0];
  };
  const browser = await chromium.launch();
  try {
    console.log("1. One email per problem per hour");
    let [off, on] = fnOff("pc_billing_event(text, text, timestamptz, jsonb)", "pc_billing_event");
    await one("a webhook the database refuses", /webhook failed/i, () => broken(off, on, async () => { const d = await stripe("invoice.paid", inv("paid")); if (d.status !== 500) throw new Error("expected 500, got " + d.status); }));
    await one("a webhook with the wrong secret", /refused/i, () => fetch(SITE + "/api/stripe/webhook", { method: "POST", headers: { "stripe-signature": "t=1,v1=bad" }, body: "{}" }));
    await one("a projection run", /projection run/i, () => broken("alter table public.projections rename to projections_off", "alter table public.projections_off rename to projections", async () => { await cron("/api/projections/run"); await wait(2500); }));
    // after the projection run: the report run starts one too, and its own failure is a separate problem
    [off, on] = fnOff("pc_report_people(uuid)", "pc_report_people");
    await one("a report run", /report run/i, () => broken(off, on, async () => { if (await cron("/api/reports/run") !== 500) throw new Error("the run should fail"); await wait(1500); }));
    [off, on] = fnOff("pc_export_rows(uuid, text)", "pc_export_rows");
    await one("an export", /export failed/i, () => broken(off, on, async () => { await stripe("invoice.payment_failed", inv("open")); await wait(2000); }), { times: 1 });
    M.ctl.refuse = (m) => m.to[0] !== OWNER;
    const contact = () => fetch(SITE + "/api/contact", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: NAME, email: "zeb@test.local", role: "Head coach", level: "High school", message: `I coach ${NAME} and more.` }) });
    await one("an email the service refuses", /email didn't go out/i, contact);
    M.ctl.refuse = null;

    console.log("2. The game app");
    const ctx = await browser.newContext({ viewport: { width: 1180, height: 900 } }), g = await ctx.newPage();
    await g.goto(SITE + "/app/game/"); await g.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 20000 }).catch(() => {}); await wait(1000);   // the first install reloads the page once
    await g.waitForFunction(() => typeof DB !== "undefined" && DB.ready, null, { timeout: 20000 });
    await ctx.setOffline(true);
    await g.evaluate((nm) => { setTimeout(() => { null_thing_for_the_test[nm]; }, 0); setTimeout(() => { throw new TypeError(`cannot read ${nm}`); }, 5); }, NAME); await wait(500);
    check(alerts().length === n, "an error with no signal waits on the iPad");
    await one("back on the network, the iPad's error is reported", /game app reported/i, () => ctx.setOffline(false), { times: 1 });
    await one("an engine failure in the app", /couldn't make a call/i, () => g.evaluate(() => { v14Fail({ code: "engine" }); v14Fail({}); }), { times: 1 });
    // the app breaking before anything is on the screen (its first draw throws), and its storage not opening
    for (const [what, how] of [["the app breaking as it opens", () => { const get = document.getElementById; document.getElementById = function (id) { if (id === "app") throw new TypeError("first draw"); return get.call(this, id); }; }],
      ["the app's storage not opening", () => { IDBFactory.prototype.open = () => { throw new Error("no storage"); }; }]]) {
      const c2 = await browser.newContext({ serviceWorkers: "block" }), g2 = await c2.newPage(); await g2.addInitScript(how);
      const asked = g2.waitForRequest((r) => r.url().endsWith("/api/app-error"), { timeout: 8000 }).then((r) => r.postDataJSON(), () => null);
      await g2.goto(SITE + "/app/game/"); const b = await asked; check(b && b.kind === "crash" && !/first draw|no storage/.test(JSON.stringify(b)), `${what} is reported (${JSON.stringify(b)})`); await c2.close();
    }
    await g.evaluate(() => v14Fail({ code: "grades" })); await wait(600);
    check(alerts().length === n, "a call the coach has to fix (missing grades) isn't an error");
    const junk = await fetch(SITE + "/api/app-error", { method: "POST", body: JSON.stringify({ kind: "constructor", type: NAME }) });
    check(junk.status === 400 && alerts().length === n, "anything else posted there is refused");

    console.log("3. What an alert says");
    const all = alerts().map((m) => m.subject + m.text + m.html).join("\n");
    check(alerts().length > 0 && !all.includes("Zebediah") && !all.includes("Quill") && !/zeb@|cannot read|sk_test|whsec|re_test|Alerts [0-9a-f]{6}/.test(all), "no player, team or person's name, no address, no key, no error text in any of them");
    check(alerts().every((m) => m.to.length === 1 && m.to[0] === OWNER), "every one goes to the address in the setting");
    if (hasAlerts) {
      await db.query("update private.alerts set sent_at = now() - interval '61 minutes' where problem = 'email'");
      M.ctl.refuse = (m) => m.to[0] !== OWNER;
      const again = await one("an hour later the same problem is emailed again", /email didn't go out/i, contact, { times: 1 });
      check(again && /1 more time since/.test(again.text), "and says how many were kept back");
      M.ctl.refuse = null;
      // the alert's own email doesn't go out (twice): the next failure is emailed at once, not an hour later, and counts the lost one
      await db.query("delete from private.alerts"); M.ctl.refuse = (m) => m.to[0] === OWNER;
      await broken("alter table public.projections rename to projections_off", "alter table public.projections_off rename to projections", async () => {
        await cron("/api/projections/run"); await wait(4500); M.ctl.refuse = null;
        const next = await one("an alert the email service refused isn't lost for an hour", /projection run/i, async () => { await cron("/api/projections/run"); await wait(1500); }, { times: 1 });
        check(next && /[1-9]\d* more times? since/.test(next.text), "and the one that got lost is counted in it");
      });
      await wait(1500); n = alerts().length; await db.query("delete from private.alerts");
      [off, on] = fnOff("pc_alert_due(text)", "pc_alert_due");
      M.ctl.refuse = (m) => m.to[0] !== OWNER;
      await broken(off, on, () => one("with the hourly check itself down, this server keeps count", /email didn't go out/i, contact)); M.ctl.refuse = null;
      const anon = await fetch(S.API_URL + "/rest/v1/rpc/pc_alert_due", { method: "POST", headers: { apikey: S.PUBLISHABLE_KEY, authorization: `Bearer ${token}`, "content-type": "application/json" }, body: '{"what":"email"}' });
      check(anon.status === 403 || anon.status === 401 || anon.status === 404, `a signed-in coach can't use the hourly check (${anon.status})`);
    } else check(false, "the hourly limit exists");

    console.log("4. A page that breaks");
    await db.query("update public.organizations set billing_status = 'active' where id = $1", [org]); await db.query("update public.programs set status = 'active' where id = $1", [team]);
    await db.query("insert into public.pitchers (program_id, id, doc) values ($1, 'pit_bad', $2)", [team, { id: "pit_bad", name: "Broken Record", hand: "R", pitches: 5, updatedAt: 2 }]);
    const pc = await browser.newContext({ viewport: { width: 1180, height: 900 } }), p = await pc.newPage();
    await p.goto(SITE + "/login?next=/app"); const f = p.getByRole("form", { name: "Sign in" });
    await f.getByLabel("Email").fill(email); await f.getByLabel("Password").fill(PASS); await f.getByRole("button", { name: "Sign in" }).click(); await p.waitForURL((u) => u.pathname === "/app", { timeout: 15000 });
    await p.goto(SITE + `/app/t/${team}/roster/pit_bad`); await p.waitForLoadState("networkidle").catch(() => {});
    const t = await p.locator("body").innerText();
    check(/Something went wrong/.test(t) && /nothing you saved is lost/.test(t) && !/TypeError|digest|is not a function/i.test(t), `the portal: a plain page (${t.split("\n").filter(Boolean).slice(0, 3).join(" | ")})`);
    check(await p.getByRole("button", { name: "Try again" }).count() === 1 && await p.getByRole("link", { name: "Your teams" }).count() === 1, "with Try again and a way back to Your teams");
    await p.screenshot({ path: path.join(ROOT, "web/tests/screens/error-page.png") });
    const sc = await browser.newContext({ viewport: { width: 1180, height: 900 } }), s = await sc.newPage();
    await s.addInitScript(() => { const boom = function () { throw new Error("boom"); }; window.matchMedia = boom; });
    await s.goto(SITE + "/"); await wait(1500);
    const st = await s.locator("body").innerText();
    check(/Something went wrong/.test(st) && await s.getByRole("link", { name: "Back to PitchIQ" }).count() === 1 && !/boom/.test(st), `the public site: the same plain page (${st.split("\n").filter(Boolean).slice(0, 2).join(" | ").slice(0, 120)})`);
  } catch (e) { fails++; console.error(e); console.error(webLog.slice(-2500)); }
  finally {
    await browser.close(); web.kill(); await F.close(); await M.close();
    await db.query("delete from public.programs where org_id = $1", [org]).catch(() => {}); await db.query("delete from public.organizations where id = $1", [org]).catch((e) => console.warn("clean-up", e.message)); await db.query("delete from auth.users where id = $1", [uid]).catch(() => {});
    if (hasAlerts) await db.query("delete from private.alerts").catch(() => {});
    await db.end();
  }
  console.log(fails ? `\n${fails} of ${checks} alert check(s) FAILED` : `\nall ${checks} alert checks passed`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
