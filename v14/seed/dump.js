/*
 * Demo world S2e, D3: dump the seed rows of the local database in a form two builds can be compared in, and compare two
 * dumps. Reads ONLY the database (its own code; nothing from the generator). LOCAL only.
 *   node v14/seed/dump.js <label>            -> v14/seed/.local/dump_<label>.json, prints rows and a hash per table
 *   node v14/seed/dump.js --compare A B      -> per table: rows and hash of each, same or DIFFERENT; exit 1 if any differ
 *
 * Left out of the comparison (A4, approved Dec 22; nothing else is left out):
 *   columns  synced_at, sync_xid, synced_by, built_at, created_at, updated_at, cache_key (database clock and sync stamps)
 *   document keys  createdAt, updatedAt, deletedAt, ts, startedAt, endedAt, at (the documents' clock keys; a deletedAt, and
 *                  the deleted_at column, are compared as deleted or not, never as a time)
 * Ids are not compared as written: database-made ids (accounts, organizations, teams, invite tokens; report mail and job
 * rows' own ids are left out, as below) and the app's own record ids (which hold the page clock, Date.now(), and random bytes: app/db.js uid) are each
 * replaced by a stable label made from what the row is (a pitcher by team and name, a game by team, date and order, an
 * event by its game and running number, and so on); a row whose own id has no label (a database serial or uuid nothing
 * else names) keeps everything but that id. Every other column and key is compared: pitches, results, grades, counts,
 * states, and every other date (which the dating step sets; timestamps as calendar dates, below).
 * Auth tables (users, identities, sessions, refresh_tokens, mfa_amr_claims, audit_log_entries) are compared too, less
 * the random sign-in secrets in DROP_AUTH; sessions are labelled by user and order of creation.
 * Dated columns (Drew, Dec 22): every timestamp column still compared (with or without a time zone; without one it holds
 * UTC) is compared as its calendar date in the team's time zone (the row's team; an organization's teams; an account's
 * teams by membership; America/New_York when none), not the exact time. Date columns are compared as written.
 * A28 (approved Dec 22, on one condition): a column or document key is left out only where its value is a date, a time,
 * an id or a random secret. The dump checks every left-out value against that (A28 line, PASS or FAIL; exit 1 on FAIL)
 * and never prints a secret: a value that fails is shown only for non-secret items, cut to 60 characters.
 */
"use strict";
const { Client } = require("pg");
const { execFileSync } = require("child_process");
const fs = require("fs"), path = require("path"), crypto = require("crypto");

const ROOT = path.join(__dirname, "../.."), LOCAL = path.join(__dirname, ".local");
const DROP_COLS = new Set(["synced_at", "sync_xid", "synced_by", "built_at", "created_at", "updated_at", "cache_key"]);
const DROP_KEYS = new Set(["createdAt", "updatedAt", "deletedAt", "ts", "startedAt", "endedAt", "at"]);
// sign-in secrets the auth server makes at random each build (and never to be printed): left out, listed here
const DROP_AUTH = { "auth.users": ["encrypted_password", "confirmation_token", "recovery_token", "email_change_token_new", "email_change_token_current", "phone_change_token", "reauthentication_token"],
  "auth.sessions": ["refresh_token_hmac_key"], "auth.refresh_tokens": ["token", "parent"] };
const canon = (x) => Array.isArray(x) ? `[${x.map(canon).join(",")}]` : x && typeof x === "object" && !(x instanceof Date) ? `{${Object.keys(x).sort().map((k) => `${JSON.stringify(k)}:${canon(x[k])}`).join(",")}}` : JSON.stringify(x);
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex").slice(0, 16);

