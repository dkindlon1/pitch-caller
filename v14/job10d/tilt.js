// V1.4 job 10d, check 2: tilt check. Job 6's 32 read-through situations, seed 20261205, with job 7's engine (71cc142),
// job 9c's (e661f57d) and this job's. Writes v14/job10d/tilt.md.
//   node v14/job10d/tilt.js
'use strict';
const fs = require('fs');
const path = require('path');
const { cases, N_JOB6, SEED } = require('../job9/cases.js');
const ENG = require('./engines.js')();
const GROUPS = ['first', 'ahead', 'even', 'behind', 'two_strikes'];
const KINDS = ['FB', 'SI', 'FC', 'SL', 'CB', 'CH'];
const INTENTS = ['strike', 'chase_up', 'chase_down', 'chase_away'];
const CG = ENG[2].B.count_groups;
const key = (c) => `${c.pitch} ${c.intent}${c.spot ? ' ' + c.spot : ''}`;
const res = ENG.map((en) => cases.slice(0, N_JOB6).map(([, , s, coach]) => en.E.call_v14(JSON.parse(JSON.stringify(s)), en.B, SEED, coach)));
const poolOf = (d, B) => {
  const NUM = Object.fromEntries((B.setups || []).map((t) => [t.id, t.number]));
  const used = new Set(d.used || []);
  if (d.among === 'finishes') return d.close.filter((c) => c.finishes.some((id) => !used.has(NUM[id])));
  if (d.among === 'missed') return d.close.filter((c) => c.missed);
  if (d.among === 'starts') return d.close.filter((c) => c.starts.some((n) => !used.has(n)));
  return d.close;
};
const group = (r, B) => { const d = r.draw; if (!d.among || d.among === 'all') return 'all'; return d.among + (poolOf(d, B).length < d.close.length ? '' : ' (no one left out)'); };
const stats = res.map((rs, k) => {
  const m = {}; GROUPS.forEach((g) => { m[g] = { n: 0, kind: {}, intent: {} }; });
  const dec = {}, src = {};
  rs.forEach((r, i) => {
    const s = cases[i][2], g = CG[`${s.count.balls}-${s.count.strikes}`];
    m[g].n++; m[g].kind[r.call.kind] = (m[g].kind[r.call.kind] || 0) + 1; m[g].intent[r.call.intent] = (m[g].intent[r.call.intent] || 0) + 1;
    const d = r.draw;
    if (d.among && d.among !== 'all' && poolOf(d, ENG[k].B).length < d.close.length) dec[d.among] = (dec[d.among] || 0) + 1;
    const ss = r.call.spot_source || 'none';
    src[ss] = (src[ss] || 0) + 1;
  });
  return { m, dec, src };
});
const changed = (a, b) => res[a].filter((r, i) => key(r.call) !== key(res[b][i].call)).length;
const pchanged = (a, b) => res[a].filter((r, i) => r.call.pitch !== res[b][i].call.pitch || r.call.intent !== res[b][i].call.intent).length;
const fmt = (m, g) => { const x = m[g]; return KINDS.filter((k) => x.kind[k]).map((k) => `${k} ${x.kind[k]}`).join(', ') + ' / ' + INTENTS.filter((k) => x.intent[k]).map((k) => `${k} ${x.intent[k]}`).join(', '); };
const obj = (o) => Object.keys(o).length ? Object.entries(o).map(([k, v]) => `${k} ${v}`).join(', ') : '—';
let md = `# Job 10d tilt check: job 6's ${N_JOB6} read-through situations, seed ${SEED}

Engines: job 7 (\`71cc142\`, bundle ${ENG[0].B.hash.slice(0, 8)}), job 9c (\`e661f57d\`, bundle ${ENG[1].B.hash.slice(0, 8)}), job 10d (this job, bundle ${ENG[2].B.hash.slice(0, 8)}).

| | Job 9c vs job 7 | Job 10d vs job 7 | Job 10d vs job 9c |
|---|---|---|---|
| Calls changed (pitch, intent or spot) | ${changed(1, 0)} | ${changed(2, 0)} | ${changed(2, 1)} |
| Pitch or intent changed | ${pchanged(1, 0)} | ${pchanged(2, 0)} | ${pchanged(2, 1)} |

| | Job 7 | Job 9c | Job 10d |
|---|---|---|---|
| Group that decided the call (its pool smaller than the close list) | — | ${obj(stats[1].dec)} | ${obj(stats[2].dec)} |
| Spot sources | ${obj(stats[0].src)} | ${obj(stats[1].src)} | ${obj(stats[2].src)} |

## Pitch kind / intent mix by count group (number of calls)

| Count group | Calls | Job 7 | Job 9c | Job 10d |
|---|---|---|---|---|
${GROUPS.map((g) => `| ${g} | ${stats[0].m[g].n} | ${fmt(stats[0].m, g)} | ${fmt(stats[1].m, g)} | ${fmt(stats[2].m, g)} |`).join('\n')}

## Every situation (call; spot source; the group the draw was made among)

| # | Count | Situation | Job 7 | Job 9c | Job 10d |
|---|---|---|---|---|---|
${res[0].map((r, i) => { const s = cases[i][2]; const f = (x, k) => `${key(x.call)} (${x.call.spot_source || '—'}; ${group(x, ENG[k].B)})`; return `| ${i + 1} | ${s.count.balls}-${s.count.strikes} | ${cases[i][0]} | ${key(r.call)} (${r.call.spot_source || '—'}) | ${f(res[1][i], 1)} | ${f(res[2][i], 2)} |`; }).join('\n')}
`;
fs.writeFileSync(path.join(__dirname, 'tilt.md'), md);
console.log(md);
