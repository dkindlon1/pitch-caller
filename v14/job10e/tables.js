// V1.4 job 10e (measuring only): the measures, from the per-pitch part files of games.js.
//   node v14/job10e/tables.js --engine app/engine_v14.js --bundle app/engine_v14_bundle.json --label <label>
//   -> v14/job10e/<label>/tables.md and summary.json (or the folder given by --outdir, job 10e2)
// Nothing is judged here: every number is shown, none is compared with a bar.
'use strict';
const fs = require('fs');
const path = require('path');
const lib = require('./lib.js');
const { taskInfo, partName, N_TASKS } = require('./games.js');
const a = lib.args();
const PARTS = a.parts ? a.parts : path.join(lib.dataDir(a.label), 'parts');
const OUTDIR = lib.labelDir(a.label, a);
const WORLDS = ['P', 'R'], VARS = lib.VARIANT_NAMES;
const KINDS = ['FB', 'SI', 'FC', 'SL', 'CB', 'CH'];
const COUNTS = ['0-0', '0-1', '0-2', '1-0', '1-1', '1-2', '2-0', '2-1', '2-2', '3-0', '3-1', '3-2'];
const GROUPS = ['finishes', 'missed', 'starts'];
const DGROUPS = ['finishes', 'missed', 'starts', 'not narrowed'];
const KEYS = [['nothing', () => ''], ['the count', (p) => p.count], ['the last pitch', (p) => p.prev],
  ['the count and the last pitch', (p) => p.count + '|' + p.prev]];
const PITCHERS = lib.pitchers();
const nd = () => ({ num: 0, den: 0 });
const add = (o, k, n) => { o[k] = (o[k] || 0) + (n === undefined ? 1 : n); };
const PAIRED = VARS.filter((v) => v !== 'on');                            // off, none, startlabel (job 10e2)
const FIN3 = ['open', 'used', 'all'], AFTER = ['whiff', 'foul', 'both'];
const INTW = { strike: 'strike', chase_up: 'chase up', chase_down: 'chase down', chase_away: 'chase away' };
// job 10e2, section G: fastball then changeup (setup 3), right after a fastball-kind whiff or foul
function newG() {
  const g = { n: 0, fin: {}, fin_prev: {}, after: {}, after_fin: {}, g5: {}, g6: {}, offcheck: { n: 0, same: 0 } };
  FIN3.forEach((x) => { g.fin[x] = 0; g.fin_prev[x] = { whiff: 0, foul: 0, other: 0 }; });
  AFTER.forEach((y) => {
    g.after[y] = 0; g.after_fin[y] = {}; g.g5[y] = {}; g.g6[y] = {};
    FIN3.forEach((x) => { g.after_fin[y][x] = 0; g.g5[y][x] = { call: {}, pick: {} }; });
  });
  return g;
}

// ---------------------------------------------------------------- accumulators, one per world and variant
function newCol() {
  const c = { scout: {}, learner: { all: nd(), left_out: 0, tt: { 1: nd(), 2: nd(), 3: nd() }, half: [nd(), nd()] }, seqs: [],
    by_pitcher: {}, pool: { n: 0, close_n: 0, pool_n: 0, one_call: 0, one_kind: 0, close_one_kind: 0, max_call: 0, max_kind: 0, sumsq: 0,
      narrowed: {}, made_sure: {} }, by_count: {}, c32: { n: 0, one_call: 0, one_kind: 0, close_one_kind: 0, max_kind: 0, scout_num: 0, kinds: {} },
    gen: { pitches: 0, at_bats: 0, games: 0, fast: 0, kinds: {}, decided_calls: 0, at_bats_first_decided: 0 }, g: newG() };
  KEYS.forEach(([k]) => { c.scout[k] = { all: nd(), tt: { 1: nd(), 2: nd(), 3: nd() }, half: [nd(), nd()], first: nd(), later: nd() }; });
  COUNTS.forEach((k) => { c.by_count[k] = { n: 0, one_kind: 0, scout_num: 0 }; });
  return c;
}
function newPair() {
  const p = { n: 0, diff_call: 0, diff_kind: 0, by_group: {}, on_kinds: {}, other_kinds: {} };
  DGROUPS.forEach((g) => { p.by_group[g] = { n: 0, diff_call: 0, diff_kind: 0 }; });
  return p;
}
const COL = {}, PAIR = {};
WORLDS.forEach((w) => { COL[w] = {}; PAIR[w] = {}; PAIRED.forEach((v) => { PAIR[w][v] = newPair(); }); VARS.forEach((v) => { COL[w][v] = newCol(); }); });
const SKIPPED = {};
const RUNS = {};                                                          // the run header of each part file (job 10f)

