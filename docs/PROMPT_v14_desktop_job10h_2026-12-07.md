# Prompt: V1.4 job 10h, hitter grades: Eye is signed and pinned (no engine or bundle change in the settled part)

Run in Claude Code on the desktop, in a **fresh** session. Paste everything below the line.

---

**Branch:** `feat/v14-partner`. Worktree: `C:/dev/pc-v14`. `git pull` first. The job was planned at `ef3c317a`; every
`file:line` below is from that commit. The loop manager commits this file before you start, and another job (late on
the fastball) may land before you: run `git rev-parse HEAD`, call that commit START, and give it in the report's first
lines. If a line number has moved, find the code by its function name. Set `PITCHIQ_DATA=C:\dev\pitchiq-data-final` in
every shell. Run every command from `C:/dev/pc-v14` (Git Bash syntax).

You know nothing about this project yet. Read these first, in this order:
1. `v14/loop/RULINGS.md` (Drew's rulings; Drew owns the project; never contradict or extend them).
2. `v14/loop/HARD_LIMITS.md` (limits for every job, and when to park).
3. `docs/SPEC_v14_output_contract.md` (the contract, revision 16): section 2.1 (lines 41-82), **2.1a (lines 83-95)**,
   3.2 steps 1-2 (lines 130-140), 3.4 (lines 194-205), section 5 `groups` (lines 377-378).
4. `app/engine_v14.js` lines 216-227 (`check_grades5`), 347-378 (`slot_group`, `moved`, `hitter_groups`), 449-482
   (`rescale`, `pitch_chances`), 532-565 (`worth`, the value tables), 1262-1289 (`explain`). **Not** `app/engine.js`: that is V1.3; this
   job never touches or reads it, it is only hashed.
5. `v14/bundle/build.py` lines 472-510 (`task_b4b`, the batting groups) and 113-131 (`_spread`, read it only so you
   know what it is: it is the **pitcher** grade function and this job does not run it).
6. `app/engine_v14_test.js` lines 44-200 (helpers and the generator), 491-515 (test 8), 878-931 (test 18).
7. `v14/job10e/readthrough.js`, `v14/job10e/cases10e.js`, `v14/job10e/lib.js`, `v14/READTHROUGH_job10e.md`,
   `v14/loop/OPEN_MINORS.md` item 2.

## Why

Drew's words for this job (queue item F):

> Hitter grades. Drew signed (Dec 7, 14:05): Eye is used, and moves a hitter's ball and hit-by-pitch chances the way
> Contact moves his whiff chances. The pairing is contract 2.1a as written. MLB and college define what a grade means;
> the measured HS spread between hitters sets its size. If the job needs any other choice, park it.

and his ruling (`v14/loop/RULINGS.md:16`): "Hitter grades: MLB and college define what a grade means; the measured HS
spread sets its size. Eye is used."

### How hitter grades work today (the planner checked the code; this is what you build on)

All three hitter grades are **already in the engine, the bundle and the tests**. Nothing has to be built for Eye to
act.

- **The bundle** (`v14/bundle/build.py:472-510`, stage one, task B4b). Every HS 2022-23 pitch whose plate appearance
  has a lineup spot is put in a batting group: spots 1-2 `top`, 3-5 `heart`, 6 and later `bottom`. For each group and
  each of the six outcomes (ball, hbp, called, whiff, foul, inplay) the build stores **O / E**: how often the outcome
  happened to that group, divided by what the base table expected for those same pitches in their counts
  (`build.py:489-495`). That is `groups.ratio`: three rows of six numbers, plus `any` = all 1. It is per pitch, every
  pitch counts, and the measure for Eye is the plain `ball` outcome. Then six names are stored (`build.py:506-509`):
  `contact_high` / `contact_low` = the group with the lowest / highest whiff ratio; `eye_high` / `eye_low` = the group
  with the highest / lowest **ball** ratio; `power_high` / `power_low` by extra-base hits. Today the bundle says
  contact top / bottom, eye top / bottom, power heart / bottom.
- **The engine.** `check_grades5` (`app/engine_v14.js:216-227`) reads `hitter.opp_grades.contact / power / eye`, each
  1-5 or blank. `moved` (`:356-360`): grade 4 or 5 gives the "high" group, 1 or 2 the "low" group, 3 or blank keeps
  his lineup group. `hitter_groups` (`:362-378`) does that for all three grades. `pitch_chances` (`:462-463`) then
  builds the hitter's starting ratios `q`: **ball and hbp from his eye group's row, called, whiff, foul and in-play
  from his contact group's row.** `:464-468`: his logged record pulls `q` toward his own rates, the six base chances
  are multiplied by the pitcher's and the hitter's ratios, and `rescale` (`:449-452`) divides by the sum so the six
  stay valid. Power only picks which `Dinplay` table values his ball in play (`:563`).
- **So "the way Contact moves his whiff chances" is this:** a grade does not have a slope. It puts the hitter in a
  measured HS batting group and he gets that group's measured ratios. Eye does exactly the same for ball and
  hit-by-pitch. That is contract 2.1a as written (lines 85-93), and it has been in the engine since job 3.
- **Size.** The contract says it (line 92-93): "This borrows the measured size of lineup spots for a coach's grade,
  because HS data has no grades." The size of Eye today is the measured HS gap between batting groups.
- **The tests.** Test 18 (`app/engine_v14_test.js:894-902`) already checks that Eye 4-5 / 1-2 pick `eye_high` /
  `eye_low`, that 3 or blank keeps the lineup group, and that ball and hbp come from the eye group. Test 8's fixtures
  carry Eye grades (`v14/bundle/fixtures_job3.py:57-62`, `:118`).
- **The on-deck hitter:** only his Power grade is read (`:373-376`). His Eye is never read. As written (contract
  line 94).
- **Hard rules and the walk option:** the hard rules read only the count (`:26-27`, `:958-959`). The walk option
  compares values (`:1015-1047`); Eye reaches it only through the chances. Its "weaker hitter" reason reads the
  Power group (`:1028`). Eye has no special case anywhere.
- **No double counting:** Eye **replaces** his lineup group's ball and hbp ratios with the eye group's; it is not
  multiplied on top (`:462-463`).

### What is left for this job, then

What is wrong with what we have today, one line each:
- The contract still says the pairing is "proposed; Drew signs it" and "Drew decides whether Eye is used at all"
  (lines 83, 89). Drew has now signed.
- No test says in plain terms that Eye moves **only** ball and hit-by-pitch (and the other four only through the
  rescale), that Eye 3 is the same as blank in a whole call, or that the size is the bundle's own number.
- No read-through row has an Eye grade, so Drew has never seen what Eye does to a call.
- Nobody has counted how often Eye changes a call.

### Two open questions sit outside this prompt: [F1] and [F2]

The planner found that two parts of Drew's words are **not** settled by the code or the contract. They are parked
with the loop manager. **You do not settle them and you do not build for them.**

- **[F1]** "The measured HS spread **between hitters** sets its size." Today's size is the gap between **batting
  groups**, not a spread between single hitters. A between-hitter spread would be a new mechanism (new bundle fields,
  an engine change, a stage-one rebuild) and would not be "2.1a as written". This prompt is written for 2.1a as
  written. Marked [F1] below where it would sit.
- **[F2]** "MLB and college define what a grade means." Nothing in the V1.4 engine, bundle or docs turns MLB or
  college hitter data into a number or a definition for a 1-5 hitter grade. This prompt adds none. Marked [F2] below.

If, while working, you come to think the job cannot be done without settling [F1] or [F2], stop and PARK.

## What we don't want

- **No engine change, no bundle change, no build.** `app/engine_v14.js`, `app/engine_v14_bundle.json`,
  `app/engine_v14_bench.html`, `app/fixtures/engine_v14_chances.json`, `app/engine.js` and everything under
  `v14/bundle/` are byte for byte the same before and after. `python -m v14.bundle.build` and
  `python -m v14.bundle.setups` are **not** run. [F1] If Drew later rules for a between-hitter spread, that is another
  job: it would change stage one (`build.py`), so `BASE_HASH` in `v14/bundle/setups.py:28` would change, the app
  bundle would be unloadable between the two build stages (stage one's copy has no `setups`, `profiles` or `doors`;
  test 26), and the test 8 fixtures would have to be rebuilt. None of that is in this job.
- **No new tuning number, cap, floor, threshold or rule.** No new wording in the reason line (it does not mention
  hitter grades today and stays that way).
- **No existing test is edited.** Tests are only added, after the last one. Nothing above the line
  `const cnt = (s) =>` in `app/engine_v14_test.js` changes (`v14/job10e/lib.js:62-67` reads that part of the file).
- **Do not run and do not `require` `v14/job10e/readthrough.js`.** It writes `v14/READTHROUGH_job10e.md` whenever it
  is loaded (`readthrough.js:148`). You write your own script that `require`s only `v14/job10e/lib.js` and
  `v14/job10e/cases10e.js` (those write nothing). `v14/READTHROUGH_job10e.md` and everything under
  `v14/job10e/pre10d_prerefit/` are hashed before and after and must be the same.
- **No HS data is read at all in this job.** (The limit stands anyway: HS 2022 and 2023 only, nothing after 2023, no
  snapshot or archive file.)
- **No grade from you.** Only Drew grades read-through rows. Every row and every remark is marked "proposed".
- **No ruling from you.** No number is called good, bad, big or small.
- Nothing touches `main`, tags, production or Supabase. No `git add -A`. The folder `v14/loop/` belongs to the loop
  manager: do not add, edit or commit it. No force-push. No player id, pitcher id or game id in any file in git.

## Pass rules (written here first; you commit them alone in step 1, before any number they judge is read)

Copy this block, word for word, into `v14/job10h/PASS_RULES.md`:

```
# Job 10h pass rules (committed before any number they judge was read by the builder)

R1. Direction of balls. In the bundle, eye_high and eye_low are two different groups and
    groups.ratio[eye_high][ball] > groups.ratio[eye_low][ball]. If not: PARK.
R2. Hit-by-pitch. Is groups.ratio[eye_high][hbp] >= groups.ratio[eye_low][hbp]? Contract 2.1a names the eye groups
    by balls only, so "no" does not fail the job. But then Eye 4-5 raises his ball chance and lowers his
    hit-by-pitch chance, and Drew has to see that: the job is finished and then returned as a PARK with that question.
R3. Tests. All existing tests pass with no existing test edited. Tests 19 and 20 pass. The new tests pass with
    app/engine_v14.js and app/engine_v14_bundle.json byte for byte unchanged. If a new test fails, the engine does
    not do what contract 2.1a says: PARK. The engine is never changed to make a test pass, and a test is never
    changed to fit the engine.
R4. The new tests bite. With the one line `eye: moved(lineup, hg.eye, G.eye_high, G.eye_low),` replaced by
    `eye: lineup,` in a copy of the engine outside the repo, new tests 40 and 41 fail. If they pass: the tests are
    wrong; fix the tests (not the engine) and say so.
R5. Blank Eye. On 20,000 generated situations with the hitter's Eye blank, the engine at the end of the job gives
    the same result, to the last character, as the engine and bundle at START. 0 differences. Else PARK.
R6. Read-through rows. The 42 rows built for the new read-through, with Eye as in job 10e (blank), have the same
    at-bat log, call, spot, spot source, draw pool name and label as v14/job10e/pre10d_prerefit/readthrough.json.
    Else PARK.
R7. Protected files have the same sha256 before and after.

Not judged, only shown: how often Eye changes a call, and by how much it moves a chance.
The planner saw the three groups' ball ratios as job 2 printed them (v14/REPORT_job2.md:473-475, a committed
report). The builder had not read the bundle's group ratios when this file was committed.
```

## Park conditions

Stop and return **"PARK: <the question in one plain sentence>"** when:
- the job needs a choice that Drew's words above, `RULINGS.md`, contract 2.1a as written and the existing code do not
  settle (this includes [F1] and [F2]), or two rulings conflict;
- the guard fails, or `node app/engine_v14_test.js` does not end with `ALL TESTS PASSED` before you change anything;
- R1, R3, R5, R6 or R7 fails (R2 "no": finish first, then PARK);
- test 19 (coach checks) or test 20 (the walk option) fails at any point: find the cause, report it, never force it;
- a result goes against one of Drew's ideas (show him; never settle it quietly);
- you find that a step cannot be done without changing the engine, the bundle or an existing test;
- any one step would take more than one hour of compute.

A park message has: the question in one plain sentence, the options, what each option would change in the calls, the
evidence with file and line, and your recommendation marked as your own. Say which files are modified and
uncommitted. Never guess a ruling to keep moving.

## Where things go

- Code: `v14/job10h/` (new folder). Small outputs, in git: `v14/job10h/out/`.
- Outside git: `$PITCHIQ_DATA/fits/v14/job10h/` (the copy of the engine and bundle at START; the copy for R4).
- The read-through: `v14/READTHROUGH_job10h.md`. The report: `v14/REPORT_job10h.md`.

## Steps, in order

### 0. Guard, tests, hashes before, backup

```
export PITCHIQ_DATA='C:\dev\pitchiq-data-final'
git pull && git rev-parse HEAD                       # START
mkdir -p v14/job10h/out "$PITCHIQ_DATA/fits/v14/job10h/old"
python tests_guard_2026.py                           # paste the whole output; must end "0 failures"
node app/engine_v14_test.js | tail -n 3              # must end ALL TESTS PASSED (about 2 minutes)
sha256sum app/engine_v14.js app/engine_v14_bundle.json app/engine_v14_bench.html app/fixtures/engine_v14_chances.json \
  app/engine.js v14/READTHROUGH_job10e.md v14/job10e/pre10d_prerefit/* v14/bundle/*.py \
  | tee v14/job10h/out/hashes_before.txt
sha256sum app/engine_v14_test.js docs/SPEC_v14_output_contract.md      # these two change on purpose; note them
cp app/engine_v14.js app/engine_v14_bundle.json "$PITCHIQ_DATA/fits/v14/job10h/old/"
node -e "const E=require('./app/engine_v14.js');console.log(E.CODE_VERSION)"
```

At planning time (first 12 characters): engine `f36b650d03bf`, bundle file `92fb9263d540`, test file `3f404d4d4e11`,
contract `83461200dd9c`, `READTHROUGH_job10e.md` `bc8f9c76d5ba`, `pre10d_prerefit/readthrough.json` `5df1961b7e88`;
code version `engine_v14 job9c (contract rev 16)`; the bundle's own hash starts `bf8e56d92e10`; the last test is 38.
If yours differ, something landed after planning: go on, say so in the first line of the report, and name what you
ran on. If the engine's lines 362-378 or 454-482 are no longer as described under "How hitter grades work today",
stop and PARK.

### 1. Commit the pass rules alone

Write `v14/job10h/PASS_RULES.md` (the block above, unchanged). Do not open the bundle's `groups.ratio` before this
commit.

```
git add v14/job10h/PASS_RULES.md
git -c user.name=Claude -c user.email=noreply@anthropic.com commit -m "V1.4 job 10h: pass rules, written before any number they judge is read"
git push origin feat/v14-partner
```

Paste the commit id. The file is never changed afterwards.

### 2. The checks script: `v14/job10h/check.js`

`node v14/job10h/check.js --old "$PITCHIQ_DATA/fits/v14/job10h/old" | tee v14/job10h/out/check.txt`

- **R1 and R2.** Load the app bundle with the engine's own `load_bundle`. Print the six group names, the `ball` and
  `hbp` ratios of the three groups, and `R1: PASS / FAIL`, `R2: yes / no`.
- **R5.** Load the old engine and old bundle from `--old`, and the working engine and bundle from `app/`, each the way
  `v14/job10e/lib.js:47-60` loads an engine (source text, `new Function`, its own `load_bundle`), with no edits. Take
  the generator from `lib.GEN`. `const r = lib.GEN.rngFrom(20261207)`; draw 20,000 situations with
  `randomSituation(r)`; skip the ones test 38 skips (`app/engine_v14_test.js:1696-1700`: game over; a coach chase
  spot at 2-0, 3-0 or 3-1 without pitch-around in force); set `s.hitter.opp_grades.eye = null`; call both engines
  with the same situation (a fresh copy for each), seed and coach; compare `JSON.stringify` of the two results. Print
  how many were compared and how many differ. (Here the two engine files are the same file, so this must be 0. The
  check is written so it can be run again unchanged if a later ruling changes the engine.)
- Also print `cmp` of the old and the working bundle file and of the old and the working engine file (`identical`).

If R1 fails: PARK now.

### 3. The tests: add to `app/engine_v14_test.js`

Add one header comment line for job 10h, and the tests below, **after the last test in the file and before the final
`console.log(failures === 0 ...` line**. Number them from the last test plus one (39, 40, 41 if the last test is
still 38; if another job added tests, continue after them and say so). Use the file's own helpers (`sit`,
`baseSituation`, `pool`, `clone`, `assert`, `report`, `E.explain`, `maxDiff`). **No existing test changes** (list of
existing-test changes for the report: none).

