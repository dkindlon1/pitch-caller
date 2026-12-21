/*
 * Demo world S1 spike U7 (throwaway; LOCAL only): can the game app call games for a college D3 team and a D1 team?
 *   node v14/seed/spikes/spike_college.js
 * Resets the local database; makes a D3 team and a D1 team with the app's own functions; for each:
 *   1. the V1.4 game app as it ships (no switch): sign in, add 2 pitchers and an opponent, try to start a game;
 *   2. for comparison only, the V1.3 test mode the existing season seed uses (window.PC_V13_LEVELS = true, "Never set
 *      in use"): chart one game, and record which engine called it;
 *   3. the daily cron (reports, then the projection job) with a local CRON_SECRET;
 *   4. the portal as the team's coach: the team page and one pitcher's dashboard (Now, History, any Projected).
 * Changes nothing in the app. Writes v14/seed/spikes/out/s1c.json, s1c.server.log; screenshots to the scratch folder
 * given by SHOTS (not committed). Mail off. No key or password printed.
 */
"use strict";
const fs = require("fs"), path = require("path");
const L = require("./spike_lib");
const OUT = path.join(__dirname, "out"), SHOTS = process.env.SHOTS || null, PORT = 3232;
fs.mkdirSync(OUT, { recursive: true }); if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

const ARS = {
  A: { name: "Seed College Ace", hand: "R", number: "11", pitches: [{ type: "Four-seam", name: "Fastball", kind: "FB", shape: "ride", velo: 89, grade: 4, command: 3, feel: 0.75 },
    { type: "Slider", name: "Slider", kind: "SL", shape: "sweep", velo: 80, grade: 4, command: 3, feel: 0.7 }, { type: "Changeup", name: "Changeup", kind: "CH", shape: "fade", velo: 81, grade: 3, command: 3, feel: 0.6 }] },
  B: { name: "Seed College Pen", hand: "L", number: "29", pitches: [{ type: "Four-seam", name: "Fastball", kind: "FB", shape: "ride", velo: 86, grade: 3, command: 4, feel: 0.75 },
    { type: "Curveball", name: "Curveball", kind: "CB", shape: "loopy", velo: 74, grade: 4, command: 3, feel: 0.6 }] },
};
const OPP = { "Seed Opponent U": [["Ruiz", "R"], ["Chen", "L"], ["Patel", "R"], ["Okafor", "S"], ["Diaz", "L"], ["Larsen", "R"], ["Kim", "R"], ["Novak", "L"], ["Grant", "R"]] };
const TRUTH = { Fastball: { command: 2.8 }, Slider: { grade: 4 }, Curveball: { command: 2.6 } };
const at = (date, hh = "15:00") => new Date(`${date}T${hh}:00-05:00`);
const TEAMS = [
  { key: "d3", email: "spike-d3@example.test", org: "Seed: Spike College", team: "Seed Spike College D3", level: "college_d3", date: "2026-12-12" },
  { key: "d1", email: "spike-d1@example.test", org: "Seed: Spike D1", team: "Seed Spike D1", level: "college_d1", date: "2026-12-13" },
];

