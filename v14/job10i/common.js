// V1.4 job 10i: helpers shared by this job's scripts. Nothing here changes a file in the repo.
//   instrumented(enginePath, bundlePath, variant): the engine's text (lib.variantSource) with one line added to its
//     result, draw.pool_check = the pool the engine drew from (pitch|intent, in order); read-only, for the poolOf checks
//   starterSet(d): close calls that start a setup not used against him; keeps(d, pool): the pool holds a non-starter
//   strip(res): the result as JSON without code_version (old and new engines share the bundle)
'use strict';
const fs = require('fs');
const crypto = require('crypto');
const lib = require('../job10e/lib.js');

const DRAW_LINE = '    draw: { seed: seed, u: u, close: closeOut, among: among, used: whySetup.used },';
function instrumented(enginePath, bundlePath, variant) {
  const { src } = lib.variantSource(enginePath, variant || 'on');
  const k = src.split(DRAW_LINE).length - 1;
  if (k !== 1) throw new Error('the draw line is found ' + k + ' times, not once');
  const src2 = src.replace(DRAW_LINE, DRAW_LINE.replace('used: whySetup.used }', "used: whySetup.used, pool_check: pool.map(function (c) { return c.pitch + '|' + c.intent; }) }"));
  const mod = { exports: {} };
  new Function('module', 'exports', src2)(mod, mod.exports);
  const E = mod.exports;
  return { E, B: E.load_bundle(fs.readFileSync(bundlePath, 'utf8')) };
}
const starterSet = (d) => { const used = new Set(d.used || []); return d.close.filter((c) => c.starts.some((n) => !used.has(n))); };
const keeps = (d, pool) => d.among === 'starts' && pool.some((c) => starterSet(d).indexOf(c) < 0);
const copy = (x) => JSON.parse(JSON.stringify(x));
const strip = (res) => { const o = copy(res); delete o.code_version; return JSON.stringify(o); };
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const fileSha = (p) => sha(fs.readFileSync(p));
const key = (c) => c.pitch + '|' + c.intent;
function argsOf(names) {
  const A = {};
  const argv = process.argv.slice(2);
  for (let i = 0; i < argv.length; i += 2) {
    if (!argv[i].startsWith('--') || i + 1 >= argv.length) throw new Error('usage: ' + names.map((n) => '--' + n + ' X').join(' '));
    A[argv[i].slice(2)] = argv[i + 1];
  }
  names.forEach((k) => { if (!A[k]) throw new Error('--' + k + ' is required'); });
  return A;
}
module.exports = { instrumented, starterSet, keeps, copy, strip, sha, fileSha, key, argsOf };
