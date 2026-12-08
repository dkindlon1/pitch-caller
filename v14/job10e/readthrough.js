// V1.4 job 10e (measuring only): the read-through. The same 42 rows as job 9c, every row with an at-bat log and the walk
// option, plus the filter-off call in the same state with the same seed and job 9c's call for the same row.
//   node v14/job10e/readthrough.js --engine app/engine_v14.js --bundle app/engine_v14_bundle.json --label <label>
//        [--readthrough <path>]
//   -> the page at --readthrough, else v14/job10e/<label>/READTHROUGH.md; and v14/job10e/<label>/readthrough.json
//   (v14/READTHROUGH_job10e.md is the old label's page in git; no script writes it any more)
'use strict';
const fs = require('fs');
const path = require('path');
const lib = require('./lib.js');
const a = lib.args();
const on = lib.loadEngine(a.engine, a.bundle, 'on');
const off = lib.loadEngine(a.engine, a.bundle, 'off');
const sl = lib.loadEngine(a.engine, a.bundle, 'startlabel');                // job 10e2, version (c): starts only label
const E = on.E, B = on.B;
const { build, SEED } = require('./cases10e.js');
const rows = build(on);
const OLD = JSON.parse(fs.readFileSync(path.join(lib.ROOT, 'v14', 'job9c', 'readthrough.json'), 'utf8'));
const INT = { strike: 'strike', chase_up: 'chase up', chase_down: 'chase down', chase_away: 'chase away' };
const HS_KIND = { FB: 'Fastball', SI: 'Fastball', FC: 'Fastball', SL: 'Slider', CB: 'Curveball', CH: 'Change-Up' };   // app/engine_v14.js:23
const STRIKE = { called: true, whiff: true, foul: true, inplay: true };                                              // app/engine_v14.js:25
const pct = (x) => (100 * x).toFixed(1) + '%';
const aimTxt = (m) => (!m ? 'no aim' : m.intent === 'strike' ? (m.spot ? `aimed ${m.spot.replace('_', ' ')}` : 'aimed at the zone') : `aimed ${INT[m.intent]}`);
const callTxt = (c) => `${c.pitch}, ${INT[c.intent]}` + (c.spot ? `, spot ${c.spot.replace('_', ' ')} (${c.spot_source})` : ', no spot');
const bestLegal = (r) => r.values.filter((v) => v.legal).reduce((x, v) => ((r.why.game.decided ? v.value < x.value : v.value > x.value) ? v : x));
const plain = (x) => x.toLowerCase().replace(/[^a-z]/g, '');
const out = [];
const diff9c = [], diffOff = [], walks = [];
const diff3 = [];                                                          // job 10e2: rows where (a), (b), (c) are not all the same
let reasonOnly = 0;
const landNotes = [], labelNotes = [];                                     // added after review: plain notes for the top of the page
let body = '';

