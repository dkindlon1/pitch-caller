// V1.4 job 9b, check 2: tilt check. Job 6's 32 read-through situations, seed 20261205, with job 7's engine (71cc142),
// job 9's (72b937cb) and this job's. Writes v14/job9b/tilt.md.
//   node v14/job9b/tilt.js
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
const stats = res.map((rs, k) => {
  const m = {}; GROUPS.forEach((g) => { m[g] = { n: 0, kind: {}, intent: {} }; });
  let among = 0, narrowed = 0, fin = 0, sta = 0, setupSpot = 0, door = 0;
  rs.forEach((r, i) => {
    const s = cases[i][2], g = CG[`${s.count.balls}-${s.count.strikes}`];
    m[g].n++; m[g].kind[r.call.kind] = (m[g].kind[r.call.kind] || 0) + 1; m[g].intent[r.call.intent] = (m[g].intent[r.call.intent] || 0) + 1;
    const d = r.draw;
    if (d.among && d.among !== 'all') {
      among++;
      if (d.among === 'finishes') fin++; else sta++;
      const NUM = Object.fromEntries((ENG[k].B.setups || []).map((t) => [t.id, t.number]));
      const used = new Set(d.used || []);
      const pool = d.close.filter((c) => d.among === 'finishes' ? c.finishes.some((id) => !used.has(NUM[id])) : c.starts.some((n) => !used.has(n)));
      if (pool.length < d.close.length) narrowed++;
    }
    if (r.call.spot_source === 'setup') setupSpot++;
    if (r.call.spot_source === 'door') door++;
  });
  return { m, among, narrowed, fin, sta, setupSpot, door };
});
const changed = (a, b) => res[a].filter((r, i) => key(r.call) !== key(res[b][i].call)).length;
const pchanged = (a, b) => res[a].filter((r, i) => r.call.pitch !== res[b][i].call.pitch || r.call.intent !== res[b][i].call.intent).length;
const fmt = (m, g) => { const x = m[g]; return KINDS.filter((k) => x.kind[k]).map((k) => `${k} ${x.kind[k]}`).join(', ') + ' / ' + INTENTS.filter((k) => x.intent[k]).map((k) => `${k} ${x.intent[k]}`).join(', '); };
let md = `# Job 9b tilt check: job 6's ${N_JOB6} read-through situations, seed ${SEED}

Engines: job 7 (\`71cc142\`, bundle ${ENG[0].B.hash.slice(0, 8)}), job 9 (\`72b937cb\`, bundle ${ENG[1].B.hash.slice(0, 8)}), job 9b (this job, bundle ${ENG[2].B.hash.slice(0, 8)}).

| | Job 9 vs job 7 | Job 9b vs job 7 | Job 9b vs job 9 |
|---|---|---|---|
| Calls changed (pitch, intent or spot) | ${changed(1, 0)} | ${changed(2, 0)} | ${changed(2, 1)} |
| Pitch or intent changed | ${pchanged(1, 0)} | ${pchanged(2, 0)} | ${pchanged(2, 1)} |

| | Job 7 | Job 9 | Job 9b |
|---|---|---|---|
| Draw made among setup calls (finishes / starts) | — | ${stats[1].among} (${stats[1].fin} / ${stats[1].sta}) | ${stats[2].among} (${stats[2].fin} / ${stats[2].sta}) |
| A setup decided the call (that pool smaller than the close list) | — | ${stats[1].narrowed} | ${stats[2].narrowed} |
| Spot from a setup / from a door | — | ${stats[1].setupSpot} / ${stats[1].door} | ${stats[2].setupSpot} / ${stats[2].door} |

## Pitch kind / intent mix by count group (number of calls)

| Count group | Calls | Job 7 | Job 9 | Job 9b |
|---|---|---|---|---|
${GROUPS.map((g) => `| ${g} | ${stats[0].m[g].n} | ${fmt(stats[0].m, g)} | ${fmt(stats[1].m, g)} | ${fmt(stats[2].m, g)} |`).join('\n')}

## Every situation

| # | Count | Situation | Job 7 | Job 9 (among) | Job 9b (among) |
|---|---|---|---|---|---|
${res[0].map((r, i) => { const s = cases[i][2]; return `| ${i + 1} | ${s.count.balls}-${s.count.strikes} | ${cases[i][0]} | ${key(r.call)} | ${key(res[1][i].call)} (${res[1][i].draw.among}) | ${key(res[2][i].call)} (${res[2][i].draw.among}) |`; }).join('\n')}
`;
fs.writeFileSync(path.join(__dirname, 'tilt.md'), md);
console.log(md.split('## Every')[0]);
