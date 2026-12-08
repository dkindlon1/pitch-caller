// V1.4 job 10c part 2: the read-through before and after the base refit, on job 10e's 42 states.
//   node v14/job10c2/readthrough.js <START> [--check]
//   -> v14/READTHROUGH_job10c2.md, v14/job10c2/readthrough.json, v14/job10c2/changed.md   (nothing else is written)
//   --check: only builds the 42 states and checks that the engine on the old bundle reproduces
//            v14/job10d/readthrough.json (42 of 42); writes nothing.
// One engine, two bundles. The engine is app/engine_v14.js (checked unchanged since START). The old bundle is
// `git show <START>:app/engine_v14_bundle.json` (hash bf8e56d9...); the new bundle is app/engine_v14_bundle.json in the
// working tree. The 42 states are job 10e's: at-bat logs made by job 10e's engine (367c4b72, the commit named on line 3 of
// v14/job10d/changed.md) on the OLD bundle, as v14/job10d/readthrough.js:21-34 does. Both bundles are then called on the
// same state with the same seed and coach choices.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const lib = require('../job10e/lib.js');
const { build, SEED } = require('../job10e/cases10e.js');
const ROOT = lib.ROOT;
const argv = process.argv.slice(2);
const CHECK = argv.includes('--check');
const START = argv.filter((a) => a !== '--check')[0];
if (!START || argv.length !== (CHECK ? 2 : 1)) throw new Error('usage: node v14/job10c2/readthrough.js <START> [--check]');
const LOG_ENGINE = '367c4b7299d1ed2a89ae125b0bedc1c0837265e1';
const git = (args) => execFileSync('git', args, { cwd: ROOT, maxBuffer: 1 << 28 }).toString('utf8');

// ---------------------------------------------------------------- the engine, the two bundles, the log engine
try { execFileSync('git', ['diff', '--quiet', START, '--', 'app/engine_v14.js'], { cwd: ROOT }); }
catch (e) { throw new Error('PARK: app/engine_v14.js differs from START'); }
const E = require(path.join(ROOT, 'app', 'engine_v14.js'));
const OLD_TEXT = git(['show', `${START}:app/engine_v14_bundle.json`]);
const NEW_TEXT = fs.readFileSync(path.join(ROOT, 'app', 'engine_v14_bundle.json'), 'utf8');
const Bold = E.load_bundle(OLD_TEXT);
if (!Bold.hash.startsWith('bf8e56d9')) throw new Error('the old bundle is not bf8e56d9: ' + Bold.hash);
const Bnew = E.load_bundle(NEW_TEXT);
function logEngine(B) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'job10c2-367c4b72-'));
  fs.writeFileSync(path.join(tmp, 'engine_v14.js'), git(['show', `${LOG_ENGINE}:app/engine_v14.js`]));
  const LE = require(path.join(tmp, 'engine_v14.js'));
  return { E: LE, B: LE.load_bundle(B) };
}
const logEnOld = logEngine(OLD_TEXT);
const copy = (x) => JSON.parse(JSON.stringify(x));

// ---------------------------------------------------------------- the 42 states (job 10e's logs)
const rows = build(logEnOld);
const D10 = JSON.parse(fs.readFileSync(path.join(ROOT, 'v14', 'job10d', 'readthrough.json'), 'utf8'));
const abOf = (row) => row.at_bat.map((e) => ({ pitch: e.pitch, kind: e.kind, aim: e.aim || null, result: e.result }));
const abSame = rows.filter((row, i) => D10[i] && D10[i].n === row.n && JSON.stringify(abOf(row)) === JSON.stringify(D10[i].at_bat)).length;
console.log(`at-bat logs equal to v14/job10d/readthrough.json: ${abSame} of ${rows.length}`);
if (abSame !== rows.length || rows.length !== 42) throw new Error('PARK: the 42 states are not job 10e\'s (at-bat logs differ)');

