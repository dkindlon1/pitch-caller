/*
 * Demo world S2c: build every game of the demo world through the real path. LOCAL Docker Supabase only; mail off.
 *   node v14/seed/build.js [--pilot] [--label NAME]
 * One command: resets the local database, makes the accounts, organizations and teams with the app's own functions,
 * dates the people (dating.js, A5: before any game, so report mail is owed as in real use), runs the under-13 steps
 * before 14U's first game (A19), sets up one iPad per team (the game app in a browser, signed in as that team's coach;
 * the sample pitchers deleted and "Our team" renamed, A7; roster, catchers and opponents through the app's own
 * database calls), then plays every game of v14/seed/schedule.json in date order on its team's iPad with the clock set
 * to the game's local time: grade changes before their game (A19), the driver (driver.js: messiness at the input, coach
 * picks A8, shake-offs, cross-ups), the game ended (next morning for one), the app's own sync and its reports request,
 * then the projections job settling. The offline game is synced the next day. Then the game dating step (dating.js,
 * S2d) unless --pilot.
 * --pilot: only the games through Oct 18 (first 3 weeks), every team; prints and writes the measured pitch-mix shares
 * of the HS and travel pitchers (v14/seed/mix_shares.json) and every team's game lengths; prints no story result.
 * Writes v14/seed/out/build_<label>.json (summary) and v14/seed/.local/build_<label>_log.json (every pitch's driver
 * log, with the true command used; git-ignored, large). Prints no key or password.
 */
"use strict";
const fs = require("fs"), path = require("path");
const L = require("./lib"), W = require("./world"), SCHED = require("./schedule");
const OUT = path.join(__dirname, "out"), LOCAL = path.join(__dirname, ".local");
const args = process.argv.slice(2), PILOT = args.includes("--pilot"), LABEL = (args[args.indexOf("--label") + 1] && args.includes("--label")) ? args[args.indexOf("--label") + 1] : PILOT ? "pilot" : "main";
const PORT = 3240;
const log = (...a) => console.log(...a);

// ------------------------------------------------------------------ the plan
const schedTxt = fs.readFileSync(path.join(__dirname, "schedule.json"), "utf8");
const plan = JSON.parse(schedTxt);
if (JSON.stringify(SCHED.build(), null, 1) + "\n" !== schedTxt) throw new Error("schedule.json is not what schedule.js builds from world.js: run node v14/seed/schedule.js");
const ONLY = args.includes("--only") ? args[args.indexOf("--only") + 1].split(",") : null;   // debugging: only these game ids
const games = (PILOT ? plan.games.filter((g) => g.date <= W.WINDOW.first3End) : plan.games).filter((g) => !ONLY || ONLY.includes(g.id));
const teamOf = {}; for (const p of W.PROGRAMS) for (const t of p.teams) teamOf[t.key] = { ...t, program: p };
const byKey = Object.fromEntries(W.PITCHERS.map((p) => [p.key, p]));
const email = (k) => `seed-${k.replace(/_/g, "-").toLowerCase()}@example.test`;
const LIMIT = plan.limits;
const INNINGS = (g) => (g.flags.partial ? g.flags.partial : g.flags.innings ? g.flags.innings : g.engine === "v13" ? 9 : 7);
const SCHED_INNINGS = (g) => (g.engine === "v13" ? 9 : 7);

