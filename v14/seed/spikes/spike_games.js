/*
 * Demo world S1 spikes U1, U2, U3, U8 (throwaway; LOCAL only). Resets the local database, makes one high school team
 * ("Seed Spike HS"), and charts games through the real game app (V1.4, the frozen engine) with app/chart_driver.js.
 *   node v14/seed/spikes/spike_games.js --label s1b --jobs none
 *   node v14/seed/spikes/spike_games.js --label s1f_pergame --jobs pergame      (the app's own POST after each sync + the cron GET after each game)
 *   node v14/seed/spikes/spike_games.js --label s1f_end --jobs end              (the app's POST blocked; one cron GET after the last game)
 *   node v14/seed/spikes/spike_games.js --label s1d --games 1 --messy           (no landing tap 15%, no contact on a ball in play 25%)
 *   node v14/seed/spikes/spike_games.js --label s1e --games 1 --days-ago 40 --people --jobs pergame   (the iPad's clock 40 days back; a player, an invite, a note)
 * Writes v14/seed/spikes/out/<label>.json and <label>.server.log. Mail off. No key or password printed.
 */
"use strict";
const fs = require("fs"), path = require("path");
const L = require("./spike_lib");

const arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i < 0 ? d : process.argv[i + 1] === undefined || process.argv[i + 1].startsWith("--") ? true : process.argv[i + 1]; };
const LABEL = arg("label", "spike"), JOBS = arg("jobs", "none"), NG = +arg("games", 3), MESSY = !!arg("messy", false), DAYS = +arg("days-ago", 0), PORT = +arg("port", 3231);
const OUT = path.join(__dirname, "out"); fs.mkdirSync(OUT, { recursive: true });
const CSEED = arg("crypto-seed", null) === null ? null : +arg("crypto-seed");   // S1f: seed the page's crypto.getRandomValues (harness only)
const PEOPLE = !!arg("people", false), PLAYER = "spikeplayer@example.test";
const EMAIL = "spikecoach@example.test", TEAM = "Seed Spike HS", LEVEL = "hs";

const ARS = {
  Ace: { name: "Seed Ace", hand: "R", number: "21", pitches: [{ type: "Four-seam", name: "Fastball", kind: "FB", shape: "ride", velo: 84, grade: 4, command: 3, feel: 0.75 },
    { type: "Slider", name: "Slider", kind: "SL", shape: "sweep", velo: 74, grade: 4, command: 3, feel: 0.7 }, { type: "Changeup", name: "Changeup", kind: "CH", shape: "fade", velo: 76, grade: 3, command: 3, feel: 0.6 }] },
  Lefty: { name: "Seed Lefty", hand: "L", number: "34", pitches: [{ type: "Four-seam", name: "Fastball", kind: "FB", shape: "ride", velo: 80, grade: 3, command: 4, feel: 0.75 },
    { type: "Curveball", name: "Curveball", kind: "CB", shape: "loopy", velo: 66, grade: 4, command: 3, feel: 0.6 }, { type: "Changeup", name: "Changeup", kind: "CH", shape: "fade", velo: 72, grade: 3, command: 3, feel: 0.6 }] },
  Pen: { name: "Seed Pen", hand: "R", number: "45", pitches: [{ type: "Sinker", name: "Sinker", kind: "SI", shape: "sink", velo: 82, grade: 3, command: 3, feel: 0.7 },
    { type: "Slider", name: "Slider", kind: "SL", shape: "tight", velo: 73, grade: 3, command: 3, feel: 0.65 }] },
};
const TRUTH = { Fastball: { command: 2.8 }, Slider: { grade: 4 }, Curveball: { command: 2.6 }, Changeup: {}, Sinker: {} };
const OPP = { "Seed Lakeside": [["Ruiz", "R"], ["Chen", "L"], ["Patel", "R"], ["Okafor", "S"], ["Diaz", "L"], ["Larsen", "R"], ["Kim", "R"], ["Novak", "L"], ["Grant", "R"]],
  "Seed Riverton": [["Hayes", "R"], ["Silva", "L"], ["Burke", "R"], ["Tran", "R"], ["Moss", "L"], ["Reyes", "R"], ["Clark", "S"], ["Adler", "R"], ["Price", "L"]] };