// the most common kind of a group of counts; a tie goes to the kind that comes first in the arsenal
function best(counts, order) {
  let b = null, n = -1;
  order.forEach((k) => { const x = counts[k] || 0; if (x > n) { n = x; b = k; } });
  return n > 0 ? b : null;
}
function scoutTable(pitches, keyFn) {
  const t = {};
  pitches.forEach((p) => { const k = keyFn(p); add(t[k] || (t[k] = {}), p.kind); });
  return t;
}

// ---------------------------------------------------------------- one pitcher in one world and variant
function measurePitcher(w, v, pid, pitches, order) {
  const c = COL[w][v];
  const bp = c.by_pitcher[pid] = { scout: nd(), learner: nd(), n32: 0, one_kind32: 0, kinds32: {} };
  // A. the scout's table, four keys; the table is built from all his pitches in this world and variant
  KEYS.forEach(([name, keyFn]) => {
    const sc = c.scout[name];
    const t = scoutTable(pitches, keyFn);
    const guess = {};
    Object.keys(t).forEach((k) => { guess[k] = best(t[k], order); });
    pitches.forEach((p) => {
      const right = guess[keyFn(p)] === p.kind ? 1 : 0;
      sc.all.num += right; sc.all.den++;
      sc.tt[p.tt].num += right; sc.tt[p.tt].den++;
      // F. the same guess, scored apart for the first pitch of an at-bat and for pitch 2 onward
      const part = p.ab_pitch === 1 ? sc.first : sc.later;
      part.num += right; part.den++;
      if (name === 'the count and the last pitch') { bp.scout.num += right; bp.scout.den++; }
      if (name === 'the count') c.by_count[p.count].scout_num += right;
    });
    // the two halves of the games: the table is rebuilt from that half's games only
    [0, 1].forEach((h) => {
      const hp = pitches.filter((p) => p.game % 2 === h);
      const th = scoutTable(hp, keyFn);
      hp.forEach((p) => { sc.half[h].num += best(th[keyFn(p)], order) === p.kind ? 1 : 0; sc.half[h].den++; });
    });
  });
  // A. the in-game learner; games are the runs of rows with the same unit and game
  let cur = null, byCL = null, byC = null, all = null, seq = null, n = 0;
  const kindOf = {};
  PITCHERS[pid - 1].pitcher.arsenal.forEach((x) => { kindOf[x.name] = x.kind; });
  let last = null;
  pitches.forEach((p) => {
    const gid = p.unit + '|' + p.game;
    if (gid !== cur) { cur = gid; byCL = {}; byC = {}; all = {}; n = 0; c.gen.games++; }
    if (n === 0) c.learner.left_out++;
    else {
      const g = best(byCL[p.count + '|' + p.prev] || {}, order) || best(byC[p.count] || {}, order) || best(all, order);
      const right = g === p.kind ? 1 : 0;
      const L = c.learner;
      L.all.num += right; L.all.den++; L.tt[p.tt].num += right; L.tt[p.tt].den++; L.half[p.game % 2].num += right; L.half[p.game % 2].den++;
      bp.learner.num += right; bp.learner.den++;
    }
    add(byCL[p.count + '|' + p.prev] || (byCL[p.count + '|' + p.prev] = {}), p.kind);
    add(byC[p.count] || (byC[p.count] = {}), p.kind);
    add(all, p.kind);
    n++;
    // the at-bat's sequence of kinds, for the earlier check's measure()
    if (p.ab_pitch === 1) { seq = []; c.seqs.push(seq); c.gen.at_bats++; if (p.decided) c.gen.at_bats_first_decided++; }
    seq.push(p.kind);
    // B. pool concentration
    const P = c.pool;
    P.n++; P.close_n += p.close_n; P.pool_n += p.pool_n; P.max_call += p.max_call; P.max_kind += p.max_kind; P.sumsq += p.sumsq;
    if (p.pool_n === 1) P.one_call++;
    if (p.pool_kinds === 1) P.one_kind++;
    if (p.close_kinds === 1) P.close_one_kind++;
    if (p.narrowed) add(P.narrowed, p.among);
    if (p.close_kinds >= 2 && p.pool_kinds === 1) add(P.made_sure, p.among);
    const bc = c.by_count[p.count];
    bc.n++; if (p.pool_kinds === 1) bc.one_kind++;
    // C. 3-2
    if (p.count === '3-2') {
      const x = c.c32;
      x.n++; x.max_kind += p.max_kind; add(x.kinds, p.kind);
      if (p.pool_n === 1) x.one_call++;
      if (p.pool_kinds === 1) { x.one_kind++; bp.one_kind32++; }
      if (p.close_kinds === 1) x.close_one_kind++;
      bp.n32++; add(bp.kinds32, p.kind);
    }
    // E. general
    const G = c.gen;
    G.pitches++; add(G.kinds, p.kind); if (lib.FAST[p.kind]) G.fast++; if (p.decided) G.decided_calls++;
    // G. (job 10e2) setup 3 finished by the call; the previous pitch of the same at-bat (same unit, game, at-bat, the
    // pitch before) a fastball-kind whiff or foul; the missed group's pick
    const g = c.g;
    g.n++;
    const prevRow = last && last.unit === p.unit && last.game === p.game && last.ab === p.ab && last.ab_pitch === p.ab_pitch - 1 ? last : null;
    const pk = prevRow && lib.FAST[prevRow.kind] && (prevRow.result === 'whiff' || prevRow.result === 'foul') ? prevRow.result : null;
    last = p;
    const parts = [];
    if (p.fin3 === 'open') parts.push('open');
    if (p.fin3 === 'used') parts.push('used');
    if (p.fin3 === 'open' || p.fin3 === 'used') parts.push('all');
    parts.forEach((x) => { g.fin[x]++; g.fin_prev[x][pk || 'other']++; });
    if (pk) {
      const pick = p.missed_pick ? kindOf[p.missed_pick.split('|')[0]] + ' ' + INTW[p.missed_pick.split('|')[1]] : 'none';
      [pk, 'both'].forEach((y) => {
        g.after[y]++;
        add(g.g6[y], pick);
        parts.forEach((x) => { g.after_fin[y][x]++; add(g.g5[y][x].call, p.kind + ' ' + INTW[p.intent]); add(g.g5[y][x].pick, pick); });
      });
    }
    if (v === 'off' && p.among === 'missed') { g.offcheck.n++; if (p.missed_pick === p.pitch + '|' + p.intent) g.offcheck.same++; }
    // D. the paired calls, on the `on` path only
    if (v === 'on') {
      [['off', p.off_pitch, p.off_kind, p.off_intent], ['none', p.none_pitch, p.none_kind, p.none_intent],
        ['startlabel', p.sl_pitch, p.sl_kind, p.sl_intent]].forEach(([nm, op, ok, oi]) => {
        const d = PAIR[w][nm];
        const grp = p.narrowed ? p.among : 'not narrowed';
        const dc = op !== p.pitch || oi !== p.intent, dk = ok !== p.kind;
        d.n++; d.by_group[grp].n++;
        if (dc) { d.diff_call++; d.by_group[grp].diff_call++; }
        if (dk) { d.diff_kind++; d.by_group[grp].diff_kind++; add(d.on_kinds, p.kind); add(d.other_kinds, ok); }
      });
    }
  });
  c.c32.scout_num = c.by_count['3-2'].scout_num;
}

