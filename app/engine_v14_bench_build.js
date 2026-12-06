// Writes app/engine_v14_bench.html: one self-contained page (engine and bundle inlined, no fetch) that runs 200 calls
// with a 6-pitch arsenal and a 120-pitch game log and prints the times. Open it as a file on the iPad.
//   node app/engine_v14_bench_build.js
'use strict';
const fs = require('fs');
const path = require('path');

const engine = fs.readFileSync(path.join(__dirname, 'engine_v14.js'), 'utf8');
const bundle = fs.readFileSync(path.join(__dirname, 'engine_v14_bundle.json'), 'utf8');
if (engine.includes('</script') || bundle.includes('</script')) throw new Error('cannot inline: "</script" inside');
const hash = JSON.parse(bundle).hash;

const runner = `
(function () {
  var out = document.getElementById('out');
  function say(s) { out.textContent += s + '\\n'; }
  var t0 = performance.now();
  var B = EngineV14.load_bundle(document.getElementById('bundle').textContent);
  say('bundle ' + B.hash.slice(0, 12) + '... loaded and hash checked in ' + (performance.now() - t0).toFixed(0) + ' ms');
  var a = 12345;
  function r() { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  function ri(lo, hi) { return lo + Math.floor(r() * (hi - lo + 1)); }
  var kinds = ['FB', 'SI', 'FC', 'SL', 'CB', 'CH'], names = ['Fastball', 'Sinker', 'Cutter', 'Slider', 'Curveball', 'Changeup'];
  var res = ['ball', 'hbp', 'called', 'whiff', 'foul', 'inplay'];
  var times = [];
  for (var i = 0; i < 200; i++) {
    var ars = names.map(function (n, j) { return { name: n, kind: kinds[j], shape: null, velo: null, strike_grade: ri(1, 10), confidence_grade: ri(1, 10) }; });
    var log = [];
    for (var k = 0; k < 120; k++) { var p = ars[ri(0, 5)]; log.push({ pitcher_id: r() < 0.8 ? 'p1' : 'p2', hitter_id: 'h' + ri(1, 9), pitch: p.name, kind: p.kind, result: res[ri(0, 5)], source: 'engine', shaken_off: [] }); }
    var s = { count: { balls: ri(0, 3), strikes: ri(0, 2) }, outs: ri(0, 2), bases: { first: r() < 0.4, second: r() < 0.3, third: r() < 0.25 },
      inning: ri(1, 6), we_are_home: r() < 0.5, score_diff: ri(-5, 5),
      hitter: { id: 'h' + ri(1, 9), hand: r() < 0.5 ? 'L' : 'R', lineup_slot: ri(1, 9), opp_grades: { contact: ri(1, 5), power: ri(1, 5), eye: ri(1, 5) }, history: null },
      on_deck: { lineup_slot: ri(1, 9), opp_grades: { contact: null, power: ri(1, 5), eye: null } },
      pitcher: { id: 'p1', hand: 'R', arsenal: ars, history: null }, game_log: log, shaken_off_now: [] };
    var c0 = performance.now();
    EngineV14.call_v14(s, B, Math.floor(r() * 4294967296), { pitch_around: false, off_today: [], spot: null });
    times.push(performance.now() - c0);
  }
  times.sort(function (x, y) { return x - y; });
  say('200 calls (6 pitches, 120-pitch log):');
  say('  median  ' + times[100].toFixed(2) + ' ms');
  say('  slowest ' + times[199].toFixed(2) + ' ms');
  say('  bar: under 2000 ms per call -> ' + (times[199] < 2000 ? 'PASS' : 'FAIL'));
  say('device: ' + navigator.userAgent);
})();
`;

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>V1.4 engine speed check</title>
<style>body{font:16px/1.4 -apple-system,system-ui,sans-serif;margin:24px;color:#111}pre{font:15px/1.5 ui-monospace,Menlo,monospace;background:#f4f4f4;padding:16px;border-radius:8px;white-space:pre-wrap}</style>
</head>
<body>
<h1>V1.4 engine speed check</h1>
<p>Bundle ${hash.slice(0, 12)}&hellip; (hash ${hash}). Runs 200 calls when the page opens; the times appear below.</p>
<pre id="out"></pre>
<script type="application/json" id="bundle">${bundle}</script>
<script>
${engine}
</script>
<script>${runner}</script>
</body>
</html>
`;
fs.writeFileSync(path.join(__dirname, 'engine_v14_bench.html'), html);
console.log(`app/engine_v14_bench.html written (${html.length.toLocaleString()} bytes, bundle ${hash.slice(0, 12)})`);
