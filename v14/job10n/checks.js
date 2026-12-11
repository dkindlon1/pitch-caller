// V1.4 job 10n (shape of v14/job10m/checks.js): pass rule 2.
//   node v14/job10n/checks.js   -> prints; writes nothing
// (1) tests 19 and 20: their text in app/engine_v14_test.js is the same as at START;
// (2) app/engine.js sha256 at START and now;
// (3) the bundle: START's bundle (git show START:app/engine_v14_bundle.json) against the file now: every top-level field
//     but hash and base_pooled canonical-equal (sorted keys, parsed numbers); base_pooled the only added field; 12 counts
//     (the bundle's count_groups keys) of 6 finite numbers each, each row summing to 1 within 1e-12; the stored hash checked
//     by START's own load_bundle (it refuses a bundle whose hash does not match its text);
// (4) START's engine on START's bundle and on the new bundle gives the same output apart from bundle_hash, on the 42
//     read-through rows (built as v14/job10n/readthrough.js builds them, seed 20261205, each row's coach choices) and on
//     2,000 situations of the test file's generator (rngFrom(20261211), each with its own coach choices and seed; an error
//     must be the same error on both).
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const X = require('./engines.js');
const lib = require('../job10e/lib.js');
const { build, SEED } = require('../job10e/cases10e.js');
const ROOT = X.ROOT;
const git = (args) => execFileSync('git', args, { cwd: ROOT, maxBuffer: 1 << 28 }).toString('utf8');
const block = (t, a, b) => { const i = t.indexOf(a), j = t.indexOf(b); if (i < 0 || j < 0 || j < i) throw new Error('block not found: ' + a); return t.slice(i, j); };
const now = fs.readFileSync(path.join(ROOT, 'app', 'engine_v14_test.js'), 'utf8'), then = git(['show', `${X.START}:app/engine_v14_test.js`]);
const B19 = ['// 19 ----', '// 20 ----'], B20 = ['// 20 ----', '// 21 ----'];
const ok19 = block(now, ...B19) === block(then, ...B19), ok20 = block(now, ...B20) === block(then, ...B20);
console.log(`test 19 text same as START: ${ok19} ${block(now, ...B19).length} chars`);
console.log(`test 20 text same as START: ${ok20} ${block(now, ...B20).length} chars`);
const ENGJS = '6ed771bb43f6381dffb24fa06ae9deee6968e19c2d632dbdae17514a9bdf0165';
const esha = X.fileSha(path.join(ROOT, 'app', 'engine.js'));
const eStart = X.sha(execFileSync('git', ['show', `${X.START}:app/engine.js`], { cwd: ROOT, maxBuffer: 1 << 28 }));
const okE = esha === ENGJS && eStart === ENGJS;
console.log(`app/engine.js sha256 now ${esha}, at START ${eStart}: ${okE ? 'unchanged' : 'CHANGED'}`);

// (3) the bundle
const OLD_TEXT = git(['show', `${X.START}:app/engine_v14_bundle.json`]);
const NEW_TEXT = fs.readFileSync(X.PATHS.bundle(), 'utf8');
const OLD = JSON.parse(OLD_TEXT), NEW = JSON.parse(NEW_TEXT);
const sorted = (o) => (Array.isArray(o) ? '[' + o.map(sorted).join(',') + ']' : o && typeof o === 'object'
  ? '{' + Object.keys(o).sort().map((k) => JSON.stringify(k) + ':' + sorted(o[k])).join(',') + '}' : JSON.stringify(o));
const oldKeys = Object.keys(OLD).sort(), newKeys = Object.keys(NEW).sort();
const added = newKeys.filter((k) => oldKeys.indexOf(k) < 0), removed = oldKeys.filter((k) => newKeys.indexOf(k) < 0);
const differ = oldKeys.filter((k) => k !== 'hash' && newKeys.indexOf(k) >= 0 && sorted(OLD[k]) !== sorted(NEW[k]));
const counts = Object.keys(OLD.count_groups).sort();
const bp = NEW.base_pooled || {};
const rowBad = counts.filter((c) => !Array.isArray(bp[c]) || bp[c].length !== 6 || bp[c].some((x) => typeof x !== 'number' || !isFinite(x) || x <= 0)
  || Math.abs(bp[c].reduce((a, x) => a + x, 0) - 1) > 1e-12);
