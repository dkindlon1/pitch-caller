// V1.4 job 10g2 (E2): what options (a) and (a2) change in calls, measured in memory only (nothing is built).
//   node v14/job10g2/options.js > v14/job10g2/options.txt
// (a)  = job B's flip 5 (v14/job10d_finish/flips.js): the brake keys by the app's kind (FB, SI, FC separate).
// (a2) = (a) plus piece 4's trigger keyed by the app's kind at the pooled size: the 'missed' map also records the app
//        kind (under a separate '@' key, so the "missed before" detail list of missed HS kinds at :1260 is unchanged), and x4 reads
//        the candidate's app kind. 'p4 only' = that piece 4 edit alone.
// Engine: HEAD's app/engine_v14.js and bundle. Streams: job 10i's 3-0 / 3-1 stream (lib.GEN, rngFrom(20261207), 2,000 at
// each count, as v14/job10d_finish/threeball.js), and one all-counts stream (rngFrom(20261208), the first 4,000
// situations that are not over). A call changes when pitch, intent or spot differs. Hard rules checked at 3-0 / 3-1.
'use strict';
const fs = require('fs');
const lib = require('../job10e/lib.js');
const F = require('../job10d_finish/flips.js');
const ENG = F.PATHS.NEW(), BUN = F.PATHS.bundle();
const P4 = [["  s.game_log.forEach(function (e) { if (e.hitter_id === s.hitter.id && e.result === 'whiff') missed[HS_KIND[e.kind]] = true; });",
             "  s.game_log.forEach(function (e) { if (e.hitter_id === s.hitter.id && e.result === 'whiff') { missed[HS_KIND[e.kind]] = true; missed['@' + e.kind] = true; } });"],
            ['  var x4 = pin.missed[t] ? 1 : 0;', "  var x4 = pin.missed['@' + a.kind] ? 1 : 0;"]];
function edit(src, edits) {
  edits.forEach(([from, to]) => {
    const k = src.split(from).length - 1;
    if (k !== 1) throw new Error('edit found ' + k + ' times: ' + from.slice(0, 60));
    src = src.split(from).join(to);
  });
  return src;
}
const orig = fs.readFileSync(ENG, 'utf8');
const a = F.flipSource(ENG, '5').src;
const EN = { HEAD: F.loadPlain(ENG, BUN), a: F.loadText(a, BUN), a2: F.loadText(edit(a, P4), BUN), p4only: F.loadText(edit(orig, P4), BUN) };
const copy = (x) => JSON.parse(JSON.stringify(x));
const ck = (c) => c.pitch + '|' + c.intent + '|' + c.spot;
const GEN = lib.GEN;
function run(items, label, hard) {
  const ch = { a: {}, a2: {}, p4only: {} }; let viol = 0, calls = 0;
  items.forEach((it) => {
    const c = {};
    Object.keys(EN).forEach((n) => {
      c[n] = EN[n].E.call_v14(copy(it.s), EN[n].B, it.seed, lib.noCoach()).call; calls++;
      if (hard && (c[n].intent !== 'strike' || c[n].spot !== null)) viol++;
    });
    Object.keys(ch).forEach((n) => { if (ck(c[n]) !== ck(c.HEAD)) ch[n][it.count] = (ch[n][it.count] || 0) + 1; });
  });
  const tot = (o) => Object.values(o).reduce((x, y) => x + y, 0);
  console.log(`${label}: ${items.length} situations`);
  Object.keys(ch).forEach((n) => console.log(`  ${n}: ${tot(ch[n])} calls changed` + (hard ? ` (3-0 ${ch[n]['3-0'] || 0}, 3-1 ${ch[n]['3-1'] || 0})` : '')));
  if (hard) console.log(`  hard rules (intent strike, no spot) on ${calls} calls: ${viol ? 'FAIL ' + viol : 'ok'}`);
  return viol;
}
let r = GEN.rngFrom(20261207); const kept = { '3-0': 0, '3-1': 0 }; const tb = [];
while (kept['3-0'] < 2000 || kept['3-1'] < 2000) {
  const { s, seed } = GEN.randomSituation(r);
  if (GEN.gameOver(s)) continue;
  const c = lib.cnt(s);
  if ((c !== '3-0' && c !== '3-1') || kept[c] >= 2000) continue;
  kept[c]++; tb.push({ count: c, s, seed });
}
r = GEN.rngFrom(20261208); const all = [];
while (all.length < 4000) { const { s, seed } = GEN.randomSituation(r); if (!GEN.gameOver(s)) all.push({ count: 'all', s, seed }); }
const v = run(tb, '3-0 / 3-1 stream (rngFrom(20261207), 2,000 at each count)', true);
run(all, 'all-counts stream (rngFrom(20261208), first 4,000 not over)', false);
if (v) process.exitCode = 1;
