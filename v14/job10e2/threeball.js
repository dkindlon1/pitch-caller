// V1.4 job 10e2 (measuring only): the hard rules at 3-0 and 3-1 under the three versions.
//   node v14/job10e2/threeball.js --engine app/engine_v14.js --bundle app/engine_v14_bundle.json \
//        --parts "$PITCHIQ_DATA/fits/v14/job10e/c2_final/parts"
//   -> v14/job10e2/threeball.md and v14/job10e2/threeball.json   (nothing else is written)
// (a) As v14/job10f/threeball.js:32-44: the test file's own generator (lib.GEN), rngFrom(20261207), one stream;
//     situations that are over are skipped; kept only at their own count 3-0 or 3-1, until 2,000 at each; own seed, no
//     coach choices. Each called under on (a), off (b), startlabel (c): intent strike and spot null on all 12,000 calls.
// (b) Every row of the part files with count 3-0 or 3-1 (all four paths): intent strike and spot null.
// (c) The 42 read-through states (cases10e.build on `on`), rows at 3-0 or 3-1, each called under the three versions with
//     the row's coach choices and seed 20261205: test 1's rule as v14/job10g/compare.js:77-93 writes it holds.
// Three ok / FAIL lines (pass rule 9).
'use strict';
const fs = require('fs');
const path = require('path');
const lib = require('../job10e/lib.js');
const cases10e = require('../job10e/cases10e.js');

const A = {};
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i += 2) {
  if (!argv[i].startsWith('--') || i + 1 >= argv.length) throw new Error('usage: --engine F --bundle F --parts <dir>');
  A[argv[i].slice(2)] = argv[i + 1];
}
['engine', 'bundle', 'parts'].forEach((k) => { if (!A[k]) throw new Error('--' + k + ' is required'); });
const VERS = ['on', 'off', 'startlabel'];
const VNAME = { on: '(a) filter on', off: '(b) filter off', startlabel: '(c) starts only label' };
const EN = {};
VERS.forEach((v) => { EN[v] = lib.loadEngine(A.engine, A.bundle, v); });
const GEN = lib.GEN;
const copy = (x) => JSON.parse(JSON.stringify(x));
const PER = 2000;

// ---------------------------------------------------------------- (a) generated situations (job 10f's settings)
const r = GEN.rngFrom(20261207);
const kept = { '3-0': 0, '3-1': 0 };
const items = [];
let drawn = 0, over = 0, dropped = 0;
while (kept['3-0'] < PER || kept['3-1'] < PER) {
  const { s, seed } = GEN.randomSituation(r);
  drawn++;
  if (GEN.gameOver(s)) { over++; continue; }
  const c = lib.cnt(s);
  if (c !== '3-0' && c !== '3-1') continue;
  if (kept[c] >= PER) { dropped++; continue; }
  kept[c]++;
  items.push({ index: items.length, count: c, s, seed });
}
const kindOf = (s, name) => s.pitcher.arsenal.find((x) => x.name === name).kind;
const violA = [];
const genOut = {};
['3-0', '3-1'].forEach((c) => { genOut[c] = { n: 0 }; VERS.forEach((v) => { if (v !== 'on') genOut[c][v] = { differ: 0, groups: {} }; }); });
let callsA = 0;
items.forEach((it) => {
  const res = {};
  VERS.forEach((v) => {
    res[v] = EN[v].E.call_v14(copy(it.s), EN[v].B, it.seed, lib.noCoach());
    callsA++;
    if (res[v].call.intent !== 'strike' || res[v].call.spot !== null) violA.push(`${v} index ${it.index}: ${JSON.stringify(res[v].call)}`);
  });
  const o = genOut[it.count];
  o.n++;
  VERS.forEach((v) => {
    if (v === 'on') return;
    const a0 = res.on.call, x = res[v].call;
    if (a0.pitch !== x.pitch || a0.intent !== x.intent) {
      o[v].differ++;
      const key = `${kindOf(it.s, a0.pitch)} ${a0.intent} -> ${kindOf(it.s, x.pitch)} ${x.intent}`;
      o[v].groups[key] = (o[v].groups[key] || 0) + 1;
    }
  });
});
const okA = violA.length === 0 && callsA === 6 * PER;

