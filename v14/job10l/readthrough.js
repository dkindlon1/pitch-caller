// V1.4 job 10l, measurement 1 (copied from v14/job10k/readthrough.js): the read-through on job 10e's 42 states, as job 10k
// built them; START's engine (revision 21, job 10j) against this job's (revision 22), same bundle.
//   node v14/job10l/readthrough.js  -> v14/job10l/readthrough.json and v14/READTHROUGH_job10l.md   (nothing else is written)
// The 42 states are built as v14/job10k/readthrough.js builds them (and v14/job10i/compare.js): cases10e.build(en) with en =
// job 10e's engine 367c4b72 on its own bundle (bf8e56d9..., from `git show`, written to a temp folder outside the repo);
// each row is called with seed 20261205 and the row's own coach choices.
// Checks (pass rules 4-6 of v14/job10l/PASS_RULES.md):
//   (a) the old side (START) equals job 10j's (E3's) page (v14/job10j/readthrough.json, its "new" side) on every field shown:
//       pitch, intent, spot, spot source, label, group, reason line, close list with draw chances;
//   (b) the new side equals job 10j's page on every field but the label, and its label is job 10j's label, or job 10j's
//       label is the old setup 4 sentence and the new is the new sentence with the same ending;
//   (c) 0 calls changed (pitch, intent, spot), 0 draws changed (close list, values, weights, marks, u, group), and no
//       output field but the label and code_version differs (whole result compared); every changed label is the setup 4
//       rewording;
//   (d) test 1's hard rule at 3-0 and 3-1 (as v14/job10i/compare.js test1Rule), both sides.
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
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'job10l-367c4b72-'));
fs.writeFileSync(path.join(tmp, 'engine_v14.js'), git(['show', `${LOG_ENGINE}:app/engine_v14.js`]));
fs.writeFileSync(path.join(tmp, 'engine_v14_bundle.json'), git(['show', `${LOG_ENGINE}:app/engine_v14_bundle.json`]));
const LOGEN = lib.loadEngine(path.join(tmp, 'engine_v14.js'), path.join(tmp, 'engine_v14_bundle.json'), 'on');
if (!LOGEN.B.hash.startsWith('bf8e56d9')) throw new Error("job 10e's bundle is not bf8e56d9: " + LOGEN.B.hash);
const rows = build(LOGEN);
if (rows.length !== 42) throw new Error('not 42 rows');
const RT = JSON.parse(fs.readFileSync(path.join(ROOT, 'v14', 'job10j', 'readthrough.json'), 'utf8')).rows;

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
const aBad = [], bBad = [], cBad = [], dBad = [];
const out = rows.map((row, i) => {
  const vo = view(res[i].START, EN.START), vn = view(res[i].NEW, EN.NEW), p = RT[i] && RT[i].n === row.n ? RT[i].new : null;
  if (!p) { aBad.push(`row ${row.n}: row number`); bBad.push(`row ${row.n}: row number`); }
  else {
    const ba = FIELDS.filter((k) => vo[k] !== p[k]);
    if (ba.length) aBad.push(`row ${row.n}: ${ba.join(', ')}`);
    const bb = FIELDS.filter((k) => k !== 'label' && vn[k] !== p[k]);
    if (!X.labelOk(p.label, vn.label)) bb.push('label');
    if (bb.length) bBad.push(`row ${row.n}: ${bb.join(', ')}`);
  }
  const cmp = X.compare(res[i].START, res[i].NEW);
  if (cmp.call || cmp.draw || cmp.other || !cmp.labelOk) cBad.push(`row ${row.n}: ${['call', 'draw', 'other'].filter((k) => cmp[k]).concat(cmp.labelOk ? [] : ['label not the setup 4 rewording']).join(', ')}`);
  if (THREE(row.s)) ['START', 'NEW'].forEach((n) => { const x = test1Rule(row.s, row.coach, res[i][n]); if (x) dBad.push(`row ${row.n} ${n}: ${x}`); });
  const what = [];
  if (cmp.call) what.push('call');
  if (cmp.draw) what.push('draw');
  if (cmp.label) what.push('label');
  if (cmp.other && !cmp.call && !cmp.draw) what.push('other field');
  return { n: row.n, title: row.title, words: row.words, count: `${row.s.count.balls}-${row.s.count.strikes}`,
    at_bat: row.at_bat.map((e) => ({ pitch: e.pitch, kind: e.kind, aim: e.aim || null, result: e.result })),
    third_offspeed: X.thirdOff(row.s, res[i].NEW.call.kind), changed: what, old: vo, new: vn,
    old_call: callTxt(res[i].START.call), new_call: callTxt(res[i].NEW.call), three: THREE(row.s) };
});
const checks = { a: aBad.length === 0, b: bBad.length === 0, c: cBad.length === 0, d: dBad.length === 0 };
const callChanged = out.filter((x) => x.changed.includes('call')), labelChanged = out.filter((x) => x.changed.includes('label'));
const J = { start: X.START, seed: SEED, run: X.runInfo(), engines: { START: EN.START.E.CODE_VERSION, NEW: EN.NEW.E.CODE_VERSION }, checks,
  failures: { a: aBad, b: bBad, c: cBad, d: dBad }, calls_changed: callChanged.map((x) => x.n), labels_changed: labelChanged.map((x) => x.n), rows: out };
