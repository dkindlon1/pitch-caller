// V1.4 job 10f, step 7: the read-through on job 10e's 42 states, today's engine with the old bundle against the new
// (setup 6 tag pairs pooled).
//   node v14/job10f/compare.js --start <START> --engine <file> --old-bundle <file> --bundle <file>
//   -> v14/job10f/readthrough.json and v14/READTHROUGH_job10f.md   (nothing else is written; side_by_side.js appends the
//      last section of the page, so run it again after this script)
// Modelled on v14/job10g/compare.js. The 42 states are made exactly as v14/job10g/compare.js:37-46 makes them:
// cases10e.build(en) with en = job 10e's engine 367c4b72 on its own bundle (bf8e56d9..., both from `git show`, written to a
// temp folder outside the repo). Each row's state is then called with seed 20261205 and the row's own coach choices, once
// with the old bundle and once with the new, both on the same engine file, loaded from its text twice
// (lib.loadEngine(.., 'on'), v14/job10e/lib.js:47-60).
// Four checks (pass rule 8): (a) the old side is job 10g's page (v14/job10g/readthrough.json); (b) the test file's
// generator text is unchanged since START; (c) no tags, no change; (d) test 1's hard rule at 3-0 and 3-1.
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
  if (!argv[i].startsWith('--') || i + 1 >= argv.length) throw new Error('usage: --start S --engine F --old-bundle F --bundle F');
  A[argv[i].slice(2)] = argv[i + 1];
}
['start', 'engine', 'old-bundle', 'bundle'].forEach((k) => { if (!A[k]) throw new Error('--' + k + ' is required'); });
const START = A.start;
const ENGINE_SHA = '1f8d8e417ff9122223fb2e562b3b4cd5c140e58287f91836777490ea4f6c5bf3';       // step 0 (job 10g, rev 18)
const LOG_ENGINE = '367c4b7299d1ed2a89ae125b0bedc1c0837265e1';
const git = (args) => execFileSync('git', args, { cwd: ROOT, maxBuffer: 1 << 28 }).toString('utf8');
const sha = (t) => crypto.createHash('sha256').update(t).digest('hex');
const fileSha = (p) => sha(fs.readFileSync(p));
const copy = (x) => JSON.parse(JSON.stringify(x));

// ---------------------------------------------------------------- engines
if (fileSha(A.engine) !== ENGINE_SHA) throw new Error('the engine file is not step 0\'s: ' + fileSha(A.engine));
const OLD = lib.loadEngine(A.engine, A['old-bundle'], 'on');
const NEW = lib.loadEngine(A.engine, A.bundle, 'on');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'job10f-367c4b72-'));
fs.writeFileSync(path.join(tmp, 'engine_v14.js'), git(['show', `${LOG_ENGINE}:app/engine_v14.js`]));
fs.writeFileSync(path.join(tmp, 'engine_v14_bundle.json'), git(['show', `${LOG_ENGINE}:app/engine_v14_bundle.json`]));
const LOGEN = lib.loadEngine(path.join(tmp, 'engine_v14.js'), path.join(tmp, 'engine_v14_bundle.json'), 'on');
if (!LOGEN.B.hash.startsWith('bf8e56d9')) throw new Error("job 10e's bundle is not bf8e56d9: " + LOGEN.B.hash);
const ROWS_OLD = Object.fromEntries(JSON.parse(fs.readFileSync(A['old-bundle'], 'utf8')).setups.map((t) => [t.id, t]));
const ROWS_NEW = Object.fromEntries(JSON.parse(fs.readFileSync(A.bundle, 'utf8')).setups.map((t) => [t.id, t]));

// ---------------------------------------------------------------- the 42 states
const rows = build(LOGEN);
if (rows.length !== 42) throw new Error('not 42 rows: ' + rows.length);
const RT = JSON.parse(fs.readFileSync(path.join(ROOT, 'v14', 'job10g', 'readthrough.json'), 'utf8')).rows;
const abOf = (row) => row.at_bat.map((e) => ({ pitch: e.pitch, kind: e.kind, aim: e.aim || null, result: e.result }));
const tagged = (s) => s.pitcher.arsenal.some((a) => a.shape);

const INT = { strike: 'strike', chase_up: 'chase up', chase_down: 'chase down', chase_away: 'chase away' };
const pct = (x) => (100 * x).toFixed(1) + '%';
const sp = (x) => x.replace('_', ' ');
const aimTxt = (m) => (!m ? 'no aim' : m.intent === 'strike' ? (m.spot ? `aimed ${sp(m.spot)}` : 'aimed at the zone') : `aimed ${INT[m.intent]}`);
const callTxt = (c) => `${c.pitch}, ${INT[c.intent]}` + (c.spot ? `, spot ${sp(c.spot)} (${c.spot_source})` : ', no spot');
// the close-list line, as v14/job10g/compare.js:58-67 builds it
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
const strip = (res) => { const o = copy(res); delete o.bundle_hash; return JSON.stringify(o); };
const atBat = (s) => { const out = []; for (let j = s.game_log.length - 1; j >= 0 && s.game_log[j].hitter_id === s.hitter.id; j--) out.unshift(s.game_log[j]); return out; };
// the setup 6 tag-pair terms that apply to a call (ids starting s6_ with a dot), with their old and new numbers
const tagTerms = (en, s, call) => en.E.explain(copy(s), en.B, call.pitch, call.intent).setup.terms.filter((id) => /^s6_/.test(id) && id.indexOf('.') >= 0)
  .map((id) => ({ id, old_ratio: ROWS_OLD[id].ratio, old_inplay_runs: ROWS_OLD[id].inplay_runs, new_ratio: ROWS_NEW[id].ratio, new_inplay_runs: ROWS_NEW[id].inplay_runs }));

