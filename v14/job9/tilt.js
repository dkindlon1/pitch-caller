// V1.4 job 9, Part 5.2: tilt check. The job 6 read-through situations, same seed, with job 7's engine and bundle (commit
// 71cc142, taken from git) and with this job's. Writes v14/job9/tilt.md.
//   node v14/job9/tilt.js
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
const { cases, N_JOB6, SEED } = require('./cases.js');
const OLD = '71cc142';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'job9-tilt-'));
const show = (f) => execFileSync('git', ['show', `${OLD}:${f}`], { cwd: ROOT, maxBuffer: 1 << 28 }).toString('utf8');
fs.writeFileSync(path.join(tmp, 'engine_v14.js'), show('app/engine_v14.js'));
const E0 = require(path.join(tmp, 'engine_v14.js'));
const B0 = E0.load_bundle(show('app/engine_v14_bundle.json'));
const E1 = require(path.join(ROOT, 'app', 'engine_v14.js'));
const B1 = E1.load_bundle(fs.readFileSync(path.join(ROOT, 'app', 'engine_v14_bundle.json'), 'utf8'));
const GROUPS = ['first', 'ahead', 'even', 'behind', 'two_strikes'];
const KINDS = ['FB', 'SI', 'FC', 'SL', 'CB', 'CH'];
const INTENTS = ['strike', 'chase_up', 'chase_down', 'chase_away'];
const mix = () => { const m = {}; GROUPS.forEach((g) => { m[g] = { n: 0, kind: {}, intent: {} }; }); return m; };
const before = mix(), after = mix();
const rows = [];
let changed = 0, decidedF = 0, decidedS = 0, doorSpots = 0, setupSpots = 0, narrowed = 0;
for (let i = 0; i < N_JOB6; i++) {
  const [title, , s, coach] = cases[i];
  const r0 = E0.call_v14(JSON.parse(JSON.stringify(s)), B0, SEED, coach);
  const r1 = E1.call_v14(JSON.parse(JSON.stringify(s)), B1, SEED, coach);
  const g = B1.count_groups[`${s.count.balls}-${s.count.strikes}`];
  for (const [m, r] of [[before, r0], [after, r1]]) {
    m[g].n++;
    m[g].kind[r.call.kind] = (m[g].kind[r.call.kind] || 0) + 1;
    m[g].intent[r.call.intent] = (m[g].intent[r.call.intent] || 0) + 1;
  }
  const k0 = `${r0.call.pitch} ${r0.call.intent}${r0.call.spot ? ' ' + r0.call.spot : ''}`;
  const k1 = `${r1.call.pitch} ${r1.call.intent}${r1.call.spot ? ' ' + r1.call.spot : ''}`;
  const pool = r1.draw.among === 'finishes' ? r1.draw.close.filter((c) => c.finishes.length) : (r1.draw.among === 'starts' ? r1.draw.close.filter((c) => c.starts.length) : r1.draw.close);
  if (r1.draw.among === 'finishes') decidedF++;
  if (r1.draw.among === 'starts') decidedS++;
  if (pool.length < r1.draw.close.length) narrowed++;
  if (r1.call.spot_source === 'door') doorSpots++;
  if (r1.call.spot_source === 'setup') setupSpots++;
  const pitchChanged = r0.call.pitch !== r1.call.pitch || r0.call.intent !== r1.call.intent;
  if (k0 !== k1) changed++;
  rows.push({ n: i + 1, title, k0, k1, src0: r0.call.spot_source, src1: r1.call.spot_source, among: r1.draw.among, pitchChanged,
    close0: r0.draw.close.length, close1: r1.draw.close.length, pool: pool.length });
}
const fmt = (m, g) => {
  const x = m[g];
  if (!x.n) return '—';
  return KINDS.filter((k) => x.kind[k]).map((k) => `${k} ${x.kind[k]}`).join(', ') + ' / ' + INTENTS.filter((k) => x.intent[k]).map((k) => `${k} ${x.intent[k]}`).join(', ');
};
let md = `# Job 9 tilt check: job 6 read-through situations, job 7 engine (${OLD}, bundle ${B0.hash.slice(0, 8)}) vs job 9 (bundle ${B1.hash.slice(0, 8)}), seed ${SEED}

- Situations: ${N_JOB6}.
- Calls that changed (pitch, intent or spot): **${changed}**. Pitch or intent changed: **${rows.filter((r) => r.pitchChanged).length}**.
- A setup decided the call (the draw was made among setup calls and that pool was smaller than the close list): **${narrowed}**. The draw was made among setup calls in ${decidedF + decidedS} (finishes ${decidedF}, starts ${decidedS}); in the other ${decidedF + decidedS - narrowed} every close call was a setup call, so nothing was excluded.
- Spot from a door: ${doorSpots}. Spot from a setup start: ${setupSpots}.
- In these situations the game log holds earlier hitters' pitches only, so no setup can finish; only starts and doors act.

## Pitch kind / intent mix by count group (number of calls)

| Count group | Calls | Job 7 | Job 9 |
|---|---|---|---|
${GROUPS.map((g) => `| ${g} | ${before[g].n} | ${fmt(before, g)} | ${fmt(after, g)} |`).join('\n')}

## Every situation

| # | Situation | Job 7 call (spot source) | Job 9 call (spot source) | Job 9 draw among | Close list | Pool |
|---|---|---|---|---|---|---|
${rows.map((r) => `| ${r.n} | ${r.title} | ${r.k0} (${r.src0 || '—'}) | ${r.k1} (${r.src1 || '—'}) | ${r.among} | ${r.close1} | ${r.pool} |`).join('\n')}
`;
fs.writeFileSync(path.join(__dirname, 'tilt.md'), md);
console.log(md.split('## Every')[0]);