// ---------------------------------------------------------------- read the part files, one world and pitcher at a time
WORLDS.forEach((w) => {
  PITCHERS.forEach((pp, pi) => {
    const pid = pi + 1;
    const byVar = {};
    VARS.forEach((v) => { byVar[v] = []; });
    for (let t = 0; t < N_TASKS; t++) {
      const info = taskInfo(t);
      if (info.world !== w || info.pitcher !== pid) continue;
      const lines = fs.readFileSync(path.join(PARTS, partName(t)), 'utf8').split('\n');
      const head = JSON.parse(lines[0]);
      if (w === 'R') SKIPPED[head.shells_skipped] = true;
      RUNS[JSON.stringify(head.run === undefined ? null : head.run)] = head.run === undefined ? null : head.run;
      const col = head.columns;
      for (let i = 1; i < lines.length; i++) {
        if (!lines[i]) continue;
        const r = JSON.parse(lines[i]);
        const o = {};
        for (let k = 0; k < col.length; k++) o[col[k]] = r[k];
        o.tt = o.time_through;
        byVar[o.variant].push(o);
      }
    }
    const order = lib.kindOrder(pp.pitcher.arsenal);
    VARS.forEach((v) => measurePitcher(w, v, pid, byVar[v], order));
  });
});
const skippedList = Object.keys(SKIPPED);
if (skippedList.length !== 1) throw new Error('the World R part files do not all carry the same shells_skipped: ' + skippedList.join(', '));
const shellsSkipped = Number(skippedList[0]);
const runList = Object.keys(RUNS);
if (runList.length !== 1) throw new Error('mixed files: the part files do not all carry the same run header (' + runList.length + ' different headers)');
const RUN = RUNS[runList[0]];

