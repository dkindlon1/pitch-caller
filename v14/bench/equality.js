// V1.4 job BENCH, pass rules 1 and 6: the page inlines today's engine and bundle byte for byte; the old page did not.
//   node v14/bench/equality.js  -> prints; writes v14/bench/equality.txt
'use strict';
const fs = require('fs');
const path = require('path');
const L = require('./lib.js');

const html = fs.readFileSync(L.PATHS.page, 'utf8');
const eng = fs.readFileSync(L.PATHS.engine, 'utf8');
const bun = fs.readFileSync(L.PATHS.bundle, 'utf8');
const p = L.pageParts(html);
const old = L.git(['show', `${L.START}:app/engine_v14_bench.html`]);
const po = L.pageParts(old);
const out = [];
const say = (s) => { out.push(s); console.log(s); };
const okE = p.engine === eng, okB = p.bundle === bun, cvPage = L.codeVersion(p.engine), cvFile = L.codeVersion(eng), okV = cvPage === cvFile && cvPage !== null;
say(`page sha256 ${L.sha(html)} (${Buffer.byteLength(html)} bytes); commit ${L.runInfo().commit}`);
say(`page's engine sha256 ${L.sha(p.engine)} (${Buffer.byteLength(p.engine)} bytes); app/engine_v14.js sha256 ${L.sha(eng)} (${Buffer.byteLength(eng)} bytes): ${okE ? 'byte for byte equal' : 'DIFFERENT'}`);
say(`page's bundle sha256 ${L.sha(p.bundle)} (${Buffer.byteLength(p.bundle)} bytes); app/engine_v14_bundle.json sha256 ${L.sha(bun)} (${Buffer.byteLength(bun)} bytes): ${okB ? 'byte for byte equal' : 'DIFFERENT'}`);
say(`CODE_VERSION in the page '${cvPage}', in app/engine_v14.js '${cvFile}': ${okV ? 'same' : 'DIFFERENT'}`);
const okOld = po.engine !== eng;
say(`old page (START ${L.START.slice(0, 8)}) sha256 ${L.sha(old)}; its engine sha256 ${L.sha(po.engine)}: ${okOld ? 'not the current engine' : 'SAME AS THE CURRENT ENGINE'}; its bundle ${po.bundle === bun ? 'equals' : 'differs from'} the current bundle`);
const cvOld = L.codeVersion(po.engine);
say(`CODE_VERSION diff, old page -> new page:\n- var CODE_VERSION = '${cvOld}';\n+ var CODE_VERSION = '${cvPage}';`);
const pass = okE && okB && okV && okOld;
say(`pass rules 1 and 6: ${pass ? 'ok' : 'FAIL'}`);
fs.writeFileSync(path.join(__dirname, 'equality.txt'), out.join('\n') + '\n');
if (!pass) process.exitCode = 1;
