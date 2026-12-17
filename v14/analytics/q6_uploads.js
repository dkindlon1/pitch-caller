// A0 question 6: upload fields and a "pitch version" change detector (read-only).
// Source: web/tests/data/Track_Combo.csv (REAL TrackMan game data, 32 college pitchers, public CC BY 4.0), read through
// the site's own parser (web/lib/pc_import.js). The local upload_pitches table is empty (checked: 0 rows), so no other
// upload rows exist on disk. Each pitcher-date is treated as one upload (decided by the loop).
'use strict';
const fs = require('fs');
const path = require('path');
const PCI = require('../../web/lib/pc_import.js');
const text = fs.readFileSync(path.join(__dirname, '..', '..', 'web', 'tests', 'data', 'Track_Combo.csv'), 'utf8');
const parsed = PCI.parse(text);
const rows = parsed.rows;
console.log(`parser: source ${parsed.source}; ${rows.length} pitches kept; warnings: ${parsed.warnings.length}`);
const F = { velo: 'velocity', ivb: 'up-down break (induced)', hb: 'side break', spin: 'spin', relH: 'release height', relS: 'release side',
  ext: 'extension', px: 'plate location side', pz: 'plate location height', balls: 'balls', strikes: 'strikes', call: 'result', side: 'batter side' };
const ok = (v) => v !== null && v !== undefined && v !== '' && !(typeof v === 'number' && !Number.isFinite(v));
console.log('\nField filled, % of pitches:');
for (const [k, nm] of Object.entries(F)) console.log(`  ${nm.padEnd(26)} ${(100 * rows.filter((r) => ok(r[k]) && r[k] !== 'Undefined').length / rows.length).toFixed(1)}%`);
const ip = rows.filter((r) => /inplay/i.test(String(r.call)));
console.log(`  ${'exit speed on balls in play'.padEnd(26)} ${(100 * ip.filter((r) => ok(r.exit)).length / ip.length).toFixed(1)}% of ${ip.length}`);
const all = rows.filter((r) => ['velo', 'ivb', 'hb', 'spin', 'relH', 'relS', 'px', 'pz'].every((k) => ok(r[k])));
console.log(`  ${'all eight shape+location'.padEnd(26)} ${(100 * all.length / rows.length).toFixed(1)}%`);

// ---- uploads = pitcher x date; per pitch type per upload: mean and spread of velocity, break and spin
const ups = new Map();
for (const r of rows) {
  const k = r.who + '|' + r.date;
  (ups.get(k) || ups.set(k, []).get(k)).push(r);
}
const byPitcher = {};
for (const [k, rs] of ups) { const [who, date] = k.split('|'); (byPitcher[who] = byPitcher[who] || []).push({ date, rs }); }
const nUp = Object.values(byPitcher).map((l) => l.length);
const hist = {}; nUp.forEach((n) => { hist[n] = (hist[n] || 0) + 1; });
console.log(`\nuploads (pitcher-dates): ${ups.size}; pitchers: ${Object.keys(byPitcher).length}; uploads per pitcher: ${JSON.stringify(hist)}`);
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const sd = (a) => { const m = mean(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) * (y - m), 0) / Math.max(1, a.length - 1)); };
const METRICS = ['velo', 'ivb', 'hb', 'spin'];
const within = { velo: [], ivb: [], hb: [], spin: [] }, sess = [];
for (const [who, list] of Object.entries(byPitcher)) {
  list.sort((a, b) => (a.date < b.date ? -1 : 1));
  for (const u of list) {
    const byType = {};
    u.rs.forEach((r) => (byType[r.type] = byType[r.type] || []).push(r));
    for (const [type, rs] of Object.entries(byType)) {
      const s = { who, date: u.date, type, n: rs.length };
      for (const m of METRICS) {
        const v = rs.map((r) => r[m]).filter(ok);
        s[m] = v.length ? mean(v) : null; s[m + '_n'] = v.length;
        if (v.length >= 5) within[m].push(sd(v));
      }
      sess.push(s);
    }
  }
}
const med = (a) => { const b = a.slice().sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };
console.log('\nSpread of one pitch type within one upload (median SD across pitch-type uploads with 5+ readings):');
for (const m of METRICS) console.log(`  ${m.padEnd(5)} ${med(within[m]).toFixed(2)} (${within[m].length} pitch-type uploads)`);
const perTypeN = sess.map((s) => s.n);
console.log(`pitches of one type in one upload: median ${med(perTypeN)}, 25th pct ${perTypeN.slice().sort((a, b) => a - b)[Math.floor(perTypeN.length / 4)]}, max ${Math.max(...perTypeN)}`);