These tests are expected to pass on the unchanged engine, because the engine already does this. That is why R4
exists.

- **39, Eye 3 or blank changes nothing.** For the first 500 situations of `pool()`: make three copies with the
  hitter's `opp_grades.eye` set to `null`, to `3`, and with the `eye` key deleted. `E.call_v14` with the same seed
  and coach gives the same `JSON.stringify` for all three. Then, for the same 500 that have an on-deck hitter: his
  `opp_grades.eye` set to `null`, `1`, `3`, `5` gives four identical results (the on-deck hitter's Eye is never
  read; contract line 94).
- **40, Eye 4-5 and 1-2 move only the ball and hit-by-pitch start, to the eye group's numbers.** For every lineup
  spot in `[null, 1, 4, 8]`, every Contact in `[null, 1, 5]`, each of the 12 counts and each of the three pitches of
  `baseSituation()`, with intent `strike`: `x0 = E.explain(...)` with Eye blank, and `x` with Eye `v` for `v` in
  `1, 2, 4, 5`. With `g = B.groups.eye_high` for 4-5 and `B.groups.eye_low` for 1-2, assert:
  - `x.groups.eye === g`; `x.groups.lineup`, `.contact`, `.value`, `.on_deck` equal `x0`'s;
  - `x.rho_h[0] === B.groups.ratio[g][0]` and `x.rho_h[1] === B.groups.ratio[g][1]`; `x.rho_h[2..5]` are exactly
    `x0.rho_h[2..5]`;
  - the six stay valid: every `x.chances_pulled[o] > 0` and their sum is 1 within 1e-12;
  - no other outcome moves except through the rescale: the four numbers `x.chances_pulled[o] / x0.chances_pulled[o]`
    for `o = 2..5` are equal to each other within 1e-12;
  - the worth of each outcome is untouched: `JSON.stringify(x.after) === JSON.stringify(x0.after)` and
    `x.win_chance_now === x0.win_chance_now` (Eye changes chances, never what an outcome is worth);
  - Eye 4 and Eye 5 give the same `JSON.stringify(E.explain(...))`; so do Eye 1 and Eye 2;
  - direction, as 2.1a says ("4-5: the group that takes the most balls; 1-2: the fewest"):
    `B.groups.eye_high !== B.groups.eye_low`, `B.groups.ratio[eye_high][0] > B.groups.ratio[eye_low][0]`, and in every
    case `rho_h[0]` and `chances_pulled[0]` (the ball chance) with Eye 5 >= with Eye blank >= with Eye 1.
    Hit-by-pitch has no direction in 2.1a: it is checked only as equal to the eye group's number (second bullet).
  Then one case with a hitter record: lineup spot 4, Eye 5, `s.hitter.history = { by_kind: {}, all: { n: 60,
  O: [30, 1, 8, 6, 9, 6], E: [24, 0.5, 10, 7, 10, 8.5] }, bundle_hash: B.hash }`: for each outcome
  `x.rho_h[o]` equals `q[o] + (60 / (60 + B.k[o])) * (O[o] / E[o] - q[o])` within 1e-12, where `q` is ball and hbp
  from `eye_high`'s row and the other four from `heart`'s row (contract 3.2 step 2).