const extraCounts = Object.keys(bp).filter((c) => counts.indexOf(c) < 0);
let hashOk = false, hashErr = '';
const ST_NEW = (() => { try { const en = X.loadOne('START', NEW_TEXT); hashOk = en.B.hash === NEW.hash; return en; } catch (e) { hashErr = e.message; return null; } })();
const ST_OLD = X.loadOne('START', OLD_TEXT);
const okB = added.length === 1 && added[0] === 'base_pooled' && removed.length === 0 && differ.length === 0 && rowBad.length === 0
  && extraCounts.length === 0 && counts.length === 12 && hashOk;
console.log(`bundle: START own hash ${OLD.hash} (file sha256 ${X.sha(OLD_TEXT)}); now own hash ${NEW.hash} (file sha256 ${X.sha(NEW_TEXT)})`);
console.log(`bundle: fields added ${JSON.stringify(added)}, removed ${JSON.stringify(removed)}, other fields not canonical-equal to START's ${JSON.stringify(differ)}`);
console.log(`bundle: base_pooled ${counts.length} counts, rows bad ${JSON.stringify(rowBad)}, extra keys ${JSON.stringify(extraCounts)}; row sums ${counts.map((c) => (bp[c] || []).reduce((a, x) => a + x, 0)).map((x) => x.toFixed(15)).join(' ')}`);
console.log(`bundle: hash checked by START's load_bundle: ${hashOk ? 'ok' : 'FAIL ' + hashErr}`);
console.log(`bundle: ${okB ? 'only base_pooled added' : 'NOT ONLY base_pooled added'}`);

// (4) START's engine on both bundles
const noBh = (r) => { const o = X.copy(r); delete o.bundle_hash; return JSON.stringify(o); };
let rtSame = 0, rtDiff = 0, rnSame = 0, rnDiff = 0, rnErr = 0;
if (ST_NEW) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'job10n-367c4b72-'));
  const LOG_ENGINE = '367c4b7299d1ed2a89ae125b0bedc1c0837265e1';
  fs.writeFileSync(path.join(tmp, 'engine_v14.js'), git(['show', `${LOG_ENGINE}:app/engine_v14.js`]));
  fs.writeFileSync(path.join(tmp, 'engine_v14_bundle.json'), git(['show', `${LOG_ENGINE}:app/engine_v14_bundle.json`]));
  const rows = build(lib.loadEngine(path.join(tmp, 'engine_v14.js'), path.join(tmp, 'engine_v14_bundle.json'), 'on'));
  rows.forEach((row) => {
    const a = ST_OLD.E.call_v14(X.copy(row.s), ST_OLD.B, SEED, X.copy(row.coach)), b = ST_NEW.E.call_v14(X.copy(row.s), ST_NEW.B, SEED, X.copy(row.coach));
    if (noBh(a) === noBh(b)) rtSame++; else rtDiff++;
  });
  const r = lib.GEN.rngFrom(20261211);
  for (let i = 0; i < 2000; i++) {
    const { s, coach, seed } = lib.GEN.randomSituation(r);
    let a, b, ea = null, eb = null;
    try { a = noBh(ST_OLD.E.call_v14(X.copy(s), ST_OLD.B, seed, X.copy(coach))); } catch (e) { ea = e.message; }
    try { b = noBh(ST_NEW.E.call_v14(X.copy(s), ST_NEW.B, seed, X.copy(coach))); } catch (e) { eb = e.message; }
    if (ea !== null || eb !== null) { rnErr++; if (ea === eb) rnSame++; else rnDiff++; } else if (a === b) rnSame++; else rnDiff++;
  }
}
const okS = !!ST_NEW && rtDiff === 0 && rtSame === 42 && rnDiff === 0 && rnSame === 2000;
console.log(`START's engine on START's bundle vs the new bundle (all but bundle_hash): read-through ${rtSame} same, ${rtDiff} differ; 2,000 random situations ${rnSame} same (${rnErr} the same error on both), ${rnDiff} differ: ${okS ? 'same' : 'DIFFER'}`);
console.log(`commit ${git(['rev-parse', 'HEAD']).trim()}`);
if (!(ok19 && ok20 && okE && okB && okS)) process.exitCode = 1;