// ---------------------------------------------------------------- calls
const res = rows.map((row) => ({ o: OLD.E.call_v14(copy(row.s), OLD.B, SEED, copy(row.coach)), n: NEW.E.call_v14(copy(row.s), NEW.B, SEED, copy(row.coach)) }));

// (a) the old side is today's page
const abSame = rows.filter((row, i) => RT[i] && RT[i].n === row.n && JSON.stringify(abOf(row)) === JSON.stringify(RT[i].at_bat)).length;
const notSame = [];
let oldSame = 0;
rows.forEach((row, i) => {
  const r = res[i].o, o = RT[i].new;
  const got = { pitch: r.call.pitch, intent: r.call.intent, spot: r.call.spot, spot_source: r.call.spot_source, label: r.why.setup.line,
    among: r.draw.among, reason_line: r.why.line, close_list: closeLine(r, OLD.B) };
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
const genNow = sha(genSlice(fs.readFileSync(path.join(ROOT, 'app', 'engine_v14_test.js'), 'utf8')));
const genStart = sha(genSlice(git(['show', `${START}:app/engine_v14_test.js`])));
const checkB = genNow === genStart;
// (c) no tags, no change
const cBad = [], untagged = [], taggedRows = [];
rows.forEach((row, i) => {
  if (tagged(row.s)) { taggedRows.push(row.n); return; }
  untagged.push(row.n);
  if (strip(res[i].n) !== strip(res[i].o)) cBad.push(row.n);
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
const view = (r, B) => ({ pitch: r.call.pitch, intent: r.call.intent, spot: r.call.spot, spot_source: r.call.spot_source, label: r.why.setup.line,
  among: r.draw.among, reason_line: r.why.line, close: closeData(r, B), close_list: closeLine(r, B) });
const out = [];
rows.forEach((row, i) => {
  const { o, n } = res[i];
  const vo = view(o, OLD.B), vn = view(n, NEW.B);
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
    tags: tagged(row.s), changed: what, old: vo, new: vn, old_call: callTxt(o.call), new_call: callTxt(n.call),
    tag_terms_old_call: tagTerms(OLD, row.s, o.call), tag_terms_new_call: tagTerms(NEW, row.s, n.call), three: THREE(row.s) });
});
const changed = out.filter((x) => x.changed.length);

// ---------------------------------------------------------------- files
fs.writeFileSync(path.join(__dirname, 'readthrough.json'), JSON.stringify({ start: START, seed: SEED,
  engine: { sha256: fileSha(A.engine), code_version: NEW.E.CODE_VERSION }, old_bundle: OLD.B.hash, new_bundle: NEW.B.hash,
  checks: { a: checkA, b: checkB, c: checkC, d: checkD }, rows: out }, null, 1) + '\n');
const cell = (x) => (x === null || x === undefined ? 'none' : String(x)).replace(/\|/g, '\\|');
const closeShow = (v) => v.close.map((c) => `${c.pitch} ${INT[c.intent]}${c.finishes.length ? ` ✔fin ${c.finishes.join('+')}` : ''}${c.missed ? ' ↺missed' : ''}${c.starts.length ? ` ▶start ${c.starts.join(',')}` : ''} ${c.chance === null ? '(not drawn: outside the pool)' : `${pct(c.chance)} (${c.chance})`}`).join('; ');
// each ratio is printed next to its outcome's name, in the bundle's own order (B.outcomes: ball, hbp, called, whiff, foul, inplay)
const OUTS = NEW.B.outcomes;
if (JSON.stringify(OUTS) !== JSON.stringify(OLD.B.outcomes) || OUTS.length !== 6) throw new Error('the two bundles do not list the same six outcomes');
const rr = (o, n) => OUTS.map((k, j) => `${k} ${o[j].toFixed(4)} -> ${n[j].toFixed(4)}`).join(', ');
const termsShow = (list) => (list.length ? list.map((t) => `${t.id}: ratio old -> new: ${rr(t.old_ratio, t.new_ratio)}; inplay_runs old ${t.old_inplay_runs.toFixed(5)}, new ${t.new_inplay_runs.toFixed(5)}`).join('<br>') : 'none');
const table = `| # | Count | Arsenal has shape tags | Old call | New call | What changed |
|---|---|---|---|---|---|
${out.map((x) => `| ${x.n} | ${x.count} | ${x.tags ? 'yes' : 'no'} | ${cell(x.old_call)} | ${cell(x.new_call)} | ${x.changed.length ? x.changed.join(', ') : 'same'} |`).join('\n')}
`;
const full = changed.map((x) => `### Row ${x.n}. ${x.title} (${x.count}) — proposed

${x.words}

- This at-bat's log: ${x.at_bat.length ? x.at_bat.map((e) => `${e.pitch} (${e.kind}) ${aimTxt(e.aim)}, ${e.result}`).join(' → ') : 'empty'}
- What changed: ${x.changed.join(', ')}

| | Old bundle (job 10g) | New bundle (tag pairs pooled) |
|---|---|---|
| Call | ${cell(x.old_call)} | ${cell(x.new_call)} |
| Label | ${cell(x.old.label)} | ${cell(x.new.label)} |
| Group (draw among) | ${x.old.among} | ${x.new.among} |
| Close list | ${cell(closeShow(x.old))} | ${cell(closeShow(x.new))} |
| Reason line | ${cell(x.old.reason_line)} | ${cell(x.new.reason_line)} |
| Setup 6 tag-pair terms on the old call | ${cell(termsShow(x.tag_terms_old_call))} | (same terms, numbers shown old and new) |
| Setup 6 tag-pair terms on the new call | (same terms, numbers shown old and new) | ${cell(termsShow(x.tag_terms_new_call))} |
`).join('\n');
const three = out.filter((x) => x.three).map((x) => `- Row ${x.n} (${x.count}, "${x.title}"): old ${x.old_call}; new ${x.new_call}${x.changed.length ? ` (changed: ${x.changed.join(', ')})` : ' (same)'}.`).join('\n');
const md = `# V1.4 job 10f: read-through for Drew, setup 6 tag pairs pooled toward their kind pair

Every row and every remark is proposed. Drew grades them; nothing here is marked right or wrong.

- Engine: \`${fileSha(A.engine)}\` (${NEW.E.CODE_VERSION}), the same file on both sides
- Old bundle (job 10g): \`${OLD.B.hash}\`; new bundle (tag pairs pooled): \`${NEW.B.hash}\`
- Seed ${SEED} for every call; each row's own coach choices.

The at-bat logs are job 10e's (made by job 10e's engine on the bundle before the refit, as in jobs 10d, 10c part 2 and 10g); in a real game the new bundle's at-bats could unfold differently. The logs made again by today's engine are in the last section.

Checks: (a) old side is job 10g's page: ${checkA ? 'ok' : 'FAIL'}; (b) generator unchanged: ${checkB ? 'ok' : 'FAIL'}; (c) no tags, no change: ${checkC ? 'ok' : 'FAIL'}; (d) hard rules at 3-0 and 3-1: ${checkD ? 'ok' : 'FAIL'}.

## All 42 rows

${table}
Rows whose arsenal has shape tags: ${taggedRows.join(', ') || 'none'}. Rows changed: ${changed.length ? `${changed.length} (rows ${changed.map((x) => x.n).join(', ')})` : 'None'}.

## Every changed row, old and new side by side

${changed.length ? full : `None. Rows whose arsenal has shape tags: ${taggedRows.join(', ') || 'none'}.\n`}
## Rows at 3-0 and 3-1

${three}

Check (d), test 1's hard rule with coach choices, on these rows: ${checkD ? 'holds on both sides' : 'BROKEN: ' + dBad.join('; ')}.
`;
fs.writeFileSync(path.join(ROOT, 'v14', 'READTHROUGH_job10f.md'), md);

// ---------------------------------------------------------------- console
console.log(`engine ${NEW.E.CODE_VERSION} (${fileSha(A.engine).slice(0, 12)}); old bundle ${OLD.B.hash.slice(0, 12)}; new bundle ${NEW.B.hash.slice(0, 12)}`);
console.log(`(a) at-bat logs equal to v14/job10g/readthrough.json ${abSame} of 42; old side gives back its rows ${oldSame} of 42: ${checkA ? 'ok' : 'FAIL ' + notSame.join('; ')}`);
console.log(`(b) generator sha256 now ${genNow.slice(0, 16)}..., at START ${genStart.slice(0, 16)}...: ${checkB ? 'ok' : 'FAIL'}`);
console.log(`(c) rows with no shape tag (${untagged.length}) whose result changed: ${cBad.length ? cBad.join(', ') : 'none'}: ${checkC ? 'ok' : 'FAIL'}`);
console.log(`(d) test 1's rule at 3-0 / 3-1 (rows ${threeRows.join(', ')}), both sides: ${checkD ? 'ok' : 'FAIL ' + dBad.join('; ')}`);
console.log(`rows with shape tags: ${taggedRows.join(', ')}`);
console.log(`rows changed: ${changed.map((x) => `${x.n} [${x.changed.join(', ')}] ${x.old_call} -> ${x.new_call}`).join('; ') || 'none'}`);
console.log('-> v14/job10f/readthrough.json, v14/READTHROUGH_job10f.md');
if (!(checkA && checkB && checkC && checkD)) process.exitCode = 1;