const INT = { strike: 'strike', chase_up: 'chase up', chase_down: 'chase down', chase_away: 'chase away' };
const HS_KIND = { FB: 'Fastball', SI: 'Fastball', FC: 'Fastball', SL: 'Slider', CB: 'Curveball', CH: 'Change-Up' };   // app/engine_v14.js: HS_KIND
const STRIKE = { called: true, whiff: true, foul: true, inplay: true };                                              // app/engine_v14.js: STRIKE_RESULTS
const pct = (x) => (100 * x).toFixed(1) + '%';
const sp = (x) => x.replace('_', ' ');
const aimTxt = (m) => (!m ? 'no aim' : m.intent === 'strike' ? (m.spot ? `aimed ${sp(m.spot)}` : 'aimed at the zone') : `aimed ${INT[m.intent]}`);
const callTxt = (c) => `${c.pitch}, ${INT[c.intent]}` + (c.spot ? `, spot ${sp(c.spot)} (${c.spot_source})` : ', no spot');
const bestLegal = (r) => r.values.filter((v) => v.legal).reduce((x, v) => ((r.why.game.decided ? v.value < x.value : v.value > x.value) ? v : x));
const plain = (x) => x.toLowerCase().replace(/[^a-z]/g, '');
// the close-list line, as v14/job10d/readthrough.js:48-57 builds it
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
// test 1's hard rule (app/engine_v14_test.js, test 1), coach choices included; for rows at 3-0 or 3-1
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

// ---------------------------------------------------------------- 1. before: the engine on the old bundle reproduces job 10d
const view = (r, B) => ({ pitch: r.call.pitch, intent: r.call.intent, spot: r.call.spot, spot_source: r.call.spot_source, label: r.why.setup.line,
  reason_line: r.why.line, among: r.draw.among, close_list: closeLine(r, B) });
const before = rows.map((row) => E.call_v14(copy(row.s), Bold, SEED, row.coach));
const notSame = [];
let same10d = 0;
rows.forEach((row, i) => {
  const r = before[i], o = D10[i], v = view(r, Bold);
  const got = { call: `${r.call.pitch} ${r.call.intent}`, spot: r.call.spot, spot_source: r.call.spot_source, among: r.draw.among, label: r.why.setup.line,
    reason_line: r.why.line, close_list: v.close_list };
  const want = { call: o.call, spot: o.spot, spot_source: o.spot_source, among: o.among, label: o.label, reason_line: o.reason_line, close_list: o.close_list };
  const bad = Object.keys(got).filter((k) => got[k] !== want[k]);
  if (o.n === row.n && o.title === row.title && !bad.length) same10d++;
  else notSame.push(`row ${row.n}: ${bad.join(', ') || 'number or title'}`);
});
console.log(`v14/job10d/readthrough.json reproduced by the engine on the old bundle: ${same10d} of ${rows.length}`);
if (same10d !== rows.length) throw new Error('PARK: the committed read-through is not the starting point: ' + notSame.join('; '));
const ruleBefore = rows.map((row, i) => (THREE(row.s) ? test1Rule(row.s, row.coach, before[i]) : null));
if (ruleBefore.some((x) => x)) throw new Error('PARK: test 1 rule broken on the old bundle: ' + ruleBefore.map((x, i) => x && `row ${i + 1}: ${x}`).filter(Boolean).join('; '));
if (CHECK) { console.log('--check: 42 states built, job 10d reproduced 42 of 42, test 1 rule holds at 3-0 / 3-1 on the old bundle; nothing written.'); process.exit(0); }
if (Bnew.hash === Bold.hash) throw new Error('the working-tree bundle is still the old bundle: run with --check, or rebuild first');

// ---------------------------------------------------------------- 2. after: the same engine on the new bundle
const FIELDS = ['pitch', 'intent', 'spot', 'spot_source', 'label', 'reason_line', 'among', 'close_list'];   // v14/job10d/readthrough.js:76
const FIELD_WORDS = { pitch: 'pitch', intent: 'intent', spot: 'spot', spot_source: 'spot source', label: 'label', reason_line: 'reason line',
  among: 'group', close_list: 'close list' };
