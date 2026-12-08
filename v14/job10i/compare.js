// V1.4 job 10i, measurement 1: the read-through on job 10e's 42 states, START's engine against job 10i's (same bundle).
//   node v14/job10i/compare.js --start <START> --old-engine <file> --engine <file> --bundle <file>
//   -> v14/job10i/readthrough.json and v14/READTHROUGH_job10i.md   (nothing else is written)
// Modelled on v14/job10g/compare.js and v14/job10f/compare.js. The 42 states are made exactly as they make them:
// cases10e.build(en) with en = job 10e's engine 367c4b72 on its own bundle (bf8e56d9..., both from `git show`, written to a
// temp folder outside the repo). Each row's state is called with seed 20261205 and the row's own coach choices, once with
// the old engine and once with the new, on the same bundle. Engines are loaded from their text with one read-only line
// added that reports the pool they drew from (v14/job10i/common.js instrumented); the pool line is taken out before any
// result is compared or shown.
// Checks (pass rules): (a) the old side is job 10f's page (v14/job10f/readthrough.json, its "new" side); (b) the test
// file's generator text is unchanged since START; (c) every changed row is a group-3 call whose new pool keeps a close
// call that starts no open setup; every other row is the same once code_version is taken out; (d) test 1's hard rule at
// 3-0 and 3-1; (e) lib.poolOf (revision 19) equals the new engine's own pool and lib.poolOf18 the old engine's, on every row.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const lib = require('../job10e/lib.js');
const C = require('./common.js');
const { build, SEED } = require('../job10e/cases10e.js');
const ROOT = lib.ROOT;

const A = C.argsOf(['start', 'old-engine', 'engine', 'bundle']);
const START = A.start;
const LOG_ENGINE = '367c4b7299d1ed2a89ae125b0bedc1c0837265e1';
const git = (args) => execFileSync('git', args, { cwd: ROOT, maxBuffer: 1 << 28 }).toString('utf8');
const copy = C.copy;

// ---------------------------------------------------------------- engines
const OLD = C.instrumented(A['old-engine'], A.bundle, 'on');
const NEW = C.instrumented(A.engine, A.bundle, 'on');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'job10i-367c4b72-'));
fs.writeFileSync(path.join(tmp, 'engine_v14.js'), git(['show', `${LOG_ENGINE}:app/engine_v14.js`]));
fs.writeFileSync(path.join(tmp, 'engine_v14_bundle.json'), git(['show', `${LOG_ENGINE}:app/engine_v14_bundle.json`]));
const LOGEN = lib.loadEngine(path.join(tmp, 'engine_v14.js'), path.join(tmp, 'engine_v14_bundle.json'), 'on');
if (!LOGEN.B.hash.startsWith('bf8e56d9')) throw new Error("job 10e's bundle is not bf8e56d9: " + LOGEN.B.hash);

// ---------------------------------------------------------------- the 42 states
const rows = build(LOGEN);
if (rows.length !== 42) throw new Error('not 42 rows: ' + rows.length);
const RT = JSON.parse(fs.readFileSync(path.join(ROOT, 'v14', 'job10f', 'readthrough.json'), 'utf8')).rows;
const abOf = (row) => row.at_bat.map((e) => ({ pitch: e.pitch, kind: e.kind, aim: e.aim || null, result: e.result }));
const INT = { strike: 'strike', chase_up: 'chase up', chase_down: 'chase down', chase_away: 'chase away' };
const pct = (x) => (100 * x).toFixed(1) + '%';
const sp = (x) => x.replace('_', ' ');
const aimTxt = (m) => (!m ? 'no aim' : m.intent === 'strike' ? (m.spot ? `aimed ${sp(m.spot)}` : 'aimed at the zone') : `aimed ${INT[m.intent]}`);
const callTxt = (c) => `${c.pitch}, ${INT[c.intent]}` + (c.spot ? `, spot ${sp(c.spot)} (${c.spot_source})` : ', no spot');
// the pool rule of each side: old engine = revision 18 (lib.poolOf18), new engine = revision 19 (lib.poolOf)
const poolOld = (r) => lib.poolOf18(r.draw, OLD.B);
const poolNew = (r) => lib.poolOf(r.draw, NEW.B, r.why.game.decided);
// the close-list line, as v14/job10g/compare.js:58-67 builds it
function closeLine(r, pf) {
  const d = r.draw;
  const pool = pf(r);
  const ptot = pool.reduce((x, c) => x + c.weight, 0);
  const inPool = new Set(pool.map(C.key));
  return d.close.map((c) => {
    const m = (c.finishes.length ? ` ✔fin ${c.finishes.join('+')}` : '') + (c.missed ? ' ↺missed' : '') + (c.starts.length ? ` ▶start ${c.starts.join(',')}` : '');
    return `${c.pitch} ${INT[c.intent]}${m} ${inPool.has(C.key(c)) ? pct(c.weight / ptot) : '(not drawn: outside the pool)'}`;
  }).join('; ');
}
function closeData(r, pf) {
  const d = r.draw;
  const pool = pf(r);
  const ptot = pool.reduce((x, c) => x + c.weight, 0);
  const inPool = new Set(pool.map(C.key));
  return d.close.map((c) => ({ pitch: c.pitch, intent: c.intent, value: c.value, finishes: c.finishes, missed: c.missed, starts: c.starts,
    chance: inPool.has(C.key(c)) ? c.weight / ptot : null }));
}
// test 1's hard rule, coach choices included, as v14/job10g/compare.js:80-93 writes it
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
const unpool = (res) => { const o = copy(res); delete o.draw.pool_check; return o; };

