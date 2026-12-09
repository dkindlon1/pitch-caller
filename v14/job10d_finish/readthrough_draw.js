// V1.4 job 10d finish, added after review 4 (loop manager): on the read-through, every flip under OLD and NEW, the rows
// where the call (pitch, intent) stays the same but the group or the draw chances change. readthrough.js compares only
// spot, label and reason line on those rows; this adds the group (draw.among) and the close list with draw chances
// (closeLine, as v14/job10i/compare.js). Same 42 states, seed and engines as readthrough.js.
//   node v14/job10d_finish/readthrough_draw.js > v14/job10d_finish/readthrough_draw.txt
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const lib = require('../job10e/lib.js');
const F = require('./flips.js');
const { build, SEED } = require('../job10e/cases10e.js');
const ROOT = lib.ROOT;
const LOG_ENGINE = '367c4b7299d1ed2a89ae125b0bedc1c0837265e1';
const git = (a) => execFileSync('git', a, { cwd: ROOT, maxBuffer: 1 << 28 }).toString('utf8');
const copy = (x) => JSON.parse(JSON.stringify(x));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'job10dfin-367c4b72-'));
fs.writeFileSync(path.join(tmp, 'engine_v14.js'), git(['show', `${LOG_ENGINE}:app/engine_v14.js`]));
fs.writeFileSync(path.join(tmp, 'engine_v14_bundle.json'), git(['show', `${LOG_ENGINE}:app/engine_v14_bundle.json`]));
const LOGEN = lib.loadEngine(path.join(tmp, 'engine_v14.js'), path.join(tmp, 'engine_v14_bundle.json'), 'on');
if (!LOGEN.B.hash.startsWith('bf8e56d9')) throw new Error("job 10e's bundle is not bf8e56d9");
const rows = build(LOGEN);
if (rows.length !== 42) throw new Error('not 42 rows');
const EN = F.allEngines();
const NAMES = Object.keys(EN);
const pf = (name) => (name.startsWith('NEW') ? (r) => lib.poolOf(r.draw, EN[name].B, r.why.game.decided) : (r) => lib.poolOf18(r.draw, EN[name].B));
const INT = { strike: 'strike', chase_up: 'chase up', chase_down: 'chase down', chase_away: 'chase away' };
const pct = (x) => (100 * x).toFixed(1) + '%';
const sp = (x) => x.replace('_', ' ');
const callTxt = (c) => `${c.pitch}, ${INT[c.intent]}` + (c.spot ? `, spot ${sp(c.spot)} (${c.spot_source})` : ', no spot');
const key = (c) => c.pitch + '|' + c.intent;
function closeLine(r, poolf) {                                                    // as v14/job10i/compare.js closeLine
  const d = r.draw, pool = poolf(r), ptot = pool.reduce((x, c) => x + c.weight, 0), inPool = new Set(pool.map(key));
  return d.close.map((c) => {
    const m = (c.finishes.length ? ` ✔fin ${c.finishes.join('+')}` : '') + (c.missed ? ' ↺missed' : '') + (c.starts.length ? ` ▶start ${c.starts.join(',')}` : '');
    return `${c.pitch} ${INT[c.intent]}${m} ${inPool.has(key(c)) ? pct(c.weight / ptot) : '(not drawn: outside the pool)'}`;
  }).join('; ');
}
const R = rows.map((row) => { const o = {}; NAMES.forEach((n) => { o[n] = EN[n].E.call_v14(copy(row.s), EN[n].B, SEED, copy(row.coach)); }); return o; });
let any = 0;
F.FLIPS.forEach((f) => {
  ['OLD', 'NEW'].forEach((e) => {
    const fe = e + '+' + f.id;
    rows.forEach((row, i) => {
      const a = R[i][e], b = R[i][fe];
      if (key(a.call) !== key(b.call)) return;
      const ga = a.draw.among, gb = b.draw.among, ca = closeLine(a, pf(e)), cb = closeLine(b, pf(fe));
      if (ga === gb && ca === cb) return;
      any++;
      console.log(`flip ${f.id} under ${e}, row ${row.n} (${row.title}), call ${callTxt(a.call)}:`);
      if (ga !== gb) console.log(`  group: ${ga} -> ${gb}`);
      if (ca !== cb) { console.log(`  close list before: ${ca}`); console.log(`  close list after:  ${cb}`); }
    });
  });
});
console.log(`${any} flip x engine x row cases with the same call and a different group or draw chances`);