const out = [], changedRows = [], landNotes = [], walkNotes = [], ruleAfter = [];
let body = '';
rows.forEach((row, i) => {
  const { n, title, words, s, coach } = row;
  const r = E.call_v14(copy(s), Bnew, SEED, coach);
  const ro = before[i];
  const now = view(r, Bnew), was = view(ro, Bold);
  const changed = FIELDS.filter((k) => now[k] !== was[k]);
  const callChanged = ['pitch', 'intent', 'spot'].some((k) => changed.includes(k));
  if (THREE(s)) { const x = test1Rule(s, coach, r); if (x) ruleAfter.push(`row ${n}: ${x}`); }
  if (!!r.walk_option !== !!ro.walk_option) walkNotes.push(`row ${n}: the walk option ${r.walk_option ? 'appears' : 'goes away'}`);
  const d = r.draw;
  const pool = lib.poolOf18(d, Bnew);
  const th = {};
  s.game_log.forEach((e) => {
    if (e.pitcher_id !== s.pitcher.id) return;
    const k = HS_KIND[e.kind];
    th[k] = th[k] || { s: 0, n: 0 };
    th[k].n++; if (STRIKE[e.result]) th[k].s++;
  });
  const landing = s.pitcher.arsenal.map((p) => { const k = HS_KIND[p.kind], x = th[k] || { s: 0, n: 0 }; return `${p.name} ${x.s} of ${x.n}${plain(p.name) === plain(k) ? '' : ` (counted as HS kind ${k})`}`; }).join('; ');
  const said = /Fastball (\d+) of (\d+)/i.exec(words), fbNow = th.Fastball || { s: 0, n: 0 };
  if (said && row.source === 'made' && (Number(said[1]) !== fbNow.s || Number(said[2]) !== fbNow.n)) landNotes.push(`row ${n} ("${title}"): the words say fastball ${said[1]} of ${said[2]}, the engine sees ${fbNow.s} of ${fbNow.n}`);
  const where = row.source === 'job9' ? "job 9's row, unchanged" : row.source === 'first' ? 'first pitch of the at-bat: no pitch yet' : `made by job 10e's engine, try ${row.try}`;
  body += `## ${n}. ${title} — proposed\n${words}\n\n`;
  body += `- Landing today, counting this at-bat (strikes of pitches): ${landing}\n`;
  if (row.moved) body += `- This hitter's earlier at-bat, moved to the front of the log: ${s.game_log.slice(0, row.moved).map((e) => `${e.pitch} (${e.kind}), ${e.result}`).join(' → ')}\n`;
  body += `- This at-bat's log (${where}): ${row.at_bat.length ? row.at_bat.map((e) => `${e.pitch} (${e.kind}) ${aimTxt(e.aim)}, ${e.result}`).join(' → ') : 'empty'}\n`;
  body += `- **Call: ${r.call.pitch}, ${INT[r.call.intent]}**${r.call.spot ? `, spot **${sp(r.call.spot)}** (${r.call.spot_source})` : ', no spot'}\n`;
  body += `- Label: ${r.why.setup.line ? `"${r.why.setup.line}"` : 'none'}\n`;
  body += `- Close list (draw among: ${d.among}): ${now.close_list}\n`;
  body += `- Reason line: "${r.why.line}"\n`;
  const notes = r.why.notes.filter((x) => !/7-inning game/.test(x));
  if (notes.length) body += `- Notes: ${notes.join(' ')}\n`;
  const decided = r.why.game.decided;
  const wo = r.walk_option;
  if (wo) body += `- **Walk option (what the engine shows):** "${wo.line}" (better by ${wo.better_by.toFixed(3)} ${decided ? 'runs' : 'points'}; reasons: ${wo.reasons.length ? wo.reasons.join(' / ') : 'none'})\n`;
  else body += `- Walk option: not offered\n`;
  const walkV = E.explain(s, Bnew, s.pitcher.arsenal[0].name, 'strike').after.hbp, bestV = bestLegal(r).value;
  body += decided
    ? `- The walk's number either way, runs allowed (lower is better): ${walkV.toFixed(3)} if walked against ${bestV.toFixed(3)} for the best legal call\n`
    : `- The walk's number either way, winning chance: ${pct(walkV)} if walked against ${pct(bestV)} for the best legal call\n`;
  body += `- Before the refit: ${callTxt(ro.call)}; label ${ro.why.setup.line ? `"${ro.why.setup.line}"` : 'none'}; drawn among ${ro.draw.among}\n\n`;
  if (changed.length) changedRows.push({ n, title, changed, callChanged, labelChanged: changed.includes('label'), was, now, wasCall: callTxt(ro.call), nowCall: callTxt(r.call) });
  out.push({ n, title, count: `${s.count.balls}-${s.count.strikes}`, log_source: row.source, try: row.try, at_bat: abOf(row),
    call: `${r.call.pitch} ${r.call.intent}`, kind: r.call.kind, spot: r.call.spot, spot_source: r.call.spot_source, among: d.among,
    narrowed: d.among !== 'all' && pool.length < d.close.length, label: r.why.setup.line, decided,
    walk_option: wo ? { better_by: wo.better_by, reasons: wo.reasons, line: wo.line } : null, walk_value: walkV, best_value: bestV,
    before_call: `${ro.call.pitch} ${ro.call.intent}`, before_spot: ro.call.spot, before_spot_source: ro.call.spot_source,
    before_among: ro.draw.among, before_label: ro.why.setup.line, reason_line: r.why.line, before_reason_line: ro.why.line,
    close_list: now.close_list, before_close_list: was.close_list,
    before_walk_option: ro.walk_option ? { better_by: ro.walk_option.better_by, reasons: ro.walk_option.reasons, line: ro.walk_option.line } : null,
    changed, call_changed: callChanged });
});
if (ruleAfter.length) throw new Error('PARK: test 1 rule broken on the new bundle: ' + ruleAfter.join('; '));

