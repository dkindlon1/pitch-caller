// V1.4 job 10g, step 7: the read-through on job 10e's 42 states, old engine and bundle against new (piece 6).
//   node v14/job10g/compare.js --start <START> --old-engine <file> --old-bundle <file> --engine <file> --bundle <file>
//   -> v14/job10g/readthrough.json and v14/READTHROUGH_job10g.md   (nothing else is written)
// The 42 states are made exactly as v14/job10c2/readthrough.js:23-50 makes them: cases10e.build(en) with en = job 10e's
// engine 367c4b72 on its own bundle (bf8e56d9..., both from `git show`, written to a temp folder outside the repo). Each
// row's state is then called with seed 20261205 and the row's own coach choices, once with the old engine and bundle and
// once with the new. Engines are loaded from their file text as v14/job10e/lib.js:47-60 does (lib.loadEngine(.., 'on')).
// Four checks (pass rule 8): (a) the old side is job 10c part 2's page (v14/job10c2/readthrough.json); (b) the test
// file's generator text is unchanged since START; (c) no trigger, no change; (d) test 1's hard rule at 3-0 and 3-1.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const lib = require('../job10e/lib.js');
const { build, SEED } = require('../job10e/cases10e.js');
const ROOT = lib.ROOT;

// ---------------------------------------------------------------- arguments
const A = {};
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i += 2) {
  if (!argv[i].startsWith('--') || i + 1 >= argv.length) throw new Error('usage: --start S --old-engine F --old-bundle F --engine F --bundle F');
  A[argv[i].slice(2)] = argv[i + 1];
}
['start', 'old-engine', 'old-bundle', 'engine', 'bundle'].forEach((k) => { if (!A[k]) throw new Error('--' + k + ' is required'); });
const START = A.start;
const LOG_ENGINE = '367c4b7299d1ed2a89ae125b0bedc1c0837265e1';
const git = (args) => execFileSync('git', args, { cwd: ROOT, maxBuffer: 1 << 28 }).toString('utf8');
const sha = (t) => crypto.createHash('sha256').update(t, 'utf8').digest('hex');
const copy = (x) => JSON.parse(JSON.stringify(x));

// ---------------------------------------------------------------- engines
const OLD = lib.loadEngine(A['old-engine'], A['old-bundle'], 'on');
const NEW = lib.loadEngine(A.engine, A.bundle, 'on');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'job10g-367c4b72-'));
fs.writeFileSync(path.join(tmp, 'engine_v14.js'), git(['show', `${LOG_ENGINE}:app/engine_v14.js`]));
fs.writeFileSync(path.join(tmp, 'engine_v14_bundle.json'), git(['show', `${LOG_ENGINE}:app/engine_v14_bundle.json`]));
const LOGEN = lib.loadEngine(path.join(tmp, 'engine_v14.js'), path.join(tmp, 'engine_v14_bundle.json'), 'on');
if (!LOGEN.B.hash.startsWith('bf8e56d9')) throw new Error("job 10e's bundle is not bf8e56d9: " + LOGEN.B.hash);
const fileSha = (p) => sha(fs.readFileSync(p, 'utf8'));
const P6 = NEW.B.pieces.p6_whiff;

// ---------------------------------------------------------------- the 42 states
const rows = build(LOGEN);
if (rows.length !== 42) throw new Error('not 42 rows: ' + rows.length);
const RT = JSON.parse(fs.readFileSync(path.join(ROOT, 'v14', 'job10c2', 'readthrough.json'), 'utf8'));
const abOf = (row) => row.at_bat.map((e) => ({ pitch: e.pitch, kind: e.kind, aim: e.aim || null, result: e.result }));

