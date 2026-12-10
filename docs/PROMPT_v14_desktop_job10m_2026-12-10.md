# V1.4 job 10m (round 6, job R13): best strike pitch when a walk forces in a run

Written by the loop manager on Dec 10, 2026, from Drew's ruling 2 of Dec 10, round 6 (`v14/loop/RULINGS.md`, last
section). One change: Drew's new rule. The job first reports why the engine called the changeup in row 13 (report only,
no math changes), then builds the rule, tests it and measures it in full, then answers one more report-only question
about the draw. Job 10l (`docs/PROMPT_v14_desktop_job10l_2026-12-10.md`, `v14/REPORT_job10l.md`, `v14/job10l/`) and
job BENCH (`docs/PROMPT_v14_desktop_bench_2026-12-10.md`, `v14/REPORT_bench.md`, `v14/bench/`) are the models: reuse
their scripts and follow their shape.

## 0. Where and how

- Worktree `C:/dev/pc-v14`, branch `feat/v14-partner` only. `PITCHIQ_DATA=C:\dev\pitchiq-data-final` in every shell.
- Read `v14/loop/HARD_LIMITS.md` first. Every line holds, including **loop rules A and B** at its end. Commit as Claude
  (`git -c user.name=Claude -c user.email=noreply@anthropic.com commit ...`) and end each message with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Push to `origin feat/v14-partner` (no force). Nothing touches
  main, tags (create none), production, Supabase, `app/engine.js` or the bundle. HS data 2022-2023 only; 2025 and 2026
  stay sealed (the games read only what job 10e's games already read).
- START = the commit you start from (`git rev-parse HEAD`). Save START's engine as
  `"$PITCHIQ_DATA/fits/v14/job10m/engine_old.js"`. Same bundle on both sides.
- Heavy runs in parallel over cores minus 2 (24 cores, so 22 workers) with the existing memory guard (48 GB) and fixed
  seeds; one serial-vs-parallel equality check, as job 10l did.
- **Loop rule A:** if one of this job's own checks fails, stop, commit what you have, and report. Do not switch approach.
- Commit the pass rules and scripts before anything that gives a number they judge. No trial runs before that commit.
  Exception: step 1 (the row 13 explanation) reads START's engine only and judges nothing, so it may run first.
- Plain words. Answer first. If your tool refuses to write a file, return its full text and name the file.

## 1. Drew's ruling (copy exactly into the contract and the report)

> 2. Row 13 (3-2, bases loaded, 2 outs, tie, 7th) is graded WRONG by Drew. It should be the fastball. Drew: "it should
> throw the best pitch they can for a strike."
>    The rule: when a walk would force in a run (bases loaded with three balls), the call is the pitcher's best strike
> pitch. That means the pitch most likely to land for a strike, using the engine's own strike chances, today's results
> included, aimed at the zone with no spot. If two pitches are tied on strike chance, the normal value decides between
> them. This is Drew's rule, like the 3-0 / 3-1 rule. It isn't a loop override.

## 2. First: why START called the changeup in row 13 (report only)

Row 13 is job 10e's read-through row 13 (`v14/job10j/readthrough.json` row 13; built by `v14/job10l/readthrough.js`).
On START's engine, use `explain()` for every pitch in the arsenal at intent strike (and the chase intents) and give, in
plain words with the numbers: each pitch's chances of ball, hit-by-pitch, called strike, whiff, foul and in play; what
each outcome is worth here (a ball or hit-by-pitch walks in the go-ahead run); how the value adds up; and what "today"
shows for each pitch (the 2-of-4 the earlier reports cite: say which pitch and which log it comes from) and how much
piece 2 moves its ball chance. Say in one short paragraph why the changeup's value came out above the fastball's
(whiff, contact, walk cost, today). Change none of that math.

## 3. The change, exactly

**When it applies:** bases loaded (first, second and third all true) and 3 balls (3-0, 3-1 or 3-2), any outs, any
score, decided game or not.

**What it does** (in `call_v14`, after the legal calls are known):
1. The candidates are the pitches still legal at intent strike (coach "off today" and shake-off remove pitches exactly as
   today). Every chase intent is removed, with `removed_by` `'walk_forces_run'` where no existing rule already removed
   it (at 3-0 and 3-1 the existing reasons stay).
2. A pitch's **strike chance** is `1 - P[ball] - P[hbp]` of its intent-strike call, where `P` is the chances `eval_call`
   gives that call (steps 1-5, today's results included through piece 2). The call is the pitch with the highest strike
   chance, intent strike.
3. Tie: only when two strike chances are exactly equal numbers, the higher value decides (in a decided game, fewer runs
   allowed, as the engine ranks there); if still equal, the first in the arsenal.
4. The call has no spot (`spot` and `spot_source` null; no door, no setup spot), unless the coach chose a zone spot, which
   shows as today with source coach. A coach chase spot in this situation is refused, as the 3-0 / 3-1 rule refuses one
   (pitch-around is always ignored with first base occupied), with a plain message.
5. Output: the draw holds that one call (`close` = [it] with weight 1, `among` = `'best_strike'`, `mixed` false);
   `why.rules` gets `{ rule: 'best_strike_walk_forces_run', removed: [...] }` listing the legal strike calls valued above
   the chosen one (only when there are any); the setup label is worked out as today from the chosen call's finishes,
   missed mark and starts with no spot; runner-up and walk option as today over the legal calls. Reason line: say a walk
   forces in a run and that this is the pitch most likely to land for a strike, with today's landing count as today;
   leave out "too close to call" and the game / on-deck lines (value does not choose the pitch here). Words are yours;
   keep them short and plain.

Items 1 and 3-5 are the loop's own reading of the ruling (closest to the existing 3-0 / 3-1 code); the report lists
each under "Decided by the loop", flagged where it touches a call. Nothing else in the engine changes. `CODE_VERSION`
becomes `'engine_v14 job10m (contract rev 23)'` (take the next revision if the branch's contract is at another number,
and say so); the engine's first-line comment gives the same revision.

**Bench page:** test 13 checks that `app/engine_v14_bench.html` carries the engine and bundle text byte for byte, so
rebuild the page with the existing builder exactly as job BENCH did (no builder change), and show its engine is the file.

## 4. Contract

Next revision (23): status line; the rule in the legal-calls / draw sections next to the 3-0 / 3-1 rule, with Drew's
ruling quoted; the new `among` value, rule name and `removed_by` value in the output section; change-log line
"Dec 10 (revision 23, Drew, Dec 10, round 6: ruling 2): best strike pitch when a walk forces in a run; calls change only
with the bases loaded and three balls".

## 5. Tests

Change existing tests only where the rule requires it (a bases-loaded three-ball state in their expected outputs or in
a random-state comparison against an older engine); list each with its reason. Tests 19 and 20 must pass unchanged.
Add:
- **74** row 13 (the read-through state, built as the read-through builds it, or written out in full in the test) calls
  Fastball, strike, no spot.
- **75** a bases-loaded 3-2 where another pitch has the best strike chance (for example today's log makes the curveball
  land far more often than the fastball) calls that pitch; check the strike chances from `explain()`.
- **76** first base open at 3-2 (runners on second and third, and other open-first states): no change. On 20,000 random
  situations (own seed) the output equals START's in every field but `code_version` whenever the bases are not loaded
  or there are fewer than 3 balls.
- **77** never a chase pitch when a walk forces in a run: on random bases-loaded three-ball situations with random coach
  choices (all four intents, off today, shake-off, zone spots), every call is intent strike, the pitch has the highest
  strike chance among the legal pitches (tie by value), and a coach chase spot is refused.
- **78** tie: two pitches with exactly equal strike chances; the higher-valued one is called.

Break the rule on purpose at least four ways (rule off; strike chance read as `1 - P[ball]` only; tie decided by arsenal
order; rule applied with first base open) and show each fails a test while the unbroken engine passes.

## 6. Pass rules (commit before any number they judge is read; never change them afterwards)

`v14/job10m/PASS_RULES.md`:
1. Guard prints 0 failures and `node app/engine_v14_test.js` ends ALL TESTS PASSED, on the final commit.
2. Tests 19 and 20 unchanged and passing. Bundle and `app/engine.js` unchanged (sha256 as job 10l's rule 3).
3. Every call or other output field that changes (but `code_version`) is in a bases-loaded three-ball state, everywhere
   measured.
4. In every bases-loaded three-ball state measured, the new call is intent strike, no chase, the pitch with the highest
   strike chance (recomputed independently from `explain()`, tie by value), no spot unless a coach zone spot.
5. Read-through: row 13 calls Fastball, strike, no spot; no other row changes in any field but `code_version`.
6. Hard rules on every measured call of both engines (2-0, 3-0, 3-1 strike only, no spot, no chase at 3-0 / 3-1).
7. Serial run equals parallel run on the sampled tasks.
8. Each breakage fails at least one test; the unbroken engine passes them.
9. Nothing else is a pass rule: how many calls change, at which counts, and the pitch mix are shown, not judged.

## 7. Measurements (old = START's engine, new = this job's; same states and seeds)

Outputs under `v14/job10m/`:
1. Read-through (job 10e's 42 states as job 10l built them) -> `v14/job10m/readthrough.json`, `v14/READTHROUGH_job10m.md`:
   every row, calls changed, every changed row old vs new with its reason line.
2. Whole games, plain (World P) and real game situations (World R), as job 10l's `games.js`: calls changed of the total;
   bases-loaded three-ball states, how many there are and how many change, by count (3-0 / 3-1 / 3-2); pitch mix there,
   old vs new.
3. 3-0 / 3-1 stream (`rngFrom(20261207)`, 2,000 each, as job 10l's `threeball.js`): calls changed, how many of them are
   bases loaded, no chase, hard rules.
4. E3's two-fastball games (as job 10l): calls changed, all bases-loaded three-ball.
5. Bases-loaded three-ball stream: 2,000 random states each at 3-0, 3-1 and 3-2 with the bases loaded (own fixed seed):
   calls changed, pitch mix old vs new, how often the old call was already the best strike pitch.

## 8. Report-only question: the 96 / 4 draw

Row 13 on START: curveball strike valued 0.3925 and changeup strike 0.3945 drew 4.4% / 95.6%. Explain from the engine
code (`call_v14`, the close margin `close_runs` times the run worth, the weight `1 - gap / margin`) why values that
close draw that unevenly, with the numbers for row 13. Then say plainly whether the reason line "too close to call,
mixing so he can't sit on one" is accurate when the split is that lopsided, and how often a mixed call in the whole
games has its top call at 90% or more of the draw. Change nothing.

## 9. Report `v14/REPORT_job10m.md`

Answer first: row 13's new call, mix and reason line; why the changeup won before (section 2, short); calls changed
(read-through / plain / real / 3-0 / 3-1 / two-fastball / bases-loaded stream) and how many bases-loaded three-ball calls
change; the 96 / 4 finding. Then every changed read-through row, old vs new, with the reason line; pass rules; tests
changed and added; breakages; guard and `node app/engine_v14_test.js` output pasted in full, fresh from the final
engine commit; files changed; "Fixes I made"; "Decided by the loop" (flag every item that touches a call).

Return: commit ids, the answer section, every changed read-through row, and anything you could not do.

## Addendum for the restart (Dec 10, after Drew's answer)

Drew's answer (`v14/loop/SUMMARY.md`, "Drew's answer, Dec 10 (round 6, R13 restart)"), copy exactly into the contract
and the report:

> Drew's answer, Dec 10: option (b). With the bases loaded and three balls, if the coach picks a chase spot, the engine
> ignores it with the note "Chase spot ignored: a walk forces in a run." and still calls the best strike pitch. Test 20
> stays unchanged. (If a coach really wants a chase pitch there, he uses a manual entry, as already built.)

What changes from the first build:
- Restart from the first build: re-apply c3308a8f's engine, contract and bench-page changes onto START (the branch tip,
  where those files are back at 520a7fba), keeping eb144c60's pass rules and scripts as committed. The pass rules stand
  unchanged.
- Section 3 item 4 becomes option (b): with the bases loaded and three balls, a coach chase spot is ignored. The call is
  the best strike pitch, aimed at the zone with no spot; `why.coach.spot_used` is false; `why.notes` carries exactly
  "Chase spot ignored: a walk forces in a run." Where the existing 3-0 / 3-1 rule already refuses a chase spot without
  pitch-around (3-0 and 3-1), that error stays as it is (option (b) as put to Drew said so; test 1 checks it). So the
  note shows at 3-2. A coach zone spot still shows, as section 3 says.
- Test 20 stays unchanged and must pass. Test 77's last part becomes: a coach chase spot at bases-loaded 3-2 is ignored
  with that note and the call is the best strike pitch with no spot; at 3-0 / 3-1 the existing error.
- Everything else in sections 3-9 stands: tests 74-78, the needed changes to existing tests (each listed with its
  reason), the four breakages, the bench rebuild, all of section 7, section 8.
- Add to the report's answer section: how many bases-loaded three-ball calls changed (games plain and real, the 3-0 /
  3-1 stream, the two-fastball games, the bases-loaded stream), and how often in the full games (World P and World R) a
  "too close to call" mix (more than one call in the pool) has its top call at 90% of the draw or more (90/10 or worse).
  Count only; change neither the mix nor the reason line.
- "Decided by the loop": item 4 is now Drew's (b); list anything else you decide, flagged where it touches a call.