// ---------------------------------------------------------------- 3. information: would the new bundle make other at-bat logs?
const madeRows = rows.filter((r) => r.source === 'made');
let logLine;
try {
  const rowsNew = build(logEngine(NEW_TEXT));
  const logDiff = madeRows.filter((r) => { const x = rowsNew[r.n - 1]; return x.try !== r.try || JSON.stringify(abOf(x)) !== JSON.stringify(abOf(r)); }).map((r) => r.n);
  logLine = logDiff.length
    ? `With the new bundle, job 10e's engine would make a different at-bat log in ${logDiff.length} of the ${madeRows.length} made rows (rows ${logDiff.join(', ')}).`
    : `With the new bundle, job 10e's engine would make the same at-bat log in all ${madeRows.length} made rows.`;
} catch (e) {
  logLine = `With the new bundle, building the at-bat logs threw: ${e.message}`;
}

// ---------------------------------------------------------------- the changed-rows table and the files
const cell = (x) => (x === null || x === undefined ? 'none' : String(x)).replace(/\|/g, '\\|');
const nCall = changedRows.filter((c) => c.callChanged).length, nLabel = changedRows.filter((c) => c.labelChanged).length;
const table = `| # | Situation | What changed | Call before the refit | Call after | Label before | Label after |
|---|---|---|---|---|---|---|
${changedRows.map((c) => `| ${c.n} | ${cell(c.title)} | ${c.changed.map((k) => FIELD_WORDS[k]).join(', ')} | ${c.wasCall} | ${c.callChanged ? `**${c.nowCall}**` : c.nowCall} | ${cell(c.was.label)} | ${cell(c.now.label)} |`).join('\n')}

${changedRows.length} of ${rows.length} rows changed in some field. Rows whose **call** changed (pitch, intent or spot): **${nCall}**${nCall ? ` (row${nCall > 1 ? 's' : ''} ${changedRows.filter((c) => c.callChanged).map((c) => c.n).join(', ')})` : ''}.
Rows whose **label** changed: **${nLabel}**${nLabel ? ` (row${nLabel > 1 ? 's' : ''} ${changedRows.filter((c) => c.labelChanged).map((c) => c.n).join(', ')})` : ''}.
Walk option: ${walkNotes.length ? walkNotes.join('; ') : 'it appears or goes away in no row'}.
`;
const rowOf = (n) => out[n - 1];
const plainCall = (n) => { const o = rowOf(n); return ['call', 'spot'].every((k) => o[k] === o['before_' + k]) ? `Row ${n}: the call did not change.` : `Row ${n}: the call changed.`; };
const nineThirteen = [9, 13].map((n) => { const o = rowOf(n); return `### Row ${n}. ${o.title} (${o.count})

- Call before: ${o.before_call}${o.before_spot ? `, spot ${o.before_spot}` : ', no spot'}; drawn among ${o.before_among}
- Call after: ${o.call}${o.spot ? `, spot ${o.spot}` : ', no spot'}; drawn among ${o.among}
- Close list before: ${o.before_close_list}
- Close list after: ${o.close_list}

${plainCall(n)}
`; }).join('\n');
const threeRows = out.filter((o) => o.count === '3-0' || o.count === '3-1');
const threeText = threeRows.map((o) => `- Row ${o.n} (${o.count}, "${o.title}"): before ${o.before_call}${o.before_spot ? `, spot ${o.before_spot}` : ', no spot'}; after ${o.call}${o.spot ? `, spot ${o.spot}` : ', no spot'}: ${o.call_changed ? 'changed' : 'did not change'}${!o.call_changed && o.changed.length ? ` (the call is the same; changed: ${o.changed.map((k) => FIELD_WORDS[k]).join(', ')})` : ''}.`).join('\n');

