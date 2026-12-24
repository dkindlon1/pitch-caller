// A2a: the A1 fixes Drew ruled on (Dec 17, second set). Quality strike words against the code (ruling 3), doubleheader
// order (ruling 4), the phone dock's "More" (ruling 5), and the movement map following the window.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Ev } from "./report_data.ts";
import { outcome } from "./report_outcomes.ts";
import { fromEvents, inWindow, loggedAt, moveWindow, outingsOf, QUALITY_WORDS, trend, undecided, type DashRow, type MoveDot } from "./dash_now.ts";
import { playerNav, coachNav, abilities } from "./nav.ts";

// ---------------------------------------------------------------- ruling 3: the words say exactly what the code counts
// Every case the words name, run through outcome() (report_outcomes.ts, the one definition) and the dashboard's own
// "unknown" rule. quality = a strike that isn't negative.
const isQ = (e: { res: string; out?: string; contact?: string }) => { const r = { ...e, count: "0-0", out: e.out ?? null, contact: e.contact ?? null } as unknown as DashRow;
  if (undecided(r)) return "unknown"; const o = outcome(e)!; return o.strike && !o.negative ? "quality" : o.strike ? "other" : "ball"; };
test("quality strike: every case the words name matches report_outcomes", () => {
  const cases: [string, { res: string; out?: string; contact?: string }, string][] = [
    ["called strike", { res: "cstrike" }, "quality"],
    ["swinging strike", { res: "whiff" }, "quality"],
    ["a foul", { res: "foul" }, "quality"],
    ["in play, an out (no contact logged)", { res: "play", out: "OUT" }, "quality"],
    ["in play, an error counts as an out", { res: "play", out: "E" }, "quality"],
    ["in play, weak contact, an out", { res: "play", out: "OUT", contact: "weak" }, "quality"],
    ["a weak-contact hit counts", { res: "play", out: "1B", contact: "weak" }, "quality"],
    ["a weak-contact double counts too", { res: "play", out: "2B", contact: "weak" }, "quality"],
    ["solid contact, an out", { res: "play", out: "OUT", contact: "solid" }, "quality"],
    ["hard contact even when caught", { res: "play", out: "OUT", contact: "hard" }, "other"],
    ["a hit that wasn't weak contact (none logged)", { res: "play", out: "1B" }, "other"],
    ["a hit with solid contact", { res: "play", out: "HR", contact: "solid" }, "other"],
    ["a ball", { res: "ball" }, "ball"],
    ["a hit batter is a ball", { res: "hbp" }, "ball"],
    ["in play, no result and no contact (TrackMan): unknown", { res: "play" }, "unknown"],
    ["in play, no result, solid contact: unknown", { res: "play", contact: "solid" }, "unknown"],
  ];
  for (const [what, e, want] of cases) assert.equal(isQ(e), want, what);
  // and the words name each of those
  for (const w of ["called or swinging strike", "a foul", "weak contact (a weak-contact hit counts)", "an out without hard contact", "an error counts as an out"]) assert.ok(QUALITY_WORDS.quality.includes(w), w);
  for (const w of ["hard contact (even when caught)", "a hit that wasn’t weak contact"]) assert.ok(QUALITY_WORDS.other.includes(w), w);
  assert.ok(QUALITY_WORDS.short.includes("weak-contact hit still counts"));
  assert.ok(QUALITY_WORDS.ball.includes("hit batters"));
});

