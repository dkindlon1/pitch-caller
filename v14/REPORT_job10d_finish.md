> Note from the loop manager: the builder's tool refused to write this file, so the builder returned its full text and the loop manager saved it here verbatim. After reviews 1 to 6 the loop manager corrected the report text (marked "[corrected after review]" and listed in the last section) and added one script with its output (`readthrough_draw.js`, `readthrough_draw.txt`, after review 4). No other script, output or number changed.

# V1.4 job 10d, finish (round 3, job B): job 10d under ruling 1, and its nine readings re-checked

Branch `feat/v14-partner`. START = `9aa6c0d88ead0040d9bbb862122aa16888deef1c` (job C2's last commit). OLD = `677976a7`'s engine (revision 18, sha256 1f8d8e41...). NEW = START's engine (revision 19, sha256 af5657a4...). Same bundle (own hash 74ae6669...). This job changed no engine, bundle, contract or test. Pass rules are in `v14/job10d_finish/PASS_RULES.md`, committed in `bae2928b` with the flips (`v14/job10d_finish/flips.js`) before any measurement.

Commits: `bae2928b`, `91a8f98c`, `24b9dda7`, `22769c29`, `0d2d1d48` (builder); report saved `e4d2f327`; loop manager's corrections `135d3cd8`, `280e5416` and the commit that adds this line.

## Answer

**Job 10d is finished under ruling 1.** Every pass rule holds:
- The engine, bundle, contract and tests are byte-identical to START.
- NEW's read-through equals job 10i's page, row for row.
- This job changed 0 calls. In the plain and real games, NEW's call equals job 10i's on all 366,986 states. At 3-0 and 3-1: 0 of 2,000 at each count.
- The hard rules hold on every measured call of every engine and flip.
- B4 on NEW reproduces job 10i's grid: whole-pool chase-ups go from 1,005 to 0, and 0 chase-ups are called with a better non-starter left out.

**The nine readings.** By the rule fixed in the pass-rules file:
- Seven readings **changed under ruling 1**: 1, 2, 3, 4, 7, 8 and 9. [corrected after review] Reading 9 counts through flip 9b. Reading 9 as worded (setup 7's start aim test) changes no call; the wider 9b, which also flips the older pitch-before test that job 10d copied, does. The line reading 9 names ("engine :802" when the reading was written, `setup_applies` at `:815` today) is flipped only by 9b. The main flip 9 edits `aim_fits` (`:909`), a line that can never act, because `could_start` (`:896`) offers setup 7 only to strike calls. So "9 did not change" was a result of a flip that tests nothing.
- Two did not change: 5 and 6. [corrected after review] For these two, "did not change" means "can't be seen here", not "ruling 1 leaves them alone". In the games no pitcher has two fastball kinds and every hitter faces one pitcher, so flips 5 and 6 never act there; the same holds in the 42 read-through states (review 3 checked). In the 3-0 / 3-1 stream they do act, but no setup starts at 3-0 or 3-1, so ruling 1 (which only changes the pool of calls that start a setup) can't act there. No measurement in this job could show these two changing under ruling 1. Readings 7 and 8, the same kind of brake reading, did change, through group 3.

Only one read-through row changes its call anywhere. Under OLD, flipping reading 1 changes row 27's call. Under NEW it doesn't, because job 10i already made row 27 "Fastball, strike". [corrected after review] Some flips change other fields on rows Drew was shown, with the same call; most visibly flip 2 changes the draw chances on rows 11 and 18 (see "Same call, other fields").

Every other change of call shows only in the games' shares: the same flip changes a different set of states under OLD than under NEW. For readings 1 to 4, most of those states are ones where ruling 1 itself changed the call. Readings 7 and 8 are different: they involve no setup themselves. For flip 7, every state where its effect differs between OLD and NEW has the same call under OLD and NEW without the flip, so the difference comes from the flipped brake letting the draw reach group 3, where ruling 1's pool acts. Flip 8 changes piece 4's values, not group membership; that holds for only 510 of 1,362 (plain) and 460 of 1,243 (real) of its differing states, and on the rest ruling 1 already changed the call (see below). [corrected after review]

## The nine readings, each flipped under OLD and under NEW

A call "changes" when E+f's pitch or intent differs from E's on the same state and seed. The three sources:
- **Read-through:** job 10e's 42 states, seed 20261205, each row's own coach choices.
- **Games:** the states of job 10i's fix run (World P 182,109 calls, World R 184,877).
- **3-0 / 3-1:** job 10i's generator stream (`rngFrom(20261207)`), 2,000 at each count. Here a change also counts the spot.

| # | Reading (as built) | Flip | Read-through rows, OLD / NEW | Plain share, OLD / NEW | Real share, OLD / NEW | 3-0, 3-1, OLD / NEW | Changed under ruling 1 |
|---|---|---|---|---|---|---|---|
| 1 | A chase-up fastball counts as "up" for setup 1 | Only zone spots count as "up" (`areas_of`) | 27 / none | 0.88% / 0.33% | 3.15% / 1.90% | 0, 0 / 0, 0 | **yes** (rows and games) |
| 2 | Setups 3, 4, 9 have no area, so a fastball with no spot still starts setup 3 | A strike call with no spot starts none of 3, 4, 9 (this also stops no-spot off-speed strikes from starting 4 and 9, wider than the reading's example) | none / none (draw chances change on row 11, and on row 18 under OLD only) | 4.35% / 2.35% | 6.03% / 2.03% | 0, 0 / 0, 0 | **yes** (games) |
| 3 | A coach spot or a door counts as the call's own aim | The aim test ignores coach spots and doors (the games use no coach choices, so only the door half shows there; one read-through row has a coach spot, row 26, spot down-away; Drew's example, a coach spot "up", is not tested) | none / none | 0.12% / 0.06% | 0.09% / 0.03% | 0, 0 / 0, 0 | **yes** (games) |
| 4 | The starting spot (4.3 step 3) is worked out before the aim test | The aim test uses the spot without step 3 | none / none | 0.16% / 0.08% | 0.18% / 0.07% | 0, 0 / 0, 0 | **yes** (games) |
| 5 | Brake "pitch type" = HS kind (FB, SI, FC one kind) | The app's kind, in the brake only | none / none | 0.00% / 0.00% | 0.00% / 0.00% | 104, 78 / 104, 78 | no (can't be seen here) [corrected after review] |
| 6 | Brake counts swings against any of our pitchers, whole game | The current pitcher only (flips only "any of our pitchers"; "whole game" is not flipped, so the verdict covers that half only) | none / none | 0.00% / 0.00% | 0.00% / 0.00% | 62, 47 / 62, 47 | no (can't be seen here) [corrected after review] |
| 7 | Only a foul or ball in play releases the brake (latest swing) | The latest pitch of that kind, taken or swung | none / none | 2.21% / 2.18% | 3.19% / 3.01% | 79, 56 / 79, 56 | **yes** (games) |
| 8 | Only the group is braked; piece 4 stays on | Piece 4 (x4) also off while the brake is released | none / none | 1.91% / 1.94% | 2.11% / 2.17% | 15, 38 / 15, 38 | **yes** (games) |
| 9 | Setup 7's aim test is zone spots only | Chase-up also passes setup 7's start aim test | none / none | 0.00% / 0.00% | 0.00% / 0.00% | 0, 0 / 0, 0 | this flip can't act; **yes** through 9b (the line reading 9 names) [corrected after review] |
| 1b | (information) as 1, start aim test only | Only zone spots count as "up" in `aim_fits` | 27 / none | 0.61% / 0.08% | 1.65% / 0.45% | 0, 0 / 0, 0 | yes |
| 9b | (information) as 9, and on the pitch before | Chase-up passes setup 7's area test in `aim_fits` and `setup_applies` | none / none | 0.09% / 0.12% | 0.12% / 0.14% | 0, 0 / 0, 0 | yes |

How the game states split (`v14/job10d_finish/games_summary.txt`; each cell is P / R, P = plain, R = real):

| # | Change under both, same pair of calls | Both, other pair | Only OLD | Only NEW | Of the differing states: OLD's call ≠ NEW's (ruling 1's own change) |
|---|---|---|---|---|---|
| 1 | 504 / 2,911 | 67 / 362 | 1,030 / 2,557 | 39 / 243 | 1,104 of 1,136 / 3,039 of 3,162 |
| 2 | 4,199 / 3,592 | 50 / 122 | 3,668 / 7,442 | 23 / 34 | 2,545 of 3,741 / 4,383 of 7,598 |
| 3 | 100 / 57 | 4 / 6 | 118 / 96 | 2 / 0 | 113 of 124 / 72 of 102 |
| 4 | 117 / 86 | 22 / 36 | 151 / 215 | 0 / 0 | 169 of 173 / 223 of 251 |
| 7 | 3,485 / 4,682 | 187 / 555 | 356 / 660 | 299 / 337 | 0 of 842 / 0 of 1,552 |
| 8 | 2,704 / 3,248 | 242 / 180 | 540 / 471 | 580 / 592 | 852 of 1,362 / 783 of 1,243 |
| 1b | 46 / 261 | 65 / 326 | 1,000 / 2,460 | 36 / 236 | 1,099 of 1,101 / 3,006 of 3,022 |
| 9b | 161 / 220 | 2 / 4 | 1 / 3 | 54 / 29 | 57 of 57 / 36 of 36 |

Spot-only changes (same pitch and intent) happen for flip 1 only: plain 101 under OLD and 108 under NEW, real 1,111 and 1,155.

Plain facts beside the numbers:
- **Reading 5 is information only.** It is close to ruling 3's split, but it is NOT a build of it: ruling 3's job E2 stopped because the HS data has one fastball kind.
  - In the games it changes nothing, because no game pitcher has two fastball kinds. The nine arsenals are FB,CB,CH; FB,SL,CH; FB,CH; FB,CB,CH; FB,SL,CH; FB,CB,CH; FC,CH,SL; SI,CH; FB,SL,CH.
  - The 3-0 / 3-1 stream uses random arsenals. There it changes 104 and 78 calls, the same under OLD and NEW.
- **Reading 6:** in job 10i's games every hitter faces one pitcher, so the flip cannot act there. In the 3-0 / 3-1 stream it changes 62 and 47 calls, the same under OLD and NEW.
- **Reading 9:** the flip changes nothing anywhere, under either engine.
  - `could_start` (`app/engine_v14.js:896`) lets only intent strike start setup 7, so a chase-up never reaches setup 7's aim test.
  - Flip 9b also changes the pitch-before test (`app/engine_v14.js:815`), and that one changes calls.
- **Readings 7 and 8 are brake readings.**
  - Flip 7: on every state where its effect differs between OLD and NEW, OLD and NEW make the same call without the flip. So the difference comes from the flipped engines meeting ruling 1's group 3.
  - Flip 8: the same holds for 510 of 1,362 (plain) and 460 of 1,243 (real) of its differing states.
- At 3-0 and 3-1 no flip gives different counts under OLD and NEW (no setup starts there).

## Every changed read-through row

There is one: row 27, and only under OLD. Flips 1 and 1b give the same row.

| Row 27, "Curveball off today" (1-1) | OLD | OLD+1 (and OLD+1b) |
|---|---|---|
| Call | Fastball, chase up, spot chase up (pro data) | Fastball, strike, no spot |
| Group | starts | all |
| Reason line | "Fastball (chase up): best pitch here (landing today, 10 of 16 for strikes). Of the close calls, this one starts a setup." | "Fastball, Fastball (chase up) or Changeup: too close to call, mixing so he can't sit on one." |
| Label | "Good setup pitch: fastball up sets up the off-speed pitch low." | "Good setup pitch: sets up the changeup next (he's seen this one)." |
| Draw chances [added after review] | Fastball chase up 100% | Fastball strike 90.0%, Fastball chase up 3.8%, Changeup 6.2% (as job 10i's row 27; the chase-up's start marks go from 1,3 to 3; checked by review 6, not in `readthrough.json`) |

Under NEW, row 27 is already "Fastball, strike, no spot" (job 10i), and NEW+1 and NEW+1b keep it.

Same call, other fields (information only):
- [corrected after review] The first text said "flip 2 changes labels only" and "no other flip changes any field". That was checked only for spot, label and reason line; `readthrough.js` never compared the group or the draw chances. `readthrough_draw.js` (output `readthrough_draw.txt`) now compares both, for every flip under OLD and NEW, on rows where the call stays the same:
  - **Draw chances change on two rows, both by flip 2.** Row 11 ("Runner on third, nobody out"), OLD and NEW: Fastball 100% becomes Fastball 58.5% / Curveball 41.5%. Row 18 ("Every grade blank"), OLD only: Fastball 96.2% / Curveball 3.8% becomes Fastball 88.7% / Curveball 3.5% / Changeup 7.8% (under NEW row 18 already draws 88.7 / 3.5 / 7.8).
  - **The group changes** from "starts" to "all" on rows 1, 11, 18, 29 and 37 under flip 2 (OLD and NEW): the five rows reading 2 names. Under NEW, flips 1 and 1b change row 27's group from "starts" to "all" with the same chances (90.0 / 3.8 / 6.2).
  - **Labels and reason lines (flip 2):** under OLD rows 1, 11, 17, 18, 29, 30 and 37 (reason line also on 11 and 18); under NEW rows 1, 11, 17, 18, 27, 29, 30 and 37 (reason line also on 11).
  - Every other case changes only which setups a close call is marked as starting (or, for flip 7 on row 15, the missed mark), with the same group and chances. No flip changes a spot on a read-through row.

## Job 10d's own checks on the final engine

- **Read-through on NEW** (`readthrough.txt`, check (4)): OLD and NEW give back job 10i's page (`v14/job10i/readthrough.json`, old and new sides) in all 42 rows.
  - Fields compared: pitch, intent, spot, spot source, label, group, reason line, and the close list with draw chances.
  - This job changes no engine, so no call changes from job 10i.
- **Calls changed by this job: 0.**
  - In the games, NEW's call equals job 10i's `c2` columns on 366,986 of 366,986 states, and the replay equals job 10i's `on` rows on all of them.
  - At 3-0 / 3-1 the engine file is START's (sha256 af5657a4...), and OLD against NEW changes 0 of 2,000 at each count.
  - The hard rules (intent strike, no spot) hold on 96,000 calls (24 engines x 4,000).
- **B4 on NEW.** Job 10i's result: whole-pool chase-ups 1,005 -> 0, and 0 chase-ups with a better non-starter left out. The rerun of `v14/job10i/b4grid.js` (`b4grid_rerun.txt`) reproduces it:
  - OLD (the rerun's own output calls it "today (START)", from job 10i's text) [corrected after review]: CU 1,090, WHOLE 1,005.
  - NEW: CU 212, WHOLE 0, LEFT 0, changed 1,575.
  - Hard-rule breaks: 0.
  - The pool rules equal the engines' own pools on 69,120 calls.
  - The rerun's `b4grid.json` equals job 10i's in every key. [corrected after review: it has no run header]
- **Job 10d's chase-up split on NEW** (`chaseup_new.txt`).
  - Part A reproduces job 10d's 1,307 (FB+SL) and 1,435 (FB+CB) changed calls, on job 10d's bundle bf8e56d9.
  - NEW needs piece 6's number, so it cannot load that bundle. Part B therefore calls the pre-10d engine (367c4b72) and NEW on today's bundle, for exactly those situations.
  - FB+SL: **544 of 1,307** still differ from the pre-10d engine. Job 10d's own engine on today's bundle: 980.
  - FB+CB: **770 of 1,435** still differ. Job 10d's engine on today's bundle: 1,226.

  By job 10d's causes (pre-10d call -> job 10d call), how many still differ under NEW:

  | Cause | FB+SL | FB+CB |
  |---|---|---|
  | Fastball strike (starts 1,2) -> off-speed strike (all) | 306 of 591 | 372 of 424 |
  | Fastball strike (starts 1,2,9) -> off-speed strike (starts 9) | 50 of 290 | 42 of 277 |
  | Fastball strike (starts 1,2) -> Fastball chase-up (starts 1) | 90 of 265 (NEW: 48 chase-up, 41 slider strike, 1 chase-down) | 93 of 282 (44 chase-up, 49 curveball strike) |
  | Fastball strike (starts 1,2,7) -> Fastball chase-up (starts 1) | 31 of 48 (9 chase-up) | 106 of 185 (31 chase-up) |
  | Fastball strike (starts 1,2,7) -> off-speed strike (all) | 31 of 45 | 84 of 114 |
  | Fastball strike (starts 1,2,7) -> off-speed chase-down (all) | 36 of 36 | 73 of 109 |
  | 0-0 groups that start 1 and 9 (12+11+9 / 21+14+8), and for FB+CB one more case: Fastball strike (starts 1,2,7) -> Curveball chase-away (all), at 0-2 [corrected after review] | 0 of 32 | 0 of 44 |

  - Fastball chase-up calls left from job 10d's chase-up causes: FB+SL 57 of 313, FB+CB 75 of 467.
  - Whole grid on today's bundle: NEW differs from the pre-10d engine on 902 (FB+SL), 970 (FB+CB), 64 (FB+CH) and 73 (FB+SL+CH). Job 10d's engine differs on 1,332, 1,309, 0 and 0.

### Pass rules (`v14/job10d_finish/PASS_RULES.md`, not changed)

| # | Rule | Result |
|---|---|---|
| 1 | Guard 0 failures | ok (pasted below) |
| 2 | Engine tests ALL TESTS PASSED | ok (pasted below) |
| 3 | Engine, bundle, test file, contract and `app/engine.js` byte-identical to START | ok (`hashes.txt`: all five sha256 equal; `git diff 9aa6c0d8` on them is empty) |
| 4 | NEW's read-through = job 10i's page; OLD's = its old side | ok, 42 of 42 |
| 5 | Hard rules on every measured call of every engine and flip | ok: games 864,216 calls at 2-0/3-0/3-1, 0 broken; 3-0/3-1 96,000 calls, 0; read-through 216 calls, 0 |
| 6 | Every flip edit found exactly once in OLD and NEW; every flipped text differs | ok (`flipcheck.txt`) |
| 7 | Serial = parallel | ok: tasks 0, 1, 18 and 107 have the same sha256 (`serial_vs_parallel.txt`); parallel run of 108 tasks on 22 workers, 472 s |
| 8 | Replayed states are job 10i's; NEW = job 10i's c2 calls | ok: replay differs 0, c2 differs 0, of 366,986 |
| 9 | B4 rerun equals job 10i's grid; WHOLE 0 and LEFT 0 on NEW | ok |

### Guard and engine tests, run fresh on `22769c29` (saved in `0d2d1d48` as `v14/job10d_finish/guard_after.txt` and `test_after.txt`; `0d2d1d48` adds only those two files)

`python tests_guard_2026.py`:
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

`node app/engine_v14_test.js`: these are the result lines. The indented REPORT lines are in `test_after.txt`.
```
ok   1 hard rules never broken (20,000 random situations) (16902 calls, 2701 game-over errors, 397 chase-spot errors, 1003 pitch-around-ignored)
ok   2 the draw replays from the log (2,000 situations) (2000 replayed, 300 recomputed identically)
ok   3 Drew's repeat check: 1,000 draws for 20 situations (54 calls checked, alpha per call 1.85e-5, smallest p 3.10e-2)
ok   4 weights fall in a straight line to 0 at 0.010 x L (2,000 results)
ok   5 coach choices act before the values (shake-off checked on 290 situations; came back as the call after in 212)
ok   6 manual entry builds on like an engine pitch (whiff, called, ball)
ok   7 pieces 2 and 4 match the contract formulas (hand-worked) (piece 2 (plain, other pitcher, sinker, shake-off inside / outside 10, before any pitch, now), piece 4 (5 cases))
ok   8 chances match job 1's own code (fixtures from v14/bundle/fixtures_job3.py) (plain 5000 (max diff 2.2e-16), group 200 (1.1e-16), grade 200 (1.7e-16))
ok   9 grades are the starting point (six kinds x 12 grades; pull from grade 9 toward O/E 1.3 over n = 0..10,000)
ok   10 winning chance is worked out as written (L tied 7th 0.2978, up 10 in 3rd 8.39e-3; decided at up 9 in the 5th (top))
ok   11 spot (1404 strike calls, 20 with a setup spot, none from the pro spot table (cut))
ok   12 no hidden inputs (body search clean, 2 processes identical, 12 errors clear, summary ok)
ok   13 speed (2,000 calls, 6 pitches, 120-pitch log) (median 1.096 ms, slowest 2.715 ms)
ok   14 reason lines (878 of 2,000 drawn)
ok   15 bundle checks on load (real bundle loads; swapped outcomes and a changed number refused)
ok   16 value pieces: chase in-play adjustment and wild-pitch cost (in-play adjustment x3, wild pitch: not ball four, ball four with runner on 2nd / 3rd / loaded, nobody on, strike call)
ok   17 the game changes the call only through the numbers (REPORT + code search) (score and inning read only in validate_situation, win_context and the reason-line text)
ok   18 batting groups (lineup groups, grades, null spot, on deck)
ok   19 coach-logic checks (12 checks: 54 three-ball chase/strike pairs, 15 kind x chase-intent in-play adjustments, 3420 walk states (2 with the walk ahead, each showing the walk option))
ok   20 the walk option (2 spots shown, 3rd-inning 0-0 absent, 16902 compared, 106 with the option, 108 lines checked)
ok   21 a close call that finishes a setup is picked (fastball up, then the off-speed pitch below the zone) (2 of 384 situations had exactly one finishing call; it was picked on every seed and labelled s1_base_chase_down)
ok   22 an untagged fastball strike: no door, no spot and it starts neither setup 1 nor 2; the front door aims it in, it starts setup 2, door label (rev 17) (453 fastball strikes with no setup spot and no start (untagged, rev 17), 157 front doors that start setup 2)
ok   23 a null aim on the pitch before: setups 1, 2 and 7 never apply (7200 calls checked)
ok   24 a null or empty shape: only base terms apply (7200 calls, 7044 with base terms only)
ok   25 door spots: the five counts, opposite side only (54 kind x side x count cells checked)
ok   26 a bundle missing setups, profiles or doors is refused with a clear error (three missing fields refused; empty lists load)
ok   27 a log whose replayed count doesn't match: setups 7 and 9 don't apply, and the result says so (setup 7 and 9 off on mismatched logs, on with matching ones; note shown)
ok   28 20,000 random situations with random game logs: hard rules, spots, same inputs same result (16947 calls; finishers decided 2013, starters 840; door spots 942, setup spots 560)
ok   29 no setup starts at 2-0, 2-1, 3-0, 3-1, with pitch-around in force, or in a decided game (fixed cases plus 1611 random situations at those counts / pitch-around / decided)
ok   30 validity: payoff available and working, setup pitch locatable (off today, shaken now, the 3-in-2-innings + thrown-badly rule (and its exceptions), strike grade 4 / 5.5 / blank)
ok   31 contrast: speed or movement (SI -> CH firm and FC big -> CB power fail; FB rides -> CH firm, FB -> CB, FC -> SL pass)
ok   32 finishing at 3-1 (strike, no engine spot) and at 2-1 (spot down) (3-1: Curve strike, spot null; 2-1: Curve strike, spot down)
ok   33 a setup already finished against this hitter does not narrow the draw again; against another hitter it does (40 situations: setup 1 narrows for a new hitter, not for the hitter who has seen it)
ok   34 20,000 random situations (innings, shake-offs, grades, shapes, aims): hard rules, same inputs same result (16884 calls; finishers decided 307, starters 957)
ok   35 back to the pitch he missed beats starting a setup (0-1, whiffed at a slider earlier) (120 draws: the slider every time, labelled "Back to the pitch he missed earlier.")
ok   36 a call that finishes an unused setup beats one that goes back to the missed pitch (120 draws, every one a finishing call)
ok   37 a fastball strike with untagged pitches and no door: no setup spot, it starts neither setup 1 nor 2, and the label names neither (rev 17) (148 calls: no setup spot, no start of setup 1 or 2, no "fastball in" or "fastball up" label)
ok   38 20,000 random situations: hard rules, the group order, same inputs same result (16905 calls; finishes 317, missed 5800, starts 989, all 9799)
ok   39 a call starts a setup only if its own aim fits (fixed cases) (13 fixed starts; picked fastball strikes: 456 untagged (no spot, no "fastball in / up" label), 81 riding (spot up, starts 1), 47 running (spot in, starts 2))
ok   40 20,000 random situations: a call that starts setup 1, 2 or 7 is aimed there (16996 picked calls and 9322 other close calls checked; picked calls start S1 193, S2 160, S3 667, S4 170, S7 173, S9 124)
ok   41 the label is one sentence: door, else finishes, else the missed pitch, else starts (16960 calls, 7642 labels, each one fixed sentence (door 982, finishes 329, missed 5573, starts 758); setup 4 start sentence 100, of them third off-speed in a row 15; 7 fixed cases)
ok   42 the missed-pitch brake: the group holds only while his latest swing at that pitch type was a miss (slider close in 18 of 18 control situations (missed every time); foul or in play after the whiff: out of the group; taken pitches and a second whiff: in; by HS kind across pitchers; piece 4 unchanged)
ok   43 no starting weight: a finished setup with ratio 1 and no in-play change leaves the value where it was (replaces 25a) (value equal with and without the finished setup (normal and decided game); explain has no start_runs / start_value; a bundle without setup_start_runs loads)
ok   44 the engine reads none of the cut fields (starting weight, location terms, pro spot table) (4000 situations: same result without the cut fields; a spot table that always passes changes no spot; "pro data" only on 938 chase calls)
ok   45 the reason line says "finishes a setup" and "starts a setup" (fixed cases read "Of the close calls, this one finishes a setup." and "Of the close calls, this one starts a setup."; 4000 reason lines clean (29 say finishes, 36 say starts))
ok   46 piece 6 applies on the next pitch after a fastball swing-and-miss or foul, same at-bat (24 cases (FB / SI / FC before; whiff / foul; p1 / p2; alone / after a ball and a called strike): x6 = 1 on SL, CB, CH and 0 on FB, SI, FC; hand formula within 1e-15; late_fastball true)
ok   47 piece 6 applies at no other time (10 cases: empty log; fastball called; fastball ball; fastball in play; slider whiff; curveball foul; changeup whiff; two pitches later; the next at-bat; another hitter)
ok   48 piece 6 with the missed-pitch piece on the same pitch: the two whiff shifts add before the one rescale (slider x4 = 1 and x6 = 1 (hand formula within 1e-15); curveball x4 = 0, x6 = 1; fastball x6 = 0)
ok   49 piece 6's size is the bundle's number, and only the bundle's (shift on the whiff log-odds -0.125477204260402 = bundle -0.12547720426040193 (within 1e-12); doubled bundle gives -0.25095440852080375; removed or string refused)
ok   50 piece 6 adds no words, and the late-on-the-fastball tap still moves nothing (24 cases with the piece on: no words about it; tap on against off in 201 situations: only the tap's note differs)
ok   51 with p6_whiff = 0, piece 6 is gone (16905 situations, 59535 arsenal pitches: two-piece formula within 1e-15 at p6_whiff = 0; no trigger -> same result)
ok   62 B4: a fastball chase-up is never called over a better close call that starts nothing, just to start a setup (fixed cases: FB+SL 91, FB+CB 102 (the Fastball strike in the pool every time; 200 seeds replayed on 3 of each); grid sample 2880 calls, 16 fastball chase-ups, none with a better non-starter left out)
ok   63 the pool is the starters plus the calls that start nothing and are better than the worst starter; a tie goes to the starter (960 random group-3 results (pool = the starters only 613, with a better call that starts nothing 347; 3660 draws replayed); 36 tied cases (e.g. 0-0, 0 out, inning 1; 0-0, 0 out, inning 3): the tie went to the starter in 100 seeds each)
ok   64 20,000 random situations: the pool is the rule (option B), recomputed; better calls stay; hard rules; same inputs same result (16902 calls; group 3 1001, pool keeps a better non-starter 401; 10010 draws replayed from the recomputed pool)
ok   65 groups 1 and 2, and a pool with no better non-starter, are START's engine exactly (same as START's engine (code_version taken out): finishes 502, missed 11760, all 19503, starts with no better non-starter 1292; group 3 keeping a better non-starter 750 (of them 750 differ: call or reason line))
ok   66 the reason line names the better calls; the label is the one the old rules give for the call (new sentence 142; pool keeps a non-starter but no call left out (no group sentence) 195; old sentences kept: several 26, one 130; labels checked 337 (of them the call starts nothing open 211))
ALL TESTS PASSED
```

## Decided by the loop

Each flip's exact edit is a loop choice. Every flip is measured in memory only and changes no call in the app. Choices marked **Flagged** give different measured calls from another possible edit.

1. **Flip 1, where to edit.** The main row uses the prompt's suggestion, `areas_of` (`app/engine_v14.js:727`): `a.up = !!(sp && AREA_UP[sp]) || aim.intent === 'chase_up';` becomes `a.up = !!(sp && AREA_UP[sp]);`.
   - This also changes setup 1 on the pitch before (`setup_applies`, :813).
   - Job 10d's own reading is about the start aim test, so flip 1b edits only `aim_fits` (:907) and is shown beside it.
   - **Flagged**: 1 and 1b give different shares and the same read-through row.
2. **Flip 2:** in `aim_fits`, one line added after the `zone_up` line (:909): `if (area === null && aim.intent === 'strike' && !aim.spot) return false;`. Setups 3, 4 and 9 are the only setups a call can start that have a null area. **Flagged.**
3. **Flip 3:** the return line of `call_aim` (:979) runs the aim test on its own spot. In order, that spot is:
   - the call's chase intent, if it has one;
   - otherwise, except at 2-0 / 3-0 / 3-1, setup 1's or setup 2's finishing spot;
   - otherwise the starting spot;
   - otherwise none.

   The call's own spot is unchanged. **Flagged.**
4. **Flip 4:** two edits in `call_aim`. `if (ss) { ... }` (:976) marks a spot that came from step 3, and the return line (:979) tests `fromStart ? null : spot`. The call keeps its spot. **Flagged.**
5. **Flip 5:** two edits. In `piece_inputs` (:433) `missLast` is keyed by `e.kind`, and in `call_v14` (:1166) it is looked up by `a0.kind`. Piece 4 keeps the HS kind. **Flagged.**
6. **Flip 6:** `&& e.pitcher_id === s.pitcher.id` is added to the brake's swing line (:433). **Flagged.**
7. **Flip 7:** the brake line (:433) drops `SWING_RESULTS[e.result]`, so the latest logged pitch of that kind decides. **Flagged.**
8. **Flip 8:** `var x4 = pin.missed[t] && pin.miss_last[t] ? 1 : 0;` (:483). **Flagged.**
9. **Flip 9, where to edit.** The main row edits only setup 7's start aim test (`aim_fits` :909, `&& aim.intent !== 'chase_up'`).
   - It changes nothing, because `could_start` (:896) never offers setup 7 to a chase-up.
   - Flip 9b also edits the pitch-before test (:815) and is shown beside it.
   - **Flagged**: 9 and 9b give different numbers. [corrected after review] Reading 9's verdict follows 9b.
10. **What counts as a changed call.** Pitch or intent, as the prompt says for the games; the read-through and the games use the same test. Spot-only changes are listed beside. At 3-0 / 3-1 the spot also counts, as in job 10i's threeball script. No call changes from this choice.
11. **The chase-up split's bundle.** NEW cannot load job 10d's bundle, so part B uses today's bundle for both engines. The 1,307 / 1,435 situations are picked on job 10d's bundle (part A). No call changes from this choice.

## Fixes I made

- `v14/job10d_finish/games.js` first required `v14/job10e/games.js` for its small helpers. Inside a worker thread that file starts its own worker code (its last lines run whenever it is not the main thread), so the first parallel run failed. The six helpers (`taskInfo`, `partName`, `sitP`, `sitR`, `seedOf`, `N_TASKS`) are now copied into the script.
- `b4grid_rerun.js` runs the text of `v14/job10i/b4grid.js` with only `require('./common.js')` pointed at job 10i's file, so its outputs go to `v14/job10d_finish/` and not to job 10i's folder.
  - Its last console line still says "-> v14/job10i/b4grid.md" (the unchanged text).
  - The files were written to `v14/job10d_finish/`, and job 10i's files are untouched.
- The loop manager's uncommitted edit to `v14/loop/LOG.md` was in the worktree, so the pull before pushing used `--autostash`. I never staged it.

## Files changed

New, all in `v14/job10d_finish/`:
- `PASS_RULES.md`.
- Scripts: `flips.js`, `flipcheck.js`, `readthrough.js`, `threeball.js`, `games.js`, `games_summary.js`, `b4grid_rerun.js`, `chaseup_new.js`.
- Added by the loop manager after review 4: script `readthrough_draw.js`, output `readthrough_draw.txt`.
- Outputs: `flipcheck.txt`, `readthrough.json`, `readthrough.txt`, `threeball.json`, `threeball.txt`, `games_summary.json`, `games_summary.txt`, `serial_vs_parallel.txt`, `b4grid.json`, `b4grid.md`, `b4grid_rerun.txt`, `chaseup_new.txt`, `hashes.txt`, `guard_after.txt`, `test_after.txt`.

This report is new too. Part files and engine texts are outside the repo, under `$PITCHIQ_DATA/fits/v14/job10d_finish/`:
- `games/parts` (108 files) and `games/serial` (4).
- `engines/`: OLD 677976a7, 367c4b72, 9257637a, ccd61c9c and bundle bf8e56d9.
- `flipped/`: the 22 flipped texts, with sha256 listed in `flipcheck.txt`.

Nothing else of this job changed. (The loop's own files and job 10g2's files also changed on the branch in this time; the data folder also holds the run logs `games_parallel.log` and `games_serial.log`.)

## What I could not do

Nothing is outstanding. One point to read with care: part B of the chase-up split runs on today's bundle, because NEW cannot load job 10d's bundle.

## Corrections after review (loop manager)

Reviews 1 and 2 (fresh, at `e4d2f327`) reproduced every number; review 2 found two untrue statements, now corrected above:
1. The answer said reading 9 did not change. The main flip 9 edits a line that can never act. Flip 9b flips the line reading 9 names, and it changed under ruling 1 (plain 0.09% / 0.12%, real 0.12% / 0.14%; split P only-OLD 1, only-NEW 54, other pair 2; R 3 / 29 / 4). Reading 9 now counts as changed. **Flagged** (decided by the loop): the verdict for reading 9 follows 9b, not the main flip; this changes no call. Pass rule 6 checks that a flip's text is found and differs, not that the flip can act, so it could not catch this.
2. Readings 5 and 6 are now marked "can't be seen here" (reason in the answer).

Other points from the reviews, for the reader:
- Flip 6 tests only half of reading 6: "any of our pitchers" becomes "the current pitcher". "Whole game" is not flipped.
- Flip 2 also stops no-spot off-speed strikes from starting setups 4 and 9, which is wider than the reading's example (a fastball starting setup 3). It follows the prompt.
- Reading 3: the games use no coach choices, so only its door half can show in the games. The coach-spot half shows only in the read-through, which has one coach spot (row 26, spot down-away), where it changes nothing; Drew's example (a coach spot "up") is not tested anywhere.
- Chase-up split [corrected after review 7]: of the drop from 1,307 to 544 (FB+SL), less than half comes from the bundle change since job 10d (1,307 -> 980 with job 10d's own engine on today's bundle: 327 of 763) and most from the engine change since then (980 -> 544: 436), which in this grid is ruling 1 (job 10g's piece 6 is also in that change, but the grid's logs have no swings, so it can't fire). FB+CB: 1,435 -> 1,226 -> 770 (bundle 209 of 665, engine 456). "Still differ" means any difference from the pre-10d call; in some cases NEW makes a third call.
- Pass rules 1 and 2 were run on `22769c29`. `0d2d1d48` and `e4d2f327` add only output files and this report; both reviewers' fresh runs on `e4d2f327` pass.

After reviews 3 and 4 (fresh, at `135d3cd8`; review 3 clean, review 4 one blocker): the read-through check never compared the group or the draw chances, so "flip 2 changes labels only" was untrue; flip 2 changes the draw on rows 11 and 18 and the group on rows 1, 11, 18, 29 and 37. Added `readthrough_draw.js` / `readthrough_draw.txt` and corrected the text. Also: the table row for 9 now reads "yes through 9b"; flips 2, 3 and 6's scope sits beside their rows; flip 8's mechanism stated as in the body; 5 and 6 also can't act in the read-through. No call verdict and no number changed.

After reviews 5 and 6 (fresh, at `280e5416`; review 6 clean, review 5 one blocker): the top note and "Files changed" were out of date after the script added for review 4; both fixed, with the commit list. Also: reading 9's wording in the answer; row 18's draw change is OLD only in the table; row 27's draw chances under OLD+1 added. No verdict or number changed.

After reviews 7 and 8 (fresh, at `245f442b`; review 8 clean; review 7 one blocker): the chase-up split sentence added after review 2 said most of the drop came from the bundle; by the report's own numbers most came from ruling 1 (FB+SL 436 of 763, FB+CB 456 of 665). Fixed. Also "Nothing else changed" made exact. Flip 5's `:1166` is NEW's line (OLD's is `:1164`). The pasted guard and tests ran on `22769c29`; later commits add only outputs, text and `readthrough_draw.js`, and every reviewer's fresh run on later commits passed.

