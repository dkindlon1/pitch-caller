// V1.4 job 10m, measurement 1 (shape of v14/job10l/readthrough.js): the read-through on job 10e's 42 states, as job 10l
// built them; START's engine (revision 22, job 10l) against this job's (revision 23), same bundle.
//   node v14/job10m/readthrough.js  -> v14/job10m/readthrough.json and v14/READTHROUGH_job10m.md   (nothing else is written)
// The 42 states are built as v14/job10l/readthrough.js builds them: cases10e.build(en) with en = job 10e's engine 367c4b72 on
// its own bundle (bf8e56d9..., from `git show`, written to a temp folder outside the repo); each row is called with seed
// 20261205 and the row's own coach choices.
// Checks (pass rules 3-6 of v14/job10m/PASS_RULES.md):
//   (a) the old side (START) equals job 10l's page (v14/job10l/readthrough.json, its "new" side) on every field shown:
//       pitch, intent, spot, spot source, label, group, reason line, close list with draw chances;
//   (b) row 13 (3-2, bases loaded, 2 outs, tie, 7th) calls Fastball, intent strike, no spot (spot and spot source null);
//   (c) no row but row 13 differs in any output field but code_version (whole result compared); every row that differs
//       is a bases-loaded three-ball state;
//   (d) in every bases-loaded three-ball row the new call is the best strike pitch recomputed from explain()
//       (engines.js ruleBad: intent strike, highest 1 - P[ball] - P[hbp], tie by value, no spot unless a coach zone spot,
//       one call in the draw, no chase);
//   (e) test 1's hard rule at 3-0 and 3-1 (as v14/job10i/compare.js test1Rule), both sides.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const lib = require('../job10e/lib.js');
const X = require('./engines.js');
const { build, SEED } = require('../job10e/cases10e.js');
const ROOT = X.ROOT;
const LOG_ENGINE = '367c4b7299d1ed2a89ae125b0bedc1c0837265e1';
const git = (args) => execFileSync('git', args, { cwd: ROOT, maxBuffer: 1 << 28 }).toString('utf8');

const EN = X.load();
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'job10m-367c4b72-'));
fs.writeFileSync(path.join(tmp, 'engine_v14.js'), git(['show', `${LOG_ENGINE}:app/engine_v14.js`]));
fs.writeFileSync(path.join(tmp, 'engine_v14_bundle.json'), git(['show', `${LOG_ENGINE}:app/engine_v14_bundle.json`]));
const LOGEN = lib.loadEngine(path.join(tmp, 'engine_v14.js'), path.join(tmp, 'engine_v14_bundle.json'), 'on');
if (!LOGEN.B.hash.startsWith('bf8e56d9')) throw new Error("job 10e's bundle is not bf8e56d9: " + LOGEN.B.hash);
const rows = build(LOGEN);
if (rows.length !== 42) throw new Error('not 42 rows');
const RT = JSON.parse(fs.readFileSync(path.join(ROOT, 'v14', 'job10l', 'readthrough.json'), 'utf8')).rows;

