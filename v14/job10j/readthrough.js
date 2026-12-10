// V1.4 job 10j, measurement 1: the read-through on job 10e's 42 states, START's engine (revision 20, job 10k) against this
// job's (revision 21), same bundle; and job B's flips 5 and 6 on the same rows (for measurement 5, rule (a)).
//   node v14/job10j/readthrough.js  -> v14/job10j/readthrough.json and v14/READTHROUGH_job10j.md   (nothing else is written)
// The 42 states are built as v14/job10i/compare.js builds them: cases10e.build(en) with en = job 10e's engine 367c4b72 on its
// own bundle (bf8e56d9..., from `git show`, written to a temp folder outside the repo); each row is called with seed
// 20261205 and the row's own coach choices. Engines from v14/job10j/engines.js (pool_check line added, taken out before
// anything is compared or shown).
// Checks: (a) the old side equals job 10k's page (v14/job10k/readthrough.json, its "new" side: pitch, intent, spot, spot
// source, label, group, reason line, close list with draw chances; round 5 addendum item 5); (b) NEW equals START+5 on every row (whole result,
// code_version out); (c) lib.poolOf equals START's and NEW's own pools, and NEW's group 2 equals the app-kind brake
// recomputed, on every row; (d) test 1's hard rule at 3-0 and 3-1 (as v14/job10i/compare.js test1Rule), both sides;
// (e) every changed row has group 2 members that differ (START vs NEW).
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
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'job10j-367c4b72-'));
fs.writeFileSync(path.join(tmp, 'engine_v14.js'), git(['show', `${LOG_ENGINE}:app/engine_v14.js`]));
fs.writeFileSync(path.join(tmp, 'engine_v14_bundle.json'), git(['show', `${LOG_ENGINE}:app/engine_v14_bundle.json`]));
const LOGEN = lib.loadEngine(path.join(tmp, 'engine_v14.js'), path.join(tmp, 'engine_v14_bundle.json'), 'on');
if (!LOGEN.B.hash.startsWith('bf8e56d9')) throw new Error("job 10e's bundle is not bf8e56d9: " + LOGEN.B.hash);
const rows = build(LOGEN);
if (rows.length !== 42) throw new Error('not 42 rows');
const RT = JSON.parse(fs.readFileSync(path.join(ROOT, 'v14', 'job10k', 'readthrough.json'), 'utf8')).rows;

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

const res = rows.map((row) => {
  const o = {};
  X.NAMES.forEach((n) => { o[n] = EN[n].E.call_v14(X.copy(row.s), EN[n].B, SEED, X.copy(row.coach)); });
  return o;
});
// (a)
const aBad = [];
rows.forEach((row, i) => {
  const v = view(res[i].START, EN.START), o = RT[i] && RT[i].new;
  const bad = !o || RT[i].n !== row.n ? ['row number'] : ['pitch', 'intent', 'spot', 'spot_source', 'label', 'among', 'reason_line', 'close_list'].filter((k) => v[k] !== o[k]);
  if (bad.length) aBad.push(`row ${row.n}: ${bad.join(', ')}`);
});
// (b), (c), (d), (e)
const bBad = [], cBad = [], dBad = [], eBad = [];
rows.forEach((row, i) => {
  const r = res[i];
  if (X.strip(r.NEW) !== X.strip(r['START+5'])) bBad.push(row.n);
  ['START', 'NEW'].forEach((n) => { if (JSON.stringify(poolOf(r[n], EN[n]).map(key)) !== JSON.stringify(r[n].draw.pool_check)) cBad.push(`row ${row.n} ${n} pool`); });
  const br = X.brakeApp(row.s);
  if (r.NEW.draw.close.some((c) => c.missed !== br(c.pitch))) cBad.push(`row ${row.n} NEW group 2`);
  if (THREE(row.s)) ['START', 'NEW'].forEach((n) => { const x = test1Rule(row.s, row.coach, r[n]); if (x) dBad.push(`row ${row.n} ${n}: ${x}`); });
  if (X.strip(r.NEW) !== X.strip(r.START) && X.flagsOf(r.NEW) === X.flagsOf(r.START)) eBad.push(row.n);
});
const checks = { a: aBad.length === 0, b: bBad.length === 0, c: cBad.length === 0, d: dBad.length === 0, e: eBad.length === 0 };

