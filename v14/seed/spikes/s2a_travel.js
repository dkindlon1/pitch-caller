/*
 * Demo world S2a (trial, LOCAL only): one Rivers travel game end to end, next to one high school game with the same
 * seeds, so any difference between the two levels shows. Resets the local database. Mail off (no RESEND_API_KEY).
 *   node v14/seed/spikes/s2a_travel.js
 * The travel game: "Seed: Rivers Travel" / "Seed: Rivers 16U" (level travel), the V1.4 app (no V1.3 switch), the
 * iPad's clock on 2026-12-12, the messiness options on, the app's own reports POST after the sync, then its projections.
 * Writes v14/seed/spikes/out/s2a.json and s2a.server.log. No key or password printed.
 */
"use strict";
const fs = require("fs"), path = require("path");
const L = require("./spike_lib");
const OUT = path.join(__dirname, "out"); fs.mkdirSync(OUT, { recursive: true });

const ARS = {
  Ace: { name: "Seed Ace", hand: "R", number: "21", pitches: [{ type: "Four-seam", name: "Fastball", kind: "FB", shape: "ride", velo: 78, grade: 4, command: 3, feel: 0.75 },
    { type: "Slider", name: "Slider", kind: "SL", shape: "sweep", velo: 68, grade: 4, command: 3, feel: 0.7 }, { type: "Changeup", name: "Changeup", kind: "CH", shape: "fade", velo: 70, grade: 3, command: 3, feel: 0.6 }] },
  Pen: { name: "Seed Pen", hand: "L", number: "45", pitches: [{ type: "Four-seam", name: "Fastball", kind: "FB", shape: "ride", velo: 74, grade: 3, command: 3, feel: 0.7 },
    { type: "Curveball", name: "Curveball", kind: "CB", shape: "loopy", velo: 62, grade: 3, command: 3, feel: 0.65 }] },
};
const TRUTH = { Fastball: { command: 2.8 }, Slider: { grade: 4 }, Curveball: {}, Changeup: {} };
const OPP = { "Seed Trial Opp": [["Ruiz", "R"], ["Chen", "L"], ["Patel", "R"], ["Okafor", "S"], ["Diaz", "L"], ["Larsen", "R"], ["Kim", "R"], ["Novak", "L"], ["Grant", "R"]] };
const G1 = { date: "2026-12-12", opp: "Seed Trial Opp", start: "Ace", pen: "Pen", changeAt: 5, pNoLoc: 0.15, pNoContact: 0.25 };
const at = (date, hh = "18:30") => new Date(`${date}T${hh}:00-05:00`);

