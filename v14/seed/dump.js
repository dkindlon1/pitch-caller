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
 * Ids are not compared as written: database-made ids (accounts, organizations, teams, invite tokens, report mail and job
 * row ids) and the app's own record ids (which hold the page clock, Date.now(), and random bytes: app/db.js uid) are each
 * replaced by a stable label made from what the row is (a pitcher by team and name, a game by team, date and order, an
 * event by its game and running number, and so on); a row whose own id has no label (a database serial or uuid nothing
 * else names) keeps everything but that id. Every other column and key is compared: pitches, results, grades, counts,
 * states, and every other date (which the dating step sets).
 * Auth tables (users, identities, sessions, refresh_tokens, mfa_amr_claims, audit_log_entries) are compared too, less
 * the random sign-in secrets in DROP_AUTH; sessions are labelled by user and order of creation.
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
  console.log(`plan hash: ${a.planSha256 || "-"} vs ${b.planSha256 || "-"} ${planOk ? "same" : "DIFFERENT (or missing)"}`);
  console.log(`${same} tables the same, ${diff} different`);
  process.exit(diff || !planOk ? 1 : 0);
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
  const keys = [...L.keys()].filter((k) => k && k.length >= 8).sort((a, b) => b.length - a.length);
  const re = new RegExp(keys.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "g");
  const relabel = (s) => s.replace(re, (m) => L.get(m));

  // ------------------------------------------------------------------ every seed table
  // clock keys left out, except that a deletedAt is kept as deleted or not (a state)
  const clean = (x) => Array.isArray(x) ? x.map(clean) : x && typeof x === "object" && !(x instanceof Date) ? Object.fromEntries(Object.keys(x).filter((k) => !DROP_KEYS.has(k) || k === "deletedAt").map((k) => (k === "deletedAt" ? ["deleted", !!x[k]] : [k, clean(x[k])]))) : x;
  const tables = await q(`select table_schema s, table_name t from information_schema.tables where table_type = 'BASE TABLE' and (table_schema = 'public' or (table_schema = 'auth' and table_name in ('users', 'identities', 'sessions', 'refresh_tokens', 'mfa_amr_claims', 'audit_log_entries'))) order by 1, 2`);
  const hasCol = async (s, t, c) => (await q("select 1 from information_schema.columns where table_schema = $1 and table_name = $2 and column_name = $3", [s, t, c])).length > 0;
  const out = { label: LABEL, dropped: { columns: [...DROP_COLS], documentKeys: [...DROP_KEYS], auth: DROP_AUTH }, tables: {} };
  for (const { s, t } of tables) {
    let scope, arr;
    if (s === "auth") { arr = U.map(String); scope = t === "users" ? "x.id::text = any($1)" : t === "mfa_amr_claims" ? "x.session_id in (select id from auth.sessions where user_id::text = any($1))" : t === "audit_log_entries" ? "((x.payload ->> 'actor_id') = any($1) or (x.payload -> 'traits' ->> 'user_id') = any($1))" : "x.user_id::text = any($1)"; }
    else if (t === "organizations") { scope = "x.id = any($1)"; arr = O; }
    else if (await hasCol(s, t, "program_id")) { scope = "x.program_id = any($1)"; arr = T; }
    else if (await hasCol(s, t, "org_id")) { scope = "x.org_id = any($1)"; arr = O; }
    else if (await hasCol(s, t, "user_id")) { scope = "x.user_id = any($1)"; arr = U; }
    else continue;
    let rows = await q(`select to_jsonb(x) j from ${s}.${t} x where ${scope}`, [arr]);
    const dropHere = new Set(DROP_AUTH[`${s}.${t}`] || []);
    const lines = rows.map(({ j }) => {
      const o = {};
      for (const [k, v] of Object.entries(j)) {
        if (DROP_COLS.has(k) || dropHere.has(k)) continue;
        if (k === "id" && typeof v !== "object" && !L.has(String(v))) continue;   // a database serial or uuid nothing else names
        if (k === "deleted_at") { o.deleted = v !== null && v !== 0 && v !== "0"; continue; }   // the stamp is the page clock (real ms): compared as deleted or not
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
  console.log(`left out (A4): columns ${[...DROP_COLS].join(", ")}; document keys ${[...DROP_KEYS].join(", ")}; auth secrets ${Object.entries(DROP_AUTH).map(([k, v]) => `${k} ${v.join(", ")}`).join("; ")}; ids replaced by labels (an own id nothing names is left out)`);
})().catch((e) => { console.error(e); process.exit(2); });