const INT = { strike: 'strike', chase_up: 'chase up', chase_down: 'chase down', chase_away: 'chase away' };
const pct = (x) => (100 * x).toFixed(1) + '%';
const sp = (x) => x.replace('_', ' ');
const aimTxt = (m) => (!m ? 'no aim' : m.intent === 'strike' ? (m.spot ? `aimed ${sp(m.spot)}` : 'aimed at the zone') : `aimed ${INT[m.intent]}`);
const callTxt = (c) => `${c.pitch}, ${INT[c.intent]}` + (c.spot ? `, spot ${sp(c.spot)} (${c.spot_source})` : ', no spot');
const key = (c) => c.pitch + '|' + c.intent;
const poolOf = (r, en) => lib.poolOf(r.draw, en.B, r.why.game.decided);
function closeData(r, en) {
  const pool = poolOf(r, en);
  const ptot = pool.reduce((x, c) => x + c.weight, 0);
  const inPool = new Set(pool.map(key));
  return r.draw.close.map((c) => ({ pitch: c.pitch, intent: c.intent, value: c.value, finishes: c.finishes, missed: c.missed, starts: c.starts,
    chance: inPool.has(key(c)) ? c.weight / ptot : null }));
}
const closeLine = (v) => v.close.map((c) => `${c.pitch} ${INT[c.intent]}${c.finishes.length ? ` ✔fin ${c.finishes.join('+')}` : ''}${c.missed ? ' ↺missed' : ''}${c.starts.length ? ` ▶start ${c.starts.join(',')}` : ''} ${c.chance === null ? '(not drawn: outside the pool)' : pct(c.chance)}`).join('; ');
const view = (r, en) => {
  const v = { pitch: r.call.pitch, intent: r.call.intent, spot: r.call.spot, spot_source: r.call.spot_source, label: r.why.setup.line,
    among: r.draw.among, reason_line: r.why.line, close: closeData(r, en) };
  v.close_list = closeLine(v);
  return v;
};
const CHASE = ['chase_up', 'chase_down', 'chase_away'];
const ZONE_SPOTS = ['up', 'down', 'in', 'away', 'up_in', 'up_away', 'down_in', 'down_away'];
function test1Rule(s, coach, res) {                                         // v14/job10i/compare.js test1Rule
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
const THREE = (s) => s.count.balls === 3 && s.count.strikes <= 1;
const FIELDS = ['pitch', 'intent', 'spot', 'spot_source', 'label', 'among', 'reason_line', 'close_list'];

const res = rows.map((row) => ({
  START: EN.START.E.call_v14(X.copy(row.s), EN.START.B, SEED, X.copy(row.coach)),
  NEW: EN.NEW.E.call_v14(X.copy(row.s), EN.NEW.B, SEED, X.copy(row.coach)),
}));
const aBad = [], bBad = [], cBad = [], dBad = [], eBad = [];
const out = rows.map((row, i) => {
  const vo = view(res[i].START, EN.START), vn = view(res[i].NEW, EN.NEW), p = RT[i] && RT[i].n === row.n ? RT[i].new : null;
  if (!p) aBad.push(`row ${row.n}: row number`);
  else {
    const ba = FIELDS.filter((k) => vo[k] !== p[k]);
    if (ba.length) aBad.push(`row ${row.n}: ${ba.join(', ')}`);
  }
  const blt = X.blt(row.s);
  const cmp = X.compare(res[i].START, res[i].NEW);
  if (row.n === 13) {
    const c = res[i].NEW.call;
    if (!(c.pitch === 'Fastball' && c.intent === 'strike' && c.spot === null && c.spot_source === null)) bBad.push(`row 13: ${callTxt(c)}`);
    if (!blt) bBad.push('row 13 is not a bases-loaded three-ball state');
  } else if (cmp.other) cBad.push(`row ${row.n}: ${['call', 'draw'].filter((k) => cmp[k]).concat(['other']).join(', ')}`);
  if (cmp.other && !blt) cBad.push(`row ${row.n}: changed outside a bases-loaded three-ball state`);
  let rule = null;
  if (blt) { rule = X.ruleBad(EN.NEW, row.s, row.coach, res[i].NEW); if (rule) dBad.push(`row ${row.n}: ${rule}`); }
  if (THREE(row.s)) ['START', 'NEW'].forEach((n) => { const x = test1Rule(row.s, row.coach, res[i][n]); if (x) eBad.push(`row ${row.n} ${n}: ${x}`); });
  const what = [];
  if (cmp.call) what.push('call');
  if (cmp.draw) what.push('draw');
  if (cmp.other && !cmp.call && !cmp.draw) what.push('other field');
  const bs = blt ? X.bestStrike(EN.NEW, row.s, row.coach) : null;
  return { n: row.n, title: row.title, words: row.words, count: `${row.s.count.balls}-${row.s.count.strikes}`, blt,
    at_bat: row.at_bat.map((e) => ({ pitch: e.pitch, kind: e.kind, aim: e.aim || null, result: e.result })),
    changed: what, other_changed: cmp.other, old: vo, new: vn, old_call: callTxt(res[i].START.call), new_call: callTxt(res[i].NEW.call),
    three: THREE(row.s), best_strike: bs, new_rules: res[i].NEW.why.rules };
});
const checks = { a: aBad.length === 0, b: bBad.length === 0, c: cBad.length === 0, d: dBad.length === 0, e: eBad.length === 0 };
const changed = out.filter((x) => x.other_changed), callChanged = out.filter((x) => x.changed.includes('call'));
const J = { start: X.START, seed: SEED, run: X.runInfo(), engines: { START: EN.START.E.CODE_VERSION, NEW: EN.NEW.E.CODE_VERSION }, checks,
  failures: { a: aBad, b: bBad, c: cBad, d: dBad, e: eBad }, calls_changed: callChanged.map((x) => x.n), rows_changed: changed.map((x) => x.n), rows: out };
fs.writeFileSync(path.join(__dirname, 'readthrough.json'), JSON.stringify(J, null, 1) + '\n');

const cell = (x) => (x === null || x === undefined ? 'none' : String(x)).replace(/\|/g, '\\|');
const table = `| # | Count | Bases loaded, 3 balls | Old call | New call | What changed |
|---|---|---|---|---|---|
${out.map((x) => `| ${x.n} | ${x.count} | ${x.blt ? 'yes' : 'no'} | ${cell(x.old_call)} | ${cell(x.new_call)} | ${x.changed.length ? x.changed.join(', ') : 'same'} |`).join('\n')}
`;
const f4 = (v) => v.toFixed(4);
const full = changed.map((x) => `### Row ${x.n}. ${x.title} (${x.count}) — proposed

${x.words}

- This at-bat's log: ${x.at_bat.length ? x.at_bat.map((e) => `${e.pitch} (${e.kind}) ${aimTxt(e.aim)}, ${e.result}`).join(' → ') : 'empty'}
- What changed: ${x.changed.join(', ')}
${x.best_strike ? `- Strike chance (1 - ball - hit-by-pitch, explain(), intent strike): ${x.best_strike.rows.map((r) => `${r.pitch} ${f4(r.strike_chance)} (value ${f4(r.value)})`).join('; ')}\n` : ''}
| | Old (START, revision 22) | New (job 10m, revision 23) |
|---|---|---|
| Call | ${cell(x.old_call)} | ${cell(x.new_call)} |
| Label | ${cell(x.old.label)} | ${cell(x.new.label)} |
| Group (draw among) | ${x.old.among} | ${x.new.among} |
| Close list | ${cell(x.old.close_list)} | ${cell(x.new.close_list)} |
| Reason line | ${cell(x.old.reason_line)} | ${cell(x.new.reason_line)} |
`).join('\n');
const md = `# V1.4 job 10m: read-through for Drew, best strike pitch when a walk forces in a run (revision 23)

Every row and every remark is proposed. Drew grades them; nothing here is marked right or wrong.

Engines: START ${X.START.slice(0, 8)} \`${J.run.START}\` (${J.engines.START}); new \`${J.run.NEW}\` (${J.engines.NEW}). Bundle (both sides) own hash ${J.run.bundle_hash}, sha256 ${J.run.bundle}. Script commit ${J.run.commit}. Seed ${SEED} for every call; each row's own coach choices. The at-bat logs are job 10e's (as in jobs 10d, 10f, 10g, 10i, 10k, 10j, 10l).

Checks: (a) old side equals job 10l's page: ${checks.a ? 'ok' : 'FAIL ' + aBad.join('; ')}; (b) row 13 calls Fastball, strike, no spot: ${checks.b ? 'ok' : 'FAIL ' + bBad.join('; ')}; (c) no other row changes in any field but code_version, every change in a bases-loaded three-ball state: ${checks.c ? 'ok' : 'FAIL ' + cBad.join('; ')}; (d) bases-loaded three-ball rows call the best strike pitch (recomputed from explain()): ${checks.d ? 'ok' : 'FAIL ' + dBad.join('; ')}; (e) hard rules at 3-0 and 3-1: ${checks.e ? 'ok' : 'FAIL ' + eBad.join('; ')}.

Rows whose call changed: ${callChanged.length ? `${callChanged.length} (rows ${callChanged.map((x) => x.n).join(', ')})` : 'none (0 of 42)'}. Rows with any output field changed (but code_version): ${changed.length ? `${changed.length} (rows ${changed.map((x) => x.n).join(', ')})` : 'none (0 of 42)'}. Bases-loaded three-ball rows: ${out.filter((x) => x.blt).map((x) => x.n).join(', ') || 'none'}.

## All 42 rows

${table}
## Every row that changed, old and new side by side

${changed.length ? full : 'None.\n'}`;
fs.writeFileSync(path.join(ROOT, 'v14', 'READTHROUGH_job10m.md'), md);
console.log(`checks ${JSON.stringify(checks)}`);
Object.entries(J.failures).forEach(([k, v]) => { if (v.length) console.log(k + ': ' + v.join('; ')); });
console.log(`rows changed: ${changed.map((x) => `${x.n} [${x.old_call} -> ${x.new_call}; "${x.new.reason_line}"]`).join('; ') || 'none'}`);
console.log('-> v14/job10m/readthrough.json, v14/READTHROUGH_job10m.md');
if (Object.values(checks).some((v) => !v)) process.exitCode = 1;
