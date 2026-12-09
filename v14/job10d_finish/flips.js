// V1.4 job 10d finish: the flips of the nine readings (v14/loop/DECISIONS_NEEDED.md, "Round 2 / Job B (10d): readings that
// change calls"). Each flip is a list of line replacements applied to an engine's text in memory, as v14/job10e/lib.js
// variantSource does: every edit's text must be found exactly once, edits are applied to the original text, and the edited
// text is never written into the repo (writeFlipped puts a copy under $PITCHIQ_DATA for the record).
//   flipSource(enginePath, id) -> { src, edits }    loadFlip(enginePath, bundlePath, id) -> { E, B }
// Flips 1b and 9b are extra, information-only readings of rows 1 and 9 (see the report's "Decided by the loop").
'use strict';
const fs = require('fs');
const path = require('path');

const FLIPS = [
  { id: '1', reading: 'A chase-up fastball counts as "up" for setup 1 (areas_of)',
    flip: 'only zone spots count as "up" (areas_of: the pitch before and the start aim test)',
    edits: [["  a.up = !!(sp && AREA_UP[sp]) || aim.intent === 'chase_up';",
             '  a.up = !!(sp && AREA_UP[sp]);']] },
  { id: '1b', reading: 'as 1, the start aim test only',
    flip: 'only zone spots count as "up" in the start aim test (aim_fits); the pitch before keeps areas_of',
    edits: [["  if (area === 'up' && !ar.up) return false;",
             "  if (area === 'up' && !(aim.spot && AREA_UP[aim.spot])) return false;"]] },
  { id: '2', reading: 'Setups 3, 4 and 9 have no area, so a fastball with no spot still starts setup 3',
    flip: 'a strike call with no spot starts none of setups 3, 4, 9 (their area is null)',
    edits: [["  if (area === 'zone_up' && !(aim.spot && ZONE_UP[aim.spot])) return false;\n  return true;",
             "  if (area === 'zone_up' && !(aim.spot && ZONE_UP[aim.spot])) return false;\n  if (area === null && aim.intent === 'strike' && !aim.spot) return false;\n  return true;"]] },
  { id: '3', reading: "A coach spot or a door counts as the call's own aim",
    flip: 'the aim test ignores coach spots and doors: it uses the chase intent, else (not at 2-0 / 3-0 / 3-1) the spot of 4.3 steps 2-4',
    edits: [['  return { spot: spot, source: source, door: door, starts: setup_starts(could, { intent: intent, spot: spot }, b) };',
             "  var tsp = null;\n  if (CHASE[intent]) tsp = intent;\n  else if (!STRIKE_ONLY[cnt]) { var fS = lowest(fin); if (fS && fS.number === 1) tsp = 'down'; else if (fS && fS.number === 2) tsp = 'away'; else tsp = start_spot(a, could, s, coach, sctx, b); }\n  return { spot: spot, source: source, door: door, starts: setup_starts(could, { intent: intent, spot: tsp }, b) };"]] },
  { id: '4', reading: 'The starting spot (4.3 step 3) is worked out before the aim test',
    flip: 'the aim test uses the spot without step 3 (a spot from step 3 counts as no spot in the test; the call keeps it)',
    edits: [["      if (ss) { spot = ss; source = 'setup'; }",
             "      if (ss) { spot = ss; source = 'setup'; var fromStart = true; }"],
            ['  return { spot: spot, source: source, door: door, starts: setup_starts(could, { intent: intent, spot: spot }, b) };',
             '  return { spot: spot, source: source, door: door, starts: setup_starts(could, { intent: intent, spot: fromStart ? null : spot }, b) };']] },
  { id: '5', reading: 'Brake "pitch type" = HS kind (FB, SI, FC one kind)',
    flip: "the brake keys by the app's kind (FB, SI, FC separate); piece 4 keeps the HS kind",
    edits: [["  s.game_log.forEach(function (e) { if (e.hitter_id === s.hitter.id && SWING_RESULTS[e.result]) missLast[HS_KIND[e.kind]] = e.result === 'whiff'; });",
             "  s.game_log.forEach(function (e) { if (e.hitter_id === s.hitter.id && SWING_RESULTS[e.result]) missLast[e.kind] = e.result === 'whiff'; });"],
            ['    c.missed = !!prep.pin.miss_last[HS_KIND[a0.kind]];',
             '    c.missed = !!prep.pin.miss_last[a0.kind];']] },
  { id: '6', reading: 'Brake counts swings against any of our pitchers, whole game',
    flip: 'the brake counts only swings against the current pitcher',
    edits: [["  s.game_log.forEach(function (e) { if (e.hitter_id === s.hitter.id && SWING_RESULTS[e.result]) missLast[HS_KIND[e.kind]] = e.result === 'whiff'; });",
             "  s.game_log.forEach(function (e) { if (e.hitter_id === s.hitter.id && e.pitcher_id === s.pitcher.id && SWING_RESULTS[e.result]) missLast[HS_KIND[e.kind]] = e.result === 'whiff'; });"]] },
  { id: '7', reading: 'Only a foul or ball in play releases the brake (latest swing)',
    flip: 'the latest pitch of that kind decides, taken or swung (a taken pitch releases it too)',
    edits: [["  s.game_log.forEach(function (e) { if (e.hitter_id === s.hitter.id && SWING_RESULTS[e.result]) missLast[HS_KIND[e.kind]] = e.result === 'whiff'; });",
             "  s.game_log.forEach(function (e) { if (e.hitter_id === s.hitter.id) missLast[HS_KIND[e.kind]] = e.result === 'whiff'; });"]] },
  { id: '8', reading: 'Only the group is braked; piece 4 stays on',
    flip: 'piece 4 (x4) is also off while the brake is released',
    edits: [['  var x4 = pin.missed[t] ? 1 : 0;',
             '  var x4 = pin.missed[t] && pin.miss_last[t] ? 1 : 0;']] },
  { id: '9', reading: "Setup 7's aim test is zone spots only",
    flip: 'chase-up also passes setup 7\'s start aim test (aim_fits)',
    edits: [["  if (area === 'zone_up' && !(aim.spot && ZONE_UP[aim.spot])) return false;",
             "  if (area === 'zone_up' && !(aim.spot && ZONE_UP[aim.spot]) && aim.intent !== 'chase_up') return false;"]] },
  { id: '9b', reading: 'as 9, and the same on the pitch before',
    flip: "chase-up also passes setup 7's area test, in the start aim test and on the pitch before (setup_applies)",
    edits: [["  if (area === 'zone_up' && !(aim.spot && ZONE_UP[aim.spot])) return false;",
             "  if (area === 'zone_up' && !(aim.spot && ZONE_UP[aim.spot]) && aim.intent !== 'chase_up') return false;"],
            ["  if (sp.area === 'zone_up' && !(p.aim && p.aim.spot && ZONE_UP[p.aim.spot])) return false;",
             "  if (sp.area === 'zone_up' && !(p.aim && p.aim.spot && ZONE_UP[p.aim.spot]) && !(p.aim && p.aim.intent === 'chase_up')) return false;"]] },
];
const IDS = FLIPS.map((f) => f.id);
const byId = Object.fromEntries(FLIPS.map((f) => [f.id, f]));