(async () => {
  const out = { runStart: new Date().toISOString(), hashesStart: L.hashes(), runs: {} };
  const st = await L.stack({ reset: true });
  const teams = {
    travel: await L.coachTeam(st, { email: "s2a.rivers@example.test", org: "Seed: Rivers Travel", team: "Seed: Rivers 16U", level: "travel" }),
    hs: await L.coachTeam(st, { email: "s2a.hs@example.test", org: "Seed: Trial School", team: "Seed: Trial HS", level: "hs" }),
  };
  const s = L.site(st, 3232); out.serverPid = s.pid;
  const browser = await L.chromium.launch();
  try {
    await s.ready(); await s.checkBuild();
    for (const lv of ["travel", "hs"]) {
      const email = lv === "travel" ? "s2a.rivers@example.test" : "s2a.hs@example.test", teamName = lv === "travel" ? "Seed: Rivers 16U" : "Seed: Trial HS";
      const pad = await L.ipad(browser, s, { seed: 2026, at: at(G1.date, "09:00"), cryptoSeed: 77 });
      const signIn = await L.signIn(pad.page, email, teamName);
      const ids = await L.roster(pad.page, { pitchers: ARS, opponents: OPP, level: lv });
      const g0 = Date.now(), n0 = pad.reportsCalls.length;
      const r = await L.playOne(pad.page, ids, G1, 0, { level: lv, at: at(G1.date), truth: TRUTH });
      for (let k = 0; k < 120 && pad.reportsCalls.length === n0; k++) await L.wait(250);
      const proj = await L.projectionsSettled(st.db, teams[lv].team, { since: g0 });
      const setup = await pad.page.evaluate(() => ({ level: S.setup.level, innings: S.setup.innings, extrasRunner: S.setup.extrasRunner, v14: v14On(), staff: S.setup.staff.length }));
      out.runs[lv] = { signIn, setup, pre: r.pre, pitches: r.pitches, located: r.located, game: r.game, sync: r.sync, ms: Date.now() - g0,
        reports: pad.reportsCalls.map((x) => ({ blocked: x.blocked, status: x.status, ms: x.ms, body: x.body })), projections: proj, pageErrors: pad.errs };
      await pad.ctx.close();
    }
  } finally {
    await browser.close(); await s.stop(); out.serverStopped = s.web.exitCode !== null || s.web.killed;
    fs.writeFileSync(path.join(OUT, "s2a.server.log"), s.log);
  }
  out.failureLines = s.log.split(/\r?\n/).filter((l) => /error|fail|refused|unhandled|exception/i.test(l));
  for (const lv of ["travel", "hs"]) {
    const t = teams[lv].team, q = async (sql) => (await st.db.query(sql, [t])).rows;
    out.runs[lv].db = {
      game: (await q("select doc->>'level' level, doc->>'status' status, (doc->>'pitches')::int pitches, doc->'setup'->>'engine' setup_engine, doc->>'schedInnings' sched_innings, doc->>'inning' inning from public.games where program_id = $1"))[0],
      eventTypes: await q("select coalesce(doc->>'type','pitch') t, count(*)::int n from public.events where program_id = $1 group by 1 order by 1"),
      engines: await q("select doc->'v'->>'app' app, doc->'v'->>'engine' v13, doc->'v14'->>'engine' v14, left(v14_bundle,8) bundle, v14_source source, count(*)::int n from public.events where program_id = $1 and coalesce(doc->>'type','pitch')='pitch' group by 1,2,3,4,5 order by 6 desc"),
      eventKeys: (await q("select array_agg(distinct k order by k) keys from public.events, jsonb_object_keys(doc) k where program_id = $1"))[0].keys,
      gameKeys: (await q("select array_agg(distinct k order by k) keys from public.games, jsonb_object_keys(doc) k where program_id = $1"))[0].keys,
      gaps: (await q("select count(*)::int pitches, count(*) filter (where doc->>'locCell' is null)::int no_cell, count(*) filter (where doc->>'result'='play')::int in_play, count(*) filter (where doc->>'result'='play' and doc->>'contact' is null)::int in_play_no_contact from public.events where program_id = $1 and coalesce(doc->>'type','pitch')='pitch'"))[0],
      packs: (await q("select count(*)::int n from public.packs where program_id = $1"))[0].n,
      learned: (await q("select count(*)::int n from public.learned where program_id = $1"))[0].n,
      pitchers: (await q("select count(*)::int n, count(*) filter (where deleted_at is null)::int live from public.pitchers where program_id = $1"))[0],
      projections: await q("select pitcher_id is not null has_pitcher, count(*)::int n, count(*) filter (where built_at is not null)::int built from public.projections where program_id = $1 group by 1"),
      outcome_findings: (await q("select count(*)::int n from public.outcome_findings where program_id = $1"))[0].n,
      peak_baselines: (await q("select count(*)::int n from public.peak_baselines where program_id = $1"))[0].n,
      opp_suggestions: (await q("select count(*)::int n from public.opp_suggestions where program_id = $1"))[0].n,
    };
  }
  // the same seeds on both levels: do the per-pitch calls match?
  const sum = async (t) => (await st.db.query("select (doc->>'n')::int n, doc->>'pitch' pitch, doc->>'quad' quad, doc->>'result' result, doc->>'thrown' thrown from public.events where program_id = $1 and coalesce(doc->>'type','pitch')='pitch' order by (doc->>'ts')::bigint, (doc->>'n')::int", [t])).rows;
  const a = await sum(teams.travel.team), b = await sum(teams.hs.team);
  let same = 0; for (let i = 0; i < Math.min(a.length, b.length); i++) if (JSON.stringify(a[i]) === JSON.stringify(b[i])) same++; else break;
  out.samePrefix = { travel: a.length, hs: b.length, identicalLeadingPitches: same };
  out.hashesEnd = L.hashes();
  await st.db.end();
  fs.writeFileSync(path.join(OUT, "s2a.json"), JSON.stringify(out, null, 2) + "\n");
  for (const lv of ["travel", "hs"]) {
    const r = out.runs[lv];
    console.log(`${lv}: signIn ${JSON.stringify(r.signIn && { level: r.signIn.level, v14: r.signIn.v14 })}; setup ${JSON.stringify(r.setup)}; blockers ${JSON.stringify(r.pre.blockers)}; ${r.pitches} pitches; reports ${JSON.stringify(r.reports.map((x) => [x.status, x.ms]))}; page errors ${r.pageErrors.length}`);
    console.log(`  db ${JSON.stringify(r.db)}`);
  }
  console.log(`same seeds, leading identical pitches: ${JSON.stringify(out.samePrefix)}`);
  console.log(`server failure lines: ${out.failureLines.length}; server pid ${out.serverPid} stopped: ${out.serverStopped}`);
  console.log(`hashes start: ${out.hashesStart}\nhashes end:   ${out.hashesEnd}`);
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