// ---------------------------------------------------------------- ruling 4: doubleheaders
const T0 = Date.UTC(2026, 4, 2, 17, 0, 0);   // May 2, 2026, 17:00 UTC
const id36 = (ms: number, tail = "0a1b2c3d4e5f") => `eve_${ms.toString(36)}${tail}`;
/** a one-batter game: three called strikes, pitch ids logged from `ms` on (or plain ids) */
function g3(gameId: string, ms: number | null): Ev[] {
  return [0, 1, 2].map((i) => ({ id: ms === null ? `${gameId}_${i}` : id36(ms + i * 20000), gameId, n: i + 1, type: "pitch", pitcherId: "me", pitchId: "p_fb", pitchName: "Fastball",
    kind: "FB", bs: "R", ph: "R", count: `0-${i}`, res: "cstrike", end: i === 2, paEnd: i === 2 ? "k" : null } as Ev));
}
const P = [{ id: "p_fb", name: "Fastball", kind: "FB" }];
test("loggedAt reads the game app's ids, and nothing else", () => {
  assert.equal(loggedAt(id36(T0)), T0);
  assert.equal(loggedAt("gam_sim_0001"), null);
  assert.equal(loggedAt("eve_sim14_g1_1"), null);
  assert.equal(loggedAt(null), null);
});
test("doubleheader: the game played second is Game 2 and 'this outing', whichever game id sorts first", () => {
  for (const [early, late] of [["gam_a", "gam_z"], ["gam_z", "gam_a"]]) {
    // the early game's first pitch at 17:00, the late game's at 20:30 (same date)
    const evs = [...g3(late, T0 + 3.5 * 3600000), ...g3(early, T0), ...g3("gam_prev", Date.UTC(2026, 3, 25, 17))];
    const games = [{ id: early, date: "2026-05-02" }, { id: late, date: "2026-05-02" }, { id: "gam_prev", date: "2026-04-25" }];
    const rows = fromEvents(evs, games, P, "R");
    const os = outingsOf(rows);
    assert.deepEqual(os.map((o) => [o.game, o.gameNo, o.ofDay, o.orderedBy]), [["gam_prev", 1, 1, null], [early, 1, 2, "logged"], [late, 2, 2, "logged"]], `ids ${early}/${late}`);
    const out = inWindow(rows, { kind: "outing" });
    assert.deepEqual([...new Set(out.map((r) => r.game))], [late], "this outing = the later game");
    const t = trend(rows, { kind: "outing" });
    assert.deepEqual(t.map((x) => [x.gameNo, x.ofDay]), [[2, 2]], "this outing still says Game 2 of 2");
    assert.deepEqual(trend(rows, { kind: "last5" }).map((x) => [x.date, x.gameNo, x.ofDay]), [["2026-04-25", 1, 1], ["2026-05-02", 1, 2], ["2026-05-02", 2, 2]]);
    // the rows run in that order too (Game 1's pitches before Game 2's)
    assert.deepEqual([...new Set(rows.length ? inWindow(rows, { kind: "season" }).map((r) => r.game) : [])], ["gam_prev", early, late]);
  }
});
test("doubleheader with no logged times: the game plan's times decide when both have one; else the order entered, said so", () => {
  for (const [a, b] of [["gam_a", "gam_z"], ["gam_z", "gam_a"]]) {
    const evs = [...g3(a, null), ...g3(b, null)];
    // b is planned at 13:00, a at 17:30: b is Game 1 whatever the ids
    const planned = fromEvents(evs, [{ id: a, date: "2026-05-02", time: "17:30" }, { id: b, date: "2026-05-02", time: "13:00" }], P, "R");
    assert.deepEqual(outingsOf(planned).map((o) => [o.game, o.gameNo, o.orderedBy]), [[b, 1, "planned"], [a, 2, "planned"]]);
    assert.deepEqual([...new Set(inWindow(planned, { kind: "outing" }).map((r) => r.game))], [a]);
    // one plan time missing: the order entered (game id), and orderedBy says "entered" so the screen can say so
    const one = fromEvents(evs, [{ id: a, date: "2026-05-02", time: "17:30" }, { id: b, date: "2026-05-02", time: null }], P, "R");
    const os = outingsOf(one);
    assert.deepEqual(os.map((o) => o.orderedBy), ["entered", "entered"]);
    assert.deepEqual(os.map((o) => o.game), [a, b].sort());
  }
});
test("doubleheader: a logged time outside the game's date window is not used (an id that only looks like a time)", () => {
  const far = Date.UTC(2031, 0, 1);
  const rows = fromEvents([...g3("gam_a", far), ...g3("gam_b", T0)], [{ id: "gam_a", date: "2026-05-02" }, { id: "gam_b", date: "2026-05-02" }], P, "R");
  assert.deepEqual(outingsOf(rows).map((o) => o.orderedBy), ["entered", "entered"]);
});
test("one game a day: no game numbers", () => {
  const rows = fromEvents(g3("gam_a", T0), [{ id: "gam_a", date: "2026-05-02" }], P, "R");
  assert.deepEqual(outingsOf(rows).map((o) => [o.gameNo, o.ofDay, o.orderedBy]), [[1, 1, null]]);
});

