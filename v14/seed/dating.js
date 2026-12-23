/*
 * Demo world S2d: the dating step (A5, approved for LOCAL only). Called by build.js; changes seed rows only, each by its
 * primary key, never another row. Two parts:
 *
 * datePeople (right after the accounts are made, before any game, so report mail is owed as it would be in real use):
 *   explicit sign-up dates (SIGNUPS below, Aug 24 to Oct 8) for each seed account, and from them auth.users
 *   created_at / updated_at / email_confirmed_at, auth.identities created_at / updated_at, legal_acceptances.accepted_at,
 *   organizations.created_at, programs.created_at, members.added_at, invites.created_at / used_at (staff invites).
 *
 * dateGames (after the last game): every server-written timestamp in a seed row that carries the real build time (at or
 *   after the build's real start) is moved to the faked time of the step that wrote it. The build records a clock
 *   timeline: each time it sets an iPad's clock (or does a dated server step) it notes the real moment and the faked one;
 *   a row stamped at real time t gets fake = anchor.fake + (t - anchor.real) floored to whole minutes, from the last
 *   anchor at or before t (the iPads' own clocks run on in real time the same way; whole minutes so two builds agree). Rows stamped before the first anchor (sign-ins while the
 *   accounts were made) use their own account's anchor (real creation time -> sign-up date). The same rule moves a
 *   document's numbers, at any depth, that are real-time stamps of this build (createdAt, served.at, statusLog[].at ...) where the server stamped
 *   them with the real time (the under-13 player's re-sent record, A19). Dates the iPads wrote (their faked clocks) are
 *   all before the real start and are left alone.
 *   Tables with triggers that would overwrite the change (pc_stamp sets synced_at to now() on every write; others watch
 *   the documents) are updated with their user triggers off, in one transaction per table, and turned back on; a check
 *   at the end reads every trigger on those tables and shows each is on.
 * Returns the list of columns set directly, with row counts (D5c).
 */
"use strict";

const T = (iso) => new Date(iso);
// sign-up dates (local times as UTC instants; Eastern daylight time until Nov 1)
const SIGNUPS = {
  lv_head: T("2026-08-24T23:12:00Z"), rv_coach: T("2026-08-28T00:05:00Z"), nf_head: T("2026-08-31T14:30:00Z"), su_head: T("2026-09-02T17:00:00Z"),
  pc_head: T("2026-09-04T22:40:00Z"), lv_pitch: T("2026-09-09T23:20:00Z"), nf_pitch: T("2026-09-11T15:10:00Z"), nf_caller: T("2026-09-14T20:45:00Z"),
  nf_viewer: T("2026-09-17T01:30:00Z"), su_pitch: T("2026-09-19T18:15:00Z"), parent_r14_07: T("2026-10-08T13:30:00Z"),
};
const min = (d, m) => new Date(d.getTime() + m * 60000);
const DOC_KEYS = ["createdAt", "updatedAt", "deletedAt", "ts", "startedAt", "endedAt"];

async function datePeople(db, { people, orgId, teamId }) {
  const set = [];
  const upd = async (sql, args, label) => { const r = await db.query(sql, args); set.push([label, r.rowCount]); };
  for (const [k, p] of Object.entries(people)) {
    const su = SIGNUPS[k]; if (!su) throw new Error("no sign-up date for " + k);
    await upd("update auth.users set created_at = $2, updated_at = $2, email_confirmed_at = $2 where id = $1", [p.id, su], "auth.users created_at, updated_at, email_confirmed_at");
    await upd("update auth.identities set created_at = $2, updated_at = $2 where user_id = $1", [p.id, su], "auth.identities created_at, updated_at");
    await upd("update public.legal_acceptances set accepted_at = $2 where user_id = $1", [p.id, min(su, 2)], "legal_acceptances.accepted_at");
  }
  // owners: the organization 20 minutes after sign-up, each team 5 minutes later; the owner's own membership with it
  const owners = Object.entries(people).filter(([k]) => /_head$|^rv_coach$/.test(k));
  for (const [k, p] of owners) {
    const prog = Object.keys(orgId).find((pk) => pk === p.program); if (!prog) continue;
    const su = SIGNUPS[k];
    await upd("update public.organizations set created_at = $2 where id = $1", [orgId[prog], min(su, 20)], "organizations.created_at");
    const teams = (await db.query("select id from public.programs where org_id = $1 order by id", [orgId[prog]])).rows.map((r) => r.id);
    // the order the build made them (teamId's insertion order)
    const made = Object.values(teamId).filter((t) => teams.includes(t));
    for (const [i, t] of made.entries()) {
      await upd("update public.programs set created_at = $2 where id = $1", [t, min(su, 25 + 5 * i)], "programs.created_at");
      await upd("update public.members set added_at = $3 where program_id = $1 and user_id = $2", [t, p.id, min(su, 25 + 5 * i)], "members.added_at");
    }
  }
  // invited staff: the invite 2 days before they signed up, used 5 minutes after
  for (const [k, p] of Object.entries(people).filter(([k2]) => !/_head$|^rv_coach$|^parent_/.test(k2))) {
    const su = SIGNUPS[k];
    await upd("update public.invites set created_at = $2, used_at = $3 where lower(email) = lower($1) and used_at is not null", [p.email, min(su, -2 * 1440), min(su, 5)], "invites.created_at, used_at");
    await upd("update public.members set added_at = $2 where user_id = $1", [p.id, min(su, 5)], "members.added_at");
  }
  return summarize(set);
}

