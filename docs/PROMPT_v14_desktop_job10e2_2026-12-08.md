# Prompt: V1.4 job 10e2 ("step 5 / job C2"), measuring only: job 10e's scripts on the final engine and bundle, three versions side by side, then PARK the filter question for Drew

Run in Claude Code on the desktop, in a **fresh** session. Paste everything below the line.

**FINAL.** Written by the loop's planner at `567faf44` (job 10f's report on the branch: engine contract revision 18,
bundle `74ae6669…`, engine tests 1-52). Job 10f is still under review: if its review changes any file step 0 checks,
step 0 parks. Measuring only: nothing in the engine, the bundle, the contract or the tests changes.

---

**Branch:** `feat/v14-partner`. Worktree: `C:/dev/pc-v14`. `git pull --rebase origin feat/v14-partner` first. Run
`git rev-parse HEAD` and call that commit `START`; give it in the report's first lines. Code lines below are from
`567faf44`. Commits after it that touch only `docs/PROMPT_*` or `v14/loop/` do not move them; if any file whose hash
step 0 checks has changed, PARK. Set `PITCHIQ_DATA=C:\dev\pitchiq-data-final` in every shell. Run every command from
`C:/dev/pc-v14` (Git Bash syntax).

You know nothing about this project yet. Read these first, in this order:
1. `v14/loop/RULINGS.md`, all of it (Drew's rulings; Drew owns the project; never contradict or extend them). Note line
   7 ("Setups stay a filter for now. The full-game check reports filter on and filter off; Drew rules from it"), lines
   8-9 (the missed-pitch brake), lines 14-15 (late on the fastball) and line 40 ("C1: the filter stays for now").
2. `v14/loop/HARD_LIMITS.md` (limits for every job, when to park, and the round-2 parking rule at the end).
3. `v14/loop/DECISIONS_NEEDED.md` lines 112-158 (C1, the filter question as it was parked in round 1, with its numbers)
   and lines 323-380 (the fastball chase-up result and **B4**, the question these numbers are meant to inform), and
   `v14/loop/OPEN_MINORS.md` job C items 1 and 2.
4. `v14/REPORT_job10e.md` sections 1, 2, 3 and 11 (what job 10e measured, how, and the same measures on today's engine
   before and after job 10f).
5. `v14/REPORT_job10d.md` section 1 and section 2 item 1 (the no-changeup chase-up pattern; the grid in
   `v14/job10d/chaseup.js` / `chaseup.txt`).
6. `app/engine_v14.js`: lines 409-438 (`piece_inputs`: `miss_last`, the brake, and `late`, piece 6's trigger), 656
   (`s3_base` finish words), 661-668 (`START_WORDS`), 781-796 (`used`), 961-980 (`call_aim`: each close call's spot and
   the setups it starts), 1125-1131 (the reason line's group sentence), 1136-1200 (`call_v14`: the close list, the three
   groups, the draw, the label), 1250-1262 (what `draw` returns). **Not** `app/engine.js`: that is V1.3; this job never
   touches or reads it.
7. `docs/SPEC_v14_output_contract.md` (revision 18) 4.2 step 4, "The pool" (lines 282-290), and steps 5-6.
8. `v14/job10e/` (all scripts: `lib.js`, `games.js`, `tables.js`, `atbats.js`, `readthrough.js`, `selfcheck.js`,
   `cases10e.js`); `docs/PROMPT_v14_desktop_job10e_2026-12-07.md` ("Tests to add", "Run time");
   `docs/PROMPT_v14_desktop_job10f_2026-12-07.md` step 2 (how job 10f fixed the re-run problems).
9. `v14/job10f/threeball.js` and `v14/job10g/compare.js` lines 77-93 (test 1's rule) — read them, **never run them**
   (they write job 10f's and job 10g's files).
10. `app/engine_v14_test.js` lines 60-160 (the generator the scripts take from its text).

## Hard limits (every one holds for the whole job)

1. Only branch `feat/v14-partner`. Nothing touches `main`, tags, production, Supabase or `app/engine.js` (V1.3). No
   force-push. Commit as Claude: `git -c user.name=Claude -c user.email=noreply@anthropic.com commit ...`, adding
   named paths only (never `git add -A` or `git add .`), with your session's attribution lines at the end of every
   message. Push with `git pull --rebase origin feat/v14-partner`, then `git push origin feat/v14-partner`.
2. Data out of git: scratch engine copies and large outputs go under `$PITCHIQ_DATA/fits/v14/job10e2/` (called `$J`)
   and job 10e's part files under `$PITCHIQ_DATA/fits/v14/job10e/c2_final/`. This job reads no HS data
   (`$PITCHIQ_DATA/fits/v14/job10e/shells.json` is used as it is; `v14/job10e/shells.py` is **not** run). Guard first
   (`python tests_guard_2026.py`), output pasted.
3. The pass rules are written and committed (step 1) before any number they judge is read. Never changed afterwards.
4. **Measuring only.** `app/engine_v14.js`, `app/engine_v14_bundle.json`, `app/engine_v14_test.js`, the bench page, the
   fixtures and the contract are byte for byte the same before and after. Versions (b) and (c) exist only as edited
   engine text in memory and as scratch copies outside the repo. No new rule, cap, floor or threshold anywhere.
5. No test changes. Test 19 (coach checks) and test 20 (the walk option) must pass.
6. Nothing is called done, fixed or verified unless its command ran in this session and its output is pasted.
7. Plain words in the report and every question. Short, answer first. **No number is called good or bad.** Only Drew
   grades read-through rows; every remark is "proposed".
8. The folder `v14/loop/` belongs to the loop manager: do not add, edit or commit it. No player id, pitcher id or game
   id in any file that goes into git.

## Why

Drew's words for this step (round 2):

> Re-run job C's scripts on the final engine and bundle, after fixing the overwrite and file-hash problem in
> OPEN_MINORS. Measure three versions on the same games: (a) filter on, (b) filter off, (c) finishing a setup and the
> missed pitch still narrow the draw, but starting a setup only labels the call. Also report how often a call that
> finishes fastball-then-changeup comes right after a fastball swing-and-miss or foul, and what the missed-pitch group
> would have called there. Then PARK the filter question with the three columns.

("Job C" is job 10e.) The final engine is job 10d's engine fixes plus job 10g's piece 6 (contract revision 18,
`CODE_VERSION` "engine_v14 job10g (contract rev 18)"); the final bundle is job 10c part 2's refit plus `p6_whiff` plus
job 10f's tag pooling (own hash `74ae6669…`). Ruling C1 ("the filter stays for now") stands: this job measures and
changes nothing. Its numbers go to Drew for the filter question and for B4, which is the same question for starts only:
**version (c) is B4's option (b)**.

**What the draw does today** (`app/engine_v14.js:1157-1179`, contract lines 282-290). Each close call (a legal call
within the margin of the best) gets its spot and the setups it would start (`call_aim`, `:1161-1162`), whether it
finishes a setup (`:1160`), and whether it goes back to a pitch the hitter missed (`:1164`, with the brake: only while
his latest swing at that HS kind was a miss). The draw is made among the first group that is not empty:

```
1172    if (fin.length) { among = 'finishes'; pool = fin; }
1173    else if (mis.length) { among = 'missed'; pool = mis; }
1174    else if (sta.length) { among = 'starts'; pool = sta; }
```

and otherwise among all close calls. After the draw, the label is one sentence (`:1192-1199`): a door, else the
finish sentence, else the missed-pitch sentence when that group decided, else the start sentence of a setup the picked
call starts. The reason line adds "Mixing only among the close calls that start a setup" (or the one-call form) only
when the starts group narrowed the draw (`:1125-1131`).

### OPEN_MINORS job C item 2: already fixed, and the fix is complete

Job 10f's commit `07ac29ff` fixed all three named problems; this job only checks them:
- **Overwrite:** `readthrough.js` writes the page given by `--readthrough`, else `<label folder>/READTHROUGH.md`
  (`v14/job10e/readthrough.js:152`; `readthrough.json` into the label folder, `:155-156`); no script writes
  `v14/READTHROUGH_job10e.md` any more.
- **File hashes:** `lib.runHeader` (`v14/job10e/lib.js:73-93`) puts the engine and bundle path and sha256, the bundle's
  own hash, `CODE_VERSION`, the test file's sha256, the generator slice's sha256, the commit and whether the test file
  differs from it into the first line of every part file (`games.js:104`), the headers of `tables.md`/`summary.json`
  (with a stop on mixed part files, `tables.js:167-171`), `atbats.md`, the read-through page, `selfcheck.txt` and
  `serial_vs_parallel.txt`.
- **Generator:** still taken from the test file's text (`lib.js:63-67`) but pinned by its sha256 and the commit
  (`ba5f1aa0…5cfa` at `da14e1e1`, `07ac29ff`, `bf94b9c6` and `567faf44`).
- Proof it changed no number: `v14/job10f/old_label_rerun.diff` (only header lines differ) and job 10f's report section
  4. Self-checks on the two labels it made: `v14/job10e/rev18_job10g/selfcheck.txt`, `rev18_job10f/selfcheck.txt`.

Two things the fix does not cover; this prompt handles both by procedure, with no code change:
(1) the header does not record whether the **scripts themselves** were edited since the commit: so the script changes
of step 2 are committed **and pushed before any run**, and `git status --porcelain v14/job10e v14/job10e2/*.js` must
print nothing before steps 3, 4 and 5 (each step's first line); (2) `games.js` does not empty an old `parts/` folder and `tables.js` does not compare
the part files' header with its own `--engine`/`--bundle`: so this job uses a **new label** (`c2_final`), checks the
folder holds exactly 108 part files, and pass rule 7 requires every header of the label to carry the same values,
equal to step 0's hashes.

## What we don't want

- **No change to `app/engine_v14.js`, ever.** The versions are made exactly as job 10e made `off` and `none`: the engine
  file's text is read, the named line is replaced in memory, and the edited text is loaded with `new Function`
  (`v14/job10e/lib.js:48-60`). A copy of each edited text is written for the record to `$J/engines/` (outside the
  repo). No script writes into `app/`.
- No change to the bundle, the contract, `app/engine_v14_test.js`, fixtures or bench page. No bundle build of any kind.
- No new game, pitcher, seed or situation: the same games and seeds as job 10e (listed in step 3).
- **No judging.** Every number is reported; none is compared with a bar or called good or bad. Read-through rows are
  "proposed". The builder does not choose among (a), (b), (c): the step ends by parking the question for Drew.
- **Do not run:** `v14/job9c/*.js` (they overwrite job 9c's files when loaded); `v14/job10g/*.js`; `v14/job10f/*.js`
  and `*.py`; anything in `v14/job10c2/`; anything in `v14/job10d/` **except** `chaseup.js`, run only as step 4 says
  (it writes nothing in the repo: a temp folder in the system temp directory and its own stdout); `v14/job10e/shells.py`;
  `python -m v14.bundle.build`, `python -m v14.bundle.setups`, `python -m v14.bundle.sources`.
- Do not edit: `v14/job10e/pre10d_prerefit/`, `v14/job10e/rev18_job10g/`, `v14/job10e/rev18_job10f/`,
  `v14/READTHROUGH_job10e.md`, `v14/REPORT_job10e.md` (any section), `v14/job10d/`, `v14/job10f/`, `v14/job10g/`,
  `v14/job9/`, `v14/job9c/`, the spec or the plan.

## The three versions, exactly (plus job 10e's reference)

All four are the same file, `app/engine_v14.js` (sha256 `1f8d8e41…6c5bf3`), with the lines below replaced in memory by
`lib.loadEngine` (`v14/job10e/lib.js:37-60`; the three line texts `L1`, `L2`, `L3` are found by text and must each occur
exactly once, else PARK). Everything else is identical: values, close list, each close call's spot and starts, the
`used` setups, the walk option, the seed's `u`, the label rule, the reason line's code.

| Version | Variant name | Lines changed (`app/engine_v14.js`) | The draw is made among |
|---|---|---|---|
| (a) filter on | `on` (exists) | none | finishes, else missed, else starts, else all |
| (b) filter off | `off` (exists) | 1172 removed; 1173 `else if (mis.length) …` becomes `if (mis.length) …`; 1174 removed | missed, else all |
| (c) starts only label | `startlabel` (new) | **1174 removed, nothing else** | finishes, else missed, else all |
| reference (not one of Drew's three) | `none` (exists) | 1172, 1173, 1174 removed | all |

What (c) keeps and loses, all following from that one line: the start label stays (`:1199` still writes
`START_WORDS[...]` when the picked call starts a setup and no door, finish or missed-group sentence comes first); each
close call's spot, including a starting spot (`call_aim`, `:961-980`), stays; the reason line stays, except that its
sentence "Mixing only among the close calls that start a setup" / "Of the close calls, this one starts a setup" can no
longer appear, because no draw is narrowed by starts (`among` is never `'starts'`); where starts had narrowed the draw,
the reason line's "too close to call" list now covers all close calls in (c) (where starts had left one call, its
"best pitch here" becomes that list), `app/engine_v14.js:1111-1124`. This is how C1's option (b) was defined in round 1 ("labels, spots and measured chance changes stay",
`v14/loop/DECISIONS_NEEDED.md:119`), applied to starts only. Starting spots stay in (c) because of ruling B1 ("keep
revision 16's starting spot", RULINGS.md line 33).

**Each version plays its own games.** In the full games and the at-bat check, the four versions each play their own
path from the same first state and seeds, so after the first call that differs their games drift apart (OPEN_MINORS
job C item 1: say this plainly in the report). Table D (and its new (c) column) compares calls in the same state with
the same seed, on the `on` path.

## Fastball, then changeup, right after a fastball swing-and-miss or foul (Drew's extra question), exactly

Counted in the full games (World P and World R), on each version's own path, for every pitch:
- **"The call finishes fastball-then-changeup"**: the called pitch's own `draw.close` entry (same pitch and intent)
  lists a setup 3 term in `finishes` (`s3_base`; `finishes` holds only base terms, `app/engine_v14.js:847`, so
  `s3_bonus` and any other non-base term never appear there; only `s3_base` can). Reported two ways, side by side:
  **all** (used or not: what the label says, "Finishes the setup: fastball, now the changeup", with "(he's seen this
  one)" when setup 3 is already used, `:656`, `:1191-1196`) and **open** (setup 3 not in `draw.used`: the engine's
  finishes-group test, `:1169`; in (a) and (c) an open one was drawn among `finishes`; in (b) it can still happen, drawn
  among missed or all). **used** = all minus open. Setup 3 is "a pitch of kind FB, SI or FC, then a changeup (CH)"
  (bundle row `s3_base`: setup kinds FB, SI, FC; payoff kind CH).
- **"Right after a fastball swing-and-miss or foul"**: the previous pitch **of the same at-bat** (the row before it in
  the same game and at-bat, same pitcher and variant, `ab_pitch` one less) had kind FB, SI or FC and result `whiff` or
  `foul`. This is piece 6's
  trigger (`late`, `app/engine_v14.js:436-437`) and Drew's ruling "the next pitch after a fastball swing-and-miss or
  foul, same at-bat" (RULINGS.md lines 14-15). Whiff and foul are reported apart and together.
- **"What the missed-pitch group would have called there"**: in that same call's result, take the close calls marked
  `missed` (the brake is already in the mark, `:1164`). If there are none: **"none"** (the missed group would not have
  decided). Otherwise: the draw restricted to them, made exactly as the engine draws (`:1175-1179`): same `u`
  (`draw.u`), same `weight`s, same order; walk the group adding weights and take the first call where the running sum
  passes `u` × total, else the last. Report it by kind and intent (for example "FB strike", "FB chase up", "SL strike").
  Note for the report: after a fastball **whiff**, the fastball's own HS kind is marked missed; after a fastball
  **foul**, it is not (his latest swing at the fastball was a foul), so only an earlier missed kind can be marked.
- On the `off` path, every call drawn among `missed` must equal this outside pick (pass rule 10): that proves the
  outside computation is the engine's.

## B4's size under each version (job 10d's grid)

The nine game pitchers all have a pitch of kind CH (pitcher 6's splitter is kind CH), so the full games cannot show the
no-changeup pattern. Its size comes from job 10d's grid, `v14/job10d/chaseup.js` part A (lines 33-44, 57-107, 115-121),
copied verbatim into a new script and run once per version on today's engine and bundle: 12 counts × 4 arsenals
(FB+SL, FB+CB, FB+CH, FB+SL+CH; no tags, blank grades), 720 situations per cell, seed `20261208 + cell number`, no coach
choices, at-bat log of plain fastballs (no swings, so the missed group never steps in and piece 6 never fires). The
same situation and seed go to all three versions. Per cell and version:
- **CU**: calls that are Fastball, chase up;
- **WHOLE**: the chase-up is the whole pool while a better-valued Fastball strike is close and left out (job 10d's
  definition, `chaseup.js:99-107`), with the smallest such chase-up weight (`minW`);
- **OPEN**: drawn among all (`draw.among === 'all'`) with two or more close calls; **OPEN, off-speed called**: of those,
  the call's kind is not FB, SI or FC;
- **FS**: calls that are Fastball, strike;
- **changed from (a)**: pitch, intent or spot differs from version (a)'s call in the same situation;
- decided-game situations.
Totals per arsenal over the 12 counts and over the 8 counts where setups can start (all but 2-0, 2-1, 3-0, 3-1;
`NO_START`, `app/engine_v14.js:675`).

## Pass rules

**This job judges no number against a bar.** The pass rules are checks that the runs are sound, not verdicts on the
versions. Every number about (a), (b) or (c) is reported, not judged.

Write the list first: step 1 commits `v14/job10e2/PASS_RULES.md` on its own, **before** any script of this job runs on
the final engine (the quick load check in step 2 prints counts of lines found and versions loaded, nothing else). The
list is never changed afterwards.

`PASS_RULES.md` holds exactly:
1. `python tests_guard_2026.py` prints `0 failures`, before and after.
2. `node app/engine_v14_test.js` ends `ALL TESTS PASSED` before and after (tests 1-52; tests 19 and 20 included; no test
   edited).
3. These files have the same sha256 before and after: `app/engine_v14.js`, `app/engine_v14_bundle.json`,
   `app/engine_v14_test.js`, `app/engine_v14_bench.html`, `app/fixtures/engine_v14_chances.json`,
   `docs/SPEC_v14_output_contract.md`, `app/engine.js`; and `git status --short app docs/SPEC_v14_output_contract.md`
   prints nothing at the end.
4. `v14/job10e2/variants.js` prints `ok`: each of the four versions' in-memory text has the same sha256 as its scratch
   copy in `$J/engines/`, and `diff app/engine_v14.js <copy>` shows exactly the lines of the table "The three versions":
   `on` no difference; `off` lines 1172-1174; `none` lines 1172-1174; `startlabel` line 1174 only.
5. Job 10e's self-checks 1, 2, 3 (variants `off`, `none` and `startlabel`), 4, 5 and 7 print `ok` on label `c2_final`.
   Check 6 is reported, not required.
6. `v14/job10e2/repro.js` prints `ok`: on the same engine, bundle and test file, label `c2_final` gives back label
   `rev18_job10f`'s numbers for `on`, `off` and `none` (every field of `v14/job10e/rev18_job10f/summary.json` except
   `label` and `run`, at the same path, has the same value; the at-bat check's `on`, `off`, `none` cells are the same;
   every field of each of the 42 rows of `v14/job10e/rev18_job10f/readthrough.json` is the same).
7. Every output header of label `c2_final` (the 108 part files, `tables.md`, `summary.json`, `atbats.md`,
   `READTHROUGH.md`, `selfcheck.txt`, `serial_vs_parallel.txt`) carries the same run-input values; they equal step 0's
   engine sha256, bundle sha256 and own hash, test file sha256 and generator slice sha256; `test_file_modified` is
   false; the commit is SCRIPTS, the last pushed commit of this job's scripts (step 2's, or a later fix's).
8. `v14/job10e2/b4grid.js` prints `ok` on its check: version (a)'s CU and WHOLE in every cell equal the "new" column of
   `v14/job10d/chaseup.js` run on today's files.
9. `v14/job10e2/threeball.js` prints `ok` on its three checks (the hard rules at 3-0 and 3-1 under (a), (b), (c) on
   generated situations, on every 3-0/3-1 call in the games of all four paths, and on the read-through rows at 3-0/3-1).
10. `tables.js` prints `ok` on its section G check: on the `off` path, every call drawn among `missed` equals the
    missed-group pick worked out outside the engine; and section G's counts add up.
11. Nothing else is a pass rule. Every number about the versions, the fastball-then-changeup question, B4's grid and
    the read-through is shown to Drew, not judged.

## Park conditions

**This step ends with a planned PARK** (step 7): the filter question for Drew, with the three columns, after everything
is committed and pushed. That is the expected ending, not a failure. Stop early and return **"PARK: <the question in
one plain sentence>"** only when:
- a starting hash in step 0 is not the one given there (job 10f's review or another job changed a file), or the
  generator slice hash is not `ba5f1aa0…5cfa`;
- `L1`, `L2` or `L3` is not found exactly once in the engine text;
- a pass rule fails. The only fix you may make without parking is to your own new code (`v14/job10e2/*.js`) or your own
  edits of job 10e's scripts in this job, when the cause is a plain bug there; never change a pass rule, the engine,
  the bundle or a test to make one pass; list every such fix in the report. After such a fix, commit and push it as in
  step 2, take the new SCRIPTS, and re-run step 3 from its first line (and step 4 or 5 if the fix is in their script),
  so every header names the same commit. If repro (pass rule 6) fails, do not
  explain it away: PARK with the first field that differs;
- a choice that changes a call, or a bundle number that changes calls, is not settled by `v14/loop/RULINGS.md` or this
  prompt, or two rulings conflict (anything else, such as wording, numbering, file layout or check formulas: take the
  option closest to the existing code and contract and list it under "Decided by the loop");
- the engine file would have to change, or any test fails (tests 19 and 20 above all: find the cause, never force it);
- a hard rule at 3-0 or 3-1 breaks under any version (threeball.js);
- a read-through row gets no at-bat log in 5,000 tries (`v14/job10e/cases10e.js:49`);
- at the push, incoming commits touch a file this job reads or changes (step 7);
- any one step would take more than one hour of compute.

A result that goes against one of Drew's ideas is **not** settled and **not** a reason to stop the measuring: write it
into the planned park message under "for Drew", next to the idea (HARD_LIMITS: "show him; never settle it quietly").

A park message has: the question, the options, what each option would change in the calls, the evidence with file and
line, and your recommendation marked as your own. Say which files are modified and uncommitted and which commits are
local and not pushed. Never guess a ruling to keep moving.

## Decided by the loop (the planner's choices; none changes a call in the engine; copy this list into the report)

1. **Version (c) is made the way job 10e made `off` and `none`:** one line text (`L3`, `app/engine_v14.js:1174`)
   replaced by nothing in memory (`lib.loadEngine`, `v14/job10e/lib.js:37-60`), plus a scratch copy outside the repo
   for the record (`$J/engines/`). Spots (starting spots included), the close list, values, walk option and the label
   rule are untouched; only the reason line's starts sentence disappears, as a consequence of the one line. Closest to
   the existing code (job 10e's variant table) and to C1's round-1 definition of "filter off" ("labels, spots and
   measured chance changes stay").
2. **Variant name `startlabel`, appended to `VARIANT_NAMES`** (`lib.js:45`) after `on`, `off`, `none`, so every existing
   column keeps its place and its numbers.
3. **The reference version `none` stays** as a fourth path in the games, tables and at-bat check (it is job 10e's
   existing reference column). It is not one of Drew's three and is labelled "reference" everywhere; the three-column
   file leaves it out. Keeping it lets pass rule 6 check `on`, `off` and `none` against `rev18_job10f`. The read-through
   adds (c) next to its existing (a) and (b) only.
4. **Outputs go to `v14/job10e2/`** through one new option, `--outdir <dir>`: `lib.labelDir(label, a)` returns
   `a.outdir` when given, else `v14/job10e/<label>` as today (`lib.js:26`). Every existing call `lib.labelDir(label)`
   (job 10f's `side_by_side.js`, job 10e's scripts without the option) behaves as before. Label `c2_final`; part files
   under `$PITCHIQ_DATA/fits/v14/job10e/c2_final/` (`lib.dataDir`, unchanged).
5. **Same games, seeds and states as job 10e** (step 3 lists them). No no-changeup pitcher is added to the games (it
   would change job 10e's settings); B4's size comes from job 10d's grid, copied verbatim, under the three versions.
6. **The fastball-then-changeup definitions** are the ones above: the call's own close entry lists `s3_base` in
   `finishes` (`:847`), reported as **all** (what the label says, "(he's seen this one)" when used, `:1191-1196`) and
   **open** (setup 3 not used: the engine's finishes-group test, `:1169`), with used = all minus open, side by side; previous pitch of the same at-bat a fastball-kind whiff or foul (piece 6's
   trigger, `:437`; RULINGS lines 14-15); the missed group's pick by the engine's own draw rule (`:1175-1179`) on the
   close calls marked missed, "none" when there are none. Counted on each version's own path.
7. **"Open draw"** = drawn among all close calls with two or more of them (`draw.among === 'all'`, close list ≥ 2).
8. **The 3-0 / 3-1 check** uses job 10f's settings for generated situations (`v14/job10f/threeball.js:32-44`: test
   file generator, seed 20261207, 2,000 at each count, no coach choices), adds every 3-0/3-1 call in the games, and the
   read-through rows at 3-0/3-1 with their coach choices under test 1's rule as `v14/job10g/compare.js:77-93` writes it.
9. **Soundness by reproduction:** the engine, bundle and test file are the ones label `rev18_job10f` ran on (same
   sha256), so `on`, `off` and `none` must come back field for field (pass rule 6).
10. **The scripts commit is pushed before any run**, so every header names a commit on the branch and a later rebase
    cannot rewrite it (the end-of-job rebase then only moves the outputs commit). A later fix to the job's own scripts
    is pushed the same way and the runs it affects are repeated, so every header names the same SCRIPTS (pass rule 7).
11. **`v14/REPORT_job10e.md` is not edited.** The new report stands alone and points to job 10e's sections 1, 2 and 11.
12. **Rounding and layout** as job 10e's tables (`pct` to one decimal, counts in full, each cell World P / World R).

Your own choices of this kind go in the report under the same heading: what was open, what you chose, why it is the
closest to the existing code and contract, file and line.

## Where things go

- Edits to job 10e's scripts: `v14/job10e/lib.js`, `games.js`, `tables.js`, `atbats.js`, `readthrough.js`,
  `selfcheck.js` (step 2 lists each edit). `cases10e.js` and `shells.py` are not changed.
- New scripts in `v14/job10e2/`: `variants.js`, `repro.js`, `b4grid.js`, `threeball.js`, `three_columns.js`.
- Small outputs, in git, in `v14/job10e2/`: `PASS_RULES.md`, `hashes_before.txt`, `hashes_after.txt`,
  `test_before.txt`, `test_after.txt`, `guard.txt`, `variants.txt`, the label's `tables.md`, `summary.json`, `atbats.md`,
  `READTHROUGH.md`, `readthrough.json`, `selfcheck.txt`, `serial_vs_parallel.txt`, `repro.txt`, `chaseup_today.txt`,
  `b4grid.md`, `b4grid.json`, `threeball.md`, `threeball.json`, `three_columns.md`.
- Outside git: `$J/engines/` (four scratch engine copies), `$PITCHIQ_DATA/fits/v14/job10e/c2_final/` (part files,
  self-check runs).
- The report: `v14/REPORT_job10e2.md`.

## Steps, in order

### 0. Guard, tests, hashes (changes nothing)

```
export PITCHIQ_DATA='C:\dev\pitchiq-data-final'
J="$PITCHIQ_DATA/fits/v14/job10e2"; mkdir -p v14/job10e2 "$J/engines"
git rev-parse HEAD                                      # START
python tests_guard_2026.py | tee v14/job10e2/guard.txt  # paste the whole output; must end "0 failures"
node app/engine_v14_test.js > v14/job10e2/test_before.txt; tail -n 3 v14/job10e2/test_before.txt   # ALL TESTS PASSED
sha256sum app/engine_v14.js app/engine_v14_bundle.json app/engine_v14_test.js app/engine_v14_bench.html \
  app/fixtures/engine_v14_chances.json docs/SPEC_v14_output_contract.md app/engine.js tests_guard_2026.py \
  v14/job10e/lib.js v14/job10e/games.js v14/job10e/tables.js v14/job10e/atbats.js v14/job10e/readthrough.js \
  v14/job10e/selfcheck.js v14/job10e/cases10e.js v14/job9/cases.js v14/job9c/readthrough.json \
  v14/job10d/chaseup.js v14/job10f/threeball.js v14/job10g/compare.js \
  v14/job10e/rev18_job10f/summary.json v14/job10e/rev18_job10f/readthrough.json v14/job10e/rev18_job10f/atbats.md \
  "$PITCHIQ_DATA/fits/v14/job10e/shells.json" | tee v14/job10e2/hashes_before.txt
node -e "console.log(JSON.parse(require('fs').readFileSync('app/engine_v14_bundle.json','utf8')).hash)"
git show 567faf44:app/engine_v14_test.js | node -e "let t='';process.stdin.on('data',d=>t+=d).on('end',()=>{const a=t.indexOf('// ------------------------------------------------------------------ the test\'s own random numbers'),b=t.indexOf('const cnt = (s) =>');console.log(require('crypto').createHash('sha256').update(t.slice(a,b)).digest('hex'))})"
```

Expected (checked at `567faf44`), file sha256 unless said:
- `app/engine_v14.js` `1f8d8e417ff9122223fb2e562b3b4cd5c140e58287f91836777490ea4f6c5bf3` (job 10g, rev 18);
- `app/engine_v14_bundle.json` `7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3`, own hash
  `74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266` (job 10f);
- `app/engine_v14_test.js` `a9cfbafa8bd218abdcfa21234352a3cb468371b6d8c1857c4b5c57bcb28ebdfc`;
- `app/engine_v14_bench.html` `c3b4fe4b9f2b4fb876a2fd488462c425dc0f80a094f5c7df1f03c0aff04070bb`;
- `app/fixtures/engine_v14_chances.json` `927cb0f615a890a6126ec999d244f62f83aeb4b6f9606c4beb28274697bb1b8d`;
- `docs/SPEC_v14_output_contract.md` `6c002bee9374017f4f1e4d53a738b715de5d331a59958ecc987d2b719dc400f4`;
- `app/engine.js` `6ed771bb43f6381dffb24fa06ae9deee6968e19c2d632dbdae17514a9bdf0165`;
- `tests_guard_2026.py` `eab33d843fe229b673c4ded584c338153ff716fedc0dccf97da18d018319769c`;
- `v14/job10e/`: `lib.js` `a29ec359979b404d26364a621e0c89b5887d4959a03abdde35399979df1f4ce2`, `games.js`
  `ed12ff79334af14e4dbbc0eca4e676515ac22de8435c7fb3d2c2f148c5eb2b5e`, `tables.js`
  `8a2d9fdb0d496b29e2c3c9b176c86967f464f667095865a89d64c6d3e21ce1bb`, `atbats.js`
  `f4f247542f88e4ec851cba1eedf88de9465d2a21881d06a08e486ca329b1a332`, `readthrough.js`
  `1c14127842dcf13ad8f5258a4493d9b2f6bcce97ea000d49e21c4d7634f9969d`, `selfcheck.js`
  `08e414c1f8c0ca8f4bae0896b8f6d90595aa023594166cfd74117ffa3134b308`, `cases10e.js`
  `705aa19b0b2624abfb7f8472a3da0f02ddc4f2186d0bd528f19a30acbe9c714f`;
- `v14/job9/cases.js` `6dcf1bcaf9948ad1b27a7286133226869ff1d9e7bc912e114ec9d0b923bf1f22`;
  `v14/job9c/readthrough.json` `6676a649cee23703193221f2a61a14ed09a8338630468a9d1c006517f9a7b7fb`;
- `v14/job10d/chaseup.js` `0ff8d06497ae62809dba66a00dbb56d5f650b2ae225d2af1eb005da298c02591`;
  `v14/job10f/threeball.js` `ab41e8338814bb1a90f1afdbbe415d9a5e59a89d653f225d0ca89c1d7720ccc3`;
  `v14/job10g/compare.js` `f116be1995feb371451dc8ceeb79694d7b70aa4122cbd4184c3788d1a803f8f9`;
- `v14/job10e/rev18_job10f/`: `summary.json` `83834dfa74f84f93f5b64d60f6999961d5d75ab722c74ca32be2083cb57bb470`,
  `readthrough.json` `fa084491dd237999031910dfeac3df53943e244be1102f634974f7763cd37f9c`, `atbats.md`
  `4897873f59d9ec6396d045fe003e1622bbf9cd0ac556f4237eb1f08904c095bf`;
- outside git: `fits/v14/job10e/shells.json` `fcd0925f50f85796bc53f40242349f4e46bec9bd9a577f21bf72e0c18989d90f`;
- generator slice (last command) `ba5f1aa01c83c4075a02d06041b60579be027a0b04f4592c962e6caa26435cfa`.
If any of these differs, PARK.

### 1. Pass rules, committed on their own

Write `v14/job10e2/PASS_RULES.md` exactly as in "Pass rules". Commit only that file and push. Every commit carries the
attribution lines as a second `-m`, as below; if your session gives you different attribution lines, use yours.

```
git add v14/job10e2/PASS_RULES.md
git -c user.name=Claude -c user.email=noreply@anthropic.com commit -m "V1.4 job 10e2: pass rules, written before any number of the three versions is read" \
  -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01T2gZh9yUkAsmCixxGwMJne"
git pull --rebase origin feat/v14-partner && git push origin feat/v14-partner
```

### 2. Version (c) and the new measures in the scripts; scratch copies; commit and push before any run

**Before you edit any tracked file**, run `git pull --rebase origin feat/v14-partner`. If it brings in a commit that
changes a file step 0 hashes, PARK.

Edits to `v14/job10e/` (the smallest that do the job; no seed, count, existing table or wording of an existing measure
changes; old columns keep their place):

a. **`lib.js`**
   - `VARIANTS` (`:40-44`): add `startlabel: [[L3, '']]`. `VARIANT_NAMES` (`:45`): `['on', 'off', 'none', 'startlabel']`.
   - Split `loadEngine` (`:48-60`) into `variantSource(enginePath, variant)` (reads the file, checks the three lines are
     each found once, applies the edits, returns `{ src, edits }`) and `loadEngine`, which calls it; behaviour and error
     messages unchanged.
   - `labelDir` (`:26`): `(label, a) => (a && a.outdir ? path.resolve(a.outdir) : path.join(__dirname, label))`.
   - Two helpers next to `poolStats`, exported:
     `fin3(res, B)` → `'open'` when the called pitch's own `draw.close` entry (same pitch and intent) lists a
     `finishes` id whose `B.setups` number is 3 and 3 is not in `draw.used`; `'used'` when it lists one and 3 is in
     `draw.used`; `''` otherwise;
     `missedPick(res)` → `null` when no `draw.close` entry has `missed` true, else `'pitch|intent'` of the call the
     engine's draw rule (`app/engine_v14.js:1175-1179`) picks among the missed entries with `draw.u` and their weights.
b. **`games.js`**
   - The `on` path's paired calls (`:79-84`) add the `startlabel` call in the same state with the same seed:
     `paired` becomes nine values (off, none, startlabel: pitch, kind, intent each); the placeholder for the other paths
     (`:79`, today six `null`s) becomes nine `null`s.
   - `COLUMNS` (`:17-19`): append `'sl_pitch', 'sl_kind', 'sl_intent', 'fin3', 'missed_pick'`; each row appends
     `lib.fin3(r, en.B)` and `lib.missedPick(r)` after `paired`.
   - Every `lib.labelDir(a.label)` call (if any) passes `a`. Nothing else.
c. **`tables.js`**
   - Build `byVar` (`:144`) and `PAIR` (`:40`) from the variant list (`PAIR[w]` gets `off`, `none`, `startlabel`); the
     part-file reader takes the new columns.
   - The six-column header `H6` and `row6`/`cols6` become eight columns: World P `on`, `off`, `none` (reference),
     `startlabel`, then World R the same. `cols4` (`:212`) and the A6/C2 by-pitcher tables add `startlabel`. Table D
     (`:213-214`, `:315-327`) and D2 add a `startlabel` against `on` column for each world, from the `sl_*` columns,
     with the same group split.
   - New **section G, "Fastball then changeup, right after a fastball swing-and-miss or foul"** (per world and variant,
     eight columns; "previous pitch" = the row before in the same game, unit and at-bat, same pitcher and variant;
     each of G2-G6 is shown as **open**, **used** and **all** (`fin3` `'open'`, `'used'`, either), side by side):
     G1 calls; G2 calls finishing setup 3: count (share of calls); G3 of G2, previous pitch a fastball-kind (FB, SI, FC)
     whiff / foul / anything else: count (share of G2) each; G4 pitches whose previous pitch was a fastball-kind whiff or
     foul: count, and of those finishing setup 3: count (share), whiff and foul apart and together; G5 for the G2 calls
     right after a fastball-kind whiff or foul: the called pitch's kind and intent mix, and the missed group's pick:
     "none" count, then each kind and intent with its count (pick name to kind by the pitcher's arsenal), whiff and foul
     apart; G6 the same missed-pick split for **all** G4 pitches (whatever the call), with the open / used / all split of
     their calls.
     Below G, one line printed to the console and into `tables.md`: `ok` / `FAIL` "on the off path, calls drawn among
     missed whose missed_pick equals the call: X of Y; open plus used equals all, and G3's three parts add up to G2, in
     every column; G4's whiff and foul parts add up" (pass rule 10).
   - `labelDir` calls pass `a`. `summary.json` keeps its layout; it gains the `startlabel` entries and section G's
     counts under each world and variant (key `g`).
d. **`atbats.js`**: the table (`:91-104`) gets a fourth column, `startlabel` ("starts only label"), and the title says
   "all four". `labelDir` passes `a`.
e. **`readthrough.js`**: load `startlabel` next to `off` (`:13`); call it in the same state with the same seed and the
   row's coach choices (as `:34`); each row's body gets one more line "Starts only label (same state, same seed): ..."
   in the same form as the filter-off line (`:79-81`), with the label shown when it differs; `readthrough.json` rows add
   `sl_call`, `sl_spot`, `sl_spot_source`, `sl_among`, `sl_label`, `sl_reason_line`, `sl_same`, and also `label_on`,
   `off_label` (keep every existing field and its value). Replace the page's filter-off table section with
   **"Rows where the three versions differ"**: every row where (a), (b) and (c) are not all the same in pitch, intent,
   spot or label: number, title, count, and for each version the call with spot, the label and `draw.among`; then the
   count of rows where only the reason line differs. Keep the old table "Rows where the filter-off call differs" as it is
   below it. The page's first lines say "filter on, filter off and starts only label". `labelDir` passes `a`.
f. **`selfcheck.js`**: check 1 (`:48-56`) loads `off`, `none` and `startlabel` ("edited engines loaded 3 of 3"). Check 3
   (`:72-110`) runs for `off`, `none` and `startlabel`; for `startlabel` the pick worked out outside the engine uses the
   pool "finishes (open, as `lib.poolOf` decides it) else missed else all", with `draw.among` expected accordingly, and
   adds: `draw.among` is never `'starts'`; the reason line never contains "start a setup" or "starts a setup"; and in
   every situation where its pick equals `on`'s pick (pitch and intent), `call.spot`, `call.spot_source` and
   `why.setup.line` equal `on`'s. For `off` it adds: when any close call is marked missed, `lib.missedPick(on result)`
   equals `off`'s call. `labelDir` passes `a`.

New scripts in `v14/job10e2/` (each `require`s `../job10e/lib.js` and, where said, `../job10e/cases10e.js`, and nothing
else from the repo; each writes only the files named; each parses its own arguments, since `lib.args` requires
`--label`, `v14/job10e/lib.js:23`):
- **`variants.js`** `--engine F --bundle F --out <dir>`: for each of the four variants writes `lib.variantSource(...).src`
  to `<dir>/engine_v14_<variant>.js`, loads it the way `lib.loadEngine` does, prints its sha256, the sha256 of the text
  `lib.loadEngine` uses, and `ok` when they match for all four; then the builder runs
  `for v in on off none startlabel; do echo "== $v"; diff app/engine_v14.js "$J/engines/engine_v14_$v.js"; done` and
  appends it to `v14/job10e2/variants.txt` (pass rule 4).
- **`repro.js`** `--new v14/job10e2 --old v14/job10e/rev18_job10f`: compares as pass rule 6 says (summary.json: every
  path present in the old file except `label` and `run`; atbats.md: the five rows' `on`, `off`, `none` cells; readthrough
  .json: every field of each old row). Prints `ok` or `FAIL` with the first differing path. Writes nothing; tee to
  `v14/job10e2/repro.txt`.
- **`b4grid.js`** `--engine F --bundle F --chaseup <file>`: part A of `v14/job10d/chaseup.js` copied verbatim (lines
  33-44 `rngFrom`, `ri`, `pickOne`; 57-107 `COUNTS` to `measure`; the cell loop's seed `20261208 + ai * 12 + ci`), with
  the three engines `lib.loadEngine(F, bundle, v)` for `on`, `off`, `startlabel`; one situation and seed per k, called
  on all three (each on its own copy). Measures as "B4's size under each version". Check: version (a)'s CU and WHOLE per
  cell equal the "new" side of the matching lines of the `--chaseup` file (`count | CU old -> new | WHOLE old -> new |
  ...`), printed `ok` / `FAIL` (pass rule 8). Writes `v14/job10e2/b4grid.md` and `b4grid.json`.
- **`threeball.js`** `--engine F --bundle F --parts <dir>`: (a) as `v14/job10f/threeball.js:32-44`: `lib.GEN`,
  `rngFrom(20261207)`, over situations skipped, kept only at their own count 3-0 or 3-1 until 2,000 each, own seed, no
  coach choices; each called under `on`, `off`, `startlabel`; check intent `strike` and spot null on all 12,000 calls;
  report per count how many calls differ from (a), by (a) call -> other call (pitch and intent). (b) every row of the
  part files in `--parts` with count 3-0 or 3-1 (all four paths): intent `strike` and spot null; count them per path.
  (c) the 42 read-through states (`cases10e.build(lib.loadEngine(F, bundle, 'on'))`), rows at 3-0 or 3-1, each called
  under the three versions with the row's coach choices and seed 20261205: test 1's rule copied from
  `v14/job10g/compare.js:77-93` holds; list each row's three calls. Prints three `ok`/`FAIL` lines (pass rule 9). Writes
  `v14/job10e2/threeball.md` and `threeball.json`.
- **`three_columns.js`** `--dir v14/job10e2`: reads `summary.json`, `atbats.md`, `readthrough.json`, `b4grid.json`,
  `threeball.json` and writes `v14/job10e2/three_columns.md` (the tables of step 6). Judges nothing.

Quick load check (prints only counts; allowed before the commit): `node -e "const l=require('./v14/job10e/lib.js');
console.log(l.lineCounts(require('fs').readFileSync('app/engine_v14.js','utf8')), l.VARIANT_NAMES.map(v=>!!l.loadEngine('app/engine_v14.js','app/engine_v14_bundle.json',v).E.call_v14))"`
must print `[ 1, 1, 1 ] [ true, true, true, true ]`.

Commit the script changes and the new scripts by name, then check incoming commits and push **before any run**:

```
git add v14/job10e/lib.js v14/job10e/games.js v14/job10e/tables.js v14/job10e/atbats.js v14/job10e/readthrough.js \
  v14/job10e/selfcheck.js v14/job10e2/variants.js v14/job10e2/repro.js v14/job10e2/b4grid.js v14/job10e2/threeball.js \
  v14/job10e2/three_columns.js
git -c user.name=Claude -c user.email=noreply@anthropic.com commit -m "V1.4 job 10e2 scripts: version (c) (starts only label: engine line 1174 removed in memory), fastball-then-changeup counts, outputs by --outdir; B4 grid, 3-0/3-1 and reproduction checks" \
  -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01T2gZh9yUkAsmCixxGwMJne"
git fetch origin && git log --oneline --stat HEAD..origin/feat/v14-partner    # PARK if an incoming commit touches app/, docs/SPEC_v14_output_contract.md, v14/job10e*, v14/job10d/, v14/job9/, v14/job9c/, v14/job10f/threeball.js, v14/job10g/compare.js
git pull --rebase origin feat/v14-partner && git push origin feat/v14-partner
git rev-parse HEAD                                   # SCRIPTS: the commit every header must name (pass rule 7)
```

Then the scratch copies:

```
node v14/job10e2/variants.js --engine app/engine_v14.js --bundle app/engine_v14_bundle.json --out "$J/engines" | tee v14/job10e2/variants.txt
for v in on off none startlabel; do echo "== $v"; diff app/engine_v14.js "$J/engines/engine_v14_$v.js"; done | tee -a v14/job10e2/variants.txt
```

### 3. Job 10e's scripts on the final engine and bundle, label `c2_final`, four paths

The same games, seeds and states as job 10e (nothing here is new):
- **Full games** (`games.js`): nine pitchers (the read-through's arsenals, `lib.pitchers()`), 27 at-bats a game.
  World P: every at-bat in the plain default situation, 100 games per pitcher per lineup (right-handed nine,
  left-handed nine). World R: each at-bat starts in a real 2022/2023 HS plate appearance's situation, the first 200
  accepted shells of `shells.json`, 200 games per pitcher. Seed of pitch j of at-bat a of game g:
  `30000000 + 10000 g + 100 a + j`. Outcome drawn from the engine's own chances (`lib.throwPitch`). 108 tasks.
- **At-bat check** (`atbats.js`): 2,000 at-bats from the test file's generator with seed 14; pitch seed
  `14000000 + 100 i + j`.
- **Read-through** (`readthrough.js`, `cases10e.js`): the 42 rows of `v14/job9/cases.js`, logs made by the engine
  (`on`), seed 20261205.

```
test -z "$(git status --porcelain v14/job10e v14/job10e2/*.js)" && echo clean      # must print clean
A="--engine app/engine_v14.js --bundle app/engine_v14_bundle.json --label c2_final --outdir v14/job10e2"
node v14/job10e/selfcheck.js $A --checks 1,2,3,4
node v14/job10e/games.js $A                         # parallel: cores minus 2 (22 of 24), memory guard, fixed seeds
ls "$PITCHIQ_DATA/fits/v14/job10e/c2_final/parts/"*.jsonl | wc -l                  # 108
node v14/job10e/selfcheck.js $A --checks 5          # serial equals parallel
node v14/job10e/tables.js $A                        # section G's ok line (pass rule 10)
node v14/job10e/atbats.js $A
node v14/job10e/selfcheck.js $A --checks 6          # reported, not required; will print FAIL (see below)
node v14/job10e/readthrough.js $A                   # -> v14/job10e2/READTHROUGH.md and readthrough.json
node v14/job10e/selfcheck.js $A --checks 7
node v14/job10e2/repro.js --new v14/job10e2 --old v14/job10e/rev18_job10f | tee v14/job10e2/repro.txt
```

- Checks 1, 2, 3 (three variants), 4, 5 and 7 must print `ok` (pass rule 5). If check 1 or 3 fails, do not patch the
  check: find the cause or PARK.
- Check 6 **will print FAIL**: it compares with job 9c's values written into `selfcheck.js:128` (`7416 (3.71)` and four
  more), and today's engine gives `7419 (3.71)` etc., as `v14/job10e/rev18_job10f/selfcheck.txt` line 8 already shows.
  That is expected and is not a park; report the line as it prints.
- Pass rule 7: print the first line of one part file and the header line of each output file of the label, and
  compare with step 0 and `SCRIPTS`. Paste.

### 4. B4's grid under the three versions

```
test -z "$(git status --porcelain v14/job10e v14/job10e2/*.js)" && echo clean      # must print clean
node v14/job10d/chaseup.js > v14/job10e2/chaseup_today.txt      # job 10d's own script on today's files (writes only a temp folder and stdout)
node v14/job10e2/b4grid.js --engine app/engine_v14.js --bundle app/engine_v14_bundle.json --chaseup v14/job10e2/chaseup_today.txt
```

`chaseup.js` compares job 10e's old engine (`367c4b72`, written to a temp folder) with today's; its "new" side is
version (a) on today's files. `b4grid.js`'s check must print `ok` (pass rule 8).

### 5. The 3-0 / 3-1 hard rules under all three versions

```
test -z "$(git status --porcelain v14/job10e v14/job10e2/*.js)" && echo clean      # must print clean
node v14/job10e2/threeball.js --engine app/engine_v14.js --bundle app/engine_v14_bundle.json \
  --parts "$PITCHIQ_DATA/fits/v14/job10e/c2_final/parts"
```

Three `ok` lines (pass rule 9). The filter only chooses among legal close calls, so a break would mean a bug: PARK.

### 6. The three columns

```
node v14/job10e2/three_columns.js --dir v14/job10e2
```

`v14/job10e2/three_columns.md`, every cell "World P / World R" unless said, three columns **(a) filter on | (b) filter
off | (c) starts only label**, and nothing judged. At least these tables:

1. **Job 10e's answer table** (its section 1 and C1's table, `v14/loop/DECISIONS_NEEDED.md:122-132`), from
   `summary.json`: Drew's guesser as a scout (knows the count and the last pitch), all pitches; the same guesser learning
   in the game; the scout on the first pitch of an at-bat; the scout from pitch 2 on; the count-only scout from pitch 2
   on; all calls: the pool is one kind; all calls: mean largest kind chance; 3-2: the pool is one call; 3-2: the pool is
   one kind; 3-2: the close list is one kind (before any narrowing); fastball share of calls; pitches per at-bat.
2. **Pool concentration:** calls narrowed by `finishes`, by `missed`, by `starts` (count and share); "made sure by the
   narrowing" (close list two or more kinds, pool one kind).
3. **Read-through-the-order:** the scout and the learner by time through the order (1, 2, 3).
4. **Same state, same seed** (table D on the `on` path): (b) against (a) and (c) against (a): different pitch or intent;
   different kind; split by the group that narrowed the (a) call.
5. **The at-bat check's five lines** (2,000 at-bats; (a), (b), (c); one cell each).
6. **Fastball then changeup** (section G), each line as open / used / all: calls finishing setup 3 (count, share); of
   them right after a fastball-kind whiff, after a foul (count, share); pitches right after a fastball-kind whiff or foul
   whose call finishes setup 3 (count, share); for those calls, what the missed group would have called (none / each
   kind and intent, counts).
7. **B4 (job 10d's grid)**, one cell per version (no World split): FB+SL and FB+CB, each at 0-1, 1-0, 1-1 and 2-2 and in
   total over the 8 counts where setups can start: CU, WHOLE, OPEN, OPEN with off-speed called, FS, calls changed from
   (a); FB+CH and FB+SL+CH totals for comparison.
8. **Read-through:** rows whose call (pitch, intent or spot) differs from (a), by row number; rows whose label differs.
9. **3-0 / 3-1:** the three checks' result per version, and the counts of calls that differ from (a) at 3-0 and 3-1.

Each table names the file and table it comes from. Below the tables, one line: "Each version plays its own games, so
after the first different call the games drift apart; table 4 compares calls in the same state with the same seed."

### 7. Report, hashes, tests, commit, push; then the planned PARK

```
node app/engine_v14_test.js > v14/job10e2/test_after.txt; tail -n 3 v14/job10e2/test_after.txt    # ALL TESTS PASSED
python tests_guard_2026.py | tail -n 1                                                            # 0 failures
sha256sum app/engine_v14.js app/engine_v14_bundle.json app/engine_v14_test.js app/engine_v14_bench.html \
  app/fixtures/engine_v14_chances.json docs/SPEC_v14_output_contract.md app/engine.js | tee v14/job10e2/hashes_after.txt
git status --short app docs/SPEC_v14_output_contract.md        # must print nothing
```

Write `v14/REPORT_job10e2.md` (below). **If your tool refuses to write the report file, return the full report text in
your reply** (the loop manager writes it from your text), and say so.

```
git add v14/job10e2 v14/REPORT_job10e2.md
git status --short      # nothing else staged and no edited tracked file left; leave v14/loop/ and docs/PROMPT_* alone
git -c user.name=Claude -c user.email=noreply@anthropic.com commit -m "V1.4 job 10e2: job 10e's measures on the final engine and bundle, three versions (filter on, off, starts only label); fastball-then-changeup after a fastball whiff or foul; B4 grid; 3-0/3-1 checks; the filter question parked for Drew" \
  -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01T2gZh9yUkAsmCixxGwMJne"
git fetch origin && git log --oneline --stat HEAD..origin/feat/v14-partner
```

- **Check the incoming commits first, before any pull.** If they touch any file this job reads (`app/`,
  `docs/SPEC_v14_output_contract.md`, `v14/job10e/`, `v14/job10e2/`, `v14/job10d/`, `v14/job10f/threeball.js`,
  `v14/job10g/`, `v14/job9/`, `v14/job9c/`): do not pull; PARK (the numbers may belong to a superseded engine or
  bundle). Commits from job 10f's fix round that touch only other `v14/job10f/` files, `v14/REPORT_job10f.md`,
  `v14/READTHROUGH_job10f.md` or `v14/REPORT_job10e.md` are not read for any number: pull them.
- Otherwise `git pull --rebase origin feat/v14-partner` and `git push origin feat/v14-partner`. Never force. Paste
  `git log --oneline -6` and the push output.

Then return the planned park (see "Output").

## The report: `v14/REPORT_job10e2.md`

Plain words. Short. Answer first. Nothing is called done, checked or verified unless its command ran in this session and
its output is pasted. No number is called good or bad. A reader who knows baseball but not statistics should be able to
follow sections 1 and 2.

First lines: START and SCRIPTS; engine file sha256 and `CODE_VERSION`; bundle own hash; "measuring only: the engine,
bundle, contract and tests are unchanged (hashes in section 7)"; "this is job 10d's engine with piece 6 (contract
revision 18) on job 10c part 2's refit bundle with `p6_whiff` and job 10f's tag pooling".

1. **The answer**, at most twelve lines, then the core rows of `three_columns.md` (tables 1, 4, 6, 7 in short form).
2. **The filter question for Drew (PARK)**, written for Drew, exactly in this shape:
   - The question in one plain sentence: "Which should setups do in the draw among close calls: (a) keep the filter as
     it is (finishing a setup, then going back to a missed pitch, then starting a setup narrow the draw), (b) turn it
     off (only going back to a missed pitch narrows the draw), or (c) let finishing a setup and the missed pitch narrow
     the draw while starting a setup only labels the call?"
   - Options (a), (b), (c), each with **what it changes in the calls**, in numbers from the three columns: share of
     calls that differ from (a) in the same state; fastball share; how guessable he is (scout, learner, first pitch,
     pitch 2 on); 3-2 one kind; B4's chase-up and open-draw counts for FB+SL and FB+CB; the fastball-then-changeup
     counts; read-through rows that change.
   - That (a) is ruling C1 as it stands and changes nothing now; that (b) or (c) would need an engine job (contract 4.2
     step 4, `app/engine_v14.js:1172-1174`, tests); that the same answer settles **B4** ((c) is B4's option (b); (a) is
     B4's option (a); (b) also removes the starts group).
   - The evidence with file and line (`three_columns.md`, `tables.md` sections, `b4grid.md`, `READTHROUGH.md`).
   - A recommendation, marked **"the builder's own; it changes nothing"** (HARD_LIMITS requires one in every park
     entry). The builder does not choose: Drew rules.
3. **Fastball then changeup, right after a fastball swing-and-miss or foul:** section G for (a), (b), (c), open, used
   and all side by side, with the definitions in words; the whiff/foul note; what the missed group would have called.
4. **B4's size under each version:** `b4grid.md`'s FB+SL and FB+CB tables, the totals, and the check line.
5. **Read-through:** the "Rows where the three versions differ" table in full (all grades "proposed"); the 3-0/3-1 rows;
   the count of rows where only the reason line differs.
6. **How it was measured:** the four versions and their lines; the games, seeds and states; that each version plays its
   own games and they drift apart; the reading of Drew's "on the same games" this job uses (the same starting states
   and seeds, each version playing its own path, plus table D for calls in the same state with the same seed); table
   D's same-state comparison; the fastball-then-changeup and B4 definitions; that
   no HS data was read (shells.json used as is) and nothing after 2023.
7. **Proof:** guard; the last lines of `test_before.txt` and `test_after.txt` with tests 19 and 20; `hashes_before.txt`
   against `hashes_after.txt`; `variants.txt`; `selfcheck.txt`; `serial_vs_parallel.txt`'s last lines; `repro.txt`; the
   header lines (pass rule 7); section G's check line; `b4grid.js`'s check; `threeball.js`'s three lines; the
   OPEN_MINORS item 2 check (the fix complete, the two leftovers handled as this prompt says).
8. **Existing files changed**, each with its reason (the six `v14/job10e/` scripts; nothing else outside
   `v14/job10e2/` and the report).
9. **Anything not done exactly as written**, and lines now out of date elsewhere (not edited by this job), for example
   job 10e's report saying its scripts have three variants.
10. **Decided by the loop:** the planner's list above, then your own choices of that kind.
11. **For Drew to look at:** plain facts he may not expect, no verdicts; any result that bears on one of his ideas, next
    to the idea (for example a call that finishes fastball-then-changeup right after the hitter swung through a
    fastball, against "late on the fastball").

## Run time

Guard: seconds. Engine tests: a few minutes a run, twice. Games: job 10f's full parallel run took 74 s for three paths
on 22 workers; with four paths and one more paired call on the `on` path expect about 2-3 minutes; the serial part of
check 5 about 3-4 minutes (job 10f: 137 s for three paths). Tables, at-bat check, read-through: a few minutes together.
`chaseup.js` (both parts) and `b4grid.js`: a few minutes each. `threeball.js`: a minute or two. Whole job: well under an
hour of compute. **If any one step runs past one hour of compute, stop and PARK.**

## Output

Return to the loop manager: the commit hashes (pass rules, scripts, outputs); START and SCRIPTS; the last line of both
engine test runs; every pass-rule check line (`ok`/`FAIL`); `three_columns.md` in full; the read-through rows that
differ between versions; the "Decided by the loop" list (the planner's and yours); anything for Drew; then the planned
park:

**"PARK: the filter question for Drew"** — the question exactly as in report section 2, options (a), (b), (c), what
each changes in the calls (the numbers), the evidence with file and line, and a recommendation, marked "the builder's
own; it changes nothing". Say that everything is committed and pushed and no tracked file is left edited.

If you parked early instead, return only that PARK message (question, options, what each changes in the calls,
evidence with file and line, your recommendation marked as your own), and say which files are modified and
uncommitted and which commits are local and not pushed.

## Changes after the check (planner's fix round, Dec 8)

1. "Finishes fastball-then-changeup" now counts every call whose own close entry lists `s3_base` in `finishes`
   (`app/engine_v14.js:847`), reported as open (setup 3 unused, `:1169`), used ("(he's seen this one)") and all, side by
   side; `fin3` returns `'open'`, `'used'` or `''`; section G, table 6, report section 3, pass rule 10's line and
   "Decided by the loop" item 6 follow.
2. Pass rule 7 names SCRIPTS as the last pushed commit of this job's scripts; a fix to them is pushed and step 3 (and 4
   or 5 where touched) re-run, so every header names the same commit.
3. Step 7's push check reads `v14/job10f/threeball.js` only; job 10f's fix-round commits touching other files are pulled.
4. Smaller: `readthrough.js` line numbers (`:152`, `:155-156`); one `git status --porcelain v14/job10e v14/job10e2/*.js`
   check before steps 3, 4 and 5; C1's option (b) at `DECISIONS_NEEDED.md:119` and ruling B1 as the reason starting
   spots stay in (c); the reason line's "too close to call" list in (c); only `s3_base` can appear; "same pitcher and
   variant" for the previous pitch; new scripts parse their own arguments; `games.js`'s placeholder becomes nine
   `null`s; step 2's incoming check adds `v14/job9c/`, `v14/job10f/threeball.js`, `v14/job10g/compare.js`; a marked
   recommendation is required in the park; self-check 6 will print FAIL (expected, not a park); the report states the
   reading of "on the same games".
