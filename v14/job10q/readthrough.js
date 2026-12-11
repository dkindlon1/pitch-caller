// V1.4 job 10q, measurement 1 (copied from v14/job10p/readthrough.js): the read-through on job 10e's 42 states, as job 10l
// built them; START's engine (job 10p's, revision 26) against this job's (revision 27), same bundle (the new one).
//   node v14/job10q/readthrough.js  -> v14/job10q/readthrough.json and v14/READTHROUGH_job10q.md   (nothing else is written)
// The 42 states are built as v14/job10l/readthrough.js builds them: cases10e.build(en) with en = job 10e's engine 367c4b72 on
// its own bundle (bf8e56d9..., from `git show`, written to a temp folder outside the repo); each row is called with seed
// 20261205 and the row's own coach choices.
// Checks (pass rules 3-7 of v14/job10q/PASS_RULES.md):
//   (a) the old side (START) equals job 10p's page (v14/job10p/readthrough.json, its "new" side) on every field shown:
//       pitch, intent, spot, spot source, label, group, reason line, close list with draw chances;
//   (b) every row that differs in any output field but code_version (whole result compared) is a rule state (bases loaded
//       with three balls, or 3-0 / 3-1 with pitch-around not in force; engines.js outsideBad);
//   (c) every rule-state row: the rule holds with the shared numbers, recomputed independently (engines.js ruleBad);
//   (d) hard rules on every row, both sides (engines.js hardBad: test 1's rules with the row's coach choices; no chase
//       intent and no chase call in the draw with the bases loaded and three balls, or at 3-0 / 3-1 without pitch-around);
//   (e) row 13 (3-2, bases loaded, 2 outs, tie, 7th) calls Fastball, intent strike, no spot (spot and spot source null).
// Shown, not judged (report only): "grades everywhere": rows whose call differs between this job's engine and EVERY /
// EVERY2 (engines.js), with the row's coach choices and the same seed.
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

const EN = X.load(true);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'job10q-367c4b72-'));
fs.writeFileSync(path.join(tmp, 'engine_v14.js'), git(['show', `${LOG_ENGINE}:app/engine_v14.js`]));
fs.writeFileSync(path.join(tmp, 'engine_v14_bundle.json'), git(['show', `${LOG_ENGINE}:app/engine_v14_bundle.json`]));
const LOGEN = lib.loadEngine(path.join(tmp, 'engine_v14.js'), path.join(tmp, 'engine_v14_bundle.json'), 'on');
if (!LOGEN.B.hash.startsWith('bf8e56d9')) throw new Error("job 10e's bundle is not bf8e56d9: " + LOGEN.B.hash);
const rows = build(LOGEN);
if (rows.length !== 42) throw new Error('not 42 rows');
const RT = JSON.parse(fs.readFileSync(path.join(ROOT, 'v14', 'job10p', 'readthrough.json'), 'utf8')).rows;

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
// today's record of each arsenal pitch's HS kind (as v14/job10n/engines.js todayOf counts it)
const todayTxt = (B, s) => {
  const t = X.todayOf(B, s), seen = {};
  const parts = [];
  s.pitcher.arsenal.forEach((a) => { const k = X.HS[a.kind]; if (seen[k]) return; seen[k] = true; if (t[k].n > 0) parts.push(`${k} ${t[k].s} of ${t[k].n}`); });
  return parts.length ? parts.join(', ') : 'none';
};

