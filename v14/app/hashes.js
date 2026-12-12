// Frozen-engine check for the app hookup (docs/PLAN_v14_app_hookup_2026-12-11.md): prints app/engine_v14.js's sha256
// and the bundle's own hash, and exits 1 if either differs from the values recorded in v14/loop/SUMMARY.md at the
// second freeze (tag v14-engine-frozen-2).
//   node v14/app/hashes.js [label]
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const root = path.join(__dirname, '..', '..');
const WANT_ENGINE = 'db308edfe375b4420271664559a3b2f85a865bca7d4cac1384b80d414ac48ca0';
const WANT_BUNDLE = '09a3ab6a95e30123a7e323de9a7e12a1dbfc722982eabe0c1f8d47629014a25d';
const WANT_BUNDLE_FILE = 'cbe488ab24fe2c54afbda71333307fb031c3ed51033f46bb0f32b415e0dc7705';
const eng = fs.readFileSync(path.join(root, 'app', 'engine_v14.js'));
const bun = fs.readFileSync(path.join(root, 'app', 'engine_v14_bundle.json'));
const se = crypto.createHash('sha256').update(eng).digest('hex');
const sbf = crypto.createHash('sha256').update(bun).digest('hex');
const own = JSON.parse(bun.toString('utf8')).hash;
const label = process.argv[2] ? ' (' + process.argv[2] + ')' : '';
console.log('frozen check' + label);
console.log('  app/engine_v14.js sha256        ' + se + (se === WANT_ENGINE ? '  same' : '  CHANGED'));
console.log('  bundle own hash                 ' + own + (own === WANT_BUNDLE ? '  same' : '  CHANGED'));
console.log('  bundle file sha256              ' + sbf + (sbf === WANT_BUNDLE_FILE ? '  same' : '  CHANGED'));
if (se !== WANT_ENGINE || own !== WANT_BUNDLE || sbf !== WANT_BUNDLE_FILE) { console.log('FROZEN ENGINE OR BUNDLE CHANGED: stop and report'); process.exit(1); }
console.log('  engine and bundle unchanged');