(async () => {
  const out = { hashesStart: L.hashes(), teams: {} };
  const st = await L.stack({ reset: true });
  for (const t of TEAMS) {
    try { const r = await L.coachTeam(st, t); t.id = r.team; t.orgId = r.org; out.teams[t.key] = { level: t.level, created: true }; }
    catch (e) { out.teams[t.key] = { level: t.level, created: false, error: String(e.message).slice(0, 300) }; }
  }
  const s = L.site(st, PORT); out.serverPid = s.pid;
  const browser = await L.chromium.launch();
  try {
    await s.ready(); await s.checkBuild();
    for (const t of TEAMS) {
      const o = out.teams[t.key]; if (!o.created) continue;
      // 1. the V1.4 app as it ships
      const pad = await L.ipad(browser, s, { seed: 31, at: at(t.date, "09:00"), blockReports: true });
      o.v14signIn = await L.signIn(pad.page, t.email, t.team);
      const ids = await L.roster(pad.page, { pitchers: ARS, opponents: OPP, level: t.level });
      o.ids = ids;
      const r = await L.playOne(pad.page, ids, { date: t.date, opp: "Seed Opponent U", start: "A" }, 0, { level: t.level, at: at(t.date), truth: TRUTH });
      o.v14game = { refused: !!r.refused, pre: r.pre, pitches: r.pitches || 0 };
      // what the game screen says
      await pad.page.evaluate(() => { S.view = "live"; save(); render(); }); await pad.page.waitForTimeout(400);
      o.v14screen = (await pad.page.locator("main").innerText().catch(() => "")).slice(0, 400);
      o.v14levelChoices = await pad.page.evaluate(() => typeof PCV14Game !== "undefined" ? ["hs", "travel", "college_d3", "college_d2", "college_d1", "mlb"].map((k) => [k, PCV14Game.isOn(k)]) : null);
      if (SHOTS) await pad.page.screenshot({ path: path.join(SHOTS, `s1c_${t.key}_v14_game.png`) });
      o.v14pageErrors = pad.errs; await pad.ctx.close();
      // 2. the V1.3 test mode (comparison only)
      const old = await L.ipad(browser, s, { seed: 32, at: at(t.date, "10:00"), v13: true, blockReports: true });
      o.v13signIn = await L.signIn(old.page, t.email, t.team);
      await old.page.waitForTimeout(1500);
      const r3 = await L.playOne(old.page, ids, { date: t.date, opp: "Seed Opponent U", start: "A", pen: "B", changeAt: 6, inputs: 2 }, 1, { level: t.level, at: at(t.date), truth: TRUTH });
      o.v13game = { refused: !!r3.refused, pre: r3.pre, pitches: r3.pitches || 0, sync: r3.sync, game: r3.game };
      o.v13pageErrors = old.errs; await old.ctx.close();
      console.log(`${t.key} (${t.level}): V1.4 app ${o.v14game.refused ? "REFUSED " + JSON.stringify(o.v14game.pre.blockers.map((b) => b.code)) : "charted " + o.v14game.pitches}; V1.3 test mode ${o.v13game.refused ? "refused" : "charted " + o.v13game.pitches + " pitches"}`);
    }
    // 3. the daily cron path
    const c0 = Date.now(), c = await s.cron(); out.cron = { status: c.status, ms: c.ms, body: c.body };
    for (const t of TEAMS) if (t.id) out.teams[t.key].projectionsAfterCron = await L.projectionsSettled(st.db, t.id, { since: c0, quiet: 4000, max: 30000 });
    // 4. the portal, as each coach
    for (const t of TEAMS) {
      const o = out.teams[t.key]; if (!o.created) continue;
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }); const pp = await ctx.newPage();
      const errs = []; pp.on("pageerror", (e) => errs.push(String(e)));
      await pp.goto(s.url + "/login"); await pp.getByLabel(/email/i).first().fill(t.email); await pp.getByLabel(/password/i).first().fill(L.PASS);
      await pp.getByRole("button", { name: /sign in|log in/i }).first().click(); await pp.waitForURL(/\/app/, { timeout: 15000 }).catch(() => {});
      const view = async (url, shot) => { const r = await pp.goto(s.url + url); await pp.waitForLoadState("networkidle").catch(() => {}); const text = await pp.locator("main").innerText().catch(() => "");
        if (SHOTS && shot) await pp.screenshot({ path: path.join(SHOTS, shot), fullPage: true });
        return { url: url.replace(t.id, "<team>"), status: r.status(), chars: text.length, has: Object.fromEntries(["Projected", "If he improved", "Estimate", "Pitch versions", "not enough yet", "Strike", "K/BB", "Now", "History", "turned off"].map((w) => [w, text.split(w).length - 1])), head: text.slice(0, 300) }; };
      o.portal = { team: await view(`/app/t/${t.id}`, `s1c_${t.key}_team.png`), dashboard: await view(`/app/t/${t.id}/roster/${o.ids.pitchers.A}/dashboard`, `s1c_${t.key}_dashboard.png`), errors: errs };
      await ctx.close();
    }
  } finally {
    await browser.close(); await s.stop(); out.serverStopped = s.web.exitCode !== null || s.web.killed;
    fs.writeFileSync(path.join(OUT, "s1c.server.log"), s.log);
  }
  out.failureLines = s.log.split(/\r?\n/).filter((l) => /error|fail|refused|unhandled|exception/i.test(l));
  out.db = (await st.db.query(`select p.name team, p.level, coalesce(e.doc->>'type','pitch') t, e.doc->'v'->>'engine' v13_engine, e.doc->'v14'->>'engine' v14_engine, e.v14_bundle is not null has_bundle, e.v14_source src, count(*)::int n
    from public.events e join public.programs p on p.id = e.program_id group by 1,2,3,4,5,6,7 order by 1,3`)).rows;
  out.games = (await st.db.query("select p.name team, g.doc->>'level' level, g.doc->>'status' status, (g.doc->>'pitches')::int pitches, g.doc->'setup'->>'engine' setup_engine from public.games g join public.programs p on p.id = g.program_id order by 1")).rows;
  out.projections = (await st.db.query("select p.name team, count(x.*)::int n from public.programs p left join public.projections x on x.program_id = p.id group by 1 order by 1")).rows;
  out.hashesEnd = L.hashes();
  await st.db.end();
  fs.writeFileSync(path.join(OUT, "s1c.json"), JSON.stringify(out, null, 2) + "\n");
  console.log("events: " + JSON.stringify(out.db));
  console.log("games: " + JSON.stringify(out.games));
  console.log("projections: " + JSON.stringify(out.projections) + "; cron " + JSON.stringify(out.cron && { status: out.cron.status, ms: out.cron.ms }));
  for (const t of TEAMS) { const o = out.teams[t.key]; if (o.portal) console.log(`${t.key} portal: team ${o.portal.team.status}, dashboard ${o.portal.dashboard.status} ${JSON.stringify(o.portal.dashboard.has)}; errors ${o.portal.errors.length}`); }
  console.log(`server failure lines: ${out.failureLines.length}; server pid ${out.serverPid} stopped: ${out.serverStopped}`);
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