- **41, the size of Eye is the bundle's number (hand-worked).** `baseSituation()` (no pitcher grades, no history,
  empty game log), lineup spot 4 (`heart`), each of the 12 counts, each of the three pitches, intent `strike`, Eye
  in `[null, 1, 5]`: with `eg` = `heart`, `eye_low`, `eye_high`, the test works out by hand
  `expected = rescale(A[o] * q[o])`, `A = B.base[count][HS kind]`, `q = [ratio[eg][0], ratio[eg][1],
  ratio.heart[2], ratio.heart[3], ratio.heart[4], ratio.heart[5]]`, and asserts
  `maxDiff(x.chances_pre_intent, expected) <= 1e-12`. Add a `report(...)` line for one case (1-1, Fastball): the ball
  and the hit-by-pitch chance with Eye blank, Eye 1 and Eye 5, in percent with two decimals.

Run `node app/engine_v14_test.js > v14/job10h/out/tests.txt; tail -n 12 v14/job10h/out/tests.txt` and paste the lines
of tests 18, 19, 20, the new tests and the last line. Must end `ALL TESTS PASSED`.

**R4, the tests bite.** Outside the repo:

```
D="$PITCHIQ_DATA/fits/v14/job10h/bite"; rm -rf "$D"; mkdir -p "$D/app/fixtures"
cp app/engine_v14_test.js app/engine_v14_bundle.json app/engine_v14_bench.html "$D/app/"
cp app/fixtures/engine_v14_chances.json "$D/app/fixtures/"
node -e "const fs=require('fs');const a='eye: moved(lineup, hg.eye, G.eye_high, G.eye_low),';let t=fs.readFileSync('app/engine_v14.js','utf8');if(t.split(a).length!==2)throw new Error('line not found exactly once');fs.writeFileSync(process.argv[1]+'/app/engine_v14.js',t.replace(a,'eye: lineup,'))" "$D"
node "$D/app/engine_v14_test.js" | grep -E "^(ok|FAIL) +(8|18|39|40|41) " | tee v14/job10h/out/bite.txt
```

