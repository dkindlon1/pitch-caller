// V1.4 job 10d: pass rule 7. The rows job 10e listed must show these calls and label sentences in
// v14/job10d/readthrough.json (the expected values are copied from the job's prompt, written before anything was run).
//   node v14/job10d/check_rule7.js
'use strict';
const fs = require('fs');
const path = require('path');
const rows = JSON.parse(fs.readFileSync(path.join(__dirname, 'readthrough.json'), 'utf8'));
const S3 = 'Good setup pitch: sets up the changeup next.';
const WANT = [
  [[1, 11, 18, 29, 37], 'Fastball strike', null, null, S3],
  [[17, 30], 'Fastball strike', null, null, "Good setup pitch: sets up the changeup next (he's seen this one)."],
  [[26], 'Fastball strike', 'down_away', 'coach', S3],
  [[27], 'Fastball chase_up', undefined, undefined, 'Good setup pitch: fastball up sets up the off-speed pitch low.'],
  [[15], 'Fastball strike', null, null, 'Follows the first-pitch breaking ball he took for a strike.'],
  [[38], 'Fastball strike', null, null, 'Finishes the setup: two off-speed pitches, now the fastball.'],
  [[28], 'Slider chase_down', undefined, undefined, 'Back to the pitch he missed earlier.'],
  [[41], 'Sinker strike', 'in', 'door', 'Front door sinker: starts at his hip, comes back over the inside corner.'],
  [[42], 'Slider strike', 'away', 'door', 'Back door: starts off the outside edge, comes back over the outside corner.'],
];
let bad = 0;
console.log('| Row | Call | Spot | Label | Check |');
console.log('|---|---|---|---|---|');
WANT.forEach(([ns, call, spot, source, label]) => ns.forEach((n) => {
  const r = rows[n - 1];
  if (r.n !== n) throw new Error('row ' + n + ' not found');
  // undefined = the prompt's table names no spot for this row (a chase call: the intent is the spot)
  const ok = r.call === call && (spot === undefined || (r.spot === spot && r.spot_source === source)) && r.label === label;
  if (!ok) bad++;
  console.log(`| ${n} | ${r.call} | ${r.spot === null ? 'no spot' : `${r.spot} (${r.spot_source})`} | ${r.label} | ${ok ? 'as expected' : `NOT as expected: wanted ${call}, ${spot === undefined ? 'any spot' : spot === null ? 'no spot' : `${spot} (${source})`}, "${label}"`} |`);
}));
console.log(bad ? `PASS RULE 7 FAILS on ${bad} rows` : 'pass rule 7: all 14 rows show the expected call and the one expected label sentence');
process.exitCode = bad ? 1 : 0;
