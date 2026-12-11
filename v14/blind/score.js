// V1.4 blind set: score Drew's answers file against the bar.
//
//   node v14/blind/score.js <answers.json> [page.html]      (page defaults to v14/blind/index.html)
//
// It does not trust the page's own score. For every answer it finds the situation in the page's pools by id, checks that
// the A and B calls in the file are exactly that situation's two calls, and counts the answer for V1.4 when the chosen
// call is the situation's call k. Pass bar: V1.4 picked in at least 26 of 40 on each list (plan step 6). Exit 0 when the
// file scores cleanly (pass or not), 2 when the file is not a complete, valid answers file for this page.
'use strict';
const fs = require('fs');
const path = require('path');
const BAR = 26, N = 40;

function poolsOf(html) {
  const a = html.indexOf('<script id="pools" type="application/json">'), b = html.indexOf('</script>', a);
  if (a < 0 || b < 0) throw new Error('no pools in the page');
  const data = JSON.parse(html.slice(a + '<script id="pools" type="application/json">'.length, b));
  const m = html.match(/var BUILD = '([0-9a-f]{16})';/);
  if (!m) throw new Error('no build id in the page');
  return { data, build: m[1] };
}
const same = (x, y) => x && y && x.p === y.p && (x.i || null) === (y.i || null);

function score(answers, page) {
  const errs = [];
  if (answers.format !== 'v14-blind-answers-1') errs.push('not an answers file (format ' + answers.format + ')');
  if (answers.build !== page.build) errs.push(`answers are for page build ${answers.build}, this page is ${page.build}`);
  if (!/^[0-9a-f]{64}$/.test(answers.phrase_hash || '')) errs.push('no phrase hash');
  const out = { phrase_hash: answers.phrase_hash, lists: {} };
  [1, 2].forEach((list) => {
    const pool = {};
    (page.data.lists[list] || []).forEach((it) => { pool[it.id] = it; });
    const rows = (answers.lists || {})[list] || [];
    if (rows.length !== N) errs.push(`list ${list}: ${rows.length} answers, need ${N}`);
    const seen = new Set();
    let picked = 0;
    rows.forEach((r, t) => {
      const it = pool[r.id];
      if (!it) { errs.push(`list ${list} #${t + 1}: unknown situation ${r.id}`); return; }
      if (seen.has(r.id)) errs.push(`list ${list}: ${r.id} twice`);
      seen.add(r.id);
      const ok = (same(r.A, it.c[0]) && same(r.B, it.c[1])) || (same(r.A, it.c[1]) && same(r.B, it.c[0]));
      if (!ok) errs.push(`list ${list} #${t + 1}: the A / B calls are not ${r.id}'s two calls`);
      if (r.choice !== 'A' && r.choice !== 'B') { errs.push(`list ${list} #${t + 1}: no choice`); return; }
      const chosen = r.choice === 'A' ? r.A : r.B;
      if (r.chosen && !same(r.chosen, chosen)) errs.push(`list ${list} #${t + 1}: 'chosen' does not match the choice`);
      if (same(chosen, it.c[it.k])) picked++;
    });
    out.lists[list] = { answered: rows.length, picked, bar: BAR, pass: rows.length === N && picked >= BAR };
  });
  return { out, errs };
}

if (require.main === module) {
  const [, , ansPath, pagePath] = process.argv;
  if (!ansPath) { console.error('usage: node v14/blind/score.js <answers.json> [page.html]'); process.exit(2); }
  const page = poolsOf(fs.readFileSync(pagePath || path.join(__dirname, 'index.html'), 'utf8'));
  const { out, errs } = score(JSON.parse(fs.readFileSync(ansPath, 'utf8')), page);
  console.log(`page build ${page.build}; phrase hash ${String(out.phrase_hash).slice(0, 12)}...`);
  [1, 2].forEach((l) => {
    const s = out.lists[l];
    console.log(`List ${l} (${l === 1 ? 'V1.4 vs V1.3' : 'V1.4 vs the pitch really thrown'}): V1.4 picked in ${s.picked} of ${s.answered}; bar ${BAR} of ${N}: ${s.pass ? 'PASS' : 'NOT MET'}`);
  });
  if (errs.length) { console.log('PROBLEMS:'); errs.forEach((e) => console.log('  ' + e)); process.exit(2); }
}
module.exports = { score, poolsOf, BAR, N };
