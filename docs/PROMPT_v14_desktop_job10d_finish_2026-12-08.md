# V1.4 job 10d, finish (round 3, job B): job 10d under Drew's ruling 1, and its nine call-changing readings re-checked

Written by the loop manager on Dec 8, 2026. Job 10d (engine fixes, contract revision 17; commits 6b25da1f, 5adc6386,
5341d224, ccd61c9c, 9257637a) was built and reviewed clean twice in round 2, and parked only on B4. Drew's ruling 1 of
Dec 8 settles B4, and job C2 (job 10i, contract revision 19, `v14/REPORT_job10i.md`) built it. This job finishes job 10d.
**It changes no engine, bundle, contract formula or test.** It measures and reports.

## 0. Where and how

- Worktree `C:/dev/pc-v14`, branch `feat/v14-partner` only. `PITCHIQ_DATA=C:\dev\pitchiq-data-final` in every shell.
- Read `v14/loop/HARD_LIMITS.md` and `v14/loop/RULINGS.md` (last section, Dec 8). Commit as Claude
  (`git -c user.name=Claude -c user.email=noreply@anthropic.com`), ending each message with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` and
  `Claude-Session: https://claude.ai/code/session_01T2gZh9yUkAsmCixxGwMJne`. Push to `origin feat/v14-partner`, no force.
- START = `git rev-parse HEAD` when you begin (job C2's last commit). OLD = job 10i's START engine, `677976a7` (the old
  filter, revision 18); NEW = the engine at START (revision 19). Same bundle (own hash `74ae6669...`).
- Heavy runs in parallel over cores minus 2 (24 cores), memory guard, fixed seeds; show one serial = parallel check.
- No HS data is read. Outputs under `v14/job10d_finish/`, part files under `$PITCHIQ_DATA/fits/v14/job10d_finish/`.
- If your tool refuses a file, return its text and name it; the loop manager saves it.

## 1. The nine readings (from `v14/loop/DECISIONS_NEEDED.md`, "Round 2 / Job B (10d): readings that change calls")

For each reading, make a **flip**: the smallest in-memory edit of the engine text that gives the other reading. Write
each flip as a line replacement applied to the engine text (as `v14/job10e/lib.js` `variantSource` does), each edit
found exactly once, and keep the edited texts outside the repo for the record. Suggested flips (you may choose a smaller
equivalent edit; list the exact edit in the report):
1. Chase-up fastball counts as "up" for setup 1 (`areas_of`, `app/engine_v14.js:723`) -> flip: only zone spots count.
2. Setups 3, 4 and 9 have no area, so a fastball with no spot still starts setup 3 -> flip: a strike call with no spot
   starts none of setups 3, 4, 9.
3. A coach spot or a door counts as the call's own aim -> flip: the aim test ignores coach spots and doors (it uses only
   the spot 4.3 steps 2-4 would give).
4. The starting spot (4.3 step 3) is worked out before the aim test -> flip: the aim test uses the spot without step 3.
5. Brake "pitch type" = HS kind (FB, SI, FC one kind) -> flip: the app's kind (FB, SI, FC separate) in the brake only.
   (Information only. This is close to ruling 3's split but is NOT a build of it; ruling 3's job E2 stopped because the
   HS data has one fastball kind. Say so beside the numbers.)
6. Brake counts swings against any of our pitchers, whole game -> flip: the current pitcher only.
7. Only a foul or ball in play releases the brake (latest swing) -> flip: the latest pitch of that kind, taken or swung.
8. Only the group is braked; piece 4 stays on -> flip: piece 4 (x4) also off while the brake is released.
9. Setup 7's aim test is zone spots only -> flip: chase-up also counts for setup 7.

## 2. Measurements, each flip under OLD and under NEW

For each flip f and each engine E in {OLD, NEW}, compare E with E+f on the same states and seeds:
- **Read-through**: job 10e's 42 states, built as `v14/job10i/compare.js` builds them (seed 20261205, each row's own
  coach choices). List the rows whose call changes under E+f, for E = OLD and E = NEW.
- **Whole games**: the states of job 10i's games (plain World P and real World R; `v14/job10e/games.js` part files of
  job 10i's fix run, or a re-run with the same seeds), calls of E and E+f on each state: share whose pitch or intent
  differs, plain / real.
- **3-0 / 3-1**: job 10i's generator stream (`rngFrom(20261207)`, 2,000 at each count): calls that change, and the
  hard rules on every call of every flipped engine.

A reading **changed under ruling 1** when, between OLD and NEW, its set of read-through rows differs, or its plain or
real share differs by any amount you can't attribute to the same calls. Report the numbers for all nine and name the
ones that changed, with each changed row (row, old call under E, call under E+f, reason lines). No judgement words about
which reading is right; Drew rules.

## 3. Job 10d's own checks on the final engine

- `python tests_guard_2026.py` and `node app/engine_v14_test.js`, run fresh on your final commit; paste the output.
- Read-through on NEW (START): it must equal job 10i's new page (`v14/job10i/readthrough.json`) row for row; say that no
  call changes from job 10i (this job changes no engine). Calls changed by this job: 0 (plain and real); 3-0 and 3-1: 0
  of 2,000 each; hard rules on all of them.
- B4 on NEW: quote job 10i's grid result (whole-pool chase-ups 1,005 -> 0; chase-ups with a better non-starter left out:
  0) and re-run `v14/job10i/b4grid.js` once to confirm it reproduces.
- Job 10d's chase-up split (`v14/job10d/chaseup_split.txt`, review 3's table) re-run on NEW: how many of job 10d's
  1,307 / 1,435 changed calls (FB+SL / FB+CB) still differ from the pre-10d engine, by the same causes.

## 4. Pass rules (commit `v14/job10d_finish/PASS_RULES.md` before any number they judge is read; never change them)

At least: guard 0 failures; engine tests ALL TESTS PASSED; engine, bundle, contract formulas and tests byte-identical
to START (hashes before and after); NEW's read-through equals job 10i's page; hard rules on every measured call of every
engine and flip; every flip edit found exactly once; serial = parallel.

## 5. Report `v14/REPORT_job10d_finish.md`

Answer first in plain words: job 10d is finished under ruling 1 (or why not); the table of nine readings (what it is,
flip, read-through rows and plain / real share under OLD and under NEW, changed or not); every changed row; the checks of
section 3 with pasted output; "Decided by the loop" (each flip's exact edit is a loop choice; any choice that changes
calls is **Flagged**); "Fixes I made"; files changed. Return the commit ids and the answer section in your final message.
