# Prompt: V1.4 job 10d, five engine fixes (contract revision 17), no bundle change

Run in Claude Code on the desktop, in a **fresh** session. Paste everything below the line.

---

**Branch:** `feat/v14-partner`. Worktree: `C:/dev/pc-v14`. `git pull` first; you should be at the commit that adds this
file or newer (the job was planned at `446b71f1`; every `file:line` below is from that commit). Set
`PITCHIQ_DATA=C:\dev\pitchiq-data-final` in every shell. Run every command from `C:/dev/pc-v14` (Git Bash syntax).

You know nothing about this project yet. Read these first, in this order:
1. `v14/loop/RULINGS.md` (Drew's rulings; Drew owns the project; never contradict or extend them).
2. `v14/loop/HARD_LIMITS.md` (limits for every job, and when to park).
3. `docs/SPEC_v14_output_contract.md` (the contract, revision 16): sections 2.1, 3.2 step 5, 3.4, 4.2, 4.3, 5, 6, 6.1a.
4. `app/engine_v14.js` lines 568-583 and 623-936 (value, setups), 988-997 (spot table), 1073-1102 (reason line),
   1105-1259 (`call_v14`). **Not** `app/engine.js`: that is V1.3 and is never touched.
5. `app/engine_v14_test.js`: the helpers (lines 92-188), tests 11, 22, 25a, 29, 30, 35, 36, 37, 38, and tests 19 and 20.
6. `v14/REPORT_job9c.md`, `v14/READTHROUGH_job9c.md`, `v14/job9c/readthrough.js`, `v14/job9/cases.js`. For the label
   sentences: `v14/REPORT_job9.md`, section "Label sentences for Drew".

## Why

Drew read job 9c's read-through and ruled (`v14/loop/RULINGS.md`):

> Missed pitch stays its own group, with a brake: it decides only while the hitter's latest swing at that pitch type was
> a miss.
> A call starts a setup only if its own aim fits. One label sentence.
> Cut: the starting weight, the location hint, the pro spot table.
> Setups stay a filter for now.

and described this job as: "engine fixes only, no bundle change: a call starts a setup only if the call's own aim fits
that setup; one label sentence, and only for what the call really does; the missed-pitch brake; the cuts (starting
weight, location hint, pro spot table); the 'finishs' typo. Contract revision 17."

What is wrong today, in one line each:
- Row 1 of the read-through: "Fastball, strike, no spot" carries the label "Good setup pitch: fastball in sets up the
  off-speed pitch away." The pitch is not aimed in, so it does not start that setup.
- Rows 38, 41, 42 carry two or three label sentences.
- The missed-pitch group keeps deciding after the hitter has since fouled off or hit that pitch.
- Three things are in the engine that Drew cut.
- The reason line says "this one finishs a setup."

## What we don't want

- No new rule, cap, floor or threshold. The fixes are exactly the five below. Nothing else in the engine changes.
- No bundle change. `app/engine_v14_bundle.json` and every bundle under `$PITCHIQ_DATA` stay byte for byte the same.
  The cut things stay **in the bundle**; the engine just stops reading them. Do not edit or run `v14/bundle/*`.
- `app/engine.js` (V1.3) is never touched. Nothing touches `main`, tags, production or Supabase.
- This job reads no HS data. Do not run any Python besides the guard. No 2024 check, no refit, no job 7 or job 8 script.
- No measured term changes: steps 1-5 of contract 3.2 (base, pulls, pieces 2 and 4, chase ratios, setup and profile
  ratios and their in-play change) give the same chances as before. Piece 4 itself (`x4`) is **not** braked.
- No test forced to pass. Existing tests change only where a fix requires it; each change is listed with its reason.
- No grade from you. Only Drew grades read-through rows; anything you write about a row is marked "proposed".
- No `git add -A`. The folder `v14/loop/` belongs to the loop manager: do not add, edit or commit it. No force-push.

## Judged numbers

**This job has no judged numbers.** Its pass rules are yes/no facts (tests pass, the bundle is unchanged, the label is
one sentence). The tilt and predictability tables in step 6 are re-run and **shown** to Drew; no rule here judges them
and you do not judge them either. So no separate pass-rule commit is needed: the rules below were written, in this
file, before anything was run.

## Park conditions

Stop and return **"PARK: <the question in one plain sentence>"** when:
- the job needs a choice `RULINGS.md` and this prompt do not settle, or two rulings conflict;
- a pass rule fails, or a result goes against one of Drew's ideas (show him; never settle it quietly);
- test 19 or test 20 fails (find the cause first, then park with it; never force it);
- the bundle file's hash changes, or you find a fix cannot be done without changing the bundle;
- any one step would take more than one hour of compute.

A park message has: the question, the options, what each option would change in the calls, the evidence with file and
line, and your recommendation marked as your own. Say which files are modified and uncommitted. Never guess a ruling to
keep moving.

## Open choices: check these before step 1

The planner found three choices that no ruling settled when this prompt was written. This prompt is written for the
planner's recommended option in each, and every place that depends on one is marked **[B1]**, **[B2]** or **[B3]**.
For each, look in `v14/loop/RULINGS.md` for a line from Drew that settles it.
- The line is there and picks the option this prompt is written for: go on.
- The line picks another option described here: follow the "if ruled otherwise" text at each mark.
- **The line is not there, or it picks something this prompt does not describe: return PARK now, before step 1.**

**[B1] Where does a call's "own aim" come from when the engine has not been told a spot?** Today the only reason an
uncoached fastball strike ever gets spot `up` or `in` is the setup start itself (contract 4.3 step 3, engine 903-927).
- *Option B (this prompt):* keep contract 4.3 step 3 as Drew ruled it in revision 16. The call's spot is worked out by
  the spot rule as it stands (coach, door, finishing spot, then the starting spot **only when his shapes point one
  way**). The call then starts a setup only if that spot fits. An untagged fastball strike gets no spot, so it starts
  none of setups 1, 2, 7.
- *Option A:* the aim comes only from what is fixed before setups are looked at: the intent, a coach spot, a door. The
  starting-spot step (4.3 step 3, `start_spot`) is removed. The engine never aims a pitch `up` or `in` in order to start
  a setup.

**[B2] Which sentence wins when a call does two things?** ("One label sentence.")
- *Option 2 (this prompt):* door, then finishes, then missed pitch, then starts.
- *Option 1:* finishes, missed pitch, starts, door.
- *Option 3:* finishes, starts, door, missed pitch (the old order of the joined line, first one present).

**[B3] Setup 1's strike finish says "low in the zone". What when the call's spot is not `down`?** (At 2-0, 3-0, 3-1
the engine gives no spot; a coach spot or a door can also put it elsewhere.)
- *Option b (this prompt):* then use job 9's original sentence, which names no height: "Finishes the setup: fastball
  up, now the off-speed pitch for a strike." (`v14/REPORT_job9.md`, label table.)
- *Option a:* keep "low in the zone" whatever the spot.
- *Option c:* show no finish sentence for that call (the next sentence in the [B2] order, if any).

## The five fixes, exactly

Words used below, each taken from the existing code or contract:
- **A call's own aim** = its `{ intent, spot }`, the same two things the app logs for an engine pitch (contract 2.1,
  lines 73-74: "The app writes the call's intent and spot for an engine pitch").
