/*
 * The hitter page's floating "Save scouting" bar never covers a control: at phone and iPad sizes, with a change waiting to
 * be saved, every control is brought into view the way the keyboard does it (focus) and checked to be on top at its own
 * middle; and the bar itself isn't under the phone's menu. Needs the built site and the local Supabase; it makes its own
 * account and team, and puts them away again.
 *   node web/tests/save_bar_e2e.js
 */
const { chromium } = require("playwright");
const { Client } = require("pg");
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const { serve } = require("./serve");
const ROOT = path.join(__dirname, "../.."), PORT = 3251, SITE = `http://localhost:${PORT}`, PASS = "test-pass-1234", TAG = Date.now().toString(36);
const SIZES = [["iPhone SE", 375, 667], ["iPhone 15", 393, 852], ["iPad mini upright", 744, 1133], ["iPad mini on its side", 1133, 744], ["iPad upright", 820, 1180], ["iPad on its side", 1180, 820], ["laptop", 1280, 900]];
let fails = 0;
const check = (ok, msg) => { console.log((ok ? "  ok   " : "  FAIL ") + msg); if (!ok) fails++; };
(async () => {
  const S = JSON.parse(execFileSync("npx", ["-y", "supabase@2.122.1", "status", "-o", "json"], { cwd: ROOT, stdio: ["ignore", "pipe", "ignore"] }).toString());
  if (!/127\.0\.0\.1|localhost/.test(S.API_URL)) throw new Error("refusing to run against a non-local Supabase: " + S.API_URL);
  const db = new Client({ connectionString: S.DB_URL }); await db.connect();
  const api = async (url, { key = S.PUBLISHABLE_KEY, token, body }) => { const r = await fetch(S.API_URL + url, { method: "POST", headers: { apikey: key, authorization: `Bearer ${token || key}`, "content-type": "application/json" }, body: JSON.stringify(body) }); const j = await r.json().catch(() => null); if (!r.ok) throw new Error(`${url}: ${r.status} ${JSON.stringify(j)}`); return j; };
  const email = `bar-${TAG}@test.local`, uid = (await api("/auth/v1/admin/users", { key: S.SECRET_KEY, body: { email, password: PASS, email_confirm: true } })).id;
  const token = (await api("/auth/v1/token?grant_type=password", { body: { email, password: PASS } })).access_token;
  const org = await api("/rest/v1/rpc/pc_create_org", { token, body: { name: `Bar ${TAG}`, level: "hs" } });
  const team = await api("/rest/v1/rpc/pc_create_team", { token, body: { org, name: `Bar ${TAG}`, level: "hs", timezone: "America/New_York", join_as: "head" } });
  await db.query("update public.organizations set billing_status = 'active' where id = $1", [org]); await db.query("update public.programs set status = 'active' where id = $1", [team]);
  await db.query("insert into public.teams (program_id, id, doc) values ($1, 'tea_opp', $2)", [team, { id: "tea_opp", name: "Rivals", isOurs: false, updatedAt: 1 }]);
  await db.query("insert into public.hitters (program_id, id, doc) values ($1, 'hit_1', $2)", [team, { id: "hit_1", name: "Test Hitter", bats: "R", teamId: "tea_opp", updatedAt: 1 }]);
  const web = serve(PORT, { SUPABASE_URL: S.API_URL, SUPABASE_PUBLISHABLE_KEY: S.PUBLISHABLE_KEY, SUPABASE_SERVICE_ROLE_KEY: S.SECRET_KEY, SITE_URL: SITE }, { stdio: "ignore" });
  await web.ready();
  const browser = await chromium.launch(), shots = path.join(__dirname, "screens"); fs.mkdirSync(shots, { recursive: true });
  try {
    const ctx = await browser.newContext({ hasTouch: true }), p = await ctx.newPage();
    await p.goto(SITE + "/login"); const f = p.getByRole("form", { name: "Sign in" });
    await f.getByLabel("Email").fill(email); await f.getByLabel("Password").fill(PASS); await f.getByRole("button", { name: "Sign in" }).click(); await p.waitForURL((u) => u.pathname === "/app", { timeout: 15000 });
    for (const [name, width, height] of SIZES) {
      await p.setViewportSize({ width, height });
      await p.goto(`${SITE}/app/t/${team}/opponents/tea_opp/hitters/hit_1`, { waitUntil: "networkidle" });
      await p.locator(".op-cell:not([disabled])").first().click();
      await p.locator(".op-save.stuck").waitFor({ timeout: 8000 });
      const r = await p.evaluate(async () => {
        document.documentElement.style.scrollBehavior = "auto";
        const bar = document.querySelector(".op-save.stuck"), covered = []; let n = 0;
        const frame = () => new Promise((x) => requestAnimationFrame(() => requestAnimationFrame(x)));
        const on = (el) => { const b = el.getBoundingClientRect(), t = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !t ? "off the screen" : el.contains(t) || t.contains(el) && !t.closest(".op-save") || t.closest("label")?.contains(el) ? "" : t.closest(".op-save") ? "the Save bar" : t.closest(".pq-dock") ? "the menu" : t.className || t.tagName; };
        const list = [...document.querySelectorAll("main button, main input, main select, main textarea, main a, main summary")].filter((e) => !e.disabled && e.type !== "hidden" && e.offsetParent && !bar.contains(e) && getComputedStyle(e).visibility !== "hidden");
        for (const dir of [list, [...list].reverse()]) {   // going down the page, then back up
          window.scrollTo(0, dir === list ? 0 : document.body.scrollHeight); await frame();
          for (const e of dir) { n++; e.focus({ preventScroll: true }); e.scrollIntoView({ block: "nearest" }); await frame(); const by = on(e); if (/Save bar|menu/.test(by)) covered.push(`${(e.getAttribute("aria-label") || e.textContent || e.name || e.tagName).trim().slice(0, 24)} by ${by}`); }
        }
        window.scrollTo(0, 200); await frame();
        const b = bar.querySelector("button"), hidden = on(b);
        return { n, covered, hidden };
      });
      check(r.n > 40 && !r.covered.length, `${name} (${width}x${height}): none of the ${r.n / 2} controls ends up under the bar${r.covered.length ? `; ${r.covered.length} do: ${r.covered.slice(0, 4).join(", ")}` : ""}`);
      check(!r.hidden, `${name}: the bar's own button is in the clear${r.hidden ? ` (under ${r.hidden})` : ""}`);
      await p.screenshot({ path: path.join(shots, `save-bar-${width}x${height}.png`) });
    }
  } catch (e) { fails++; console.error(e); }
  finally { await browser.close(); web.kill(); await db.query("delete from public.programs where org_id = $1", [org]); await db.query("delete from public.organizations where id = $1", [org]); await db.query("delete from auth.users where id = $1", [uid]); await db.end(); }
  console.log(fails ? `\n${fails} save bar check(s) FAILED` : "\nall save bar checks passed");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
