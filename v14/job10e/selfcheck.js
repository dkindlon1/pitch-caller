// V1.4 job 10e (measuring only): script self-checks. Each prints ok or FAIL with counts.
//   node v14/job10e/selfcheck.js --engine app/engine_v14.js --bundle app/engine_v14_bundle.json --label <label> --checks 1,2,3,4
// A call that includes check 1 starts v14/job10e/<label>/selfcheck.txt new; every other call appends to it.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');
const lib = require('./lib.js');
const a = lib.args();
const checks = String(a.checks || '').split(',').filter((x) => x !== '').map(Number);
if (!checks.length) throw new Error('--checks is required, for example --checks 1,2,3,4');
const OUTDIR = lib.labelDir(a.label, a);
fs.mkdirSync(OUTDIR, { recursive: true });
const FILE = path.join(OUTDIR, 'selfcheck.txt');
if (checks.includes(1)) fs.writeFileSync(FILE, lib.headerLine(lib.runHeader(a)) + '\n');
let bad = 0;
function say(line) { console.log(line); fs.appendFileSync(FILE, line + '\n'); }
function result(n, title, ok, detail) { if (!ok) bad++; say(`${ok ? 'ok  ' : 'FAIL'} ${n} ${title} (${detail})`); }
const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const SEED = 20261205;

// the 2,042 situations of checks 2 and 3: the 42 read-through rows as v14/job9/cases.js has them, and 2,000 from the test
// file's pool() recipe (app/engine_v14_test.js:176-188), generator seed 777, with its skip rule
function situations() {
  const { cases } = require('../job9/cases.js');
  const out = cases.map(([, , s, coach]) => ({ s: JSON.parse(JSON.stringify(s)), coach, seed: SEED }));
  const r = lib.GEN.rngFrom(777);
  let n = 0;
  while (n < 2000) {
    const x = lib.GEN.randomSituation(r);
    if (lib.GEN.gameOver(x.s)) continue;
    if (x.coach.spot && lib.GEN.CHASE.includes(x.coach.spot) && lib.GEN.STRIKE_ONLY.has(lib.cnt(x.s)) && !(x.coach.pitch_around && !x.s.bases.first)) continue;
    out.push({ s: x.s, coach: x.coach, seed: x.seed });
    n++;
  }
  return out;
}