// ---- a change detector: compare an upload's mean for a pitch type with the mean of all his EARLIER uploads of that type.
// Fires when the jump is both large in practice (break 3+ in, spin 250+ rpm, velocity 2.5+ mph) and clear in the data
// (|z| >= 3 with the within-upload spread). Thresholds decided by the loop. With no known real change in these scrimmages,
// every firing here is counted as a false alarm (an upper bound: a real change may have happened).
const TH = { ivb: 3, hb: 3, spin: 250, velo: 2.5 };
function detector(minN) {
  let tested = 0, fired = 0; const firedOn = [];
  const groups = {};
  sess.forEach((s) => (groups[s.who + '|' + s.type] = groups[s.who + '|' + s.type] || []).push(s));
  for (const g of Object.values(groups)) {
    g.sort((a, b) => (a.date < b.date ? -1 : 1));
    for (let i = 1; i < g.length; i++) {
      const cur = g[i], prev = g.slice(0, i).filter((x) => x.n >= minN);
      if (cur.n < minN || !prev.length) continue;
      tested++;
      let hit = false;
      for (const m of ['ivb', 'hb', 'spin', 'velo']) {
        const pv = prev.filter((x) => x[m] !== null);
        if (!pv.length || cur[m] === null) continue;
        const nP = pv.reduce((a, x) => a + x[m + '_n'], 0), mP = pv.reduce((a, x) => a + x[m] * x[m + '_n'], 0) / nP;
        const se = med(within[m]) * Math.sqrt(1 / cur[m + '_n'] + 1 / nP);
        if (Math.abs(cur[m] - mP) >= TH[m] && Math.abs(cur[m] - mP) / se >= 3) { hit = true; firedOn.push(`${cur.who} ${cur.type} ${cur.date} ${m} ${(cur[m] - mP).toFixed(1)}`); }
      }
      if (hit) fired++;
    }
  }
  return { tested, fired, firedOn };
}
console.log('\nChange detector on real uploads (each pitch type vs his earlier uploads; break 3+ in / spin 250+ / velocity 2.5+ mph AND |z| >= 3):');
for (const minN of [3, 5, 8, 10, 15]) {
  const d = detector(minN);
  console.log(`  at least ${String(minN).padStart(2)} pitches of the type in each upload: ${d.tested} comparisons, fired ${d.fired} (${d.tested ? (100 * d.fired / d.tested).toFixed(1) : '-'}%)${d.firedOn.length ? ': ' + d.firedOn.slice(0, 6).join('; ') : ''}`);
}
// smallest jump the detector can see at |z| >= 3 with n pitches now and n earlier
console.log('\nSmallest jump visible at |z| >= 3 (n pitches of the type in the new upload and n before):');
for (const n of [5, 10, 15, 25]) console.log(`  n=${n}: ` + METRICS.map((m) => `${m} ${(3 * med(within[m]) * Math.sqrt(2 / n)).toFixed(1)}`).join(', '));

