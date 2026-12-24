// The scratch database clear_test_org_test.sh works on: the migrations, and one test organization, owned by an admin, with
// two teams and at least one row in every table that can point at an organization or a team.
const { Client } = require("pg"), crypto = require("crypto"), FX = require("../../supabase/test/teams_fixture.js");
(async () => {
  const su = new Client({ connectionString: process.env.DB_URL }); await su.connect();
  if (!process.env.SEED_ONLY) { await FX.applyAll(su); await su.query("create schema if not exists storage; create table if not exists storage.objects (id uuid default gen_random_uuid(), bucket_id text, name text)"); }
  const U = {};
  for (const n of ["drew", "coach", "player", "parent"]) { U[n] = crypto.randomUUID(); await su.query("insert into auth.users (id, email, email_confirmed_at) values ($1, $2, now())", [U[n], `${n}@test.local`]); }
  await su.query("insert into public.platform_admins (user_id) values ($1)", [U.drew]);
  await su.query("insert into public.legal_acceptances (user_id, doc, version, via) values ($1, 'terms', '2026-11-12-draft', 'signup')", [U.drew]);
  const org = (await FX.asUser(su, U.drew, "select public.pc_create_org('Drew''s Test Org', 'hs') id")).rows[0].id;
  const teams = []; for (const n of ["Hawks", "Owls"]) teams.push((await FX.asUser(su, U.drew, "select public.pc_create_team($1, $2, 'hs', 'America/New_York', 'head') id", [org, n])).rows[0].id);
  await su.query("update public.organizations set billing_status = 'active', stripe_customer_id = 'cus_x', stripe_subscription_id = 'sub_x'"); await su.query("update public.programs set status = 'active'");
  const t = teams[0], now = Date.now();
  await FX.addMember(su, t, U.coach, "pitching"); await FX.addMember(su, t, U.player, "player", ["pit_a"]); await FX.addMember(su, t, U.parent, "player", ["pit_kid"]);
  const pit = (id) => ({ id, name: id, hand: "R", createdAt: now, updatedAt: now, pitches: [{ id: "pt_" + id, name: "Fastball", kind: "FB", grade: 3, command: 3 }] });
  for (const id of ["pit_a", "pit_kid"]) await su.query("insert into public.pitchers (program_id, id, doc) values ($1, $2, $3)", [t, id, pit(id)]);
  await su.query("insert into public.minors (program_id, pitcher_id) values ($1, 'pit_kid')", [t]);
  await su.query("insert into public.guardian_consents (program_id, pitcher_id, guardian_user_id, method) values ($1, 'pit_kid', $2, 'test')", [t, U.parent]);   // deleting this runs the "held again" triggers
  await su.query("insert into public.deletion_log (program_id, pitcher_hash) values ($1, 'x'), (gen_random_uuid(), 'a team removed long ago')", [t]);
  await su.query("insert into private.stripe_events (id, type, created_at, org_id, result) values ('evt_1', 'x', now(), $1, 'applied'), ('evt_2', 'x', now(), null, 'unknown_org')", [org]);
  if ((await su.query("select to_regclass('private.alerts') r")).rows[0].r) await su.query("insert into private.alerts (problem) values ('export_failed:' || $1)", [org]);
  await FX.asUser(su, U.drew, "select public.pc_admin_org($1)", [org]);
  // the rest: one row each, made from the table's own columns, so a table added later is covered or this stops. The values are
  // fillers: this scratch database drops the tables' CHECK rules and skips triggers for them. The links between tables stay.
  if (process.env.SEED_ONLY) return su.end();
  const tables = (await su.query(`select s.nspname s, c.relname t from pg_class c join pg_namespace s on s.oid = c.relnamespace where s.nspname in ('public', 'private') and c.relkind = 'r'
    and exists (select 1 from pg_attribute a where a.attrelid = c.oid and a.attname in ('org_id', 'program_id') and not a.attisdropped) and c.relname <> 'admin_audit' order by 2`)).rows;
  for (const r of (await su.query("select conrelid::regclass::text t, conname c from pg_constraint where contype = 'c' and connamespace::regnamespace::text in ('public', 'private')")).rows) await su.query(`alter table ${r.t} drop constraint "${r.c}"`);
  const empty = async (x) => +(await su.query(`select count(*) n from ${x.s}.${x.t}`)).rows[0].n === 0, first = async (t) => (await su.query(`select id from public.${t} limit 1`)).rows[0]?.id, why = {};
  await su.query("set session_replication_role = replica");
  for (const x of [...tables].sort((a, b) => ["uploads", "seasons"].includes(b.t) - ["uploads", "seasons"].includes(a.t))) {
    if (!(await empty(x))) continue;
    const cols = (await su.query("select column_name c, data_type d, is_nullable n, column_default f, is_identity i, is_generated g from information_schema.columns where table_schema = $1 and table_name = $2", [x.s, x.t])).rows;
    const same = { org_id: org, program_id: t, pitcher_id: "pit_kid", user_id: U.parent, season_id: await first("seasons"), upload_id: await first("uploads"), id: x.t, doc: { id: x.t, pitcherId: "pit_kid", gameId: "g1", type: "pitch", createdAt: now, updatedAt: now } };
    const by = { uuid: U.drew, integer: 1, smallint: 1, bigint: 1, numeric: 1, real: 1, "double precision": 1, boolean: false, date: "2026-12-01", "timestamp with time zone": new Date(), jsonb: {}, ARRAY: "{}" };
    const use = cols.filter((c) => c.g !== "ALWAYS" && c.i !== "YES" && (c.c in same && !(c.c === "id" && c.f) || (c.n === "NO" && (!c.f || /auth\.uid/.test(c.f)))));
    await su.query(`insert into ${x.s}.${x.t} (${use.map((c) => c.c)}) values (${use.map((_, i) => "$" + (i + 1))})`, use.map((c) => (c.c in same ? same[c.c] : by[c.d] ?? "x"))).catch((e) => (why[x.t] = e.message));
  }
  await su.query("set session_replication_role = origin");
  for (const x of tables) if (await empty(x)) { console.error(`the seed has no row for ${x.s}.${x.t}: ${why[x.t] || ""}`); process.exitCode = 1; }
  console.log(`(seeded ${tables.length} tables)`); await su.end();
})().catch((e) => { console.error(e); process.exit(1); });
