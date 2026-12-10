> Written by the builder; its tool refused the file, so the loop manager saved its text verbatim (only this note added).

# V1.4 job 10j (round 4, job E3): the brake's fastball split, option (a) - STOPPED under loop rule A (test 71 fails)

Branch `feat/v14-partner`. START = `df92ef149169084ccef798c090b0e6cd4c95b55c` (engine sha256 af5657a4..., revision 19). Builder commits: `dc9dba17` (engine, contract, tests, scripts) and `363e68dc` (guard and engine test output on dc9dba17). The bundle is untouched (sha256 7c9f5b16..., own hash 74ae6669...). `app/engine.js`, main, tags and Supabase are untouched. No HS data was read.

## Answer

**The job stopped at one of its own checks (loop rule A): new test 71 fails.** The engine change is built and committed. The stop came first, so the measurements were not run and no pass rules file was written.

- **Step 1 holds.**
  - The engine's kinds are FB, SI, FC, SL, CB, CH (`app/engine_v14.js:23`, `HS_KIND`). They are checked at `:301` (arsenal), `:311` (game log) and `:389` (history).
  - The app's kinds are `KINDS` (`app/index.src.html:79`: FB "Fastball", SI "Sinker", FC "Cutter"). "two-seam" is a shape tag of SI (`:101` `SHAPE_OPTS`, `:106` `PROFILE_LABEL`).
  - The app's game log keeps each pitch's kind (`:456` and `:569`, `kind: called.kind`).
  - So FB = four-seam, FC = cutter and SI = two-seam and sinker can be three separate pitches.
- **What changed in the engine** (exactly section 3, nothing else):
  - `piece_inputs` keys `missLast` by `e.kind` (`:434`).
  - The pool's flag is `c.missed = !!prep.pin.miss_last[a0.kind];` (`:1168`).
  - Comments at `:410` and `:1166-1167`; `CODE_VERSION = 'engine_v14 job10j (contract rev 20)'`; header says revision 20.
  - Unchanged: piece 4 (`missed` at `:432`, `x4` at `:485`, by HS kind), the "missed before" list, "working today", the pitcher's history by kind, piece 6's trigger, the label "Back to the pitch he missed earlier." and every number.
  - The brake's kind shows nowhere else. `draw.close[].missed` is `c.missed`, so it follows by itself; the reason line, `why` and `explain` do not show it.
- **Contract revision 20** is written as section 4 asks: 4.2 step 4 group (2) with ruling 2 quoted, the "not built" note replaced, piece 4 staying by HS kind, and the change-log line.
- **Why test 71 fails.**
  - Test 71 asserts the prompt's condition: "every call that differs from START's engine has a fastball kind in the arsenal twice or more, or a game log with two fastball kinds".
  - On its 20,000 random situations (17,028 calls), 729 calls change. 727 meet that condition; 2 do not (cases 12609 and 15398).
  - In case 12609 the arsenal has one fastball pitch, a cutter (Splitter, FC). The game log has one fastball kind, a four-seam (FB) this hitter whiffed at against another pitcher.
  - Under START, that four-seam whiff put our cutter in group 2 (one HS fastball kind). Now it does not, because four-seam and cutter are separate pitches. The call goes from "Splitter, strike" (group 2) to "Fastball, strike" (all).
  - That is the ruled behaviour. The condition as worded misses the case where the arsenal's one fastball kind and the log's one fastball kind are different kinds.
  - All 729 changed calls meet a wider condition: two fastball app kinds among the arsenal and the log together, or two fastball pitches in the arsenal. All 729 also have different group-2 members from START (`v14/job10j/case12609.txt`, made by `v14/job10j/case12609.js`).
  - Every other assertion of test 71 held up to case 12609: group 2 equals the app-kind brake recomputed, the hard rules hold, and the same inputs give the same result.
- **Not done because of the stop:**
  - pass rules (`v14/job10j/PASS_RULES.md`);
  - the read-through;
  - the plain/real games;
  - the 3-0/3-1 run;
  - the test pitcher's games;
  - readings 5 and 6;
  - the breakages.
  The scripts are committed but not run: `v14/job10j/readthrough.js`, `v14/job10j/games.js` (items 2, 4 and 5 in one run), `v14/job10j/threeball.js` and `v14/job10j/engines.js`.

## For the loop manager (a question, not decided here)

Test 71's last condition, as worded, fails for 2 of 729 changed calls, and in both the engine does what ruling 2 says. Neither option below changes a call:
1. Reword the condition to "two fastball app kinds among the arsenal and the game log together, or two fastball pitches in the arsenal" (all 729 meet it), and keep the rest of test 71.
2. Drop the condition and keep "every changed call has different group-2 members", which is already in test 71 (all 729 meet it).

My recommendation: (1). It says what the prompt meant and is still a real check.

## Tests changed and added

- **Test 42 (vi).**
  - It said another pitcher's sinker foul releases a four-seam whiff (one HS kind). Under ruling 2 the sinker is another pitch, so the four-seam stays in group 2; the case now expects that.
  - A new line checks that another pitcher's four-seam foul does release it, so "any pitcher" is kept.
  - The summary says "by app kind" instead of "by HS kind".
  - Reason: required by the change.
- **Test 65.**
  - It pins the engine to 677976a7's (revision 18) wherever revision 19's change does not reach. With the brake split, group 2 differs when there are several fastball kinds (it failed at test 1 case 17).
  - Its old engine now gets revision 20's two brake lines (flip 5's text, `BRAKE_APP_KIND`), each checked to be found once.
  - Reason: required by the change.
