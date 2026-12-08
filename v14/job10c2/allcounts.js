// V1.4 job 10c part 2, after review 1 and 2: the paired run of threeball.js extended to all 12 counts. Read-only.
//   node v14/job10c2/allcounts.js > v14/job10c2/allcounts.txt
//   Writes nothing itself; prints to stdout.
// Same generator as threeball.js (the test file's own, via v14/job10e/lib.js), r = rngFrom(20261207), one stream;
// situations that are over are skipped; a situation is kept only until its own count has 2,000. Each is called with
// its own generated seed and no coach choices, once on the old bundle (the backup
// $PITCHIQ_DATA/fits/v14/bundle_backup_pre_refit_job10c2/bundle_v14_job9.json, hash bf8e56d9...) and once on the new
// (app/engine_v14_bundle.json), same engine (app/engine_v14.js).
// Per count: pitch changed, intent changed, spot changed, any part of the call changed; share of each pitch group
// (fastball group FB/SI/FC, curveball CB, slider SL, changeup CH) among the calls, old and new.
'use strict';
const fs = require('fs');
const path = require('path');
const lib = require('../job10e/lib.js');
const ROOT = lib.ROOT;
const DATA = process.env.PITCHIQ_DATA;
if (!DATA) throw new Error('set PITCHIQ_DATA');
const E = require(path.join(ROOT, 'app', 'engine_v14.js'));
const Bold = E.load_bundle(fs.readFileSync(path.join(DATA, 'fits', 'v14', 'bundle_backup_pre_refit_job10c2', 'bundle_v14_job9.json'), 'utf8'));
const Bnew = E.load_bundle(fs.readFileSync(path.join(ROOT, 'app', 'engine_v14_bundle.json'), 'utf8'));
if (!Bold.hash.startsWith('bf8e56d9')) throw new Error('the old bundle is not bf8e56d9: ' + Bold.hash);
if (!Bnew.hash.startsWith('eb1b64ac')) throw new Error('the new bundle is not eb1b64ac: ' + Bnew.hash);
const GEN = lib.GEN;
const copy = (x) => JSON.parse(JSON.stringify(x));
const PER = 2000;
const COUNTS = ['0-0', '0-1', '0-2', '1-0', '1-1', '1-2', '2-0', '2-1', '2-2', '3-0', '3-1', '3-2'];
const GROUP = { FB: 'FBgrp', SI: 'FBgrp', FC: 'FBgrp', CB: 'CB', SL: 'SL', CH: 'CH' };
const GROUPS = ['FBgrp', 'CB', 'SL', 'CH', 'other'];

const r = GEN.rngFrom(20261207);
const kept = Object.fromEntries(COUNTS.map((c) => [c, 0]));
const items = [];
let drawn = 0, over = 0;
while (COUNTS.some((c) => kept[c] < PER)) {
  const { s, seed } = GEN.randomSituation(r);
  drawn++;
  if (GEN.gameOver(s)) { over++; continue; }
  const c = lib.cnt(s);
  if (!(c in kept) || kept[c] >= PER) continue;
  kept[c]++;
  items.push({ count: c, s, seed });
}
const grpOf = (s, name) => { const a = s.pitcher.arsenal.find((x) => x.name === name); return (a && GROUP[a.kind]) || 'other'; };
const T = Object.fromEntries(COUNTS.map((c) => [c, { n: 0, pitch: 0, intent: 0, spot: 0, any: 0,
  old: Object.fromEntries(GROUPS.map((g) => [g, 0])), new: Object.fromEntries(GROUPS.map((g) => [g, 0])) }]));
items.forEach((it) => {
  const ro = E.call_v14(copy(it.s), Bold, it.seed, lib.noCoach()).call;
  const rn = E.call_v14(copy(it.s), Bnew, it.seed, lib.noCoach()).call;
  const o = T[it.count];
  o.n++;
  const p = ro.pitch !== rn.pitch, i = ro.intent !== rn.intent, sp = ro.spot !== rn.spot;
  o.pitch += p; o.intent += i; o.spot += sp; o.any += (p || i || sp);
  o.old[grpOf(it.s, ro.pitch)]++;
  o.new[grpOf(it.s, rn.pitch)]++;
});
const pct = (a, n) => (100 * a / n).toFixed(1);
console.log(`old bundle ${Bold.hash.slice(0, 12)} (backup), new bundle ${Bnew.hash.slice(0, 12)}; generator seed 20261207; ${PER} per count`);
console.log(`situations drawn ${drawn}, game over skipped ${over}`);
console.log('count | n | pitch changed | intent changed | spot changed | any part changed | FB group old->new | CB old->new | SL old->new | CH old->new | other old->new   (shares in %)');
COUNTS.forEach((c) => {
  const o = T[c];
  const g = GROUPS.map((k) => `${pct(o.old[k], o.n)}->${pct(o.new[k], o.n)}`).join(' | ');
  console.log(`${c} | ${o.n} | ${o.pitch} (${pct(o.pitch, o.n)}%) | ${o.intent} (${pct(o.intent, o.n)}%) | ${o.spot} (${pct(o.spot, o.n)}%) | ${o.any} (${pct(o.any, o.n)}%) | ${g}`);
});