const res = rows.map((row) => ({
  START: EN.START.E.call_v14(X.copy(row.s), EN.START.B, SEED, X.copy(row.coach)),
  NEW: EN.NEW.E.call_v14(X.copy(row.s), EN.NEW.B, SEED, X.copy(row.coach)),
  EVERY: X.callOne(EN.EVERY, row.s, SEED, row.coach),
  EVERY2: X.callOne(EN.EVERY2, row.s, SEED, row.coach),
}));
const aBad = [], bBad = [], cBad = [], dBad = [], eBad = [];
const out = rows.map((row, i) => {
  const vo = view(res[i].START, EN.START), vn = view(res[i].NEW, EN.NEW), p = RT[i] && RT[i].n === row.n ? RT[i].new : null;
  if (!p) aBad.push(`row ${row.n}: row number`);
  else {
    const ba = FIELDS.filter((k) => vo[k] !== p[k]);
    if (ba.length) aBad.push(`row ${row.n}: ${ba.join(', ')}`);
  }
  const cmp = X.compare(res[i].START, res[i].NEW);
  const ob = X.outsideBad(row.s, row.coach, res[i].START, res[i].NEW);
  if (ob) bBad.push(`row ${row.n}: ${ob}`);
  const rb = X.ruleBad(EN.NEW, row.s, row.coach, res[i].NEW);
  if (rb) cBad.push(`row ${row.n}: ${rb}`);
  const bs = X.ruleState(row.s, row.coach) ? X.bestStrike(EN.NEW, row.s, row.coach) : null;
  const evd = (r) => (r.error ? 'error: ' + r.error : X.ck(r.call) !== X.ck(res[i].NEW.call) ? callTxt(r.call) : null);
  ['START', 'NEW'].forEach((n) => { const x = X.hardBad(row.s, row.coach, res[i][n]); if (x) dBad.push(`row ${row.n} ${n}: ${x}`); });
  if (row.n === 13) {
    const c = res[i].NEW.call;
    if (!(c.pitch === 'Fastball' && c.intent === 'strike' && c.spot === null && c.spot_source === null)) eBad.push(`row 13: ${callTxt(c)}`);
    if (!X.blt(row.s)) eBad.push('row 13 is not a bases-loaded three-ball state');
  }
  const what = [];
  if (cmp.call) what.push('call');
  if (cmp.draw) what.push('draw');
  if (cmp.other && !cmp.call && !cmp.draw) what.push('other field');
  return { n: row.n, title: row.title, words: row.words, count: X.cntOf(row.s), today: todayTxt(EN.NEW.B, row.s),
    rule_state: X.ruleState(row.s, row.coach),
    at_bat: row.at_bat.map((e) => ({ pitch: e.pitch, kind: e.kind, aim: e.aim || null, result: e.result })),
    changed: what, other_changed: cmp.other, old: vo, new: vn, old_call: callTxt(res[i].START.call), new_call: callTxt(res[i].NEW.call),
    old_mixed: res[i].START.why.mixed, new_mixed: res[i].NEW.why.mixed,
    old_runner_up: res[i].START.runner_up, new_runner_up: res[i].NEW.runner_up,
    best_strike: bs ? { best: bs.best, tie_by: bs.tie_by, rows: bs.rows.map((q) => ({ pitch: q.pitch, measure: q.measure, hs_table: q.hs_table })) } : null,
    every_call: evd(res[i].EVERY), every2_call: evd(res[i].EVERY2) };
});
const checks = { a: aBad.length === 0, b: bBad.length === 0, c: cBad.length === 0, d: dBad.length === 0, e: eBad.length === 0 };
const changed = out.filter((x) => x.other_changed), callChanged = out.filter((x) => x.changed.includes('call'));
const ev1 = out.filter((x) => x.every_call), ev2 = out.filter((x) => x.every2_call);
const J = { start: X.START, seed: SEED, run: X.runInfo(), engines: { START: EN.START.E.CODE_VERSION, NEW: EN.NEW.E.CODE_VERSION }, checks,
  failures: { a: aBad, b: bBad, c: cBad, d: dBad, e: eBad }, calls_changed: callChanged.map((x) => x.n), rows_changed: changed.map((x) => x.n),
  grades_everywhere: { every_calls_changed: ev1.map((x) => x.n), every2_calls_changed: ev2.map((x) => x.n) }, rows: out };
fs.writeFileSync(path.join(__dirname, 'readthrough.json'), JSON.stringify(J, null, 1) + '\n');