- **Area of an aim** = `areas_of(aim)` (engine 710-719; contract 3.2 step 5, lines 173-175): up = spot `up`, `up_in`,
  `up_away` or intent `chase_up`; in = spot `in`, `up_in`, `down_in`.
- **A swing** = a pitch whose result is `whiff`, `foul` or `inplay`. (`ball`, `hbp`, `called` are not swings. The
  repo's own definition: `v14/calib.py:414` and `:519`, swing = outcomes 3, 4, 5 in the order of contract section 0.)
- **Pitch type**, for the missed-pitch group = the HS kind (`HS_KIND`, engine 23; contract 3.1), as the group is
  defined today (contract 4.2 step 4, group 2; engine 425-426 and 1129).

### Fix 1. A call starts a setup only if its own aim fits

**Now.** `setup_starts` (engine 876-889) looks at the call's kind and intent only. A fastball with intent `strike`
starts setup 1 ("fastball up") and setup 2 ("fastball in") whatever its spot, including no spot (line 882-883), and
setup 7 ("fastball high in the zone") at two strikes (line 886). The spot is worked out later, after the pick
(engine 1149-1167).

**After.** Keep every condition `setup_starts` has today. Add one: the call's own aim must pass that setup's **own
area test**, the one `setup_applies` already uses on the pitch before (engine 800-802), with the area read from that
setup's base term in the bundle (`start_term`, engine 891; field `setup.area`):
- setup 1 (`area: "up"`): `areas_of(aim).up` is true;
- setup 2 (`area: "in"`): `areas_of(aim)['in']` is true;
- setup 7 (`area: "zone_up"`): the aim's spot is `up`, `up_in` or `up_away` (`ZONE_UP`, engine 630);
- setups 3, 4, 9 (`area: null` in the bundle): no aim test; they start exactly as today.
Read the area from the bundle term; do not write a second table of setup numbers and areas in the engine.

**The call's spot, for every close call [B1].** The pool is chosen before the pick, so each close call needs the spot
it would be given. Write one function (for example `call_spot`) and use it both for every close call when working out
`starts` and for the picked call's final spot, so the two can never disagree. It applies contract 4.3 in its present
order, minus the pro table (fix 4c):
1. `coach.spot` set: that spot (source `coach`).
2. a chase intent: the intent (source `pro data`, exactly as engine 1152 does today; this is not the pro spot table).
3. count 2-0, 3-0 or 3-1: no spot.
4. a door (engine 1155-1157): the door's spot (source `door`).
5. the finishing spot (engine 1158-1161): the call's lowest-`value_pulled` finishing term is setup 1 -> `down`,
   setup 2 -> `away` (source `setup`).
6. **[B1, option B]** the starting spot: `start_spot` (engine 903-927), unchanged, fed with the list of setups that
   `setup_starts` would give **without** the new aim test (source `setup`).
7. otherwise no spot (`spot: null`, `spot_source: null`).

Then `starts` = the setups that pass today's conditions **and** whose area fits the aim `{ intent, spot }` (a chase
intent's spot counts as no zone spot, as in a logged aim).

*[B1] if Drew ruled option A:* drop step 6 and delete `start_spot`; contract 4.3 step 3 is removed instead of kept.
Everything else in this fix is the same.

`explain(...).setup.starts` (engine 1283) uses the same function, so the tests can read it.

**What this does** (so you can check your work): with untagged pitches and no coach spot, a fastball strike starts
neither setup 1 nor setup 2, and at two strikes not setup 7 unless setup 7 is the only one it could start (then
`start_spot` line 924 gives `up`, as today). It still starts setup 3 when a valid changeup is there, because setup 3
has no area. A fastball `chase_up` still starts setup 1. A coach spot `up` starts 1 (and 7 at two strikes), `in` starts
2, `up_in` starts 1 and 2; `down_away` starts neither. A front-door sinker (spot `in`) starts setup 2.

### Fix 2. One label sentence, and only for what the call really does

**Now.** `why.setup.line` joins up to four sentences: finishes, starts, door, missed pitch (engine 1168-1179).

**After.** `why.setup.line` is `null` or **exactly one** of the fixed sentences (`FINISH_WORDS`, `START_WORDS`,
`DOOR_WORDS`, `MISSED_WORDS`, engine 633-655), with "(he's seen this one)" before the full stop exactly as today
(engine 1171-1174) when that sentence's setup is already used against him.

"Really does" = the engine's own test for that thing is true for the **picked** call:
- finishes: `why.setup.finishes` is not null (an applying base term that `finishes_by_b` passes; engine 789-792, 835);
- missed pitch: the missed-pitch group decided the draw (`draw.among === "missed"`, as today, engine 1176), with the
  brake of fix 3;
- starts: `why.setup.starts` is not null **after fix 1**;
- door: the door set the spot (`why.setup.door` is not null, as today).

**Which one [B2, option 2].** The first that is true, in this order: door, finishes, missed pitch, starts.
*If Drew ruled option 1:* finishes, missed pitch, starts, door. *Option 3:* finishes, starts, door, missed pitch.

**Setup 1's strike finish [B3, option b].** `s1_base_strike` uses today's sentence ("... for a strike, low in the
zone.") only when the picked call's spot is `down`. Otherwise it uses job 9's sentence: "Finishes the setup: fastball
up, now the off-speed pitch for a strike." *If Drew ruled option a:* no change to that sentence. *Option c:* no finish
sentence for that call; take the next true one in the [B2] order.

The fields `why.setup.finishes`, `starts`, `door`, `group`, `terms`, `used` keep their meaning: they still name
everything the call does. Only `line` becomes one sentence. No other sentence is reworded.

### Fix 3. The missed-pitch brake

**Now.** A close call is in the missed-pitch group when piece 4 applies: this hitter whiffed at a pitch of the call's
HS kind at any time earlier this game, from any pitcher (engine 425-426 `missed`, 1129 `c.missed`, 1136-1138).

**After.** A close call is in the group only while **this hitter's latest swing at that HS kind was a miss**: take the
`game_log` entries (it is in game order, contract 2.1 line 66) with this `hitter_id`, whose kind maps to the call's HS
kind, and whose result is `whiff`, `foul` or `inplay`; the call is in the group only if there is one and the **last**
one is a `whiff`. Any pitcher, any at-bat this game, the current one included, exactly as the group is defined today.
Pitches he took (`ball`, `called`, `hbp`) do not move the brake.
- When the brake is on, the call is simply not in group 2; the draw goes on to group 3 (starts), then group 4 (all), as
  contract 4.2 step 4 already orders them.
- `draw.close[].missed` = the call is in the group (brake included). The test helper `drawPool` (test file 163-172)
  and the reason-line words (engine 1093) then work unchanged.
- **Piece 4 is not changed.** `x4`, `pin.missed`, the whiff shift in `pitch_chances` (engine 472-479) and
  `why.pieces.missed_before` (engine 1228) stay as they are. Test 7 must pass untouched.

### Fix 4. The cuts

In each case the engine stops reading the thing. The bundle keeps its fields.

**4a. The starting weight.** Now: `call_value` adds `start_runs x L` to a call's value (engine 579-582);
`setup_effects` builds it from the terms' `start_share` and `settings.setup_start_runs` (engine 837-838, 845);
`explain` reports `start_runs` and `start_value` (engine 1281); `load_bundle` refuses a bundle without
`settings.setup_start_runs` (engine 200). After: the value of a call is `sum over o of chance(o) x WE(after o)` and
nothing else. Remove all four. The engine no longer reads `start_share` or `setup_start_runs`.

**4b. The location hint.** Now: `location_hint` (engine 929-936) picks the location profile term with the lowest
`value_pulled` for the call's shape and the result carries it as `why.setup.location` (engine 1179). After: the
function and the output field are gone. `profile_applies` already ignores location terms (engine 823); leave it.

**4c. The pro spot table.** Now: when no door or setup gives a strike call a spot, `strike_spot` (engine 989-997) reads
`bundle.spots`, `settings.spot_margin_runs` and `settings.spot_min_se` (called at engine 1165), and `why.borrowed` gets
`"spot"` (engine 1227). After: `strike_spot` is gone; such a call has `spot: null`, `spot_source: null` (the default,
contract 4.6). `why.borrowed` never holds `"spot"`. Chase calls keep `spot_source: "pro data"` as today (engine 1152);
that is the borrowed chase data, not this table. (In today's bundle no cell of the table clears its bar, so no call's
spot is expected to change from this cut alone. Say in the report whether that held.)

### Fix 5. The typo

Engine 1096: `'Of the close calls, this one ' + what + 's a setup.'` gives "finishs". After: "Of the close calls, this
one finishes a setup." and "... this one starts a setup." Nothing else in the reason line changes.

### Also, because the engine changed
- Engine line 1: "revision 17". `CODE_VERSION` (line 18): `'engine_v14 job10d (contract rev 17)'`.
- Rebuild the bench page: `node app/engine_v14_bench_build.js` (test 13 checks it inlines the current engine).

## Pass rules (written before anything is run)

1. The guard shows `0 failures`.
2. `node app/engine_v14_test.js` ends with `ALL TESTS PASSED`, with tests 19 and 20 passing and their code unchanged.
3. `sha256sum app/engine_v14_bundle.json` is the same before and after, and
   `git diff --stat HEAD -- app/engine_v14_bundle.json app/engine.js v14/bundle` prints nothing at the end.
4. New test 44 passes: a bundle stripped of every cut field gives the same result on every call (so the engine reads
   none of them).
5. Every existing test that changed is listed in the report with its reason, and no other existing test changed
   (`git diff HEAD -- app/engine_v14_test.js` shows only those and the new tests).
6. The read-through's changed-rows list is complete: it comes from a script that compares all 42 rows field by field,
   not from reading by eye.

If any of these fails: find the cause; if it is your mistake, fix it; otherwise PARK.

## Steps

### Step 0. Guard and "before" captures (changes nothing)

```
mkdir -p v14/job10d
python tests_guard_2026.py
sha256sum app/engine_v14_bundle.json
node -e "console.log(require('./app/engine_v14_bundle.json').hash)"
node app/engine_v14_test.js > v14/job10d/test_before.txt
node v14/job9c/readthrough.js
git status --short
```

- Paste the guard output in the report. It must show `0 failures`.
- Paste both bundle hashes. At planning time: file `92fb9263d540514b08385bce039ad493dd2868a4a03ab4b2bc6d5b0dca0f417d`,
  inner hash `bf8e56d92e10...`. If yours differ, PARK.
- `test_before.txt` must end with `ALL TESTS PASSED` (about 2 minutes).
- After `node v14/job9c/readthrough.js`, `git status --short` must show no change to `v14/READTHROUGH_job9c.md` or
  `v14/job9c/readthrough.json` (the old read-through reproduces). If it shows one, PARK. **Do not run that script
  again after you change the engine:** it would overwrite job 9c's read-through.
- Do the "Open choices" check now.

### Step 1. Tests first

Edit `app/engine_v14_test.js`: add the new tests (below), numbered from 39, after test 38; add one header line for job
10d (like lines 4-8). Run the file against the **unchanged** engine and save the output as
`v14/job10d/test_first.txt`. The new tests must fail there (each for the reason it tests); paste those lines in the
report. Do not change existing tests yet.

### Step 2. The engine

Make the five fixes in `app/engine_v14.js` as written above, the version lines, and rebuild the bench page.

### Step 3. Existing tests, only where a fix requires it

Expected (each one goes in the report with its reason; if you need a change that is not on this list, say so plainly,
and if it would weaken what a test checks, PARK):
- **Test 11 (spot):** its last part checks the pro spot table (test file 653-671). After: for a strike call with no
  coach spot, not at 2-0/3-0/3-1 and no door, the spot is either a setup spot that fits the call's `starts` (starts
  includes 2 -> `in`; includes 1 or 7 -> `up`; source `setup`) or `null` with source `null`. Reasons: fixes 1 and 4c.
- **Test 22:** it asserts an untagged fastball strike starts setups 1 and 2 and carries a start label. After: with no
  door it starts neither 1 nor 2 and has no setup spot; with the front door it has spot `in` from the door, starts
  setup 2, and one label sentence (**[B2]**: the door sentence under option 2). Rename it. Reason: fix 1, fix 2.
- **Test 25a (starting weight):** removed; new test 43 takes its place. Reason: fix 4a.
- **Test 30:** its control lines assert `includes(1)` for an untagged fastball strike with a changeup. Change those to
  `includes(3)` (setup 3 has no area, and the validity rules under test are shared by every setup). Reason: fix 1.
- **Test 35:** its arsenal is fastball + slider, so after fix 1 the fastball strike starts nothing and the test finds
  no case. Add a changeup to the arsenal so the fastball still starts a setup (setup 3). Keep every assertion. If it
  then finds no case, report that; do not loosen it. Reason: fix 1.
- **Test 37:** it asserts the opposite of fix 1 (starts 1 and 2, "Good setup pitch" label kept). Rewrite it to assert:
  starts has neither 1 nor 2, no setup spot, and the label does not say "fastball in" or "fastball up". Rename it.
- **`drawPool` helper:** comment only (the `missed` flag now includes the brake).
- Tests 28, 34, 38 only report counts; their numbers will move. That is not a test change.
- Tests 19 and 20: not edited. If either fails, find the cause and PARK.

### Step 4. Run

```
node app/engine_v14_test.js > v14/job10d/test_run.txt
tail -n 60 v14/job10d/test_run.txt
sha256sum app/engine_v14_bundle.json
git diff --stat HEAD -- app/engine_v14_bundle.json app/engine.js v14/bundle
```

### Step 5. Read-through and the changed rows

- `v14/job10d/readthrough.js`: a copy of `v14/job9c/readthrough.js` with: the output paths
  `v14/READTHROUGH_job10d.md` and `v14/job10d/readthrough.json`; the title and intro rewritten for revision 17 (aim must
  fit; one label sentence; the brake; the three cuts); the "Location detail" line removed (the field is gone). Same 42
  situations (`v14/job9/cases.js`), same seed 20261205, same row layout. **Every row stays marked "proposed".**
- `v14/job10d/changed.js`: loads job 9c's engine from git (`git show e661f57d:app/engine_v14.js`, the way
  `v14/job9c/engines.js` does) and the working-tree engine, the same bundle for both, runs the 42 situations at the
  seed, and writes `v14/job10d/changed.md`: one line per row where any of these differ: pitch, intent, spot, spot
  source, label (`why.setup.line`), reason line (`why.line`), group (`draw.among`), or the close list's
  finishes / starts / missed marks. Show before and after for each. Also print two counts: rows whose **call** changed
  (pitch, intent or spot) and rows whose **label** changed.

