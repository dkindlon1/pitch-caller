// V1.4 job 10d: the read-through after the five engine fixes (contract revision 17), on job 10e's 42 states.
//   node v14/job10d/readthrough.js <starting commit>
//   -> v14/READTHROUGH_job10d.md, v14/job10d/readthrough.json, v14/job10d/changed.md   (nothing else is written)
// Two engines, one bundle: the old engine is `git show <starting commit>:app/engine_v14.js` (written to a temp folder, as
// v14/job9c/engines.js does); the new one is app/engine_v14.js in the working tree. The at-bat logs are made by the OLD
// engine (v14/job10e/cases10e.js), so the 42 states are job 10e's; both engines are then called on the same state with
// the same seed and coach. The script first checks that the old engine reproduces job 10e's 42 rows.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const lib = require('../job10e/lib.js');
const { build, SEED } = require('../job10e/cases10e.js');
const ROOT = lib.ROOT;
const START = process.argv[2];
if (!START || process.argv.length !== 3) throw new Error('usage: node v14/job10d/readthrough.js <starting commit>');

// ---------------------------------------------------------------- the two engines, one bundle
const BTEXT = fs.readFileSync(path.join(ROOT, 'app', 'engine_v14_bundle.json'), 'utf8');
function oldEngine() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'job10d-old-'));
  const src = execFileSync('git', ['show', `${START}:app/engine_v14.js`], { cwd: ROOT, maxBuffer: 1 << 28 }).toString('utf8');
  fs.writeFileSync(path.join(tmp, 'engine_v14.js'), src);
  const E = require(path.join(tmp, 'engine_v14.js'));
  return { E, B: E.load_bundle(BTEXT) };
}
const oldEn = oldEngine();
const newE = require(path.join(ROOT, 'app', 'engine_v14.js'));
const newEn = { E: newE, B: newE.load_bundle(BTEXT) };
const copy = (x) => JSON.parse(JSON.stringify(x));

// ---------------------------------------------------------------- the 42 states (logs made by the old engine)
const rows = build(oldEn);
const PRE = JSON.parse(fs.readFileSync(path.join(ROOT, 'v14', 'job10e', 'pre10d_prerefit', 'readthrough.json'), 'utf8'));
const abOf = (row) => row.at_bat.map((e) => ({ pitch: e.pitch, kind: e.kind, aim: e.aim || null, result: e.result }));

const INT = { strike: 'strike', chase_up: 'chase up', chase_down: 'chase down', chase_away: 'chase away' };
const HS_KIND = { FB: 'Fastball', SI: 'Fastball', FC: 'Fastball', SL: 'Slider', CB: 'Curveball', CH: 'Change-Up' };   // app/engine_v14.js: HS_KIND
const STRIKE = { called: true, whiff: true, foul: true, inplay: true };                                              // app/engine_v14.js: STRIKE_RESULTS
const pct = (x) => (100 * x).toFixed(1) + '%';
const sp = (x) => x.replace('_', ' ');
const aimTxt = (m) => (!m ? 'no aim' : m.intent === 'strike' ? (m.spot ? `aimed ${sp(m.spot)}` : 'aimed at the zone') : `aimed ${INT[m.intent]}`);
const callTxt = (c) => `${c.pitch}, ${INT[c.intent]}` + (c.spot ? `, spot ${sp(c.spot)} (${c.spot_source})` : ', no spot');
const bestLegal = (r) => r.values.filter((v) => v.legal).reduce((x, v) => ((r.why.game.decided ? v.value < x.value : v.value > x.value) ? v : x));
const plain = (x) => x.toLowerCase().replace(/[^a-z]/g, '');
// the close-list line, built for either engine the way v14/job10e/readthrough.js builds it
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