// ---------------------------------------------------------------- the earlier check's measure(), copied
// (v14/job9c/predictability.js:64-89)
const FAST = lib.FAST;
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
const MEAS = {};
WORLDS.forEach((w) => { MEAS[w] = {}; VARS.forEach((v) => { MEAS[w][v] = measure(COL[w][v].seqs); MEAS[w][v].at_bats = COL[w][v].seqs.length; }); });

// ---------------------------------------------------------------- writing
const pct = (x) => (isFinite(x) ? (100 * x).toFixed(1) + '%' : '—');
const sh = (o) => pct(o.num / o.den);
const cols6 = (f) => WORLDS.map((w) => VARS.map((v) => f(COL[w][v], w, v)).join(' | ')).join(' | ');
const H6 = '| | World P `on` | World P `off` | World P `none` (reference) | World P `startlabel` | World R `on` | World R `off` | World R `none` (reference) | World R `startlabel` |\n|---|---|---|---|---|---|---|---|---|';
const row6 = (label, f) => `| ${label} | ${cols6(f)} |`;
const mix = (kinds, n) => KINDS.filter((k) => kinds[k]).map((k) => `${k} ${pct(kinds[k] / n)}`).join(', ') || '—';
const pname = (i) => `${i + 1}: ` + PITCHERS[i].pitcher.arsenal.map((x) => `${x.name}${x.shape ? ' (' + x.shape + ')' : ''} ${x.strike_grade === null ? '–' : x.strike_grade}/${x.confidence_grade === null ? '–' : x.confidence_grade}`).join(', ');
const cols4 = (f) => WORLDS.map((w) => ['on', 'off', 'startlabel'].map((v) => f(COL[w][v], w, v)).join(' | ')).join(' | ');
const colsD = (f) => WORLDS.map((w) => PAIRED.map((v) => f(PAIR[w][v], w, v)).join(' | ')).join(' | ');
const HD = '| | World P `off` against `on` | World P `none` against `on` (reference) | World P `startlabel` against `on` | World R `off` against `on` | World R `none` against `on` (reference) | World R `startlabel` against `on` |\n|---|---|---|---|---|---|---|';