rows.forEach((row) => {
  const { n, title, words, s, coach } = row;
  const r = E.call_v14(JSON.parse(JSON.stringify(s)), B, SEED, coach);
  const ro = off.E.call_v14(JSON.parse(JSON.stringify(s)), off.B, SEED, coach);
  const rs = sl.E.call_v14(JSON.parse(JSON.stringify(s)), sl.B, SEED, coach);
  const d = r.draw;
  const pool = lib.poolOf18(d, B);
  const ptot = pool.reduce((x, c) => x + c.weight, 0);
  const inPool = new Set(pool.map((c) => c.pitch + '|' + c.intent));
  const closeTxt = d.close.map((c) => {
    const m = (c.finishes.length ? ` ✔fin ${c.finishes.join('+')}` : '') + (c.missed ? ' ↺missed' : '') + (c.starts.length ? ` ▶start ${c.starts.join(',')}` : '');
    return `${c.pitch} ${INT[c.intent]}${m} ${inPool.has(c.pitch + '|' + c.intent) ? pct(c.weight / ptot) : '(not drawn: outside the pool)'}`;
  }).join('; ');
  // landing today, counting this at-bat: strikes of pitches by HS kind, over every log entry with his pitcher id
  const th = {};
  s.game_log.forEach((e) => {
    if (e.pitcher_id !== s.pitcher.id) return;
    const k = HS_KIND[e.kind];
    th[k] = th[k] || { s: 0, n: 0 };
    th[k].n++; if (STRIKE[e.result]) th[k].s++;
  });
  const landing = s.pitcher.arsenal.map((p) => { const k = HS_KIND[p.kind], x = th[k] || { s: 0, n: 0 }; return `${p.name} ${x.s} of ${x.n}${plain(p.name) === plain(k) ? '' : ` (counted as HS kind ${k})`}`; }).join('; ');
  // added after review: where the row's words give a fastball record and the made at-bat changed what the engine sees
  const said = /Fastball (\d+) of (\d+)/i.exec(words), fbNow = th.Fastball || { s: 0, n: 0 };
  if (said && row.source === 'made' && (Number(said[1]) !== fbNow.s || Number(said[2]) !== fbNow.n)) landNotes.push({ n, title, text: `row ${n} ("${title}"): the words say fastball ${said[1]} of ${said[2]}, the engine sees ${fbNow.s} of ${fbNow.n}` });
  // added after review: a label that says "second off-speed in a row" when the two pitches before the call were already off-speed
  const last2 = row.at_bat.slice(-2);
  if (/second off-speed in a row/.test(r.why.setup.line || '') && last2.length === 2 && last2.every((e) => !lib.FAST[e.kind]) && !lib.FAST[r.call.kind]) labelNotes.push(`row ${n}: the label says "second off-speed in a row", but the call is at least the third off-speed pitch in a row (${row.at_bat.map((e) => e.pitch).join(', ')}, then the call, ${r.call.pitch})`);
  const where = row.source === 'job9' ? "job 9's row, unchanged" : row.source === 'first' ? 'first pitch of the at-bat: no pitch yet' : `made by the engine, try ${row.try}`;
  body += `## ${n}. ${title} — proposed\n${words}\n\n`;
  body += `- Landing today, counting this at-bat (strikes of pitches): ${landing}\n`;
  if (row.moved) body += `- This hitter's earlier at-bat, moved to the front of the log: ${s.game_log.slice(0, row.moved).map((e) => `${e.pitch} (${e.kind}), ${e.result}`).join(' → ')}\n`;
  body += `- This at-bat's log (${where}): ${row.at_bat.length ? row.at_bat.map((e) => `${e.pitch} (${e.kind}) ${aimTxt(e.aim)}, ${e.result}`).join(' → ') : 'empty'}\n`;
  body += `- **Call: ${r.call.pitch}, ${INT[r.call.intent]}**${r.call.spot ? `, spot **${r.call.spot.replace('_', ' ')}** (${r.call.spot_source})` : ', no spot'}\n`;
  body += `- Label: ${r.why.setup.line ? `"${r.why.setup.line}"` : 'none'}\n`;
  body += `- Close list (draw among: ${d.among}): ${closeTxt}\n`;
  body += `- Reason line: "${r.why.line}"\n`;
  if (r.why.setup.location) body += `- Location detail (information only): best area for this shape ${r.why.setup.location.area} (${r.why.setup.location.value_pulled.toFixed(3)} runs per 100)\n`;
  const notes = r.why.notes.filter((x) => !/7-inning game/.test(x));
  if (notes.length) body += `- Notes: ${notes.join(' ')}\n`;
  // the walk option, two parts
  const decided = r.why.game.decided;
  const wo = r.walk_option;
  if (wo) body += `- **Walk option (what the engine shows):** "${wo.line}" (better by ${wo.better_by.toFixed(3)} ${decided ? 'runs' : 'points'}; reasons: ${wo.reasons.length ? wo.reasons.join(' / ') : 'none'})\n`;
  else body += `- Walk option: not offered\n`;
  const walkV = E.explain(s, B, s.pitcher.arsenal[0].name, 'strike').after.hbp, bestV = bestLegal(r).value;
  body += decided
    ? `- The walk's number either way, runs allowed (lower is better): ${walkV.toFixed(3)} if walked against ${bestV.toFixed(3)} for the best legal call\n`
    : `- The walk's number either way, winning chance: ${pct(walkV)} if walked against ${pct(bestV)} for the best legal call\n`;
  // filter off, same state, same seed
  const same = ro.call.pitch === r.call.pitch && ro.call.intent === r.call.intent && ro.call.spot === r.call.spot;
  body += `- Filter off (same state, same seed): ${same ? 'same call' : `**${callTxt(ro.call)}**`} (drawn among: ${ro.draw.among})\n`;
  // job 10e2: starts only label, same state, same seed (the label shown when it differs from the call's)
  const slSame = rs.call.pitch === r.call.pitch && rs.call.intent === r.call.intent && rs.call.spot === r.call.spot;
  const slLabelDiff = (rs.why.setup.line || null) !== (r.why.setup.line || null);
  body += `- Starts only label (same state, same seed): ${slSame ? 'same call' : `**${callTxt(rs.call)}**`} (drawn among: ${rs.draw.among})${slLabelDiff ? `; label: ${rs.why.setup.line ? `"${rs.why.setup.line}"` : 'none'}` : ''}\n`;
  const key3 = (x) => JSON.stringify([x.call.pitch, x.call.intent, x.call.spot, x.why.setup.line || null]);
  if (key3(r) !== key3(ro) || key3(r) !== key3(rs)) {
    const v3 = (x) => ({ call: callTxt(x.call), label: x.why.setup.line || null, among: x.draw.among });
    diff3.push({ n, title, count: `${s.count.balls}-${s.count.strikes}`, a: v3(r), b: v3(ro), c: v3(rs) });
  } else if (r.why.line !== ro.why.line || r.why.line !== rs.why.line) reasonOnly++;
  // job 9c's call for this row
  const o = OLD[n - 1];
  if (o.n !== n || o.title !== title) throw new Error('job 9c row ' + n + ' does not match');
  const oldTxt = `${o.call.replace(/ (strike|chase_up|chase_down|chase_away)$/, (m, it) => ', ' + INT[it])}${o.spot ? `, spot ${o.spot.replace('_', ' ')} (${o.spot_source})` : ', no spot'}; drawn among: ${o.among}`;
  const oldLead = row.source === 'made' ? 'job 9c, no at-bat log' : row.source === 'first' ? 'job 9c, the same first pitch' : 'job 9c, the same at-bat log';
  body += `- ${oldLead}: ${oldTxt}\n\n`;
  const differs = o.call !== `${r.call.pitch} ${r.call.intent}` || (o.spot || null) !== r.call.spot;
  if (differs) diff9c.push({ n, title, old: oldTxt, now: `${callTxt(r.call)}; drawn among: ${d.among}`, source: row.source });
  if (!same) diffOff.push({ n, title, on: `${callTxt(r.call)}; drawn among: ${d.among}`, off: `${callTxt(ro.call)}; drawn among: ${ro.draw.among}` });
  if (wo) walks.push({ n, title, call: callTxt(r.call), wo, decided });
  out.push({ n, title, count: `${s.count.balls}-${s.count.strikes}`, log_source: row.source, try: row.try,
    at_bat: row.at_bat.map((e) => ({ pitch: e.pitch, kind: e.kind, aim: e.aim || null, result: e.result })),
    call: `${r.call.pitch} ${r.call.intent}`, kind: r.call.kind, spot: r.call.spot, spot_source: r.call.spot_source, among: d.among,
    narrowed: d.among !== 'all' && pool.length < d.close.length, label: r.why.setup.line, decided,
    walk_option: wo ? { better_by: wo.better_by, reasons: wo.reasons, line: wo.line } : null, walk_value: walkV, best_value: bestV,
    off_call: `${ro.call.pitch} ${ro.call.intent}`, off_spot: ro.call.spot, off_among: ro.draw.among, off_same: same,
    job9c_call: o.call, job9c_spot: o.spot, job9c_among: o.among, differs_from_job9c: differs,
    sl_call: `${rs.call.pitch} ${rs.call.intent}`, sl_spot: rs.call.spot, sl_spot_source: rs.call.spot_source, sl_among: rs.draw.among,
    sl_label: rs.why.setup.line, sl_reason_line: rs.why.line, sl_same: slSame, label_on: r.why.setup.line, off_label: ro.why.setup.line });
});