// ---------------------------------------------------------------- 1. the old engine reproduces job 10e's 42 rows
const before = rows.map((row) => oldEn.E.call_v14(copy(row.s), oldEn.B, SEED, row.coach));
let same10e = 0;
const notSame = [];
rows.forEach((row, i) => {
  const r = before[i], o = PRE[i];
  const got = { at_bat: JSON.stringify(abOf(row)), call: `${r.call.pitch} ${r.call.intent}`, spot: r.call.spot, spot_source: r.call.spot_source,
    among: r.draw.among, label: r.why.setup.line };
  const want = { at_bat: JSON.stringify(o.at_bat), call: o.call, spot: o.spot, spot_source: o.spot_source, among: o.among, label: o.label };
  const bad = Object.keys(got).filter((k) => got[k] !== want[k]);
  if (o.n === row.n && o.title === row.title && !bad.length) same10e++;
  else notSame.push(`row ${row.n}: ${bad.join(', ') || 'number or title'}`);
});
console.log(`job 10e reproduced: ${same10e} of ${rows.length}`);
if (same10e !== rows.length) throw new Error('PARK: the old engine does not reproduce job 10e (the base has moved): ' + notSame.join('; '));

// ---------------------------------------------------------------- 2. the new call on the same state, and the comparison
const FIELDS = ['pitch', 'intent', 'spot', 'spot_source', 'label', 'reason_line', 'among', 'close_list'];
const FIELD_WORDS = { pitch: 'pitch', intent: 'intent', spot: 'spot', spot_source: 'spot source', label: 'label', reason_line: 'reason line',
  among: 'group', close_list: 'close list' };
const view = (r, B) => ({ pitch: r.call.pitch, intent: r.call.intent, spot: r.call.spot, spot_source: r.call.spot_source, label: r.why.setup.line,
  reason_line: r.why.line, among: r.draw.among, close_list: closeLine(r, B) });
const out = [], changedRows = [], landNotes = [], s4Notes = [];
let body = '';
rows.forEach((row, i) => {
  const { n, title, words, s, coach } = row;
  const r = newEn.E.call_v14(copy(s), newEn.B, SEED, coach);
  const ro = before[i];
  const now = view(r, newEn.B), was = view(ro, oldEn.B);
  const changed = FIELDS.filter((k) => now[k] !== was[k]);
  const callChanged = ['pitch', 'intent', 'spot'].some((k) => changed.includes(k));
  const d = r.draw;
  const pool = lib.poolOf18(d, newEn.B);
  // landing today, counting this at-bat: strikes of pitches by HS kind, over every log entry with his pitcher id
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
  const last2 = row.at_bat.slice(-2);
  if (/second off-speed in a row/.test(r.why.setup.line || '') && last2.length === 2 && last2.every((e) => !lib.FAST[e.kind]) && !lib.FAST[r.call.kind]) s4Notes.push(`row ${n}`);
  const where = row.source === 'job9' ? "job 9's row, unchanged" : row.source === 'first' ? 'first pitch of the at-bat: no pitch yet' : `made by the old engine, try ${row.try}`;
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
  const walkV = newEn.E.explain(s, newEn.B, s.pitcher.arsenal[0].name, 'strike').after.hbp, bestV = bestLegal(r).value;
  body += decided
    ? `- The walk's number either way, runs allowed (lower is better): ${walkV.toFixed(3)} if walked against ${bestV.toFixed(3)} for the best legal call\n`
    : `- The walk's number either way, winning chance: ${pct(walkV)} if walked against ${pct(bestV)} for the best legal call\n`;
  body += `- Job 10e (before): ${callTxt(ro.call)}; label ${ro.why.setup.line ? `"${ro.why.setup.line}"` : 'none'}; drawn among ${ro.draw.among}\n\n`;
  if (changed.length) changedRows.push({ n, title, changed, callChanged, labelChanged: changed.includes('label'), was, now, wasCall: callTxt(ro.call), nowCall: callTxt(r.call) });
  out.push({ n, title, count: `${s.count.balls}-${s.count.strikes}`, log_source: row.source, try: row.try, at_bat: abOf(row),
    call: `${r.call.pitch} ${r.call.intent}`, kind: r.call.kind, spot: r.call.spot, spot_source: r.call.spot_source, among: d.among,
    narrowed: d.among !== 'all' && pool.length < d.close.length, label: r.why.setup.line, decided,
    walk_option: wo ? { better_by: wo.better_by, reasons: wo.reasons, line: wo.line } : null, walk_value: walkV, best_value: bestV,
    before_call: `${ro.call.pitch} ${ro.call.intent}`, before_spot: ro.call.spot, before_spot_source: ro.call.spot_source,
    before_among: ro.draw.among, before_label: ro.why.setup.line, reason_line: r.why.line, before_reason_line: ro.why.line,
    close_list: now.close_list, before_close_list: was.close_list, changed });
});

