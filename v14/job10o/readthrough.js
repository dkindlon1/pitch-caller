// V1.4 job 10o, measurement 1 (copied from v14/job10n/readthrough.js): the read-through on job 10e's 42 states, as job 10l
// built them; START's engine (job 10n's, revision 24) against this job's (revision 25), same bundle.
//   node v14/job10o/readthrough.js  -> v14/job10o/readthrough.json and v14/READTHROUGH_job10o.md   (nothing else is written)
// The 42 states are built as v14/job10l/readthrough.js builds them: cases10e.build(en) with en = job 10e's engine 367c4b72 on
// its own bundle (bf8e56d9..., from `git show`, written to a temp folder outside the repo); each row is called with seed
// 20261205 and the row's own coach choices.
// Checks (pass rules 3-6 of v14/job10o/PASS_RULES.md):
//   (a) the old side (START) equals job 10n's page (v14/job10n/readthrough.json, its "new" side) on every field shown:
//       pitch, intent, spot, spot source, label, group, reason line, close list with draw chances;
//   (b) every row that differs in any output field but code_version (whole result compared) is at one of the five counts
//       (0-0, 1-0, 1-1, 2-0, 2-1) and START's close list there holds a chase call other than the best legal call (it lost one);
//   (c) every row: engines.js poolBad (the new draw.close is START's minus its chase calls other than the best legal call,
//       recomputed from START's own `values`; everything else unchanged when nothing is left out; elsewhere START exactly);
//   (d) test 1's hard rules (engines.js hardBad) on every row, both sides.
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
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'job10o-367c4b72-'));
fs.writeFileSync(path.join(tmp, 'engine_v14.js'), git(['show', `${LOG_ENGINE}:app/engine_v14.js`]));
fs.writeFileSync(path.join(tmp, 'engine_v14_bundle.json'), git(['show', `${LOG_ENGINE}:app/engine_v14_bundle.json`]));
const LOGEN = lib.loadEngine(path.join(tmp, 'engine_v14.js'), path.join(tmp, 'engine_v14_bundle.json'), 'on');
if (!LOGEN.B.hash.startsWith('bf8e56d9')) throw new Error("job 10e's bundle is not bf8e56d9: " + LOGEN.B.hash);
const rows = build(LOGEN);
if (rows.length !== 42) throw new Error('not 42 rows');
const RT = JSON.parse(fs.readFileSync(path.join(ROOT, 'v14', 'job10n', 'readthrough.json'), 'utf8')).rows;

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
const FIELDS = ['pitch', 'intent', 'spot', 'spot_source', 'label', 'among', 'reason_line', 'close_list'];

const res = rows.map((row) => ({
  START: EN.START.E.call_v14(X.copy(row.s), EN.START.B, SEED, X.copy(row.coach)),
  NEW: EN.NEW.E.call_v14(X.copy(row.s), EN.NEW.B, SEED, X.copy(row.coach)),
}));
const aBad = [], bBad = [], cBad = [], dBad = [];
const out = rows.map((row, i) => {
  const vo = view(res[i].START, EN.START), vn = view(res[i].NEW, EN.NEW), p = RT[i] && RT[i].n === row.n ? RT[i].new : null;
  if (!p) aBad.push(`row ${row.n}: row number`);
  else {
    const ba = FIELDS.filter((k) => vo[k] !== p[k]);
    if (ba.length) aBad.push(`row ${row.n}: ${ba.join(', ')}`);
  }
  const cmp = X.compare(res[i].START, res[i].NEW);
  const lost = X.leftOut(row.s, res[i].START);
  if (cmp.other && !(X.early(row.s) && lost.length)) bBad.push(`row ${row.n}: changed at ${X.cntOf(row.s)}, chase calls left out: ${lost.length}`);
  const pb = X.poolBad(row.s, res[i].START, res[i].NEW);
  if (pb) cBad.push(`row ${row.n}: ${pb}`);
  ['START', 'NEW'].forEach((n) => { const x = X.hardBad(row.s, row.coach, res[i][n]); if (x) dBad.push(`row ${row.n} ${n}: ${x}`); });
  const what = [];
  if (cmp.call) what.push('call');
  if (cmp.draw) what.push('draw');
  if (cmp.other && !cmp.call && !cmp.draw) what.push('other field');
  const best = X.bestOf(res[i].START);
  return { n: row.n, title: row.title, words: row.words, count: X.cntOf(row.s), early: X.early(row.s),
    at_bat: row.at_bat.map((e) => ({ pitch: e.pitch, kind: e.kind, aim: e.aim || null, result: e.result })),
    changed: what, other_changed: cmp.other, old: vo, new: vn, old_call: callTxt(res[i].START.call), new_call: callTxt(res[i].NEW.call),
    best: best, left_out: lost, old_mixed: res[i].START.why.mixed, new_mixed: res[i].NEW.why.mixed,
    old_runner_up: res[i].START.runner_up, new_runner_up: res[i].NEW.runner_up };
});
const checks = { a: aBad.length === 0, b: bBad.length === 0, c: cBad.length === 0, d: dBad.length === 0 };
const changed = out.filter((x) => x.other_changed), callChanged = out.filter((x) => x.changed.includes('call'));
const J = { start: X.START, seed: SEED, run: X.runInfo(), engines: { START: EN.START.E.CODE_VERSION, NEW: EN.NEW.E.CODE_VERSION }, checks,
  failures: { a: aBad, b: bBad, c: cBad, d: dBad }, calls_changed: callChanged.map((x) => x.n), rows_changed: changed.map((x) => x.n), rows: out };
