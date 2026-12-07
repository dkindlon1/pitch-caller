// V1.4 job 10d, check 3: job 9b's predictability simulation (copied from v14/job9c), same definitions, for job 7, job 9c and job 10d.
//   At-bat i takes the i-th situation the engine accepts (not already over; Drew's answer) from the 20,000-case test
//   generator (app/engine_v14_test.js randomSituation) with seed 14; count 0-0, an empty at-bat in the log (earlier
//   at-bats stay), a hitter id unique to the at-bat; no coach choices and no shake-off now (Drew's answer).
//   Pitch j is called with seed 14000000 + 100 i + j; its outcome is drawn from the engine's own six chances for the
//   called pitch (explain(...).chances) with mulberry32 seeded by that seed + 7 (first output / 2^32, walked in outcome
//   order). The pitch goes into game_log with aim = the call's intent and spot, its result and the inning.
//   node v14/job10d/predictability.js          -> v14/job10d/predictability.md
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const ENG = require('./engines.js')();
// the test file's own generator, taken verbatim from its text (from its random numbers through randomSituation)
const T = fs.readFileSync(path.join(ROOT, 'app', 'engine_v14_test.js'), 'utf8');
const a = T.indexOf('// ------------------------------------------------------------------ the test\'s own random numbers');
const b = T.indexOf('const cnt = (s) =>');
const GEN = new Function(T.slice(a, b) + '\nreturn { rngFrom, mulberryFirstU, randomSituation, gameOver, OUTC };')();
const OUT = GEN.OUTC;
const FAST = { FB: 1, SI: 1, FC: 1 };
const N_AB = 2000;

const r = GEN.rngFrom(14);
const abs = [];
while (abs.length < N_AB) {
  const { s } = GEN.randomSituation(r);
  if (GEN.gameOver(s)) continue;
  s.count = { balls: 0, strikes: 0 };
  s.hitter.id = 'ab' + abs.length;
  s.shaken_off_now = [];
  abs.push(s);
}
const noCoach = () => ({ pitch_around: false, off_today: [], spot: null });

function runEngine(en) {
  const seqs = [];
  let calls = 0;
  abs.forEach((s0, i) => {
    const s = JSON.parse(JSON.stringify(s0));
    const seq = [];
    for (let j = 0; ; j++) {
      const seed = 14000000 + 100 * i + j;
      const res = en.E.call_v14(s, en.B, seed, noCoach());
      calls++;
      const P = en.E.explain(s, en.B, res.call.pitch, res.call.intent).chances;
      const u = GEN.mulberryFirstU(seed + 7);
      let acc = 0, o = OUT.length - 1;
      for (let k = 0; k < OUT.length; k++) { acc += P[k]; if (u < acc) { o = k; break; } }
      const out = OUT[o];
      seq.push(res.call.kind);
      s.game_log.push({ pitcher_id: s.pitcher.id, hitter_id: s.hitter.id, pitch: res.call.pitch, kind: res.call.kind, result: out,
        source: 'engine', shaken_off: [], aim: { intent: res.call.intent, spot: res.call.spot }, inning: s.inning });
      if (out === 'hbp' || out === 'inplay') break;
      if (out === 'ball') { if (++s.count.balls === 4) break; }
      else if (out === 'called' || out === 'whiff') { if (++s.count.strikes === 3) break; }
      else if (out === 'foul' && s.count.strikes < 2) s.count.strikes++;
      if (j > 60) throw new Error('at-bat did not end');
    }
    seqs.push(seq);
  });
  return { seqs, calls };
}

function measure(seqs) {
  let afterFb = 0, afterFbOff = 0, alt4 = 0, pitches = 0;
  const pair = {}, pair12 = {};
  seqs.forEach((q) => {
    pitches += q.length;
    let alt = false;
    for (let j = 1; j < q.length; j++) {
      if (FAST[q[j - 1]]) { afterFb++; if (!FAST[q[j]]) afterFbOff++; }
      (pair[q[j - 1]] = pair[q[j - 1]] || {})[q[j]] = (pair[q[j - 1]][q[j]] || 0) + 1;
      if (j >= 3) {
        let ok = true;
        for (let k = j - 2; k <= j; k++) if (!!FAST[q[k]] === !!FAST[q[k - 1]]) ok = false;
        if (ok) alt = true;
      }
    }
    if (alt) alt4++;
    if (q.length >= 2) (pair12[q[0]] = pair12[q[0]] || {})[q[1]] = (pair12[q[0]][q[1]] || 0) + 1;
  });
  const guess = (pp) => {
    let num = 0, den = 0;
    Object.values(pp).forEach((row) => { const vals = Object.values(row), n = vals.reduce((x, y) => x + y, 0); num += Math.max(...vals); den += n; });
    return den ? num / den : NaN;               // = sum over first kinds of (weight n_k / N) x (max share within k)
  };
  return { pitches, perAb: pitches / seqs.length, offAfterFb: afterFbOff / afterFb, afterFb, alt4: alt4 / seqs.length, guess: guess(pair), guess12: guess(pair12) };
}

const t0 = Date.now();
const rows = ENG.map((en) => { const x = runEngine(en); return Object.assign({ name: en.name, calls: x.calls }, measure(x.seqs)); });
const pct = (x) => (100 * x).toFixed(1) + '%';
const md = `# Job 10d predictability check: ${N_AB} at-bats per engine, the same at-bats for all three

Generator: \`randomSituation\` from \`app/engine_v14_test.js\` with seed 14 (situations already over skipped), count 0-0,
this at-bat empty in the log, a hitter id unique to the at-bat, no coach choices. Pitch j of at-bat i: seed
14000000 + 100 i + j; outcome from the engine's own six chances for the called pitch, mulberry32 seeded by seed + 7.

| | Job 7 (\`71cc142\`) | Job 9c (\`e661f57d\`) | Job 10d |
|---|---|---|---|
| Pitches (per at-bat) | ${rows.map((x) => `${x.pitches} (${x.perAb.toFixed(2)})`).join(' | ')} |
| Right after a fastball (FB, SI, FC): share off-speed (SL, CB, CH) | ${rows.map((x) => `${pct(x.offAfterFb)} of ${x.afterFb}`).join(' | ')} |
| At-bats with four pitches in a row alternating fastball / off-speed | ${rows.map((x) => pct(x.alt4)).join(' | ')} |
| Guess share: next pitch's kind = the most common kind after that kind (consecutive pitches in an at-bat) | ${rows.map((x) => pct(x.guess)).join(' | ')} |
| Same, at-bat pitch 1 → pitch 2 only | ${rows.map((x) => pct(x.guess12)).join(' | ')} |

Run time ${((Date.now() - t0) / 1000).toFixed(0)} s.
`;
fs.writeFileSync(path.join(__dirname, 'predictability.md'), md);
console.log(md);
