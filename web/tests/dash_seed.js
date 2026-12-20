/*
 * TEST DATA ONLY. The pitcher dashboard's seed (analytics job A1) for the LOCAL Supabase: simulated games, never a real
 * pitcher. Resets the local database (like the e2e tests), then makes one organization "TEST DATA (simulated)", a team,
 * four simulated pitchers from v14/analytics/a1/sim_games.js (every event marked sim: true, every upload file named
 * SIM_TEST_...), their TrackMan uploads, and these accounts (password test-pass-1234):
 *   coach@test.local   head coach of the team
 *   player@test.local  Sim Pitcher 14 (the full pitcher)
 *   newbie@test.local  Sim Pitcher 40 (one outing of 7 pitches: the empty state)
 *   other@test.local   head coach of a different team (sees nothing of this one)
 * and a public recap link made by player@test.local. A2 adds four History pitchers (v14/analytics/a2/sim_history.js, TEST
 * DATA): Sim Pitcher 50 (a planted 6-inch sweeper-to-gyro slider change on Apr 1, no mark), 51 (a changeup marked by the
 * coach on Mar 25, no uploads), 52 (a single bullpen upload) and 53 (nothing). Writes web/tests/screens/dash_seed.json
 * (ignored by git).
 * Refuses to run unless the Supabase API and database are on 127.0.0.1 or localhost. Never shared, never production.
 *   node web/tests/dash_seed.js
 */
const { Client } = require("pg");
const path = require("path"), fs = require("fs"), { execFileSync } = require("child_process");
const { standardSet } = require("../../v14/analytics/a1/sim_games.js");
const { historySet } = require("../../v14/analytics/a2/sim_history.js");
const { waitForSchema } = require("./schema_wait.js");

