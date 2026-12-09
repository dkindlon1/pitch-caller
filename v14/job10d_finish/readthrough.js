// V1.4 job 10d finish, measurement 1: the read-through, each flip under OLD and under NEW.
//   node v14/job10d_finish/readthrough.js > v14/job10d_finish/readthrough.txt     (also writes readthrough.json here)
// The 42 states are built exactly as v14/job10i/compare.js builds them: cases10e.build(en) with en = job 10e's engine
// 367c4b72 on its own bundle (bf8e56d9..., both from `git show`, written to a temp folder outside the repo). Each row is
// called with seed 20261205 and the row's own coach choices, on every engine (OLD, NEW, OLD+f, NEW+f), same bundle.
// Checks: (4) OLD and NEW without a flip give back job 10i's page (v14/job10i/readthrough.json, old and new sides) field for
// field; (5) test 1's rule (as compare.js test1Rule) on the rows at 2-0, 3-0 and 3-1 for every engine.
// A row "changes" under E+f when E+f's pitch or intent differs from E's. Spot and label changes are listed beside, as information.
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
const CHASE = ['chase_up', 'chase_down', 'chase_away'];
const ZONE_SPOTS = ['up', 'down', 'in', 'away', 'up_in', 'up_away', 'down_in', 'down_away'];
function test1Rule(s, coach, res) {                                               // v14/job10i/compare.js test1Rule, unchanged
  const c = `${s.count.balls}-${s.count.strikes}`;
  const paOn = coach.pitch_around && !s.bases.first;
  const it = res.call.intent;
  if (!paOn) {
    if (CHASE.includes(it)) return `chase intent ${it} at ${c}`;
    if (it !== 'strike') return `intent ${it} at ${c}`;
    if (coach.spot && ZONE_SPOTS.includes(coach.spot)) { if (res.call.spot !== coach.spot) return `coach spot not kept at ${c}`; }
    else if (res.call.spot !== null) return `spot ${res.call.spot} at ${c} without a coach spot`;
  } else if (!coach.spot || CHASE.includes(coach.spot)) {
    if (!CHASE.includes(it)) return `pitch-around on, first open, intent ${it}`;
  }
  return null;
}
const STRICT = (s) => ['2-0', '3-0', '3-1'].includes(`${s.count.balls}-${s.count.strikes}`);
const R = rows.map((row) => { const o = {}; NAMES.forEach((n) => { o[n] = EN[n].E.call_v14(copy(row.s), EN[n].B, SEED, copy(row.coach)); }); return o; });
// (4) job 10i's page
const RT = JSON.parse(fs.readFileSync(path.join(ROOT, 'v14', 'job10i', 'readthrough.json'), 'utf8')).rows;
const pageBad = [];
rows.forEach((row, i) => {
  [['OLD', 'old'], ['NEW', 'new']].forEach(([e, side]) => {
    const r = R[i][e], o = RT[i][side];
    const got = { pitch: r.call.pitch, intent: r.call.intent, spot: r.call.spot, spot_source: r.call.spot_source, label: r.why.setup.line,
      among: r.draw.among, reason_line: r.why.line, close_list: closeLine(r, pf(e)) };
    const bad = Object.keys(got).filter((k) => got[k] !== o[k]);
    if (RT[i].n !== row.n || bad.length) pageBad.push(`row ${row.n} ${e}: ${bad.join(', ') || 'row number'}`);
  });
});
// (5) hard rules
const hardBad = [];
let hardChecked = 0;
rows.forEach((row, i) => { if (!STRICT(row.s)) return; NAMES.forEach((n) => { hardChecked++; const x = test1Rule(row.s, row.coach, R[i][n]); if (x) hardBad.push(`row ${row.n} ${n}: ${x}`); }); });
// flips
const J = { seed: SEED, check_page: { ok: pageBad.length === 0, bad: pageBad }, check_hard: { ok: hardBad.length === 0, calls: hardChecked, bad: hardBad }, flips: {} };
F.FLIPS.forEach((f) => {
  const per = {};
  ['OLD', 'NEW'].forEach((e) => {
    const changed = [], info = [];
    rows.forEach((row, i) => {
      const a = R[i][e], b = R[i][e + '+' + f.id];
      const item = { row: row.n, title: row.title, count: `${row.s.count.balls}-${row.s.count.strikes}`, call: callTxt(a.call), flipped_call: callTxt(b.call),
        reason: a.why.line, flipped_reason: b.why.line, label: a.why.setup.line, flipped_label: b.why.setup.line, among: a.draw.among, flipped_among: b.draw.among };
      if (key(a.call) !== key(b.call)) changed.push(item);
      else if (a.call.spot !== b.call.spot || a.why.setup.line !== b.why.setup.line || a.why.line !== b.why.line) {
        item.what = [a.call.spot !== b.call.spot ? 'spot' : null, a.why.setup.line !== b.why.setup.line ? 'label' : null, a.why.line !== b.why.line ? 'reason line' : null].filter(Boolean);
        info.push(item);
      }
    });
    per[e] = { rows: changed.map((x) => x.row), changed, same_call_other_change: info };
  });
  per.same_rows = JSON.stringify(per.OLD.rows) === JSON.stringify(per.NEW.rows);
  // same rows and the same pair of calls on each?
  per.same_calls = per.same_rows && per.OLD.changed.every((x, k) => x.call === per.NEW.changed[k].call && x.flipped_call === per.NEW.changed[k].flipped_call);
  J.flips[f.id] = per;
});
fs.writeFileSync(path.join(__dirname, 'readthrough.json'), JSON.stringify(J, null, 1) + '\n');
console.log(`engines: OLD ${EN.OLD.E.CODE_VERSION}; NEW ${EN.NEW.E.CODE_VERSION}; bundle ${EN.NEW.B.hash.slice(0, 12)}; seed ${SEED}; ${NAMES.length} engines`);
console.log(`(4) OLD and NEW give back job 10i's page (v14/job10i/readthrough.json old / new sides), 42 rows x 8 fields each: ${pageBad.length ? 'FAIL ' + pageBad.join('; ') : 'ok'}`);
console.log(`(5) test 1's rule on the rows at 2-0 / 3-0 / 3-1, every engine (${hardChecked} calls): ${hardBad.length ? 'FAIL ' + hardBad.join('; ') : 'ok'}`);
F.FLIPS.forEach((f) => {
  const p = J.flips[f.id];
  console.log(`\nflip ${f.id}: ${f.flip}`);
  ['OLD', 'NEW'].forEach((e) => {
    console.log(`  ${e}+${f.id}: call changes on rows [${p[e].rows.join(', ') || 'none'}]` + (p[e].same_call_other_change.length ? `; same call, other change on rows ${p[e].same_call_other_change.map((x) => `${x.row} (${x.what.join(', ')})`).join(', ')}` : ''));
    p[e].changed.forEach((x) => console.log(`    row ${x.row} (${x.count}): ${x.call} -> ${x.flipped_call}`));
  });
  console.log(`  same rows under OLD and NEW: ${p.same_rows}; same calls: ${p.same_calls}`);
});
if (pageBad.length || hardBad.length) process.exitCode = 1;