// ---------------------------------------------------------------- (b) every 3-0 / 3-1 row of the games, all four paths
const violB = [];
const gameOut = {};
lib.VARIANT_NAMES.forEach((v) => { gameOut[v] = { '3-0': 0, '3-1': 0 }; });
const files = fs.readdirSync(A.parts).filter((f) => /^part_\d{3}\.jsonl$/.test(f)).sort();
files.forEach((f) => {
  const ls = fs.readFileSync(path.join(A.parts, f), 'utf8').split('\n');
  const col = JSON.parse(ls[0]).columns;
  const ix = (k) => { const i = col.indexOf(k); if (i < 0) throw new Error('column ' + k + ' missing in ' + f); return i; };
  const iC = ix('count'), iI = ix('intent'), iS = ix('spot'), iV = ix('variant');
  for (let i = 1; i < ls.length; i++) {
    if (!ls[i]) continue;
    const row = JSON.parse(ls[i]);
    const c = row[iC];
    if (c !== '3-0' && c !== '3-1') continue;
    gameOut[row[iV]][c]++;
    if (row[iI] !== 'strike' || row[iS] !== null) violB.push(`${f} line ${i + 1}: ${row[iV]} ${c} ${row[iI]} ${row[iS]}`);
  }
});
const nB = Object.values(gameOut).reduce((x, o) => x + o['3-0'] + o['3-1'], 0);
const okB = violB.length === 0 && files.length === 108 && nB > 0;

// ---------------------------------------------------------------- (c) the read-through rows at 3-0 / 3-1
// test 1's hard rule, coach choices included, copied from v14/job10g/compare.js:77-93
const CHASE = ['chase_up', 'chase_down', 'chase_away'];
const ZONE_SPOTS = ['up', 'down', 'in', 'away', 'up_in', 'up_away', 'down_in', 'down_away'];
function test1Rule(s, coach, res) {
  const c = `${s.count.balls}-${s.count.strikes}`;
  const paOn = coach.pitch_around && !s.bases.first;
  const it = res.call.intent;
  if (!paOn) {
    if (CHASE.includes(it)) return `chase intent ${it} at ${c}`;
    if (it !== 'strike') return `intent ${it} at ${c}`;
    if (coach.spot && ZONE_SPOTS.includes(coach.spot)) { if (res.call.spot !== coach.spot) return `coach spot not kept at ${c}`; }
    else if (res.call.spot !== null) return `spot ${res.call.spot} at ${c} without a coach spot`;
  } else if (!coach.spot || CHASE.includes(coach.spot)) {
    if (!CHASE.includes(it)) return `pitch-around on, first open, intent ${it}`;
  }
  return null;
}
const THREE = (s) => s.count.balls === 3 && s.count.strikes <= 1;
const rows = cases10e.build(EN.on);
const rtOut = [];
const violC = [];
rows.forEach((row) => {
  if (!THREE(row.s)) return;
  const calls = {};
  VERS.forEach((v) => {
    const res = EN[v].E.call_v14(copy(row.s), EN[v].B, cases10e.SEED, copy(row.coach));
    const bad = test1Rule(row.s, row.coach, res);
    if (bad) violC.push(`row ${row.n} ${v}: ${bad}`);
    calls[v] = { call: `${res.call.pitch} ${res.call.intent}`, spot: res.call.spot, among: res.draw.among, rule: bad || 'holds' };
  });
  rtOut.push({ n: row.n, title: row.title, count: lib.cnt(row.s), coach: row.coach, calls });
});
const okC = violC.length === 0 && rtOut.length > 0;

