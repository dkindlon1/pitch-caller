/*
 * Firebase readiness 6 and 7: work the site does after its answer (Next's after()) is lost if the server stops, so a
 * daily job has to pick each piece up; and Vercel's and Google's daily jobs may both run on the same day. Each part
 * starts real work, kills the server in the middle of it (no warning, the worst case), starts it again and runs the daily
 * jobs as the scheduler would. The fake email service keeps every email it accepted, so "once" is counted there.
 * Needs the built site and the local Supabase; it seeds the local database itself (web/tests/dash_seed.js, TEST DATA).
 *   node web/tests/stop_halfway_e2e.js          (SITE_IMAGE=... runs it against the Firebase bundle, see serve.js)
 */
const { chromium } = require("playwright");
const { Client } = require("pg");
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const fake = require("./fake_stripe"), fakeMail = require("./fake_resend"), { serve } = require("./serve");
const ROOT = path.join(__dirname, "../.."), PORT = 3241, PORT2 = 3242, SITE = `http://localhost:${PORT}`, SITE2 = `http://localhost:${PORT2}`;
const FAKE_PORT = 12141, MAIL_PORT = 12142, WHSEC = "whsec_test_halfway", CRON = "cron-secret-for-tests", OWNER = "owner-alerts@test.local";
let fails = 0, checks = 0;
const check = (ok, msg) => { checks++; console.log((ok ? "  ok   " : "  FAIL ") + msg); if (!ok) fails++; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 60000) => { for (let t = Date.now(); Date.now() - t < ms; await wait(250)) if (await fn()) return true; return false; };

