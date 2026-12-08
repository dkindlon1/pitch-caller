// V1.4 job 10e2 (measuring only): the four versions' engine texts, written outside the repo for the record.
//   node v14/job10e2/variants.js --engine app/engine_v14.js --bundle app/engine_v14_bundle.json --out "$J/engines"
// For each of on, off, none, startlabel: writes lib.variantSource(...).src to <out>/engine_v14_<variant>.js, loads that
// copy the way lib.loadEngine does (new Function over its text), and prints the copy's sha256 and the sha256 of the text
// lib.loadEngine uses; "ok" when they match for all four and every copy loads (pass rule 4, first half). Writes nothing in
// the repo; the diff against app/engine_v14.js is run by the builder (prompt step 2).
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const lib = require('../job10e/lib.js');

const A = {};
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i += 2) {
  if (!argv[i].startsWith('--') || i + 1 >= argv.length) throw new Error('usage: --engine F --bundle F --out <dir>');
  A[argv[i].slice(2)] = argv[i + 1];
}
['engine', 'bundle', 'out'].forEach((k) => { if (!A[k]) throw new Error('--' + k + ' is required'); });
if (path.resolve(A.out).startsWith(path.resolve(lib.ROOT) + path.sep)) throw new Error('--out must be outside the repo');
fs.mkdirSync(A.out, { recursive: true });
const sha = (x) => crypto.createHash('sha256').update(x).digest('hex');

let ok = true;
console.log(`engine ${A.engine} sha256 ${sha(fs.readFileSync(A.engine))}`);
lib.VARIANT_NAMES.forEach((v) => {
  const { src, edits } = lib.variantSource(A.engine, v);
  const f = path.join(A.out, `engine_v14_${v}.js`);
  fs.writeFileSync(f, src);
  const copyText = fs.readFileSync(f, 'utf8');
  // load the copy the way lib.loadEngine does
  const mod = { exports: {} };
  new Function('module', 'exports', copyText)(mod, mod.exports);
  const B = mod.exports.load_bundle(fs.readFileSync(A.bundle, 'utf8'));
  const loads = !!(B.hash && mod.exports.call_v14);
  const hCopy = sha(fs.readFileSync(f)), hMem = sha(Buffer.from(src, 'utf8'));
  const same = hCopy === hMem && loads;
  if (!same) ok = false;
  console.log(`${v}: copy ${path.basename(f)} sha256 ${hCopy}; in-memory text sha256 ${hMem}; ${edits.length} line edit(s); loads ${loads}; ${same ? 'same' : 'DIFFERENT'}`);
});
console.log(ok ? 'ok' : 'FAIL');
if (!ok) process.exitCode = 1;