(Use your own test numbers if they are not 39-41.) Tests 40 and 41 must say FAIL there (18 and 8 will too; other
tests in that copy may fail because the copy has no repo around it: ignore them). Nothing in the repo is edited for
this.

### 4. How often Eye changes a call: `v14/job10h/calls.js` (shown, not judged)

`node v14/job10h/calls.js` writes `v14/job10h/out/calls.json` and `v14/job10h/out/calls.md`.

- Engine and bundle from `app/`, loaded with `lib.loadEngine('app/engine_v14.js', 'app/engine_v14_bundle.json',
  'on')`. `const r = lib.GEN.rngFrom(20261208)`; 20,000 draws of `randomSituation(r)`, with test 38's two skips.
  Everything stays as drawn (lineup spot, Contact, Power, coach, log, seed) except the hitter's Eye, which is set to
  blank, to 1 and to 5: three calls per situation, same seed.
- **Table 1**, one line per lineup group of the hitter (`top`, `heart`, `bottom`, `any`) and one for all: the number
  of situations; then for Eye 5 against blank, and Eye 1 against blank, the share of situations where (a) the drawn
  call's pitch or intent differs, (b) only its spot differs, (c) the best legal call differs (highest value; lowest
  when `why.game.decided`), (d) the close list differs (the calls in `draw.close`, pitch and intent, in order),
  (e) `draw.among` differs, (f) the label `why.setup.line` differs.