const cell = (x) => (x === null || x === undefined ? 'none' : String(x)).replace(/\|/g, '\\|');
const ruTxt = (r) => (r ? `${r.pitch} ${INT[r.intent]}` : 'none');
const table = `| # | Count | Today's record (this pitcher) | Old call | New call | What changed |
|---|---|---|---|---|---|
${out.map((x) => `| ${x.n} | ${x.count} | ${cell(x.today)} | ${cell(x.old_call)} | ${cell(x.new_call)} | ${x.changed.length ? x.changed.join(', ') : 'same'} |`).join('\n')}
`;
const full = changed.map((x) => `### Row ${x.n}. ${x.title} (${x.count}) — proposed

${x.words}

- This at-bat's log: ${x.at_bat.length ? x.at_bat.map((e) => `${e.pitch} (${e.kind}) ${aimTxt(e.aim)}, ${e.result}`).join(' → ') : 'empty'}
- Today's record (this pitcher, by kind): ${x.today}
- What changed: ${x.changed.join(', ')}
- Mixed: old ${x.old_mixed}, new ${x.new_mixed}; runner-up: old ${ruTxt(x.old_runner_up)}, new ${ruTxt(x.new_runner_up)}
- Strike measure (shared numbers): ${x.best_strike ? x.best_strike.rows.map((q) => `${q.pitch} ${(100 * q.measure).toFixed(2)}%`).join(', ') + `; best ${x.best_strike.best}${x.best_strike.tie_by ? ' (exact tie, settled by ' + x.best_strike.tie_by + ')' : ''}` : 'not a rule state'}

| | Old (START, revision 26) | New (job 10q, revision 27) |
|---|---|---|
| Call | ${cell(x.old_call)} | ${cell(x.new_call)} |
| Label | ${cell(x.old.label)} | ${cell(x.new.label)} |
| Group (draw among) | ${x.old.among} | ${x.new.among} |
| Close list | ${cell(x.old.close_list)} | ${cell(x.new.close_list)} |
| Reason line | ${cell(x.old.reason_line)} | ${cell(x.new.reason_line)} |
`).join('\n');
const md = `# V1.4 job 10q: read-through for Drew, strike grades mean the same for every pitch in the best-strike measure (revision 27)

Every row and every remark is proposed. Drew grades them; nothing here is marked right or wrong.

Engines: START ${X.START.slice(0, 8)} \`${J.run.START}\` (${J.engines.START}); new \`${J.run.NEW}\` (${J.engines.NEW}). Bundle (both sides) own hash ${J.run.bundle_hash}, sha256 ${J.run.bundle}. Script commit ${J.run.commit}. Seed ${SEED} for every call; each row's own coach choices. The at-bat logs are job 10e's (as in jobs 10d-10p).

Checks: (a) old side equals job 10p's page: ${checks.a ? 'ok' : 'FAIL ' + aBad.join('; ')}; (b) every change (any field but code_version) is in a rule state (bases loaded with three balls, or 3-0 / 3-1): ${checks.b ? 'ok' : 'FAIL ' + bBad.join('; ')}; (c) in every rule state the rule holds with the shared numbers, recomputed: ${checks.c ? 'ok' : 'FAIL ' + cBad.join('; ')}; (d) hard rules on both sides: ${checks.d ? 'ok' : 'FAIL ' + dBad.join('; ')}; (e) row 13 calls Fastball, strike, no spot: ${checks.e ? 'ok' : 'FAIL ' + eBad.join('; ')}.

Rows whose call changed: ${callChanged.length ? `${callChanged.length} (rows ${callChanged.map((x) => x.n).join(', ')})` : 'none (0 of 42)'}. Rows with any output field changed (but code_version): ${changed.length ? `${changed.length} (rows ${changed.map((x) => x.n).join(', ')})` : 'none (0 of 42)'}. Rule states: ${out.filter((x) => x.rule_state).length} of 42 (rows ${out.filter((x) => x.rule_state).map((x) => x.n).join(', ')}).

Report only (not built), grades everywhere: rows whose call differs from job 10q's engine with the strike grade shared everywhere (EVERY): ${ev1.length ? ev1.map((x) => `${x.n} (${x.count}: ${x.new_call} -> ${x.every_call})`).join('; ') : 'none'}; with the strike and confidence grades shared (EVERY2): ${ev2.length ? ev2.map((x) => `${x.n} (${x.count}: ${x.new_call} -> ${x.every2_call})`).join('; ') : 'none'}.

## All 42 rows

${table}
## Every row that changed, old and new side by side

${changed.length ? full : 'None.\n'}`;
fs.writeFileSync(path.join(ROOT, 'v14', 'READTHROUGH_job10q.md'), md);
console.log(`checks ${JSON.stringify(checks)}`);
Object.entries(J.failures).forEach(([k, v]) => { if (v.length) console.log(k + ': ' + v.join('; ')); });
console.log(`rows changed: ${changed.map((x) => `${x.n} (${x.count}) [${x.old_call} -> ${x.new_call}; old "${x.old.reason_line}"; new "${x.new.reason_line}"]`).join('; ') || 'none'}`);
console.log(`grades everywhere: EVERY rows ${ev1.map((x) => x.n).join(', ') || 'none'}; EVERY2 rows ${ev2.map((x) => x.n).join(', ') || 'none'}`);
console.log('-> v14/job10q/readthrough.json, v14/READTHROUGH_job10q.md');
if (Object.values(checks).some((v) => !v)) process.exitCode = 1;
