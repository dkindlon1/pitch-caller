// V1.4 job 10f, step 8: job 10e's measures on today's engine, before (label rev18_job10g) and after (rev18_job10f) tag pooling.
//   node v14/job10f/side_by_side.js
//   -> v14/job10f/job10e_side_by_side.md (every number of the two summary.json files, old next to new, in the files' own
//      order, after both files' header values; no difference column, nothing judged), and the last section of
//      v14/READTHROUGH_job10f.md (job 10e's read-through made again by today's engine; replaced if already there).
// Check (pass rule 10): for the five pitchers with no shape tags (pitchers 1-5: World P tasks 0-9, World R tasks 18-67;
// v14/job10e/games.js:24-28, v14/job10e/lib.js:128-140), every pitch row of the new label's part files equals the old
// label's (all lines after the first).
'use strict';
const fs = require('fs');
const path = require('path');
const lib = require('../job10e/lib.js');
const ROOT = lib.ROOT;
const OLDL = 'rev18_job10g', NEWL = 'rev18_job10f';
const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const SO = read(path.join(lib.labelDir(OLDL), 'summary.json'));
const SN = read(path.join(lib.labelDir(NEWL), 'summary.json'));

// ---------------------------------------------------------------- the part-file check
const UNTAGGED = lib.pitchers().map((p, i) => ({ pitcher: i + 1, tags: p.pitcher.arsenal.some((a) => a.shape) }));
const want = [1, 2, 3, 4, 5];
const untaggedIds = UNTAGGED.filter((p) => !p.tags).map((p) => p.pitcher);
if (JSON.stringify(untaggedIds) !== JSON.stringify(want)) throw new Error('the pitchers with no shape tags are not 1-5: ' + untaggedIds.join(', '));
const tasks = [];
for (let t = 0; t < 10; t++) tasks.push(t);
for (let t = 18; t < 68; t++) tasks.push(t);
const partName = (t) => 'part_' + String(t).padStart(3, '0') + '.jsonl';
let same = 0, rowsCompared = 0;
const diff = [];
tasks.forEach((t) => {
  const a = fs.readFileSync(path.join(lib.dataDir(OLDL), 'parts', partName(t)), 'utf8').split('\n');
  const b = fs.readFileSync(path.join(lib.dataDir(NEWL), 'parts', partName(t)), 'utf8').split('\n');
  const ha = JSON.parse(a[0]), hb = JSON.parse(b[0]);
  if (ha.pitcher > 5 || hb.pitcher > 5) throw new Error('task ' + t + ' is not one of pitchers 1-5');
  const ra = a.slice(1).join('\n'), rb = b.slice(1).join('\n');
  rowsCompared += a.slice(1).filter(Boolean).length;
  if (ra === rb) same++; else diff.push(t);
});
const checkOk = same === tasks.length && tasks.length === 60;
const checkLine = `${checkOk ? 'ok  ' : 'FAIL'} part files of the five pitchers with no shape tags (tasks 0-9 and 18-67): ${same} of ${tasks.length} have every pitch row the same (${rowsCompared} rows in the old label)${diff.length ? '; differ: tasks ' + diff.join(', ') : ''}`;

// ---------------------------------------------------------------- every number, old next to new
function flat(o, pre, out) {
  if (o !== null && typeof o === 'object') {
    Object.keys(o).forEach((k) => flat(o[k], pre === '' ? k : `${pre}.${k}`, out));
  } else out.push([pre, o]);
  return out;
}
const HEAD = ['label', 'engine', 'bundle', 'run'];
const headOf = (S) => flat(Object.fromEntries(HEAD.filter((k) => k in S).map((k) => [k, S[k]])), '', []);
const bodyOf = (S) => flat(Object.fromEntries(Object.keys(S).filter((k) => !HEAD.includes(k)).map((k) => [k, S[k]])), '', []);
function pairUp(a, b) {
  const mb = new Map(b), seen = new Set(), rows = [];
  a.forEach(([k, v]) => { rows.push([k, v, mb.has(k) ? mb.get(k) : '(not in file)']); seen.add(k); });
  b.forEach(([k, v]) => { if (!seen.has(k)) rows.push([k, '(not in file)', v]); });
  return rows;
}
const cell = (x) => (x === null ? 'null' : String(x)).replace(/\|/g, '\\|');
const head = pairUp(headOf(SO), headOf(SN));
const body = pairUp(bodyOf(SO), bodyOf(SN));
const md = `# Job 10e's measures on today's engine, before and after tag pooling (job 10f)

Every number in \`v14/job10e/${OLDL}/summary.json\` (today's engine, job 10g bundle) next to the same number in
\`v14/job10e/${NEWL}/summary.json\` (today's engine, tag pairs pooled), in the files' own order. Nothing is judged; there is
no difference column. The tables built from these numbers are \`v14/job10e/${OLDL}/tables.md\` and \`v14/job10e/${NEWL}/tables.md\`.

${checkLine}

## Header values

| Field | ${OLDL} | ${NEWL} |
|---|---|---|
${head.map(([k, a, b]) => `| ${cell(k)} | ${cell(a)} | ${cell(b)} |`).join('\n')}

## Every number (${body.length} rows)

| Field | ${OLDL} | ${NEWL} |
|---|---|---|
${body.map(([k, a, b]) => `| ${cell(k)} | ${cell(a)} | ${cell(b)} |`).join('\n')}
`;
fs.writeFileSync(path.join(__dirname, 'job10e_side_by_side.md'), md);