function flipSource(enginePath, id) {
  const f = byId[id];
  if (!f) throw new Error('unknown flip ' + id);
  const orig = fs.readFileSync(enginePath, 'utf8');
  f.edits.forEach(([from]) => {
    const k = orig.split(from).length - 1;
    if (k !== 1) throw new Error('PARK: an edit of flip ' + id + ' is found ' + k + ' times, not once, in ' + enginePath + ': ' + from.slice(0, 70));
  });
  let src = orig;
  f.edits.forEach(([from, to]) => { src = src.split(from).join(to); });
  if (src === orig) throw new Error('flip ' + id + ' does not change the text');
  return { src, edits: f.edits };
}
function loadText(src, bundlePath) {
  const mod = { exports: {} };
  new Function('module', 'exports', src)(mod, mod.exports);              // as app/engine_v14_test.js and v14/job10e/lib.js
  const E = mod.exports;
  return { E, B: E.load_bundle(fs.readFileSync(bundlePath, 'utf8')) };
}
const loadFlip = (enginePath, bundlePath, id) => loadText(flipSource(enginePath, id).src, bundlePath);
const loadPlain = (enginePath, bundlePath) => loadText(fs.readFileSync(enginePath, 'utf8'), bundlePath);
function dataDir() {
  if (!process.env.PITCHIQ_DATA) throw new Error('PITCHIQ_DATA is not set');
  return path.join(process.env.PITCHIQ_DATA, 'fits', 'v14', 'job10d_finish');
}
// OLD and NEW engine files, and the bundle. OLD is 677976a7's text, written outside the repo by engines.js.
const PATHS = {
  OLD: () => path.join(dataDir(), 'engines', 'engine_677976a7.js'),
  NEW: () => path.join(__dirname, '..', '..', 'app', 'engine_v14.js'),
  bundle: () => path.join(__dirname, '..', '..', 'app', 'engine_v14_bundle.json'),
};
// every engine of the run: OLD, NEW, and each flip on each; name 'OLD', 'NEW', 'OLD+1', ...
function allEngines() {
  const out = { OLD: loadPlain(PATHS.OLD(), PATHS.bundle()), NEW: loadPlain(PATHS.NEW(), PATHS.bundle()) };
  ['OLD', 'NEW'].forEach((e) => IDS.forEach((id) => { out[e + '+' + id] = loadFlip(PATHS[e](), PATHS.bundle(), id); }));
  return out;
}
module.exports = { FLIPS, IDS, byId, flipSource, loadFlip, loadPlain, loadText, dataDir, PATHS, allEngines };