if (process.argv[2] === "--compare") {
  const [A, B] = process.argv.slice(3);
  const a = JSON.parse(fs.readFileSync(path.join(LOCAL, `dump_${A}.json`), "utf8")), b = JSON.parse(fs.readFileSync(path.join(LOCAL, `dump_${B}.json`), "utf8"));
  let diff = 0, same = 0;
  console.log(`${"table".padEnd(30)} ${A.padStart(26)} ${B.padStart(26)}  result`);
  for (const t of [...new Set([...Object.keys(a.tables), ...Object.keys(b.tables)])].sort()) {
    const x = a.tables[t] || { rows: [] }, y = b.tables[t] || { rows: [] }, hx = sha(x.rows.join("\n")), hy = sha(y.rows.join("\n"));
    const ok = hx === hy && x.rows.length === y.rows.length; ok ? same++ : diff++;
    console.log(`${t.padEnd(30)} ${`${x.rows.length} ${hx}`.padStart(26)} ${`${y.rows.length} ${hy}`.padStart(26)}  ${ok ? "same" : "DIFFERENT"}`);
    if (!ok) { const sx = new Set(x.rows), sy = new Set(y.rows); const ox = x.rows.filter((r) => !sy.has(r)).slice(0, 2), oy = y.rows.filter((r) => !sx.has(r)).slice(0, 2); for (const r of ox) console.log(`    only ${A}: ${r.slice(0, 400)}`); for (const r of oy) console.log(`    only ${B}: ${r.slice(0, 400)}`); }
  }
  const planOk = !!a.planSha256 && a.planSha256 === b.planSha256;
  const a28ok = !!(a.a28 && a.a28.pass && b.a28 && b.a28.pass);   // review 1: a dump that failed A28 can't compare clean
  console.log(`A28 in both dumps: ${a28ok ? "pass" : "FAIL (or missing)"}`);
  console.log(`plan hash: ${a.planSha256 || "-"} vs ${b.planSha256 || "-"} ${planOk ? "same" : "DIFFERENT (or missing)"}`);
  console.log(`${same} tables the same, ${diff} different`);
  process.exit(diff || !planOk || !a28ok ? 1 : 0);
}