```
node v14/job10d/readthrough.js
node v14/job10d/changed.js
```

Planner's scratch preview, **not a result** (your run is the record; if it differs, just say so): with the options this
prompt is written for, no row changes pitch, intent or spot; the label changes on rows 1, 11, 17, 18, 26, 27, 29, 30,
37 (setup 3's sentence instead of "fastball in"), and on 38, 41, 42 (one sentence); the reason-line typo goes on rows
34, 35, 38; the location line goes on rows 34, 36, 41, 42.

### Step 6. Tilt and predictability, shown, not judged

Copy `v14/job9c/engines.js`, `tilt.js` and `predictability.js` into `v14/job10d/`. Change only the engine list (job 7
`71cc142`, job 9c `e661f57d`, job 10d working tree), the column labels and the output paths.

```
node v14/job10d/tilt.js
node v14/job10d/predictability.js
```

Put both tables in the report as they come out, next to job 9c's numbers. No rule judges them. Do not call them good
or bad.

### Step 7. The contract, revision 17 (`docs/SPEC_v14_output_contract.md`)

Change exactly these places; plain words; keep the document's style.
- **Status line:** revision 17 (Dec 7, 2026).
- **Section 0, "One run's worth (L)":** drop "the spot rule" from the list of what it is used for.
- **3.1:** drop the words about the spot table telling a sinker from a four-seamer.
- **3.2 step 5, last bullet:** location terms are not used by the engine (revision 17).
- **3.4:** remove the starting weight. "`value = sum over o of chance(o) x WE(after o)`. Higher is better." One line
  saying revision 17 cut the starting weight (Drew).
- **4.2 step 4, Starts:** add condition (e): "the call's own aim fits: its intent and the spot it will be given (4.3)
  pass that setup's area test from 3.2 step 5: setup 1 up, setup 2 in, setup 7 high in the zone; setups 3, 4 and 9 have
  no area." Drop "and steer the spot" only if **[B1]** option A was ruled.
- **4.2 step 4, the pool, group (2):** "close calls that go back to a pitch he missed, **while his latest swing at
  that HS kind was a miss**: among this hitter's pitches of the call's HS kind this game (any pitcher) that he swung at
  (whiff, foul or in play), the last one was a whiff. Piece 4 itself (3.2 step 3) is unchanged." In the group's last
  sentence drop "and the starting weight".
- **4.2 step 7:** `missed` = the call is in group 2 (brake included).
- **4.3:** the spot is worked out the same way for every close call (4.2 needs it) and for the picked call. Step 3
  **[B1]**: option B keeps it, minus the words "the call keeps its 'Good setup pitch' label" (a start with no fitting
  spot is no longer a start); option A removes step 3. Step 4 (the pro spot table) and its three bullets are removed:
  "Otherwise no spot." Remove the sentence about location profile terms naming an area.
- **4.6:** no change (None stays the default).
- **Section 5:** the fields stay. Mark as "in the bundle, not read by the engine since revision 17": `spots`,
  `settings.spot_margin_runs`, `settings.spot_min_se`, `settings.setup_start_runs`, each term's `start_share`, and the
  `location` profile terms. The engine no longer refuses a bundle without `setup_start_runs`.
- **Section 6:** `spot_source`: `"pro data"` now only on chase calls. `why.borrowed`: `"chase"`, `"wild pitch"`.
  `why.setup`: remove `location`; `line` is one sentence or null.
- **6.1:** add the two fixed sentences "Of the close calls, this one finishes (starts) a setup."
- **6.1a:** `line` is one sentence: the first that is true in the order **[B2]**; the missed-pitch sentence only when
  that group decided the draw; setup 1's strike finish wording **[B3]**. `finishes`, `starts` and `door` still name
  everything the call does.
- **Change log:** one entry for revision 17 (Drew, Dec 7) listing the five fixes.

Do not edit `docs/SPEC_v14_frozen_standard_2026-12-02.md`. Its lines 109 and 121 still mention the pro spot table; note
that in the report for the loop manager.

### Step 8. Report, commit, push

Write `v14/REPORT_job10d.md` (below). Then:

```
git add app/engine_v14.js app/engine_v14_test.js app/engine_v14_bench.html docs/SPEC_v14_output_contract.md
git -c user.name=Claude -c user.email=noreply@anthropic.com commit -m "V1.4 job 10d: five engine fixes (contract rev 17) - a setup start needs the call's own aim to fit; one label sentence; missed-pitch brake; starting weight, location hint and pro spot table cut; 'finishes' typo; tests 39-45"
git add v14/job10d v14/READTHROUGH_job10d.md v14/REPORT_job10d.md
git -c user.name=Claude -c user.email=noreply@anthropic.com commit -m "V1.4 job 10d: read-through (42 rows, proposed), changed rows, tilt, predictability, report"
git status --short
git push origin feat/v14-partner
```

Add this session's attribution lines to every commit message. `git status --short` before the push must show nothing
under `app/`, `docs/` or `v14/` except `v14/loop/` (which you leave alone). Never `git add -A`. No force-push. If the
push is rejected because the loop manager pushed meanwhile: `git fetch`, and if the incoming commits touch only
`v14/loop/` or `docs/PROMPT_*`, run `git pull --rebase origin feat/v14-partner` once and push again. Anything else: PARK.

## Tests to add (numbered from 39)

Use the file's own helpers (`sit`, `P9`, `logEntry`, `aimEntry`, `startsOf`, `finOf`, `fixtureBundle`, `drawPool`,
`randomSituation`). Fixed seeds. Each test returns a short count line like the others.

