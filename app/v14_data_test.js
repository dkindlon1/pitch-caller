// Job H2 (V1.4 app hookup): the data layer. Grades, the V1.4 game-log fields, the history summaries and their cache, the
// Eye rating in the CSV importer, and the page build carrying the frozen engine and the bundle's exact text.
//   node app/v14_data_test.js     (needs fake-indexeddb)
'use strict';
require('fake-indexeddb/auto');
const fs = require('fs');
const path = require('path');
const PCDB = require('./db.js');
const D14 = require('./v14_data.js');
const E = require('./engine_v14.js');
const A = require('./engine_v14_adapter.js');
const PCImport = require('./import.js');
const BTEXT = fs.readFileSync(path.join(__dirname, 'engine_v14_bundle.json'), 'utf8');
const B = E.load_bundle(BTEXT);

let fails = 0, n = 0;
const check = (ok, msg) => { n++; console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) fails++; };
const throws = (f) => { try { f(); return false; } catch (e) { return true; } };

(async () => {
  console.log('1. Grades: the two boxes, 1-10 or blank, and the confirmation');
  check(D14.cleanGrade(7) === 7 && D14.cleanGrade('10') === 10 && D14.cleanGrade(1) === 1, 'whole numbers 1-10 kept');
  check(D14.cleanGrade(6.4) === 6 && D14.cleanGrade('5.6') === 6, 'rounded to a whole number');
  check([0, 11, -3, 'x', null, undefined, '', NaN].every((v) => D14.cleanGrade(v) === ''), 'anything else is blank');
  const np = PCDB.newPitch('Four-seam');
  check(np.strike_grade === '' && np.confidence_grade === '' && np.strike_confirmed === false, 'a new pitch starts blank and unconfirmed');
  check(np.grade === 3 && np.command === 3, 'stuff and command defaults unchanged');
  check(D14.pitchGrades({ strike_grade: '', strike_confirmed: true }).strike_confirmed === false, 'no confirmation without a strike grade');
  const pd = { pitches: [{ name: 'Fastball', strike_grade: 6, strike_confirmed: true }, { name: 'Curve', strike_grade: 5, strike_confirmed: false },
    { name: 'Change', strike_grade: '', strike_confirmed: false }, { name: 'Cutter', active: false }] };
  check(JSON.stringify(D14.missingGrades(pd)) === JSON.stringify(['Curve', 'Change']), 'missing: active pitches without a confirmed strike grade (inactive ones skipped)');
  check(D14.missingGrades({ pitches: [{ name: 'F', strike_grade: 4, strike_confirmed: true, confidence_grade: '' }] }).length === 0, 'confidence is not required');

  console.log('2. The V1.4 fields of a pitch event');
  const ad = A.create({ engine: E, bundle: B, random: () => 77 });
  const app = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'engine_v14_adapter_app.json'), 'utf8')).app;
  const le = ad.logEntry(app, { source: 'engine', pitch: 'Fastball', kind: 'FB', result: 'called', aim: { intent: 'strike', spot: 'down' }, shaken_off: ['Curveball'], seed: 77 });
  const f = D14.eventFields(le);
  check(f.source === 'engine' && f.seed === 77 && f.inning === 2 && f.aim.spot === 'down' && f.shaken_off[0] === 'Curveball', 'source, seed, inning, aim, shaken_off');
  check(f.v14.engine === '1.4.0' && f.v14.bundle_hash === B.hash && f.result14 === 'called', 'engine version, bundle hash, result code');
  const fm = D14.eventFields(ad.logEntry(app, { source: 'manual', pitch: 'Fastball', kind: 'FB', result: 'ball', aim: { spot: 'chase_up' } }));
  check(fm.source === 'manual' && fm.seed === null && fm.aim.intent === 'chase_up', 'a manual pitch: no seed, the coach\'s aim');
  check(throws(() => D14.eventFields(Object.assign({}, le, { source: 'coach' }))), 'refused: unknown source');
  check(throws(() => D14.eventFields(Object.assign({}, le, { seed: null }))), 'refused: an engine pitch without its seed');
  check(throws(() => D14.eventFields(Object.assign({}, le, { aim: { intent: 'strike', spot: 'middle' } }))), 'refused: a V1.3 spot name as aim');
  check(throws(() => D14.eventFields(Object.assign({}, le, { bundle_hash: undefined }))), 'refused: no bundle hash');

  console.log('3. History pitches from logged events (old and new)');
  check(JSON.stringify(D14.historyPitch({ type: 'pitch', kind: 'SL', count: '1-2', res: 'cstrike' })) === JSON.stringify({ kind: 'SL', count: { balls: 1, strikes: 2 }, result: 'called' }), 'cstrike -> called');
  check(D14.historyPitch({ kind: 'FB', count: '0-0', res: 'play' }).result === 'inplay', 'play -> inplay (an old event with no type is a pitch)');
  check(D14.historyPitch({ kind: 'FB', count: '0-0', res: 'ball', result14: 'hbp' }).result === 'hbp', 'a V1.4 event\'s own result code wins');
  check(D14.historyPitch({ kind: 'FB', count: '0-0', res: 'ball', thrownId: 'pt9' }, (id) => (id === 'pt9' ? 'CH' : null)).kind === 'CH', 'a cross-up counts the pitch thrown');
  check([{ type: 'play', kind: 'FB', count: '0-0', res: 'ball' }, { kind: 'KN', count: '0-0', res: 'ball' }, { kind: 'FB', count: '4-0', res: 'ball' },
    { kind: 'FB', count: '0-0' }, { kind: 'FB', count: '0-0', res: 'ball', legacy: true }].every((e) => D14.historyPitch(e) === null), 'plays, unknown kinds, bad counts, no result, legacy: skipped');

  console.log('4. Summaries and their cache (learned store, keyed by bundle hash)');
  const DB = await PCDB.open({ name: 'v14data' });
  const evs = [];
  const res = ['ball', 'cstrike', 'whiff', 'foul', 'play', 'hbp'];
  for (let i = 0; i < 60; i++) evs.push({ gameId: i < 40 ? 'g1' : 'g2', pitcherId: 'pA', hitterId: 'h' + (i % 3), kind: ['FB', 'SL', 'CH'][i % 3], count: `${i % 4}-${i % 3}`, res: res[i % 6], ts: 1000 + i, type: 'pitch' });
  evs.push({ gameId: 'g1', pitcherId: 'pA', type: 'play', play: 'sb' });
  await DB.putMany('events', evs);
  const cache = new Map();
  const r1 = await D14.summaryFor(DB, E, B, 'pitcher', 'pA', { cache });
  const direct = E.summarize_history(evs.filter((e) => e.type === 'pitch').sort((a, b) => a.ts - b.ts).map((e) => D14.historyPitch(e)), B);
  check(r1.rebuilt && JSON.stringify(r1.doc.summary) === JSON.stringify(direct), 'the pitcher\'s summary equals summarize_history on his pitches');
  check(r1.doc.id === 'v14p:pA' && r1.doc.bundle_hash === B.hash && r1.doc.n === 60 && r1.doc.games === 2, 'stored as v14p:<id> with the bundle hash, count and games');
  check(!!(await DB.get('learned', 'v14p:pA')), 'in the learned store');
  const r2 = await D14.summaryFor(DB, E, B, 'pitcher', 'pA', { cache });
  check(!r2.rebuilt && r2.doc.builtAt === r1.doc.builtAt, 'reused when nothing changed');
  const r2b = await D14.summaryFor(DB, E, B, 'pitcher', 'pA', {});
  check(!r2b.rebuilt, 'reused from the store too (no memory cache)');
  const now = await D14.summaryFor(DB, E, B, 'pitcher', 'pA', { cache, gameId: 'g2' });
  check(now.rebuilt && now.doc.n === 40, 'the game in progress is left out (earlier games only)');
  await DB.put('events', { gameId: 'g3', pitcherId: 'pA', hitterId: 'h0', kind: 'FB', count: '0-0', res: 'ball', ts: 5000, type: 'pitch' });
  const r3 = await D14.summaryFor(DB, E, B, 'pitcher', 'pA', { cache });
  check(r3.rebuilt && r3.doc.n === 61, 'rebuilt when a new earlier pitch is logged');
  const old = Object.assign({}, r3.doc, { bundle_hash: 'an-older-bundle' });
  cache.set('v14p:pA', old); await DB.put('learned', old);
  const r4 = await D14.summaryFor(DB, E, B, 'pitcher', 'pA', { cache });
  check(r4.rebuilt && r4.doc.bundle_hash === B.hash, 'rebuilt when the bundle hash changes');
  check(D14.summaryOf(old, B) === null && D14.summaryOf(r4.doc, B) === r4.doc.summary, 'summaryOf: only this bundle\'s summary is sent');
  const h = await D14.summaryFor(DB, E, B, 'hitter', 'h1', { cache });
  check(h.doc.id === 'v14h:h1' && h.doc.summary.all.n === 20, 'a hitter\'s summary (all pitches against him)');
  const all = await D14.refreshAll(DB, E, B, { pitchers: ['pA', 'pA', 'pNone'], hitters: ['h0', 'h1', 'h2'] }, { cache });
  check(all.pitchers === 2 && all.hitters === 3, 'refreshAll: each id once');
  check(all.rebuilt === 3, 'rebuilt only what changed (pNone, h0, h2 new): ' + all.rebuilt);
  const empty = await D14.summaryFor(DB, E, B, 'pitcher', 'pNone', { cache });
  check(empty.doc.n === 0 && empty.doc.summary.all.n === 0, 'no earlier pitches: an empty summary');
  // the adapter accepts the stored summaries
  const callApp = Object.assign({}, app, { history: { pitcher: D14.summaryOf(r4.doc, B), hitter: D14.summaryOf(h.doc, B) } });
  const call = ad.call(callApp, { pitch_around: false, off_today: [], spot: null });
  check(call.ok && call.situation.pitcher.history && call.situation.hitter.history && call.history_dropped.length === 0, 'a call sends both summaries');

  console.log('5. Eye in the opponent CSV importer');
  const rows = PCImport.parseHitters('Name,Bats,Power,Contact,Speed,Eye\nA Hitter,L,3,1,2,3\nB Hitter,R,,,,u\nC Hitter,S,1,2,3,\n');
  check(rows[0].ratings && rows[0].ratings.eye === 3 && rows[0].ratings.power === 3 && rows[0].ratings.contact === 1, 'eye read like power and contact');
  check(rows[1].ratings && rows[1].ratings.eye === 'unknown', 'u = unknown');
  check(!rows[2].ratings || rows[2].ratings.eye === undefined, 'blank leaves it unset');

  console.log('6. The page carries the frozen engine, the adapter and the bundle\'s exact text');
  const page = fs.readFileSync(path.join(__dirname, 'dist', 'pitch-caller.html'), 'utf8');
  const eng = fs.readFileSync(path.join(__dirname, 'engine_v14.js'), 'utf8');
  check(page.includes(eng), 'engine_v14.js inlined whole');
  check(page.includes(fs.readFileSync(path.join(__dirname, 'engine_v14_adapter.js'), 'utf8')), 'the adapter inlined whole');
  check(page.includes(fs.readFileSync(path.join(__dirname, 'v14_data.js'), 'utf8')), 'v14_data.js inlined whole');
  const m = page.match(/var PC_V14_BUNDLE_TEXT = (".*?");\n/s);
  check(!!m && JSON.parse(m[1]) === BTEXT, 'the bundle text is byte for byte the file');
  check(!!m && E.load_bundle(JSON.parse(m[1])).hash === '09a3ab6a95e30123a7e323de9a7e12a1dbfc722982eabe0c1f8d47629014a25d', 'and loads with the frozen hash');

  console.log(fails ? `${fails} of ${n} FAILED` : `ALL ${n} V1.4 DATA CHECKS PASSED`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