- **Table 2**, same lines: the mean ball chance and the mean hit-by-pitch chance of the blank-Eye call
  (`E.explain(s, B, call.pitch, call.intent).chances[0]` and `[1]`) with Eye blank, 1 and 5, in percent with two
  decimals.
- **Table 3:** table 1's column (a) by count (12 lines).
- Under the tables, three plain facts, worked out from the bundle's names (no judging): which lineup groups Eye 4-5
  cannot move (the hitters already in `eye_high`) and which Eye 1-2 cannot move (already in `eye_low`); that 4 and 5
  act the same, and 1 and 2; that the count's worth (`runs.D`) is keyed by the lineup group, so Eye moves this
  pitch's chances only (`app/engine_v14.js:542-543`).
- **Same seed, same result:** run it twice; `sha256sum v14/job10h/out/calls.json` is the same both times. Paste both.
- This is 60,000 engine calls: about a minute on one core. It runs in one process, so serial and parallel are the
  same thing here. If it takes more than five minutes, split the 20,000 into 22 fixed slices (cores minus 2 on the
  24-core machine), one Node process per slice with at most 2 GB each (`--max-old-space-size=2048`), each slice
  drawing from the same pre-drawn list, and show that the joined result has the same sha256 as the one-process run.

### 5. The read-through: `v14/job10h/readthrough.js` -> `v14/READTHROUGH_job10h.md`