// compare
const abOf = (row) => row.at_bat.map((e) => ({ pitch: e.pitch, kind: e.kind, aim: e.aim || null, result: e.result }));
const out = rows.map((row, i) => {
  const vo = view(res[i].START, EN.START), vn = view(res[i].NEW, EN.NEW);
  const what = [];
  if (vo.pitch !== vn.pitch || vo.intent !== vn.intent) what.push('call');
  if (vo.spot !== vn.spot || vo.spot_source !== vn.spot_source) what.push('spot');
  if (vo.label !== vn.label) what.push('label');
  if (vo.among !== vn.among) what.push('group');
  if (vo.reason_line !== vn.reason_line) what.push('reason line');
  const marks = (c) => JSON.stringify(c.map((x) => [x.pitch, x.intent, x.finishes, x.missed, x.starts, x.chance === null]));
  if (marks(vo.close) !== marks(vn.close)) what.push('close list members or marks');
  else if (JSON.stringify(vo.close.map((x) => x.chance)) !== JSON.stringify(vn.close.map((x) => x.chance))) what.push(what.length ? 'draw chances' : 'draw chances only');
  const fast = row.s.pitcher.arsenal.filter((a) => X.FAST[a.kind]).map((a) => a.kind);
  const logFast = [...new Set(row.s.game_log.filter((e) => X.FAST[e.kind]).map((e) => e.kind))];
  const flips = {};
  ['OLD+5', 'OLD+6', 'START+5', 'START+6', 'NEW+6'].forEach((n) => {
    const b = res[i][n.split('+')[0]];
    flips[n] = X.pi(res[i][n].call) !== X.pi(b.call);
  });
  const missedNew = res[i].NEW.draw.close.filter((c) => c.missed).map(key), missedOld = res[i].START.draw.close.filter((c) => c.missed).map(key);
  return { n: row.n, title: row.title, words: row.words, count: `${row.s.count.balls}-${row.s.count.strikes}`, at_bat: abOf(row),
    arsenal_fastballs: fast, log_fastball_kinds: logFast, two_fastball_kinds: X.twoFast(row.s), changed: what,
    why: what.length ? `group 2 (the brake) holds ${missedOld.join(', ') || 'nothing'} under START and ${missedNew.join(', ') || 'nothing'} now` : null,
    old: vo, new: vn, old_call: callTxt(res[i].START.call), new_call: callTxt(res[i].NEW.call), three: THREE(row.s), flips };
});
const changed = out.filter((x) => x.changed.length), callChanged = out.filter((x) => x.changed.includes('call'));
const two = out.filter((x) => x.two_fastball_kinds);
const flipRows = {};
['OLD+5', 'OLD+6', 'START+5', 'START+6', 'NEW+6'].forEach((n) => { flipRows[n] = out.filter((x) => x.flips[n]).map((x) => x.n); });
const J = { start: X.START, seed: SEED, run: X.runInfo(), engines: Object.fromEntries(X.NAMES.map((n) => [n, EN[n].E.CODE_VERSION])), checks,
  failures: { a: aBad, b: bBad, c: cBad, d: dBad, e: eBad }, rows_two_fastball_kinds: two.map((x) => x.n), flip_rows: flipRows, rows: out };
fs.writeFileSync(path.join(__dirname, 'readthrough.json'), JSON.stringify(J, null, 1) + '\n');