// ---------------------------------------------------------------- 3. would the new engine make the same at-bat logs?
const rowsNew = build(newEn);
const madeRows = rows.filter((r) => r.source === 'made');
const logDiff = madeRows.filter((r) => { const x = rowsNew[r.n - 1]; return x.try !== r.try || JSON.stringify(abOf(x)) !== JSON.stringify(abOf(r)); }).map((r) => r.n);
const logLine = logDiff.length
  ? `The new engine would make a different at-bat log in ${logDiff.length} of the ${madeRows.length} made rows (rows ${logDiff.join(', ')}).`
  : `The new engine would make the same at-bat log in all ${madeRows.length} made rows.`;

// ---------------------------------------------------------------- the changed-rows table
const cell = (x) => (x === null ? 'none' : String(x)).replace(/\|/g, '\\|');
const nCall = changedRows.filter((c) => c.callChanged).length, nLabel = changedRows.filter((c) => c.labelChanged).length;
const table = `| # | Situation | What changed | Job 10e call | Job 10d call | Job 10e label | Job 10d label |
|---|---|---|---|---|---|---|
${changedRows.map((c) => `| ${c.n} | ${cell(c.title)} | ${c.changed.map((k) => FIELD_WORDS[k]).join(', ')} | ${c.wasCall} | ${c.callChanged ? `**${c.nowCall}**` : c.nowCall} | ${cell(c.was.label)} | ${cell(c.now.label)} |`).join('\n')}

${changedRows.length} of ${rows.length} rows changed in some field. Rows whose **call** changed (pitch, intent or spot): **${nCall}**${nCall ? ` (row${nCall > 1 ? 's' : ''} ${changedRows.filter((c) => c.callChanged).map((c) => c.n).join(', ')})` : ''}.
Rows whose **label** changed: **${nLabel}**${nLabel ? ` (rows ${changedRows.filter((c) => c.labelChanged).map((c) => c.n).join(', ')})` : ''}.
`;