Your own script. It `require`s `../job10e/lib.js` and `../job10e/cases10e.js` only.

- `const on = lib.loadEngine('app/engine_v14.js', 'app/engine_v14_bundle.json', 'on'); const rows = build(on);`
  gives the same 42 rows, with the same at-bat logs, as job 10e (seed `SEED` from `cases10e.js`).
- **R6:** for each row, call the engine as `v14/job10e/readthrough.js:31` does and compare `at_bat`, `call`, `spot`,
  `spot_source`, `among` and `label` with the same row of `v14/job10e/pre10d_prerefit/readthrough.json` (field
  meanings: `readthrough.js:90-96`). Print `R6: 42 of 42 rows the same` or the rows that differ; if any differs,
  PARK. Because the engine and bundle are unchanged, **no row of `v14/READTHROUGH_job10e.md` changes**; the page says
  so in its first lines, with this output.
- **The added rows.** No existing row carries an Eye grade (`v14/job9/cases.js:18`; rows 19 and 20 carry Power 5 and
  Contact 5 only). So each of the 42 rows is shown twice more, **built from the existing row by changing only the
  hitter's Eye grade**: once with Eye 5 and once with Eye 1. Take a deep copy of the row's finished situation (same
  at-bat log, made with Eye blank, same seed, same coach) and set `hitter.opp_grades.eye`; nothing else. Do not make
  a new at-bat log for the Eye rows.