// ---------------------------------------------------------------- calls
const raw = rows.map((row) => ({ o: OLD.E.call_v14(copy(row.s), OLD.B, SEED, copy(row.coach)), n: NEW.E.call_v14(copy(row.s), NEW.B, SEED, copy(row.coach)) }));
// (e) the pool rules against the engines' own pools
const eBad = [];
raw.forEach((x, i) => {
  const po = poolOld(x.o).map(C.key), pn = poolNew(x.n).map(C.key);
  if (JSON.stringify(po) !== JSON.stringify(x.o.draw.pool_check)) eBad.push(`row ${rows[i].n} old`);
  if (JSON.stringify(pn) !== JSON.stringify(x.n.draw.pool_check)) eBad.push(`row ${rows[i].n} new`);
});
const checkE = eBad.length === 0;
const res = raw.map((x) => ({ o: unpool(x.o), n: unpool(x.n) }));

// (a) the old side is job 10f's page
const abSame = rows.filter((row, i) => RT[i] && RT[i].n === row.n && JSON.stringify(abOf(row)) === JSON.stringify(RT[i].at_bat)).length;
const notSame = [];
let oldSame = 0;
rows.forEach((row, i) => {
  const r = res[i].o, o = RT[i].new;
  const got = { pitch: r.call.pitch, intent: r.call.intent, spot: r.call.spot, spot_source: r.call.spot_source, label: r.why.setup.line,
    among: r.draw.among, reason_line: r.why.line, close_list: closeLine(r, poolOld) };
  const bad = Object.keys(got).filter((k) => got[k] !== o[k]);
  if (RT[i].n === row.n && !bad.length) oldSame++; else notSame.push(`row ${row.n}: ${bad.join(', ') || 'number'}`);
});
const checkA = abSame === 42 && oldSame === 42;
// (b) the generator is unchanged
const genSlice = (T) => {
  const a = T.indexOf('// ------------------------------------------------------------------ the test\'s own random numbers');
  const b = T.indexOf('const cnt = (s) =>');
  if (a < 0 || b < 0 || b < a) throw new Error('the generator was not found');
  return T.slice(a, b);
};
const genNow = C.sha(genSlice(fs.readFileSync(path.join(ROOT, 'app', 'engine_v14_test.js'), 'utf8')));
const genStart = C.sha(genSlice(git(['show', `${START}:app/engine_v14_test.js`])));
const checkB = genNow === genStart;
// (c) only group-3 rows whose new pool keeps a non-starter change
const cBad = [], keepRows = [];
rows.forEach((row, i) => {
  const n = res[i].n;
  const k = C.keeps(n.draw, poolNew(n));
  if (k) keepRows.push(row.n);
  if (!k && C.strip(n) !== C.strip(res[i].o)) cBad.push(row.n);
});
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
const view = (r, pf) => ({ pitch: r.call.pitch, intent: r.call.intent, spot: r.call.spot, spot_source: r.call.spot_source, label: r.why.setup.line,
  among: r.draw.among, reason_line: r.why.line, close: closeData(r, pf), close_list: closeLine(r, pf) });