const ROOT = path.join(__dirname, "../.."), CLI = ["-y", "supabase@2.122.1"], PASS = "test-pass-1234";
const npx = (args, o = {}) => execFileSync("npx", [...CLI, ...args], { cwd: ROOT, shell: process.platform === "win32", ...o });
const status = () => JSON.parse(npx(["status", "-o", "json"], { stdio: ["ignore", "pipe", "ignore"] }).toString());
const local = (u) => /^https?:\/\/(127\.0\.0\.1|localhost)[:/]/.test(u) || /^postgres(ql)?:\/\/[^@]*@(127\.0\.0\.1|localhost)[:/]/.test(u);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  let S = status();
  if (!local(S.API_URL) || !local(S.DB_URL)) throw new Error("refusing to run against a non-local Supabase: " + S.API_URL);
  console.log("(resetting the local database: migrations applied fresh)");
  npx(["db", "reset", "--local"], { stdio: ["ignore", "ignore", "inherit"] });
  S = status();
  if (!local(S.API_URL) || !local(S.DB_URL)) throw new Error("refusing to run against a non-local Supabase: " + S.API_URL);
  const API = S.API_URL, PUB = S.PUBLISHABLE_KEY, SECRET = S.SECRET_KEY;
  // F2 (Drew's ruling 2, Dec 20; test setup only): wait until the API has reloaded after the reset, so the first call
  // can't fail with PGRST202 "not in the schema cache"; every function this seed calls is waited for
  await waitForSchema(API, SECRET, ["pc_create_org", "pc_create_team", "pc_push", "pc_invite", "pc_accept_invite", "pc_share_create", "pc_share_sections", "pc_pitch_version_mark"]);
  const db = new Client({ connectionString: S.DB_URL }); await db.connect();
  // Twelfth set, ruling 7 (Dec 20; test setup only): the wait above can pass while the API is still reloading after the
  // reset (two seeds in the eleventh set's final runs saw the functions listed, then PGRST202 on their first function call). So any
  // setup call answered "not in the schema cache" (PGRST202: the function was not run) is tried again every 500 ms, for
  // about 60 seconds from that call's first such answer, then the seed stops with a clear message.
  const CACHE_LIMIT_MS = 60000;
  const http = async (method, url, { key = PUB, token, body } = {}) => {
    let cacheT0 = null, cacheRetries = 0, busy = 0;
    for (;;) {
      const res = await fetch(API + url, { method, headers: { apikey: key, authorization: `Bearer ${token || key}`, "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
      const json = await res.json().catch(() => null);
      if ((res.status === 503 || res.status === 502) && busy++ < 30) { await wait(500); continue; }
      if (json && json.code === "PGRST202") {
        if (cacheT0 === null) { cacheT0 = Date.now(); cacheRetries = 0; console.log(`(PGRST202 "not in the schema cache" on ${method} ${url}: retrying until the API has reloaded)`); }
        if (Date.now() - cacheT0 >= CACHE_LIMIT_MS) {
          throw new Error(`the API still answered "not in the schema cache" (PGRST202) for ${method} ${url} ${Math.round(CACHE_LIMIT_MS / 1000)} s after its first such answer (${cacheRetries} retries). ` +
            "Check the local Supabase is running (npx supabase status), then run the seed again. Last answer: " + JSON.stringify(json));
        }
        cacheRetries++; await wait(500); continue;
      }
      if (cacheT0 !== null) { console.log(`(schema cache caught up: ${method} ${url} answered after ${cacheRetries} retries, ${Date.now() - cacheT0} ms)`); cacheT0 = null; }
      if (!res.ok) throw new Error(`${method} ${url}: ${res.status} ${JSON.stringify(json)}`);
      return json;
    }
  };
  const U = {}, tokens = {};
  for (const n of ["coach", "player", "newbie", "other"]) U[n] = (await http("POST", "/auth/v1/admin/users", { key: SECRET, body: { email: `${n}@test.local`, password: PASS, email_confirm: true } })).id;
  const tokenOf = async (n) => tokens[n] || (tokens[n] = (await http("POST", "/auth/v1/token?grant_type=password", { body: { email: `${n}@test.local`, password: PASS } })).access_token);
  const rpc = async (n, fn, args = {}) => http("POST", `/rest/v1/rpc/${fn}`, { token: await tokenOf(n), body: args });
  const ver = (fs.readFileSync(path.join(__dirname, "../lib/legal.ts"), "utf8").match(/LEGAL_VERSION = "([^"]+)"/) || [])[1];
  if (!ver) throw new Error("LEGAL_VERSION not found in web/lib/legal.ts");
  for (const id of Object.values(U)) for (const d of ["terms", "privacy"]) await db.query("insert into public.legal_acceptances (user_id, doc, version, via) values ($1, $2, $3, 'portal') on conflict do nothing", [id, d, ver]);

  // ---------------------------------------------------------------- organizations and teams (TEST DATA)
  const org = await rpc("coach", "pc_create_org", { name: "TEST DATA (simulated) Baseball", level: "hs" });
  const team = await rpc("coach", "pc_create_team", { org, name: "Sim Varsity (TEST DATA)", level: "hs", timezone: "America/New_York", join_as: "head" });
  const orgO = await rpc("other", "pc_create_org", { name: "TEST DATA Other School", level: "hs" });
  const teamO = await rpc("other", "pc_create_team", { org: orgO, name: "Other Varsity (TEST DATA)", level: "hs", timezone: "America/New_York", join_as: "head" });
  const inAYear = new Date(Date.now() + 300 * 86400000).toISOString();
  for (const o of [org, orgO]) {
    await db.query("update public.organizations set billing_status = 'active', subscription_status = 'active', subscription_quantity = 1, period_ends_at = $2 where id = $1", [o, inAYear]);
    await db.query("update public.programs set status = 'active' where org_id = $1", [o]);
  }

  const t0 = Date.UTC(2026, 4, 1);
  const push = async (who, p, tbl, rows) => {
    for (let i = 0; i < rows.length; i += 100) {
      const r = await http("POST", "/rest/v1/rpc/pc_push", { token: await tokenOf(who), body: { p, tbl, rows: rows.slice(i, i + 100).map((x) => ({ createdAt: t0, updatedAt: t0, ...x })) } });
      if (r.rejected && r.rejected.length) throw new Error(`${tbl}: ${JSON.stringify(r.rejected).slice(0, 400)}`);
    }
  };
  const OURS = "tea_sim_ours_0000000000000001", OPP = "tea_sim_opp_00000000000000001";
  await push("coach", team, "teams", [{ id: OURS, name: "Sim Varsity (TEST DATA)", isOurs: true, level: "hs" }, { id: OPP, name: "Sim Opponents (TEST DATA)", isOurs: false, level: "hs", notes: "" }]);
  const hist = historySet(0);
  const set = [...standardSet(0), ...hist];
  const NUM = { pit_sim14: "14", pit_sim22: "22", pit_sim31: "31", pit_sim40: "40", pit_sim50: "50", pit_sim51: "51", pit_sim52: "52", pit_sim53: "53" };
  const TYPE = { FB: "Four-seam", SL: "Slider", CB: "Curveball", CH: "Changeup", SI: "Sinker" };
  const SHAPE = { FB: "rides", SL: "gyro", CB: "12-6", CH: "fade", SI: "run" };
  await push("coach", team, "pitchers", set.map((p) => ({ id: p.id, teamId: OURS, name: p.name, number: NUM[p.id], hand: p.hand, role: p.id === "pit_sim31" ? "RP" : "SP",
    slot: "three-quarter", notes: "TEST DATA: simulated pitcher", pitchLimit: "", useLearned: true,
    pitches: p.pitches.map((x) => ({ id: x.id, type: TYPE[x.kind], name: x.name, kind: x.kind, shape: SHAPE[x.kind], grade: 3, command: 3, feel: 0.6, active: true,
      strike_grade: x.strike_grade, confidence_grade: x.confidence_grade, strike_confirmed: true })) })));
  const games = set.flatMap((p) => p.games.map((g) => ({ id: g.id, date: g.date, level: "hs", inputs: 3, logLoc: true, radar: false, status: "final", time: "16:00", sim: true,
    opponentId: OPP, staffIds: [p.id], starterId: p.id, lineup: [], catcherId: null, deviceId: "dev_sim_test_0001", setup: { engine: "v14", home: true, innings: 7, extrasRunner: false, umpSeed: "normal" } })));
  await push("coach", team, "games", games);
  const events = set.flatMap((p) => p.events);
  await push("coach", team, "events", events);

  // ---------------------------------------------------------------- TrackMan uploads (straight into the tables; the site's upload path is not under test here)
  let upN = 0;
  // A2's History pitchers carry their uploads flat (files + rows); put them in A1's shape
  for (const h of hist) h.uploads = h.files.map((f) => ({ upload: f, pitches: h.uploads.filter((x) => x.upload_id === f.id) }));
  for (const p of set) for (const u of p.uploads) {
    await db.query("insert into public.uploads (id, program_id, pitcher_id, uploaded_by, source, session_type, session_date, file_name, n_pitches) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)",
      [u.upload.id, team, p.id, U.coach, u.upload.source, u.upload.session_type, u.upload.session_date, u.upload.file_name, u.upload.n_pitches]);
    for (const x of u.pitches) {
      await db.query(`insert into public.upload_pitches (upload_id, idx, program_id, pitcher_id, pitch_type, kind, velo_mph, ivb_in, hb_in, spin_rpm, rel_height_ft, rel_side_ft, extension_ft,
        plate_x_ft, plate_z_ft, balls, strikes, res, contact, batter_side, excluded, reason, developing) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23)`,
        [u.upload.id, x.idx, team, p.id, x.pitch_type, x.kind, x.velo_mph, x.ivb_in, x.hb_in, x.spin_rpm, x.rel_height_ft, x.rel_side_ft, x.extension_ft, x.plate_x_ft, x.plate_z_ft,
          x.balls, x.strikes, x.res, x.contact, x.batter_side, x.excluded, x.reason, x.developing]);
      upN++;
    }
  }

  // ---------------------------------------------------------------- players, and a public recap link
  const invite = (pitcher) => rpc("coach", "pc_invite", { p: team, member_role: "player", pitcher, invite_email: null, under13: false });
  await rpc("player", "pc_accept_invite", { tok: await invite("pit_sim14") });
  await rpc("newbie", "pc_accept_invite", { tok: await invite("pit_sim40") });
  const share = await rpc("player", "pc_share_create", { p: team, pitcher: "pit_sim14", season: null });
  await rpc("player", "pc_share_sections", { tok: share, secs: { summary: true, heat: true, pitches: true, outings: true } });
  await db.query("update public.recap_shares set approved_at = now() where token = $1", [share]).catch(() => {});

  // ---------------------------------------------------------------- A2: version marks, through the real marking function as the coach
  for (const h of hist) for (const m of h.marks) await rpc("coach", "pc_pitch_version_mark", { p: team, pitcher: h.id, pitch: m.pitch_id, starts: m.starts_on, note: m.note, src: m.source });
  const pitchOf = (id, kind) => hist.find((h) => h.id === id).pitches.find((x) => x.kind === kind).id;
  const history = { planted: "pit_sim50", plantedPitch: pitchOf("pit_sim50", "SL"), manual: "pit_sim51", manualPitch: pitchOf("pit_sim51", "CH"), single: "pit_sim52", none: "pit_sim53",
    marks: hist.reduce((t, h) => t + h.marks.length, 0) };

  const out = { pass: PASS, history, testData: "simulated, local only", users: Object.fromEntries(Object.keys(U).map((k) => [k, { id: U[k], email: `${k}@test.local` }])),
    org, team, otherOrg: orgO, otherTeam: teamO, pitchers: Object.fromEntries(set.map((p) => [p.id, { name: p.name, games: p.games.length, pitches: p.events.length }])),
    full: "pit_sim14", newbie: "pit_sim40", shareToken: share, events: events.length, uploadPitches: upN };
  fs.mkdirSync(path.join(__dirname, "screens"), { recursive: true });
  fs.writeFileSync(path.join(__dirname, "screens/dash_seed.json"), JSON.stringify(out, null, 2));
  await db.end();
  console.log(`TEST DATA seeded (local only): team ${team}; ${set.length} simulated pitchers (${set.map((p) => `${p.name} ${p.events.length}`).join(", ")}); ${events.length} events; ${upN} upload pitches; share ${share.slice(0, 8)}...`);
  console.log("wrote web/tests/screens/dash_seed.json");
})().catch((e) => { console.error(e); process.exit(1); });