const day = (d) => { const x = new Date(Date.UTC(2026, 11, 21)); x.setUTCDate(x.getUTCDate() - d); return x.toISOString().slice(0, 10); };
const BASE = [
  { date: "2026-12-10", opp: "Seed Lakeside", start: "Ace", pen: "Pen", changeAt: 6 },
  { date: "2026-12-12", opp: "Seed Riverton", start: "Lefty", pen: "Pen", changeAt: 5 },
  { date: "2026-12-15", opp: "Seed Lakeside", start: "Ace" },
];
// more than 3 games (S1f timing): one every 3 days from Sep 30, starters taking turns, the reliever in every other game
const GEN = (n) => Array.from({ length: n }, (_, i) => { const d = new Date(Date.UTC(2026, 8, 30 + 3 * i)); return { date: d.toISOString().slice(0, 10), opp: i % 2 ? "Seed Riverton" : "Seed Lakeside", start: i % 2 ? "Lefty" : "Ace", ...(i % 2 ? { pen: "Pen", changeAt: 5 } : {}) }; });
const GAMES = (NG > 3 ? GEN(NG) : BASE.slice(0, NG)).map((g, i) => Object.assign({}, g, DAYS ? { date: day(DAYS + 2 * (NG - 1 - i)) } : {}, MESSY ? { pNoLoc: 0.15, pNoContact: 0.25 } : {}));
const at = (date, hh = "18:30") => new Date(`${date}T${hh}:00-05:00`);

