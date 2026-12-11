// V1.4 blind set: recompute every pool item from the data and check the page against it.
//
//   node v14/blind/verify.js
//
// Reads sides.json and pools_audit.json ($PITCHIQ_DATA/fits/v14/blind, outside git) and v14/blind/index.html. For each of
// the 800 items: the situation is eligible; V1.4's call is recomputed (call_v14, its seeded draw) and is the page's call k;
// the other call is recomputed (list 1: V1.3 through lib.emulate13, option (b); list 2: the real pitch); the grades
// shown are the grades both engines got (lib.gradeFor) and is the page's other call;
// the two differ as shown; the page's situation (count, outs, bases, inning, score, home, pitch counts) matches the data;
// no pitch at or after the situation's pitch is shown. Also: no game half (side) twice in a list, the lists share no game
// half, and the
// frozen check. Prints counts only (no item-level engine names). V1.3 runs in a process pool (cores - 2, memory guard).
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { fork } = require('child_process');
const L = require('./lib.js');
const { poolsOf } = require('./score.js');

if (process.argv[2] === '--worker') {
  const W13 = L.loadV13();
  const D = JSON.parse(fs.readFileSync(path.join(L.dataDir(), 'sides.json'), 'utf8'));
  const byKey = {};
  D.sides.forEach((s) => { byKey[s.key] = s; });
  process.on('message', (m) => {
    if (m.stop) process.exit(0);
    process.send({ n: m.n, out: m.items.map((x) => { const s = L.prep(byKey[x.side]); return { id: x.id, c13: L.call13(W13, s, x.j) }; }) });
  });
  return;
}

function pool13(items) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    for (let i = 0; i < items.length; i += 5) chunks.push(items.slice(i, i + 5));
    const res = [];
    let next = 0, done = 0, nw = 0;
    const feed = (w) => { if (next >= chunks.length) { w.send({ stop: true }); return; } const n = next++; w.send({ n, items: chunks[n] }); };
    const want = Math.max(1, os.cpus().length - 2);
    for (let i = 0; i < want; i++) {
      if (os.totalmem() - os.freemem() > 48 * 1024 ** 3) { console.log('memory guard: stopped at ' + nw + ' workers'); break; }
      const w = fork(__filename, ['--worker']); nw++;
      w.on('message', (m) => { res[m.n] = m.out; done++; if (done === chunks.length) resolve(res.flat()); feed(w); });
      w.on('exit', (c) => { if (c) reject(new Error('worker exit ' + c)); });
      feed(w);
    }
    if (!chunks.length) resolve([]);
  });
}

