// V1.4 job 10d finish: B4 on NEW, re-run of job 10i's grid. Runs the text of v14/job10i/b4grid.js unchanged except that
// its two outputs go to v14/job10d_finish/ (b4grid.md, b4grid.json) and './common.js' is job 10i's. Then compares the
// per-cell numbers with v14/job10i/b4grid.json.
//   node v14/job10d_finish/b4grid_rerun.js --old-engine <OLD> --engine app/engine_v14.js --bundle app/engine_v14_bundle.json
'use strict';
const fs = require('fs');
const path = require('path');
const Module = require('module');
const src0 = path.join(__dirname, '..', 'job10i', 'b4grid.js');
let text = fs.readFileSync(src0, 'utf8');
const swaps = [["require('./common.js')", "require('../job10i/common.js')"]];
swaps.forEach(([a, b]) => { const k = text.split(a).length - 1; if (k !== 1) throw new Error(a + ' found ' + k + ' times'); text = text.split(a).join(b); });
const m = new Module(path.join(__dirname, 'b4grid_job10i_text.js'), module);
m.filename = path.join(__dirname, 'b4grid_job10i_text.js');               // __dirname of the text = v14/job10d_finish
m.paths = Module._nodeModulePaths(__dirname);
m._compile(text, m.filename);
const mine = JSON.parse(fs.readFileSync(path.join(__dirname, 'b4grid.json'), 'utf8'));
const theirs = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'job10i', 'b4grid.json'), 'utf8'));
const strip = (o) => { const c = JSON.parse(JSON.stringify(o)); delete c.header; delete c.run; return c; };
const same = JSON.stringify(strip(mine)) === JSON.stringify(strip(theirs));
console.log(`rerun's b4grid.json equal to v14/job10i/b4grid.json (run header left out): ${same ? 'ok' : 'DIFFERS'}`);
if (!same) {
  Object.keys(strip(mine)).forEach((k) => { if (JSON.stringify(strip(mine)[k]) !== JSON.stringify(strip(theirs)[k])) console.log('  differs in ' + k); });
  process.exitCode = 1;
}