- **The page.** Title "V1.4 job 10h: read-through for Drew, Eye grade". First lines: every row and remark is
  proposed, Drew grades; engine code version, bundle hash (12 characters), seed; the R6 line; how the Eye rows were
  built (the sentence above).
  - Then **"Rows that change with Eye"**: a table, one line per row and Eye value where the call (pitch), the intent,
    the spot, the label, the close list (calls in `draw.close`, in order) or the pool name `draw.among` differs from
    the same row with Eye blank: row number, title, Eye value, what differs, blank-Eye and Eye side by side (call
    with intent and spot; label; close list with each call's draw chance inside its pool, as
    `readthrough.js:37-40` prints it). If no row changes, the page says "None: Eye 1 and Eye 5 change no call,
    intent, spot, label or close list in the 42 rows."
  - Then all 42 rows, short: number, title, words; lineup spot and lineup group; the eye group with Eye 5 and with
    Eye 1 (`why.game.hitter_group.eye`); the blank-Eye call; the ball and hit-by-pitch chance of that call with Eye
    blank / 1 / 5 (`E.explain(...).chances[0]`, `[1]`, percent with two decimals); the call with Eye 5 and with Eye 1
    ("same" when pitch, intent and spot are the same); the reason line when it differs.
  - Any remark of yours is headed "proposed remark". No row is called right or wrong.
- Also write `v14/job10h/out/readthrough.json` (the same facts as data).
- After it: `sha256sum v14/READTHROUGH_job10e.md v14/job10e/pre10d_prerefit/readthrough.json` must match step 0.

### 6. The contract and the two other docs (text only)

`docs/SPEC_v14_output_contract.md`. **No new revision number**: no input, formula or output changes, the engine file
is unchanged and its code version string keeps naming revision 16. (Job 10d, parked, has been promised "revision 17";
this job does not take it. Job 10f made the same choice for a text-only change, `PROMPT_v14_desktop_job10f`
lines 482-486.)
- Line 83, the heading: `### 2.1a Batting groups (pairing signed by Drew, Dec 7, 2026, 14:05)`.
- Lines 88-89, the Eye bullet: replace `*Drew decides whether Eye is used at all;*` with
  `**Eye is used (Drew, Dec 7): it moves his ball and hit-by-pitch chances the way Contact moves the other four, by
  the batting group it puts him in;**`.
- After line 93 add one bullet, with Drew's ruling word for word and what the engine does today, and no reading of
  your own: `- **Drew's ruling (Dec 7):** "Hitter grades: MLB and college define what a grade means; the measured HS
  spread sets its size. Eye is used." Today the size of every hitter grade is the measured HS gap between batting
  groups (bundle groups.ratio). No number in the engine or the bundle comes from MLB or college hitter data, and
  the engine has no between-hitter spread; how the ruling's first half becomes numbers has not been ruled.` [F1] [F2]
- Change log, new first entry: `- **Dec 7 (Drew, 14:05; job 10h; no revision change, because no input, formula or
  output changed):** the grade-to-group pairing of 2.1a is signed as written and Eye is used. The engine has done
  this since job 3; tests <your numbers> pin it.`

`docs/SPEC_v14_frozen_standard_2026-12-02.md` lines 37-39: replace `(*proposed*, Drew signs: contact 4–5 or 1–2
moves his whiff and contact chances to the best or worst group; eye moves his ball chances the same way, if Drew wants
eye used; power moves what his ball in play is worth)` with `(signed by Drew, Dec 7: contact 4–5 or 1–2 moves his
whiff and contact chances to the best or worst group; eye moves his ball and hit-by-pitch chances the same way; power
moves what his ball in play is worth)`. Nothing else in the spec.

`docs/PLAN_v14_partner_engine_2026-12-02.md`, under "What Drew still owes", the bullet that starts "Sign the
grade-to-group pairing": put `**Signed Dec 7, 14:05: the pairing as written; Eye is used.**` in front of it. Do not
touch the plan's change log (the loop manager writes it).

