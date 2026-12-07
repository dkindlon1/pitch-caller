// V1.4 job 10d: the three engines compared in the checks: job 7 (71cc142), job 9c (e661f57d), this job (working tree).
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
function fromGit(commit) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `job10d-${commit}-`));
  const show = (f) => execFileSync('git', ['show', `${commit}:${f}`], { cwd: ROOT, maxBuffer: 1 << 28 }).toString('utf8');
  fs.writeFileSync(path.join(tmp, 'engine_v14.js'), show('app/engine_v14.js'));
  const E = require(path.join(tmp, 'engine_v14.js'));
  return { E, B: E.load_bundle(show('app/engine_v14_bundle.json')) };
}
const now = () => {
  const E = require(path.join(ROOT, 'app', 'engine_v14.js'));
  return { E, B: E.load_bundle(fs.readFileSync(path.join(ROOT, 'app', 'engine_v14_bundle.json'), 'utf8')) };
};
module.exports = function engines() {
  return [Object.assign({ name: 'job 7', commit: '71cc142' }, fromGit('71cc142')),
    Object.assign({ name: 'job 9c', commit: 'e661f57d' }, fromGit('e661f57d')),
    Object.assign({ name: 'job 10d', commit: 'working tree' }, now())];
};