const cell = (x) => (x === null || x === undefined ? 'none' : String(x)).replace(/\|/g, '\\|');
const table = `| # | Count | Fastball kinds (arsenal; this game's log) | Group (old / new) | Old call | New call | What changed |
|---|---|---|---|---|---|---|
${out.map((x) => `| ${x.n} | ${x.count} | ${x.arsenal_fastballs.join(',') || 'none'}; ${x.log_fastball_kinds.join(',') || 'none'} | ${x.old.among} / ${x.new.among} | ${cell(x.old_call)} | ${cell(x.new_call)} | ${x.changed.length ? x.changed.join(', ') : 'same'} |`).join('\n')}
`;
const full = changed.map((x) => `### Row ${x.n}. ${x.title} (${x.count}) — proposed

${x.words}

- This at-bat's log: ${x.at_bat.length ? x.at_bat.map((e) => `${e.pitch} (${e.kind}) ${aimTxt(e.aim)}, ${e.result}`).join(' → ') : 'empty'}
- What changed: ${x.changed.join(', ')}
- Why: ${x.why}

| | Old (START, revision 20) | New (job 10j, revision 21) |
|---|---|---|
| Call | ${cell(x.old_call)} | ${cell(x.new_call)} |
| Label | ${cell(x.old.label)} | ${cell(x.new.label)} |
| Group (draw among) | ${x.old.among} | ${x.new.among} |
| Close list | ${cell(x.old.close_list)} | ${cell(x.new.close_list)} |
| Reason line | ${cell(x.old.reason_line)} | ${cell(x.new.reason_line)} |
`).join('\n');
const md = `# V1.4 job 10j: read-through for Drew, the brake's fastball split (option (a), revision 21)

Every row and every remark is proposed. Drew grades them; nothing here is marked right or wrong.

Engines: START ${X.START.slice(0, 8)} \`${J.run.START}\` (${J.engines.START}); new \`${J.run.NEW}\` (${J.engines.NEW}). Bundle (both sides) own hash ${J.run.bundle_hash}, sha256 ${J.run.bundle}. Script commit ${J.run.commit}. Seed ${SEED} for every call; each row's own coach choices. The at-bat logs are job 10e's (as in jobs 10d, 10f, 10g, 10i).

Checks: (a) old side equals job 10k's page: ${checks.a ? 'ok' : 'FAIL ' + aBad.join('; ')}; (b) new = START + flip 5 on every row: ${checks.b ? 'ok' : 'FAIL rows ' + bBad.join(', ')}; (c) poolOf equals the engines' own pools and group 2 is the app-kind brake recomputed: ${checks.c ? 'ok' : 'FAIL ' + cBad.join('; ')}; (d) hard rules at 3-0 and 3-1: ${checks.d ? 'ok' : 'FAIL ' + dBad.join('; ')}; (e) every changed row has different group-2 members: ${checks.e ? 'ok' : 'FAIL rows ' + eBad.join(', ')}.

Rows with two fastball kinds (two fastball kinds counting the arsenal and the game log together, or two fastball pitches in the arsenal; Drew, Dec 10, ruling 1): ${two.length}${two.length ? ` (rows ${two.map((x) => x.n).join(', ')})` : ''}.

## All 42 rows

${table}
Rows whose call changed: ${callChanged.length ? `${callChanged.length} (rows ${callChanged.map((x) => x.n).join(', ')})` : 'none'}. Rows where anything changed (label, spot, close list, draw chances included): ${changed.length ? `${changed.length} (rows ${changed.map((x) => x.n).join(', ')})` : 'none'}.

## Every changed row, old and new side by side

${changed.length ? full : 'None.\n'}
## Job B's flips 5 and 6 on these rows (measurement 5, rule (a))

Rows whose call (pitch or intent) changes: OLD+5 ${flipRows['OLD+5'].join(', ') || 'none'}; START+5 ${flipRows['START+5'].join(', ') || 'none'}; OLD+6 ${flipRows['OLD+6'].join(', ') || 'none'}; START+6 ${flipRows['START+6'].join(', ') || 'none'}; NEW+6 ${flipRows['NEW+6'].join(', ') || 'none'}.
`;
fs.writeFileSync(path.join(ROOT, 'v14', 'READTHROUGH_job10j.md'), md);
console.log(`checks ${JSON.stringify(checks)}`);
if (!checks.a) console.log('a: ' + aBad.join('; '));
console.log(`two fastball kinds: ${two.length} rows (${two.map((x) => x.n).join(', ')}); call changed: ${callChanged.map((x) => x.n).join(', ') || 'none'}; anything changed: ${changed.map((x) => x.n + ' [' + x.changed.join(', ') + ']').join('; ') || 'none'}`);
console.log(`flip rows: ${JSON.stringify(flipRows)}`);
console.log('-> v14/job10j/readthrough.json, v14/READTHROUGH_job10j.md');
if (Object.values(checks).some((v) => !v)) process.exitCode = 1;