const md = `# V1.4 job 10c part 2: read-through for Drew after the base refit

**Every row is proposed. Drew grades them.** Nothing here is marked right or wrong. Engine \`app/engine_v14.js\`
(${E.CODE_VERSION}, unchanged), new bundle \`${Bnew.hash.slice(0, 12)}…\` (the base refit), old bundle \`${Bold.hash.slice(0, 12)}…\`
(\`git show ${START.slice(0, 8)}:app/engine_v14_bundle.json\`), seed ${SEED} for every call. These are job 10e's 42 states, the ones
\`v14/READTHROUGH_job10d.md\` uses, in the same order with the same titles and words: the same at-bat logs, the same seed,
the same coach choices. Each row ends with the call, label and group on the old bundle for the same state.

**What changed (Drew, Dec 7: A1, base table only).** In the bundle's base table, each Curveball, Slider and Change-Up
cell (12 counts) is now the Fastball cell plus that kind's within-pitcher difference per outcome (job 10a's season-long
method, 2022-23, each pitcher against himself). Fastball and other cells, and every other bundle field, are unchanged.
The engine is the same.

**How the at-bat logs were made.** As in job 10d: the logs for ${madeRows.length} rows were made by job 10e's engine (commit
\`${LOG_ENGINE.slice(0, 8)}\`) on the old bundle, from the row's situation at 0-0, with seed 20261205 + 1000 × (try + 1) + pitch
number; the first try that reached the row's count is used. The script checked that these logs equal those in
\`v14/job10d/readthrough.json\` (${abSame} of ${rows.length}) and that the engine on the old bundle gives job 10d's 42 rows again
(${same10d} of ${rows.length}). ${logLine} Rows 1, 11, 18 and 26 are at 0-0 (empty log). Rows 33–42 already had this
hitter's at-bat in the log: unchanged.

Each row: the situation; the landing-today line; this at-bat's log; **the call** with its spot; the label; **the close
list** (every call within 0.010 runs of the best, ✔fin finishes a setup, ↺missed the missed-pitch group, ▶start starts a
setup, with its draw chance inside the pool); the reason line; the notes; **the walk option**; and the call **before the
refit** for the same state.

${landNotes.length ? `As in job 10d, the made at-bat changes the fastball's landing record in ${landNotes.length} rows (proposed remark): ${landNotes.join('; ')}.\n` : ''}
## Rows that changed with the refit

