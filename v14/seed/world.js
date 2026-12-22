/*
 * Demo world: the fixed world definition (S2b). Plain data, no randomness: programs, teams, game dates, staff, pitchers
 * (tier, planned game pitches, arsenal with the coach's grades, true grades over the window), stories and the habits
 * pinned to games. schedule.js turns this into v14/seed/schedule.json (every game, its pitchers and planned counts);
 * check_schedule.js checks that file. Nothing here touches a database.
 *
 * Dates: the window is the 12 weeks Sep 28 to Dec 20, 2026. "First 3 weeks" = Sep 28 to Oct 18; "last 3 weeks" = Nov 30
 * to Dec 20 (D5b, A21).
 */
"use strict";

const WINDOW = { start: "2026-09-28", end: "2026-12-20", first3End: "2026-10-18", last3Start: "2026-11-30", a2Start: "2026-12-14" };

// one pitch: [name, the app's pitch type, velo, coach's 1-5 command (strike grade = twice it, PCV14Game prefill), 1-5
// grade]. Kind and shape are the app's own for that type (PCDB.PITCH_TYPES, app/db.js:218-223, copied here; S2c: the
// S2b names "CT", "FS", "ride", "sink", "sweep", "loopy" were not the app's and made the outcome model throw on a cutter)
const APP_TYPES = { "Four-seam": ["FB", "rides"], Sinker: ["SI", "run"], Cutter: ["FC", ""], Slider: ["SL", "tight"], Curveball: ["CB", ""], Changeup: ["CH", "fade"], Splitter: ["CH", "split"] };
const P = (name, type, velo, command, grade) => ({ name, type, kind: APP_TYPES[type][0], shape: APP_TYPES[type][1], velo, command, grade });
const FB = (v, c = 3, g = 3) => P("Fastball", "Four-seam", v, c, g);
const SI = (v, c = 3, g = 3) => P("Sinker", "Sinker", v, c, g);
const SL = (v, c = 3, g = 3) => P("Slider", "Slider", v, c, g);
const CB = (v, c = 3, g = 3) => P("Curveball", "Curveball", v, c, g);
const CH = (v, c = 3, g = 3) => P("Changeup", "Changeup", v, c, g);
const CT = (v, c = 3, g = 3) => P("Cutter", "Cutter", v, c, g);
const SP = (v, c = 3, g = 3) => P("Splitter", "Splitter", v, c, g);

// true grades over time: { pitchName: [[date, command], ...] } interpolated by date; a pitch not listed plays at the
// coach's own command (the coach's grades are right). Only the stories move a true grade.
const PROGRAMS = [
  { key: "lakeview", org: "Seed: Lakeview HS", level: "hs", engine: "v14", tz: "America/New_York",
    teams: [{ key: "LV", name: "Seed: Lakeview Varsity", level: "hs", projected: true }],
    staff: [{ key: "lv_head", name: "Seed Coach Dana Whitfield", role: "head", owner: true }, { key: "lv_pitch", name: "Seed Coach Marcus Bell", role: "pitching", invited: true }] },
  { key: "rivers", org: "Seed: Rivers Travel", level: "travel", engine: "v14", tz: "America/New_York",
    teams: [{ key: "R16", name: "Seed: Rivers 16U", level: "travel", projected: true }, { key: "R14", name: "Seed: Rivers 14U", level: "travel", projected: true }],
    staff: [{ key: "rv_coach", name: "Seed Coach Tony Alvarez", role: "head", owner: true, alsoOn: { R14: "pitching", manageRoster: true } }] },
  { key: "northfield", org: "Seed: Northfield College", level: "college_d3", engine: "v13", tz: "America/New_York",
    teams: [{ key: "NF", name: "Seed: Northfield Baseball", level: "college_d3", projected: false }],
    staff: [{ key: "nf_head", name: "Seed Coach Ellen Park", role: "head", owner: true }, { key: "nf_pitch", name: "Seed Coach Sam Ortiz", role: "pitching", invited: true },
      { key: "nf_caller", name: "Seed Coach Jordan Lee", role: "caller", invited: true }, { key: "nf_viewer", name: "Seed Viewer Chris Nolan", role: "viewer", invited: true }] },
  { key: "summit", org: "Seed: Summit D1", level: "college_d1", engine: "v13", tz: "America/Chicago",
    teams: [{ key: "SU", name: "Seed: Summit Baseball", level: "college_d1", projected: false }],
    staff: [{ key: "su_head", name: "Seed Coach Ray Holloway", role: "head", owner: true }, { key: "su_pitch", name: "Seed Coach Nina Shah", role: "pitching", invited: true }] },
  { key: "lapsed", org: "Seed: Pinecrest HS", level: "hs", engine: "v14", tz: "America/New_York", lapsed: true,
    teams: [{ key: "PC", name: "Seed: Pinecrest Varsity", level: "hs", projected: false }],
    staff: [{ key: "pc_head", name: "Seed Coach Lou Carver", role: "head", owner: true }] },
];