const INT = { strike: 'strike', chase_up: 'chase up', chase_down: 'chase down', chase_away: 'chase away' };
const HS_KIND = { FB: 'Fastball', SI: 'Fastball', FC: 'Fastball', SL: 'Slider', CB: 'Curveball', CH: 'Change-Up' };   // app/engine_v14.js: HS_KIND
const pct = (x) => (100 * x).toFixed(1) + '%';
const sp = (x) => x.replace('_', ' ');
const aimTxt = (m) => (!m ? 'no aim' : m.intent === 'strike' ? (m.spot ? `aimed ${sp(m.spot)}` : 'aimed at the zone') : `aimed ${INT[m.intent]}`);
const callTxt = (c) => `${c.pitch}, ${INT[c.intent]}` + (c.spot ? `, spot ${sp(c.spot)} (${c.spot_source})` : ', no spot');
// the close-list line, as v14/job10c2/readthrough.js:62-71 builds it
function closeLine(r, B) {
  const d = r.draw;
  const pool = lib.poolOf18(d, B);
  const ptot = pool.reduce((x, c) => x + c.weight, 0);
  const inPool = new Set(pool.map((c) => c.pitch + '|' + c.intent));
  return d.close.map((c) => {
    const m = (c.finishes.length ? ` ✔fin ${c.finishes.join('+')}` : '') + (c.missed ? ' ↺missed' : '') + (c.starts.length ? ` ▶start ${c.starts.join(',')}` : '');
    return `${c.pitch} ${INT[c.intent]}${m} ${inPool.has(c.pitch + '|' + c.intent) ? pct(c.weight / ptot) : '(not drawn: outside the pool)'}`;
  }).join('; ');
}
// the close list as numbers: members, marks, and the draw chance inside the group (null outside it)
function closeData(r, B) {
  const d = r.draw;
  const pool = lib.poolOf18(d, B);
  const ptot = pool.reduce((x, c) => x + c.weight, 0);
  const inPool = new Set(pool.map((c) => c.pitch + '|' + c.intent));
  return d.close.map((c) => ({ pitch: c.pitch, intent: c.intent, finishes: c.finishes, missed: c.missed, starts: c.starts,
    chance: inPool.has(c.pitch + '|' + c.intent) ? c.weight / ptot : null }));
}
// test 1's hard rule, coach choices included, as v14/job10c2/readthrough.js:72-88 writes it
const CHASE = ['chase_up', 'chase_down', 'chase_away'];
const ZONE_SPOTS = ['up', 'down', 'in', 'away', 'up_in', 'up_away', 'down_in', 'down_away'];
function test1Rule(s, coach, res) {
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
const strip = (res) => { const o = copy(res); delete o.bundle_hash; delete o.code_version; if (o.why && o.why.pieces) delete o.why.pieces.late_fastball; return JSON.stringify(o); };
// this at-bat: the run of log entries at the end with this hitter's id (contract 3.2 step 5)
const atBat = (s) => { const out = []; for (let j = s.game_log.length - 1; j >= 0 && s.game_log[j].hitter_id === s.hitter.id; j--) out.unshift(s.game_log[j]); return out; };

// ---------------------------------------------------------------- calls
const res = rows.map((row) => ({ o: OLD.E.call_v14(copy(row.s), OLD.B, SEED, copy(row.coach)), n: NEW.E.call_v14(copy(row.s), NEW.B, SEED, copy(row.coach)) }));

// (a) the old side is today's page
const abSame = rows.filter((row, i) => RT[i] && RT[i].n === row.n && JSON.stringify(abOf(row)) === JSON.stringify(RT[i].at_bat)).length;
const notSame = [];
let oldSame = 0;
rows.forEach((row, i) => {
  const r = res[i].o, o = RT[i];
  const got = { call: `${r.call.pitch} ${r.call.intent}`, spot: r.call.spot, spot_source: r.call.spot_source, among: r.draw.among, label: r.why.setup.line,
    reason_line: r.why.line, close_list: closeLine(r, OLD.B) };
  const want = { call: o.call, spot: o.spot, spot_source: o.spot_source, among: o.among, label: o.label, reason_line: o.reason_line, close_list: o.close_list };
  const bad = Object.keys(got).filter((k) => got[k] !== want[k]);
  if (o.n === row.n && !bad.length) oldSame++; else notSame.push(`row ${row.n}: ${bad.join(', ') || 'number'}`);
});
const checkA = abSame === 42 && oldSame === 42;
// (b) the generator is unchanged
const genSlice = (T) => {
  const a = T.indexOf('// ------------------------------------------------------------------ the test\'s own random numbers');
  const b = T.indexOf('const cnt = (s) =>');
  if (a < 0 || b < 0 || b < a) throw new Error('the generator was not found');
  return T.slice(a, b);
};
const genNow = sha(genSlice(fs.readFileSync(path.join(ROOT, 'app', 'engine_v14_test.js'), 'utf8')));
const genStart = sha(genSlice(git(['show', `${START}:app/engine_v14_test.js`])));
const checkB = genNow === genStart;
// (c) no trigger, no change
const cBad = [];
rows.forEach((row, i) => { if (!res[i].n.why.pieces.late_fastball && strip(res[i].n) !== strip(res[i].o)) cBad.push(row.n); });
const checkC = cBad.length === 0;
// (d) test 1's rule at 3-0 and 3-1
const threeRows = rows.filter((row) => THREE(row.s)).map((row) => row.n);
const dBad = [];
rows.forEach((row, i) => {
  if (!THREE(row.s)) return;
  const xo = test1Rule(row.s, row.coach, res[i].o), xn = test1Rule(row.s, row.coach, res[i].n);
  if (xo) dBad.push(`row ${row.n} old: ${xo}`);
  if (xn) dBad.push(`row ${row.n} new: ${xn}`);
});
const checkD = dBad.length === 0;

// ---------------------------------------------------------------- compare every row
const view = (r, B) => ({ pitch: r.call.pitch, intent: r.call.intent, spot: r.call.spot, spot_source: r.call.spot_source, label: r.why.setup.line,
  among: r.draw.among, reason_line: r.why.line, close: closeData(r, B), close_list: closeLine(r, B) });
const out = [];
rows.forEach((row, i) => {
  const { o, n } = res[i];
  const vo = view(o, OLD.B), vn = view(n, NEW.B);
  const ab = atBat(row.s), last = ab.length ? ab[ab.length - 1] : null;
  const what = [];
  if (vo.pitch !== vn.pitch || vo.intent !== vn.intent) what.push('call');
  if (vo.spot !== vn.spot || vo.spot_source !== vn.spot_source) what.push('spot');
  if (vo.label !== vn.label) what.push('label');
  if (vo.among !== vn.among) what.push('group');
  if (vo.reason_line !== vn.reason_line) what.push('reason line');
  const marks = (c) => JSON.stringify(c.map((x) => [x.pitch, x.intent, x.finishes, x.missed, x.starts, x.chance === null]));
  if (marks(vo.close) !== marks(vn.close)) what.push('close list members or marks');
  else if (JSON.stringify(vo.close.map((x) => x.chance)) !== JSON.stringify(vn.close.map((x) => x.chance))) what.push(what.length ? 'draw chances' : 'draw chances only');
  const off = row.s.pitcher.arsenal.filter((a) => !HS_KIND[a.kind] || HS_KIND[a.kind] !== 'Fastball').map((a) => ({ name: a.name, kind: a.kind,
    whiff_old: OLD.E.explain(copy(row.s), OLD.B, a.name, 'strike').chances_pre_intent[3],
    whiff_new: NEW.E.explain(copy(row.s), NEW.B, a.name, 'strike').chances_pre_intent[3] }));
  out.push({ n: row.n, title: row.title, words: row.words, count: `${row.s.count.balls}-${row.s.count.strikes}`, at_bat: abOf(row),
    this_at_bat_last: last ? { pitch: last.pitch, kind: last.kind, result: last.result, pitcher_id_is_current: last.pitcher_id === row.s.pitcher.id } : null,
    applied: n.why.pieces.late_fastball, changed: what, old: vo, new: vn, old_call: callTxt(o.call), new_call: callTxt(n.call), offspeed_whiff_strike: off,
    three: THREE(row.s) });
});
const changed = out.filter((x) => x.changed.length);
const applied = out.filter((x) => x.applied);

// ---------------------------------------------------------------- files
fs.writeFileSync(path.join(__dirname, 'readthrough.json'), JSON.stringify({ start: START, seed: SEED, p6_whiff: P6,
  old_engine: { sha256: fileSha(A['old-engine']), code_version: OLD.E.CODE_VERSION, bundle: OLD.B.hash },
  new_engine: { sha256: fileSha(A.engine), code_version: NEW.E.CODE_VERSION, bundle: NEW.B.hash },
  checks: { a: checkA, b: checkB, c: checkC, d: checkD }, rows: out }, null, 1) + '\n');
const cell = (x) => (x === null || x === undefined ? 'none' : String(x)).replace(/\|/g, '\\|');
const lastTxt = (x) => (x.this_at_bat_last ? `${x.this_at_bat_last.pitch} (${x.this_at_bat_last.kind}), ${x.this_at_bat_last.result}` : 'no pitch yet');
const closeShow = (v) => v.close.map((c) => `${c.pitch} ${INT[c.intent]}${c.finishes.length ? ` ✔fin ${c.finishes.join('+')}` : ''}${c.missed ? ' ↺missed' : ''}${c.starts.length ? ` ▶start ${c.starts.join(',')}` : ''} ${c.chance === null ? '(not drawn: outside the pool)' : `${pct(c.chance)} (${c.chance})`}`).join('; ');
const table = `| # | Count | Piece applied (this at-bat's last pitch) | Old call | New call | What changed |
|---|---|---|---|---|---|
${out.map((x) => `| ${x.n} | ${x.count} | ${x.applied ? 'yes' : 'no'} (${cell(lastTxt(x))}) | ${cell(x.old_call)} | ${cell(x.new_call)} | ${x.changed.length ? x.changed.join(', ') : 'same'} |`).join('\n')}
`;
const full = changed.map((x) => `### Row ${x.n}. ${x.title} (${x.count}) — proposed

${x.words}

- This at-bat's log: ${x.at_bat.length ? x.at_bat.map((e) => `${e.pitch} (${e.kind}) ${aimTxt(e.aim)}, ${e.result}`).join(' → ') : 'empty'}
- Piece 6 applied: ${x.applied ? 'yes' : 'no'} (last pitch of this at-bat: ${lastTxt(x)})
- What changed: ${x.changed.join(', ')}

| | Old (before job 10g) | New (piece 6) |
|---|---|---|
| Call | ${cell(x.old_call)} | ${cell(x.new_call)} |
| Label | ${cell(x.old.label)} | ${cell(x.new.label)} |
| Group (draw among) | ${x.old.among} | ${x.new.among} |
| Close list | ${cell(closeShow(x.old))} | ${cell(closeShow(x.new))} |
| Reason line | ${cell(x.old.reason_line)} | ${cell(x.new.reason_line)} |
${x.offspeed_whiff_strike.map((w) => `| ${w.name} (${w.kind}) whiff chance, intent strike | ${pct(w.whiff_old)} (${w.whiff_old}) | ${pct(w.whiff_new)} (${w.whiff_new}) |`).join('\n')}
`).join('\n');
const three = out.filter((x) => x.three).map((x) => `- Row ${x.n} (${x.count}, "${x.title}"): old ${x.old_call}; new ${x.new_call}${x.changed.length ? ` (changed: ${x.changed.join(', ')})` : ' (same)'}; piece applied: ${x.applied ? 'yes' : 'no'}.`).join('\n');
const md = `# V1.4 job 10g: read-through for Drew, late on the fastball (piece 6)

Every row and every remark is proposed. Drew grades them; nothing here is marked right or wrong.

- Old engine: \`${fileSha(A['old-engine'])}\` (${OLD.E.CODE_VERSION}); old bundle \`${OLD.B.hash}\`
- New engine: \`${fileSha(A.engine)}\` (${NEW.E.CODE_VERSION}); new bundle \`${NEW.B.hash}\`
- Seed ${SEED} for every call; each row's own coach choices.
- \`p6_whiff\` = ${P6} (added to the log-odds of a swing and miss on a curveball, slider or changeup thrown right after a fastball the hitter swung through or fouled, same at-bat).

The at-bat logs are job 10e's (made by job 10e's engine on the bundle before the refit, as in jobs 10d and 10c part 2); in a real game the new engine's at-bats could unfold differently.

Checks: (a) old side is job 10c part 2's page: ${checkA ? 'ok' : 'FAIL'}; (b) generator unchanged: ${checkB ? 'ok' : 'FAIL'}; (c) no trigger, no change: ${checkC ? 'ok' : 'FAIL'}; (d) hard rules at 3-0 and 3-1: ${checkD ? 'ok' : 'FAIL'}.

## All 42 rows

${table}
Piece applied in ${applied.length} rows${applied.length ? ` (rows ${applied.map((x) => x.n).join(', ')})` : ''}. Rows changed: ${changed.length ? `${changed.length} (rows ${changed.map((x) => x.n).join(', ')})` : 'None'}.

## Every changed row, old and new side by side

${changed.length ? full : `None. Rows where the piece applied: ${applied.map((x) => x.n).join(', ') || 'none'}.\n`}
## Rows at 3-0 and 3-1

${three}

Check (d), test 1's hard rule with coach choices, on these rows: ${checkD ? 'holds on both sides' : 'BROKEN: ' + dBad.join('; ')}.
`;
fs.writeFileSync(path.join(ROOT, 'v14', 'READTHROUGH_job10g.md'), md);

// ---------------------------------------------------------------- console
console.log(`old engine ${OLD.E.CODE_VERSION} on ${OLD.B.hash.slice(0, 12)}; new engine ${NEW.E.CODE_VERSION} on ${NEW.B.hash.slice(0, 12)}; p6_whiff ${P6}`);
console.log(`(a) at-bat logs equal to v14/job10c2/readthrough.json ${abSame} of 42; old side gives back its rows ${oldSame} of 42: ${checkA ? 'ok' : 'FAIL ' + notSame.join('; ')}`);
console.log(`(b) generator sha256 now ${genNow.slice(0, 16)}..., at START ${genStart.slice(0, 16)}...: ${checkB ? 'ok' : 'FAIL'}`);
console.log(`(c) rows with no trigger whose result changed: ${cBad.length ? cBad.join(', ') : 'none'}: ${checkC ? 'ok' : 'FAIL'}`);
console.log(`(d) test 1's rule at 3-0 / 3-1 (rows ${threeRows.join(', ')}), both sides: ${checkD ? 'ok' : 'FAIL ' + dBad.join('; ')}`);
console.log(`piece applied in rows: ${applied.map((x) => x.n).join(', ') || 'none'}`);
console.log(`rows changed: ${changed.map((x) => `${x.n} [${x.changed.join(', ')}] ${x.old_call} -> ${x.new_call}`).join('; ') || 'none'}`);
console.log('-> v14/job10g/readthrough.json, v14/READTHROUGH_job10g.md');
if (!(checkA && checkB && checkC && checkD)) process.exitCode = 1;