// a count map as "name count, ..." (largest first, then by name); "none" first when present
const mixN = (o) => {
  const e = Object.entries(o).sort((x, y) => (x[0] === 'none' ? -1 : y[0] === 'none' ? 1 : y[1] - x[1] || (x[0] < y[0] ? -1 : 1)));
  return e.length ? e.map(([k, n]) => `${k} ${n}`).join(', ') : '—';
};
// pass rule 10: on the off path every call drawn among missed equals the missed-group pick worked out outside the engine;
// open plus used equals all, and G3's three parts add up to G2, in every column; G4's whiff and foul parts add up
let gOk = true, gX = 0, gY = 0;
WORLDS.forEach((w) => VARS.forEach((v) => {
  const g = COL[w][v].g;
  if (v === 'off') { gX += g.offcheck.same; gY += g.offcheck.n; }
  if (g.fin.open + g.fin.used !== g.fin.all) gOk = false;
  FIN3.forEach((x) => { const f = g.fin_prev[x]; if (f.whiff + f.foul + f.other !== g.fin[x]) gOk = false; });
  if (g.after.whiff + g.after.foul !== g.after.both) gOk = false;
  FIN3.forEach((x) => { if (g.after_fin.whiff[x] + g.after_fin.foul[x] !== g.after_fin.both[x]) gOk = false; });
  AFTER.forEach((y) => { if (g.after_fin[y].open + g.after_fin[y].used !== g.after_fin[y].all) gOk = false; });
}));
if (gX !== gY) gOk = false;
const G_CHECK = `${gOk ? 'ok' : 'FAIL'} on the off path, calls drawn among missed whose missed_pick equals the call: ${gX} of ${gY}; open plus used equals all, and G3's three parts add up to G2, in every column; G4's whiff and foul parts add up`;

let md = `# Job 10e tables (label \`${a.label}\`): full games, filter on / off / starts only label

${lib.headerLine(RUN)}

Engine file \`${a.engine}\`, bundle \`${a.bundle}\`. Nothing here is judged. \`on\` = the engine as it is; \`off\` = setups no
longer narrow the draw (the missed-pitch group still does); \`none\` = nothing narrows the draw (a reference column only);
\`startlabel\` (job 10e2, version (c), "starts only label") = finishing a setup and the missed pitch still narrow the draw,
starting a setup only labels the call. Each variant plays its own games from the same first states and seeds, so after
the first call that differs their games drift apart; section D compares calls in the same state with the same seed.
World P = every at-bat in the plain default situation, 100 games per pitcher per lineup (right-handed nine, left-handed
nine). World R = each at-bat starts in the real situation of a 2022 / 2023 HS plate appearance, 200 games per pitcher.
Nine pitchers, 27 at-bats a game. "Kind" = the call's kind (FB, SI, FC, SL, CB, CH); fastballs = FB, SI, FC.

Pitchers (name, shape tag, strike grade / confidence grade; all right-handed):
${PITCHERS.map((p, i) => `- ${pname(i)} (first seen in read-through row ${p.row})`).join('\n')}

## A. The guesser

### A1. The scout's table: guess share (one table per pitcher, built from all his pitches in that world and variant; pitchers pooled)

${H6}
${KEYS.map(([k]) => row6(`Keyed by ${k}${k === 'the count and the last pitch' ? ' (Drew\'s guesser, as a scout)' : ''}${k === 'nothing' ? ' (= how often he throws his most common kind)' : ''}`, (c) => sh(c.scout[k].all))).join('\n')}
${row6('Pitches scored', (c) => c.scout.nothing.all.den)}

### A2. The in-game learner: guess share (knows only this game so far)

${H6}
${row6('Guess share', (c) => sh(c.learner.all))}
${row6('Pitches guessed', (c) => c.learner.all.den)}
${row6('First pitches of a game, left out', (c) => c.learner.left_out)}

### A3. Both, by time through the order (the scout's tables are the same ones as in A1; only the scoring is split)

${H6}
${KEYS.map(([k]) => [1, 2, 3].map((t) => row6(`Scout, keyed by ${k}: time ${t}`, (c) => sh(c.scout[k].tt[t]))).join('\n')).join('\n')}
${[1, 2, 3].map((t) => row6(`In-game learner: time ${t}`, (c) => sh(c.learner.tt[t]))).join('\n')}
${[1, 2, 3].map((t) => row6(`Pitches, time ${t}`, (c) => c.scout.nothing.tt[t].den)).join('\n')}

### A4. Both, for the two halves of the games (even game numbers, odd game numbers; the scout's table is rebuilt from that half's games only)

${H6}
${KEYS.map(([k]) => ['even', 'odd'].map((h, i) => row6(`Scout, keyed by ${k}: ${h} games`, (c) => sh(c.scout[k].half[i]))).join('\n')).join('\n')}
${['even', 'odd'].map((h, i) => row6(`In-game learner: ${h} games`, (c) => sh(c.learner.half[i]))).join('\n')}

### A5. The earlier check's own four lines (the copied \`measure()\`, one call per column, all nine pitchers' at-bats together)

${H6}
${row6('Pitches (per at-bat)', (c, w, v) => `${MEAS[w][v].pitches} (${MEAS[w][v].perAb.toFixed(2)})`)}
${row6('Right after a fastball (FB, SI, FC): share off-speed (SL, CB, CH)', (c, w, v) => `${pct(MEAS[w][v].offAfterFb)} of ${MEAS[w][v].afterFb}`)}
${row6('At-bats with four pitches in a row alternating fastball / off-speed', (c, w, v) => pct(MEAS[w][v].alt4))}
${row6('Guess share: next pitch\'s kind = the most common kind after that kind (consecutive pitches in an at-bat)', (c, w, v) => pct(MEAS[w][v].guess))}
${row6('Same, at-bat pitch 1 → pitch 2 only', (c, w, v) => pct(MEAS[w][v].guess12))}

### A6. By pitcher

| Pitcher | Scout (count and last pitch): P \`on\` | P \`off\` | P \`startlabel\` | R \`on\` | R \`off\` | R \`startlabel\` | In-game learner: P \`on\` | P \`off\` | P \`startlabel\` | R \`on\` | R \`off\` | R \`startlabel\` |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
${PITCHERS.map((p, i) => `| ${pname(i)} | ${cols4((c) => sh(c.by_pitcher[i + 1].scout))} | ${cols4((c) => sh(c.by_pitcher[i + 1].learner))} |`).join('\n')}

## B. Pool concentration (over all pitches)

${H6}
${row6('Calls', (c) => c.pool.n)}
${row6('Mean close-list size', (c) => (c.pool.close_n / c.pool.n).toFixed(2))}
${row6('Mean pool size', (c) => (c.pool.pool_n / c.pool.n).toFixed(2))}
${row6('Share of calls whose pool is one call (no draw)', (c) => pct(c.pool.one_call / c.pool.n))}
${row6('Share of calls whose pool is one kind', (c) => pct(c.pool.one_kind / c.pool.n))}
${row6('Share of calls whose close list is one kind', (c) => pct(c.pool.close_one_kind / c.pool.n))}
${row6('Mean largest call chance', (c) => (c.pool.max_call / c.pool.n).toFixed(3))}
${row6('Mean largest kind chance', (c) => (c.pool.max_kind / c.pool.n).toFixed(3))}
${row6('Mean sum of squared kind chances (1 = one kind for sure)', (c) => (c.pool.sumsq / c.pool.n).toFixed(3))}
${GROUPS.map((g) => row6(`Calls narrowed by \`${g}\` (pool smaller than the close list): count (share)`, (c) => `${c.pool.narrowed[g] || 0} (${pct((c.pool.narrowed[g] || 0) / c.pool.n)})`)).join('\n')}
${row6('Close list had two or more kinds and the pool has one ("made sure by the narrowing"): count (share)', (c) => { const n = GROUPS.reduce((x, g) => x + (c.pool.made_sure[g] || 0), 0); return `${n} (${pct(n / c.pool.n)})`; })}
${GROUPS.map((g) => row6(`… of those, by \`${g}\`: count (share of calls)`, (c) => `${c.pool.made_sure[g] || 0} (${pct((c.pool.made_sure[g] || 0) / c.pool.n)})`)).join('\n')}