// why a row's pool changed: the worst starter W and the close calls the new pool keeps that start nothing open
function whyTxt(n) {
  if (!C.keeps(n.draw, poolNew(n))) return null;
  const d = n.draw, dec = n.why.game.decided;
  const sta = C.starterSet(d);
  let S = sta[0];
  sta.forEach((c) => { if (dec ? c.value > S.value : c.value < S.value) S = c; });
  const kept = poolNew(n).filter((c) => sta.indexOf(c) < 0);
  const out = d.close.filter((c) => poolNew(n).indexOf(c) < 0);
  return `Group 3 (starting a setup). Worst close call that starts an open setup: ${S.pitch} ${INT[S.intent]} (starts ${S.starts.join(',')}). ` +
    `Better than it and starting nothing open, so now kept in the draw: ${kept.map((c) => `${c.pitch} ${INT[c.intent]}`).join(', ')}. ` +
    `Still left out: ${out.length ? out.map((c) => `${c.pitch} ${INT[c.intent]}`).join(', ') : 'none'}.`;
}
const out = [];
rows.forEach((row, i) => {
  const { o, n } = res[i];
  const vo = view(o, poolOld), vn = view(n, poolNew);
  const what = [];
  if (vo.pitch !== vn.pitch || vo.intent !== vn.intent) what.push('call');
  if (vo.spot !== vn.spot || vo.spot_source !== vn.spot_source) what.push('spot');
  if (vo.label !== vn.label) what.push('label');
  if (vo.among !== vn.among) what.push('group');
  if (vo.reason_line !== vn.reason_line) what.push('reason line');
  const marks = (c) => JSON.stringify(c.map((x) => [x.pitch, x.intent, x.finishes, x.missed, x.starts, x.chance === null]));
  if (marks(vo.close) !== marks(vn.close)) what.push('close list members or marks');
  else if (JSON.stringify(vo.close.map((x) => x.chance)) !== JSON.stringify(vn.close.map((x) => x.chance))) what.push(what.length ? 'draw chances' : 'draw chances only');
  out.push({ n: row.n, title: row.title, words: row.words, count: `${row.s.count.balls}-${row.s.count.strikes}`, at_bat: abOf(row),
    keeps_better_non_starter: C.keeps(n.draw, poolNew(n)), why: whyTxt(n), changed: what, old: vo, new: vn,
    old_call: callTxt(o.call), new_call: callTxt(n.call), three: THREE(row.s) });
});
const changed = out.filter((x) => x.changed.length);
const callChanged = out.filter((x) => x.changed.includes('call'));

// ---------------------------------------------------------------- files
const J = { start: START, seed: SEED,
  old_engine: { sha256: C.fileSha(A['old-engine']), code_version: OLD.E.CODE_VERSION }, new_engine: { sha256: C.fileSha(A.engine), code_version: NEW.E.CODE_VERSION },
  bundle: { sha256: C.fileSha(A.bundle), hash: NEW.B.hash }, checks: { a: checkA, b: checkB, c: checkC, d: checkD, e: checkE }, rows: out };