(async () => {
  const LABEL = process.argv[2]; if (!LABEL) { console.error("usage: dump.js <label> | --compare A B"); process.exit(2); }
  const S = JSON.parse(execFileSync("npx", ["-y", "supabase@2.122.1", "status", "-o", "json"], { cwd: ROOT, shell: process.platform === "win32", stdio: ["ignore", "pipe", "ignore"] }).toString());
  if (!/^postgres(ql)?:\/\/[^@]*@(127\.0\.0\.1|localhost)[:/]/.test(S.DB_URL)) throw new Error("refusing: the database is not local");
  const db = new Client({ connectionString: S.DB_URL }); await db.connect();
  const q = async (sql, args) => (await db.query(sql, args)).rows;
  const orgs = await q("select id, name from public.organizations where name like 'Seed: %'");
  const teams = await q("select p.id, p.name from public.programs p join public.organizations o on o.id = p.org_id where o.name like 'Seed: %'");
  const users = await q("select id, email from auth.users where email like '%@example.test'");
  const T = teams.map((t) => t.id), O = orgs.map((o) => o.id), U = users.map((u) => u.id);
  const tn = Object.fromEntries(teams.map((t) => [t.id, t.name]));
  // time zones for calendar dates: team, organization (its teams'), account (its teams' by membership)
  const NY = "America/New_York";
  const teamTz = Object.fromEntries((await q("select p.id, p.org_id, p.timezone from public.programs p where p.id = any($1) order by p.id", [T])).map((r) => [r.id, r.timezone || NY]));
  const orgTz = {}; for (const r of await q("select id, org_id, timezone from public.programs where id = any($1) order by name", [T])) if (!orgTz[r.org_id]) orgTz[r.org_id] = r.timezone || NY;
  const userTz = {}; for (const r of await q("select m.user_id::text u, p.timezone from public.members m join public.programs p on p.id = m.program_id where m.user_id = any($1) order by p.name", [U])) if (!userTz[r.u]) userTz[r.u] = r.timezone || NY;
  const calDate = (v, tz, naive) => { const d = new Date(naive && !/[zZ]|[+-]\d\d:?\d\d$/.test(v) ? v + "Z" : v); if (isNaN(d)) return v;
    return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(d); };
  const colType = {}; for (const r of await q("select table_schema s, table_name t, column_name c, data_type d from information_schema.columns where table_schema in ('public', 'auth')")) colType[`${r.s}.${r.t}.${r.c}`] = r.d;
  // A28: what each left-out value is; anything else fails
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const isTime = (v) => (typeof v === "number" && (v === 0 || (v >= 1e12 && v < 1e13))) || (typeof v === "string" && /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?([zZ]|[+-]\d{2}(:?\d{2})?)?)?$/.test(v) && !isNaN(new Date(v.length > 10 && !/[zZ]|[+-]\d\d:?\d\d$/.test(v) ? v + "Z" : v)));
  const KIND = {   // per left-out column: the kind its values must be
    synced_at: ["time", isTime], created_at: ["time", isTime], updated_at: ["time", isTime], built_at: ["time", isTime],
    sync_xid: ["id (transaction id)", (v) => Number.isInteger(Number(v)) && String(v) !== "" && Number(v) >= 0],
    synced_by: ["id (account)", (v) => typeof v === "string" && UUID.test(v)],
    cache_key: ["id (cache key: bundle hash and a hash of the inputs, web/lib/projected_job.ts cacheKey)", (v) => typeof v === "string" && /^[0-9a-f]{64}:[0-9a-f]{32}$/.test(v)] };
  const SECRET = (v) => typeof v === "string" && (v === "" || /^[A-Za-z0-9+/=_\-.$]{8,}$/.test(v));
  const a28 = {}; const note = (item, kind, ok, v, secret) => { const r = (a28[item] = a28[item] || { kind, n: 0, bad: 0, ex: [] }); r.n++; if (!ok) { r.bad++; if (!secret && r.ex.length < 3) r.ex.push(String(JSON.stringify(v)).slice(0, 60)); } };

  // ------------------------------------------------------------------ labels for ids
  const L = new Map();
  for (const o of orgs) L.set(o.id, `org ${o.name}`);
  for (const t of teams) L.set(t.id, `team ${t.name}`);
  for (const u of users) L.set(u.id, `user ${u.email}`);
  for (const r of await q("select id, program_id, doc from public.pitchers where program_id = any($1)", [T])) {
    L.set(r.id, `pitcher ${tn[r.program_id]}/${r.doc.name}`);
    for (const x of r.doc.pitches || []) if (x && x.id) L.set(x.id, `pitch ${tn[r.program_id]}/${r.doc.name}/${x.name}`);
  }
  for (const r of await q("select id, program_id, doc from public.teams where program_id = any($1)", [T])) L.set(r.id, `doc-team ${tn[r.program_id]}/${r.doc.name}`);
  for (const r of await q("select id, program_id, doc from public.hitters where program_id = any($1)", [T])) L.set(r.id, `hitter ${tn[r.program_id]}/${L.get(r.doc.teamId) || r.doc.teamId}/${r.doc.number}/${r.doc.name}`);
  for (const r of await q("select id, program_id, doc from public.catchers where program_id = any($1)", [T])) L.set(r.id, `catcher ${tn[r.program_id]}/${r.doc.name}`);
  const games = await q("select id, program_id, doc from public.games where program_id = any($1) order by program_id, doc->>'date', (doc->>'startedAt')::bigint", [T]);
  const nth = {}; for (const g of games) { const k = `${tn[g.program_id]} ${g.doc.date}`; nth[k] = (nth[k] || 0) + 1; L.set(g.id, `game ${k} #${nth[k]}`); if (g.doc.deviceId) L.set(g.doc.deviceId, `device ${tn[g.program_id]}`); }
  for (const r of await q("select id, program_id, doc from public.events where program_id = any($1)", [T])) L.set(r.id, `event ${L.get(r.doc.gameId) || r.doc.gameId} seq ${r.doc.seq}`);
  const packs = await q("select id, program_id, doc from public.packs where program_id = any($1) order by program_id, (doc->>'at')::bigint", [T]);
  const pn = {}; for (const p of packs) { pn[p.program_id] = (pn[p.program_id] || 0) + 1; L.set(p.id, `pack ${tn[p.program_id]} #${pn[p.program_id]}`); }
  for (const r of await q("select token, program_id, role, email, pitcher_id from public.invites where program_id = any($1)", [T])) L.set(r.token, `invite ${tn[r.program_id]}/${r.role}/${r.email || ""}/${L.get(r.pitcher_id) || ""}`);
  for (const r of await q("select held_id, program_id, pitcher_id from public.minors where program_id = any($1)", [T])) L.set(r.held_id, `held ${L.get(r.pitcher_id) || r.pitcher_id}`);   // 'held_' || gen_random_uuid()
  // auth: identities by user and provider; sessions by user and order of creation (ties broken by what else they hold)
  for (const r of await q("select id, user_id, provider from auth.identities where user_id = any($1)", [U])) L.set(r.id, `identity ${L.get(r.user_id)}/${r.provider}`);
  const ses = await q("select id, user_id from auth.sessions where user_id = any($1) order by user_id, created_at, refreshed_at nulls first, not_after nulls first, aal, user_agent", [U]);
  const sn = {}; for (const r of ses) { const k = L.get(r.user_id); sn[k] = (sn[k] || 0) + 1; L.set(r.id, `session ${k} #${sn[k]}`); }
  // device ids on every record, not only games
  for (const t of ["pitchers", "teams", "hitters", "catchers", "events", "packs", "learned"]) for (const r of await q(`select program_id, doc->>'deviceId' d from public.${t} where program_id = any($1) and doc ? 'deviceId'`, [T])) if (r.d && !L.has(r.d)) L.set(r.d, `device ${tn[r.program_id]}`);
  // review 1: rows S3 and S4 add (none in an S2 build): seasons, uploads, recap share tokens (the public link's secret:
  // labelled, so a token is never written to a dump or printed), purge stand-ins
  for (const r of await q("select id, program_id, name, start_date::text sd from public.seasons where program_id = any($1)", [T])) L.set(r.id, `season ${tn[r.program_id]}/${r.name}/${r.sd}`);
  { const un = {}; for (const r of await q("select id, program_id, pitcher_id, session_date::text sd, file_name from public.uploads where program_id = any($1) order by program_id, pitcher_id, session_date, file_name, n_pitches, id", [T])) {
    const k = `${tn[r.program_id]}/${L.get(r.pitcher_id) || r.pitcher_id}/${r.sd}`; un[k] = (un[k] || 0) + 1; L.set(r.id, `upload ${k} #${un[k]}`); } }
  { const sh = {}; for (const r of await q("select token, program_id, pitcher_id, season_id from public.recap_shares where program_id = any($1) order by program_id, pitcher_id, season_id nulls first, created_at", [T])) {
    const k = `${tn[r.program_id]}/${L.get(r.pitcher_id) || r.pitcher_id}/${r.season_id ? L.get(r.season_id) || "season ?" : "current"}`; sh[k] = (sh[k] || 0) + 1; L.set(r.token, `share ${k} #${sh[k]}`); } }
  for (const r of await q("select program_id, pitcher_id, stand_in from public.purged where program_id = any($1)", [T])) if (r.stand_in) L.set(r.stand_in, `stand-in ${tn[r.program_id]}/${L.get(r.pitcher_id) || r.pitcher_id}`);
  if (!orgs.length || !teams.length) throw new Error("no seed found (no organization named 'Seed: ...' with teams): nothing to dump");
  const keys = [...L.keys()].filter((k) => k && k.length >= 8).sort((a, b) => b.length - a.length);
  const re = new RegExp(keys.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "g");
  const relabel = (s) => s.replace(re, (m) => L.get(m));

  // ------------------------------------------------------------------ every seed table
  // clock keys left out, except that a deletedAt is kept as deleted or not (a state)
  const clean = (x) => Array.isArray(x) ? x.map(clean) : x && typeof x === "object" && !(x instanceof Date) ? Object.fromEntries(Object.keys(x).filter((k) => {
    if (DROP_KEYS.has(k)) note(`document key ${k}`, "time (or none)", x[k] === null || x[k] === undefined || isTime(x[k]), x[k]);
    return !DROP_KEYS.has(k) || k === "deletedAt"; }).map((k) => (k === "deletedAt" ? ["deleted", !!x[k]] : [k, clean(x[k])]))) : x;
  const tables = await q(`select table_schema s, table_name t from information_schema.tables where table_type = 'BASE TABLE' and (table_schema = 'public' or (table_schema = 'auth' and table_name in ('users', 'identities', 'sessions', 'refresh_tokens', 'mfa_amr_claims', 'audit_log_entries'))) order by 1, 2`);
  const hasCol = async (s, t, c) => (await q("select 1 from information_schema.columns where table_schema = $1 and table_name = $2 and column_name = $3", [s, t, c])).length > 0;
  const out = { label: LABEL, dropped: { columns: [...DROP_COLS], documentKeys: [...DROP_KEYS], auth: DROP_AUTH }, tables: {} };
  for (const { s, t } of tables) {
    let scope, arr;
    if (s === "auth") { arr = U.map(String); scope = t === "users" ? "x.id::text = any($1)" : t === "mfa_amr_claims" ? "x.session_id in (select id from auth.sessions where user_id::text = any($1))" : t === "audit_log_entries" ? "((x.payload ->> 'actor_id') = any($1) or (x.payload -> 'traits' ->> 'user_id') = any($1))" : "x.user_id::text = any($1)"; }
    else if (t === "organizations") { scope = "x.id = any($1)"; arr = O; }
    else if (await hasCol(s, t, "program_id")) { scope = "x.program_id = any($1)"; arr = T; }
    else if (t === "admin_audit") { scope = "(x.org_id = any($1) or x.admin_id = any($2))"; arr = O; }   // review 1: rows with no org, by the seed admin
    else if (await hasCol(s, t, "org_id")) { scope = "x.org_id = any($1)"; arr = O; }
    else if (await hasCol(s, t, "user_id")) { scope = "x.user_id = any($1)"; arr = U; }
    else continue;
    let rows = await q(`select to_jsonb(x) j from ${s}.${t} x where ${scope}`, /\$2/.test(scope) ? [arr, U] : [arr]);
    const dropHere = new Set(DROP_AUTH[`${s}.${t}`] || []);
    const lines = rows.map(({ j }) => {
      const o = {};
      const tz = j.program_id ? teamTz[j.program_id] || NY : t === "organizations" ? orgTz[j.id] || NY : j.org_id ? orgTz[j.org_id] || NY
        : s === "auth" ? userTz[String(t === "users" ? j.id : j.user_id || (j.payload && (j.payload.actor_id !== "00000000-0000-0000-0000-000000000000" ? j.payload.actor_id : j.payload.traits && j.payload.traits.user_id)))] || NY
        : j.user_id ? userTz[String(j.user_id)] || NY : NY;
      for (const [k, v] of Object.entries(j)) {
        if (DROP_COLS.has(k)) { if (v !== null) { const [kind, ok] = KIND[k]; note(`column ${k}`, kind, ok(v), v); } continue; }
        if (dropHere.has(k)) { if (v !== null) note(`${s}.${t}.${k}`, "random secret", SECRET(v), v, true); continue; }
        // an own id: kept when it holds a labelled id (a learned row's "p:<pitcher>", "h2:<hitter>"; compared after
        // relabelling); left out only when nothing names it (a database serial or uuid), checked to be one
        if (k === "id" && typeof v !== "object" && !L.has(String(v)) && relabel(String(v)) === String(v)) { note("column id (own id nothing else names)", "id", Number.isInteger(Number(v)) || UUID.test(String(v)), v); continue; }
        if (k === "deleted_at") { if (v !== null) note("column deleted_at (compared as deleted or not)", "time", isTime(typeof v === "string" && /^\d+$/.test(v) ? Number(v) : v), v); o.deleted = v !== null && v !== 0 && v !== "0"; continue; }   // the stamp is the page clock (real ms): compared as deleted or not
        const ty = colType[`${s}.${t}.${k}`];
        if (v !== null && (ty === "timestamp with time zone" || ty === "timestamp without time zone")) { o[k] = calDate(v, tz, ty === "timestamp without time zone"); continue; }   // Drew, Dec 22: the calendar date in the team's time zone
        o[k] = k === "doc" ? clean(v) : v;
      }
      return canon(JSON.parse(relabel(JSON.stringify(o))));   // labels first, then keys sorted (raw ids would set the order)
    }).sort();
    out.tables[`${s}.${t}`] = { rows: lines };
  }
  await db.end();
  fs.mkdirSync(LOCAL, { recursive: true });
  const buildFile = path.join(__dirname, "out", `build_${LABEL}.json`);
  if (fs.existsSync(buildFile)) out.planSha256 = JSON.parse(fs.readFileSync(buildFile, "utf8")).planSha256;
  fs.writeFileSync(path.join(LOCAL, `dump_${LABEL}.json`), JSON.stringify(out) + "\n");
  let total = 0;
  for (const [k, v] of Object.entries(out.tables)) { if (v.rows.length) console.log(`${k.padEnd(30)} ${String(v.rows.length).padStart(6)} rows  ${sha(v.rows.join("\n"))}`); total += v.rows.length; }
  console.log(`${total} rows in ${Object.values(out.tables).filter((v) => v.rows.length).length} tables; plan ${out.planSha256 || "-"}`);
  // A28's condition, checked on every left-out value of this database
  let a28bad = 0;
  for (const [item, r] of Object.entries(a28).sort()) { a28bad += r.bad; console.log(`A28  ${r.bad ? "FAIL" : "ok  "}  ${item.padEnd(52)} ${String(r.n).padStart(6)} values, kind ${r.kind}${r.bad ? `; ${r.bad} not: ${r.ex.join(", ") || "(secret, not shown)"}` : ""}`); }
  console.log(`${a28bad ? "FAIL" : "PASS"}  A28: every left-out column and document key holds only dates, times, ids or random secrets (${Object.keys(a28).length} items checked${a28bad ? `; ${a28bad} values not` : ""})`);
  out.a28 = { pass: !a28bad, items: Object.fromEntries(Object.entries(a28).map(([k, r]) => [k, { kind: r.kind, n: r.n, bad: r.bad }])) };
  fs.writeFileSync(path.join(LOCAL, `dump_${LABEL}.json`), JSON.stringify(out) + "\n");
  console.log(`dated columns compared as the calendar date in the team's time zone (Drew, Dec 22)`);
  if (a28bad) process.exitCode = 1;
  console.log(`left out (A4): columns ${[...DROP_COLS].join(", ")}; document keys ${[...DROP_KEYS].join(", ")}; auth secrets ${Object.entries(DROP_AUTH).map(([k, v]) => `${k} ${v.join(", ")}`).join("; ")}; ids replaced by labels (an own id nothing names is left out)`);
})().catch((e) => { console.error(e); process.exit(2); });
