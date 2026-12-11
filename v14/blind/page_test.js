// V1.4 blind set: checks of the page's own code (the core block of v14/blind/index.html, run here as it runs in the page).
//
//   node v14/blind/page_test.js
//
// The phrases are made up here at random (crypto.randomBytes) and live only in this process: they are never printed,
// logged or written, so nobody reading the output or the repo (reviewers included) is given a phrase.
//  1. The page's SHA-256 matches Node's on test strings (ASCII, accents, emoji, long).
//  2. Three made-up phrases: each gives 40 different situations per list, all from that list's pool; the three 40s differ
//     and so do their sides; the same phrase (also with other capitals and spaces) gives the same 40, order and sides.
//  3. Known answer: for phrase 1, answers are made so V1.4 is picked in exactly 27 of list 1 and 25 of list 2. The page's
//     answers file is written to a temp folder outside the repo and scored by score.js: 27 PASS and 25 NOT MET expected.
//     A copy with one call changed must be refused (exit 2).
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFileSync, spawnSync } = require('child_process');

const HTML = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const a = HTML.indexOf('<script id="core">'), b = HTML.indexOf('// ---- core end', a);
if (a < 0 || b < 0) throw new Error('core block not found');
const CORE = new Function(HTML.slice(a + '<script id="core">'.length, b) +
  '\nreturn { BUILD, N_SHOW, BAR, sha256, normPhrase, deriveKey, plan, planList, storeKey, phraseHash, callOf, scoreList, answersFile };')();
const { poolsOf } = require('./score.js');
const POOLS = poolsOf(HTML).data;

let fails = 0;
const check = (name, ok, extra) => { console.log((ok ? '  ok   ' : '  FAIL ') + name + (extra ? ' (' + extra + ')' : '')); if (!ok) fails++; };

// ---- 1
const tests = ['', 'abc', 'blind set', 'Café crème', 'pitch ⚾ and 😀', 'x'.repeat(1000)];
check('SHA-256 matches Node on ' + tests.length + ' strings', tests.every((s) => CORE.sha256(s) === crypto.createHash('sha256').update(s, 'utf8').digest('hex')));
check('build id in the page is the pools hash', CORE.BUILD === crypto.createHash('sha256').update(JSON.stringify(POOLS)).digest('hex').slice(0, 16));

// ---- 2
const words = () => Array.from({ length: 3 }, () => crypto.randomBytes(5).toString('hex')).join(' ');
const phrases = [words(), words(), words()];
const t0 = Date.now();
const keys = phrases.map((p) => CORE.deriveKey(p));
console.log(`  (three keys derived in ${Date.now() - t0} ms)`);
const plans = keys.map((K) => CORE.plan(K, POOLS));
const ids = (pl, l) => pl[l].map((x) => x.item.id);
const sides = (pl, l) => pl[l].map((x) => x.aIs).join('');
[1, 2].forEach((l) => {
  const ok = plans.every((pl) => {
    const s = new Set(ids(pl, l));
    return pl[l].length === 40 && s.size === 40 && ids(pl, l).every((id) => POOLS.lists[l].some((it) => it.id === id));
  });
  check(`list ${l}: each phrase gives 40 different situations from the list's pool`, ok);
  for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) {
    const A = new Set(ids(plans[i], l)), common = ids(plans[j], l).filter((x) => A.has(x)).length;
    check(`list ${l}: phrases ${i + 1} and ${j + 1} give different 40s`, common < 40, `${common} of 40 in common`);
    check(`list ${l}: phrases ${i + 1} and ${j + 1} give different orders and sides`, ids(plans[i], l).join() !== ids(plans[j], l).join() && sides(plans[i], l) !== sides(plans[j], l));
  }
  plans.forEach((pl, i) => {
    const n1 = pl[l].filter((x) => x.aIs === 1).length;
    console.log(`  list ${l}, phrase ${i + 1}: V1.4 shown as A in ${pl[l].filter((x) => x.aIs === x.item.k).length} of 40 (sides flipped on ${n1})`);
  });
});
const again = CORE.plan(CORE.deriveKey(phrases[0]), POOLS);
check('the same phrase gives the same 40s, order and sides', JSON.stringify(again) === JSON.stringify(plans[0]));
const messy = '  ' + phrases[0].toUpperCase().split(' ').join('   ') + ' ';
check('other capitals and extra spaces give the same plan', JSON.stringify(CORE.plan(CORE.deriveKey(messy), POOLS)) === JSON.stringify(plans[0]));
check('store keys and phrase hashes differ between phrases', new Set(keys.map(CORE.storeKey)).size === 3 && new Set(keys.map(CORE.phraseHash)).size === 3);
check('the phrase hash is not a plain hash of the phrase', keys.every((K, i) => CORE.phraseHash(K) !== CORE.sha256(phrases[i]) && CORE.phraseHash(K) !== CORE.sha256(CORE.normPhrase(phrases[i]))));