fs.writeFileSync(path.join(__dirname, 'readthrough.json'), JSON.stringify(J, null, 1) + '\n');
const cell = (x) => (x === null || x === undefined ? 'none' : String(x)).replace(/\|/g, '\\|');
const closeShow = (v) => v.close.map((c) => `${c.pitch} ${INT[c.intent]}${c.finishes.length ? ` ✔fin ${c.finishes.join('+')}` : ''}${c.missed ? ' ↺missed' : ''}${c.starts.length ? ` ▶start ${c.starts.join(',')}` : ''} ${c.chance === null ? '(not drawn: outside the pool)' : pct(c.chance)}`).join('; ');
const table = `| # | Count | Group (new) | New pool keeps a better call that starts nothing | Old call | New call | What changed |
|---|---|---|---|---|---|---|
${out.map((x) => `| ${x.n} | ${x.count} | ${x.new.among} | ${x.keeps_better_non_starter ? 'yes' : 'no'} | ${cell(x.old_call)} | ${cell(x.new_call)} | ${x.changed.length ? x.changed.join(', ') : 'same'} |`).join('\n')}
`;
const full = changed.map((x) => `### Row ${x.n}. ${x.title} (${x.count}) — proposed

${x.words}

- This at-bat's log: ${x.at_bat.length ? x.at_bat.map((e) => `${e.pitch} (${e.kind}) ${aimTxt(e.aim)}, ${e.result}`).join(' → ') : 'empty'}
- What changed: ${x.changed.join(', ')}
- Why: ${x.why || 'none (not a group-3 pool that keeps a better call)'}

| | Old (START, revision 18) | New (job 10i, revision 19) |
|---|---|---|
| Call | ${cell(x.old_call)} | ${cell(x.new_call)} |
| Label | ${cell(x.old.label)} | ${cell(x.new.label)} |
| Group (draw among) | ${x.old.among} | ${x.new.among} |
| Close list | ${cell(closeShow(x.old))} | ${cell(closeShow(x.new))} |
| Reason line | ${cell(x.old.reason_line)} | ${cell(x.new.reason_line)} |
`).join('\n');
const three = out.filter((x) => x.three).map((x) => `- Row ${x.n} (${x.count}, "${x.title}"): old ${x.old_call}; new ${x.new_call}${x.changed.length ? ` (changed: ${x.changed.join(', ')})` : ' (same)'}.`).join('\n');
const md = `# V1.4 job 10i: read-through for Drew, starting a setup never overrides a better pitch

Every row and every remark is proposed. Drew grades them; nothing here is marked right or wrong.

${lib.headerLine(lib.runHeader({ engine: A.engine, bundle: A.bundle }))}

- Old engine (START ${START.slice(0, 8)}): \`${J.old_engine.sha256}\` (${OLD.E.CODE_VERSION})
- New engine: \`${J.new_engine.sha256}\` (${NEW.E.CODE_VERSION})
- Bundle (both sides): \`${NEW.B.hash}\`
- Seed ${SEED} for every call; each row's own coach choices.

The at-bat logs are job 10e's (made by job 10e's engine on the bundle before the refit, as in jobs 10d, 10c part 2, 10g and 10f).

Checks: (a) old side is job 10f's page: ${checkA ? 'ok' : 'FAIL'}; (b) generator unchanged: ${checkB ? 'ok' : 'FAIL'}; (c) only group-3 rows whose new pool keeps a better call that starts nothing change: ${checkC ? 'ok' : 'FAIL'}; (d) hard rules at 3-0 and 3-1: ${checkD ? 'ok' : 'FAIL'}; (e) the pool rules equal the engines' own pools: ${checkE ? 'ok' : 'FAIL'}.

## All 42 rows

${table}
New pool keeps a better call that starts nothing in ${keepRows.length} rows${keepRows.length ? ` (rows ${keepRows.join(', ')})` : ''}. Rows whose call changed: ${callChanged.length ? `${callChanged.length} (rows ${callChanged.map((x) => x.n).join(', ')})` : 'none'}. Rows where anything changed: ${changed.length ? `${changed.length} (rows ${changed.map((x) => x.n).join(', ')})` : 'none'}.

## Every changed row, old and new side by side

${changed.length ? full : 'None.\n'}
## Rows at 3-0 and 3-1

${three}

Check (d), test 1's hard rule with coach choices, on these rows: ${checkD ? 'holds on both sides' : 'BROKEN: ' + dBad.join('; ')}.
`;
fs.writeFileSync(path.join(ROOT, 'v14', 'READTHROUGH_job10i.md'), md);

console.log(`old engine ${OLD.E.CODE_VERSION}; new engine ${NEW.E.CODE_VERSION}; bundle ${NEW.B.hash.slice(0, 12)}`);
console.log(`(a) at-bat logs equal to v14/job10f/readthrough.json ${abSame} of 42; old side gives back its rows ${oldSame} of 42: ${checkA ? 'ok' : 'FAIL ' + notSame.join('; ')}`);
console.log(`(b) generator sha256 now ${genNow.slice(0, 16)}..., at START ${genStart.slice(0, 16)}...: ${checkB ? 'ok' : 'FAIL'}`);
console.log(`(c) rows whose new pool keeps a better non-starter: ${keepRows.join(', ') || 'none'}; other rows that changed: ${cBad.join(', ') || 'none'}: ${checkC ? 'ok' : 'FAIL'}`);
console.log(`(d) test 1's rule at 3-0 / 3-1 (rows ${threeRows.join(', ')}), both sides: ${checkD ? 'ok' : 'FAIL ' + dBad.join('; ')}`);
console.log(`(e) poolOf / poolOf18 against the engines' own pools on 42 rows, both sides: ${checkE ? 'ok' : 'FAIL ' + eBad.join('; ')}`);
console.log(`rows changed: ${changed.map((x) => `${x.n} [${x.changed.join(', ')}] ${x.old_call} -> ${x.new_call}`).join('; ') || 'none'}`);
console.log('-> v14/job10i/readthrough.json, v14/READTHROUGH_job10i.md');
if (!(checkA && checkB && checkC && checkD && checkE)) process.exitCode = 1;