// games: [date, time, opponent key, home?, flags]; flags: dh (1 or 2: Game 1 / Game 2 of a doubleheader), innings
// (scheduled innings; 14U tournament games under a time limit end after 6; decided by the loop), partial (charting stops after that many
// innings; the game is still ended), offline (charted with no signal, synced the next day), nextMorning (ended the next
// morning), the hour is local
const GAMES = {
  LV: [["2026-09-29", "16:30", "Brookfield", true], ["2026-10-05", "16:30", "Carver Tech", false], ["2026-10-10", "11:00", "Westlake", true],
    ["2026-10-15", "16:30", "Hollis", false], ["2026-10-20", "16:30", "Brookfield", false, { offline: true }], ["2026-10-26", "16:30", "Granite Falls", true],
    ["2026-11-05", "16:00", "Carver Tech", true], ["2026-11-10", "16:00", "Westlake", false, { partial: 4 }], ["2026-11-14", "11:00", "Hollis", true],
    ["2026-11-19", "16:00", "Granite Falls", false], ["2026-11-24", "16:00", "Brookfield", true, { nextMorning: true }], ["2026-12-01", "16:00", "Carver Tech", false],
    ["2026-12-07", "16:00", "Westlake", true], ["2026-12-12", "11:00", "Hollis", false], ["2026-12-17", "16:00", "Granite Falls", true]],
  R16: [["2026-10-03", "09:00", "Valley Storm 16U", true, { dh: 1 }], ["2026-10-03", "13:30", "Bayside 16U", false, { dh: 2 }], ["2026-10-11", "10:00", "Metro Elite 16U", true],
    ["2026-10-17", "09:00", "Lakes Thunder 16U", false], ["2026-10-24", "12:00", "Valley Storm 16U", true],
    ["2026-10-31", "09:00", "Bayside 16U", true], ["2026-11-14", "11:00", "North Shore 16U", false],
    ["2026-12-05", "09:00", "Metro Elite 16U", false, { dh: 1 }], ["2026-12-05", "13:30", "Lakes Thunder 16U", true, { dh: 2, partial: 3 }], ["2026-12-19", "10:00", "North Shore 16U", true]],
  R14: [["2026-10-10", "09:00", "Valley Storm 14U", true, { dh: 1, innings: 6 }], ["2026-10-10", "13:00", "Bayside 14U", false, { dh: 2, innings: 6 }], ["2026-10-18", "10:00", "Metro Elite 14U", true, { innings: 6 }],
    ["2026-10-24", "11:00", "Lakes Thunder 14U", false, { innings: 6 }], ["2026-11-14", "10:00", "North Shore 14U", true, { innings: 6 }],
    ["2026-12-06", "10:00", "Valley Storm 14U", false, { innings: 6 }], ["2026-12-13", "12:00", "Metro Elite 14U", true, { innings: 6 }], ["2026-12-19", "15:00", "Bayside 14U", false, { innings: 6 }]],
  NF: [["2026-09-29", "15:00", "Hartwell", true], ["2026-10-03", "12:00", "St. Ambrose", false], ["2026-10-10", "12:00", "Kinley", true], ["2026-10-13", "15:00", "Oberlin Falls", false],
    ["2026-10-17", "12:00", "Hartwell", false], ["2026-10-24", "12:00", "Merritt", true], ["2026-10-27", "15:00", "Kinley", false], ["2026-10-31", "12:00", "St. Ambrose", true],
    ["2026-11-07", "12:00", "Oberlin Falls", true], ["2026-11-10", "14:30", "Merritt", false], ["2026-11-14", "12:00", "Hartwell", true], ["2026-11-21", "12:00", "Kinley", false],
    ["2026-11-24", "14:30", "St. Ambrose", true], ["2026-12-01", "14:30", "Oberlin Falls", false], ["2026-12-05", "12:00", "Merritt", true], ["2026-12-12", "12:00", "Hartwell", false],
    ["2026-12-15", "14:30", "Kinley", true], ["2026-12-19", "12:00", "St. Ambrose", false]],
  SU: [["2026-10-04", "13:00", "Plainsview", true], ["2026-10-25", "13:00", "Red River", false], ["2026-11-08", "13:00", "Cedar State", true],
    ["2026-11-22", "13:00", "Plainsview", false], ["2026-12-06", "13:00", "Red River", true], ["2026-12-18", "13:00", "Cedar State", false]],
  PC: [["2026-09-30", "16:30", "Elm Grove", true], ["2026-10-07", "16:30", "Fairhaven", false], ["2026-10-14", "16:30", "Elm Grove", false]],
};