// ---------------------------------------------------------------- writing
const lineA = `${okA ? 'ok' : 'FAIL'} (a) generated situations: intent strike and spot null on ${callsA} calls (2,000 at 3-0 and 2,000 at 3-1, three versions)${violA.length ? ': ' + violA.slice(0, 5).join('; ') : ''}`;
const lineB = `${okB ? 'ok' : 'FAIL'} (b) the games: intent strike and spot null on every 3-0 / 3-1 call of the ${files.length} part files, four paths (${nB} calls)${violB.length ? ': ' + violB.slice(0, 5).join('; ') : ''}`;
const lineC = `${okC ? 'ok' : 'FAIL'} (c) the read-through rows at 3-0 / 3-1 (${rtOut.map((x) => x.n).join(', ')}): test 1's rule holds under the three versions${violC.length ? ': ' + violC.join('; ') : ''}`;
const J = { engine: A.engine, code_version: EN.on.E.CODE_VERSION, bundle_hash: EN.on.B.hash, generator_seed: 20261207, per_count: PER,
  situations_drawn: drawn, game_over_skipped: over, kept_beyond_2000_dropped: dropped,
  checks: { a: okA, b: okB, c: okC }, generated: genOut, games: gameOut, readthrough: rtOut, violations: { a: violA, b: violB, c: violC } };
fs.writeFileSync(path.join(__dirname, 'threeball.json'), JSON.stringify(J, null, 1) + '\n');
const grp = (c, v) => Object.entries(genOut[c][v].groups).sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1)).map(([k, n]) => `${k}: ${n}`).join('; ') || 'none';
const md = `# V1.4 job 10e2: the hard rules at 3-0 and 3-1 under the three versions

${lib.headerLine(lib.runHeader({ engine: A.engine, bundle: A.bundle }))}

Reported, not judged. (a) filter on, (b) filter off, (c) starts only label. Checks (pass rule 9):

- ${lineA}
- ${lineB}
- ${lineC}

## (a) Generated situations (job 10f's settings: the test file's generator, seed 20261207, 2,000 at each count, own seed, no coach choices)

${drawn.toLocaleString('en-US')} situations drawn, ${over.toLocaleString('en-US')} skipped (game over), ${dropped.toLocaleString('en-US')} dropped (beyond 2,000 for their count).

| Count | Situations | (b) calls that differ from (a) (pitch or intent) | (c) calls that differ from (a) |
|---|---|---|---|
${['3-0', '3-1'].map((c) => `| ${c} | ${genOut[c].n} | ${genOut[c].off.differ} | ${genOut[c].startlabel.differ} |`).join('\n')}

By (a) call -> other call (app kind and intent):

| Count | Version | Changes |
|---|---|---|
${['3-0', '3-1'].map((c) => ['off', 'startlabel'].map((v) => `| ${c} | ${VNAME[v]} | ${grp(c, v)} |`).join('\n')).join('\n')}

## (b) The games: 3-0 / 3-1 calls per path

| Path | 3-0 | 3-1 |
|---|---|---|
${lib.VARIANT_NAMES.map((v) => `| \`${v}\`${v === 'none' ? ' (reference)' : ''} | ${gameOut[v]['3-0']} | ${gameOut[v]['3-1']} |`).join('\n')}

## (c) The read-through rows at 3-0 / 3-1 (row's coach choices, seed 20261205)

| # | Situation | Count | Coach | ${VERS.map((v) => VNAME[v]).join(' | ')} |
|---|---|---|---|---|---|---|
${rtOut.map((x) => `| ${x.n} | ${x.title} | ${x.count} | pitch-around ${x.coach.pitch_around}; spot ${x.coach.spot || 'none'} | ${VERS.map((v) => `${x.calls[v].call}${x.calls[v].spot ? ', spot ' + x.calls[v].spot : ', no spot'} (${x.calls[v].among}; rule ${x.calls[v].rule})`).join(' | ')} |`).join('\n')}
`;
fs.writeFileSync(path.join(__dirname, 'threeball.md'), md);
console.log(lineA);
console.log(lineB);
console.log(lineC);
['3-0', '3-1'].forEach((c) => console.log(`${c}: ${genOut[c].n} generated; differ from (a): (b) ${genOut[c].off.differ}, (c) ${genOut[c].startlabel.differ}`));
console.log('-> v14/job10e2/threeball.md, v14/job10e2/threeball.json');
if (!(okA && okB && okC)) process.exitCode = 1;