### B2. By count: share of calls whose pool is one kind

${H6}
${COUNTS.map((k) => row6(k, (c) => (c.by_count[k].n ? `${pct(c.by_count[k].one_kind / c.by_count[k].n)} of ${c.by_count[k].n}` : '—'))).join('\n')}

### B3. By count: share of the pitcher's most common kind at that count (the scout's table keyed by the count, that count only; pitchers pooled)

${H6}
${COUNTS.map((k) => row6(k, (c) => (c.by_count[k].n ? pct(c.by_count[k].scout_num / c.by_count[k].n) : '—'))).join('\n')}

## C. 3-2

${H6}
${row6('Calls at 3-2', (c) => c.c32.n)}
${row6('Pool is one call (one pitch, one intent: no draw at all)', (c) => pct(c.c32.one_call / c.c32.n))}
${row6('Pool is one pitch kind (only one pitch type can come out)', (c) => pct(c.c32.one_kind / c.c32.n))}
${row6('Close list is one kind (sure even before any narrowing)', (c) => pct(c.c32.close_one_kind / c.c32.n))}
${row6('Mean largest kind chance', (c) => (c.c32.max_kind / c.c32.n).toFixed(3))}
${row6('Scout\'s guess share at 3-2 (most common 3-2 kind, per pitcher, pooled)', (c) => pct(c.c32.scout_num / c.c32.n))}
${row6('Kind mix at 3-2', (c) => mix(c.c32.kinds, c.c32.n))}