function summarize(set) { const m = new Map(); for (const [l, n] of set) m.set(l, (m.get(l) || 0) + n); return [...m.entries()].map(([l, n]) => `${l}: ${n}`); }

// a timeline: [{ real, fake }] sorted by real; userAnchors: { userId: { real, fake } }
function mapper(anchors, userAnchors) {
  const A = anchors.slice().sort((a, b) => a.real - b.real);
  let fallback = 0;
  const f = (t, user) => {
    const x = t.getTime();
    // each anchor's real time is read just BEFORE the step it starts (build.js; the database clock and node's differ by
    // under 1 ms, measured Dec 22), so every write of a step is at or after its anchor and before the next one
    let lo = -1; for (let i = 0; i < A.length && A[i].real <= x; i++) lo = i;
    // whole minutes after the anchor (floored), so two builds give the same dates: a step's writes land seconds after it
    const m = (d) => Math.floor(d / 60000) * 60000;
    if (lo < 0) { const u = user && userAnchors[user]; if (u && x >= u.real) return new Date(u.fake + m(x - u.real)); fallback++; return new Date(A[0].fake - m(A[0].real - x) - 60000); }
    return new Date(A[lo].fake + m(x - A[lo].real));
  };
  f.fallbacks = () => fallback;
  return f;
}

