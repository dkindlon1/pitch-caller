// A1: the frozen engine and bundle, checked against v14/loop/SUMMARY.md (round 7 step B). Exit 1 on any difference.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.join(__dirname, '..', '..', '..');
const E = require(path.join(root, 'app', 'engine_v14.js'));
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(path.join(root, p))).digest('hex');
const want = { engine: 'db308edfe375b4420271664559a3b2f85a865bca7d4cac1384b80d414ac48ca0', bundleOwn: '09a3ab6a95e30123a7e323de9a7e12a1dbfc722982eabe0c1f8d47629014a25d',
  bundleFile: 'cbe488ab24fe2c54afbda71333307fb031c3ed51033f46bb0f32b415e0dc7705' };
const got = { engine: sha('app/engine_v14.js'), bundleOwn: E.load_bundle(fs.readFileSync(path.join(root, 'app', 'engine_v14_bundle.json'), 'utf8')).hash,
  bundleFile: sha('app/engine_v14_bundle.json') };
let bad = 0;
for (const k of Object.keys(want)) { const ok = want[k] === got[k]; if (!ok) bad++; console.log(`${ok ? 'same' : 'DIFFERENT'}  ${k.padEnd(10)} ${got[k]}`); }
console.log(bad ? 'HASHES CHANGED' : 'engine and bundle unchanged');
process.exit(bad ? 1 : 0);
