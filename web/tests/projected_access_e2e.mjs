// A3d: who sees Projected, against the LOCAL Supabase seeded by web/tests/dash_seed.js (TEST DATA) with the projection
// cache built (web/tests/projected_job_e2e.mjs leaves it built) and the local production server on 3120 for the page,
// link and PDF checks. Each read uses that person's own session, so the database's rule decides:
//   1. the team's coach sees every pitcher's Projected;
//   2. switch off: the pitcher (and the parent signed in as him) sees nothing, and the card is not drawn at all;
//   3. switch on: he sees only his own, never another pitcher's;
//   4. another team's coach and a signed-out visitor see nothing (and, signed out, the coach's dashboard URL shows no Projected);
//   5. a college team shows nothing, even with rows stored and the switch on;
//   6. the public recap (its database output and its page), the signed-out link's PDF and the player's own PDFs are
//      byte-identical with the switch off, on, and after the job runs; none of them says Projected.
//   node --conditions=react-server web/tests/projected_access_e2e.mjs [--url http://localhost:3120]
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import zlib from "node:zlib";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { loadProjected } from "../lib/projected_view.ts";
const require = createRequire(import.meta.url);
const { createClient } = require("@supabase/supabase-js");
const { Client } = require("pg");
const { chromium } = require("playwright");
const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (n, d) => { const i = process.argv.indexOf(n); return i < 0 ? d : process.argv[i + 1]; };
const URL_ = arg("--url", "http://localhost:3120");
if (!/^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(URL_)) throw new Error("local servers only");
const seed = JSON.parse(fs.readFileSync(path.join(here, "screens/dash_seed.json"), "utf8"));
const S = JSON.parse(execFileSync("npx", ["-y", "supabase@2.122.1", "status", "-o", "json"], { cwd: path.join(here, "../.."), shell: process.platform === "win32", stdio: ["ignore", "pipe", "ignore"] }).toString());
if (!/^https?:\/\/(127\.0\.0\.1|localhost)[:/]/.test(S.API_URL) || !/@(127\.0\.0\.1|localhost)[:/]/.test(S.DB_URL)) throw new Error("local Supabase only");
process.env.SUPABASE_URL = S.API_URL; process.env.SUPABASE_SERVICE_ROLE_KEY = S.SECRET_KEY;
const { storeProjections } = await import("../lib/projected_store.ts");

let pass = 0, fail = 0;
const check = (ok, what) => { if (ok) { pass++; console.log(`  ok   ${what}`); } else { fail++; console.log(`  FAIL ${what}`); } };
const sha = (b) => crypto.createHash("sha256").update(b).digest("hex");
const db = new Client({ connectionString: S.DB_URL }); await db.connect();
const T = seed.team, TO = seed.otherTeam;
const signIn = async (who) => { const c = createClient(S.API_URL, S.PUBLISHABLE_KEY, { auth: { persistSession: false } }); if (!who) return c; const { error } = await c.auth.signInWithPassword({ email: `${who}@test.local`, password: seed.pass }); if (error) throw error; return c; };
const coach = await signIn("coach"), player = await signIn("player"), newbie = await signIn("newbie"), other = await signIn("other"), anon = await signIn(null);
const rowsSeen = async (c, team = T) => { const r = await c.from("projections").select("pitcher_id").eq("program_id", team); if (r.error && r.error.code === "42501") return [];   /* refused outright (signed out: no grant) */ if (r.error) throw new Error(`projections read failed: ${r.error.message}`); return (r.data || []).map((x) => x.pitcher_id).sort(); };
// whether the team is switched on, as the dashboard gets it: the signed-in person's own pc_my_teams row (TeamRow.active)
const activeFor = async (c, team = T) => { const r = await c.rpc("pc_my_teams"); if (r.error) throw new Error(`pc_my_teams failed: ${r.error.message}`); return !!(r.data || []).find((t) => t.team_id === team)?.active; };
const setSwitch = (v) => db.query("update public.programs set projected_players = $2 where id = $1", [T, v]);
const PIDS = Object.keys(seed.pitchers).sort();
if ((await db.query("select count(*)::int n from public.projections where program_id = $1", [T])).rows[0].n !== PIDS.length) await storeProjections(T);
await setSwitch(false);

console.log("1. The team's coach");
check(JSON.stringify(await rowsSeen(coach)) === JSON.stringify(PIDS), `sees every pitcher's Projected (${PIDS.length})`);
const c14 = await loadProjected(coach, T, "hs", "pit_sim14", false, await activeFor(coach));
check(c14.show && c14.state === "result" && c14.data.levers.length > 0, "the card shows his result");
const c53 = await loadProjected(coach, T, "hs", "pit_sim53", false, await activeFor(coach));
check(c53.show && c53.state === "result" && c53.data.levers.every((l) => l.status === "not enough yet"), "a pitcher with nothing yet: the card with not enough yet");

