/*
 * Demo world S2e: the independent check (D4, D5, D5c, A2). Reads ONLY the local database; its own code (it requires
 * nothing from the generator: not world.js, schedule.js, build.js, driver.js or dating.js). Finds the seed by itself:
 * organizations named "Seed: ...", their teams, and accounts at @example.test. Prints PASS / FAIL / info per line and
 * exits 1 on any FAIL. LOCAL only.
 *   node v14/seed/check.js [label]   (label: the build whose pitch log, .local/build_<label>_log.json, holds the driver's
 *   true grades; the one check that reads it is A22's "planted true grades", which the app does not store)
 * The constants below are read from the app's code (cited), not from the generator:
 *   event types: a pitch ("pitch"), or a play whose kind is in PCDB.PLAY_KINDS (app/db.js:42; app/roster.js:352, 364);
 *   zone: a landing cell in rows 1-3 and columns 1-3 of the 5x5 grid (web/lib/dash_now.ts:111, cellInZone), of located
 *   pitches; a strike: any result but a ball or a hit batter;
 *   scheduled innings: 7 for high school and travel (app/v14_game.js INNINGS), 9 for college (app/index.src.html
 *   defaultInnings);
 *   rest (Pitch Smart, the team rule the plan used and the spec's "pitch counts within each team's rule"): 66+ pitches
 *   4 days, 51-65 3, 36-50 2, 21-35 1; the per-game limit is each pitcher record's own pitch cap (pitchCap).
 */
"use strict";
const { Client, types } = require("pg");
types.setTypeParser(1114, (v) => new Date(v.replace(" ", "T") + "Z"));   // timestamp without time zone: read as UTC, not local time
types.setTypeParser(1082, (v) => v);                                      // date: kept as its text
const { execFileSync } = require("child_process");
const path = require("path");

const ROOT = path.join(__dirname, "../..");
const PLAY_KINDS = ["sb", "cs", "pickoff", "balk", "advance", "out_on_bases", "sub_hitter", "sub_pitcher", "sub_catcher", "correct"];
const CUTOFF = new Date("2026-12-21T05:00:00Z");   // midnight starting Dec 21, Eastern: nothing may be dated at or after it
const EARLIEST = new Date("2026-08-01T00:00:00Z");
const V14_ENGINE = "1.4.0", V14_BUNDLE = "09a3ab6a", V13_ENGINE = "1.3.5";
const REST = (n) => (n >= 66 ? 4 : n >= 51 ? 3 : n >= 36 ? 2 : n >= 21 ? 1 : 0);
const MS_LO = 1e12, MS_HI = 1e13;   // a number in a document read as milliseconds since 1970 (years 2001 to 2286)