- **39, fix 1, fixed cases.** Right-handed pitcher and hitter (no door), fastball + slider + changeup, untagged, 1-1:
  `startsOf` for the fastball strike has no 1 and no 2, and has 3. Coach spot `up` -> has 1, not 2. `in` -> has 2, not
  1. `up_in` -> has 1 and 2. `down_away` -> neither. At 1-2 with coach spot `up` -> has 7; with no coach spot -> no 7.
  Fastball `chase_up` -> has 1. Opposite-side sinker at 1-1 (front door, spot `in`) -> has 2, not 1. And through
  `call_v14`: a picked untagged fastball strike with no coach spot has a label that says neither "fastball in" nor
  "fastball up". **[B1, option B only]** tagged pitchers, no coach: FB `rides` + CB `12-6` (no changeup) -> a picked
  fastball strike has spot `up`, source `setup`, starts 1 and not 2; FB `runs` + SL `sweeper`, same side -> spot `in`,
  starts 2 and not 1. (Under option A instead: both have no setup spot and start neither.)
- **40, fix 1, 20,000 random situations** (test 38's generator, a new seed): for every picked call, with
  `st` = its `starts` in `draw.close`: `st` includes 1 only if the call's spot is `up`, `up_in`, `up_away` or its
  intent is `chase_up`; includes 2 only if the spot is `in`, `up_in`, `down_in`; includes 7 only if the spot is `up`,
  `up_in`, `up_away`. Count how many calls start each setup.
- **41, fix 2, one sentence.** Over the same kind of 20,000 situations: `why.setup.line` is null or equals exactly one
  fixed sentence (allowing "(he's seen this one)"); list the fixed sentences in the test. Fixed cases: (i) read-through
  row 38's log (curveball called, changeup chase down ball, then a fastball strike that finishes setup 4 and starts
  setup 3): the line is the setup 4 finish sentence alone; (ii) a call picked from the missed-pitch group that also
  starts a setup: the missed sentence alone; (iii) **[B2]** row 42's log (fastball aimed in, called; slider to a
  left-handed hitter at 0-1): one sentence, the back-door one under option 2 (the setup 2 finish one under options 1
  and 3); (iv) **[B3]** a 3-1 call that finishes `s1_base_strike` with no spot (test 32's 3-1 case): the sentence
  without "low in the zone" under option b; the 2-1 case with spot `down`: the sentence with it.
- **42, fix 3, the brake.** Fastball + slider + changeup, 0-1. (i) Control: first at-bat a slider whiff; this at-bat a
  fastball called: every slider close call has `missed: true`, and when a slider is close `draw.among` is `missed`.
  (ii) Same, plus this hitter fouls a slider later (same at-bat or a later one): slider calls have `missed: false` and
  `draw.among` is not `missed`. (iii) Whiff, then he takes sliders (ball, called): still `missed: true`. (iv) Whiff,
  then a slider put in play: `false`. (v) Whiff, foul, whiff again: `true`. (vi) HS kind and any pitcher: he whiffed at
  our fastball, then fouled another pitcher's sinker: fastball calls `false`. (vii) Piece 4 untouched: in (ii)
  `explain(...).x4` for the slider is still 1 and `why.pieces.missed_before` still lists `Slider`.
- **43, fix 4a, no starting weight** (replaces 25a). With 25a's fixture (a lone `s3_base` with ratio 1, in-play 0,
  `start_share` 1) and the no-setups fixture: the changeup strike's `explain(...).value` is **equal** in the two, in a
  normal game and in a decided one. `explain(...).setup` has no `start_runs` and no `start_value`. A bundle without
  `settings.setup_start_runs` loads.