function games(extra) {
  const r = spawnSync(process.execPath, [path.join(__dirname, 'games.js'), '--engine', a.engine, '--bundle', a.bundle, '--label', a.label].concat(extra),
    { encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.status !== 0) throw new Error('games.js failed: ' + r.stderr);
  return r.stdout;
}

const RUN = {
  1() {
    const src = fs.readFileSync(a.engine, 'utf8');
    const n = lib.lineCounts(src);
    let loaded = 0, err = '';
    if (n.every((x) => x === 1)) {
      ['off', 'none', 'startlabel'].forEach((v) => { try { const en = lib.loadEngine(a.engine, a.bundle, v); if (en.B.hash && en.E.call_v14) loaded++; } catch (e) { err = e.message; } });
    }
    result(1, 'the three filter lines are each found exactly once, and the three edited engines load', n.every((x) => x === 1) && loaded === 3,
      `found L1 ${n[0]}, L2 ${n[1]}, L3 ${n[2]}; edited engines loaded ${loaded} of 3${err ? '; ' + err : ''}`);
  },
  2() {
    const plain = require(path.resolve(a.engine));
    const Bp = plain.load_bundle(fs.readFileSync(a.bundle, 'utf8'));
    const on = lib.loadEngine(a.engine, a.bundle, 'on');
    const S = situations();
    let same = 0, rows = 0, gen = 0;
    S.forEach((x, i) => {
      const p = JSON.stringify(plain.call_v14(x.s, Bp, x.seed, x.coach));
      const q = JSON.stringify(on.E.call_v14(x.s, on.B, x.seed, x.coach));
      if (p === q) { same++; if (i < 42) rows++; else gen++; }
    });
    result(2, 'filter on = the unmodified engine', same === S.length && S.length === 2042,
      `${same} of ${S.length} whole results identical as JSON: ${rows} of 42 read-through rows, ${gen} of 2000 generated situations`);
  },
  3() {
    const on = lib.loadEngine(a.engine, a.bundle, 'on');
    const S = situations();
    const res = S.map((x) => on.E.call_v14(x.s, on.B, x.seed, x.coach));
    ['off', 'none', 'startlabel'].forEach((v) => {
      const en = lib.loadEngine(a.engine, a.bundle, v);
      let sameParts = 0, pickOk = 0, differ = 0, amongOk = 0;
      // job 10e2 additions: startlabel never draws among starts, never says it, and keeps on's spot and label when its pick is on's;
      // off's call equals lib.missedPick(on result) whenever a close call is marked missed
      let noStarts = 0, noStartWords = 0, samePick = 0, samePickSame = 0, misN = 0, misOk = 0;
      S.forEach((x, i) => {
        const r0 = res[i], r1 = en.E.call_v14(x.s, en.B, x.seed, x.coach);
        if (JSON.stringify(r0.draw.close) === JSON.stringify(r1.draw.close) && r0.draw.u === r1.draw.u &&
          JSON.stringify(r0.values) === JSON.stringify(r1.values) && JSON.stringify(r0.walk_option) === JSON.stringify(r1.walk_option)) sameParts++;
        // the pick worked out outside the engine, from the `on` result (contract 4.2 step 6)
        const close = r0.draw.close;
        const mis = close.filter((c) => c.missed);
        let pool = v === 'off' && mis.length ? mis : close;
        let want = v === 'off' && mis.length ? 'missed' : 'all';
        if (v === 'startlabel') {
          // finishes (open, as lib.poolOf decides it), else missed, else all
          const fin = lib.poolOf18(Object.assign({}, r0.draw, { among: 'finishes' }), on.B);
          if (fin.length) { pool = fin; want = 'finishes'; } else if (mis.length) { pool = mis; want = 'missed'; } else { pool = close; want = 'all'; }
          if (r1.draw.among !== 'starts') noStarts++;
          if (!/start a setup|starts a setup/.test(r1.why.line)) noStartWords++;
          if (r1.call.pitch === r0.call.pitch && r1.call.intent === r0.call.intent) {
            samePick++;
            if (r1.call.spot === r0.call.spot && r1.call.spot_source === r0.call.spot_source && r1.why.setup.line === r0.why.setup.line) samePickSame++;
          }
        }
        if (v === 'off' && mis.length) { misN++; if (lib.missedPick(r0) === r1.call.pitch + '|' + r1.call.intent) misOk++; }
        let tot = 0;
        pool.forEach((c) => { tot += c.weight; });
        let pick = pool[pool.length - 1], run = 0;
        for (let k = 0; k < pool.length; k++) { run += pool[k].weight; if (run > r0.draw.u * tot) { pick = pool[k]; break; } }
        if (r1.call.pitch === pick.pitch && r1.call.intent === pick.intent) pickOk++;
        if (r1.draw.among === want) amongOk++;
        if (r1.call.pitch !== r0.call.pitch || r1.call.intent !== r0.call.intent) differ++;
      });
      const extraOk = v === 'startlabel' ? noStarts === S.length && noStartWords === S.length && samePickSame === samePick : v === 'off' ? misOk === misN : true;
      const extra = v === 'startlabel' ? `; draw.among never starts in ${noStarts}; no "start a setup" / "starts a setup" in the reason line in ${noStartWords}; pick the same as on in ${samePick}, of them spot, spot source and label the same as on in ${samePickSame}`
        : v === 'off' ? `; a close call marked missed in ${misN}, of them the call equals lib.missedPick(on result) in ${misOk}` : '';
      result(3, `filter ${v === 'off' ? 'off' : v === 'none' ? 'none' : 'starts only label'} does exactly what step 2 says (variant ${v})`, sameParts === S.length && pickOk === S.length && amongOk === S.length && extraOk,
        `of ${S.length}: draw.close, draw.u, values and walk_option identical to on in ${sameParts}; pick equals the pick worked out outside the engine in ${pickOk}; draw.among as expected in ${amongOk}; picks that differ from on: ${differ} (a count, not judged)${extra}`);
    });
  },
  4() {
    const d1 = path.join(lib.dataDir(a.label), 'check4_run1'), d2 = path.join(lib.dataDir(a.label), 'check4_run2');
    games(['--tasks', '0,1', '--out', d1]);
    games(['--tasks', '0,1', '--out', d2]);
    const lines = [0, 1].map((t) => {
      const f = 'part_' + String(t).padStart(3, '0') + '.jsonl';
      const h1 = sha(path.join(d1, f)), h2 = sha(path.join(d2, f));
      return { f, h1, h2, same: h1 === h2 };
    });
    result(4, 'same seed, same result (tasks 0 and 1 of games.js run twice)', lines.every((l) => l.same),
      lines.map((l) => `${l.f} ${l.h1.slice(0, 16)} / ${l.h2.slice(0, 16)} ${l.same ? 'same' : 'DIFFERENT'}`).join('; '));
  },
  5() {
    const ser = path.join(lib.dataDir(a.label), 'check5_serial'), par = path.join(lib.dataDir(a.label), 'parts');
    const tasks = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
    const out = games(['--serial', '--tasks', tasks.join(','), '--out', ser]);
    const lines = tasks.map((t) => {
      const f = 'part_' + String(t).padStart(3, '0') + '.jsonl';
      const h1 = sha(path.join(ser, f)), h2 = sha(path.join(par, f));
      return `${f}  serial ${h1}  parallel ${h2}  ${h1 === h2 ? 'same' : 'DIFFERENT'}`;
    });
    const n = lines.filter((l) => / same$/.test(l)).length;
    fs.writeFileSync(path.join(OUTDIR, 'serial_vs_parallel.txt'),
      `${lib.headerLine(lib.runHeader(a))}\nSerial run of every 10th task of games.js against the same task's part file from the full parallel run (sha256).\n${lines.join('\n')}\n${n} of ${tasks.length} equal\n${out.trim().split('\n').pop()}\n`);
    result(5, 'serial equals parallel (every 10th task)', n === tasks.length, `${n} of ${tasks.length} part files have the same sha256; see serial_vs_parallel.txt`);
  },
  6() {
    const md = fs.readFileSync(path.join(OUTDIR, 'atbats.md'), 'utf8');
    const want = ['7416 (3.71)', '20.7% of 2758', '2.9%', '70.4%', '66.4%'];
    const rows = md.split('\n').filter((l) => /^\| (Pitches|Right after|At-bats with|Guess share|Same, at-bat)/.test(l));
    const got = rows.map((l) => l.split('|')[2].trim());
    const ok = got.length === 5 && got.every((g, i) => g === want[i]);
    result(6, "the at-bat check's on column reproduces job 9c", ok, `on column: ${got.join('; ')}; job 9c: ${want.join('; ')}`);
  },
  7() {
    const en = lib.loadEngine(a.engine, a.bundle, 'on');
    const rows = require('./cases10e.js').build(en);
    let withLog = 0, reach = 0, noNote = 0;
    const badRows = [];
    rows.forEach((r) => {
      if (!r.at_bat.length) return;
      withLog++;
      let b = 0, k = 0, ended = false;
      r.at_bat.forEach((e) => {
        if (e.result === 'hbp' || e.result === 'inplay') ended = true;
        else if (e.result === 'ball') b++;
        else if (e.result === 'called' || e.result === 'whiff') k++;
        else if (e.result === 'foul' && k < 2) k++;
      });
      const ok1 = !ended && b === r.s.count.balls && k === r.s.count.strikes;
      const res = en.E.call_v14(JSON.parse(JSON.stringify(r.s)), en.B, SEED, r.coach);
      const ok2 = !res.why.notes.some((n) => /don't add up to the count/.test(n));
      if (ok1) reach++;
      if (ok2) noNote++;
      if (!ok1 || !ok2) badRows.push(r.n);
    });
    result(7, 'read-through logs add up', withLog === 38 && reach === withLog && noNote === withLog,
      `${rows.length} rows, ${withLog} with an at-bat log (${rows.length - withLog} at 0-0 with none): replay reaches the row's count in ${reach}; no "don't add up to the count" note in ${noNote}${badRows.length ? '; rows ' + badRows.join(', ') : ''}`);
  },
};

checks.forEach((c) => { if (!RUN[c]) throw new Error('no check ' + c); RUN[c](); });
if (bad) process.exitCode = 1;