// ---------------------------------------------------------------- the read-through made again: rows that differ
const RO = read(path.join(lib.labelDir(OLDL), 'readthrough.json'));
const RN = read(path.join(lib.labelDir(NEWL), 'readthrough.json'));
if (RO.length !== RN.length) throw new Error('the two readthrough.json files have different row counts');
const INT = { strike: 'strike', chase_up: 'chase up', chase_down: 'chase down', chase_away: 'chase away' };
const callTxt = (call, spot, src) => { const [p, it] = [call.slice(0, call.lastIndexOf(' ')), call.slice(call.lastIndexOf(' ') + 1)]; return `${p}, ${INT[it]}` + (spot ? `, spot ${spot.replace('_', ' ')}${src ? ` (${src})` : ''}` : ', no spot'); };
const logTxt = (ab) => (ab.length ? ab.map((e) => `${e.pitch} (${e.kind}) ${e.result}`).join(' → ') : 'empty');
const woTxt = (w) => (w ? `"${w.line}" (better by ${w.better_by.toFixed(3)}; reasons: ${w.reasons.length ? w.reasons.join(' / ') : 'none'})` : 'not offered');
const changedRT = [];
RO.forEach((o, i) => {
  const n = RN[i];
  if (o.n !== n.n) throw new Error('row numbers differ at ' + i);
  const what = [];
  if (JSON.stringify(o.at_bat) !== JSON.stringify(n.at_bat)) what.push('at-bat log');
  if (o.call !== n.call) what.push('call');
  if (o.spot !== n.spot || o.spot_source !== n.spot_source) what.push('spot');
  if (o.label !== n.label) what.push('label');
  if (o.among !== n.among) what.push('group');
  if (o.off_call !== n.off_call || o.off_spot !== n.off_spot) what.push('filter-off call');
  if (JSON.stringify(o.walk_option) !== JSON.stringify(n.walk_option)) what.push('walk option');
  if (what.length) changedRT.push({ o, n, what });
});
const sec = `## Job 10e's read-through made again by today's engine (labels \`${OLDL}\` -> \`${NEWL}\`)

Here the at-bat logs are made again by today's engine on each bundle (job 10e's way), so a log itself can differ. Full pages:
\`v14/job10e/${OLDL}/READTHROUGH.md\` and \`v14/job10e/${NEWL}/READTHROUGH.md\`. Rows whose at-bat log, call, spot, label,
group, filter-off call or walk option differs: ${changedRT.length ? changedRT.map((x) => x.o.n).join(', ') : 'None'}.
${changedRT.map(({ o, n, what }) => `
### Row ${o.n}. ${o.title} (${o.count}) — proposed

What differs: ${what.join(', ')}

| | ${OLDL} (job 10g bundle) | ${NEWL} (tag pairs pooled) |
|---|---|---|
| This at-bat's log | ${cell(logTxt(o.at_bat))} | ${cell(logTxt(n.at_bat))} |
| Call | ${cell(callTxt(o.call, o.spot, o.spot_source))} | ${cell(callTxt(n.call, n.spot, n.spot_source))} |
| Label | ${cell(o.label)} | ${cell(n.label)} |
| Group (draw among) | ${o.among} | ${n.among} |
| Filter-off call | ${cell(callTxt(o.off_call, o.off_spot))} (${o.off_among}) | ${cell(callTxt(n.off_call, n.off_spot))} (${n.off_among}) |
| Walk option | ${cell(woTxt(o.walk_option))} | ${cell(woTxt(n.walk_option))} |
`).join('')}`;
const RTP = path.join(ROOT, 'v14', 'READTHROUGH_job10f.md');
let page = fs.readFileSync(RTP, 'utf8');
const mark = "\n## Job 10e's read-through made again by today's engine";
const at = page.indexOf(mark);
if (at >= 0) page = page.slice(0, at);
page = page.replace(/\n*$/, '\n') + '\n' + sec;
fs.writeFileSync(RTP, page);

console.log(checkLine);
console.log(`${body.length} numbers side by side -> v14/job10f/job10e_side_by_side.md`);
console.log(`read-through made again: rows that differ: ${changedRT.length ? changedRT.map((x) => `${x.o.n} [${x.what.join(', ')}] ${x.o.call} -> ${x.n.call}`).join('; ') : 'none'} -> last section of v14/READTHROUGH_job10f.md`);
if (!checkOk) process.exitCode = 1;