// ---------------------------------------------------------------- ruling 5: the phone dock
test("player dock: Home, Dashboard, Stats, Recap stay on the phone bar; the other four go under More", () => {
  const nav = playerNav("t", "p");
  assert.equal(nav.length, 8);
  assert.deepEqual(nav.filter((x) => !x.phoneMore).map((x) => x.key), ["home", "dashboard", "stats", "recap"]);
  assert.deepEqual(nav.filter((x) => x.phoneMore).map((x) => x.key), ["arsenal", "uploads", "learned", "profile"]);
  const coach = coachNav({ team_id: "t", org_id: "o", role: "head", perms: { call_games: true, review_uploads: true, manage_roster: true, manage_staff: true, manage_opponents: true }, is_owner: true, active: true, status: "active" });
  // A3a: the coach's phone bar cut off "Settings"; with more than four items, the first three stay and the rest go under More
  assert.deepEqual(coach.filter((x) => !x.phoneMore).map((x) => x.key), ["games", "roster", "opponents"]);
  assert.deepEqual(coach.filter((x) => x.phoneMore).map((x) => x.key), ["staff", "settings", "billing", "app"]);
  // four or fewer: nothing moves (Home plus four fit)
  const asst = coachNav({ team_id: "t", org_id: "o", role: "assistant", perms: { call_games: true }, is_owner: false, active: true, status: "active" });
  assert.ok(asst.length <= 4 && asst.every((x) => !x.phoneMore));
});

// ---------------------------------------------------------------- the movement map follows the window
test("movement map: latest upload day, latest five, the season; bullpens kept and counted", () => {
  const dot = (date: string, session = "bullpen"): MoveDot => ({ type: "Slider", kind: "SL", ivb: 1, hb: -5, developing: false, date, session });
  const days = ["2026-02-10", "2026-03-01", "2026-03-08", "2026-03-15", "2026-03-22", "2026-03-29", "2026-04-05"];
  const dots = days.flatMap((d, i) => [dot(d, i % 2 ? "game" : "bullpen"), dot(d, i % 2 ? "game" : "bullpen")]);
  const one = moveWindow(dots, { kind: "outing" });
  assert.deepEqual([one.days, one.dots.length, one.sessions, one.allDays], [["2026-04-05"], 2, { bullpen: 2 }, 7]);
  const five = moveWindow(dots, { kind: "last5" });
  assert.deepEqual([five.days, five.dots.length, five.sessions], [days.slice(2), 10, { game: 4, bullpen: 6 }]);
  const season = moveWindow(dots, { kind: "season", seasonStart: "2026-03-01" });
  assert.deepEqual([season.days.length, season.dots.length], [6, 12]);
  assert.equal(moveWindow(dots, { kind: "season", seasonStart: null }).dots.length, 14);
  const none = moveWindow(dots, { kind: "season", seasonStart: "2027-01-01" });
  assert.deepEqual([none.days, none.dots.length, none.allDays], [[], 0, 7]);
  assert.deepEqual(moveWindow([], { kind: "outing" }), { dots: [], days: [], sessions: {}, allDays: 0 });
});

// ---------------------------------------------------------------- iPad fixes, round 1: who may add a pitcher (as the database)
test("adding a pitcher: manage_roster on the staff, or a pitching coach; never an owner off the staff, a caller, a viewer or a player", () => {
  const row = (role: string | null, perms: Record<string, boolean> = {}, x = {}) => ({ team_id: "t", org_id: "o", role, perms, is_owner: false, active: true, status: "active", ...x });
  const may = (...a: Parameters<typeof row>) => abilities(row(...a)).addPitchers;
  assert.equal(may("head", { manage_roster: true }), true);
  assert.equal(may("pitching", { edit_grades: true }), true);
  assert.equal(may("pitching", {}, { active: false }), false);
  assert.equal(abilities(row("pitching", { edit_grades: true })).manage("manage_roster"), false);
  for (const r of ["caller", "viewer", "player"]) assert.equal(may(r, { call_games: true, edit_grades: true }), false, r);
  assert.equal(may(null, {}, { is_owner: true }), false);
});
