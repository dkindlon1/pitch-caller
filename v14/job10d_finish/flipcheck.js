// V1.4 job 10d finish, pass rule 6: every edit of every flip is found exactly once in OLD and in NEW, and every flipped
// text differs from its engine. The flipped texts are written under $PITCHIQ_DATA/fits/v14/job10d_finish/flipped/ for the
// record (never in the repo). Also checks that OLD's file is 677976a7's engine and that every flipped text loads the bundle.
//   node v14/job10d_finish/flipcheck.js > v14/job10d_finish/flipcheck.txt
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const F = require('./flips.js');
const ROOT = path.join(__dirname, '..', '..');
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const oldGit = execFileSync('git', ['show', '677976a7:app/engine_v14.js'], { cwd: ROOT, maxBuffer: 1 << 28 });
if (!fs.existsSync(F.PATHS.OLD())) { fs.mkdirSync(path.dirname(F.PATHS.OLD()), { recursive: true }); fs.writeFileSync(F.PATHS.OLD(), oldGit); }
const oldOk = sha(fs.readFileSync(F.PATHS.OLD())) === sha(oldGit);
console.log(`OLD file ${F.PATHS.OLD()} sha256 ${sha(fs.readFileSync(F.PATHS.OLD()))} = git show 677976a7: ${oldOk ? 'ok' : 'FAIL'}`);
console.log(`NEW file app/engine_v14.js sha256 ${sha(fs.readFileSync(F.PATHS.NEW()))}`);
const out = path.join(F.dataDir(), 'flipped');
fs.mkdirSync(out, { recursive: true });
let bad = oldOk ? 0 : 1;
['OLD', 'NEW'].forEach((e) => {
  const text = fs.readFileSync(F.PATHS[e](), 'utf8');
  F.FLIPS.forEach((f) => {
    const counts = f.edits.map(([from]) => text.split(from).length - 1);
    let msg = '';
    try {
      const { src } = F.flipSource(F.PATHS[e](), f.id);
      const en = F.loadText(src, F.PATHS.bundle());
      const p = path.join(out, `${e}_flip${f.id}.js`);
      fs.writeFileSync(p, src);
      msg = `differs: ${src !== text}; loads bundle ${en.B.hash.slice(0, 8)}; sha256 ${sha(src)}; saved ${p}`;
      if (src === text) bad++;
    } catch (err) { msg = 'FAIL ' + err.message; bad++; }
    if (counts.some((k) => k !== 1)) bad++;
    console.log(`${e}+${f.id}: edits found ${counts.join(', ')} time(s); ${msg}`);
  });
});
console.log(bad ? `FAIL (${bad})` : 'pass rule 6: ok (every edit found exactly once in OLD and NEW; every flipped text differs and loads)');
if (bad) process.exitCode = 1;