// local wall time in a time zone -> Date
function at(date, hhmm, tz) {
  const guess = Date.parse(`${date}T${hhmm}:00Z`);
  const f = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
  const p = Object.fromEntries(f.formatToParts(new Date(guess)).map((x) => [x.type, x.value]));
  const asLocal = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute);
  return new Date(guess - (asLocal - guess));
}
const addDays = (d, n) => new Date(Date.parse(d + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
// true command of each pitch of pitcher p on a date (world.js truth; none = the coach's grades are right)
const interp = (pts, d) => { const x = Date.parse(d); if (x <= Date.parse(pts[0][0])) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= Date.parse(pts[i][0])) { const a = Date.parse(pts[i - 1][0]), b = Date.parse(pts[i][0]); return pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * (x - a) / (b - a); } return pts[pts.length - 1][1]; };
function truthOn(p, date) {
  const t = {};
  for (const d of p.ars) { if (p.truthAll) t[d.name] = interp(p.truthAll, date); else if (p.truth && p.truth[d.name]) t[d.name] = interp(p.truth[d.name], date); }
  return t;
}
// opponents' hitters: fixed names, uneven counts (world.js OPP_HITTERS), bats by a fixed pattern
const SURN = ["Ruiz", "Chen", "Patel", "Okafor", "Diaz", "Larsen", "Kim", "Novak", "Grant", "Ibarra", "Walsh", "Moreau", "Fischer", "Abara", "Lindqvist", "Sato", "Bennett", "Oduya", "Haas", "Castillo", "Pryor", "Ng", "Delgado", "Hughes"];
const BATS = ["R", "L", "R", "R", "S", "L", "R", "R", "L", "R", "R", "L"];
function hittersFor(opp, i) { const n = W.OPP_HITTERS[opp]; return Array.from({ length: n }, (_, j) => [SURN[(i * 7 + j * 5) % SURN.length], BATS[(i + j) % BATS.length]]); }

(async () => {
  const t0 = Date.now();
  const res = { label: LABEL, pilot: PILOT, runStart: new Date().toISOString(), hashesStart: L.hashes(), planSha256: L.sha(schedTxt), games: [], teams: {}, steps: [] };
  log(`hashes at start:\n${res.hashesStart}`);
  log(`plan: schedule.json sha256 ${res.planSha256}; ${games.length} games${PILOT ? " (pilot)" : ""}`);
  const st = await L.stack({ reset: true });
  const realStart = Date.now(), anchors = [], userAnchors = {};
  // the clock timeline for the dating step: each faked clock set (or dated server step) with the real moment
  const anchor = (fake) => anchors.push({ real: Date.now(), fake: +fake });
  const clock = async (page, fake) => { await page.clock.setSystemTime(fake); anchor(fake); };
  const step = (name, detail) => { res.steps.push({ name, detail }); log(`step  ${name}${detail ? ": " + (typeof detail === "string" ? detail : JSON.stringify(detail)) : ""}`); };

  // ------------------------------------------------------------------ accounts, organizations, teams (app functions)
  const legalVer = (fs.readFileSync(path.join(L.ROOT, "web/lib/legal.ts"), "utf8").match(/LEGAL_VERSION = "([^"]+)"/) || [])[1];
  const people = {}, teamId = {}, orgId = {};
  const legal = async (uid) => { for (const d of ["terms", "privacy"]) await st.db.query("insert into public.legal_acceptances (user_id, doc, version, via) values ($1, $2, $3, 'portal') on conflict do nothing", [uid, d, legalVer]); };
  const usedTeams = new Set(games.map((g) => g.team));
  for (const prog of W.PROGRAMS) {
    if (!prog.teams.some((t) => usedTeams.has(t.key))) continue;
    const owner = prog.staff.find((s) => s.owner), oe = email(owner.key);
    { const real = Date.now(); people[owner.key] = { id: await st.user(oe, owner.name), email: oe, program: prog.key, real }; } await legal(people[owner.key].id);
    orgId[prog.key] = await st.rpc(oe, "pc_create_org", { name: prog.org, level: prog.level });
    for (const t of prog.teams) {
      const joinAs = owner.alsoOn && owner.alsoOn[t.key] ? owner.alsoOn[t.key] : "head";
      teamId[t.key] = await st.rpc(oe, "pc_create_team", { org: orgId[prog.key], name: t.name, level: t.level, timezone: prog.tz, join_as: joinAs });
      if (owner.alsoOn && owner.alsoOn[t.key] && owner.alsoOn.manageRoster) await st.rpc(oe, "pc_set_member", { p: teamId[t.key], member: people[owner.key].id, member_role: joinAs, member_perms: { manage_roster: true } });
    }
    // billing switched on the way every existing seed does it (a direct update; no Stripe)
    await st.db.query("update public.organizations set billing_status = 'active' where id = $1", [orgId[prog.key]]);
    for (const t of prog.teams) await st.db.query("update public.programs set status = 'active' where id = $1", [teamId[t.key]]);
    for (const s of prog.staff.filter((x) => x.invited)) {
      const se = email(s.key); { const real = Date.now(); people[s.key] = { id: await st.user(se, s.name), email: se, program: prog.key, real }; } await legal(people[s.key].id);
      const tok = await st.rpc(oe, "pc_invite", { p: teamId[prog.teams[0].key], member_role: s.role, invite_email: se });
      await st.rpc(se, "pc_accept_invite", { tok });
    }
    for (const t of prog.teams) if (t.projected) await st.rpc(oe, "pc_set_projected_players", { p: teamId[t.key], players_see: true });
  }
  step("accounts", { staff: Object.keys(people).length, orgs: Object.keys(orgId).length, teams: Object.keys(teamId).length });
  const dating = fs.existsSync(path.join(__dirname, "dating.js")) ? require("./dating") : null;
  if (dating && !PILOT) step("dating: people (A5, before any game)", await dating.datePeople(st.db, { people, orgId, teamId }));
  if (dating) for (const [k, p] of Object.entries(people)) userAnchors[p.id] = { real: p.real, fake: +dating.SIGNUPS[k] };

  // ------------------------------------------------------------------ the site and one iPad per team
  const s = L.site(st, PORT); res.serverPid = s.pid; log(`server pid ${s.pid}`);
  const browser = await L.chromium.launch();
  const pads = {}, ids = {};
  const allLog = [];
  try {
    await s.ready(); await s.checkBuild();
    const teamKeys = Object.keys(teamOf).filter((k) => usedTeams.has(k));
    for (const [ti, tk] of teamKeys.entries()) {
      const T = teamOf[tk], prog = T.program, first = games.find((g) => g.team === tk);
      const coach = prog.staff.find((x) => x.owner), v13 = prog.engine === "v13";
      const padAt = at(addDays(first.date, -3), "18:00", prog.tz); anchor(padAt);
      const pad = await L.ipad(browser, s, { seed: 2026 + ti * 101, cryptoSeed: 77 + ti * 13, at: padAt, v13, tz: prog.tz });
      const si = await L.signIn(pad.page, people[coach.key].email, T.name);
      const pitchers = W.PITCHERS.filter((p) => p.team === tk);
      const r = await pad.page.evaluate(async ({ T, pitchers, opps, limit, v13 }) => {
        S.setup.level = T.level; save();   // the sign-in trap (S1c, S2a): the iPad's level stays "hs"; set it as a coach would
        // A7: the app's sample staff deleted (the roster's own delete), "Our team" renamed
        const sample = [...DB.pitchers.values()].filter((p) => p.teamId === ourTeam().id);
        for (const p of sample) { await DB.D.del("pitchers", p.id); DB.pitchers.delete(p.id); }
        const ot = ourTeam(); ot.name = T.name.replace(/^Seed: /, ""); const nt = await dbPut("teams", ot); DB.teams.set(nt.id, nt);
        const out = { deletedSample: sample.map((p) => p.name), pitchers: {}, catchers: [], opponents: {} };
        for (const d of pitchers) {
          const p = PCDB.newPitcher(ourTeam().id, { name: d.name, hand: d.hand, number: d.num, pitchCap: limit });
          p.pitches = d.ars.map((x) => PCDB.newPitch(x.type, { name: x.name, velo: x.velo, grade: x.grade, command: x.command }));   // kind and shape: the app's own for the type
          if (!v13 && typeof PCV14Game !== "undefined") PCV14Game.confirmAll(p);
          const np = await dbPut("pitchers", p); DB.pitchers.set(np.id, np); out.pitchers[d.key] = np.id;
        }
        for (const [n, num] of [["Catcher " + T.key + " A", "2"], ["Catcher " + T.key + " B", "22"]]) { const c = await dbPut("catchers", { teamId: ourTeam().id, name: n, number: num, block: 3 }); DB.catchers.set(c.id, c); out.catchers.push(c.id); }
        for (const [tn, hs] of Object.entries(opps)) {
          const t = await dbPut("teams", { name: tn, isOurs: false, level: T.level, notes: "" }); DB.teams.set(t.id, t); out.opponents[tn] = { id: t.id, hitters: [] };
          for (let i = 0; i < hs.length; i++) { const h = await dbPut("hitters", PCDB.newHitter(t.id, { name: hs[i][0], bats: hs[i][1], number: String(i + 1) })); DB.hitters.set(h.id, h); out.opponents[tn].hitters.push(h.id); }
        }
        const sy = await syncNow(true); out.sync = sy && { applied: sy.push.applied, rejected: sy.push.rejected.length };
        return out;
      }, { T, pitchers: pitchers.map((p) => ({ key: p.key, name: p.name, hand: p.hand, num: p.num, ars: p.ars })),
        opps: Object.fromEntries([...new Set(W.GAMES[tk].map((g) => g[2]))].map((o, i) => [o, hittersFor(o, i)])), limit: LIMIT[tk], v13 });
      pads[tk] = pad; ids[tk] = r;
      res.teams[tk] = { signIn: si, deletedSample: r.deletedSample, pitchers: Object.keys(r.pitchers).length, opponents: Object.keys(r.opponents).length, rosterSync: r.sync };
      step(`iPad ${tk}`, res.teams[tk]);
    }

    // ------------------------------------------------------------------ A19: the under-13 steps, before 14U's first game
    if (ids.R14 && byKey["R14-07"]) {
      const coach = people.rv_coach, pe = email("parent_r14_07"), pid = ids.R14.pitchers["R14-07"];
      await clock(pads.R14.page, at("2026-10-08", "09:30", "America/New_York"));   // the under-13 steps' day and minute: the parent's sign-up (dating.js SIGNUPS, 13:30Z), so invite, consent and membership share it
      const before = (await st.db.query("select doc from public.pitchers where id = $1", [pid])).rows[0];
      const tok = await st.rpc(coach.email, "pc_invite", { p: teamId.R14, member_role: "player", pitcher: pid, invite_email: pe, under13: true });
      const held = (await st.db.query("select doc from public.pitchers where id = $1", [pid])).rows[0];
      { const real = Date.now(); people.parent_r14_07 = { id: await st.user(pe, "Seed Parent Kara Lang"), email: pe, program: "rivers", real }; } await legal(people.parent_r14_07.id);
      if (dating) userAnchors[people.parent_r14_07.id] = { real: people.parent_r14_07.real, fake: +dating.SIGNUPS.parent_r14_07 };
      if (dating && !PILOT) await dating.datePeople(st.db, { people: { parent_r14_07: people.parent_r14_07 }, orgId: {}, teamId: {} });
      // the parent reads and consents 5 minutes after signing up (sign-up 09:30, terms 09:32 in dating.js), then joins:
      // invite, sign-up, terms, consent, membership in that order (dating defect 2 of S2c: all at 09:30 put terms last)
      await clock(pads.R14.page, at("2026-10-08", "09:35", "America/New_York"));
      await st.rpc(pe, "pc_record_guardian_consent", { tok, method: "web_checkbox_v1" });
      const acc = await st.rpc(pe, "pc_accept_invite", { tok });
      // the iPad's next sync sends its kept full record once per release (app/sync.js)
      const sy = await pads.R14.page.evaluate(async () => { const r = await syncNow(true); return r && { applied: r.push.applied, rejected: r.push.rejected.length }; });
      const after = (await st.db.query("select doc from public.pitchers where id = $1", [pid])).rows[0];
      const keys = (d) => (d && d.doc ? Object.keys(d.doc).length : 0);
      res.under13 = { keysBefore: keys(before), keysHeld: keys(held), accepted: acc && acc.status, resync: sy, keysAfter: keys(after), fullAfter: !!(after && after.doc && Array.isArray(after.doc.pitches)) };
      step("A19 under-13 (R14-07): invited under 13 and held, parent consented and accepted, iPad re-sent", res.under13);
    }

    // ------------------------------------------------------------------ the games, in date order
    for (const g of games) {
      const T = teamOf[g.team], prog = T.program, pad = pads[g.team], page = pad.page, tz = prog.tz;
      const staffKeys = [...g.pitchers.map((x) => x.key), ...(g.spares || []).map((x) => x.key)], staffIds = staffKeys.map((k) => ids[g.team].pitchers[k]);
      const gt0 = Date.now();
      // grade changes made on the iPad before this game (A19), then synced
      await clock(page, at(g.date, "08:00", tz));
      const gc = [];
      for (const c of g.gradeChanges) gc.push({ ...c, ...(await page.evaluate(({ pid, pitch, box, value }) => SeedDriver.grade(pid, pitch, box, value), { pid: ids[g.team].pitchers[c.pitcher], pitch: c.pitch, box: c.box, value: c.value })) });
      if (gc.length) await page.evaluate(() => syncNow(true));
      if (g.flags.offline) await pad.ctx.setOffline(true);
      await clock(page, at(g.date, g.time, tz));
      const pre = await page.evaluate((o) => SeedDriver.setupGame(o), { staffIds, level: T.level, opponentId: ids[g.team].opponents[g.opp].id, catcherId: ids[g.team].catchers[g.n % 2], home: g.home, schedInnings: SCHED_INNINGS(g) });
      if (pre.blockers && pre.blockers.length) throw new Error(`${g.id}: the app refused the game: ${JSON.stringify(pre.blockers)}`);
      const truth = {}; for (const k of staffKeys) truth[ids[g.team].pitchers[k]] = truthOn(byKey[k], g.date);
      const r = await page.evaluate((o) => SeedDriver.play(o), { seed: g.seed, innings: INNINGS(g), schedInnings: SCHED_INNINGS(g), limit: LIMIT[g.team],
        stopReason: g.flags.partial ? "partly charted" : g.flags.innings ? "time limit" : null,
        staff: [...g.pitchers.map((x) => ({ pid: ids[g.team].pitchers[x.key], planned: x.planned, oneBatter: !!x.oneBatter })), ...(g.spares || []).map((x) => ({ pid: ids[g.team].pitchers[x.key], planned: x.cap, spare: true }))], truth });
      if (g.flags.nextMorning) await clock(page, at(addDays(g.date, 1), "08:15", tz));
      const fin = await page.evaluate(() => SeedDriver.finish());
      const n0 = pad.reportsCalls.length;
      let sy;
      if (g.flags.offline) {   // no signal at the field: synced the next day
        await clock(page, at(addDays(g.date, 1), "07:45", tz)); await pad.ctx.setOffline(false);
      }
      sy = await page.evaluate(async () => { const r = await syncNow(true); return r && { applied: r.push.applied, rejected: r.push.rejected.length, error: r.error || null }; });
      for (let k = 0; k < 160 && pad.reportsCalls.length === n0; k++) await L.wait(250);
      const proj = prog.engine === "v14" ? await L.projectionsSettled(st.db, teamId[g.team], { since: gt0, quiet: 20000 }) : null;
      const key = Object.fromEntries(Object.entries(ids[g.team].pitchers).map(([k, v]) => [v, k]));
      const outings = r.outings.filter((o) => o.n > 0).map((o) => { const x = g.pitchers.find((y) => y.key === key[o.pid]); return { key: key[o.pid], planned: x ? x.planned : 0, spare: !x, n: o.n, bf: o.bf }; });
      const gr = { id: g.id, team: g.team, date: g.date, flags: g.flags, pitches: r.pitches, inning: r.inning, score: [r.us, r.them], ended: r.ended, outings, notes: { ...r.notes, overLimit: r.notes.overLimit.map((p) => key[p]) },
        located: fin && fin.located, contact: fin && fin.contact, gradeChanges: gc, sync: sy, reports: pad.reportsCalls.slice(n0).map((x) => x.status), projections: proj && { rows: proj.rows, fresh: proj.fresh, timedOut: !!proj.timedOut }, ms: Date.now() - gt0 };
      if (r.notes.noCall) gr.consoleErrors = [...new Set(pad.consoleErrors.splice(0))].slice(0, 5);
      res.games.push(gr);
      for (const e of r.log) allLog.push([g.id, g.date, key[e[0]], ...e.slice(1)]);
      log(`game  ${g.id} ${g.date} ${g.opp}: ${r.pitches} pitches, ${r.inning} inn (${r.ended}, us ${r.us} them ${r.them}), ${outings.map((o) => `${o.key} ${o.n}/${o.planned}${o.spare ? " SPARE" : ""}`).join(" ")}; coach ${r.notes.coach}, no-call ${r.notes.noCall}${r.notes.noCall ? " " + JSON.stringify(r.notes.noCallWhy) : ""}${gr.notes.overLimit.length ? ", OVER LIMIT " + gr.notes.overLimit.join(",") : ""}; sync ${JSON.stringify(sy)}; reports ${JSON.stringify(gr.reports)}; ${gr.ms} ms${gr.consoleErrors ? "\n      console errors: " + JSON.stringify(gr.consoleErrors) : ""}`);
    }
    for (const [tk, pad] of Object.entries(pads)) { res.teams[tk].pageErrors = pad.errs.length; res.teams[tk].pageErrorText = pad.errs.slice(0, 5); res.teams[tk].reportsCalls = pad.reportsCalls.length; res.teams[tk].reportsNot2xx = pad.reportsCalls.filter((x) => x.status < 200 || x.status > 299).length; }
    if (ids.R14 && byKey["R14-07"]) { const a = (await st.db.query("select doc from public.pitchers where id = $1", [ids.R14.pitchers["R14-07"]])).rows[0]; res.under13.fullAfterGames = !!(a && a.doc && Array.isArray(a.doc.pitches)); }
  } finally {
    for (const pad of Object.values(pads)) await pad.ctx.close().catch(() => {});
    await browser.close(); await s.stop(); res.serverStopped = s.web.exitCode !== null || s.web.killed;
    fs.writeFileSync(path.join(LOCAL, `build_${LABEL}.server.log`), s.log);
    log(`server pid ${res.serverPid} stopped: ${res.serverStopped}`);
  }
  res.failureLines = s.log.split(/\r?\n/).filter((l) => /error|fail|refused|unhandled|exception/i.test(l));
  // the seed's ids, for later steps and for removal (S5 builds manifest.json from these)
  res.ids = { people: Object.fromEntries(Object.entries(people).map(([k, v]) => [k, { id: v.id, email: v.email }])), orgs: orgId, teams: teamId,
    pitchers: Object.fromEntries(Object.entries(ids).map(([t, v]) => [t, v.pitchers])) };

  // ------------------------------------------------------------------ pilot: mix shares and game lengths
  if (PILOT) {
    const by = {};
    for (const [, , k, thrown, , , source] of allLog) { if (source !== "engine" || !byKey[k].tier || byKey[k].team === "PC") continue; (by[k] = by[k] || { n: 0, c: {} }).n++; by[k].c[thrown] = (by[k].c[thrown] || 0) + 1; }
    const byPitcher = {}, size = {};
    for (const [k, v] of Object.entries(by)) {
      const p = byKey[k]; byPitcher[k] = { n: v.n, share: Object.fromEntries(p.ars.map((d) => [d.name, +((v.c[d.name] || 0) / v.n).toFixed(4)])) };
      const z = (size[p.ars.length] = size[p.ars.length] || { n: 0, first: 0, slN: 0, sl: 0 }); z.n += v.n; z.first += v.c[p.ars[0].name] || 0;
      const sl = p.ars.find((d) => d.kind === "SL"); if (sl) { z.slN += v.n; z.sl += v.c[sl.name] || 0; }
    }
    const bySize = Object.fromEntries(Object.entries(size).map(([n, z]) => [n, { n: z.n, first: +(z.first / z.n).toFixed(4), slider: z.slN ? +(z.sl / z.slN).toFixed(4) : null, sliderN: z.slN }]));
    const mix = { source: `pilot ${res.runStart.slice(0, 10)}: ${games.filter((g) => g.engine === "v14" && g.team !== "PC").length} HS and travel games (Pinecrest and college left out) through ${W.WINDOW.first3End}, PitchIQ-called pitches (source engine) by the pitch thrown`, minPerPitcher: 40, bySize, byPitcher };
    if (!ONLY) fs.writeFileSync(path.join(__dirname, "mix_shares.json"), JSON.stringify(mix, null, 1) + "\n");   // a debugging subset never overwrites the measured shares
    res.mix = mix;
    log("pilot mix shares by arsenal size: " + JSON.stringify(bySize));
    log("pilot mix shares by pitcher (n called): " + Object.entries(byPitcher).map(([k, v]) => `${k} n${v.n} ${Object.entries(v.share).map(([a, b]) => `${a} ${(100 * b).toFixed(0)}%`).join("/")}`).join("; "));
    const len = {}; for (const g of res.games) if (!g.flags.partial) (len[g.team] = len[g.team] || []).push(g.pitches);
    log("pilot game lengths (full games): " + JSON.stringify(len) + "; schedule's expected " + JSON.stringify(plan.expect));
  }

  res.counts = (await st.db.query(`select 'games' t, count(*)::int n from public.games union all select 'events', count(*) from public.events union all select 'pitchers', count(*) from public.pitchers
    union all select 'packs', count(*) from public.packs union all select 'learned', count(*) from public.learned union all select 'report_mail', count(*) from public.report_mail
    union all select 'projections', count(*) from public.projections union all select 'outcome_findings', count(*) from public.outcome_findings`)).rows;
  res.anchors = anchors.length;
  if (dating && !PILOT) { res.dating = await dating.dateGames(st.db, { realStart, anchors, userAnchors, teams: Object.values(teamId), orgs: Object.values(orgId), users: Object.values(people).map((p) => p.id) }); step("dating: games and what they made (S2d)", res.dating); }
  res.hashesEnd = L.hashes(); res.ms = Date.now() - t0;
  await st.db.end();
  fs.writeFileSync(path.join(LOCAL, `build_${LABEL}_log.json`), JSON.stringify({ columns: ["game", "date", "pitcher", "thrown", "plantedCommand", "usedCommand", "source", "result", "cell"], rows: allLog }) + "\n");
  fs.writeFileSync(path.join(OUT, `build_${LABEL}.json`), JSON.stringify(res, null, 1) + "\n");
  log(`counts: ${JSON.stringify(res.counts)}`);
  log(`page errors: ${JSON.stringify(Object.fromEntries(Object.entries(res.teams).map(([k, v]) => [k, v.pageErrors])))}; server failure lines: ${res.failureLines.length}`);
  log(`hashes at end:\n${res.hashesEnd}`);
  log(`done in ${Math.round(res.ms / 1000)} s`);
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