- **44, fixes 4a-4c, the engine reads none of the cut fields.** Build a fixture bundle from the real one with `spots`
  deleted, `settings.spot_margin_runs`, `spot_min_se` and `setup_start_runs` deleted, `start_share` deleted from every
  setup term, and every `location` profile term removed. On the 2,000-situation pool and on 2,000 situations from test
  38's generator, the result equals the real bundle's result in every field except `bundle_hash`. Also: a fixture whose
  every `spots` cell has gain 1 and standard error 0 gives the same spots as the real bundle. No result has a
  `why.setup.location` key; `spot_source` is `"pro data"` only on chase calls; `why.borrowed` never holds `"spot"`.
- **45, fix 5, the typo.** A fixed case whose reason line reads "... Of the close calls, this one finishes a setup."
  (read-through row 35's situation) and one that reads "... this one starts a setup." No reason line over the pool and
  2,000 generated situations contains "finishs". The engine file does not contain "finishs".

## Run time

Guard: seconds. Each full test run: about 2 minutes (three runs). Read-through, changed rows, tilt: seconds.
Predictability: under a minute. Total compute: under 15 minutes. If any single step runs past one hour, stop and PARK.

## The report: `v14/REPORT_job10d.md`

Plain words. Short. Answer first. Nothing is called done, fixed or verified unless its command ran in this session and
its output is pasted. Shape (copy `v14/REPORT_job9c.md`):

1. **The answer:** for each of the five fixes, one or two lines: what changed, shown on a read-through row. Then: how
   many of the 42 rows changed call (pitch, intent or spot) and how many changed label. Then: tests, guard, bundle
   hashes before and after.
2. **For Drew to look at:** anything he may not expect. At least: whether a fastball still narrows the draw by
   "starting" setup 3 (which has no aim), on which rows; how often the missed-pitch group decides now against job 9c
   (test 38's counts); whether the pro table cut changed any spot.
3. **Which options the job ran with** for [B1], [B2], [B3], quoting the `RULINGS.md` line for each.
4. **What changed (contract revision 17):** the list from step 7.
5. **Tests:** the guard output; `test_first.txt`'s failing lines for the new tests; the final run (the report lines of
   tests 16, 19 and 20 may be left out, the `ok` lines may not); the bundle hashes before and after and the empty
   `git diff --stat`.
6. **Existing tests changed:** each one, with its reason.
7. **Every read-through row whose call or label changed versus job 9c:** the full `changed.md` table, before and after.
   All rows "proposed".
8. **Tilt and predictability:** the tables, job 7 / job 9c / job 10d. Shown, not judged.
9. **Anything not done exactly as written, and readings taken.** Include the note about the spec's lines 109 and 121.

## Output

Return to the loop manager: the commit hashes; the last line of the test run; the two bundle hashes (before, after);
the count of rows whose call changed and whose label changed; and anything parked. If you parked, return only the PARK
message described above.
