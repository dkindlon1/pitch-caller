// V1.4 job 10e2 (measuring only): pass rule 6, the reproduction check. Writes nothing (tee its output to repro.txt).
//   node v14/job10e2/repro.js --new v14/job10e2 --old v14/job10e/rev18_job10f
// summary.json: every leaf path present in the old file, except the top-level label and run, has the same value in the
// new file. atbats.md: the five rows' on, off and none cells are the same. readthrough.json: every field of each old row
// has the same value in the new row with the same number. Prints ok, or FAIL with the first differing path.
'use strict';
const fs = require('fs');
const path = require('path');

const A = {};
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i += 2) {
  if (!argv[i].startsWith('--') || i + 1 >= argv.length) throw new Error('usage: --new <dir> --old <dir>');
  A[argv[i].slice(2)] = argv[i + 1];
}
['new', 'old'].forEach((k) => { if (!A[k]) throw new Error('--' + k + ' is required'); });
const readJ = (d, f) => JSON.parse(fs.readFileSync(path.join(d, f), 'utf8'));

// the first leaf path of `o` whose value differs in `n` (null when none); counts the leaves compared
function firstDiff(o, n, p, skipTop, cnt) {
  if (o !== null && typeof o === 'object') {
    if (n === null || typeof n !== 'object' || Array.isArray(o) !== Array.isArray(n)) return p || '(top)';
    const keys = Array.isArray(o) ? o.map((_, i) => i) : Object.keys(o);
    if (Array.isArray(o) && o.length !== n.length) return `${p}.length (${o.length} against ${n.length})`;
    for (const k of keys) {
      if (!p && skipTop.includes(k)) continue;
      if (!Array.isArray(o) && !Object.prototype.hasOwnProperty.call(n, k)) return `${p ? p + '.' : ''}${k} (missing in the new file)`;
      const d = firstDiff(o[k], n[k], `${p ? p + '.' : ''}${k}`, skipTop, cnt);
      if (d) return d;
    }
    return null;
  }
  cnt.n++;
  return Object.is(o, n) || o === n ? null : `${p} (${JSON.stringify(o)} against ${JSON.stringify(n)})`;
}

let ok = true;
// 1. summary.json
const c1 = { n: 0 };
const d1 = firstDiff(readJ(A.old, 'summary.json'), readJ(A.new, 'summary.json'), '', ['label', 'run'], c1);
console.log(`summary.json: ${d1 ? 'FAIL first differing path ' + d1 : 'ok'} (${c1.n} values of the old file compared; label and run left out)`);
if (d1) ok = false;
// 2. atbats.md: the five rows, cells 1-3 (on, off, none)
const rowsOf = (d) => fs.readFileSync(path.join(d, 'atbats.md'), 'utf8').split('\n')
  .filter((l) => /^\| (Pitches|Right after|At-bats with|Guess share|Same, at-bat)/.test(l)).map((l) => l.split('|').map((x) => x.trim()));
const ro = rowsOf(A.old), rn = rowsOf(A.new);
let d2 = null;
if (ro.length !== 5 || rn.length !== 5) d2 = `row count ${ro.length} / ${rn.length}`;
else ro.forEach((r, i) => { [2, 3, 4].forEach((k, j) => { if (!d2 && (r[1] !== rn[i][1] || r[k] !== rn[i][k])) d2 = `row "${r[1]}", ${['on', 'off', 'none'][j]}: ${r[k]} against ${rn[i][k]}`; }); });
console.log(`atbats.md: ${d2 ? 'FAIL ' + d2 : 'ok'} (5 rows x on, off, none)`);
if (d2) ok = false;
// 3. readthrough.json
const to = readJ(A.old, 'readthrough.json'), tn = readJ(A.new, 'readthrough.json');
const c3 = { n: 0 };
let d3 = null;
if (to.length !== 42 || tn.length !== 42) d3 = `row count ${to.length} / ${tn.length}`;
else to.forEach((r, i) => { if (!d3) d3 = firstDiff(r, tn[i], `row ${r.n}`, [], c3); });
console.log(`readthrough.json: ${d3 ? 'FAIL first differing path ' + d3 : 'ok'} (42 rows, ${c3.n} values of the old rows compared)`);
if (d3) ok = false;
console.log(ok ? 'ok' : 'FAIL');
if (!ok) process.exitCode = 1;