const md = `# V1.4 job 10d: read-through for Drew after the five engine fixes (contract revision 17)

**Every row is proposed. Drew grades them.** Nothing here is marked right or wrong. Engine \`app/engine_v14.js\`
(${newEn.E.CODE_VERSION}), bundle \`${newEn.B.hash.slice(0, 12)}…\` (unchanged), seed ${SEED} for every call. These are
job 10e's 42 states, in the same order with the same titles and words: the same at-bat logs, the same seed, the same
coach choices. Each row ends with job 10e's call and label for the same state, so the two can be read side by side.

**What changed in the engine (revision 17, Drew, Dec 7).**
1. A call starts a setup only if its own aim fits that setup: setup 1 needs the call aimed up, setup 2 aimed in, setup 7
   aimed high in the zone. Setups 3, 4 and 9 have no area and start as before. Every close call gets the spot it would
   be given, and that spot decides.
2. The label is one sentence: the door sentence if a door set the spot, else the finishes sentence, else "Back to the
   pitch he missed earlier." when that group decided the draw, else the starts sentence. Setup 1's strike finish says
   "low in the zone" only when the spot is down.
3. The missed-pitch brake: a close call is in the missed-pitch group only while this hitter's latest swing at that pitch
   type was a miss.
4. Three things are cut (the engine stops reading them; the bundle keeps them): the starting weight, the location hint,
   the pro spot table.
5. The reason line says "this one finishes a setup" (it said "finishs").

**How the at-bat logs were made.** The logs for ${madeRows.length} rows were made by the engine: from the row's situation at 0-0,
the engine called each pitch and its outcome was drawn from the engine's own chances (job 9b's way of simulating a
pitch), with seed 20261205 + 1000 × (try + 1) + pitch number; the first try that reached the row's count is used, and
the row prints its try number. That is the loop's measuring choice, not Drew's ruling. **Here the logs were made by the
old engine (job 10e's, commit \`${START.slice(0, 8)}\`), so every state is exactly job 10e's**; the script checked that the old
engine gives job 10e's 42 rows again (${same10e} of ${rows.length}). ${logLine} Rows 1, 11, 18 and 26
are at 0-0: their at-bat log is empty because it is the first pitch. Rows 33–42 already had this hitter's at-bat in the
log: unchanged. In row 15 the hitter's earlier whiff sits at the front of the log, as in job 10e.

Each row: the situation; the landing-today line; **this at-bat's log** and where it came from; **the call** with its
spot; the label; **the close list** (every call within 0.010 runs of the best, marked ✔fin when it finishes a setup,
↺missed when it is in the missed-pitch group, ▶start when it starts a setup, with its draw chance inside the pool the
draw was made among); the reason line; the notes; **the walk option** (what the engine shows, then the walk's number
either way); and **job 10e's call, label and group for the same state**.

**Two things to know when reading (proposed remarks, not grades).**
${landNotes.length ? `- As in job 10e, the made at-bat changes the fastball's landing record in ${landNotes.length} rows: ${landNotes.join('; ')}. The "Landing today" line shows the record the engine sees.` : '- No landing record differs from the words of its row.'}
- The setup 4 start sentence ("second off-speed in a row") on a call that is at least the third off-speed pitch in a row: ${s4Notes.length ? s4Notes.join(', ') : 'no row now (job 10e had row 28; its label is now the missed-pitch sentence)'}. The sentence itself is not reworded in this job.

## Rows that changed against job 10e

Compared field by field on all ${rows.length} rows: pitch, intent, spot, spot source, label, reason line, the group the draw was
made among, and the close-list line as printed. A row is listed when any of them differs. The close list and reason
line of each changed row, before and after, are in \`v14/job10d/changed.md\`.

${table}
---

${body}---
Every result also carries the note "Winning chance assumes a 7-inning game with plain extra innings"; it is left out above.
`;
fs.writeFileSync(path.join(ROOT, 'v14', 'READTHROUGH_job10d.md'), md);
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
fs.writeFileSync(path.join(__dirname, 'changed.md'), `# Job 10d: rows that changed against job 10e (every row proposed; Drew grades)

Old engine: \`git show ${START}:app/engine_v14.js\`. New engine: \`app/engine_v14.js\`. Same bundle, same 42 states (job
10e's at-bat logs), same seed ${SEED}, same coach choices. job 10e reproduced by the old engine: ${same10e} of ${rows.length}.
${logLine}

${table}
## Each changed row: close list and reason line, before and after

${detail}`);
console.log(`v14/READTHROUGH_job10d.md, v14/job10d/readthrough.json and v14/job10d/changed.md written.`);
console.log(`Rows changed in some field: ${changedRows.map((c) => c.n).join(', ') || 'none'} (${changedRows.length}).`);
console.log(`Call changed (pitch, intent or spot): ${changedRows.filter((c) => c.callChanged).map((c) => c.n).join(', ') || 'none'} (${nCall}). Label changed: ${changedRows.filter((c) => c.labelChanged).map((c) => c.n).join(', ') || 'none'} (${nLabel}).`);
FIELDS.forEach((k) => console.log(`  ${FIELD_WORDS[k]} changed: rows ${changedRows.filter((c) => c.changed.includes(k)).map((c) => c.n).join(', ') || 'none'}`));
console.log(logLine);