(async () => {
  execFileSync(process.execPath, [path.join(__dirname, "dash_seed.js")], { cwd: ROOT, stdio: ["ignore", "ignore", "inherit"] });
  const S = JSON.parse(execFileSync("npx", ["-y", "supabase@2.122.1", "status", "-o", "json"], { cwd: ROOT, stdio: ["ignore", "pipe", "ignore"] }).toString());
  if (!/127\.0\.0\.1|localhost/.test(S.API_URL)) throw new Error("refusing to run against a non-local Supabase: " + S.API_URL);
  const seed = JSON.parse(fs.readFileSync(path.join(__dirname, "screens/dash_seed.json"), "utf8")), T = seed.team;
  const db = new Client({ connectionString: S.DB_URL }), lock = new Client({ connectionString: S.DB_URL }); await db.connect(); await lock.connect();
  const q = async (sql, a) => (await db.query(sql, a)).rows;
  const org = (await q("select org_id from public.programs where id = $1", [T]))[0].org_id;
  await q("update public.organizations set billing_status = 'active', stripe_customer_id = 'cus_half', stripe_subscription_id = 'sub_half' where id = $1", [org]);
  const F = await fake.start({ port: FAKE_PORT, webhookUrl: `${SITE}/api/stripe/webhook`, secret: WHSEC }), M = await fakeMail.start({ port: MAIL_PORT });
  const start = async (port = PORT) => { const w = serve(port, { SUPABASE_URL: S.API_URL, SUPABASE_PUBLISHABLE_KEY: S.PUBLISHABLE_KEY, SUPABASE_SERVICE_ROLE_KEY: S.SECRET_KEY, SITE_URL: `http://localhost:${port}`, CRON_SECRET: CRON,
    STRIPE_SECRET_KEY: "sk_test_fake_e2e", STRIPE_WEBHOOK_SECRET: WHSEC, STRIPE_PRICE_ID: "price_team_year", STRIPE_FAKE_API: `http://localhost:${FAKE_PORT}`,
    RESEND_API_KEY: "re_test_fake_e2e", RESEND_FAKE_API: `http://127.0.0.1:${MAIL_PORT}`, EMAIL_FROM: "PitchIQ <data@test.local>", ALERT_EMAIL: OWNER, CONTACT_TO: OWNER }, { stdio: "ignore" });
    await w.ready(); return w; };
  let web = await start(), web2 = null;
  const restart = async () => { web.kill(); await web.gone(); web = await start(); };
  // a killed server leaves dead connections in this process's pool: a call that fails on one is made again
  const again = async (fn) => { for (let i = 0; ; i++) try { return await fn(); } catch (e) { if (i > 4) throw e; await wait(200); } };
  const cron = (p, site = SITE) => again(() => fetch(site + p, { headers: { authorization: `Bearer ${CRON}` } })).then((r) => r.status);
  const daily = async (site = SITE) => [await cron("/api/cron/retention", site), await cron("/api/reports/run", site)];
  const mails = () => M.inbox.filter((m) => m.to[0] !== OWNER);
  const count = () => { const c = {}; for (const m of mails()) { const k = `${m.to[0]} | ${m.subject}`; c[k] = (c[k] || 0) + 1; } return c; };
  const once = () => Object.values(count()).every((n) => n === 1);
  const lapse = (created) => again(async () => { const r = (await (await fetch(`http://localhost:${FAKE_PORT}/test/send`, { method: "POST", body: JSON.stringify({ type: "invoice.payment_failed", created,
    object: { id: "in_x", object: "invoice", customer: "cus_half", billing_reason: "subscription_cycle", status: "open", parent: { type: "subscription_details", subscription_details: { subscription: "sub_half", metadata: { org_id: org } } } } }) })).json()).result; if (r !== "applied") throw new Error(`Stripe's event: ${r}`); return r; });
  const unlock = () => q("update public.organizations set billing_status = 'active', billing_changed_at = null where id = $1", [org]);
  const exps = () => q("select e.*, u.email from public.exports e join auth.users u on u.id = e.user_id where e.org_id = $1", [org]);
  // hold everything that touches one table, while fn runs
  const held = async (table, fn) => { await lock.query("begin"); await lock.query(`lock table ${table} in access exclusive mode`); try { return await fn(); } finally { await lock.query("rollback"); } };
  // the time an unfinished email waits before a later run takes it over has passed
  const people = 3;   // the coach, and the two pitchers with accounts
  const later = async () => { for (const t of ["exports", "report_mail"]) await q(`update public.${t} set claimed_at = claimed_at - interval '11 minutes' where ${t === "exports" ? "email_status" : "status"} = 'sending'`).catch(() => {}); };
  const nowS = () => Math.floor(Date.now() / 1000);
  // a finished game, just now, thrown by one pitcher: its emails are owed to the coach (and the pitcher, if he has an account)
  const game = async (id, pid) => {
    await q("insert into public.games (program_id, id, doc) select $1, $2::text, (doc - 'deletedAt') || jsonb_build_object('id', $2::text, 'date', to_char(now(), 'YYYY-MM-DD'), 'status', 'final', 'endedAt', $3::bigint, 'pitches', 3) from public.games where program_id = $1 order by id limit 1", [T, id, Date.now() + 1000]);
    await q("insert into public.events (program_id, id, doc) select $1, $2 || '_' || e.id, e.doc || jsonb_build_object('id', $2 || '_' || e.id, 'gameId', $2::text) from (select * from public.events where program_id = $1 and pitcher_id = $3 and type = 'pitch' order by id limit 3) e", [T, id, pid]);
  };
  const reportMails = (id) => q("select * from public.report_mail where program_id = $1 and ref = $2 order by email", [T, id]);

  try {
    console.log("1. A lapse: the server stops before any export is built");
    let at = nowS() - 60;
    await held("public.exports", async () => { check(await lapse(at) === "applied", "Stripe has its answer"); await wait(1500); web.kill(); await web.gone(); });
    check((await exps()).length === 0 && mails().length === 0, "(the server stopped: nothing was built or sent)");
    web = await start();
    let st = await daily(); let ex = await exps();
    check(st.every((s) => s === 200) && ex.length === people && ex.every((e) => e.email_status === "sent"), `the daily jobs (${st}) build and send all of them (${ex.length} exports: ${[...new Set(ex.map((e) => e.email_status))]})`);
    check(mails().length === ex.length && once(), `one email each (${mails().length})`);
    await daily(); check(mails().length === ex.length, "the next day's jobs send nothing more");

    console.log("2. A lapse: the server stops while an email is on its way");
    for (const [what, how] of [["the email service had taken it", "hang"], ["the email service never got it", "drop"]]) {
      await unlock(); await q("delete from public.exports where org_id = $1", [org]); M.inbox.length = 0; M.keys.clear();
      let hit = 0; M.ctl[how] = () => ++hit === 2;   // the second person's
      await lapse(at += 1); const there = await until(() => hit >= 2, 40000); await wait(300); web.kill(); await web.gone(); M.ctl[how] = null;
      const cut = (await exps()).filter((e) => e.email_status !== "sent");
      if (!there) check(false, `${what}: the second email was never tried, so nothing was stopped halfway`);
      web = await start(); await daily();
      check(mails().length <= cut.length + 2, `${what}: a run straight afterwards leaves the unfinished one alone or finishes it once (${mails().length} emails)`);
      await later(); await daily(); ex = await exps();
      check(ex.length === people && ex.every((e) => e.email_status === "sent") && mails().length === ex.length && once(), `${what}: a later daily job finishes it, one email each (${ex.length} exports ${[...new Set(ex.map((e) => e.email_status))]}, ${mails().length} emails)`);
    }
    await unlock();

    console.log("3. Outing reports: the server stops while an email is on its way");
    for (const [i, [what, how]] of [["the email service had taken it", "hang"], ["the email service never got it", "drop"]].entries()) {
      M.inbox.length = 0; M.keys.clear(); const g = `gam_halfway00000000000000${i}`; await game(g, "pit_sim14");
      let hit = 0; M.ctl[how] = () => ++hit === 1;
      fetch(SITE + "/api/reports/run", { headers: { authorization: `Bearer ${CRON}`, connection: "close" } }).catch(() => {}); await until(() => hit >= 1, 30000); await wait(300); web.kill(); await web.gone(); M.ctl[how] = null;
      web = await start(); await later(); await daily();
      const rows = await reportMails(g);
      check(rows.length === 2 && rows.every((r) => r.status === "sent") && mails().length === 2 && once(), `${what}: the daily job finishes it, the pitcher and the coach get one each (${rows.map((r) => r.status)}, ${mails().length} emails)`);
    }

    console.log("3b. The email service itself has a bad moment");
    for (const [i, how, what] of [[2, "broke", "it took each email, then answered 502"], [3, "busy", "too many at once (429)"]]) {
      M.inbox.length = 0; M.keys.clear(); const g = `gam_halfway00000000000000${i}`; await game(g, "pit_sim14");
      M.ctl[how] = (m) => m.to[0] !== OWNER; await cron("/api/reports/run"); M.ctl[how] = null;
      await later(); await cron("/api/reports/run"); const rows = await reportMails(g);
      check(rows.length === 2 && rows.every((r) => r.status === "sent") && mails().length === 2 && once(), `reports, ${what}: the next run finishes them, one each (${rows.map((r) => r.status)}, ${mails().length} emails)`);
    }
    // a key the service doesn't know (a placeholder, as on staging Dec 23, 2026): nothing is lost, and the site says so
    {
      M.inbox.length = 0; M.keys.clear(); const g = "gam_halfway000000000000004"; await game(g, "pit_sim14"); M.ctl.badKey = true;
      await cron("/api/reports/run"); let rows = await reportMails(g);
      check(rows.length === 2 && rows.every((r) => r.status === "no_provider") && !mails().length, `a refused key: the reports are kept as not sent yet, not as failed (${rows.map((r) => r.status)})`);
      const c = await again(() => fetch(SITE + "/api/contact", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "Test", email: "a@test.local", role: "Head coach", level: "High school", org: "", message: "A test message." }) }));
      check(c.status === 503 && /can't send messages yet/.test((await c.json()).error), `the contact form says plainly that it can't send (${c.status})`);
      // a parent asked to approve a link, while the key was refused; and another whose link is gone by now
      const kid = (await q("select id from public.pitchers p where program_id = $1 and id <> 'pit_sim14' and deleted_at is null and not exists (select 1 from public.minors m where m.program_id = p.program_id and m.pitcher_id = p.id) order by id limit 1", [T]))[0].id;
      await q("insert into public.minor_guardians (program_id, pitcher_id, parent_email) values ($1, $2, 'parent-halfway@test.local')", [T, kid]);
      const toks = (await q("insert into public.recap_shares (program_id, pitcher_id, revoked_at) values ($1, $2, null), ($1, $2, now()) returning token", [T, kid])).map((r) => r.token);
      for (const t of toks) await q("insert into public.report_mail (program_id, kind, ref, pitcher_id, email, status) values ($1, 'share_request', $2, $3, 'parent-halfway@test.local', 'no_provider')", [T, t, kid]);
      M.ctl.badKey = false; await cron("/api/reports/run");
      check(!mails().length, `the same server leaves the owed ones alone for ten minutes after a refusal (${mails().length} emails)`);
      await restart(); await cron("/api/cron/retention");
      const asked = mails().filter((m) => m.to[0] === "parent-halfway@test.local");
      check(asked.length === 1, `a good key: the parent is asked once, about the link that still waits (${asked.length})`);
      await q("delete from public.report_mail where kind = 'share_request' and ref = any($1)", [toks]); await q("delete from public.recap_shares where token = any($1)", [toks]); await q("delete from public.minor_guardians where program_id = $1 and pitcher_id = $2", [T, kid]);
      for (let i = M.inbox.length - 1; i >= 0; i--) if (M.inbox[i].to[0] === "parent-halfway@test.local") M.inbox.splice(i, 1);
      await cron("/api/reports/run"); rows = await reportMails(g);   // a new key comes with a new rollout
      check(rows.length === 2 && rows.every((r) => r.status === "sent") && mails().length === 2 && once(), `a good key: they go out, one each (${rows.map((r) => r.status)}, ${mails().length} emails)`);
    }
    // it may have gone out (a 502), then the key is refused, then a day passes: never sent on a guess
    {
      const g = "gam_halfway000000000000005"; await game(g, "pit_sim14"); await q("delete from public.exports where org_id = $1", [org]); M.inbox.length = 0; M.keys.clear();
      M.ctl.broke = (m) => m.to[0] !== OWNER; await cron("/api/reports/run"); await lapse(nowS()); await until(async () => (await exps()).length === people && mails().length === people + 2, 40000); await wait(800); M.ctl.broke = null;
      const states = async () => [...(await reportMails(g)).map((r) => r.status), ...(await exps()).map((e) => e.email_status)];
      await later(); M.ctl.badKey = true; await restart(); await unlock(); await cron("/api/reports/run"); await restart();
      await q("update public.organizations set billing_status = 'locked', billing_changed_at = (select max(lapse_at) from public.exports where org_id = $1) where id = $1", [org]); await cron("/api/cron/retention"); let s = await states();
      check(s.length === people + 2 && s.every((x) => x === "sending"), `an email that may have gone out stays unfinished when the key is refused afterwards (${s})`);
      M.ctl.badKey = false; M.keys.clear(); await restart();
      for (const t of ["exports", "report_mail"]) await q(`update public.${t} set claimed_at = now() - interval '25 hours', key_at = now() - interval '25 hours' where ${t === "exports" ? "email_status" : "status"} = 'sending'`);
      await daily(); await unlock(); await cron("/api/reports/run"); s = await states();
      check(mails().length === people + 2 && s.every((x) => x === "unsure"), `a day later, with a good key, nobody gets it twice (${mails().length} emails; ${s})`);
      await q("delete from private.alerts where problem like 'email_unsure%'");   // the owner hears of a problem once an hour: part 6 checks this one again
    }
    await q("delete from public.exports where org_id = $1", [org]); M.inbox.length = 0; M.keys.clear();
    // a lapse while the key is refused: the files are kept, and each email goes out once with a good key
    {
      M.ctl.badKey = true; await restart(); await lapse(nowS()); await until(async () => (await exps()).length === people && (await exps()).every((e) => e.email_status === "no_provider"), 40000); const was = (await exps()).map((e) => e.email_status);
      M.ctl.badKey = false; await daily(); const paused = mails().length; await restart(); await daily(); const ex = await exps();
      check(was.length === people && was.every((x) => x === "no_provider") && paused === 0 && ex.every((e) => e.email_status === "sent") && mails().length === people && once(), `a lapse with a refused key: ${was}; then a good one: sent, one each (${mails().length} emails)`);
      await unlock(); await q("delete from public.exports where org_id = $1", [org]); M.inbox.length = 0; M.keys.clear();
    }
    M.ctl.broke = (m) => m.to[0] !== OWNER; await lapse(nowS()); await until(async () => (await exps()).length === people && mails().length === people, 40000); await wait(800); M.ctl.broke = null;
    await later(); await daily(); { const ex = await exps(); check(ex.length === people && ex.every((e) => e.email_status === "sent") && mails().length === people && once(), `exports, the same 502: finished, one email each (${ex.map((e) => e.email_status)}, ${mails().length} emails)`); }
    await unlock();

    console.log("4. Projections: the server stops halfway");
    const proj = async (p) => (await q("select 1 from public.projections where program_id = $1 and pitcher_id = $2", [T, p])).length === 1;
    const token = (await (await fetch(`${S.API_URL}/auth/v1/token?grant_type=password`, { method: "POST", headers: { apikey: S.PUBLISHABLE_KEY, "content-type": "application/json" }, body: JSON.stringify({ email: "coach@test.local", password: seed.pass }) })).json()).access_token;
    await until(() => proj("pit_sim14")); await wait(2000);
    await q("delete from public.projections where program_id = $1", [T]);
    await held("public.projections", async () => {
      const r = await again(() => fetch(SITE + "/api/reports/run", { method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify({ team: T }) }));
      check(r.status === 200, "End game's sync has its answer"); await wait(1500); web.kill(); await web.gone(); });
    check(!(await proj("pit_sim14")), "(the server stopped: nothing was stored)");
    web = await start(); await cron("/api/reports/run");
    check(await until(() => proj("pit_sim14")) && await until(() => proj("pit_sim51")), "the daily job stores every pitcher's");

    // one server answers everyone on Firebase: the job must not hold it (it did, for 17 seconds, on 2 CPUs)
    const n = async () => (await q("select count(*)::int n from public.projections where program_id = $1", [T]))[0].n;
    const stored = (await q(`select count(*)::int n from public.pitchers p where p.program_id = $1 and p.deleted_at is null and not exists (select 1 from public.purged x where x.program_id = p.program_id and x.pitcher_id = p.id)
      and (not exists (select 1 from public.minors m where m.program_id = p.program_id and m.pitcher_id = p.id) or exists (select 1 from public.guardian_consents c where c.program_id = p.program_id and c.pitcher_id = p.id))`, [T]))[0].n;
    await restart();   // so nothing from the run above is still going
    await q("delete from public.projections where program_id = $1", [T]); await cron("/api/projections/run");
    let slow = 0, asked = 0; const began = Date.now(), all = async () => (await n()) >= stored;
    while (!(await all()) && asked < 400 && Date.now() - began < 90000) { const t = Date.now(); await again(() => fetch(SITE + "/login")).then((r) => r.text()); slow = Math.max(slow, Date.now() - t); asked++; }
    check(await all() && slow < 3000, `people get their pages while it computes ${stored} pitchers' (${asked} asked for, the slowest ${slow} ms)`);

    console.log("5. An upload's review saved, then the server stops");
    await restart(); await q("delete from public.projections where program_id = $1 and pitcher_id = 'pit_sim14'", [T]);
    const up = (await q("select id from public.uploads where program_id = $1 and pitcher_id = 'pit_sim14' order by created_at limit 1", [T]))[0].id;
    const b = await chromium.launch(), page = await (await b.newContext()).newPage();
    await page.goto(SITE + "/login"); await page.getByLabel("Email").first().fill("player@test.local"); await page.getByLabel("Password").first().fill(seed.pass);
    await page.getByRole("button", { name: "Sign in" }).click(); await page.waitForURL(/\/app/, { timeout: 30000 });
    await page.goto(`${SITE}/app/me/${T}/pit_sim14/uploads/${up}`, { waitUntil: "networkidle" });
    await held("public.projections", async () => { await page.locator('form[aria-label="Review pitches"] button[type="submit"]').click(); await wait(4000); web.kill(); await web.gone(); });
    await b.close(); check(!(await proj("pit_sim14")), "(the server stopped: his projection wasn't stored)");
    web = await start(); await cron("/api/reports/run");
    check(await until(() => proj("pit_sim14")), "the daily job stores it");

    console.log("6. Vercel's and Google's daily jobs on the same day, at the same moment");
    web2 = await start(PORT2); M.inbox.length = 0; M.keys.clear();
    await q("delete from public.exports where org_id = $1", [org]);
    await game("gam_halfway000000000000009", "pit_sim14");
    let both = await Promise.all([daily(SITE), daily(SITE2)]);
    const rep = await reportMails("gam_halfway000000000000009");
    check(both.flat().every((s) => s === 200) && rep.length === 2 && rep.every((r) => r.status === "sent") && mails().length === 2 && once(), `reports: both hosts' jobs answer 200 (${both.flat()}), one email each (${mails().length} for ${rep.length})`);
    M.inbox.length = 0;
    await held("public.exports", async () => { await lapse(at += 1); await wait(1000); web.kill(); await web.gone(); });   // a lapse nobody finished
    web = await start(); both = await Promise.all([daily(SITE), daily(SITE2)]); ex = await exps();
    check(both.flat().every((s) => s === 200) && ex.length === people && ex.every((e) => e.email_status === "sent") && mails().length === ex.length && once(), `a lapse's exports: the same (${both.flat()}; ${mails().length} emails for ${ex.length} exports)`);
    await q("update public.exports set email_status = 'failed' where org_id = $1", [org]); M.inbox.length = 0;   // emails that failed, retried by both at once
    await q("update public.exports set attempt = attempt + 1 where org_id = $1", [org]).catch(() => {});
    await Promise.all([daily(SITE), daily(SITE2)]);
    check(mails().length === ex.length && once(), `failed emails, retried by both hosts at once, go out once each (${mails().length} for ${ex.length})`);
    // an email nobody can be sure about any more (Resend remembers a key for 24 hours) is never sent on a guess
    M.inbox.length = 0; await q("update public.exports set email_status = 'sending', claimed_at = now() - interval '25 hours', key_at = now() - interval '25 hours' where org_id = $1", [org]).catch(() => {});
    await daily(); ex = await exps();
    check(mails().length === 0 && ex.every((e) => e.email_status === "unsure") && M.inbox.some((m) => m.to[0] === OWNER), `a day-old unfinished email isn't sent again on a guess; the owner is told (${[...new Set(ex.map((e) => e.email_status))]})`);
  } catch (e) { fails++; console.error(e); }
  finally { web.kill(); if (web2) web2.kill(); await F.close(); await M.close(); await lock.end(); await db.end(); }
  console.log(fails ? `\n${fails} of ${checks} stop-halfway check(s) FAILED` : `\nall ${checks} stop-halfway checks passed`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
