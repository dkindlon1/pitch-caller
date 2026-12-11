// V1.4 blind set: can anyone read which side is V1.4 without the phrase?
//
//   node v14/blind/blind_check.js
//
// What the page must hold: each situation's two calls and k (which of the two is V1.4's), because the page shows the score
// at the end and score.js checks it. Which 40 situations Drew sees, their order and the side (A or B) of each call come
// only from his phrase. These checks:
//  1. The page data names no engine and no source: every item has only the listed keys, every call only { p, i }, and the
//     data text has no engine, version, seed, spot or "real / thrown / actual" word.
//  2. Both calls look the same: list 1 both have Strike or Chase, list 2 both have none; the calls are in sorted order, so
//     their order says nothing.
//  3. The side of a call is set in one place, planList, from rnd(K, ...) with K = deriveKey(phrase); the page has no
//     Math.random and no other source of sides; engine names appear only on the results screen, after both lists.
//  4. No committed file other than the page lists a pool item (no id-to-engine table is in git): every file git tracks,
//     plus the new files in v14/blind, is searched for the pool item ids.
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { poolsOf } = require('./score.js');
const ROOT = path.join(__dirname, '..', '..');
const HTML = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const page = poolsOf(HTML);
let fails = 0;
const check = (name, ok, extra) => { console.log((ok ? '  ok   ' : '  FAIL ') + name + (extra ? ' (' + extra + ')' : '')); if (!ok) fails++; };

// ---- 1
const KEYS = ['id', 'i', 'top', 'o', 'bs', 'ct', 'd', 'p', 'b', 'ab', 'g', 'c', 'k'].sort().join();
const all = [].concat(page.data.lists[1], page.data.lists[2]);
check('page data: 800 items, each with only the situation keys, c and k', all.length === 800 && all.every((it) => Object.keys(it).sort().join() === KEYS));
check('every call is only { p, i }', all.every((it) => it.c.length === 2 && it.c.every((c) => Object.keys(c).sort().join() === 'i,p')));
const dataText = JSON.stringify(page.data);
const BAD = /v1\.?[34]|engine|\breal\b|thrown|actual|truth|\bseed|quad|spot|v13|v14|call14|call13|other_is/i;
const m = dataText.replace(/"format":"v14-blind-pools-1"/, '').match(BAD);
check('the data text has no engine, version, seed, spot or source word', !m, m ? 'found ' + m[0] : '');

// ---- 2
check('list 1: both calls show Strike or Chase', page.data.lists[1].every((it) => it.c.every((c) => c.i === 'Strike' || c.i === 'Chase')));
check('list 2: both calls show the pitch only', page.data.lists[2].every((it) => it.c.every((c) => c.i === null)));
const txt = (c) => c.p + (c.i ? ' | ' + c.i : '');
check('the two calls are in sorted order (their order tells nothing)', all.every((it) => txt(it.c[0]) < txt(it.c[1])));
const k1 = all.filter((it) => it.k === 1).length;
console.log(`  (k = 1 on ${k1} of 800 items: V1.4's call sorts second that often; the sides come from the phrase, not from k)`);

// ---- 3
const coreA = HTML.indexOf('<script id="core">'), coreB = HTML.indexOf('// ---- core end');
const core = HTML.slice(coreA, coreB), ui = HTML.slice(coreB);
check('no Math.random anywhere in the page', !/Math\.random/.test(HTML));
check('aIs (the side of a call) is set only in planList, from rnd(K, ...)', (HTML.match(/aIs:/g) || []).length === 1 &&
  /var flip = rnd\(K, 'side' \+ list, t\) < 0\.5;\s*\n\s*out\.push\(\{ item: pool\[idx\[t\]\], aIs: flip \? 1 : 0 \}\)/.test(core));
check('K comes only from deriveKey(phrase)', (ui.match(/\bK = (?!null)/g) || []).length === 1 && /\bK = deriveKey\(ph\);/.test(ui));
const rs = ui.indexOf('function results()'), re = ui.indexOf('start();', rs);
const names = [];
ui.split('\n').forEach((line, n) => { if (/V1\.[34]/.test(line)) names.push(n); });
const before = ui.slice(0, rs), after = ui.slice(re);
check('engine names appear only on the results screen', !/V1\.[34]/.test(before) && !/V1\.[34]/.test(after) && names.length > 0, names.length + ' lines, all in results()');
check('nothing in the page writes the phrase to storage or to the file', !/setItem\([^)]*\bph\b/.test(ui) && !/[{,]\s*phrase\s*:/.test(HTML) && /inp\.value = ''; ph = null;/.test(ui));

// ---- 4
const tracked = execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);
const extra = fs.readdirSync(__dirname).map((f) => path.posix.join('v14/blind', f)).filter((f) => tracked.indexOf(f) < 0 && fs.statSync(path.join(ROOT, f)).isFile());
const files = tracked.concat(extra).filter((f) => f !== 'v14/blind/index.html');
const ids = new RegExp('"(' + all.map((it) => it.id).join('|') + ')"');
const hits = [];
files.forEach((f) => {
  const p = path.join(ROOT, f);
  let st;
  try { st = fs.statSync(p); } catch (e) { return; }
  if (!st.isFile() || st.size > 50 * 1024 * 1024) return;
  const t = fs.readFileSync(p, 'latin1');
  if (ids.test(t)) hits.push(f);
});
check(`no other file (${files.length} searched) lists a pool item`, hits.length === 0, hits.join(', '));

console.log(fails ? `${fails} FAILED` : 'BLIND CHECK PASSED');
process.exitCode = fails ? 1 : 0;