### C2. 3-2 by pitcher

| Pitcher | Pool is one kind: P \`on\` | P \`off\` | P \`startlabel\` | R \`on\` | R \`off\` | R \`startlabel\` | Kind mix: P \`on\` | P \`off\` | P \`startlabel\` | R \`on\` | R \`off\` | R \`startlabel\` |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
${PITCHERS.map((p, i) => `| ${pname(i)} | ${cols4((c) => { const b = c.by_pitcher[i + 1]; return `${pct(b.one_kind32 / b.n32)} of ${b.n32}`; })} | ${cols4((c) => mix(c.by_pitcher[i + 1].kinds32, c.by_pitcher[i + 1].n32))} |`).join('\n')}

## D. What the filter changes, same state, same seed (the paired calls on the \`on\` path)

${HD}
| Calls on the \`on\` path | ${colsD((d) => d.n)} |
| Different pitch or intent: count (share) | ${colsD((d) => `${d.diff_call} (${pct(d.diff_call / d.n)})`)} |
| Different kind: count (share) | ${colsD((d) => `${d.diff_kind} (${pct(d.diff_kind / d.n)})`)} |
${DGROUPS.map((g) => `| \`on\` call ${g === 'not narrowed' ? 'not narrowed' : 'narrowed by `' + g + '`'}: calls; different pitch or intent; different kind | ${colsD((d) => { const x = d.by_group[g]; return `${x.n}; ${x.diff_call} (${pct(x.diff_call / x.n)}); ${x.diff_kind} (${pct(x.diff_kind / x.n)})`; })} |`).join('\n')}

### D2. Where the kind differs: the kinds of the \`on\` calls (taken away) against the kinds of the other variant's calls (put in), number of calls

${HD}
${KINDS.map((k) => `| ${k} | ${colsD((d) => `taken away ${d.on_kinds[k] || 0}; put in ${d.other_kinds[k] || 0}`)} |`).join('\n')}
| All | ${colsD((d) => `${d.diff_kind} calls`)} |

## E. General

${H6}
${row6('Games', (c) => c.gen.games)}
${row6('At-bats', (c) => c.gen.at_bats)}
${row6('Pitches', (c) => c.gen.pitches)}
${row6('Pitches per at-bat', (c) => (c.gen.pitches / c.gen.at_bats).toFixed(2))}
${row6('Share of fastballs (FB, SI, FC)', (c) => pct(c.gen.fast / c.gen.pitches))}
${row6('Kind mix', (c) => mix(c.gen.kinds, c.gen.pitches))}
${row6('World R: shells skipped (refused by the engine before the 200th accepted)', (c, w) => (w === 'R' ? shellsSkipped : '—'))}
${row6('World R, decided games: share of calls with `decided` true', (c, w) => (w === 'R' ? `${pct(c.gen.decided_calls / c.gen.pitches)} (${c.gen.decided_calls})` : '—'))}
${row6('World R: at-bats whose first pitch had `decided` true', (c, w) => (w === 'R' ? c.gen.at_bats_first_decided : '—'))}

## F. The scout's guess share, first pitch of an at-bat against pitch 2 onward (added after review; the scout's tables are the same ones as in A1; only the scoring is split)

${H6}
${KEYS.map(([k]) => [['first', 'first pitch of an at-bat'], ['later', 'pitch 2 onward']].map(([f, nm]) => row6(`Keyed by ${k}: ${nm}`, (c) => sh(c.scout[k][f]))).join('\n')).join('\n')}
${row6('Pitches: first pitch of an at-bat', (c) => c.scout.nothing.first.den)}
${row6('Pitches: pitch 2 onward', (c) => c.scout.nothing.later.den)}
${row6('First pitches as a share of all pitches', (c) => pct(c.scout.nothing.first.den / c.scout.nothing.all.den))}