// side balance over many random keys: V1.4 on side A about half the time, and every pool item gets used
{
  let tot = 0, sq = 0, n = 0;
  const used = new Set();
  for (let r = 0; r < 2000; r++) {
    const pl2 = CORE.plan(crypto.randomBytes(32).toString('hex'), POOLS);
    [1, 2].forEach((l) => { const c = pl2[l].filter((x) => x.aIs === x.item.k).length; tot += c; sq += c * c; n++; pl2[l].forEach((x) => used.add(x.item.id)); });
  }
  const mean = tot / n, sd = Math.sqrt(sq / n - mean * mean);
  check('2,000 random keys: V1.4 on side A 20 of 40 on average, spread near a fair coin\'s 3.16, every item used',
    Math.abs(mean - 20) < 0.3 && Math.abs(sd - 3.16) < 0.3 && used.size === 800, `mean ${mean.toFixed(2)}, spread ${sd.toFixed(2)}, ${used.size} items used`);
}

// ---- 3
const pl = plans[0], want = { 1: 27, 2: 25 };
const st = { build: CORE.BUILD, choices: { 1: [], 2: [] }, done: true, finished_at: '2026-12-10T00:00:00.000Z' };
[1, 2].forEach((l) => {
  pl[l].forEach((x, t) => {
    const v14Side = x.aIs === x.item.k ? 'A' : 'B';
    st.choices[l][t] = t < want[l] ? v14Side : (v14Side === 'A' ? 'B' : 'A');
  });
});
const file = CORE.answersFile(keys[0], pl, st);
check('the page scores the made-up answers 27 and 25', file.page_score.list1 === 27 && file.page_score.list2 === 25, `${file.page_score.list1}, ${file.page_score.list2}`);
check('the answers file holds no phrase', phrases.every((p) => !JSON.stringify(file).includes(p) && !JSON.stringify(file).toLowerCase().includes(p.split(' ')[0])));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'v14blind-'));
const f1 = path.join(tmp, 'answers.json');
fs.writeFileSync(f1, JSON.stringify(file, null, 1));
const r1 = spawnSync(process.execPath, [path.join(__dirname, 'score.js'), f1], { encoding: 'utf8' });
console.log(r1.stdout.trim().split('\n').map((x) => '    ' + x).join('\n'));
check('score.js: list 1 27 of 40 PASS, list 2 25 of 40 NOT MET, exit 0', r1.status === 0 && /List 1 .*: V1\.4 picked in 27 of 40; bar 26 of 40: PASS/.test(r1.stdout) && /List 2 .*: V1\.4 picked in 25 of 40; bar 26 of 40: NOT MET/.test(r1.stdout));
const bad = JSON.parse(JSON.stringify(file));
bad.lists[1][0].A = { p: bad.lists[1][0].A.p === 'Fastball' ? 'Slider' : 'Fastball', i: bad.lists[1][0].A.i };
const f2 = path.join(tmp, 'answers_bad.json');
fs.writeFileSync(f2, JSON.stringify(bad));
const r2 = spawnSync(process.execPath, [path.join(__dirname, 'score.js'), f2], { encoding: 'utf8' });
check('score.js refuses a file with a changed call (exit 2)', r2.status === 2);
fs.rmSync(tmp, { recursive: true, force: true });

console.log(fails ? `${fails} FAILED` : 'ALL PAGE CHECKS PASSED');
process.exitCode = fails ? 1 : 0;