- **`drawPool` and `poolOf`.** `drawPool` (test file) and `poolOf` (`v14/job10e/lib.js`) read `draw.close[].missed` and do not recompute group 2, so neither changed. The planned check of both against the engine's own pool (read-through rows plus 20,000 random situations) was not run, because of the stop.
- **New tests 67-71** use two test pitchers:
  - a two-fastball pitcher: Fastball FB, Cutter FC, Changeup CH, Slider SL; hand R; no tags;
  - a sinker pitcher: Two-seam SI tagged `two-seam`, Sinker SI untagged, Changeup, Slider.
  Tests 67, 68, 69 and 70 pass; 71 fails as above. Test 68 shows START's result by loading `git show df92ef14:app/engine_v14.js` (sha256 checked).
- **Tests 19 and 20** are unchanged and pass.
- **Breakages** were not run (stopped first).

## Guard and engine tests, run fresh on dc9dba17 (`363e68dc` adds only these output files)

`python tests_guard_2026.py` (`v14/job10j/guard_after.txt`):
```
  ok   clean int seasons pass
  ok   one 2026 int season raises
  ok   2027 raises
  ok   string seasons: '2026' raises
  ok   float seasons with NaN: 2026.0 raises
  ok   dates: a 2026 date raises
  ok   dates: 2025 dates pass
  ok   unreadable season raises
  ok   empty passes
  ok   check_season 2026 raises
  ok   check_season 2025 passes
  ok   pandas column with 2026 raises
0 failures
```

`node app/engine_v14_test.js` (full output in `v14/job10j/test_after.txt`): tests 1-51 and 62-70 print `ok`, including:
```
ok   19 coach-logic checks (12 checks: 54 three-ball chase/strike pairs, 15 kind x chase-intent in-play adjustments, 3420 walk states (2 with the walk ahead, each showing the walk option))
ok   20 the walk option (2 spots shown, 3rd-inning 0-0 absent, 16902 compared, 106 with the option, 108 lines checked)
ok   42 the missed-pitch brake: ... by app kind across pitchers; piece 4 unchanged)
ok   65 groups 1 and 2, and a pool with no better non-starter, are START's engine exactly (... finishes 502, missed 11928, all 19324, starts with no better non-starter 1329; group 3 keeping a better non-starter 724 (of them 724 differ: call or reason line))
ok   67 two fastballs: after a four-seam whiff a close four-seam call is in group 2, a close cutter call is not (54 situations: four-seam close 83 times (in group 2 every time), cutter close 100 times (never), both close in 54)
ok   68 a whiff on the four-seam, then a foul on the cutter: the four-seam stays in group 2 (under START the foul released it) (four-seam close 83 times, in group 2 every time; START's engine: out of group 2 every time (the cutter foul released it); a four-seam foul releases it)
ok   69 SI covers two-seam and sinker: a sinker tagged two-seam and one untagged count as one pitch (after a two-seam whiff the untagged sinker is in group 2 (107 close calls) and so is the two-seam (97); either one's whiff brakes both, either one's foul releases both)
ok   70 piece 4 unchanged: after a four-seam whiff the cutter's chances (bump on) equal START's (144 explain() results equal START's exactly; the four-seam's and cutter's x4 = 1 after any fastball whiff)
FAIL 71 20,000 random situations: group 2 is the app-kind brake, recomputed; hard rules; same inputs same result; every change has two fastball kinds: case 12609: the call changed with one fastball pitch and one fastball kind in the log
1 FAILED
```

## Files changed

- `app/engine_v14.js`, `app/engine_v14_test.js`, `docs/SPEC_v14_output_contract.md`.
- New in `v14/job10j/`: engines.js, games.js, readthrough.js, threeball.js, case12609.js, case12609.txt, guard_after.txt, test_after.txt.
- This report (to be saved by the manager).
- START's engine is saved as `$PITCHIQ_DATA/fits/v14/job10j/engine_old.js` (sha256 af5657a4...).

## Fixes I made (purely technical)

- Before any pass rule existed, I ran `v14/job10j/games.js` once on task 120 (pitcher 10 then pitcher 8, World P, lineup R) into the scratch folder, to check the script runs.
- Its header counters were all 0: hard rules, NEW = START+5, pools, and the brake recompute.
- I did not read any calls-changed number from it. It is reported here so it is on the record.

## Decided by the loop

- **The test pitcher's arsenal:** Fastball FB, Cutter FC, Changeup CH, Slider SL; hand R; no tags; grades blank. This is section 5's example as written (`P10` in the test file). No app call changes.
- **The sinker pitcher of test 69:** two SI pitches in one arsenal ("Two-seam" tagged `two-seam`, "Sinker" untagged) plus a changeup and a slider, so both SI shapes can be close in the same situation. No app call changes.
- **`app/engine_v14_bench.html` not rebuilt.** It has been stale since job 10g (it inlines `engine_v14 job10g (contract rev 18)`). Test 13 checks only the engine's last 30 lines, and rebuilding the bench is outside this job's one change. No call changes.
- **Planned for the games (not run).** Each game is played by START's engine, and every engine is called on each state, as job B did with the engine before its change. Flip 6 on NEW is written on NEW's brake line, because flip 6's own text is not found in NEW. **Flagged**, only because it decides which states the measurement sees; nothing was measured.
- **Noted for the pitching-change design.** Pitcher 10 (FB, FC) and pitcher 8 (SI) share no fastball app kind; only the changeup is shared. So under revision 20, a whiff against one cannot put the other's fastball in group 2. The reading-6 example the prompt asks for ("the other pitcher's same-kind fastball") cannot happen with these two pitchers; it would show with a changeup instead. Not measured.
