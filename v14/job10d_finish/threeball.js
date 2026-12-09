// V1.4 job 10d finish, measurement 3: 3-0 and 3-1, every flip under OLD and under NEW.
//   node v14/job10d_finish/threeball.js > v14/job10d_finish/threeball.txt   (also writes threeball.json here)
// As v14/job10i/threeball.js: the test file's own generator (lib.GEN), r = rngFrom(20261207), one stream; situations that
// are over are skipped; a situation is kept only if its own count is 3-0 or 3-1, until 2,000 at each. Each is called with
// its own generated seed and no coach choices on every engine (OLD, NEW, OLD+f, NEW+f), each on its own copy.
// A call "changes" under E+f when its pitch, intent or spot differs from E's. Hard rules: intent strike and no spot, every call.
'use strict';
const fs = require('fs');
const path = require('path');
const lib = require('../job10e/lib.js');
const F = require('./flips.js');
const EN = F.allEngines();
const NAMES = Object.keys(EN);
const copy = (x) => JSON.parse(JSON.stringify(x));
const PER = 2000;
const GEN = lib.GEN;
const r = GEN.rngFrom(20261207);
const kept = { '3-0': 0, '3-1': 0 };
const items = [];
let drawn = 0, over = 0, dropped = 0;
while (kept['3-0'] < PER || kept['3-1'] < PER) {
  const { s, seed } = GEN.randomSituation(r);
  drawn++;
  if (GEN.gameOver(s)) { over++; continue; }
  const c = lib.cnt(s);
  if (c !== '3-0' && c !== '3-1') continue;
  if (kept[c] >= PER) { dropped++; continue; }
  kept[c]++;
  items.push({ index: items.length, count: c, s, seed });
}
const ck = (c) => c.pitch + '|' + c.intent + '|' + c.spot;
const viol = [];
const changed = {};
NAMES.filter((n) => n.includes('+')).forEach((n) => { changed[n] = { '3-0': 0, '3-1': 0 }; });
items.forEach((it) => {
  const calls = {};
  NAMES.forEach((n) => {
    calls[n] = EN[n].E.call_v14(copy(it.s), EN[n].B, it.seed, lib.noCoach()).call;
    if (calls[n].intent !== 'strike' || calls[n].spot !== null) viol.push(`${n} index ${it.index}: ${JSON.stringify(calls[n])}`);
  });
  Object.keys(changed).forEach((n) => { if (ck(calls[n]) !== ck(calls[n.split('+')[0]])) changed[n][it.count]++; });
  if (ck(calls.OLD) !== ck(calls.NEW)) (changed.OLD_vs_NEW = changed.OLD_vs_NEW || { '3-0': 0, '3-1': 0 })[it.count]++;
});
const J = { generator_seed: 20261207, per_count: PER, situations_drawn: drawn, game_over_skipped: over, kept_beyond_2000_dropped: dropped,
  engines: NAMES.length, hard_rule_calls_checked: NAMES.length * items.length, hard_rule_violations: viol, changed };
fs.writeFileSync(path.join(__dirname, 'threeball.json'), JSON.stringify(J, null, 1) + '\n');
console.log(`drawn ${drawn}, game over ${over}, dropped ${dropped}; kept 3-0 ${kept['3-0']}, 3-1 ${kept['3-1']}; ${NAMES.length} engines`);
console.log(`hard rules (intent strike, no spot) on ${NAMES.length * items.length} calls: ${viol.length ? 'FAIL ' + viol.slice(0, 5).join('; ') : 'ok'}`);
console.log(`OLD against NEW (no flip): 3-0 ${(changed.OLD_vs_NEW || {})['3-0'] || 0}, 3-1 ${(changed.OLD_vs_NEW || {})['3-1'] || 0}`);
F.IDS.forEach((id) => console.log(`flip ${id}: calls changed under OLD+${id} 3-0 ${changed['OLD+' + id]['3-0']}, 3-1 ${changed['OLD+' + id]['3-1']}; under NEW+${id} 3-0 ${changed['NEW+' + id]['3-0']}, 3-1 ${changed['NEW+' + id]['3-1']} (of ${PER} each)`));
if (viol.length) process.exitCode = 1;