const made = rows.filter((r) => r.source === 'made').length;
let md = `# V1.4 job 10e: read-through for Drew (every row with an at-bat log and the walk option; filter on, filter off and starts only label)

${lib.headerLine(lib.runHeader(a))}

**Every row is proposed. Drew grades them; nothing here is marked right or wrong.** Engine \`${a.engine}\`
(${E.CODE_VERSION}), bundle \`${B.hash.slice(0, 12)}…\`, label \`${a.label}\`, seed ${SEED} for every call. These are the
same 42 rows as job 9c, in the same order with the same titles and words. Each row's words describe the state **before**
the made at-bat: for example row 28 says "Nothing thrown yet", and its log then holds the pitches of the made at-bat.
The line "Landing today, counting this at-bat" gives the record the engine actually sees.

**How the at-bat logs were made.** The logs for ${made} rows were made by the engine: from the row's situation at 0-0,
the engine called each pitch and its outcome was drawn from the engine's own chances (job 9b's way of simulating a
pitch), with seed 20261205 + 1000 × (try + 1) + pitch number; the first try that reached the row's count is used, and
the row prints its try number. That is the loop's measuring choice, not Drew's ruling. Each row also shows job 9c's
call for the same row with no at-bat log, so both can be read side by side. Drew can ask for hand-written logs
instead. Rows 1, 11, 18 and 26 are at 0-0: their at-bat log is empty because it is the first pitch. Rows 33–42 already
had this hitter's at-bat in the log: unchanged. In row 15 the hitter's earlier whiff was moved to the front of the
log (it sat last, where the engine read it as pitch 1 of this at-bat), so that row's input is not the same as in job 9c.

Each row: the situation; the landing-today line; **this at-bat's log** and where it came from; **the call** with its
spot; the label line; **the close list** (every call within 0.010 runs of the best, marked ✔fin when it finishes a
setup, ↺missed when it goes back to a pitch he missed, ▶start when it starts a setup, with its draw chance inside the
pool the draw was made among); the reason line; the notes; **the walk option** (what the engine shows, then the walk's
number either way: winning chances, or runs allowed in a decided game, where lower is better; the engine's own line
always shows winning chances); **filter off** (the call with setups no longer narrowing the draw, same state and seed;
"same call" when pitch, intent and spot are the same); **starts only label** (job 10e2's version (c): finishing a setup
and the missed pitch still narrow the draw, starting a setup only labels the call; same state and seed; its label shown
when it differs); and job 9c's call for the row.

**Two things to know when reading (added after review; no call changed). Both are proposed remarks, not grades.**
${landNotes.length ? `- The made at-bat changes the fastball's landing record in ${landNotes.length} rows: ${landNotes.map((x) => x.text).join('; ')}.
  Rows ${landNotes.filter((x) => /fastball landing/.test(x.title)).map((x) => x.n).join(' and ')} are titled "fastball landing": the fastball balls of the made at-bat pull that record down, so those rows
  test their title less strongly than their words say. Only the fastball record was compared for this note. The made
  at-bat can move the other pitches' records too (the slider and the changeup in rows 5 and 7, for example); those are
  not listed here. In every row the "Landing today" line shows the record the engine sees.` : '- No landing record differs from the words of its row.'}
${labelNotes.length ? `- Proposed remark: a label that does not seem to fit its call: ${labelNotes.join('; ')}.
  Only one check was made: a label that says "second off-speed in a row" when the two pitches before the call were
  already off-speed and the call is off-speed too. No other label was checked, so other labels may also not fit their
  calls. The label is the engine's own wording and is not changed here; labels are job 10d's matter.` : '- Only one label check was made here (a label that says "second off-speed in a row" when the two pitches before the call were already off-speed and the call is off-speed too); it found no row. No other label was checked, so labels may still not fit their calls; labels belong to job 10d.'}

## Rows whose call (pitch, intent or spot) differs from job 9c's row

`;
if (diff9c.length) md += `| # | Situation | Job 9c call | Job 10e call | At-bat log |\n|---|---|---|---|---|\n${diff9c.map((c) => `| ${c.n} | ${c.title} | ${c.old} | ${c.now} | ${c.source === 'made' ? 'made by the engine' : c.source === 'first' ? 'first pitch' : "job 9's row"} |`).join('\n')}\n\n${diff9c.length} of ${rows.length} rows differ.\n`;
else md += `**None.** All ${rows.length} calls are the same as in job 9c.\n`;
md += `\n## Rows where the three versions differ\n\n(a) filter on, (b) filter off, (c) starts only label; same state, same seed; a row is listed when the three are not all the same in pitch, intent, spot or label. All proposed.\n\n`;
const lab = (x) => (x ? `"${x}"` : 'none');
if (diff3.length) md += `| # | Situation | Count | (a) filter on: call; label; drawn among | (b) filter off: call; label; drawn among | (c) starts only label: call; label; drawn among |\n|---|---|---|---|---|---|\n${diff3.map((c) => `| ${c.n} | ${c.title} | ${c.count} | ${[c.a, c.b, c.c].map((v) => `${v.call}; ${lab(v.label)}; ${v.among}`).join(' | ')} |`).join('\n')}\n\n${diff3.length} of ${rows.length} rows differ.\n`;
else md += `**None.** In all ${rows.length} rows the three versions give the same call, spot and label.\n`;
md += `\nRows where only the reason line differs (call, spot and label the same in all three): ${reasonOnly}.\n`;
md += `\n## Rows where the filter-off call differs from the call (same state, same seed)\n\n`;
if (diffOff.length) md += `| # | Situation | Call (filter on) | Filter off |\n|---|---|---|---|\n${diffOff.map((c) => `| ${c.n} | ${c.title} | ${c.on} | ${c.off} |`).join('\n')}\n\n${diffOff.length} of ${rows.length} rows differ.\n`;
else md += `**None.** All ${rows.length} filter-off calls are the same.\n`;
md += `\n## Rows that show a walk option\n\n`;
if (walks.length) md += `| # | Situation | Call | Better by | Reasons |\n|---|---|---|---|---|\n${walks.map((w) => `| ${w.n} | ${w.title} | ${w.call} | ${w.wo.better_by.toFixed(3)} ${w.decided ? 'runs' : 'points'} | ${w.wo.reasons.length ? w.wo.reasons.join(' / ') : 'none'} |`).join('\n')}\n\n${walks.length} of ${rows.length} rows show a walk option.\n`;
else md += `**None.**\n`;
md += `\n---\n\n${body}---\nEvery result also carries the note "Winning chance assumes a 7-inning game with plain extra innings"; it is left out above.\n`;
const PAGE = a.readthrough ? path.resolve(a.readthrough) : path.join(lib.labelDir(a.label, a), 'READTHROUGH.md');
fs.mkdirSync(path.dirname(PAGE), { recursive: true });
fs.writeFileSync(PAGE, md);
fs.mkdirSync(lib.labelDir(a.label, a), { recursive: true });
fs.writeFileSync(path.join(lib.labelDir(a.label, a), 'readthrough.json'), JSON.stringify(out, null, 1) + '\n');
console.log(`${path.relative(lib.ROOT, PAGE).split(path.sep).join('/')} written. Rows that differ from job 9c: ${diff9c.map((c) => c.n).join(', ') || 'none'} (${diff9c.length}). Rows where filter off differs: ${diffOff.map((c) => c.n).join(', ') || 'none'} (${diffOff.length}). Rows where the three versions differ: ${diff3.map((c) => c.n).join(', ') || 'none'} (${diff3.length}); reason line only: ${reasonOnly}. Rows with a walk option: ${walks.map((w) => w.n).join(', ') || 'none'} (${walks.length}). Tries: ${rows.filter((r) => r.source === 'made').map((r) => r.n + ':' + r.try).join(' ')}`);