async function main() {
  const fz = L.frozenCheck();
  console.log(`frozen check: engine ${fz.engine_sha256.slice(0, 8)}, bundle ${fz.bundle_hash.slice(0, 8)}, V1.3 ${fz.v13_sha256.slice(0, 8)}: OK`);
  const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const page = poolsOf(html);
  const audit = JSON.parse(fs.readFileSync(path.join(L.dataDir(), 'pools_audit.json'), 'utf8'));
  if (audit.build !== page.build) throw new Error(`audit build ${audit.build} is not the page build ${page.build}`);
  const D = JSON.parse(fs.readFileSync(path.join(L.dataDir(), 'sides.json'), 'utf8'));
  const byKey = {};
  D.sides.forEach((s) => { byKey[s.key] = L.prep(s); });
  const W14 = L.loadV14();
  const errs = [];
  const err = (m) => { if (errs.length < 30) errs.push(m); };
  const same = (x, y) => x.p === y.pitch && (x.i || null) === (y.intent || null);
  const sideSets = { 1: new Set(), 2: new Set() };
  const stats = { 1: { pitch_differs: 0, intent_only: 0, chase_v14_only: 0, chase_v13_only: 0 }, 2: { pitch_differs: 0 } };
  const need13 = [];
  let nGrades = 0;
  [1, 2].forEach((list) => {
    const items = page.data.lists[list], au = audit.audit[list];
    if (items.length !== au.length) err(`list ${list}: page ${items.length} items, audit ${au.length}`);
    items.forEach((it, n) => {
      const a = au[n];
      if (a.id !== it.id) { err(`list ${list} #${n}: ids differ`); return; }
      const side = byKey[a.side];
      if (!side) { err(`${it.id}: side not found`); return; }
      if (sideSets[list].has(a.side)) err(`${it.id}: a game half used twice in list ${list}`);
      sideSets[list].add(a.side);
      const why = L.eligible(side, a.j);
      if (why) err(`${it.id}: not eligible (${why})`);
      const c14 = L.show14(L.call14(W14, side, a.j));
      if (list === 2) c14.intent = null;
      if (!same(it.c[it.k], c14)) err(`${it.id}: call k is not V1.4's recomputed call`);
      if (list === 2) {
        const real = L.showReal(side, a.j);
        if (!same(it.c[1 - it.k], real)) err(`${it.id}: the other call is not the real pitch`);
        if (it.c[0].p === it.c[1].p) err(`${it.id}: the two pitches are the same`);
        stats[2].pitch_differs++;
      } else {
        need13.push({ id: it.id, side: a.side, j: a.j, other: it.c[1 - it.k], v14: it.c[it.k] });
      }
      // the page's situation against the data
      const r = L.rowOf(side, a.j);
      if (it.ct !== L.cntOf(r) || it.o !== r.outs || it.bs !== r.bases || it.i !== r.inning || it.d !== r.diff || it.top !== side.home) err(`${it.id}: situation fields differ from the data`);
      const rc = L.replayCount(side, a.j);
      const shown = it.g.reduce((s, g) => s + g[4].split(' ').length, 0) + (it.ab ? it.ab.split(' ').length : 0);
      if (shown !== a.j) err(`${it.id}: ${shown} earlier pitches shown, the data has ${a.j} before the situation`);
      if ((it.ab ? it.ab.split(' ').length : 0) !== a.j - rc.i0) err(`${it.id}: this at-bat's pitches shown do not match`);
      let mine = 0;
      for (let i = 0; i < a.j; i++) if (side.pitches[i][0] === r.pitcher) mine++;
      if (it.p.n !== mine) err(`${it.id}: pitch count shown ${it.p.n}, data ${mine}`);
      // grades (Drew, Dec 10, answer 2): every pitch of his arsenal shows the grade both engines got, never blank
      const pit = side.pitchers[r.pitcher];
      if (it.p.a.length !== pit.arsenal.length || it.p.a.some((x, q) => x[0] !== pit.arsenal[q][0] || x[2] === null || x[2] !== L.gradeFor(pit, x[0]))) err(`${it.id}: grades shown are not the ones the engines got`);
      if (L.sit14(side, a.j).pitcher.arsenal.some((x) => x.strike_grade === null)) err(`${it.id}: a V1.4 strike grade is blank`);
      nGrades++;
    });
  });
  const shared = [...sideSets[1]].filter((k) => sideSets[2].has(k)).length;
  if (shared) err(`the lists share ${shared} game halves`);
  console.log(`V1.3 recompute: ${need13.length} items in a process pool...`);
  const r13 = await pool13(need13);
  const byId = {};
  r13.forEach((x) => { byId[x.id] = x.c13; });
  need13.forEach((x) => {
    const c13 = L.show13(byId[x.id]);
    if (!same(x.other, c13)) err(`${x.id}: the other call is not V1.3's recomputed call`);
    if (x.v14.p !== x.other.p) stats[1].pitch_differs++;
    else if (x.v14.i !== x.other.i) stats[1].intent_only++;
    else err(`${x.id}: the two calls are the same`);
    if (x.v14.i === 'Chase' && x.other.i !== 'Chase') stats[1].chase_v14_only++;
    if (x.other.i === 'Chase' && x.v14.i !== 'Chase') stats[1].chase_v13_only++;
  });
  console.log(`items with every arsenal grade shown and equal to the engines' grade: ${nGrades}`);
  console.log(`items checked: list 1 ${page.data.lists[1].length}, list 2 ${page.data.lists[2].length}; game halves (sides) shared by the lists: ${shared}`);
  console.log('list 1: ' + JSON.stringify(stats[1]));
  console.log('list 2: ' + JSON.stringify(stats[2]));
  if (errs.length) { console.log('PROBLEMS:'); errs.forEach((e) => console.log('  ' + e)); process.exitCode = 1; }
  else console.log('VERIFY: ALL ITEMS MATCH');
}
main().catch((e) => { console.error(e); process.exit(1); });
