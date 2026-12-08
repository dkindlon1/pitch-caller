// V1.4 job 10d, after review 6: does the missed-pitch brake (fix 3) alone change any read-through row?
//   node v14/job10d/brake_off.js > v14/job10d/brake_off.txt
// Read-only. Two engines, one bundle, job 10e's 42 states (logs made by the starting engine, as readthrough.js does):
//   "new"       = app/engine_v14.js as committed;
//   "brake off" = a copy of it, written to a temp folder outside the repo, with only the brake line reverted to the
//                 starting engine's (367c4b72) line: c.missed = !!prep.pin.missed[...] instead of pin.miss_last[...].
// Both are called on the same state, seed and coach; every field readthrough.js compares is compared.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const lib = require('../job10e/lib.js');
const { build, SEED } = require('../job10e/cases10e.js');
const ROOT = lib.ROOT;
const START = '367c4b7299d1ed2a89ae125b0bedc1c0837265e1';
const BTEXT = fs.readFileSync(path.join(ROOT, 'app', 'engine_v14_bundle.json'), 'utf8');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'job10d-brake-'));
function load(name, src) {
  fs.writeFileSync(path.join(tmp, name), src);
  const E = require(path.join(tmp, name));
  return { E, B: E.load_bundle(BTEXT) };
}
const NEWSRC = fs.readFileSync(path.join(ROOT, 'app', 'engine_v14.js'), 'utf8');
const BRAKE = 'c.missed = !!prep.pin.miss_last[HS_KIND[a0.kind]];';
if (NEWSRC.split(BRAKE).length !== 2) throw new Error('brake line not found exactly once');
const oldEn = load('old_engine_v14.js', execFileSync('git', ['show', `${START}:app/engine_v14.js`], { cwd: ROOT, maxBuffer: 1 << 28 }).toString('utf8'));
const newEn = load('new_engine_v14.js', NEWSRC);
const offEn = load('off_engine_v14.js', NEWSRC.replace(BRAKE, 'c.missed = !!prep.pin.missed[HS_KIND[a0.kind]];'));
const copy = (x) => JSON.parse(JSON.stringify(x));
const view = (r, B) => {
  const pool = lib.poolOf18(r.draw, B).map((c) => c.pitch + '|' + c.intent);
  return { pitch: r.call.pitch, intent: r.call.intent, spot: r.call.spot, spot_source: r.call.spot_source, label: r.why.setup.line,
    reason_line: r.why.line, among: r.draw.among,
    close: r.draw.close.map((c) => [c.pitch, c.intent, c.finishes, c.missed, c.starts, c.weight, pool.includes(c.pitch + '|' + c.intent)]) };
};
const rows = build(oldEn);
let same = 0;
const diffs = [];
rows.forEach((row) => {
  const a = view(newEn.E.call_v14(copy(row.s), newEn.B, SEED, row.coach), newEn.B);
  const b = view(offEn.E.call_v14(copy(row.s), offEn.B, SEED, row.coach), offEn.B);
  const bad = Object.keys(a).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
  if (!bad.length) same++;
  else diffs.push(`row ${row.n} (${row.title}): ${bad.join(', ')}`);
});
console.log(`rows: ${rows.length}`);
console.log(`rows the same with the brake on and off (call, spot, label, reason line, group, close list with marks and pool): ${same} of ${rows.length}`);
diffs.forEach((d) => console.log(d));