console.log("2. Switch off: the pitcher and his parent");
check((await rowsSeen(player)).length === 0, "the pitcher reads no row at all");
check(JSON.stringify(await loadProjected(player, T, "hs", "pit_sim14", true, await activeFor(player))) === '{"show":false}', "the card is not drawn (show: false, no empty box)");
check((await rowsSeen(newbie)).length === 0, "nor another linked player");

console.log("3. Switch on: only his own");
await setSwitch(true);
check(JSON.stringify(await rowsSeen(player)) === '["pit_sim14"]', "the pitcher reads his own row only");
const p14 = await loadProjected(player, T, "hs", "pit_sim14", true, await activeFor(player));
check(p14.show && p14.state === "result" && JSON.stringify(p14.data) === JSON.stringify(c14.data), "his card shows the same result his coach sees");
const p22 = await player.from("projections").select("pitcher_id").eq("program_id", T).eq("pitcher_id", "pit_sim22");
check(!p22.error && (p22.data || []).length === 0, "asking for another pitcher's row by id returns nothing");
check(JSON.stringify(await rowsSeen(newbie)) === '["pit_sim40"]', "another linked player sees only his own");

console.log("4. Another team's coach, signed out");
check((await rowsSeen(other)).length === 0, "another team's coach reads nothing (switch on)");
check((await rowsSeen(anon)).length === 0, "a signed-out visitor reads nothing (switch on)");
const sw = await anon.from("programs").select("projected_players").eq("id", T);
check(!!sw.error || (sw.data || []).length === 0, `and can't read the switch (${sw.error ? "refused: " + sw.error.code : "no row"})`);

console.log("5. A college team shows nothing");
const orgC = (await db.query("select org_id from public.programs where id = $1", [T])).rows[0].org_id;
await db.query("update public.programs set level = 'college' where id = $1", [T]);
try {
check((await rowsSeen(coach)).length === 0 && (await rowsSeen(player)).length === 0, "the same team set to college: its coach and pitcher read nothing (rows stored, switch on)");
const lvl = (await db.query("select level from public.programs where id = $1", [T])).rows[0].level;
check(lvl === "college" && JSON.stringify(await loadProjected(coach, T, lvl, "pit_sim14", false, await activeFor(coach))) === '{"show":false}', "and the card is not drawn (level read back from the database)");
} finally { await db.query("update public.programs set level = 'hs' where id = $1", [T]); }
// travel is the other level the rule allows
await db.query("update public.programs set level = 'travel' where id = $1", [T]);
try { check((await rowsSeen(coach)).length === PIDS.length && (await rowsSeen(player)).join() === "pit_sim14", "set to travel: the coach reads every pitcher, the pitcher only his own (switch on)"); }
finally { await db.query("update public.programs set level = 'hs' where id = $1", [T]); }

console.log("5b. A billing-locked team shows no card (sixth set, ruling 4)");
await db.query("update public.organizations set billing_status = 'locked' where id = $1", [orgC]);
try {
  const ca = await activeFor(coach), pa = await activeFor(player);
  check(ca === false && pa === false, "the organization's billing locked: the team reads as switched off for its coach and its pitcher");
  check(JSON.stringify(await loadProjected(coach, T, "hs", "pit_sim14", false, ca)) === '{"show":false}', "the coach's card is not drawn for a pitcher with a full result (never \"not enough yet\")");
  check(JSON.stringify(await loadProjected(player, T, "hs", "pit_sim14", true, pa)) === '{"show":false}', "nor the pitcher's (switch on)");
} finally { await db.query("update public.organizations set billing_status = 'active' where id = $1", [orgC]); }
check((await activeFor(coach)) === true && (await loadProjected(coach, T, "hs", "pit_sim14", false, true)).show === true, "billing back on: the coach's card is back");

