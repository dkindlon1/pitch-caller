// V1.4 job 10d: three small facts for the report (reads only; writes nothing).
//   node v14/job10d/notes.js <starting commit>
// 1. Rows of the read-through where the draw is narrowed to calls whose only unused start is setup 3 (which has no area).
// 2. A coach spot changes which close calls the draw is made among (through 4.2 step 4 (e)): row 30's state with and
//    without a coach spot.
// 3. Row 36: the best legal call with the old engine and with the new one (the reason line's last two sentences).
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const lib = require('../job10e/lib.js');
const { build, SEED } = require('../job10e/cases10e.js');
const ROOT = lib.ROOT;
const START = process.argv[2];
if (!START) throw new Error('usage: node v14/job10d/notes.js <starting commit>');
const BTEXT = fs.readFileSync(path.join(ROOT, 'app', 'engine_v14_bundle.json'), 'utf8');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'job10d-notes-'));
fs.writeFileSync(path.join(tmp, 'engine_v14.js'), execFileSync('git', ['show', `${START}:app/engine_v14.js`], { cwd: ROOT, maxBuffer: 1 << 28 }));
const OE = require(path.join(tmp, 'engine_v14.js'));
const oldEn = { E: OE, B: OE.load_bundle(BTEXT) };
const NE = require(path.join(ROOT, 'app', 'engine_v14.js'));
const newEn = { E: NE, B: NE.load_bundle(BTEXT) };
const copy = (x) => JSON.parse(JSON.stringify(x));
const rows = build(oldEn);
const INT = { strike: 'strike', chase_up: 'chase up', chase_down: 'chase down', chase_away: 'chase away' };
const pct = (x) => (100 * x).toFixed(1) + '%';
const closeLine = (r, B) => {
  const pool = lib.poolOf18(r.draw, B), tot = pool.reduce((x, c) => x + c.weight, 0);
  const inPool = new Set(pool.map((c) => c.pitch + '|' + c.intent));
  return r.draw.close.map((c) => `${c.pitch} ${INT[c.intent]}${c.finishes.length ? ' fin ' + c.finishes.join('+') : ''}${c.missed ? ' missed' : ''}${c.starts.length ? ' start ' + c.starts.join(',') : ''} ${inPool.has(c.pitch + '|' + c.intent) ? pct(c.weight / tot) : '(outside the pool)'}`).join('; ');
};

console.log('1. Rows where the draw is among "starts", the pool is smaller than the close list, and every call in the pool starts only setup 3 among unused setups:');
const only3 = [];
rows.forEach((row) => {
  const r = newEn.E.call_v14(copy(row.s), newEn.B, SEED, row.coach);
  const d = r.draw;
  if (d.among !== 'starts') return;
  const used = new Set(d.used), pool = lib.poolOf18(d, newEn.B);
  const fresh = (c) => c.starts.filter((n) => !used.has(n));
  if (pool.length < d.close.length && pool.every((c) => fresh(c).join() === '3')) { only3.push(row.n); console.log(`   row ${row.n} (${row.title}): ${closeLine(r, newEn.B)}`); }
});
console.log(`   rows: ${only3.join(', ') || 'none'} (${only3.length})`);

console.log('2. Row 30\'s state (setup 3 already used against this hitter), same seed, with and without a coach spot:');
const r30 = rows[29];
for (const spot of [null, 'up', 'in', 'down']) {
  const coach = Object.assign({}, r30.coach, { spot });
  const r = newEn.E.call_v14(copy(r30.s), newEn.B, SEED, coach);
  console.log(`   coach spot ${spot || 'none'}: call ${r.call.pitch} ${INT[r.call.intent]}${r.call.spot ? ', spot ' + r.call.spot : ''}; drawn among ${r.draw.among}; close list: ${closeLine(r, newEn.B)}`);
}

console.log('3. Row 36: the three best legal calls by value, old engine and new engine:');
const r36 = rows[35];
for (const [nm, en] of [['old', oldEn], ['new', newEn]]) {
  const r = en.E.call_v14(copy(r36.s), en.B, SEED, r36.coach);
  const top = r.values.filter((v) => v.legal).sort((a, b) => b.value - a.value).slice(0, 3);
  const sv = nm === 'old' ? en.E.explain(r36.s, en.B, 'Changeup', 'strike').setup.start_value : 0;
  console.log(`   ${nm}: ${top.map((v) => `${v.pitch} ${INT[v.intent]} ${v.value.toFixed(6)}`).join(' | ')}; starting weight inside the changeup strike's value: ${sv.toFixed(6)}`);
  console.log(`        reason line: "${r.why.line}"`);
}