Compared field by field on all ${rows.length} rows: pitch, intent, spot, spot source, label, reason line, the group the draw was
made among, and the close-list line as printed (job 10d's eight fields). Close lists and reason lines before and after:
\`v14/job10c2/changed.md\`.

${table}
${plainCall(9)} ${plainCall(13)}

---

${body}---
Every result also carries the note "Winning chance assumes a 7-inning game with plain extra innings"; it is left out above.
`;
fs.writeFileSync(path.join(ROOT, 'v14', 'READTHROUGH_job10c2.md'), md);
fs.writeFileSync(path.join(__dirname, 'readthrough.json'), JSON.stringify(out, null, 1) + '\n');
const detail = changedRows.map((c) => `### Row ${c.n}. ${c.title}

- Changed: ${c.changed.map((k) => FIELD_WORDS[k]).join(', ')}
- Call before: ${c.wasCall}; drawn among ${c.was.among}
- Call after: ${c.nowCall}; drawn among ${c.now.among}
- Label before: ${c.was.label ? `"${c.was.label}"` : 'none'}
- Label after: ${c.now.label ? `"${c.now.label}"` : 'none'}
- Close list before: ${c.was.close_list}
- Close list after: ${c.now.close_list}
- Reason line before: "${c.was.reason_line}"
- Reason line after: "${c.now.reason_line}"
`).join('\n');
fs.writeFileSync(path.join(__dirname, 'changed.md'), `# Job 10c part 2: read-through rows that changed with the base refit (every row proposed; Drew grades)

Engine \`app/engine_v14.js\` (unchanged since \`${START.slice(0, 8)}\`). Old bundle \`${Bold.hash.slice(0, 12)}…\`, new bundle
\`${Bnew.hash.slice(0, 12)}…\`. Same 42 states (job 10e's at-bat logs, made by \`${LOG_ENGINE.slice(0, 8)}\` on the old bundle), same seed
${SEED}, same coach choices. Job 10d reproduced on the old bundle: ${same10d} of ${rows.length}.
${logLine}

${table}
## Each changed row: close list and reason line, before and after

${detail || 'No row changed.\n'}
## Rows 9 and 13

${nineThirteen}
## Rows at 3-0 or 3-1

${threeText}

Test 1's hard rule (coach choices included) on these rows: holds on both bundles.
`);
console.log('v14/READTHROUGH_job10c2.md, v14/job10c2/readthrough.json and v14/job10c2/changed.md written.');
console.log(`Rows changed in some field: ${changedRows.map((c) => c.n).join(', ') || 'none'} (${changedRows.length}).`);
console.log(`Call changed (pitch, intent or spot): ${changedRows.filter((c) => c.callChanged).map((c) => c.n).join(', ') || 'none'} (${nCall}). Label changed: ${changedRows.filter((c) => c.labelChanged).map((c) => c.n).join(', ') || 'none'} (${nLabel}).`);
FIELDS.forEach((k) => console.log(`  ${FIELD_WORDS[k]} changed: rows ${changedRows.filter((c) => c.changed.includes(k)).map((c) => c.n).join(', ') || 'none'}`));
console.log(`${plainCall(9)} ${plainCall(13)}`);
console.log(`Rows at 3-0 / 3-1:\n${threeText}`);
console.log(`Walk option: ${walkNotes.join('; ') || 'no change'}`);
console.log(logLine);
