/*
 * Demo world wrap-up: one player login for each team that has none, made the way build.js makes its people (an account
 * with the seed password, terms and privacy accepted, the coach's pc_invite for that pitcher, pc_accept_invite).
 * LOCAL only (lib.js refuses anything else), no reset, no mail. Safe to run twice: an existing email is skipped.
 *   node v14/seed/add_logins.js
 * Each login is linked to the pitcher with the most pitches on that team. Prints no key or password.
 */
"use strict";
const fs = require("fs"), path = require("path");
const L = require("./lib");

const PLAYERS = [   // team, the coach who invites, the player's email
  ["Seed: Lakeview Varsity", "seed-lv-head@example.test", "seed-player-lv@example.test"],
  ["Seed: Pinecrest Varsity", "seed-pc-head@example.test", "seed-player-pc@example.test"],
  ["Seed: Rivers 16U", "seed-rv-coach@example.test", "seed-player-r16@example.test"],
  ["Seed: Northfield Baseball", "seed-nf-head@example.test", "seed-player-nf@example.test"],
  ["Seed: Summit Baseball", "seed-su-head@example.test", "seed-player-su@example.test"],
];

(async () => {
  const st = await L.stack({ reset: false });
  const legalVer = (fs.readFileSync(path.join(L.ROOT, "web/lib/legal.ts"), "utf8").match(/LEGAL_VERSION = "([^"]+)"/) || [])[1];
  for (const [team, coach, pe] of PLAYERS) {
    if ((await st.db.query("select 1 from auth.users where email = $1", [pe])).rowCount) { console.log(`${pe}: already there`); continue; }
    const { rows: [t] } = await st.db.query("select id from public.programs where name = $1", [team]);
    const { rows: [p] } = await st.db.query(
      `select x.id, x.doc->>'name' as name from public.pitchers x
        where x.program_id = $1 and x.deleted_at is null
        order by (select count(*) from public.events e where e.program_id = x.program_id and e.pitcher_id = x.id) desc, x.id limit 1`, [t.id]);
    const tok = await st.rpc(coach, "pc_invite", { p: t.id, member_role: "player", pitcher: p.id, invite_email: pe });
    const uid = await st.user(pe, `Seed Player ${p.name}`);
    for (const d of ["terms", "privacy"]) await st.db.query("insert into public.legal_acceptances (user_id, doc, version, via) values ($1, $2, $3, 'portal') on conflict do nothing", [uid, d, legalVer]);
    await st.rpc(pe, "pc_accept_invite", { tok });
    console.log(`${pe}: player on ${team} as ${p.name}`);
  }
  await st.db.end();
})().catch((e) => { console.error(e.message); process.exit(1); });