## G. Fastball then changeup, right after a fastball swing-and-miss or foul (job 10e2)

"Finishes setup 3" = the called pitch's own close entry (same pitch and intent) lists setup 3's base term (\`s3_base\`: a
pitch of kind FB, SI or FC, then a changeup) in \`finishes\`. **open** = setup 3 not yet used against this hitter (the
engine's finishes-group test); **used** = already used (the label adds "(he's seen this one)"); **all** = either.
"Previous pitch" = the pitch before in the same game and at-bat, same pitcher and variant; "fastball-kind" = FB, SI or
FC. "Missed group's pick" = the draw the engine would make among the close calls marked missed (same \`u\`, same weights,
same order), named by kind and intent; "none" = no close call marked missed (the missed group would not decide). After a
fastball whiff the fastball's own kind is marked missed; after a fastball foul it is not (his latest swing at it was a
foul), so only an earlier missed kind can be marked. Each variant on its own path. Nothing here is judged.

${H6}
${row6('G1. Calls', (c) => c.g.n)}
${FIN3.map((x) => row6(`G2. Calls finishing setup 3, ${x}: count (share of calls)`, (c) => `${c.g.fin[x]} (${pct(c.g.fin[x] / c.g.n)})`)).join('\n')}
${FIN3.map((x) => [['whiff', 'a fastball-kind whiff'], ['foul', 'a fastball-kind foul'], ['other', 'anything else (or first pitch)']].map(([k, nm]) => row6(`G3. Of G2 ${x}, previous pitch ${nm}: count (share of G2 ${x})`, (c) => `${c.g.fin_prev[x][k]} (${pct(c.g.fin_prev[x][k] / c.g.fin[x])})`)).join('\n')).join('\n')}
${AFTER.map((y) => row6(`G4. Pitches whose previous pitch was a fastball-kind ${y === 'both' ? 'whiff or foul' : y}: count`, (c) => c.g.after[y])).join('\n')}
${AFTER.map((y) => FIN3.map((x) => row6(`G4. … after a fastball-kind ${y === 'both' ? 'whiff or foul' : y}, call finishes setup 3, ${x}: count (share)`, (c) => `${c.g.after_fin[y][x]} (${pct(c.g.after_fin[y][x] / c.g.after[y])})`)).join('\n')).join('\n')}
${AFTER.map((y) => FIN3.map((x) => row6(`G5. Calls finishing setup 3 (${x}) right after a fastball-kind ${y === 'both' ? 'whiff or foul' : y}: the call's kind and intent`, (c) => mixN(c.g.g5[y][x].call))).join('\n')).join('\n')}
${AFTER.map((y) => FIN3.map((x) => row6(`G5. … the same calls (${x}, after a ${y === 'both' ? 'whiff or foul' : y}): the missed group's pick`, (c) => mixN(c.g.g5[y][x].pick))).join('\n')).join('\n')}
${AFTER.map((y) => row6(`G6. All pitches right after a fastball-kind ${y === 'both' ? 'whiff or foul' : y} (whatever the call): the missed group's pick`, (c) => mixN(c.g.g6[y]))).join('\n')}
${AFTER.map((y) => row6(`G6. … their calls: finishing setup 3 open / used / all (count)`.replace('…', `after a ${y === 'both' ? 'whiff or foul' : y}:`), (c) => FIN3.map((x) => c.g.after_fin[y][x]).join(' / '))).join('\n')}

${G_CHECK}
`;
fs.mkdirSync(OUTDIR, { recursive: true });
fs.writeFileSync(path.join(OUTDIR, 'tables.md'), md);
const summary = { label: a.label, engine: a.engine, bundle: a.bundle, run: RUN, shells_skipped: shellsSkipped, worlds: {}, paired: PAIR, measure: MEAS };
WORLDS.forEach((w) => { summary.worlds[w] = {}; VARS.forEach((v) => { const c = Object.assign({}, COL[w][v]); delete c.seqs; summary.worlds[w][v] = c; }); });
fs.writeFileSync(path.join(OUTDIR, 'summary.json'), JSON.stringify(summary, null, 1) + '\n');
console.log(md);
console.log(G_CHECK);