fs.writeFileSync(path.join(__dirname, 'readthrough.json'), JSON.stringify(J, null, 1) + '\n');

const cell = (x) => (x === null || x === undefined ? 'none' : String(x)).replace(/\|/g, '\\|');
const table = `| # | Count | Old call | New call | Old label | New label | What changed |
|---|---|---|---|---|---|---|
${out.map((x) => `| ${x.n} | ${x.count} | ${cell(x.old_call)} | ${cell(x.new_call)} | ${cell(x.old.label)} | ${cell(x.new.label)} | ${x.changed.length ? x.changed.join(', ') : 'same'} |`).join('\n')}
`;
const full = labelChanged.map((x) => `### Row ${x.n}. ${x.title} (${x.count}) — proposed

${x.words}

- This at-bat's log: ${x.at_bat.length ? x.at_bat.map((e) => `${e.pitch} (${e.kind}) ${aimTxt(e.aim)}, ${e.result}`).join(' → ') : 'empty'}
- What changed: ${x.changed.join(', ')}
- The call is a third-or-later off-speed pitch in a row (this at-bat, this pitcher): ${x.third_offspeed ? 'yes' : 'no'}

| | Old (START, revision 21) | New (job 10l, revision 22) |
|---|---|---|
| Call | ${cell(x.old_call)} | ${cell(x.new_call)} |
| Label | ${cell(x.old.label)} | ${cell(x.new.label)} |
| Group (draw among) | ${x.old.among} | ${x.new.among} |
| Close list | ${cell(x.old.close_list)} | ${cell(x.new.close_list)} |
| Reason line | ${cell(x.old.reason_line)} | ${cell(x.new.reason_line)} |
`).join('\n');
const md = `# V1.4 job 10l: read-through for Drew, setup 4's start sentence reworded again (revision 22)

Every row and every remark is proposed. Drew grades them; nothing here is marked right or wrong.

Engines: START ${X.START.slice(0, 8)} \`${J.run.START}\` (${J.engines.START}); new \`${J.run.NEW}\` (${J.engines.NEW}). Bundle (both sides) own hash ${J.run.bundle_hash}, sha256 ${J.run.bundle}. Script commit ${J.run.commit}. Seed ${SEED} for every call; each row's own coach choices. The at-bat logs are job 10e's (as in jobs 10d, 10f, 10g, 10i, 10k, 10j).

Checks: (a) old side equals job 10j's page: ${checks.a ? 'ok' : 'FAIL ' + aBad.join('; ')}; (b) new side equals job 10j's page but for the setup 4 rewording: ${checks.b ? 'ok' : 'FAIL ' + bBad.join('; ')}; (c) 0 calls and 0 draws changed, nothing but the label differs, every changed label is the rewording: ${checks.c ? 'ok' : 'FAIL ' + cBad.join('; ')}; (d) hard rules at 3-0 and 3-1: ${checks.d ? 'ok' : 'FAIL ' + dBad.join('; ')}.

Rows whose call changed: ${callChanged.length ? `${callChanged.length} (rows ${callChanged.map((x) => x.n).join(', ')})` : 'none (0 of 42)'}. Rows whose label changed: ${labelChanged.length ? `${labelChanged.length} (rows ${labelChanged.map((x) => x.n).join(', ')})` : 'none (0 of 42)'}.

## All 42 rows

${table}
## Every row whose label changed, old and new side by side

${labelChanged.length ? full : 'None.\n'}`;
fs.writeFileSync(path.join(ROOT, 'v14', 'READTHROUGH_job10l.md'), md);
console.log(`checks ${JSON.stringify(checks)}`);
Object.entries(J.failures).forEach(([k, v]) => { if (v.length) console.log(k + ': ' + v.join('; ')); });
console.log(`calls changed: ${callChanged.map((x) => x.n).join(', ') || 'none'}; labels changed: ${labelChanged.map((x) => `${x.n} ["${x.old.label}" -> "${x.new.label}"]`).join('; ') || 'none'}`);
console.log('-> v14/job10l/readthrough.json, v14/READTHROUGH_job10l.md');
if (Object.values(checks).some((v) => !v)) process.exitCode = 1;
