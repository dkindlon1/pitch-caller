# Prompt: V1.4 job 10e, measuring only: read-through with at-bat logs, full-game predictability, filter on / off

Run in Claude Code on the desktop, in a **fresh** session. Paste everything below the line.

---

**Branch:** `feat/v14-partner`. Worktree: `C:/dev/pc-v14`. `git pull` first. The loop manager committed this file
before you started, so HEAD is a commit after `c03b6b0d` (the job was planned at `c03b6b0d`; every `file:line` below
is from that commit). Do not expect a fixed commit id: run `git rev-parse HEAD`, and give the HEAD you started from in
the report's first lines. Set
`PITCHIQ_DATA=C:\dev\pitchiq-data-final` in every shell. Run every command from `C:/dev/pc-v14` (Git Bash syntax).

You know nothing about this project yet. Read these first, in this order:
1. `v14/loop/RULINGS.md` (Drew's rulings; Drew owns the project; never contradict or extend them).
2. `v14/loop/HARD_LIMITS.md` (limits for every job, and when to park).
3. `docs/SPEC_v14_output_contract.md` (the contract, revision 16): sections 2.1, 4.2 (lines 246-290), 4.4a, 6.
4. `app/engine_v14.js` lines 1105-1259 (`call_v14`), 1015-1047 (`walk_option`), 1262-1289 (`explain`). **Not**
   `app/engine.js`: that is V1.3; this job never touches or reads it, it is only hashed (steps 0 and 9).
5. `app/engine_v14_test.js` lines 57-188 (the generator and helpers) and 1094-1167 (test 20, the walk option).
6. `v14/job9c/predictability.js`, `v14/job9c/tilt.js`, `v14/job9c/readthrough.js`, `v14/job9/cases.js`,
   `v14/job6/readthrough.js` lines 100-140, `v14/READTHROUGH_job9c.md`, `v14/REPORT_job9b.md` lines 26-29, 170-200,
   266-272, `v14/REPORT_job9c.md`.

## Why

Drew's words for this job:

> Job 10e, measuring only, no engine or bundle change: a read-through where every row has an at-bat log and shows the
> walk option; a full-game predictability check (one pitcher, three times through a lineup: how often does someone who
> knows the count, the last pitch and this pitcher's earlier calls guess the pitch type); pool concentration; the same
> games with the filter on and the filter off, side by side. Report how often 3-2 is a single sure pitch. Then PARK the
> filter question for Drew with those numbers.

and his ruling (`v14/loop/RULINGS.md`): "Setups stay a filter for now. The full-game check reports filter on and filter
off; Drew rules from it."

**The filter** is this, in `app/engine_v14.js` lines 1133-1139. After the close list is built (every legal call within
0.010 runs x L of the best), the draw is made only among the first group that is not empty: close calls that finish a
setup not yet used against this hitter; else close calls that go back to a pitch he missed; else close calls that start
an unused setup; else all close calls (contract 4.2 step 4, lines 278-284).

**When this runs, two other jobs are parked** (job 10d, the engine fixes; job 10c part 2, the base refit). So this job
measures the engine and the bundle exactly as they are in the repo now. The scripts take the engine file and the bundle
file as arguments so they can be run again, unchanged, after those jobs and the tag-pooling job land.

What is wrong with what we have today, one line each:
- In `v14/READTHROUGH_job9c.md`, rows 2-32 have no at-bat log even at 0-2 or 3-2 (the engine itself notes "This
  at-bat's logged pitches don't add up to the count"), and no row shows the walk option.
- The only predictability check (`v14/job9c/predictability.js`) is 2,000 unrelated at-bats, each with a different
  random pitcher. Nobody has looked at one pitcher over a whole game.
- Nobody has measured what the filter does to how easy the pitcher is to guess.

## What we don't want

- **No engine, bundle, test or contract change.** `app/engine_v14.js`, `app/engine_v14_bundle.json`,
  `app/engine_v14_test.js`, `app/engine_v14_bench.html`, `docs/SPEC_v14_output_contract.md`, `app/engine.js` and
  everything under `v14/bundle/` are byte for byte the same before and after. Existing scripts under `v14/job*/` are
  not edited either. Only `v14/job9/cases.js` is `require`d. Code from `v14/job9c/*.js` and `v14/job6/readthrough.js`
  is copied into your own files, never `require`d and never run: they write files when loaded
  (`v14/job9c/predictability.js:109`, `tilt.js:67`, `readthrough.js:68-69`, which rewrites `v14/READTHROUGH_job9c.md`;
  `v14/job6/readthrough.js:177`), and `predictability.js` and `tilt.js` load `engines.js`, which runs `git show`.
- **No judging.** This job judges nothing: it reports numbers and parks one question. There are no pass rules. Do not
  call any number good, bad, high or low. Do not introduce a threshold, cut-off, cap or floor. Where a measure could be
  defined more than one way, this prompt tells you to report it each way, side by side.
- **No grade from you.** Only Drew grades read-through rows. Every row and every remark is marked "proposed".
- **No ruling from you.** You do not decide the filter question. You draft it for Drew, with your recommendation marked
  as your own.
- No HS data after 2023, no snapshot or archive file, no 2024 check, no refit, no bundle build. Nothing touches `main`,
  tags, production or Supabase.
- No `git add -A`. The folder `v14/loop/` belongs to the loop manager: do not add, edit or commit it. No force-push.
- No player id, pitcher id or game id in any file that goes into git.

## Judged numbers

**None.** Every number in this job is shown to Drew, not judged. So no pass-rule commit is needed. The self-checks in
"Tests to add" are yes/no facts about your scripts (same seed, same result; serial equals parallel; the filter-on run
equals the unmodified engine). If one fails, the bug is in your script: fix the script, never the engine (the one
exception, for a later run on another engine, is the last paragraph of "Tests to add").

## Park conditions

Stop and return **"PARK: <the question in one plain sentence>"** when:
- the job needs a choice `RULINGS.md` and this prompt do not settle, or two rulings conflict;
- the guard fails, or `node app/engine_v14_test.js` does not end with `ALL TESTS PASSED` (find the cause first; never
  force it; never edit the test);
- any of the six protected files' hashes change, or you find a step cannot be done without changing one;
- the three filter lines (step 2) are not each found exactly once in the engine file you were given;
- fewer than 200 real game shells qualify (step 4), or fewer than 200 of the shells written are accepted by the
  engine (step 5, World R: checked when the accepted list is worked out, before any World R game is run);
- a read-through row gets no at-bat log in 5,000 tries (step 8);
- any one step would take more than one hour of compute.

A park message has: the question, the options, what each option would change in the calls, the evidence with file and
line, and your recommendation marked as your own. Say which files are modified and uncommitted. Never guess a ruling to
keep moving.

**This job also ends with a park**: the filter question (step 9). That one is the planned result.

## Where things go

- Code: `v14/job10e/` (new folder).
- Small outputs, in git: `v14/job10e/<label>/` (tables, summaries, self-check output, hashes). For this run
  `<label>` = `pre10d_prerefit`.
- Large outputs, **outside git**: `$PITCHIQ_DATA/fits/v14/job10e/` (the real game shells, the per-pitch files).
- The read-through: `v14/READTHROUGH_job10e.md`. The report: `v14/REPORT_job10e.md`.

Every script takes `--engine <path>` (default `app/engine_v14.js`), `--bundle <path>` (default
`app/engine_v14_bundle.json`) and `--label <text>`. Nothing else in a script names the engine or the bundle. A later
run with another engine or bundle is the same commands with a new label.

## Steps, in order

### 0. Guard, tests, hashes before

```
export PITCHIQ_DATA='C:\dev\pitchiq-data-final'
mkdir -p v14/job10e/pre10d_prerefit
python tests_guard_2026.py                      # paste the whole output; must end "0 failures"
node app/engine_v14_test.js | tail -n 3         # must end ALL TESTS PASSED (about 2 minutes)
sha256sum app/engine_v14.js app/engine_v14_bundle.json app/engine_v14_test.js app/engine_v14_bench.html \
  docs/SPEC_v14_output_contract.md app/engine.js | tee v14/job10e/pre10d_prerefit/hashes_before.txt
node -e "const E=require('./app/engine_v14.js');const B=E.load_bundle(require('fs').readFileSync('app/engine_v14_bundle.json','utf8'));console.log(E.CODE_VERSION, B.hash)"
```

At planning time: engine `f36b650d…0712e`, bundle file `92fb9263…f417d`, test file `3f404d4d…6acec`, contract
`83461200…5b75e`; code version `engine_v14 job9c (contract rev 16)`; bundle's own hash `bf8e56d9…`. If yours differ,
the engine or bundle changed after planning: go on, but say so in the first line of the report and name what you
measured.

### 1. The shared library: `v14/job10e/lib.js`

One file the other scripts use. It holds:

- **`loadEngine(enginePath, bundlePath, variant)`** -> `{ E, B, name, edits }`. It reads the engine **source text**,
  applies the variant's edits **in memory**, and loads it the way test 20 loads its test-only copy
  (`app/engine_v14_test.js:1138-1143`: `new Function('module', 'exports', src)(mod, mod.exports)`). Each loaded engine
  loads its own bundle with its own `load_bundle` (as test 20 does). Nothing is written to disk in the repo.
- The test file's own generator, taken from its text exactly as `v14/job9c/predictability.js:14-18` does
  (`rngFrom`, `mulberryFirstU`, `randomSituation`, `gameOver`, `OUTC`). That slice hands back only those five names:
  hand back `CHASE` and `STRIKE_ONLY` from it too, and copy `cnt` (`app/engine_v14_test.js:157`); check 2's `pool()`
  skip rule needs all three.
- **`throwPitch(en, s, seed, coach)`**: one simulated pitch, exactly job 9b's definition
  (`v14/job9c/predictability.js:42-56`, written up in `v14/REPORT_job9b.md:28-29` and `:270-272`):
  `res = en.E.call_v14(s, en.B, seed, coach)`; the outcome is drawn from the engine's own six chances for the called
  pitch, `en.E.explain(s, en.B, pitch, intent).chances`, with `u = mulberryFirstU(seed + 7)`, walking the outcomes in
  order `ball, hbp, called, whiff, foul, inplay`; the pitch is pushed onto `s.game_log` with
  `aim = { intent, spot }` of the call, `source: 'engine'`, `shaken_off: []`, `inning: s.inning`; the count moves as
  lines 53-56 do; the at-bat ends on `hbp`, `inplay`, ball four or strike three. Throw an error if an at-bat
  has not ended after its 62nd pitch (as line 57 does: `if (j > 60)`, with j counted from 0 and checked after the
  pitch is thrown).
- **`poolOf(draw, B)`**: the calls the draw was made among. Copy the text of `v14/job9c/tilt.js:15-22`.
- **`poolStats(res, arsenal, B)`** for one result (see "Pool concentration" below).

### 2. Filter off, without changing the engine file

**The engine has no switch for the filter.** Evidence: the coach input accepts only `pitch_around`, `off_today` and
`spot` (`app/engine_v14.js:328-340`); the bundle's `settings` holds no such flag; the group order is written into
`call_v14` at lines 1137-1139. So "filter off" is an in-memory edit of the source text, the same method test 20 already
uses to switch the walk option off (`app/engine_v14_test.js:1138-1143`).

The three lines (each must be found **exactly once** in the engine text; if not, PARK):

```
L1:  if (fin.length) { among = 'finishes'; pool = fin; }
L2:  else if (mis.length) { among = 'missed'; pool = mis; }
L3:  else if (sta.length) { among = 'starts'; pool = sta; }
```

Three variants **[S3: reported side by side]**:

| Variant | Edit | In plain words |
|---|---|---|
| `on` | none | The engine as it is. |
| `off` | L1 -> empty; L2 -> `if (mis.length) { among = 'missed'; pool = mis; }`; L3 -> empty | Setups no longer narrow the draw. The missed-pitch group still does (the ruling "Missed pitch stays its own group"). **This is "filter off".** |
| `none` | L1, L2, L3 -> empty | Nothing narrows the draw: it is made among all close calls. **A reference column only**, to show how much comes from the missed-pitch group. It is not an option in the filter question. |

Nothing else differs between the variants: the close list, the weights, every value, the setups' measured chance
changes and starting weight, the spots and the labels are computed by the same code. A drawn call that finishes or
starts a setup still gets that setup's spot and label under `off` (lines 1150-1176 read the picked call, not the pool).
The report shows the three lines and the two edits exactly as above.

### 3. Self-checks: `v14/job10e/selfcheck.js` -> `v14/job10e/<label>/selfcheck.txt`

See "Tests to add". The script takes `--checks <list>` (for example `--checks 1,2,3,4`) and runs only those checks.
A call that includes check 1 starts `selfcheck.txt` new; every other call appends its lines to it. Check 4 runs two
tasks of `games.js`, so write `games.js` now, as step 5 describes it, before running check 4; do not make step 5's
full run yet. Here, before any measuring, run checks 1-4:

`node v14/job10e/selfcheck.js --engine app/engine_v14.js --bundle app/engine_v14_bundle.json --label pre10d_prerefit --checks 1,2,3,4`

All four must print `ok`. The other three run later, each with the same command and its own number: `--checks 5`
after step 5, `--checks 6` after step 7, `--checks 7` after step 8. Each must print `ok` before you go on.

### 4. Real game shells: `v14/job10e/shells.py` -> `$PITCHIQ_DATA/fits/v14/job10e/shells.json`

**This is the only part of the job that reads HS data, and it reads 2022 and 2023 only.** It reads where each real
plate appearance started (inning, outs, runners, score, the hitter's side and lineup spot). It reads no pitch and no
result. Run as `python -m v14.job10e.shells` (the way `v14/job10a/run.py` is run).

- Load with the existing loader, which filters seasons and runs the guard:
  `from v14.bundle.common import sql` then
  `sql("p.game_id, p.idx, p.inning, p.half, p.batter_id, p.slot, p.bats, p.outs_before, p.bases_before, p.bat_score_before, p.fld_score_before", "hs_pa", "p", what="job10e shells")`
  (`v14/bundle/common.py:34-44`). Paste its `SEASON ASSERTION` line in the report.
- A **side** is one team's plate appearances against it in one game: rows with the same `game_id` and `half`
  (`top` or `bottom` only), sorted by `idx`.
- A side is a **shell** when its first 27 plate appearances are a clean nine-man lineup three times through: every
  `batter_id` non-empty; exactly 9 different ones; plate appearance i, i+9 and i+18 have the same batter (i = 0..8);
  and each of the 27 has `inning` not null, `outs_before` in 0, 1, 2, `bases_before` one of the eight strings `000`
  … `111`, `bats` in `R`, `L`, `S`, and `bat_score_before` and `fld_score_before` not null. (At planning time 1,006
  of 17,910 sides qualify.)
- Order the shells by `sha256("<game_id>|<half>|job10e")` (hex, ascending) and write the first 300.
- For each shell write only: the hash, and for each of the 27 plate appearances `inning`, `home` (true when `half` is
  `top`: the home team pitches the top), `outs`, `bases` (the string; first character = first base, the same order as
  the engine's `bkey`, `app/engine_v14.js:518`, which the bundle build keys by this column, `v14/bundle/build.py:315` and `:323-327`),
  `diff` = `fld_score_before - bat_score_before` (our runs minus theirs, contract line 49), `hitter` (0-8, order of
  first appearance), `hand`, `slot` (the loader hands it back as a decimal number: convert to a whole number, or
  null when it is missing), `next_slot` (the `slot` of the side's next plate appearance, converted the same way; null
  if there is none). **No game id and no player id is written.**
- Print how many sides there were, how many qualify, and rows by season.

### 5. The games: `v14/job10e/games.js`

`node v14/job10e/games.js --engine app/engine_v14.js --bundle app/engine_v14_bundle.json --label pre10d_prerefit`
writes per-pitch part files under `$PITCHIQ_DATA/fits/v14/job10e/<label>/parts/` (one file per task, no timestamps
inside, fixed key order).

**A game** = one pitcher, 27 at-bats in order, nine hitters each seen three times, starting from an empty game log.
The log grows through the game (what he has thrown today, what each hitter has missed, which setups each hitter has
seen). No coach choices and no shake-offs on any pitch (`v14/REPORT_job9b.md:28-29`). Each pitch is thrown with
`throwPitch` (step 1).

**The pitchers** are the nine different arsenals in the read-through (`v14/job9/cases.js`): take each row's
`s.pitcher.arsenal`, keep the first of each distinct one, in row order. You must get nine, first seen in rows 1, 5, 17,
18, 28, 34, 36, 41, 42 (A1 fastball / curveball / changeup … A9 running fastball / sweeper / fading changeup). All are
right-handed, pitcher id `p1`.

**Seeds.** Pitch j of at-bat a (0-26) of game g: `seed = 30000000 + 10000 * g + 100 * a + j`. The same seeds are used
for every pitcher, world and variant, so "the same games" means the same pitcher, hitters and seeds; after the first
call that differs the games go their own way.

**The game situation [S1: two worlds, reported side by side].** Drew's words do not say how runners, outs, score and
innings move, and V1.4 has no model of what a ball in play becomes. So the games are run in two worlds, and neither is
"the" answer:

- **World P, plain.** Every at-bat starts in the read-through's default situation (`v14/job9/cases.js:17`): nobody
  on, nobody out, 3rd inning, tie, our home game. Hitters: ids `slot-1` … `slot-9`, lineup spots 1-9, no grades, no
  taps, no history; on deck is the next spot with no grades (after spot 9 comes spot 1). Two lineups: nine right-handed hitters, and nine
  left-handed hitters. 100 games (g = 0-99) per pitcher per lineup: 9 x 2 x 100 = 1,800 games.
- **World R, real situations.** Each game takes one shell from step 4. At-bat a starts in the real situation of that
  shell's plate appearance a: its inning, home, outs, runners and score, count 0-0. The hitter is the shell's hitter
  (id `b0` … `b8`, his real side, his real lineup spot, or `lineup_slot: null`); on deck = `next_slot` with no grades (when
  `next_slot` is null, pass `on_deck: null`; the engine then uses the group `any`, `app/engine_v14.js:371-375`). What happens in our simulated at-bat does **not** change the next at-bat's situation: that comes from the
  real game. Use the first 200 shells, in file order, that the engine accepts (call `call_v14` once per plate
  appearance at 0-0 with an empty log, with pitcher 1, the `on` engine and seed 0; a shell with any refused
  situation is skipped and counted). The accepted list is the same for every pitcher and variant. Game g = the g-th
  accepted shell. 9 pitchers x 200 shells = 1,800 games. `games.js` writes the number of shells skipped (those
  refused before the 200th accepted one) into every World R part file, as one field `shells_skipped` at the top of
  the file, the same number in each; `tables.js` reads it from there for table E.

**For each game**, run it three times, once per variant (`on`, `off`, `none`), each on its own path. Also, on the `on`
path only, at every pitch ask the `off` and `none` engines for their call **in the same state with the same seed**
(the paired calls; they do not change the `on` game).

**Per pitch, record:** world, pitcher (1-9), lineup (`R` / `L`) or shell number, game, variant, at-bat, pitch number in
the at-bat, pitch number in the game, time through the order (1, 2, 3), the count before the pitch, the kind of the
previous pitch in this at-bat (`start` for the first pitch of an at-bat), the call (pitch, kind, intent, spot),
`draw.among`, the pool statistics, `decided` (`why.game.decided` of this call), the result, and on the `on` path the paired `off` and `none` calls (pitch, kind,
intent).

**Parallel.** Split the work into tasks (World P: one per pitcher per lineup; World R: one per pitcher per 20
shells). Tasks are numbered from 0: World P first (pitcher 1 to 9; for each pitcher lineup R, then L), then World R
(pitcher 1 to 9; for each pitcher the shell blocks in order). That is 18 + 90 = 108 tasks, 0-107. The shells file is
read only when a World R task is run, so tasks 0 and 1 (check 4) run before step 4. Run tasks on `os.cpus().length - 2` workers (22 on this machine) with `worker_threads` or child processes.
Memory guard, the same rule as `hitter_data/v14_common.py:38` and `:76-90`: do not start another worker while used
memory (`os.totalmem() - os.freemem()`) is at or above 48 GB, unless none is running. Each task writes its own part
file; nothing depends on the order tasks finish in. `--serial` runs tasks one after another in this process;
`--tasks 0,10,20` runs only those tasks; `--out <dir>` changes the output folder.

After the full run, run self-check 5 (`selfcheck.js … --checks 5`).

### 6. The measures: `v14/job10e/tables.js` -> `v14/job10e/<label>/tables.md` and `summary.json`

Every measure is worked out per world and per variant. Columns of tables A, B, C and E, in this order:
World P `on` / `off` / `none`, World R `on` / `off` / `none`. The by-pitcher tables (in A and C) have nine rows and,
for each measure they show, the columns World P `on` / `off`, World R `on` / `off` (no `none`). Table D is paired,
from the `on` path only: its columns are World P `off` against `on`, World P `none` against `on`, World R `off`
against `on`, World R `none` against `on`. "Kind" = the call's kind (FB, SI, FC, SL, CB, CH), as
`v14/job9c/predictability.js:50` uses. Fastballs = FB, SI, FC (line 20).

**A. The guesser [S2: two guessers and a ladder, reported side by side].** Drew: "someone who knows the count, the
last pitch and this pitcher's earlier calls". "Last pitch" = the kind of the previous pitch in this at-bat (the earlier
check's "consecutive pitches in an at-bat", `v14/REPORT_job9b.md:195-199`); the first pitch of an at-bat has last
pitch `start`.

- *The scout's table* (the earlier check's guess share, `v14/job9c/predictability.js:82-86` and
  `v14/REPORT_job9b.md:195-199`, kept as it is except for what the table is keyed by, and one table per pitcher). For
  one pitcher, put all his pitches in this world and variant into groups by a key; in each group the guess is the most
  common kind (a tie goes to the kind that comes first in his arsenal, the same tie-break as the in-game learner
  below); the guess share is (sum over groups of the largest kind count) / (all his pitches). Pool pitchers by
  adding numerators and denominators. Report it for four keys: nothing (= how often he throws his most common kind);
  the count; the last pitch; **the count and the last pitch** (Drew's guesser, as a scout who has charted this
  pitcher).
- *The in-game learner* (Drew's guesser, knowing only this game so far). Go through one game's pitches in order.
  Before each pitch, the guess is the most common kind among this pitcher's **earlier pitches in this game** with the
  same count and the same last pitch; if there are none, with the same count; if none, among all his earlier pitches
  this game. A tie goes to the kind that comes first in his arsenal (the engine's own fixed order, contract 4.2 step
  6). The first pitch of a game has nothing before it: it is left out, and the number left out is printed. Guess
  share = right guesses / pitches guessed.
- Both, split by time through the order (1st, 2nd, 3rd). For the scout the split is reported for all four keys;
  each key's table is the same one as above (built from all his pitches in this world and variant, not rebuilt for
  each time through), and only the scoring is split.
- Both, for the two halves of the games (even g, odd g), worked out separately, so the reader sees how much the
  number moves by chance.
- The earlier check's own four lines, unchanged, on these games' at-bats: copy `measure()`
  (`v14/job9c/predictability.js:64-89`): share off-speed right after a fastball; at-bats with four pitches in a row
  alternating; guess share over consecutive pitches; the same for pitch 1 -> pitch 2.
- One table by pitcher (9 rows): scout's table (count and last pitch) and in-game learner, `on` and `off`, both worlds.

**B. Pool concentration [S5: several plain statistics, no cut-off].** For one call: the close list is `draw.close`;
the pool is `poolOf(draw)`; a call's draw chance is its weight / the pool's total weight (contract 4.2 step 5;
`v14/job9c/readthrough.js:44-48`); a kind's draw chance is the sum over the pool's calls of that kind. `poolStats`
returns: close-list size; pool size; number of kinds in the close list; number of kinds in the pool; the largest call
chance; the largest kind chance; the sum of squared kind chances (1 = one kind for sure; 1/n = n kinds equally
likely); `narrowed` = the pool is smaller than the close list and `draw.among` is not `all`
(`v14/job9c/tilt.js:23`, `:31`).

Report, over all pitches: mean close-list size and mean pool size; share of calls whose pool is **one call** (this is
`why.mixed === false`, `app/engine_v14.js:1245`); share whose pool is **one kind**; share whose close list is one
kind; mean largest call chance; mean largest kind chance; mean sum of squared kind chances; the group that decided
(count and share of calls narrowed by `finishes`, `missed`, `starts`); and the share of calls where the close list
had two or more kinds and the pool has one ("made sure by the narrowing"), by group. Then one table by count (12
rows): share of calls whose pool is one kind, and the share of the pitcher's most common kind at that count
(the scout's table keyed by count, that count only).

**C. 3-2 [S4: three plain definitions, no cut-off].** Over all calls at 3-2: how many there are; the share whose pool
is **one call** (one pitch, one intent: no draw at all); the share whose pool is **one pitch kind** (the plainest
reading of "a single sure pitch": only one pitch type can come out); the share whose close list is one kind (sure even
before any narrowing); the mean largest kind chance; the scout's guess share at 3-2 (most common 3-2 kind, per
pitcher, pooled); and the kind mix at 3-2. By pitcher too (9 rows, the one-kind share and the kind mix, `on` and
`off`).

**D. What the filter changes, same state, same seed.** From the paired calls on the `on` path: the share of calls
where `off` picks a different pitch or intent (`v14/job9c/tilt.js:38`'s "pitch or intent changed"), and a different
kind; the same for `none`; split by the group that decided the `on` call (table B's meaning: the `on` call's
`draw.among` when that call was `narrowed`, else "not narrowed"; `v14/job9c/tilt.js:15-23`, `:31`); and the kind mix of the `on` calls against
the `off` calls where the kind differs (what it takes away, what it puts in).

**E. General.** Pitches, pitches per at-bat, share of fastballs, kind mix; World R: shells skipped (the
`shells_skipped` field of the part files, step 5); World R, decided games: the share of calls with `decided` true,
and the number of at-bats whose first pitch had `decided` true. (`decided` comes from the run worth at the current
count, `app/engine_v14.js:543-544` and `:593`, so it can change from pitch to pitch inside one at-bat; that is why
it is recorded per pitch and the at-bat is counted by its first pitch.)

### 7. The earlier at-bat check, three variants: `v14/job10e/atbats.js` -> `v14/job10e/<label>/atbats.md`

`v14/job9c/predictability.js` with nothing changed except the list of engines: the three variants from step 2 instead
of three commits. Same 2,000 at-bats, same seeds, same five lines. With the engine and bundle at the planning commit,
the `on` column must equal job 9c's column in `v14/job9c/predictability.md` (7416 pitches (3.71); 20.7% of 2758; 2.9%;
70.4%; 66.4%). If it does not, your harness has a bug (or the engine changed: say so).

Then run self-check 6 (`selfcheck.js … --checks 6`).

### 8. The read-through: `v14/job10e/cases10e.js`, `v14/job10e/readthrough.js` -> `v14/READTHROUGH_job10e.md`, `v14/job10e/<label>/readthrough.json`

The same 42 rows as job 9c (`v14/job9/cases.js`, seed 20261205), in the same order with the same titles and words.
**Every row has an at-bat log and shows the walk option.**

Two files. `cases10e.js` `require`s `v14/job9/cases.js` and builds the 42 rows' situations with their at-bat logs as
described under "The at-bat log" below; it hands back, for each row, the situation, the coach, where the log came
from and the try number. `readthrough.js` takes those rows, makes the calls and writes the two output files.
Self-check 7 reads the rows from `cases10e.js` too.

**The at-bat log.**
- Rows 33-42 already have this hitter's at-bat in the log: unchanged.
- Rows at 0-0 (1, 11, 18, 26): the at-bat log is empty because it is the first pitch. Say so in the row.
- The other 28 rows (2-10, 12-17, 19-25, 27-32) have a count but no at-bat. **[C1: the at-bat log is made by the
  engine. This is the loop's measuring choice, not Drew's ruling.]** Say so at the top of the read-through and in the
  report (section 3), next to the fact that each row also shows job 9c's call for the same row, so Drew sees both, and
  that Drew can ask for hand-written logs instead. The log is made by the engine itself, with job 9b's way of
  simulating a pitch (step 1):
  - start from the row's situation with the count set to 0-0 and `shaken_off_now` empty; the coach choices are the
    row's own (pitch-around in row 16, the pitch off today in row 27); a shake-off in the row (row 14) applies only
    to the row's call;
  - try t = 0, 1, 2, …: throw pitches with `seed = 20261205 + 1000 * (t + 1) + j` for pitch j, using the unmodified
    engine; stop the try as a failure when the at-bat ends or the balls or strikes pass the row's count; stop it as
    a success the first time the count equals the row's count;
  - use the first try that succeeds; print its number in the row. If none of 5,000 tries succeeds for a row, stop and
    return a PARK that names the row (see "Park conditions"). Do not make that row's log any other way.
- Row 15 says the hitter swung through a slider "in his first at-bat", but that whiff sits last in the log, where the
  engine reads it as pitch 1 of this at-bat. For any of rows 1-32, entries of this hitter already in the log are an
  earlier at-bat: move them to the front of the log, in order (only row 15 has any). Then make the at-bat to 0-1 as
  above.
- Some rows' words give today's record ("Fastball 10 of 12 for strikes today"). The made at-bat adds pitches to it. So
  every row prints a line "Landing today, counting this at-bat" with strikes of pitches for each of his pitches, from
  the log (strike = called, whiff, foul or in play, `app/engine_v14.js:25`). A log entry is matched to a pitch by HS
  kind, not by name, the way the engine counts them (`piece_inputs`, its `thrown` counts,
  `app/engine_v14.js:407-427`, counting at `:416-419`), over every log entry with his pitcher id (`:413`). FB, SI and
  FC are one HS kind, "Fastball" (`HS_KIND`, `app/engine_v14.js:23`). So each pitch shows the count of its HS kind,
  and a log entry whose name is not in his arsenal still counts for its kind (rows 34 and 36 have such entries).

**Each row prints** (copy `v14/job9c/readthrough.js:35-59` and add):
- title with "— proposed"; the row's words; the landing-today line;
- this at-bat's log, and where it came from (job 9's row / made by the engine, try t / first pitch);
- the call, the label, the close list with the group the draw was made among, the reason line, the notes (as job 9c);
- **the walk option**, for every row, two parts. (1) What the engine shows: `walk_option.line`, `better_by` and the
  reasons, in job 6's format (`v14/job6/readthrough.js:134-137`), or "Walk option: not offered". (2) The walk's
  number either way: the worth of walking him, `explain(s, B, <first pitch>, 'strike').after.hbp`, against the best
  legal call's value (test 20's own two numbers, `app/engine_v14_test.js:1113` and `:1125-1128`); as winning chances,
  or as runs when `why.game.decided`. Label the two numbers "winning chance" or "runs allowed (lower is better)": in
  a decided game they are runs, while the engine's own line in part 1 always shows winning chances
  (`app/engine_v14.js:1034-1039`);
- **filter off**: the `off` engine's call in the same state with the same seed and the group it drew among; "same
  call" when pitch, intent and spot are the same;
- job 9c's call for this row, from `v14/job9c/readthrough.json` ("job 9c, no at-bat log: …").

At the top of the file: "Every row is proposed. Drew grades them; nothing here is marked right or wrong."; the engine's
code version, the bundle hash, the label; one paragraph on how the at-bat logs were made, which says: the logs for
28 rows were made by the engine; that is the loop's measuring choice, not Drew's ruling; each row also shows job 9c's
call for the same row with no at-bat log; Drew can ask for hand-written logs instead; and in row 15 the hitter's
earlier whiff was moved to the front of the log, so that row's input is not the same as in job 9c; then three short
tables:
rows whose call (pitch, intent or spot) differs from job 9c's row; rows where the `off` call differs from the `on`
call; rows that show a walk option (as `v14/job6/readthrough.js:165-173`).

Then run self-check 7 (`selfcheck.js … --checks 7`).

### 9. Hashes after, report, commit, push, park

```
sha256sum app/engine_v14.js app/engine_v14_bundle.json app/engine_v14_test.js app/engine_v14_bench.html \
  docs/SPEC_v14_output_contract.md app/engine.js | tee v14/job10e/pre10d_prerefit/hashes_after.txt
diff v14/job10e/pre10d_prerefit/hashes_before.txt v14/job10e/pre10d_prerefit/hashes_after.txt && echo SAME
git diff --stat HEAD -- app docs/SPEC_v14_output_contract.md v14/bundle v14/job6 v14/job9 v14/job9b v14/job9c v14/READTHROUGH_job9c.md v14/READTHROUGH_job6.md   # must print nothing
git status --short
```

Write `v14/REPORT_job10e.md` (below). Then one commit, named paths only:

```
git add v14/job10e v14/REPORT_job10e.md v14/READTHROUGH_job10e.md
git -c user.name=Claude -c user.email=noreply@anthropic.com commit -m "V1.4 job 10e: measuring only - read-through with at-bat logs and the walk option, full-game predictability, pool concentration, filter on / off; filter question parked for Drew"
git push origin feat/v14-partner
```

Add this session's attribution lines to the commit message. `git status --short` before the push must show nothing
under `app/`, `docs/` or `v14/` except `v14/loop/` (which you leave alone); nothing else is allowed, and this
prompt file is already committed, so it does not show. Never `git add -A`. No force-push. If the
push is rejected because the loop manager pushed meanwhile: `git fetch`, and if the incoming commits touch only
`v14/loop/` or `docs/PROMPT_*`, run `git pull --rebase origin feat/v14-partner` once and push again. Anything else: PARK.

Then return the filter question as a PARK (see "Output").

## Tests to add

Script self-checks only, in `v14/job10e/selfcheck.js`. No existing test is edited and nothing is added to
`app/engine_v14_test.js`. Each check prints `ok` or `FAIL` with counts.

1. **The three lines are each found exactly once** in the engine text, and the two edited engines load.
2. **Filter on = the unmodified engine.** `loadEngine(..., 'on')` against a plain `require` of the engine file: the
   whole result of `call_v14` (as JSON) is identical on the 42 read-through rows (the rows of `v14/job9/cases.js` as that file has them, not the rows
   `cases10e.js` builds; seed 20261205, each row's coach) and
   on 2,000 generated situations (the test file's `pool()` recipe, `app/engine_v14_test.js:176-188`, generator seed
   777, with its skip rule, which uses `CHASE`, `STRIKE_ONLY` and `cnt`: see step 1).
3. **Filter off does exactly what step 2 says, and nothing else.** On the same 2,042 situations, for `off` and for
   `none`: `draw.close`, `draw.u`, `values` and `walk_option` are identical to the `on` result; and the picked pitch
   and intent equal the pick worked out **outside the engine** from the `on` result: pool = the close calls with
   `missed` if there are any, else the whole close list (`none`: always the whole close list); walk the pool in order
   and take the first call whose running weight passes `u x total` (contract 4.2 step 6; `app/engine_v14.js:1140-1144`).
   Print how many of the 2,042 picks differ from `on` (a count, not judged).
4. **Same seed, same result.** Run tasks 0 and 1 of `games.js` (both World P) twice with `--out`, into two folders
   under `$PITCHIQ_DATA/fits/v14/job10e/<label>/`: the part files have the same sha256.
5. **Serial equals parallel.** After the full parallel run (step 5): `node v14/job10e/games.js … --serial --tasks
   0,10,20,…,100 --out <another folder>` (every 10th task), then compare each of those part files' sha256 with the
   same task's file from the parallel run. All equal. Save the comparison as
   `v14/job10e/<label>/serial_vs_parallel.txt`.
6. **The at-bat check reproduces job 9c** (step 7's `on` column, read from `v14/job10e/<label>/atbats.md`; after
   step 7).
7. **Read-through logs add up** (after step 8). For every row with an at-bat log, replaying the log's results reaches
   the row's count, and the engine's result carries no "don't add up to the count" note.

When each runs: checks 1-4 in step 3; check 5 after step 5; check 6 after step 7; check 7 after step 8 (`--checks`).

On a later run with another label (another engine or bundle): check 6 is reported, not required, because another
engine is not expected to give job 9c's numbers. `poolOf` and check 3 are written for today's pool rule; if check 1
or 3 fails on a later engine, do not patch the check or `poolOf`: stop and report it (PARK).

## Run time

Guard: seconds. Engine tests: about 2 minutes. Shells: about a minute. Self-checks 1-3: under a minute. Games: one
27-at-bat game is about 0.1 second; 3,600 games x 3 variants plus the paired calls is roughly 20-30 minutes on one
core, 2-4 minutes on 22. The serial part of check 5: about 3 minutes. Tables, at-bat check, read-through: under a
minute each. Total: under 20 minutes. If any single step runs past one hour, stop and PARK.

## The report: `v14/REPORT_job10e.md`

Plain words. Short. Answer first. Nothing is called done, checked or verified unless its command ran in this session
and its output is pasted. No number is called good or bad.

**First lines, before anything else:** "These numbers are for the engine **before** job 10d's fixes and the bundle
**before** the refit: engine `<code version>`, file `<sha256 12 chars>`; bundle `<hash 12 chars>`. Measuring only:
nothing was changed and nothing is judged. Started from HEAD `<commit id>`." (On a later run with another label, say what that run measured instead.)

1. **The answer**, at most ten lines, numbers only:
   - 3-2: how often the pool is one pitch kind, and one call; filter on / off; both worlds.
   - Drew's guesser: scout's table (count and last pitch) and in-game learner; filter on / off; both worlds.
   - Pool concentration: share of calls with one kind in the pool, and the mean largest kind chance; on / off.
   - How many calls the filter changes in the same state (pitch or intent; kind).
   - Read-through: how many of the 42 rows differ from job 9c's call now that they have an at-bat log; how many
     differ with the filter off; which rows show a walk option.
2. **Filter on and off, side by side:** tables A to E from `tables.md` (the reference column `none` marked as
   reference), then the at-bat check's table.
3. **How each thing was measured**, short, with file and line: the game, the two worlds and why there are two, the
   three variants with the exact lines and edits, the guessers, pool concentration, the 3-2 lines. Say plainly: World R
   reads HS 2022 and 2023 plate-appearance starts only (paste the `SEASON ASSERTION` line); nothing else reads HS data.
   - One definition to state: the scout's table counts the first pitch of each at-bat (last pitch `start`); the
     earlier check's guess share (the copied `measure()`) counts pairs of pitches only, so the two are not the same
     measure.
   - One note to state: a pitch's outcome is drawn with `seed + 7`, so pitch j's outcome uses the same random number
     as the call draw of pitch j + 7 in the same at-bat. This comes from job 9b and only matters in at-bats of eight
     or more pitches.
   - **Choices the loop made, not Drew** (list them under this heading, plainly): (1) the 28 made at-bat logs in the
     read-through are engine-made (C1); each row also shows job 9c's call for the same row, so Drew sees both; Drew
     can ask for hand-written logs instead. (2) The in-game learner's back-off order (count and last pitch, then
     count, then all earlier pitches) and its tie-break (first in the arsenal; the scout's table uses the same
     tie-break). (3) The sample sizes (100 games per
     pitcher per lineup, 200 shells, 2,000 at-bats) and the seed formula. (4) What counts as a real game shell (the
     rules of step 4). (5) The pitchers: the nine arsenals of the read-through, each with its own row's grades, all
     right-handed. (6) Hitters and on-deck hitters carry no grades, and World P uses one fixed default situation
     for every at-bat. (7) Row 15: the hitter's earlier whiff is moved to the front of the log, which changes that
     row's input against job 9c. (8) A made at-bat is the first seeded try that reaches the row's count, with a stop
     (a PARK) at 5,000 tries. (9) The scout's table is built from the same pitches it is scored on, and in World P it pools
     the right-handed and the left-handed lineups. (10) "Last pitch" is read as the previous pitch in the same
     at-bat, with `start` for pitch 1. (11) "Filter off" keeps the missed-pitch group, which then also decides in
     the places where a finish used to decide. (12) The `none` column (nothing narrows the draw) is shown as a
     reference only; it is not an option in the filter question. (13) The games are run in two worlds, P (plain) and
     R (real situations), reported side by side, because Drew's words do not say how the situation moves.
4. **What this does not cover:** pitchers with four or more pitches and left-handed pitchers (the nine read-through
   arsenals have neither); coach choices and shake-offs (none in the games); in World P the situation never changes;
   in World R our simulated at-bat does not change the next situation; World R's shells come only from the sides
   with a clean nine-man lineup for 27 plate appearances (give the two counts your own step 4 run printed: sides that
   qualify, of all sides; at planning time 1,006 of 17,910); hitters have no grades, no taps and no history.
5. **Proof:** the guard output; the last lines of the engine test run; `selfcheck.txt`; `serial_vs_parallel.txt`;
   hashes before and after with `SAME`; the empty `git diff --stat`.
6. **Anything not done exactly as written, and readings taken.**
7. **For Drew to look at:** anything he may not expect, as plain facts. List the numbers that bear on one of his
   ideas (for example "not predictable", or setups as the way to pick among close calls) next to the idea, here and
   again at the top of the question below. Do not say whether they go against it. Do not settle it.
8. **The filter question for Drew (draft).** The report ends with this:
   - **The question,** one plain sentence: should setups keep narrowing the draw among close calls (the filter), or
     only label calls and move chances?
   - **Options.** (a) The filter stays (today's engine; the standing ruling "Setups stay a filter for now").
     (b) The filter is off: setups no longer narrow the draw; a drawn call that finishes or starts a setup keeps its
     label, spot and measured chance changes, and the setup starting weight is still inside the values (the
     starting weight is cut in parked job 10d); the missed-pitch group still narrows (its own ruling). Add no option
     the rulings do not name. One note, not an option: these numbers are from before job 10d, whose ruling "a call
     starts a setup only if its own aim fits" changes which calls count as starts, and whose missed-pitch brake (the ruling "it decides only
     while the hitter's latest swing at that pitch type was a miss") is also not in today's engine
     (`app/engine_v14.js:426` counts any earlier whiff); under (b) the missed-pitch group is the only one left
     narrowing, so that brake bears on (b)'s numbers; the same scripts can be run again after it.
   - **What each changes in the calls:** from table D (how many calls, which kinds go out and come in) and the
     read-through rows that differ, by row number.
   - **The numbers side by side:** one small table, (a) against (b), both worlds: the two guessers, the one-kind pool
     share, the 3-2 lines, the mean largest kind chance.
   - **Recommendation,** marked "the builder's own, not a ruling", in two or three plain sentences.

## Output

Return to the loop manager: the commit hash; the last line of the engine test run; `SAME` for the hashes; the ten
answer lines; and then **"PARK: <the filter question>"** with the options, what each changes in the calls, the numbers
side by side, the evidence with file and line, and your recommendation marked as your own. If you parked earlier for
another reason, return only that PARK message and say which files are modified and uncommitted.