### 7. Hashes after, tests again

```
python tests_guard_2026.py
node app/engine_v14_test.js | tail -n 3
sha256sum app/engine_v14.js app/engine_v14_bundle.json app/engine_v14_bench.html app/fixtures/engine_v14_chances.json \
  app/engine.js v14/READTHROUGH_job10e.md v14/job10e/pre10d_prerefit/* v14/bundle/*.py \
  | tee v14/job10h/out/hashes_after.txt
diff v14/job10h/out/hashes_before.txt v14/job10h/out/hashes_after.txt && echo SAME
git status --short
git diff --stat
```

`SAME` must print (R7). `git status` must show only: `app/engine_v14_test.js`, the three docs, `v14/job10h/`,
`v14/READTHROUGH_job10h.md`, `v14/REPORT_job10h.md`. The bundle is not rebuilt, so the "field by field" comparison of
the old and the new bundle is the `cmp ... identical` line of step 2: paste it.

### 8. Report, commit, push

```
git add app/engine_v14_test.js docs/SPEC_v14_output_contract.md docs/SPEC_v14_frozen_standard_2026-12-02.md \
  docs/PLAN_v14_partner_engine_2026-12-02.md v14/job10h v14/READTHROUGH_job10h.md v14/REPORT_job10h.md
git -c user.name=Claude -c user.email=noreply@anthropic.com commit -m "V1.4 job 10h: hitter grades - 2.1a signed, Eye is used (already in the engine; no engine or bundle change); tests pin Eye; read-through with Eye rows; how often Eye changes a call"
git push origin feat/v14-partner
```

Named paths only. No force-push. If the push is refused because the branch moved: `git pull --rebase`, run the engine
tests again, push again.

## Run time

Guard: seconds. Engine tests: about 2 minutes, three runs plus one in the outside copy. `check.js`, `calls.js`,
`readthrough.js`: about a minute each. Total: under 20 minutes. If any single step runs past one hour, stop and PARK.

## The report: `v14/REPORT_job10h.md`

Plain words. Short. Answer first. Nothing is called done, checked or verified unless its command ran in this session
and its output is pasted. No number is called good or bad.

**First lines:** START commit; engine code version and file hash, bundle hash (12 characters); "No engine or bundle
change: Eye was already in the engine as contract 2.1a describes it. This job signs the text, pins it with tests and
shows what Eye does."

1. **The answer**, at most ten lines: R1 to R7, each PASS / FAIL (R2 yes / no) with the number; how many of the 42
   read-through rows change with Eye 5 and with Eye 1, by row number; from `calls.md`, the share of calls whose pitch
   or intent changes with Eye 5 and with Eye 1; the ball and hit-by-pitch chance with Eye blank / 1 / 5 from test
   41's report line.
2. **How Eye works**, five lines, with file and line (from "How hitter grades work today" above, checked by you).
3. **What changed:** the tests added (numbers, one line each); existing tests changed: none; the three text edits.
4. **Tables** 1 to 3 from `calls.md`, and the "Rows that change with Eye" table.
5. **Proof:** the guard output (both runs); the test lines (18, 19, 20, the new ones, the last line); `check.txt`;
   `bite.txt`; the two `calls.json` hashes; the R6 line; `SAME`; `git diff --stat`.
6. **Anything not done exactly as written, and readings taken.**
7. **For Drew to look at**, as plain facts, no judging: the three facts under the tables of step 4; the R2 answer;
   and, if it is so, "Eye 1 and Eye 5 changed no read-through row" or "changed x of 20,000 calls". Put next to them
   Drew's words "Eye is used" and "the measured HS spread between hitters sets its size". Do not say whether the
   numbers go against them. Do not settle [F1] or [F2]; say only that they are parked with the loop manager.

## Output

Return to the loop manager: both commit ids (pass rules; the job); the last line of the engine test run; `SAME`; the
ten answer lines; the list of read-through rows that change. If R2 is "no", end with **"PARK: Eye 4-5 raises his ball
chance but lowers his hit-by-pitch chance, because the group that takes the most balls is hit by pitches less: should
hit-by-pitch follow the eye group as 2.1a is written, or stay with his lineup group?"**, with what each option changes
in the calls (from Table 2), the evidence, and your recommendation marked as your own. If you parked earlier for
another reason, return only that PARK message and say which files are modified and uncommitted.