(async () => {
  const T = { start: Date.now() }, out = { label: LABEL, runStart: new Date().toISOString(), cryptoSeed: CSEED, jobs: JOBS, messy: MESSY, daysAgo: DAYS, games: [], cron: [], projections: [], hashesStart: L.hashes() };
  const st = await L.stack({ reset: true }); T.reset = Date.now();
  const { org, team } = await L.coachTeam(st, { email: EMAIL, org: "Seed: Spike School", team: TEAM, level: LEVEL });
  out.team = team; out.org = org;
  const s = L.site(st, PORT); out.serverPid = s.pid;
  const browser = await L.chromium.launch();
  try {
    await s.ready(); await s.checkBuild(); T.site = Date.now();
    const first = at(GAMES[0].date, "09:00");
    const pad = await L.ipad(browser, s, { seed: 2026, at: first, blockReports: JOBS !== "pergame", cryptoSeed: CSEED });
    out.signIn = await L.signIn(pad.page, EMAIL, TEAM);
    const ids = await L.roster(pad.page, { pitchers: ARS, opponents: OPP, level: LEVEL });
    out.ids = ids; T.roster = Date.now();
    if (PEOPLE) {   // S1e: a player linked to his pitcher (invite used), a pending pitching-coach invite (both through the app's functions, real time)
      const tok = await st.rpc(EMAIL, "pc_invite", { p: team, member_role: "player", pitcher: ids.pitchers.Ace, invite_email: null, under13: false });
      await st.user(PLAYER); await st.rpc(PLAYER, "pc_accept_invite", { tok });
      await st.rpc(EMAIL, "pc_invite", { p: team, member_role: "pitching", pitcher: null, invite_email: null, under13: false });
    }
    for (let i = 0; i < GAMES.length; i++) {
      const g = GAMES[i], g0 = Date.now(), nCalls = pad.reportsCalls.length;
      const r = await L.playOne(pad.page, ids, g, i, { level: LEVEL, at: at(g.date), truth: TRUTH });
      const rec = { n: i + 1, date: g.date, opp: g.opp, start: g.start, pen: g.pen || null, ms: Date.now() - g0, refused: !!r.refused, pre: r.pre, pitches: r.pitches, located: r.located, game: r.game, sync: r.sync };
      if (JOBS === "pergame") {
        // the app's own POST after the sync (fired by the page; wait for its answer), then the projections it started
        for (let k = 0; k < 120 && pad.reportsCalls.length === nCalls; k++) await L.wait(250);
        rec.appReports = pad.reportsCalls.slice(nCalls);
        const appAt = rec.appReports.length ? rec.appReports[0].at : g0;   // from the moment the app's call went out
        rec.appProjections = await L.projectionsSettled(st.db, team, { since: appAt });
        // then the daily cron path once (GET with the local CRON_SECRET: every team), and its projections
        const c0 = Date.now(), c = await s.cron(); rec.cron = { status: c.status, ms: c.ms, body: c.body };
        rec.cronProjections = await L.projectionsSettled(st.db, team, { since: c0 });
      }
      out.games.push(rec);
      console.log(`game ${i + 1} ${g.date}: ${r.refused ? "REFUSED " + JSON.stringify(r.pre.blockers) : `${r.pitches} pitches, sync ${JSON.stringify(r.sync)}, ${rec.ms} ms`}${rec.cron ? `; app POST ${JSON.stringify(rec.appReports.map((x) => [x.status, x.ms]))}; projections after it ${rec.appProjections.ms} ms; cron ${rec.cron.status} ${rec.cron.ms} ms; projections after it ${rec.cronProjections.ms} ms` : ""}`);
    }
    T.games = Date.now();
    if (JOBS === "end") {
      const c0 = Date.now(), c = await s.cron(); out.endCron = { status: c.status, ms: c.ms, body: c.body };
      out.endProjections = await L.projectionsSettled(st.db, team, { since: c0 });
      console.log(`one cron pass at the end: ${c.status} ${c.ms} ms; projections after it ${out.endProjections.ms} ms`);
    }
    T.jobs = Date.now();
    if (PEOPLE && out.games[0] && out.games[0].game) {   // S1e: a coach note on the first game, through the API as the coach (as the portal does)
      await st.http("POST", "/rest/v1/report_notes", { token: await st.tokenOf(EMAIL), body: { program_id: team, game_id: out.games[0].game.id, pitcher_id: ids.pitchers.Ace, scope: "outing", at_bat: null, body: "Seed spike note.", shared: true } });
    }
    out.appReportsCalls = pad.reportsCalls.map((x) => ({ blocked: x.blocked, status: x.status, ms: x.ms }));
    out.pageErrors = pad.errs;
    await pad.ctx.close();
  } finally {
    await browser.close();
    await s.stop(); out.serverStopped = s.web.exitCode !== null || s.web.killed;
    fs.writeFileSync(path.join(OUT, `${LABEL}.server.log`), s.log);
  }
  out.failureLines = s.log.split(/\r?\n/).filter((l) => /error|fail|refused|unhandled|exception/i.test(l));
  // what the database holds for this team
  const q = async (sql) => (await st.db.query(sql, [team])).rows;
  out.db = {
    games: (await q("select count(*)::int n from public.games where program_id = $1 and deleted_at is null"))[0].n,
    pitches: (await q("select count(*)::int n from public.events where program_id = $1 and deleted_at is null and coalesce(doc->>'type','pitch') = 'pitch'"))[0].n,
    events: (await q("select count(*)::int n from public.events where program_id = $1"))[0].n,
    eventTypes: await q("select coalesce(doc->>'type','pitch') t, count(*)::int n from public.events where program_id = $1 group by 1 order by 1"),
    engines: await q("select doc->'v'->>'app' app, doc->'v'->>'engine' v13_engine, doc->'v14'->>'engine' v14_engine, v14_bundle bundle, v14_source source, count(*)::int n from public.events where program_id = $1 and coalesce(doc->>'type','pitch') = 'pitch' group by 1,2,3,4,5 order by 6 desc"),
  };
  T.end = Date.now();
  out.timing = { resetMs: T.reset - T.start, siteMs: T.site - T.reset, rosterMs: T.roster - T.site, gamesMs: T.games - T.roster, jobsMs: T.jobs - T.games, totalMs: T.end - T.start };
  out.hashesEnd = L.hashes();
  await st.db.end();
  fs.writeFileSync(path.join(OUT, `${LABEL}.json`), JSON.stringify(out, null, 2) + "\n");
  console.log(`db: ${out.db.games} games, ${out.db.pitches} pitches (${out.db.events} event rows); engines ${JSON.stringify(out.db.engines)}`);
  console.log(`timing: ${JSON.stringify(out.timing)}; server failure lines: ${out.failureLines.length}; page errors: ${out.pageErrors.length}`);
  console.log(`server pid ${out.serverPid} stopped: ${out.serverStopped}`);
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