// ---- upload-to-upload spread of the mean for one pitcher's pitch type (pitch types with 8+ pitches in 3+ uploads)
const groups2 = {};
sess.filter((s) => s.n >= 8).forEach((s) => (groups2[s.who + '|' + s.type] = groups2[s.who + '|' + s.type] || []).push(s));
const betw = { velo: [], ivb: [], hb: [], spin: [] };
for (const g of Object.values(groups2)) if (g.length >= 3) for (const m of METRICS) { const v = g.map((x) => x[m]).filter(ok); if (v.length >= 3) betw[m].push(sd(v)); }
console.log('\nUpload-to-upload spread of his mean for one pitch type (median SD; pitch types with 8+ pitches in 3+ uploads):');
for (const m of METRICS) console.log(`  ${m.padEnd(5)} ${med(betw[m]).toFixed(2)} (${betw[m].length} pitcher-pitch types); expected from within-upload noise alone at n=8: ${(med(within[m]) / Math.sqrt(8)).toFixed(2)}`);
// stricter rule (decided by the loop): jump of 5+ in break, 400+ rpm or 3+ mph vs his earlier uploads, |z| >= 3 using the
// upload-to-upload spread, AND the next upload agrees (same direction, also past the size). Needs 2 earlier uploads.
const TH2 = { ivb: 5, hb: 5, spin: 400, velo: 3 };
function strict(minN, confirm) {
  let tested = 0, fired = 0; const on = [];
  const groups = {};
  sess.forEach((s) => (groups[s.who + '|' + s.type] = groups[s.who + '|' + s.type] || []).push(s));
  for (const g0 of Object.values(groups)) {
    const g = g0.filter((x) => x.n >= minN).sort((a, b) => (a.date < b.date ? -1 : 1));
    for (let i = 2; i < g.length - (confirm ? 1 : 0); i++) {
      tested++;
      let hit = false;
      for (const m of METRICS) {
        const pv = g.slice(0, i).map((x) => x[m]).filter(ok);
        const mP = mean(pv), sP = med(betw[m]) * Math.sqrt(1 + 1 / pv.length);
        const d1 = g[i][m] - mP;
        const okNow = Math.abs(d1) >= TH2[m] && Math.abs(d1) / sP >= 3;
        const okNext = !confirm || (Math.sign(g[i + 1][m] - mP) === Math.sign(d1) && Math.abs(g[i + 1][m] - mP) >= TH2[m]);
        if (okNow && okNext) { hit = true; on.push(`${g[i].who} ${g[i].type} ${g[i].date} ${m} ${d1.toFixed(1)}`); }
      }
      if (hit) fired++;
    }
  }
  return { tested, fired, on };
}
console.log('\nStricter detector (5+ in / 400+ rpm / 3+ mph, upload-to-upload spread, 2 earlier uploads needed):');
for (const confirm of [false, true]) for (const minN of [5, 8, 10]) {
  const d = strict(minN, confirm);
  console.log(`  ${confirm ? 'confirmed by the next upload' : 'one upload               '} min ${String(minN).padStart(2)} pitches: ${d.tested} comparisons, fired ${d.fired} (${d.tested ? (100 * d.fired / d.tested).toFixed(1) : '-'}%)${d.on.length ? ': ' + d.on.slice(0, 4).join('; ') : ''}`);
}

// ---- planted change: from his 3rd upload of the type on, add a jump to every pitch (side break +6 in, or up-down break
// -6 in, i.e. a gyro becoming a sweeper / a ride losing carry), on real uploads; does the confirmed rule catch it on the
// upload where it starts (it can only say so one upload later)?
for (const [m, by] of [['hb', 6], ['ivb', -6], ['hb', 4]]) for (const minN of [5, 8]) {
  let cases = 0, caught = 0, early = 0;
  const groups = {};
  sess.forEach((s) => (groups[s.who + '|' + s.type] = groups[s.who + '|' + s.type] || []).push(s));
  for (const g0 of Object.values(groups)) {
    const g = g0.filter((x) => x.n >= minN && ok(x[m])).sort((a, b) => (a.date < b.date ? -1 : 1));
    if (g.length < 4) continue;
    cases++;
    const v = g.map((x, i) => x[m] + (i >= 2 ? by : 0));
    const mP = mean(v.slice(0, 2)), sP = med(betw[m]) * Math.sqrt(1 + 1 / 2);
    const d1 = v[2] - mP, d2 = v[3] - mP;
    if (Math.abs(d1) >= TH2[m] && Math.abs(d1) / sP >= 3 && Math.sign(d2) === Math.sign(d1) && Math.abs(d2) >= TH2[m]) caught++;
  }
  console.log(`planted ${m} ${by > 0 ? '+' : ''}${by} in from the 3rd upload (min ${minN} pitches): caught ${caught} of ${cases} pitcher-pitch types`);
}
