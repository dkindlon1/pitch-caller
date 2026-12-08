// V1.4 job 10d, after review (reads only): row 27's legal calls ranked by value on the new engine (same build as v14/job10d/notes.js)
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const { build, SEED } = require(ROOT + '/v14/job10e/cases10e.js');
const NE = require(ROOT + '/app/engine_v14.js');
const en = { E: NE, B: NE.load_bundle(fs.readFileSync(ROOT + '/app/engine_v14_bundle.json', 'utf8')) };
const rows = build(en);
const row = rows[26];
const r = en.E.call_v14(JSON.parse(JSON.stringify(row.s)), en.B, SEED, row.coach);
console.log('row', row.n, row.title, 'call', r.call.pitch, r.call.intent, '|', r.why.line);
r.values.filter((v) => v.legal).sort((a, b) => b.value - a.value).slice(0, 5).forEach((v, i) => console.log(i + 1, v.pitch, v.intent, v.value.toFixed(6)));
