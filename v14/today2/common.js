// Report T2 (today's sizes): the engine and the four bundles every script of this report runs.
//   START bundle = app/engine_v14_bundle.json (unchanged); variants = $PITCHIQ_DATA/fits/v14/today2/bundle_<size>.json
//   written by v14/today2/variants.py (their file sha256 must match v14/today2/variants.json). The engine is
//   app/engine_v14.js (START's, job 10o's), loaded from its text as v14/job10o/engines.js does. Each bundle is loaded with
//   that engine's own load_bundle (its hash check: PASS_RULES.md check 2).
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..', '..');
const START = 'bd2a4a70b290a16d70f3f0fa5099d7e7923f601b';
const START_BUNDLE_SHA = 'c58e945486dd41c63002af715e479d597ffd1c813aeae46371efafa23b506717';
const SIZES = ['measured', '2x', 'one'];
const SIZE_WORDS = { measured: 'measured', '2x': '2x', one: 'one-for-one' };
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const copy = (x) => JSON.parse(JSON.stringify(x));
const ck = (c) => c.pitch + '|' + c.intent + '|' + c.spot;
const noCoach = () => ({ pitch_around: false, off_today: [], spot: null });
function dataDir() {
  if (!process.env.PITCHIQ_DATA) throw new Error('PITCHIQ_DATA is not set');
  return path.join(process.env.PITCHIQ_DATA, 'fits', 'v14', 'today2');
}
const enginePath = () => path.join(ROOT, 'app', 'engine_v14.js');
const startBundlePath = () => path.join(ROOT, 'app', 'engine_v14_bundle.json');
const variantPath = (v) => path.join(dataDir(), 'bundle_' + v + '.json');
function load() {
  const src = fs.readFileSync(enginePath(), 'utf8');
  const mod = { exports: {} };
  new Function('module', 'exports', src)(mod, mod.exports);
  const E = mod.exports;
  const st = fs.readFileSync(startBundlePath(), 'utf8');
  if (sha(st) !== START_BUNDLE_SHA) throw new Error('app/engine_v14_bundle.json is not START\'s');
  const rep = JSON.parse(fs.readFileSync(path.join(__dirname, 'variants.json'), 'utf8'));
  const B = { START: E.load_bundle(st) };
  SIZES.forEach((v) => {
    const t = fs.readFileSync(variantPath(v), 'utf8');
    if (sha(t) !== rep.variants[v].file_sha256) throw new Error('variant ' + v + ' is not the one variants.py wrote');
    B[v] = E.load_bundle(t);
    if (B[v].pieces.p2_ball !== rep.variants[v].p2_ball) throw new Error('variant ' + v + ': p2_ball differs');
  });
  return { E, B, engine_sha: sha(src) };
}
function runInfo() {
  const rep = JSON.parse(fs.readFileSync(path.join(__dirname, 'variants.json'), 'utf8'));
  return { engine: sha(fs.readFileSync(enginePath())), bundle: sha(fs.readFileSync(startBundlePath())),
    variants: Object.fromEntries(SIZES.map((v) => [v, rep.variants[v].file_sha256])),
    commit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT }).toString().trim() };
}
module.exports = { ROOT, START, SIZES, SIZE_WORDS, sha, copy, ck, noCoach, dataDir, load, runInfo };