let fails = 0;
const line = (ok, name, detail) => { if (!ok) fails++; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail !== undefined && detail !== "" ? ": " + detail : ""}`); };
const info = (name, detail) => console.log(`info  ${name}: ${detail}`);
const pct = (a, b) => (b ? (100 * a / b).toFixed(1) + "%" : "n/a");

(async () => {
  const S = JSON.parse(execFileSync("npx", ["-y", "supabase@2.122.1", "status", "-o", "json"], { cwd: ROOT, shell: process.platform === "win32", stdio: ["ignore", "pipe", "ignore"] }).toString());
  if (!/^postgres(ql)?:\/\/[^@]*@(127\.0\.0\.1|localhost)[:/]/.test(S.DB_URL)) throw new Error("refusing: the database is not local");
  const db = new Client({ connectionString: S.DB_URL }); await db.connect();
  const q = async (sql, args) => (await db.query(sql, args)).rows;

  // ------------------------------------------------------------------ the seed, found from the database
  const orgs = await q("select id, name from public.organizations where name like 'Seed: %' order by name");
  const teams = await q("select p.id, p.name, p.level, p.timezone, o.name org from public.programs p join public.organizations o on o.id = p.org_id where o.name like 'Seed: %' order by p.name");
  const users = await q("select id, email, created_at from auth.users where email like '%@example.test' order by email");
  const T = teams.map((t) => t.id), O = orgs.map((o) => o.id), U = users.map((u) => u.id);
  const teamName = Object.fromEntries(teams.map((t) => [t.id, t.name.replace(/^Seed: /, "")]));
  const levelOf = Object.fromEntries(teams.map((t) => [t.id, t.level]));
  info("seed found", `${orgs.length} organizations, ${teams.length} teams (${teams.map((t) => `${teamName[t.id]} ${t.level}`).join(", ")}), ${users.length} accounts`);
  const games = await q("select id, program_id, doc from public.games where program_id = any($1) and deleted_at is null order by doc->>'date', (doc->>'startedAt')::bigint", [T]);
  const evs = await q(`select e.id, e.program_id, e.doc, e.v14_bundle, e.v14_source, e.synced_at from public.events e where e.program_id = any($1) and e.deleted_at is null`, [T]);
  const pitches = evs.filter((e) => (e.doc.type || "pitch") === "pitch");
  const pitcherRows = await q("select id, program_id, doc, deleted_at from public.pitchers where program_id = any($1)", [T]);
  const pName = Object.fromEntries(pitcherRows.map((p) => [p.id, p.doc.name]));
  const cap = Object.fromEntries(pitcherRows.map((p) => [p.id, +p.doc.pitchCap || 105]));

  // ------------------------------------------------------------------ D4: games and pitches through the real path
  console.log("\n== D4: games and pitches through the real path");
  const packs = await q("select id, program_id, doc from public.packs where program_id = any($1) and deleted_at is null", [T]);
  const packIds = new Set(packs.map((p) => p.id));
  const learned = await q("select id, program_id, doc from public.learned where program_id = any($1) and deleted_at is null", [T]);
  const learnedFor = new Set(learned.map((l) => { const m = /^(?:p2?|h2?|v2):(.+)$/.exec(l.id); return m ? m[1] : l.doc && (l.doc.pitcherId || l.doc.hitterId); }));
  const byGame = new Map(games.map((g) => [g.id, []])); for (const e of pitches) if (byGame.has(e.doc.gameId)) byGame.get(e.doc.gameId).push(e);
  const noEv = [], noPack = [], badPack = [], noLearnP = [], noLearnH = [];
  for (const g of games) {
    const es = byGame.get(g.id);
    if (!es.length) noEv.push(g.id);
    if (!(+g.doc.packs >= 1)) noPack.push(`${teamName[g.program_id]} ${g.doc.date}`);
    if (es.some((e) => !packIds.has(e.doc.packId))) badPack.push(`${teamName[g.program_id]} ${g.doc.date}`);
    for (const pid of new Set(es.map((e) => e.doc.pitcherId))) if (!learnedFor.has(pid)) noLearnP.push(`${teamName[g.program_id]} ${g.doc.date} ${pName[pid]}`);
    for (const hid of new Set(es.map((e) => e.doc.hitterId).filter(Boolean))) if (!learnedFor.has(hid)) noLearnH.push(`${teamName[g.program_id]} ${g.doc.date} ${hid}`);
  }
  line(pitches.length >= 6000 && pitches.length <= 8300, "charted pitches 6,000 to 8,300 (spec's 6,000 to 8,000; up to 8,300 accepted, Drew Dec 22)", `${pitches.length}`);
  line(games.length > 0 && !noEv.length, "every game has pitch events", `${games.length} games; ${noEv.length} without`);
  line(!noPack.length && !badPack.length, "every game has a pack version (game record's packs >= 1) and every pitch names a stored pack", `${packs.length} packs; ${noPack.length} games without a version, ${badPack.length} with a pitch naming a missing pack`);
  line(!noLearnP.length && !noLearnH.length, "every pitcher who pitched in a game, and every named hitter he faced, has a learned row", `${learned.length} learned rows; missing: ${[...noLearnP, ...noLearnH].slice(0, 6).join("; ") || "none"}`);
  const types = {}; for (const e of evs) { const t = e.doc.type || "pitch"; const k = t === "play" ? `play/${e.doc.play}` : t; types[k] = (types[k] || 0) + 1; }
  const badTypes = Object.keys(types).filter((k) => !(k === "pitch" || (k.startsWith("play/") && PLAY_KINDS.includes(k.slice(5)))));
  line(!badTypes.length, "no event type the app never writes", `${Object.entries(types).map(([k, n]) => `${k} ${n}`).join(", ")}${badTypes.length ? "; NOT THE APP'S: " + badTypes.join(", ") : ""}`);
  const eng = {}; for (const e of pitches) { const lv = levelOf[e.program_id], k = `${lv === "hs" || lv === "travel" ? "HS/travel" : "college"} | v14 ${e.doc.v14 ? e.doc.v14.engine : "-"} | bundle ${e.v14_bundle ? e.v14_bundle.slice(0, 8) : "-"} | source ${e.v14_source || "-"} | V1.3 ${e.doc.v ? e.doc.v.engine : "-"}`; eng[k] = (eng[k] || 0) + 1; }
  info("pitches by engine", Object.entries(eng).map(([k, n]) => `${k}: ${n}`).join("; "));
  const hsBad = pitches.filter((e) => ["hs", "travel"].includes(levelOf[e.program_id]) && !(e.doc.v14 && e.doc.v14.engine === V14_ENGINE && (e.v14_bundle || "").startsWith(V14_BUNDLE) && ["engine", "manual"].includes(e.v14_source)));
  const colBad = pitches.filter((e) => !["hs", "travel"].includes(levelOf[e.program_id]) && (e.doc.v14 || e.v14_bundle || !(e.doc.v && e.doc.v.engine === V13_ENGINE)));
  line(!hsBad.length, `HS and travel pitches: frozen V1.4 engine ${V14_ENGINE}, bundle ${V14_BUNDLE}…, source engine or manual`, `${hsBad.length} not`);
  line(!colBad.length, `college pitches: V1.3 engine ${V13_ENGINE}, no V1.4 (A1)`, `${colBad.length} not`);
  info("written another way (from the build, not read here)", "auth.users and auth.identities (admin API), legal_acceptances (direct insert), organizations.billing_status and programs.status (direct update, as every existing seed); every column the dating step sets (its own list); everything else by the app's own functions or the game app's sync");

  // ------------------------------------------------------------------ D5: the messiness, measured
  console.log("\n== D5: messiness");
  // web/lib/report_outcomes.ts landedCell: whole numbers on the 5x5 grid, or one of the four way-out cells (WAY_CELLS)
  const WAY = ["-1,2", "2,-1", "2,5", "5,2"];
  const located = (e) => { const l = e.doc.locCell; if (!Array.isArray(l) || l.length < 2) return false; const r = Number(l[0]), c = Number(l[1]);
    return Number.isInteger(r) && Number.isInteger(c) && ((r >= 0 && r <= 4 && c >= 0 && c <= 4) || WAY.includes(`${r},${c}`)); };
  const noCell = pitches.filter((e) => !located(e)).length, bip = pitches.filter((e) => e.doc.res === "play"), noCon = bip.filter((e) => !e.doc.contact).length;
  line(noCell / pitches.length >= 0.12 && noCell / pitches.length <= 0.18, "landing-cell gap 12 to 18% of pitches", `${noCell} of ${pitches.length} (${pct(noCell, pitches.length)})`);
  line(noCon / bip.length >= 0.22 && noCon / bip.length <= 0.28, "contact gap 22 to 28% of balls in play (A3)", `${noCon} of ${bip.length} (${pct(noCon, bip.length)})`);
  const lastInning = (g) => Math.max(0, ...byGame.get(g.id).map((e) => +(e.doc.inning || (e.doc.sit && e.doc.sit.inning) || 0)));
  const sched = (g) => (["hs", "travel"].includes(levelOf[g.program_id]) ? 7 : 9);
  const partial = games.filter((g) => lastInning(g) <= sched(g) - 3);
  line(partial.length >= 2, "2 or more partly charted games (charting stopped 3 or more innings before the scheduled end)", partial.map((g) => `${teamName[g.program_id]} ${g.doc.date} (${lastInning(g)} of ${sched(g)})`).join(", "));
  info("games ended before their scheduled innings, all", games.filter((g) => lastInning(g) < sched(g)).map((g) => `${teamName[g.program_id]} ${g.doc.date} ${lastInning(g)}/${sched(g)}`).join(", "));
  const perProg = {}; for (const e of pitches) { const k = teamName[e.program_id]; const r = (perProg[k] = perProg[k] || { n: 0, nc: 0, b: 0, bc: 0 }); r.n++; if (!located(e)) r.nc++; if (e.doc.res === "play") { r.b++; if (!e.doc.contact) r.bc++; } }
  info("gaps by team", Object.entries(perProg).map(([k, r]) => `${k}: cell ${pct(r.nc, r.n)}, contact ${pct(r.bc, r.b)}`).join("; "));
  const coachPicks = pitches.filter((e) => e.v14_source === "manual" || (!e.doc.v14 && e.doc.coach)).length;
  const cross = pitches.filter((e) => e.doc.thrown && e.doc.thrown !== e.doc.pitchName).length;
  const nonEmpty = (x) => Array.isArray(x) && x.length > 0;
  const shook = pitches.filter((e) => nonEmpty(e.doc.shaken) || nonEmpty(e.doc.shaken_off)).length;
  info("habits", `coach's own pitches ${coachPicks} (${pct(coachPicks, pitches.length)}); cross-ups ${cross} (${pct(cross, pitches.length)}); pitches that came after a shake-off (shaken or shaken_off non-empty) ${shook} (${pct(shook, pitches.length)}); our runs entered as score corrections ${types["play/correct"] || 0}; pitching changes ${types["play/sub_pitcher"] || 0}`);
  // doubleheaders, the offline game, the game ended the next morning
  const perDay = {}; for (const g of games) { const k = `${teamName[g.program_id]} ${g.doc.date}`; perDay[k] = (perDay[k] || 0) + 1; }
  info("doubleheaders (two games one day)", Object.entries(perDay).filter(([, n]) => n > 1).map(([k]) => k).join(", ") || "none");
  const localDate = (ms, tz) => new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ms));
  const tzOf = Object.fromEntries(teams.map((t) => [t.id, t.timezone || "America/New_York"]));
  const lateSync = games.filter((g) => { const es = byGame.get(g.id); return es.length && es.every((e) => e.synced_at && localDate(e.synced_at, tzOf[g.program_id]) > g.doc.date); });
  info("games whose pitches all synced on a later day (offline)", lateSync.map((g) => `${teamName[g.program_id]} ${g.doc.date}`).join(", ") || "none");
  const nextMorning = games.filter((g) => g.doc.endedAt && localDate(g.doc.endedAt, tzOf[g.program_id]) > g.doc.date);
  info("games ended on a later day", nextMorning.map((g) => `${teamName[g.program_id]} ${g.doc.date} (ended ${localDate(g.doc.endedAt, tzOf[g.program_id])})`).join(", ") || "none");
  // pitch counts within each team's rule
  const outings = []; for (const g of games) { const by = {}; for (const e of byGame.get(g.id)) by[e.doc.pitcherId] = (by[e.doc.pitcherId] || 0) + 1; for (const [pid, n] of Object.entries(by)) outings.push({ g, pid, n }); }
  const over = outings.filter((o) => o.n > cap[o.pid]);
  line(!over.length, "every outing within the pitcher's own pitch cap (the team's per-game limit)", over.map((o) => `${teamName[o.g.program_id]} ${o.g.doc.date} ${pName[o.pid]} ${o.n}/${cap[o.pid]}`).join("; ") || `${outings.length} outings, none over`);
  const dn = (d) => Math.round(Date.parse(d + "T12:00:00Z") / 864e5), restBad = [], twice = [];
  const byP = {}; for (const o of outings) (byP[o.pid] = byP[o.pid] || []).push(o);
  for (const [pid, os] of Object.entries(byP)) { os.sort((a, b) => (a.g.doc.date + (a.g.doc.startedAt || 0) < b.g.doc.date + (b.g.doc.startedAt || 0) ? -1 : 1));
    for (let i = 1; i < os.length; i++) { const d = dn(os[i].g.doc.date) - dn(os[i - 1].g.doc.date); if (d === 0) twice.push(`${pName[pid]} ${os[i].g.doc.date}`); else if (d <= REST(os[i - 1].n)) restBad.push(`${pName[pid]} ${os[i - 1].n} on ${os[i - 1].g.doc.date}, again ${os[i].g.doc.date}`); } }
  line(!twice.length, "nobody pitches in both games of a doubleheader", twice.join("; ") || "none");
  line(!restBad.length, "rest days (Pitch Smart, by pitches actually thrown)", restBad.join("; ") || "all rested");
  // A2
  for (const t of teams.filter((x) => !/Pinecrest/.test(x.name))) { const g = games.filter((x) => x.program_id === t.id && x.doc.date >= "2026-12-14" && x.doc.date <= "2026-12-20"); line(g.length > 0, `A2: ${teamName[t.id]} has a game Dec 14 to 20 (uploads come in S3)`, g.map((x) => x.doc.date).join(", ") || "none"); }
  // per team: games, pitches, pitchers; strike % and zone % ranges by pitcher (10+ located pitches)
  console.log("      team                 games  pitches  pitchers  strike % range (pitchers with 30+)  zone % range (30+ located)");
  for (const t of teams) {
    const ps = pitches.filter((e) => e.program_id === t.id), gs = games.filter((g) => g.program_id === t.id);
    const by = {}; for (const e of ps) { const r = (by[e.doc.pitcherId] = by[e.doc.pitcherId] || { n: 0, s: 0, l: 0, z: 0 }); r.n++; if (!["ball", "hbp"].includes(e.doc.res)) r.s++; if (located(e)) { r.l++; const [rr, cc] = e.doc.locCell; if (rr >= 1 && rr <= 3 && cc >= 1 && cc <= 3) r.z++; } }
    const st = Object.values(by).filter((r) => r.n >= 30).map((r) => 100 * r.s / r.n), zo = Object.values(by).filter((r) => r.l >= 30).map((r) => 100 * r.z / r.l);
    const rng = (a) => (a.length ? `${Math.min(...a).toFixed(1)} to ${Math.max(...a).toFixed(1)} (${a.length})` : "-");
    console.log(`      ${teamName[t.id].padEnd(20)} ${String(gs.length).padStart(5)}  ${String(ps.length).padStart(7)}  ${String(Object.keys(by).length).padStart(8)}  ${rng(st).padEnd(36)}  ${rng(zo)}`);
  }

  // ------------------------------------------------------------------ D5b: planted stories (A21, A22), from the raw rows
  console.log("\n== D5b: planted stories (WORLD.md section 5; A21 and A22 as approved Dec 22)");
  // who is who, read from the database by name; the story list and windows are WORLD.md's (sections 1, 3 and 5)
  const FIRST3 = ["2026-09-28", "2026-10-18"], LAST3 = ["2026-11-30", "2026-12-20"];
  const STORY = { improvers: ["Owen Mercer", "Isaac Turner", "Tyler Quinn"], sliders: ["Mason Grady", "Brady Klein"], injured: ["Logan Reyes", "2026-10-25", "2026-11-07"] };
  const NO_STORY = ["Henry Vance", "Lucas Pratt", "Noah Fields", "Wyatt Doyle", "Jack Hensley", "Ryan Cobb", "Dylan Shore", "Cole Avery", "Eli Navarro",
    "Carter Hale", "Aiden Cross", "Miles Ford", "Jace Monroe", "Reid Collins", "Sam Whitaker", "Leo Barrett", "Ben Ochoa", "Finn Gallagher", "Max Duran", "Theo Lang", "Jonah Petty", "Ezra Mills"];
  const TIER = { full: ["Evan Brooks", "Caleb Romero", "Gavin Park", "Nate Simmons"], early: ["Owen Mercer", "Isaac Turner", "Mason Grady", "Tyler Quinn", "Brady Klein", "Logan Reyes", "Sam Whitaker", "Leo Barrett"],
    ney: ["Henry Vance", "Lucas Pratt", "Noah Fields", "Wyatt Doyle", "Jack Hensley", "Ryan Cobb", "Carter Hale", "Aiden Cross", "Miles Ford", "Jace Monroe", "Ben Ochoa", "Finn Gallagher", "Max Duran", "Theo Lang"],
    new: ["Dylan Shore", "Cole Avery", "Eli Navarro", "Reid Collins", "Jonah Petty", "Ezra Mills"] };
  const named = (nm) => pitcherRows.filter((p) => p.doc.name === nm && !p.deleted_at && !/Pinecrest/.test(tn(p.program_id)));
  function tn(id) { return teamName[id] || ""; }
  const pidOf = (nm) => { const r = named(nm); if (r.length !== 1) throw new Error(`pitcher ${nm}: ${r.length} records`); return r[0].id; };
  const gDate = Object.fromEntries(games.map((g) => [g.id, g.doc.date]));
  const thrownName = (e) => e.doc.thrown || e.doc.pitchName;
  // the dashboard's rows: a game the pitcher's team kept, with a count (web/lib/dash_now.ts fromEvents; report_data countOf)
  const dashRow = (e) => gDate[e.doc.gameId] && (e.doc.sit || (typeof e.doc.balls === "number" && typeof e.doc.strikes === "number"));
  const inW = (e, w) => { const d = gDate[e.doc.gameId]; return d >= w[0] && d <= w[1]; };
  const rate = (es) => { const loc = es.filter(located), z = loc.filter((e) => { const [r, c] = e.doc.locCell; return r >= 1 && r <= 3 && c >= 1 && c <= 3; }).length, st = es.filter((e) => !["ball", "hbp"].includes(e.doc.res)).length;
    return { n: es.length, loc: loc.length, zone: loc.length ? 100 * z / loc.length : NaN, strike: es.length ? 100 * st / es.length : NaN }; };
  const f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : "n/a");
  const of = (pid) => pitches.filter((e) => e.doc.pitcherId === pid && dashRow(e));
  const five = [];
  for (const nm of STORY.improvers) {
    const es = of(pidOf(nm)), a = rate(es.filter((e) => inW(e, FIRST3))), b = rate(es.filter((e) => inW(e, LAST3))), d = b.zone - a.zone;
    five.push({ nm, kind: "improver", margin: d >= 8, right: d > 0, text: `${nm}: zone % first 3 weeks ${f1(a.zone)} (${a.loc} located of ${a.n}), last 3 ${f1(b.zone)} (${b.loc} of ${b.n}), +${f1(d)} points (needs +8); strike % ${f1(a.strike)} -> ${f1(b.strike)} (information)` });
  }
  for (const nm of STORY.sliders) {
    const pid = pidOf(nm), team = named(nm)[0].program_id;
    const mine = rate(of(pid).filter((e) => thrownName(e) === "Slider"));
    const mates = rate(pitches.filter((e) => e.program_id === team && e.doc.pitcherId !== pid && dashRow(e) && thrownName(e) === "Slider"));
    const d = mates.zone - mine.zone;
    five.push({ nm, kind: "slider", margin: d >= 5, right: d > 0, text: `${nm} (slider count ${of(pid).filter((e) => thrownName(e) === "Slider").length} of ${of(pid).length} pitches; A25): slider zone % ${f1(mine.zone)} (${mine.loc} located of ${mine.n} sliders), teammates' sliders ${f1(mates.zone)} (${mates.loc} of ${mates.n}), ${f1(d)} points under (needs 5); strike % ${f1(mine.strike)} vs ${f1(mates.strike)} (information)` });
  }
  // the floors set before building (WORLD.md section 1, S2b; the prompt of Dec 22): improvers 60 game pitches in each
  // window, the two sliders 30 sliders thrown (A25, Drew Dec 22: Mason Grady's floor is 12), all game pitches (not only
  // PitchIQ-called)
  const SL_FLOOR = { "Mason Grady": 12, "Brady Klein": 30 };
  { const fl = [];
    for (const nm of STORY.improvers) { const es = pitches.filter((e) => e.doc.pitcherId === pidOf(nm)), a = es.filter((e) => inW(e, FIRST3)).length, b = es.filter((e) => inW(e, LAST3)).length; fl.push({ ok: a >= 60 && b >= 60, t: `${nm} ${a} and ${b} (needs 60 and 60)` }); }
    for (const nm of STORY.sliders) { const es = pitches.filter((e) => e.doc.pitcherId === pidOf(nm)), sl = es.filter((e) => thrownName(e) === "Slider").length; fl.push({ ok: sl >= SL_FLOOR[nm], t: `${nm} ${sl} sliders of ${es.length} pitches (${pct(sl, es.length)}; needs ${SL_FLOOR[nm]})` }); }
    line(fl.every((x) => x.ok), "floors: improvers 60 game pitches in the first 3 weeks and 60 in the last 3; non-landing sliders 30 sliders (Mason Grady 12, A25)", fl.map((x) => (x.ok ? "" : "SHORT ") + x.t).join("; ")); }
  for (const x of five) console.log(`      ${x.margin ? "meets" : x.right ? "MISSES its margin, right way" : "MISSES, WRONG WAY"}  ${x.text}`);
  const miss = five.filter((x) => !x.margin), wrong = five.filter((x) => !x.right);
  line(miss.length <= 1 && !wrong.length, "A22: the five stories on zone % (at most one misses its margin, named, and it still goes the right way)", miss.length ? `misses: ${miss.map((x) => x.nm).join(", ")}${wrong.length ? "; wrong way: " + wrong.map((x) => x.nm).join(", ") : ""} (a story that misses is not presented as a story)` : "all five meet their margins");
  // planted true grades, exactly: the build's own pitch log (the true command is the driver's, not stored by the app), set
  // against WORLD.md: improvers 1.5 on Sep 28 rising in a straight line to 5 on Dec 20, every pitch; sliders 1 on the slider
  const fs = require("fs"), logFile = process.argv[2] ? require("path").join(__dirname, ".local", `build_${process.argv[2]}_log.json`) : null;
  if (logFile && fs.existsSync(logFile)) {
    const lg = JSON.parse(fs.readFileSync(logFile, "utf8")), C = lg.columns, ix = (k) => C.indexOf(k);
    const keyOf = { "Owen Mercer": "L03", "Isaac Turner": "L04", "Tyler Quinn": "R16-02", "Mason Grady": "L05", "Brady Klein": "R16-03" };
    const t0 = Date.parse("2026-09-28"), t1 = Date.parse("2026-12-20"), bad = [], n = {};
    for (const r of lg.rows) {
      const nm = Object.keys(keyOf).find((k) => keyOf[k] === r[ix("pitcher")]); if (!nm) continue;
      const imp = STORY.improvers.includes(nm), want = imp ? 1.5 + 3.5 * (Date.parse(r[ix("date")]) - t0) / (t1 - t0) : r[ix("thrown")] === "Slider" ? 1 : null;
      n[nm] = (n[nm] || 0) + 1;
      if (want === null ? r[ix("plantedCommand")] !== null : !(r[ix("plantedCommand")] === want && r[ix("usedCommand")] === want)) bad.push(`${nm} ${r[ix("date")]} ${r[ix("thrown")]} planted ${r[ix("plantedCommand")]} used ${r[ix("usedCommand")]} want ${want}`);
    }
    const dbN = Object.fromEntries(Object.keys(keyOf).map((nm) => [nm, pitches.filter((e) => e.doc.pitcherId === pidOf(nm)).length]));
    const countBad = Object.keys(keyOf).filter((nm) => (n[nm] || 0) !== dbN[nm]);
    line(!bad.length && !countBad.length, "A22: planted true grades exact for all five, every pitch (build log; one log row per stored pitch)", bad.length ? `${bad.length} off: ${bad.slice(0, 4).join("; ")}` : countBad.length ? `log rows vs stored pitches differ: ${countBad.map((nm) => `${nm} ${n[nm] || 0}/${dbN[nm]}`).join(", ")}` : Object.keys(keyOf).map((nm) => `${nm} ${n[nm]}`).join(", "));
  } else line(false, "A22: planted true grades exact for all five", "not run: give the build label (node v14/seed/check.js <label>) so the build's pitch log can be read");
  // injured
  { const [nm, a, b] = STORY.injured, pid = pidOf(nm), ds = [...new Set(of(pid).map((e) => gDate[e.doc.gameId]))].sort();
    const inside = ds.filter((d) => d >= a && d <= b), before = ds.filter((d) => d < a), after = ds.filter((d) => d > b);
    line(!inside.length && before.length > 0 && after.length > 0, `injured: ${nm} has no appearance ${a} to ${b} (14 days), and appears before and after`, `appearances ${ds.join(", ")}`); }
  // A21: no-story pitchers with 20+ pitches in the last 3 weeks: strike % there within two standard errors of their whole-window rate
  { const judged = [], out = [], told = [];
    for (const nm of NO_STORY) { const r = named(nm); if (r.length !== 1) { told.push(`${nm}: ${r.length} records`); continue; }
      const es = of(r[0].id), all = rate(es), l3 = rate(es.filter((e) => inW(e, LAST3)));
      if (l3.n < 20) { told.push(`${nm} ${l3.n} in the last 3 weeks`); continue; }
      const p = all.strike / 100, se = 100 * Math.sqrt(p * (1 - p) / l3.n), d = l3.strike - all.strike;
      judged.push(`${nm} ${f1(l3.strike)} vs ${f1(all.strike)} (n ${l3.n}, 2 SE ${f1(2 * se)})`); if (Math.abs(d) > 2 * se) out.push(nm); }
    line(judged.length >= 6 && out.length <= 1, "A21: no-story pitchers with 20+ pitches in the last 3 weeks: at least 6 judged, at most 1 outside two standard errors (named)", `${judged.length} judged; outside: ${out.join(", ") || "none"}; ${judged.join("; ")}`);
    info("A21: no-story pitchers reported, not judged", told.join("; ")); }
  // tier counts, counted the way web/lib/projected_input.ts counts (source engine, a call with an intent, a count; by the
  // pitch thrown); "new" by game pitches stored. full: one pitch 100+; early: busiest 50 to 99; not enough yet: every pitch
  // under 50 and 10+ game pitches; new: under 10 (WORLD.md section 3, A12)
  { const INT = new Set(["strike", "chase_up", "chase_down", "chase_away"]);   // projected_input.ts:13
    const res2 = [], landed = { full: [], early: [], ney: [], new: [] }, planned = {}; let ok = 0;
    for (const [tier, names] of Object.entries(TIER)) for (const nm of names) { const r = named(nm); if (r.length !== 1) { res2.push(`${nm}: ${r.length} records`); continue; }
      const all = pitches.filter((e) => e.doc.pitcherId === r[0].id), by = {};
      // review 1: as projRowsOf, also a known hitter side (sit.same_side, or the hitter's bats with the pitcher's hand:
      // report_outcomes.ts hitterSide) and one of its six results
      const hand = r[0].doc.hand, ph = (e) => (e.doc.ph === "L" || e.doc.ph === "R" ? e.doc.ph : hand);
      const sideKnown = (e) => typeof (e.doc.sit && e.doc.sit.same_side) === "boolean" || ((e.doc.bs === "L" || e.doc.bs === "R") && (ph(e) === "L" || ph(e) === "R"));
      const RES6 = new Set(["ball", "hbp", "cstrike", "whiff", "foul", "play"]);
      for (const e of all) if (e.doc.source === "engine" && e.doc.aim && INT.has(String(e.doc.aim.intent)) && dashRow(e) && sideKnown(e) && RES6.has(String(e.doc.res))) by[thrownName(e)] = (by[thrownName(e)] || 0) + 1;
      const busy = Math.max(0, ...Object.values(by)), got = all.length < 10 ? "new" : busy >= 100 ? "full" : busy >= 50 ? "early" : "ney";
      landed[got].push(nm); planned[nm] = tier;
      if (got === tier) ok++; else res2.push(`${nm} planned ${tier}, landed ${got} (busiest ${busy}, ${all.length} game pitches)`); }
    // A26 not approved; instead (Drew, Dec 22): "full" may be 3 to 5 and "early" 7 to 9; "not enough yet" and "new" stay
    // exact (the same 14 and the same 6 pitchers as planned); anyone outside his planned tier is named
    const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
    const tierOk = landed.full.length >= 3 && landed.full.length <= 5 && landed.early.length >= 7 && landed.early.length <= 9 && same(landed.ney, TIER.ney) && same(landed.new, TIER.new) && !res2.some((x) => / records$/.test(x));
    line(tierOk, "tier counts (Drew, Dec 22): full 3 to 5, early 7 to 9, not enough yet the planned 14, new the planned 6 (counted as projected_input.ts counts)",
      `full ${landed.full.length}, early ${landed.early.length}, not enough yet ${landed.ney.length}, new ${landed.new.length}; ${ok} of 32 in their planned tier; outside it: ${res2.join("; ") || "none"}`); }

  // ------------------------------------------------------------------ D5c: dates
  console.log("\n== D5c: dates");
  const cols = await q(`select table_schema s, table_name t, column_name c, data_type d from information_schema.columns where (table_schema = 'public' or (table_schema = 'auth' and table_name in ('users', 'identities', 'sessions', 'refresh_tokens', 'audit_log_entries', 'mfa_amr_claims', 'one_time_tokens')))
    and (data_type in ('timestamp with time zone', 'timestamp without time zone', 'date') or (data_type = 'bigint' and column_name like '%\\_at') or column_name = 'doc') order by 1, 2, 3`);
  const hasCol = async (s, t, c) => (await q("select 1 from information_schema.columns where table_schema = $1 and table_name = $2 and column_name = $3", [s, t, c])).length > 0;
  const late = [], early = [], seen = [];
  // review 1: Summit is on Chicago time; its Dec 20 runs to 06:00 UTC on Dec 21
  const zoneOf = Object.fromEntries([...teams.map((x) => [String(x.id), x.timezone || "America/New_York"]), ...orgs.map((o) => [String(o.id), (teams.find((x) => x.org === o.name) || {}).timezone || "America/New_York"])]);
  const midnight = (tz) => { const g = Date.parse("2026-12-21T00:00:00Z"); const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(g)).map((x) => [x.type, x.value]));
    return new Date(g - (Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - g)); };
  const cutoffFor = (id) => (id && zoneOf[id] ? midnight(zoneOf[id]) : CUTOFF);
  for (const st of [...new Set(cols.map((r) => `${r.s}.${r.t}`))]) {
    const [s, t] = st.split("."); let scope, arr;
    if (s === "auth") { arr = U.map(String); scope = t === "users" ? "x.id::text = any($1)" : t === "mfa_amr_claims" ? "x.session_id in (select id from auth.sessions where user_id::text = any($1))" : t === "audit_log_entries" ? "((x.payload ->> 'actor_id') = any($1) or (x.payload -> 'traits' ->> 'user_id') = any($1))" : "x.user_id::text = any($1)"; }
    else if (t === "organizations") { scope = "x.id = any($1)"; arr = O; }
    else if (await hasCol(s, t, "program_id")) { scope = "x.program_id = any($1)"; arr = T; }
    else if (t === "admin_audit") { scope = "(x.org_id = any($1) or x.admin_id = any($2))"; arr = O; }   // review 1: rows with no org (list_orgs, view_audit) are found by the seed admin
    else if (await hasCol(s, t, "org_id")) { scope = "x.org_id = any($1)"; arr = O; }
    else if (await hasCol(s, t, "user_id")) { scope = "x.user_id = any($1)"; arr = U; }
    else continue;
    const args = /\$2/.test(scope) ? [arr, U] : [arr];
    // the cutoff is midnight starting Dec 21 in the row's team's time zone (an organization's: its teams'; accounts and
    // anything else: Eastern, the earliest of the seed's zones)
    const tzSel = (await hasCol(s, t, "program_id")) && s === "public" ? "x.program_id::text" : t === "organizations" ? "x.id::text" : (s === "public" && (await hasCol(s, t, "org_id"))) ? "x.org_id::text" : "null";
    const dc = cols.filter((r) => r.s === s && r.t === t && r.c !== "doc");
    if (!dc.length && !cols.some((r) => r.s === s && r.t === t && r.c === "doc")) continue;
    const rows = dc.length ? await q(`select ${tzSel} __z, ${dc.map((r) => `x.${r.c}`).join(", ")} from ${s}.${t} x where ${scope}`, args) : [];
    let n = 0;
    for (const r of rows) for (const c of dc) { const v = r[c.c]; if (v === null || v === undefined) continue; n++; const CUTOFF = cutoffFor(r.__z);
      if (c.d === "bigint" && Number(v) === 0) continue;   // 0 = not deleted / never
      const d = c.d === "date" ? new Date(v + "T12:00:00Z") : c.d === "bigint" ? new Date(Number(v)) : new Date(v);
      if (c.d === "date" ? d.toISOString().slice(0, 10) > "2026-12-20" : d >= CUTOFF) late.push(`${st}.${c.c} ${d.toISOString()}`); else if (d < EARLIEST) early.push(`${st}.${c.c} ${d.toISOString()}`); }
    if (n) seen.push(`${st} ${n}`);
    if (s === "public" && (await hasCol(s, t, "doc"))) {
      const docs = await q(`select ${tzSel} __z, x.doc from ${s}.${t} x where ${scope}`, args);
      // the whole document, at any depth: every number that reads as milliseconds since 1970, and every string that starts
      // with a date (YYYY-MM-DD)
      let dn = 0;
      let CUTOFF;
      const walk = (x, at) => {
        if (Array.isArray(x)) return x.forEach((y, i) => walk(y, `${at}[]`));
        if (x && typeof x === "object") return Object.keys(x).forEach((k) => walk(x[k], `${at}.${k}`));
        if (typeof x === "number" && x >= MS_LO && x < MS_HI) { dn++; if (x >= CUTOFF.getTime()) late.push(`${st}${at} ${new Date(x).toISOString()}`); else if (x < EARLIEST.getTime()) early.push(`${st}${at} ${new Date(x).toISOString()}`); }
        else if (typeof x === "string" && /^\d{4}-\d{2}-\d{2}/.test(x)) { dn++; const d = x.length > 10 ? new Date(x) : null;
          if (d && !isNaN(d) ? d >= CUTOFF : x.slice(0, 10) > "2026-12-20") late.push(`${st}${at} ${x}`); else if (x.slice(0, 10) < "2026-08-01") early.push(`${st}${at} ${x}`); }
      };
      for (const { __z, doc } of docs) if (doc) { CUTOFF = cutoffFor(__z); walk(doc, ".doc"); }
      if (dn) seen.push(`${st}.doc ${dn}`);
    }
  }
  info("date values read (seed rows, non-null)", seen.join(", "));
  line(!late.length, "nothing dated after Dec 20 (every date, timestamp and bigint *_at column of every seed row, and every date-like number or string at any depth of their doc columns; other json columns were scanned once by review 3 and hold no dates); A20's two exceptions are S4's export, not built yet", late.length ? `${late.length}: ${late.slice(0, 8).join("; ")}` : "none");
  line(!early.length, "nothing dated before Aug 1, 2026 (a missed date would show the epoch or the like)", early.length ? `${early.length}: ${early.slice(0, 5).join("; ")}` : "none");
  // timestamps without a time zone (Drew's ruling of Dec 22, dating defect 1): every such column of public and auth, read
  // as UTC (the type parser above). A seed row's value must lie inside its own row's created_at .. updated_at (timestamps
  // with a zone), one minute either side; a row with neither has its value from its account's sign-up to the cutoff.
  // A table with such a column and no way to find its seed rows fails the line (not judged is not passed).
  { const nz = await q(`select c.table_schema s, c.table_name t, c.column_name c from information_schema.columns c join information_schema.tables x on x.table_schema = c.table_schema and x.table_name = c.table_name
      where x.table_type = 'BASE TABLE' and c.table_schema in ('public', 'auth') and c.data_type = 'timestamp without time zone' order by 1, 2, 3`);
    const signup = Object.fromEntries(users.map((u) => [String(u.id), new Date(u.created_at).getTime()]));
    const bad = [], told = [], unjudged = [];
    for (const st of [...new Set(nz.map((r) => `${r.s}.${r.t}`))]) {
      const [s, t] = st.split("."), nc = nz.filter((r) => r.s === s && r.t === t).map((r) => r.c);
      const userCol = s === "auth" && t === "users" ? "id" : (await hasCol(s, t, "user_id")) ? "user_id" : null;
      if (!userCol && !(await hasCol(s, t, "program_id"))) { unjudged.push(`${st} (${nc.join(", ")}): no user_id or program_id`); continue; }
      const zc = (await q("select column_name c from information_schema.columns where table_schema = $1 and table_name = $2 and column_name in ('created_at', 'updated_at') and data_type = 'timestamp with time zone'", [s, t])).map((r) => r.c);
      const rows = await q(`select ${userCol ? `x.${userCol}::text u` : "null u"}, ${[...nc, ...zc].map((c) => `x.${c}`).join(", ")} from ${s}.${t} x where ${userCol ? `x.${userCol}::text = any($1)` : "x.program_id = any($1)"}`, [userCol ? U.map(String) : T]);
      let n = 0;
      for (const r of rows) for (const c of nc) { const v = r[c]; if (!v) continue; n++; const x = new Date(v).getTime();
        const z = zc.map((k) => r[k]).filter(Boolean).map((d) => new Date(d).getTime());
        const lo = z.length ? Math.min(...z) - 60000 : (signup[r.u] || EARLIEST.getTime()), hi = z.length ? Math.max(...z) + 60000 : CUTOFF.getTime() - 1;
        if (x < lo || x > hi) bad.push(`${st}.${c} ${new Date(x).toISOString()} outside ${new Date(lo).toISOString()} .. ${new Date(hi).toISOString()}`);
        // review 1: a value shifted EARLY by a time zone still falls inside a long span. The auth server stamps a session's
        // refreshed_at and updated_at in the same write (equal to the second in build A of Dec 22), so refreshed_at must sit
        // within a minute of updated_at, which catches a shift either way
        else if (st === "auth.sessions" && c === "refreshed_at" && r.updated_at && Math.abs(x - new Date(r.updated_at).getTime()) > 60000) bad.push(`${st}.${c} ${new Date(x).toISOString()} is ${((x - new Date(r.updated_at).getTime()) / 3600000).toFixed(2)} h from its updated_at`); }
      told.push(`${st} ${nc.join(", ")}: ${n} seed values`);
    }
    line(!bad.length && !unjudged.length, "timestamps without a time zone (every such column of public and auth), read as UTC, lie inside their row's created_at .. updated_at (one minute either side; no such pair: sign-up to the cutoff); a session's refreshed_at within a minute of its updated_at",
      `${told.join("; ")}${unjudged.length ? "; NOT JUDGED: " + unjudged.join("; ") : ""}${bad.length ? `; ${bad.length} outside: ${bad.slice(0, 6).join("; ")}` : ""}`); }
  // order for every invited person (Drew's ruling of Dec 22, dating defect 2): invite, then sign-up, then terms
  // acceptance (every legal row of his), then consent (under 18: an under-13 invite or one that needs approval, or any
  // consent he gave for that player), then membership. No step earlier than the one before it (the same minute is fine).
  { const inv = await q("select i.program_id, i.email, i.role, i.under13, i.needs_approval, i.pitcher_id, i.created_at, i.used_at from public.invites i where i.program_id = any($1) and i.used_at is not null order by i.created_at", [T]);
    const bad = [], ok = [];
    for (const i of inv) {
      const u = users.find((x) => x.email.toLowerCase() === String(i.email || "").toLowerCase());
      const who = `${i.email} (${i.role}${i.under13 ? ", under 13" : ""} on ${teamName[i.program_id]})`;
      if (!u) { bad.push(`${who}: invite used but no account`); continue; }
      const legalAt = (await q("select doc, accepted_at from public.legal_acceptances where user_id = $1 order by accepted_at", [u.id]));
      const cons = await q("select consented_at from public.guardian_consents where guardian_user_id = $1 and program_id = $2 and pitcher_id is not distinct from $3", [u.id, i.program_id, i.pitcher_id]);
      const mem = await q("select added_at from public.members where user_id = $1 and program_id = $2", [u.id, i.program_id]);
      const needConsent = !!(i.under13 || i.needs_approval) || cons.length > 0;
      const t = (d) => new Date(d).getTime(), iso = (d) => new Date(d).toISOString().slice(0, 16) + "Z";
      const steps = [["invite", [i.created_at]], ["sign-up", [u.created_at]], ["terms", legalAt.map((r) => r.accepted_at)]];
      if (needConsent) steps.push(["consent", cons.map((r) => r.consented_at)]);
      steps.push(["membership", mem.map((r) => r.added_at)]);
      const why = [];
      for (const [nm, ds] of steps) if (!ds.length) why.push(`no ${nm}`);
      for (let k = 1; k < steps.length; k++) { const prevMax = Math.max(...steps[k - 1][1].map(t)), curMin = Math.min(...steps[k][1].map(t));
        if (steps[k - 1][1].length && steps[k][1].length && curMin < prevMax) why.push(`${steps[k][0]} ${iso(curMin)} before ${steps[k - 1][0]} ${iso(prevMax)}`); }
      const text = `${who}: ${steps.map(([nm, ds]) => `${nm} ${ds.length ? ds.map(iso).join("/") : "-"}`).join(" -> ")}`;
      if (why.length) bad.push(`${text} [${why.join("; ")}]`); else ok.push(text);
    }
    line(inv.length > 0 && !bad.length, "order for every invited person: invite, sign-up, terms acceptance, consent (under 18), membership; no step earlier than the one before it",
      `${inv.length} used invites; ${bad.length ? `${bad.length} out of order: ${bad.join("; ")}` : "all in order"}`);
    for (const x of ok) console.log(`      in order  ${x}`); }
  // per-week counts
  const weeks = []; for (let d = Date.parse("2026-08-24T00:00:00Z"); d <= Date.parse("2026-12-14T00:00:00Z"); d += 7 * 864e5) weeks.push(new Date(d).toISOString().slice(0, 10));
  const wk = (d) => { const s = typeof d === "string" ? d.slice(0, 10) : localDate(new Date(d).getTime(), "America/New_York"); let w = null; for (const x of weeks) if (x <= s) w = x; return w || "before"; };
  const count = (list) => { const m = {}; for (const x of list) { const w = wk(x); m[w] = (m[w] || 0) + 1; } return m; };
  const invUsed = (await q("select used_at from public.invites where program_id = any($1) and used_at is not null", [T])).map((r) => r.used_at);
  const audit = [...(await q("select changed_at d from public.grade_history where program_id = any($1)", [T])).map((r) => r.d), ...(await q("select at d from public.admin_audit where org_id = any($1) or admin_id = any($2)", [O, U])).map((r) => r.d)];
  const uploads = (await q("select created_at from public.uploads where program_id = any($1)", [T])).map((r) => r.created_at);
  const mail = await q("select created_at, status from public.report_mail where program_id = any($1)", [T]);
  const series = { games: count(games.map((g) => g.doc.date)), uploads: count(uploads), "invites used": count(invUsed), "sign-ups": count(users.map((u) => u.created_at)), "audit entries": count(audit),
    "report mail rows": count(mail.map((m) => m.created_at)) };
  console.log("      week of      " + Object.keys(series).map((k) => k.padStart(17)).join(""));
  for (const w of ["before", ...weeks]) { const row = Object.values(series).map((m) => String(m[w] || 0).padStart(17)).join(""); if (/[1-9]/.test(row) || w >= "2026-09-28") console.log(`      ${w.padEnd(12)} ${row}`); }
  info("report mail rows by status", Object.entries(mail.reduce((m, x) => ((m[x.status] = (m[x.status] || 0) + 1), m), {})).map(([k, n]) => `${k} ${n}`).join(", ") || "none");

  await db.end();
  console.log(fails ? `\n${fails} check(s) FAILED` : "\nall checks passed");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
