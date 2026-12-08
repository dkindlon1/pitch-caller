// V1.4 job 10i: the variant check and the pool-rule check.
//   node v14/job10i/checks.js --old-engine <START's engine file> --engine <job 10i's engine file> --bundle <file>
//   -> v14/job10i/checks.txt   (nothing else is written)
// (1) Text: variant c2 (lib.VARIANTS.c2) applied to START's engine text gives job 10i's engine text, apart from the
//     CODE_VERSION line and the revision number in the header comment.
// (2) Calls: on 40,000 random situations (the test file's own generator, lib.GEN.randomSituation: 20,000 as they come from
//     rngFrom(20261218), 20,000 from rngFrom(20261219) with test 38's shape tags and aims added), job 10i's engine file and
//     variant c2 give the same result once code_version is taken out.
// (3) Pools: on the same 40,000 situations, lib.poolOf (revision 19) equals job 10i's own pool and lib.poolOf18 equals
//     START's own pool (engines loaded with one read-only line reporting the pool they drew from, common.js instrumented).
'use strict';
const fs = require('fs');
const path = require('path');
const lib = require('../job10e/lib.js');
const C = require('./common.js');

const A = C.argsOf(['old-engine', 'engine', 'bundle']);
const lines = [];
const say = (s) => { lines.push(s); console.log(s); };
say(lib.headerLine(lib.runHeader({ engine: A.engine, bundle: A.bundle })));
say(`START's engine ${C.fileSha(A['old-engine'])}; job 10i's engine ${C.fileSha(A.engine)}; bundle ${C.fileSha(A.bundle)}`);
// (1)
const v = lib.variantSource(A['old-engine'], 'c2').src;
const now = fs.readFileSync(A.engine, 'utf8');
const norm = (t) => t.replace(/var CODE_VERSION = [^\n]*\n/, '').replace(/output_contract\.md, revision \d+\)/, '');
const ok1 = norm(v) === norm(now);
say(`(1) c2 applied to START's engine text equals job 10i's engine text (CODE_VERSION line and header revision aside): ${ok1 ? 'ok' : 'FAIL'}`);
// (2) and (3)
const NEW = C.instrumented(A.engine, A.bundle, 'on');
const C2 = C.instrumented(A['old-engine'], A.bundle, 'c2');
const OLD = C.instrumented(A['old-engine'], A.bundle, 'on');
const TAGS = { FB: ['rides', 'runs', 'cuts', 'straight'], SI: ['run', 'drop', 'two-seam'], FC: ['hard', 'big', 'ride'],
  SL: ['gyro', 'tight', 'sweeper', 'slurve'], CB: ['12-6', 'sweeping', 'power', 'slow'], CH: ['fade', 'drop', 'split', 'firm'] };
const ZONE_SPOTS = ['up', 'down', 'in', 'away', 'up_in', 'up_away', 'down_in', 'down_away'];
const CHASE = ['chase_up', 'chase_down', 'chase_away'];
const pickOne = (r, a) => a[Math.floor(r() * a.length)];
const G = lib.GEN;
let n = 0, differ = 0, poolNew = 0, poolOld = 0, g3 = 0, keeps = 0, skipped = 0;
const sets = [[20261218, false], [20261219, true]];
sets.forEach(([sd, extra]) => {
  const r = G.rngFrom(sd);
  for (let i = 0; i < 20000; i++) {
    const { s, coach, seed } = G.randomSituation(r);
    if (extra) {
      s.pitcher.arsenal.forEach((a) => { a.shape = r() < 0.3 ? null : pickOne(r, TAGS[a.kind]); });
      s.game_log.forEach((e) => { const x = r(); e.aim = x < 0.2 ? null : (x < 0.6 ? { intent: 'strike', spot: r() < 0.3 ? null : pickOne(r, ZONE_SPOTS) } : { intent: pickOne(r, CHASE), spot: null }); });
    }
    if (G.gameOver(s) || (coach.spot && CHASE.includes(coach.spot) && G.STRIKE_ONLY.has(lib.cnt(s)) && !(coach.pitch_around && !s.bases.first))) { skipped++; continue; }
    const a = NEW.E.call_v14(C.copy(s), NEW.B, seed, C.copy(coach));
    const b = C2.E.call_v14(C.copy(s), C2.B, seed, C.copy(coach));
    const o = OLD.E.call_v14(C.copy(s), OLD.B, seed, C.copy(coach));
    n++;
    if (C.strip(a) !== C.strip(b)) differ++;
    const pn = lib.poolOf(a.draw, NEW.B, a.why.game.decided);
    if (JSON.stringify(pn.map(C.key)) !== JSON.stringify(a.draw.pool_check)) poolNew++;
    if (JSON.stringify(lib.poolOf18(o.draw, OLD.B).map(C.key)) !== JSON.stringify(o.draw.pool_check)) poolOld++;
    if (a.draw.among === 'starts') { g3++; if (C.keeps(a.draw, pn)) keeps++; }
  }
});
say(`(2) job 10i's engine file against variant c2 on ${n.toLocaleString('en-US')} random situations (${skipped} skipped: game over or a chase coach spot at 2-0/3-0/3-1): ${differ} differ: ${differ === 0 ? 'ok' : 'FAIL'}`);
say(`(3) lib.poolOf against job 10i's own pool: ${poolNew} differ; lib.poolOf18 against START's own pool: ${poolOld} differ (of ${n.toLocaleString('en-US')} each; group 3 decided ${g3}, its pool keeps a better non-starter ${keeps}): ${poolNew + poolOld === 0 ? 'ok' : 'FAIL'}`);
fs.writeFileSync(path.join(__dirname, 'checks.txt'), lines.join('\n') + '\n');
if (!(ok1 && differ === 0 && poolNew + poolOld === 0)) process.exitCode = 1;