async function dateGames(db, { realStart, anchors, userAnchors, teams, orgs, users }) {
  const map = mapper(anchors, userAnchors), set = [], touched = new Set();
  const q = async (sql, args) => (await db.query(sql, args)).rows;
  const start = new Date(realStart - 1000);
  const pkOf = async (schema, table) => (await q(`select a.attname c from pg_index i join pg_class t on t.oid = i.indrelid join pg_namespace n on n.oid = t.relnamespace
    join pg_attribute a on a.attrelid = t.oid and a.attnum = any(i.indkey) where i.indisprimary and n.nspname = $1 and t.relname = $2 order by array_position(i.indkey, a.attnum)`, [schema, table])).map((r) => r.c);
  const trig = async (schema, table) => (await q(`select count(*)::int n from pg_trigger t join pg_class c on c.oid = t.tgrelid join pg_namespace n on n.oid = c.relnamespace where not t.tgisinternal and n.nspname = $1 and c.relname = $2`, [schema, table]))[0].n;
  // which seed rows each table holds, and through which column
  const cols = await q(`select table_schema s, table_name t, column_name c, data_type d from information_schema.columns
    where ((table_schema = 'public') or (table_schema = 'auth' and table_name in ('users', 'identities', 'sessions', 'refresh_tokens', 'audit_log_entries', 'mfa_amr_claims', 'one_time_tokens')))
      and data_type in ('timestamp with time zone', 'timestamp without time zone') order by 1, 2, 3`);
  const has = async (s, t, c) => (await q("select 1 from information_schema.columns where table_schema = $1 and table_name = $2 and column_name = $3", [s, t, c])).length > 0;
  const tables = [...new Set(cols.map((r) => `${r.s}.${r.t}`))];
  for (const st of tables) {
    const [s, t] = st.split(".");
    const dcols = cols.filter((r) => r.s === s && r.t === t).map((r) => r.c);
    let scope, arr, userCol = null;
    if (s === "auth") {
      arr = users;
      if (t === "users") { scope = "x.id = any($1::uuid[])"; userCol = "x.id::text"; }
      else if (t === "mfa_amr_claims") { scope = "x.session_id in (select id from auth.sessions where user_id = any($1::uuid[]))"; userCol = "(select user_id::text from auth.sessions ss where ss.id = x.session_id)"; }
      else if (t === "audit_log_entries") { scope = "((x.payload ->> 'actor_id') = any($1::text[]) or (x.payload -> 'traits' ->> 'user_id') = any($1::text[]))"; userCol = "coalesce(nullif(x.payload ->> 'actor_id', '00000000-0000-0000-0000-000000000000'), x.payload -> 'traits' ->> 'user_id')"; }   // sign-up rows: actor 000..0, the user in traits
      else if (t === "refresh_tokens") { scope = "x.user_id = any($1::text[])"; userCol = "x.user_id::text"; }
      else { scope = "x.user_id = any($1::uuid[])"; userCol = "x.user_id::text"; }
    } else if (t === "organizations") { scope = "x.id = any($1::uuid[])"; arr = orgs; }
    else if (await has(s, t, "program_id")) { scope = "x.program_id = any($1::uuid[])"; arr = teams; if (await has(s, t, "user_id")) userCol = "x.user_id::text"; }
    else if (t === "admin_audit") { scope = "(x.org_id = any($1::uuid[]) or x.admin_id = any($2::uuid[]))"; arr = orgs; }   // rows with no org, by the seed admin (S4)
    else if (await has(s, t, "org_id")) { scope = "x.org_id = any($1::uuid[])"; arr = orgs; }
    else if (await has(s, t, "user_id")) { scope = "x.user_id = any($1::uuid[])"; arr = users; userCol = "x.user_id::text"; }
    else continue;   // holds no seed row (waitlist and the like)
    // a timestamp without a time zone holds a UTC wall time (the auth server writes UTC): read it as UTC here (the client
    // would read it as local time, 5 hours late; dating defect 1 of S2c) and write it back as UTC below
    const naive = (c) => cols.find((r) => r.s === s && r.t === t && r.c === c).d === "timestamp without time zone";
    const pk = await pkOf(s, t); if (!pk.length) throw new Error(`${st}: no primary key`);
    const isDoc = s === "public" && (await has(s, t, "doc")) && (await has(s, t, "synced_at"));
    const args = /\$2/.test(scope) ? [arr, users] : [arr];
    const rows = await q(`select row(${pk.map((c) => "x." + c).join(", ")})::text k, ${userCol || "null"} u, ${dcols.map((c) => (naive(c) ? `(x.${c} at time zone 'UTC') ${c}` : `x.${c}`)).join(", ")}${isDoc ? ", x.doc" : ""} from ${s}.${t} x where ${scope}`, args);
    const changes = {}; const docChanges = [];
    for (const r of rows) {
      for (const c of dcols) {
        const v = r[c]; if (!v) continue;
        const d = v instanceof Date ? v : new Date(v);
        if (d >= start) (changes[c] = changes[c] || []).push([r.k, map(d, r.u)]);
      }
      if (isDoc && r.doc) {
        // any number at any depth that is a real-time stamp of this build (milliseconds from the build's start to now):
        // top-level clock keys and nested ones alike (learned rows' served.at and profile.at, games' statusLog[].at)
        let ch = false; const hi = Date.now() + 60000;
        const walk = (x) => { if (Array.isArray(x)) return x.map(walk); if (x && typeof x === "object") { const o = {}; for (const k of Object.keys(x)) o[k] = walk(x[k]); return o; }
          if (typeof x === "number" && x >= start.getTime() && x <= hi) { ch = true; return map(new Date(x), null).getTime(); } return x; };
        const nd = walk(r.doc);
        if (ch) docChanges.push([r.k, nd]);
      }
    }
    if (!Object.keys(changes).length && !docChanges.length) continue;
    const off = (await trig(s, t)) > 0;
    await db.query("begin");
    try {
      if (off) { await db.query(`alter table ${s}.${t} disable trigger user`); touched.add(st); }
      for (const [c, list] of Object.entries(changes)) {
        const tz = cols.find((r) => r.s === s && r.t === t && r.c === c).d === "timestamp without time zone";
        const r = await db.query(`update ${s}.${t} x set ${c} = v.val${tz ? " at time zone 'UTC'" : ""} from (select unnest($1::text[]) k, unnest($2::timestamptz[]) val) v where row(${pk.map((p) => "x." + p).join(", ")})::text = v.k`, [list.map((x) => x[0]), list.map((x) => x[1])]);
        set.push([`${st}.${c}`, r.rowCount]);
      }
      if (docChanges.length) {
        const r = await db.query(`update ${s}.${t} x set doc = v.d from (select unnest($1::text[]) k, unnest($2::jsonb[]) d) v where row(${pk.map((p) => "x." + p).join(", ")})::text = v.k`, [docChanges.map((x) => x[0]), docChanges.map((x) => JSON.stringify(x[1]))]);
        set.push([`${st}.doc (every number, at any depth, that is a real-time stamp of this build)`, r.rowCount]);
      }
      if (off) await db.query(`alter table ${s}.${t} enable trigger user`);
      await db.query("commit");
    } catch (e) { await db.query("rollback"); throw e; }
  }
  // every trigger on the tables touched is on again
  const trigState = [];
  for (const st of touched) { const [s, t] = st.split("."); for (const r of await q(`select t.tgname, t.tgenabled::text e from pg_trigger t join pg_class c on c.oid = t.tgrelid join pg_namespace n on n.oid = c.relnamespace where not t.tgisinternal and n.nspname = $1 and c.relname = $2 order by 1`, [s, t])) trigState.push(`${st}.${r.tgname}=${r.e}`); }
  const allOn = trigState.every((x) => x.endsWith("=O"));
  return { set: summarize(set), triggersTurnedOff: [...touched], triggersBackOn: allOn, triggerState: trigState, fallbacks: map.fallbacks() };
}

module.exports = { datePeople, dateGames, SIGNUPS, mapper };