// opponents: hitters per opponent, uneven (4 to 12), names generated in schedule.js from a fixed list
const OPP_HITTERS = { Brookfield: 12, "Carver Tech": 9, Westlake: 6, Hollis: 11, "Granite Falls": 4,
  "Valley Storm 16U": 10, "Bayside 16U": 7, "Metro Elite 16U": 12, "Lakes Thunder 16U": 5, "North Shore 16U": 9,
  "Valley Storm 14U": 8, "Bayside 14U": 4, "Metro Elite 14U": 11, "Lakes Thunder 14U": 6, "North Shore 14U": 9,
  Hartwell: 12, "St. Ambrose": 10, Kinley: 8, "Oberlin Falls": 12, Merritt: 7, Plainsview: 11, "Red River": 9, "Cedar State": 5, "Elm Grove": 7, Fairhaven: 4 };

// pitchers: key, team, name, hand, number, tier (HS / travel only), planned game pitches (PitchIQ-called), arsenal,
// truth (true command over time), story, flags
const IMPROVE = (from, to) => [[WINDOW.start, from], [WINDOW.end, to]];
const PITCHERS = [
  // Lakeview varsity (14)
  { key: "L01", team: "LV", name: "Evan Brooks", hand: "R", num: "12", tier: "full", total: 520, ars: [FB(84, 4, 4), SL(75, 3, 4), CH(77, 3, 3)], story: "suggestion dismissed (changeup, uploads; S3)" },
  { key: "L02", team: "LV", name: "Caleb Romero", hand: "R", num: "7", tier: "full", total: 430, ars: [FB(83, 3, 3), SL(74, 3, 4), CH(76, 3, 3)], story: "slider sweeper to gyro, manual mark (S3)", sliderVersions: true },
  { key: "L03", team: "LV", name: "Owen Mercer", hand: "L", num: "21", tier: "early", total: 175, ars: [FB(80, 2.5, 3), CB(68, 2.5, 3), CH(72, 2.5, 3)], story: "improves steadily", truthAll: IMPROVE(1.5, 5) },
  { key: "L04", team: "LV", name: "Isaac Turner", hand: "R", num: "15", tier: "early", total: 130,   // S2c: 160 -> 130 (pilot: fastball 67% of called; keeps him "early")
    ars: [FB(81, 2.5, 3), SL(72, 2.5, 3), CH(74, 2.5, 3)], story: "improves steadily", truthAll: IMPROVE(1.5, 5) },
  { key: "L05", team: "LV", name: "Mason Grady", hand: "R", num: "30", tier: "early", total: 140, ars: [FB(82, 3, 3), SL(73, 3, 3), CH(75, 3, 3)], story: "slider that does not land", truth: { Slider: [[WINDOW.start, 1], [WINDOW.end, 1]] } },
  { key: "L06", team: "LV", name: "Henry Vance", hand: "L", num: "33", tier: "ney", total: 85, ars: [FB(78), CB(66), CH(70), SL(70)], a21: true },
  { key: "L07", team: "LV", name: "Lucas Pratt", hand: "R", num: "9", tier: "ney", total: 70, ars: [FB(80), SL(71), CH(73)], a21: true },
  { key: "L08", team: "LV", name: "Noah Fields", hand: "R", num: "18", tier: "ney", total: 60, ars: [FB(79), CB(67), CH(72)], a21: true, a21spare: true },
  { key: "L09", team: "LV", name: "Wyatt Doyle", hand: "R", num: "24", tier: "ney", total: 45, ars: [FB(80), SL(71)] },
  { key: "L10", team: "LV", name: "Jack Hensley", hand: "L", num: "27", tier: "ney", total: 35, ars: [FB(77), CH(70)] },
  { key: "L11", team: "LV", name: "Ryan Cobb", hand: "R", num: "4", tier: "ney", total: 25, ars: [FB(79), CB(66)] },
  { key: "L12", team: "LV", name: "Dylan Shore", hand: "R", num: "36", tier: "new", total: 4, ars: [FB(78), SL(69)] },
  { key: "L13", team: "LV", name: "Cole Avery", hand: "L", num: "38", tier: "new", total: 4, ars: [FB(76), CH(69)] },
  { key: "L14", team: "LV", name: "Eli Navarro", hand: "R", num: "40", tier: "new", total: 0, ars: [FB(80), SL(71), CH(73)], bullpenOnly: true },
  // Rivers 16U (9)
  { key: "R16-01", team: "R16", name: "Gavin Park", hand: "R", num: "11", tier: "full", total: 380, ars: [FB(82, 3, 4), SL(72, 3, 4), CH(74, 3, 3)], story: "slider sweeper to gyro, upload suggestion (S3)", sliderVersions: true },
  { key: "R16-02", team: "R16", name: "Tyler Quinn", hand: "R", num: "5", tier: "early", total: 170, ars: [FB(79, 2.5, 3), CB(66, 2.5, 3), CH(71, 2.5, 3)], story: "improves steadily", truthAll: IMPROVE(1.5, 5) },
  { key: "R16-03", team: "R16", name: "Brady Klein", hand: "L", num: "19", tier: "early", total: 150, ars: [FB(77, 3, 3), SL(68, 3, 3), CH(70, 3, 3)], story: "slider that does not land", truth: { Slider: [[WINDOW.start, 1], [WINDOW.end, 1]] } },
  { key: "R16-04", team: "R16", name: "Logan Reyes", hand: "R", num: "22", tier: "early", total: 120, ars: [FB(80), SL(70), CH(72)], story: "injured two weeks", injured: ["2026-10-25", "2026-11-07"] },
  { key: "R16-05", team: "R16", name: "Carter Hale", hand: "R", num: "8", tier: "ney", total: 80, ars: [FB(79), CB(66), CH(71), SL(70)], a21: true },
  { key: "R16-06", team: "R16", name: "Aiden Cross", hand: "L", num: "14", tier: "ney", total: 60, ars: [FB(76), CB(64), CH(69)], a21: true, a21spare: true, under18: true },
  { key: "R16-07", team: "R16", name: "Miles Ford", hand: "R", num: "2", tier: "ney", total: 40, ars: [FB(78), SL(69)] },
  { key: "R16-08", team: "R16", name: "Jace Monroe", hand: "R", num: "25", tier: "ney", total: 25, ars: [FB(77), CH(70)] },
  { key: "R16-09", team: "R16", name: "Reid Collins", hand: "L", num: "31", tier: "new", total: 4, ars: [FB(75), CB(63)] },
  // Rivers 14U (9)
  { key: "R14-01", team: "R14", name: "Nate Simmons", hand: "R", num: "10", tier: "full", total: 300, ars: [FB(74, 3, 4), CB(61, 3, 4), CH(66, 3, 3)], story: "curveball suggestion left pending (uploads; S3)" },
  { key: "R14-02", team: "R14", name: "Sam Whitaker", hand: "R", num: "6", tier: "early", total: 150, ars: [FB(72), SL(63), CH(65)], a21: true },
  { key: "R14-03", team: "R14", name: "Leo Barrett", hand: "L", num: "13", tier: "early", total: 95,   // S2c: 110 -> 95 (pilot: fastball 87%)
    ars: [FB(70), CB(59), CH(63)], a21: true },
  { key: "R14-04", team: "R14", name: "Ben Ochoa", hand: "R", num: "17", tier: "ney", total: 75, ars: [FB(71), CB(60), CH(64), SL(62)], a21: true },
  { key: "R14-05", team: "R14", name: "Finn Gallagher", hand: "R", num: "20", tier: "ney", total: 55, ars: [FB(70), CH(63), CB(59)] },
  { key: "R14-06", team: "R14", name: "Max Duran", hand: "L", num: "23", tier: "ney", total: 40, ars: [FB(68), CB(58)] },
  { key: "R14-07", team: "R14", name: "Theo Lang", hand: "R", num: "3", tier: "ney", total: 25, ars: [FB(66), CH(60)], under13: true },
  { key: "R14-08", team: "R14", name: "Jonah Petty", hand: "R", num: "28", tier: "new", total: 4, ars: [FB(67), CB(57)] },
  { key: "R14-09", team: "R14", name: "Ezra Mills", hand: "L", num: "32", tier: "new", total: 4, ars: [FB(65), CH(59)] },
];
// Northfield (16) and Summit (10): no tiers (Projected is off for college); planned totals spread their games
const NF_NAMES = ["Adam Kerr", "Blake Huff", "Connor Ames", "Derek Stahl", "Ethan Moyer", "Felix Grant", "Grant Lowe", "Hugo Bates", "Ian Pruitt", "Joel Barker", "Kyle Dunn", "Liam Shea", "Marco Petit", "Nolan Rusk", "Oscar Vail", "Paul Ennis"];
const SU_NAMES = ["Aaron Tate", "Bryce Lund", "Chase Moreno", "Drew Kessler", "Elliot Wynn", "Frank Ito", "Gabe Sutton", "Hayden Roe", "Ivan Castro", "Jared Pike"];
const COLLEGE_ARS = [
  (v) => [FB(v, 4, 4), SL(v - 9, 3, 4), CH(v - 7, 3, 3)], (v) => [FB(v, 3, 3), CB(v - 12, 3, 4), CH(v - 8, 3, 3)], (v) => [SI(v - 1, 3, 3), SL(v - 8, 3, 3), CH(v - 7, 3, 3)],
  (v) => [FB(v, 3, 4), CT(v - 4, 3, 3), CB(v - 11, 3, 3)], (v) => [FB(v, 4, 3), SL(v - 9, 4, 3), SP(v - 6, 3, 4)],
];
const NF_TOTALS = [260, 240, 220, 200, 180, 170, 160, 150, 140, 130, 110, 95, 80, 60, 45, 30];
const SU_TOTALS = [150, 130, 110, 95, 80, 70, 55, 40, 30, 20];
NF_NAMES.forEach((n, i) => PITCHERS.push({ key: `N${String(i + 1).padStart(2, "0")}`, team: "NF", name: n, hand: i % 4 === 1 ? "L" : "R", num: String(40 + i), tier: null, total: NF_TOTALS[i], ars: COLLEGE_ARS[i % 5](88 - (i % 6)) }));
SU_NAMES.forEach((n, i) => PITCHERS.push({ key: `S${String(i + 1).padStart(2, "0")}`, team: "SU", name: n, hand: i % 3 === 2 ? "L" : "R", num: String(10 + i * 3), tier: null, total: SU_TOTALS[i], ars: COLLEGE_ARS[(i + 2) % 5](91 - (i % 5)) }));
// Pinecrest (lapsed, 6): 2 early, 4 not enough yet (A10)
// (totals moved from WORLD.md's about 90 / 70 / 60 / 50 / 35 / 25 so the two early ones' busiest pitch reaches the check's 55 in 3 games;
// the early two throw two pitches; decided by the loop, flagged)
[["X01", "Shane Holt", "R", "early", 115], ["X02", "Kurt Mendez", "L", "early", 95], ["X03", "Dale Ruiz", "R", "ney", 45], ["X04", "Troy Banks", "R", "ney", 40], ["X05", "Vince Lowry", "L", "ney", 30], ["X06", "Wade Pierce", "R", "ney", 20]]
  .forEach(([key, name, hand, tier, total], i) => PITCHERS.push({ key, team: "PC", name, hand, num: String(5 + i * 4), tier, total, ars: i < 2 ? [FB(81), SL(71)] : [FB(79), CB(66), CH(71)] }));

// grade changes made on the iPad (A19), between that team's games: [team, before-game date, pitcher, pitch, box, new value]
const GRADE_CHANGES = [
  ["LV", "2026-11-05", "L03", "Fastball", "strike_grade", 7], ["LV", "2026-11-14", "L04", "Fastball", "strike_grade", 7],
  ["LV", "2026-10-26", "L06", "Curveball", "confidence_grade", 5], ["R16", "2026-10-17", "R16-05", "Fastball", "strike_grade", 5],
  ["R16", "2026-10-24", "R16-02", "Fastball", "strike_grade", 6], ["R14", "2026-11-14", "R14-02", "Changeup", "confidence_grade", 7],
];

module.exports = { WINDOW, PROGRAMS, GAMES, OPP_HITTERS, PITCHERS, GRADE_CHANGES, APP_TYPES };
