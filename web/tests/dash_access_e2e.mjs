// A1b: who can read a pitcher's dashboard data, against the LOCAL Supabase seeded by web/tests/dash_seed.js (TEST DATA).
// The read (web/lib/dash_fetch.ts) runs with each person's own token, so the database's rules decide:
//   - a player sees only himself (his own pitcher: everything; another pitcher: nothing, by either path);
//   - another team's coach sees nothing; a signed-out request gets nothing;
//   - the player's numbers equal the coach's for the same pitcher (the called-spot lookup adds back every aim, nothing else);
//   - the called-spot lookup returns nothing for ids that are not this pitcher's.
//   node web/tests/dash_access_e2e.mjs
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { dashRows, aimLookup, movementDots } from "../lib/dash_fetch.ts";
import { now, pickSource } from "../lib/dash_now.ts";
const require = createRequire(import.meta.url);
const { createClient } = require("@supabase/supabase-js");
const here = path.dirname(fileURLToPath(import.meta.url));
const seed = JSON.parse(fs.readFileSync(path.join(here, "screens/dash_seed.json"), "utf8"));
const S = JSON.parse(execFileSync("npx", ["-y", "supabase@2.122.1", "status", "-o", "json"], { cwd: path.join(here, "../.."), shell: process.platform === "win32", stdio: ["ignore", "pipe", "ignore"] }).toString());
if (!/^https?:\/\/(127\.0\.0\.1|localhost)[:/]/.test(S.API_URL)) throw new Error("local Supabase only");

let pass = 0, fail = 0;
const check = (ok, what) => { if (ok) { pass++; console.log(`  ok   ${what}`); } else { fail++; console.log(`  FAIL ${what}`); } };
const clientFor = async (who) => {
  if (!who) return createClient(S.API_URL, S.PUBLISHABLE_KEY, { auth: { persistSession: false } });
  const c = createClient(S.API_URL, S.PUBLISHABLE_KEY, { auth: { persistSession: false } });
  const { error } = await c.auth.signInWithPassword({ email: `${who}@test.local`, password: seed.pass });
  if (error) throw error;
  return c;
};
const db = { id: (p) => ({ id: p, hand: p === "pit_sim22" ? "L" : "R", pitches: [] }) };
// what each path returns, or "error: ..." (an error is also nothing)
const read = async (sb, pitcher, who, aims) => {
  try { const r = await dashRows(sb, seed.team, db.id(pitcher), who, aims); return { piq: r.piq.length, tm: r.tm.length, games: r.games, rows: r, aims: r.aims }; }
  catch (e) { return { piq: 0, tm: 0, games: 0, error: String(e.message || e) }; }
};
const lookup = (pitcher) => aimLookup(S.API_URL, S.SECRET_KEY, seed.team, pitcher);
const nothing = (r) => r.piq === 0 && r.tm === 0;

const coach = await clientFor("coach"), player = await clientFor("player"), newbie = await clientFor("newbie"), other = await clientFor("other"), anon = await clientFor(null);

console.log("1. The pitcher himself");
const mine = await read(player, "pit_sim14", "player", lookup("pit_sim14"));
check(mine.piq === seed.pitchers.pit_sim14.pitches, `player sees his own ${mine.piq} called pitches (seeded ${seed.pitchers.pit_sim14.pitches})`);
check(mine.tm > 0, `player sees his own TrackMan game pitches (${mine.tm})`);
check(mine.aims.asked === mine.piq && mine.aims.added === mine.piq, `called spots added back for his own pitches only: asked ${mine.aims.asked}, added ${mine.aims.added}`);
check((await movementDots(player, seed.team, "pit_sim14")).length > 0, "player sees his own movement dots");
const nb = await read(newbie, "pit_sim40", "player", lookup("pit_sim40"));
check(nb.piq === 7, `the new pitcher sees his own 7 pitches (${nb.piq})`);

console.log("2. A player asking for someone else");
for (const [who, c, target] of [["player", player, "pit_sim22"], ["player", player, "pit_sim40"], ["newbie", newbie, "pit_sim14"]]) {
  const a = await read(c, target, "player", lookup(target)), b = await read(c, target, "staff");
  check(nothing(a) && nothing(b), `${who} asking for ${target}: nothing by his own path (${a.piq}/${a.tm}${a.error ? ", " + a.error : ""}) or the coach path (${b.piq}/${b.tm}${b.error ? ", " + b.error : ""})`);
  check((await movementDots(c, seed.team, target).catch(() => [])).length === 0, `${who} gets no movement dots of ${target}`);
}

console.log("3. Another team's coach");
for (const target of ["pit_sim14", "pit_sim22"]) {
  const a = await read(other, target, "staff"), b = await read(other, target, "player", lookup(target));
  check(nothing(a) && a.games === 0 && nothing(b), `other team's coach, ${target}: nothing (coach path ${a.piq}/${a.tm}/${a.games} games${a.error ? ", " + a.error : ""}; player path ${b.piq}/${b.tm}${b.error ? ", " + b.error : ""})`);
  check((await movementDots(other, seed.team, target).catch(() => [])).length === 0, `other team's coach gets no movement dots of ${target}`);
}

console.log("4. Signed out");
for (const target of ["pit_sim14", "pit_sim40"]) {
  const a = await read(anon, target, "staff"), b = await read(anon, target, "player", lookup(target));
  check(nothing(a) && nothing(b), `signed out, ${target}: nothing (${a.error || a.piq + "/" + a.tm}; ${b.error || b.piq + "/" + b.tm})`);
  check((await movementDots(anon, seed.team, target).catch(() => [])).length === 0, `signed out: no movement dots of ${target}`);
}

console.log("5. The coach, and the same numbers on both paths");
const staff = await read(coach, "pit_sim14", "staff");
check(staff.piq === mine.piq && staff.tm === mine.tm, `coach sees the same ${staff.piq} + ${staff.tm} pitches`);
let same = true;
for (const kind of ["outing", "last5", "season"]) for (const src of ["all", "pitchiq", "trackman"]) {
  const a = JSON.stringify(now(pickSource(mine.rows.piq, mine.rows.tm, src), { kind, seasonStart: mine.rows.seasonStart }));
  const b = JSON.stringify(now(pickSource(staff.rows.piq, staff.rows.tm, src), { kind, seasonStart: staff.rows.seasonStart }));
  if (a !== b) { same = false; console.log(`    differs: ${kind} ${src}`); }
}
check(same, "every number on the player's dashboard equals the coach's (9 window x source views)");
const noAim = await read(player, "pit_sim14", "player");
check(JSON.stringify(now(noAim.rows.piq, { kind: "season" }).command) !== JSON.stringify(now(mine.rows.piq, { kind: "season" }).command),
  "without the called-spot lookup, the player's command numbers differ (the lookup is what makes them equal)");

console.log("6. The called-spot lookup takes only this pitcher's ids");
const theirIds = (await read(coach, "pit_sim22", "staff")).rows.piq.length ? (await coach.from("events").select("id").eq("program_id", seed.team).eq("pitcher_id", "pit_sim22").limit(50)).data.map((r) => r.id) : [];
check(theirIds.length === 50 && (await lookup("pit_sim14")(theirIds)).size === 0, `50 of Sim Pitcher 22's event ids asked under Sim Pitcher 14: 0 returned`);
check((await lookup("pit_sim14")(['x") or (true', "ev_pit_sim14_00001"])).size === 1, "an id that isn't an id is dropped; a real one comes back");

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
