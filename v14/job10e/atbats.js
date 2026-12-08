// V1.4 job 10e (measuring only): the earlier at-bat check (v14/job9c/predictability.js) with nothing changed except the
// list of engines: the three variants of step 2 (on, off, none) instead of three commits. Same 2,000 at-bats, same
// seeds, same five lines.
//   At-bat i takes the i-th situation the engine accepts (not already over) from the 20,000-case test generator
//   (app/engine_v14_test.js randomSituation) with seed 14; count 0-0, an empty at-bat in the log (earlier at-bats stay),
//   a hitter id unique to the at-bat; no coach choices and no shake-off now.
//   Pitch j is called with seed 14000000 + 100 i + j; its outcome is drawn from the engine's own six chances for the
//   called pitch (explain(...).chances) with mulberry32 seeded by that seed + 7.
//   node v14/job10e/atbats.js --engine app/engine_v14.js --bundle app/engine_v14_bundle.json --label <label>
//   -> v14/job10e/<label>/atbats.md
'use strict';
const fs = require('fs');
const path = require('path');
const lib = require('./lib.js');
const a = lib.args();
const ENG = lib.VARIANT_NAMES.map((v) => lib.loadEngine(a.engine, a.bundle, v));
const GEN = lib.GEN;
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

const rows = ENG.map((en) => { const x = runEngine(en); return Object.assign({ name: en.name, calls: x.calls }, measure(x.seqs)); });
const pct = (x) => (100 * x).toFixed(1) + '%';
const md = `# Job 10e at-bat check (label \`${a.label}\`): ${N_AB} at-bats per variant, the same at-bats for all four

${lib.headerLine(lib.runHeader(a))}

Job 9c's check (\`v14/job9c/predictability.js\`) with only the list of engines changed. Engine file \`${a.engine}\`
(${ENG[0].E.CODE_VERSION}), bundle \`${ENG[0].B.hash.slice(0, 12)}…\`. Generator: \`randomSituation\` from
\`app/engine_v14_test.js\` with seed 14 (situations already over skipped), count 0-0, this at-bat empty in the log, a
hitter id unique to the at-bat, no coach choices. Pitch j of at-bat i: seed 14000000 + 100 i + j; outcome from the
engine's own six chances for the called pitch, mulberry32 seeded by seed + 7. Each at-bat has a different random
pitcher. Nothing here is judged.

| | \`on\` (the engine as it is) | \`off\` (setups do not narrow the draw) | \`none\` (nothing narrows; reference) | \`startlabel\` ("starts only label": finishing a setup and the missed pitch narrow the draw; starting a setup only labels) |
|---|---|---|---|---|
| Pitches (per at-bat) | ${rows.map((x) => `${x.pitches} (${x.perAb.toFixed(2)})`).join(' | ')} |
| Right after a fastball (FB, SI, FC): share off-speed (SL, CB, CH) | ${rows.map((x) => `${pct(x.offAfterFb)} of ${x.afterFb}`).join(' | ')} |
| At-bats with four pitches in a row alternating fastball / off-speed | ${rows.map((x) => pct(x.alt4)).join(' | ')} |
| Guess share: next pitch's kind = the most common kind after that kind (consecutive pitches in an at-bat) | ${rows.map((x) => pct(x.guess)).join(' | ')} |
| Same, at-bat pitch 1 → pitch 2 only | ${rows.map((x) => pct(x.guess12)).join(' | ')} |

Job 9c's own column (\`v14/job9c/predictability.md\`): 7416 (3.71); 20.7% of 2758; 2.9%; 70.4%; 66.4%.
`;
fs.mkdirSync(lib.labelDir(a.label, a), { recursive: true });
fs.writeFileSync(path.join(lib.labelDir(a.label, a), 'atbats.md'), md);
console.log(md);
