// V1.4 job BENCH: shared helpers. Take the engine, bundle and runner out of a bench page; load an engine from its text.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..', '..');
const START = '86803cf22f3ba418c3889baf8376a23bb09ed4d7';
const PATHS = {
  page: path.join(ROOT, 'app', 'engine_v14_bench.html'),
  engine: path.join(ROOT, 'app', 'engine_v14.js'),
  bundle: path.join(ROOT, 'app', 'engine_v14_bundle.json'),
};
const sha = (x) => crypto.createHash('sha256').update(x).digest('hex');
const git = (args) => execFileSync('git', args, { cwd: ROOT, maxBuffer: 1 << 28 }).toString('utf8');
const BOPEN = '<script type="application/json" id="bundle">';

// The builder writes: BOPEN + bundle + '</script>\n<script>\n' + engine + '\n</script>\n<script>' + runner + '</script>'
function pageParts(html) {
  const b0 = html.indexOf(BOPEN);
  if (b0 < 0 || html.indexOf(BOPEN, b0 + 1) >= 0) throw new Error('bundle element not found once');
  const b1 = html.indexOf('</script>', b0);
  const bundle = html.slice(b0 + BOPEN.length, b1);
  const EOPEN = '</script>\n<script>\n';
  if (html.slice(b1, b1 + EOPEN.length) !== EOPEN) throw new Error('engine element does not follow the bundle');
  const e0 = b1 + EOPEN.length;
  const e1 = html.indexOf('\n</script>\n<script>', e0);
  if (e1 < 0) throw new Error('end of the engine element not found');
  const engine = html.slice(e0, e1);
  const r0 = e1 + '\n</script>\n<script>'.length;
  const r1 = html.lastIndexOf('</script>');
  const runner = html.slice(r0, r1);
  return { bundle, engine, runner };
}
const codeVersion = (src) => { const m = src.match(/var CODE_VERSION = '([^']*)'/); return m ? m[1] : null; };
function loadText(src, btext) {
  const mod = { exports: {} };
  new Function('module', 'exports', src)(mod, mod.exports);                 // as app/engine_v14_test.js and v14/job10l/engines.js
  const E = mod.exports;
  return { E, B: E.load_bundle(btext) };
}
// both engines of this job: PAGE (taken out of the page's text) and FILE (app/engine_v14.js); same bundle text (the file's)
function load() {
  const html = fs.readFileSync(PATHS.page, 'utf8');
  const btext = fs.readFileSync(PATHS.bundle, 'utf8');
  const p = pageParts(html);
  return { PAGE: loadText(p.engine, btext), FILE: loadText(fs.readFileSync(PATHS.engine, 'utf8'), btext), parts: p };
}
const copy = (x) => JSON.parse(JSON.stringify(x));
const noCoach = () => ({ pitch_around: false, off_today: [], spot: null });
function runInfo() {
  return { page: sha(fs.readFileSync(PATHS.page)), engine: sha(fs.readFileSync(PATHS.engine)), bundle: sha(fs.readFileSync(PATHS.bundle)),
    commit: git(['rev-parse', 'HEAD']).trim() };
}
module.exports = { ROOT, START, PATHS, sha, git, pageParts, codeVersion, loadText, load, copy, noCoach, runInfo };