console.log("6. Public recap, links and PDFs");
const readLink = async () => { const { data, error } = await createClient(S.API_URL, S.SECRET_KEY, { auth: { persistSession: false } }).rpc("pc_public_recap", { tok: seed.shareToken }); if (error) throw error; return JSON.stringify(data); };
const b = await chromium.launch();
const pctx = await b.newContext(), page = await pctx.newPage();
await page.goto(URL_ + "/login");
await page.getByLabel("Email").first().fill("player@test.local"); await page.getByLabel("Password").first().fill(seed.pass);
await page.getByRole("button", { name: "Sign in" }).click(); await page.waitForURL(/\/app/, { timeout: 30000 });
const game = (await db.query("select game_id from public.events where program_id = $1 and pitcher_id = 'pit_sim14' and deleted_at is null and game_id is not null order by game_id limit 1", [T])).rows[0].game_id;
const season = (await db.query("select id from public.seasons where program_id = $1 order by start_date limit 1", [T])).rows[0]?.id;
const signedOut = await b.newContext();
// a PDF's content: every stream decompressed, the made-at and changed-at dates and the file id taken out (pdf-lib writes
// the current time; they change between two reads a second apart, nothing else does)
const pdfText = (buf) => {
  const t = buf.toString("latin1"), parts = [];
  let last = 0;
  for (const m of t.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)) {
    parts.push(t.slice(last, m.index));
    try { parts.push(zlib.inflateSync(Buffer.from(m[1], "latin1")).toString("latin1")); } catch { parts.push(m[1]); }
    last = m.index + m[0].length;
  }
  parts.push(t.slice(last));
  return parts.join("\n").replace(/\/(CreationDate|ModDate) *\([^)]*\)/g, "").replace(/\/ID *\[[^\]]*\]/g, "").replace(/startxref\s+\d+/g, "").replace(/\/Length \d+/g, "").replace(/\d{10} \d{5} [nf] ?/g, "")
    // the cross-reference table (a stream at the end): byte offsets, which move when the compressed dates change size
    .replace(/\/Type \/XRef[\s\S]*$/, "");
};
const pubPage = await signedOut.newPage();
const grab = async () => {
  const out = { link: await readLink() };
  // the page as a signed-out visitor sees it (its text; the HTML's streamed chunks arrive in a different order each time)
  const pub = await pubPage.goto(`${URL_}/r/${seed.shareToken}`, { waitUntil: "networkidle" }); out.page = await pubPage.locator("body").innerText();
  out.pageStatus = pub.status();
  const pubPdf = await signedOut.request.get(`${URL_}/r/${seed.shareToken}/pdf`); out.pdf = pdfText(Buffer.from(await pubPdf.body())); out.pdfStatus = pubPdf.status();
  const op = await pctx.request.get(`${URL_}/app/me/${T}/pit_sim14/outings/${game}/pdf`); out.outingPdf = pdfText(Buffer.from(await op.body())); out.outingStatus = op.status();
  if (season) { const rp = await pctx.request.get(`${URL_}/app/me/${T}/pit_sim14/recap/${season}/pdf`); out.recapStatus = rp.status(); out.recapPdf = rp.status() === 200 ? pdfText(Buffer.from(await rp.body())) : ""; }
  return out;
};
await setSwitch(false);
const g0 = await grab(), g0b = await grab();
check(g0.pageStatus === 200 && g0.pdfStatus === 200 && g0.outingStatus === 200, `the public page, its PDF and the player's outing PDF load (${g0.pageStatus}/${g0.pdfStatus}/${g0.outingStatus}; final recap PDF ${g0.recapStatus ?? "no season"})`);
const keys = Object.keys(g0).filter((k) => !/Status$/.test(k));
const firstDiff = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return i >= a.length && a.length === b.length ? "" : ` [${k0}] at ${i}: ${JSON.stringify(a.slice(Math.max(0, i - 60), i + 40))} vs ${JSON.stringify(b.slice(Math.max(0, i - 60), i + 40))}`; };
let k0 = "";
const why = keys.map((k) => { k0 = k; return firstDiff(g0[k], g0b[k]); }).join("");
check(keys.every((k) => g0[k] === g0b[k]), `two reads in a row are identical (${keys.join(", ")}), so the comparison below is fair${why}`);
await setSwitch(true);
const g1 = await grab();
await db.query("delete from public.projections where program_id = $1 and pitcher_id = 'pit_sim14'", [T]);
await storeProjections(T);
const g2 = await grab();
for (const k of keys) { k0 = k; check(g0[k] === g1[k] && g0[k] === g2[k], `${k}: byte-identical with the switch off, on, and after the job ran (sha ${sha(g0[k]).slice(0, 12)})${firstDiff(g0[k], g1[k])}${firstDiff(g0[k], g2[k])}`); }
check(!/projected|estimate/i.test(g0.page + g0.link), "the public page and link data never say Projected or Estimate");
const other404 = await (await b.newContext()).request.get(`${URL_}/app/t/${T}/roster/pit_sim14/dashboard`, { maxRedirects: 0 });
check(other404.status() !== 200 || !/Projected/.test(await other404.text()), `signed out, the coach's dashboard URL shows no Projected (${other404.status()})`);
await b.close();
await setSwitch(false);
await db.end();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