fs.writeFileSync(path.join(__dirname, 'readthrough.json'), JSON.stringify(J, null, 1) + '\n');

const cell = (x) => (x === null || x === undefined ? 'none' : String(x)).replace(/\|/g, '\\|');
const ruTxt = (r) => (r ? `${r.pitch} ${INT[r.intent]}` : 'none');
const table = `| # | Count | One of the five counts | Old call | New call | Chase calls left out | What changed |
|---|---|---|---|---|---|---|
${out.map((x) => `| ${x.n} | ${x.count} | ${x.early ? 'yes' : 'no'} | ${cell(x.old_call)} | ${cell(x.new_call)} | ${x.left_out.length ? x.left_out.map((k) => k.replace('|', ' ').replace('_', ' ')).join(', ') : 'none'} | ${x.changed.length ? x.changed.join(', ') : 'same'} |`).join('\n')}
`;
const full = changed.map((x) => `### Row ${x.n}. ${x.title} (${x.count}) — proposed

${x.words}

- This at-bat's log: ${x.at_bat.length ? x.at_bat.map((e) => `${e.pitch} (${e.kind}) ${aimTxt(e.aim)}, ${e.result}`).join(' → ') : 'empty'}
- What changed: ${x.changed.join(', ')}
- Best legal call (recomputed from START's values): ${x.best.pitch} ${INT[x.best.intent]}; chase calls left out: ${x.left_out.map((k) => k.replace('|', ' ').replace('_', ' ')).join(', ')}
- Mixed: old ${x.old_mixed}, new ${x.new_mixed}; runner-up: old ${ruTxt(x.old_runner_up)}, new ${ruTxt(x.new_runner_up)}

| | Old (START, revision 24) | New (job 10o, revision 25) |
|---|---|---|
| Call | ${cell(x.old_call)} | ${cell(x.new_call)} |
| Label | ${cell(x.old.label)} | ${cell(x.new.label)} |
| Group (draw among) | ${x.old.among} | ${x.new.among} |
| Close list | ${cell(x.old.close_list)} | ${cell(x.new.close_list)} |
| Reason line | ${cell(x.old.reason_line)} | ${cell(x.new.reason_line)} |
`).join('\n');
const md = `# V1.4 job 10o: read-through for Drew, fewer early chase calls (revision 25)

Every row and every remark is proposed. Drew grades them; nothing here is marked right or wrong.

Engines: START ${X.START.slice(0, 8)} \`${J.run.START}\` (${J.engines.START}); new \`${J.run.NEW}\` (${J.engines.NEW}). Bundle (both sides) own hash ${J.run.bundle_hash}, sha256 ${J.run.bundle}. Script commit ${J.run.commit}. Seed ${SEED} for every call; each row's own coach choices. The at-bat logs are job 10e's (as in jobs 10d-10n).

Checks: (a) old side equals job 10n's page: ${checks.a ? 'ok' : 'FAIL ' + aBad.join('; ')}; (b) every change (any field but code_version) is at one of the five counts and lost a non-best chase call: ${checks.b ? 'ok' : 'FAIL ' + bBad.join('; ')}; (c) the new pool is START's minus its chase calls other than the best legal call, nothing else changes: ${checks.c ? 'ok' : 'FAIL ' + cBad.join('; ')}; (d) hard rules on both sides: ${checks.d ? 'ok' : 'FAIL ' + dBad.join('; ')}.

Rows whose call changed: ${callChanged.length ? `${callChanged.length} (rows ${callChanged.map((x) => x.n).join(', ')})` : 'none (0 of 42)'}. Rows with any output field changed (but code_version): ${changed.length ? `${changed.length} (rows ${changed.map((x) => x.n).join(', ')})` : 'none (0 of 42)'}. Rows at the five counts: ${out.filter((x) => x.early).map((x) => x.n).join(', ') || 'none'}. Rows at the five counts where START's close list holds a chase call other than the best: ${out.filter((x) => x.left_out.length).map((x) => x.n).join(', ') || 'none'}.

## All 42 rows

${table}
## Every row that changed, old and new side by side

${changed.length ? full : 'None.\n'}`;
fs.writeFileSync(path.join(ROOT, 'v14', 'READTHROUGH_job10o.md'), md);
console.log(`checks ${JSON.stringify(checks)}`);
Object.entries(J.failures).forEach(([k, v]) => { if (v.length) console.log(k + ': ' + v.join('; ')); });
console.log(`rows changed: ${changed.map((x) => `${x.n} (${x.count}) [${x.old_call} -> ${x.new_call}; old "${x.old.reason_line}"; new "${x.new.reason_line}"]`).join('; ') || 'none'}`);
console.log('-> v14/job10o/readthrough.json, v14/READTHROUGH_job10o.md');
if (Object.values(checks).some((v) => !v)) process.exitCode = 1;
