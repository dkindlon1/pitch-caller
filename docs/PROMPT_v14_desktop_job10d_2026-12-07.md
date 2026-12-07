# Prompt: V1.4 job 10d, five engine fixes (contract revision 17), no bundle change

Run in Claude Code on the desktop, in a **fresh** session. Paste everything below the line.

---

**Branch:** `feat/v14-partner`. Worktree: `C:/dev/pc-v14`. `git pull` first. Set
`PITCHIQ_DATA=C:\dev\pitchiq-data-final` in every shell. Run every command from `C:/dev/pc-v14` (Git Bash syntax).

**Your starting commit.** Run `git rev-parse HEAD` and write the result down as `START`. Put it in the report. Wherever
this prompt says "the old engine" it means `git show $START:app/engine_v14.js`. Then run
`git status --short docs/PROMPT_v14_desktop_job10d_2026-12-07.md`: it must print nothing (this file is committed as you
read it). If it prints something, stop and tell the loop manager before step 0.

**File and line numbers.** Every `file:line` below was checked against the code when this prompt was finished
(the engine and the bundle had not changed since job 9c, `e661f57d`). Each one also names the function or the test.
If a line number has moved, the name wins: find the code by its name, and say so in the report.

You know nothing about this project yet. Read these first, in this order:
1. `v14/loop/RULINGS.md`, all of it, including the last section "Drew's rulings (Dec 7, about 17:10)". Drew owns the
   project; never contradict or extend his rulings.
2. `v14/loop/HARD_LIMITS.md`, all of it, including the last section (the changed parking rule).
3. `docs/SPEC_v14_output_contract.md` (the contract, revision 16): sections 2.1, 3.2 step 5, 3.4, 4.2, 4.3, 5, 6, 6.1a.
4. `app/engine_v14.js`: `piece_inputs` (407-428), `call_value` (568-583), the setups block (623-936), `strike_spot`
   (988-997), `reason_line` (1073-1102), `call_v14` (1105-1259), `explain` (1262-1289). **Not** `app/engine.js`: that
   is V1.3 and is never touched.
5. `app/engine_v14_test.js`: the helpers (lines 92-188, and `fixtureBundle` 1180, `aimEntry` 1188, `P9` / `startsOf` /
   `finOf` 1417-1419), tests 11, 22, 25a, 30, 32, 35, 36, 37, 38, and tests 19 and 20.
6. `v14/READTHROUGH_job10e.md` (the top note and rows 1, 15, 17, 26, 27, 28, 30, 38, 41, 42), `v14/REPORT_job10e.md`
   section 7 (the part "In the read-through"), `v14/job10e/lib.js`, `v14/job10e/cases10e.js`,
   `v14/job10e/readthrough.js` (**read it, never run it**), `v14/job10e/pre10d_prerefit/readthrough.json`.
7. `v14/REPORT_job9c.md` (the report shape), `v14/job9c/engines.js`, `tilt.js`, `predictability.js`. For the label
   sentences: `v14/REPORT_job9.md`, section "Label sentences for Drew" (line 220).

## Why

Drew read the read-throughs and ruled (`v14/loop/RULINGS.md`):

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
  off-speed pitch away." The pitch is not aimed in, so it does not start that setup. Job 10e's measuring run listed
  more labels that do not fit their call: rows 11, 15, 17, 18, 27, 29, 30, 37, 38 ("fastball in", no spot), row 26
  ("fastball in", the coach's spot is down and away), row 41 ("fastball high in the zone", the sinker is aimed in),
  row 28 ("second off-speed in a row" on the third slider in a row).
- Rows 15, 28, 38, 41, 42 carry two or three label sentences.
- The missed-pitch group keeps deciding after the hitter has since fouled off or hit that pitch.
- Three things are in the engine that Drew cut.
- The reason line says "this one finishs a setup."

## Settled by Drew (nothing here is open)

`v14/loop/RULINGS.md`, section "Drew's rulings (Dec 7, about 17:10)":

> B1: keep revision 16's starting spot; a call starts a setup only if the spot it ends up with fits.
> B2: door sentence first. B3: the sentence with no height when the spot is not down.
> "Cut" means the engine stops reading it; the bundle keeps the fields.

and, same section: "C1: the filter stays for now."

What each one means in this job:
- **B1.** The spot rule of contract 4.3 stays as revision 16 has it, starting spot included (minus the pro spot table,
  which is cut). Every close call gets the spot that rule would give it. The call starts setup 1, 2 or 7 only if that
  spot (with its intent) fits the setup. The starting-spot step is **not** removed.
- **B2.** When a call does more than one thing, the one label sentence is the first that is true in this order: door,
  finishes, missed pitch, starts.
- **B3.** Setup 1's strike finish says "low in the zone" only when the call's spot is down. Otherwise it is the
  sentence with no height: "Finishes the setup: fastball up, now the off-speed pitch for a strike."
- **Cut.** The engine stops reading the starting weight, the location terms and the pro spot table. The bundle keeps
  every field.
- **C1.** The draw is still made among the first non-empty group (finishes, missed pitch, starts, all). This job does
  not touch that order.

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
- **Never run `v14/job10e/readthrough.js` or `v14/job9c/readthrough.js`.** They would overwrite
  `v14/READTHROUGH_job10e.md` and `v14/READTHROUGH_job9c.md`. Do not edit anything under `v14/job10e/`, `v14/job9c/`
  or `v14/job9/`.
- No `git add -A`. The folder `v14/loop/` belongs to the loop manager: do not add, edit or commit it. No force-push.

## Judged numbers

**This job has no judged numbers.** Its pass rules are yes/no facts (tests pass, the bundle is unchanged, the label is
one sentence, the listed rows show the expected sentence). The tilt and predictability tables in step 6 are re-run and
**shown** to Drew; no rule here judges them and you do not judge them either. So no separate pass-rule commit is
needed: the rules below were written and committed, in this file, before anything was run.

## When to park, and when to decide yourself

Stop and return **"PARK: <the question in one plain sentence>"** only when:
- you meet a choice that **changes a call** (the pitch, intent or spot the engine returns for some input, or which
  calls the draw is made among) and neither `RULINGS.md` nor this prompt settles it, or two rulings conflict;
- a pass rule fails and the cause is not your own mistake;
- test 19 or test 20 fails (find the cause first, then park with it; never force it);
- the bundle file's hash changes, or you find a fix cannot be done without changing the bundle;
- a result goes against one of Drew's ideas or hard rules (show him; never settle it quietly);
- any one step would take more than one hour of compute.

A park message has: the question, the options, what each option would change in the calls, the evidence with file and
line, and your recommendation marked as your own. Say which files are modified and uncommitted. Never guess a ruling to
keep moving.

**Everything else you decide yourself** (label wording details, numbering, file layout, check formulas, test layout):
take the option closest to the existing code and contract, and list it in the report under **"Decided by the loop"**:
what was open, what you chose, why it is the closest to existing code and contract, file and line. The section
"Already decided by the loop" below holds the choices the planner made the same way; copy them into that list.

## The five fixes, exactly

Words used below, each taken from the existing code or contract:
- **A call's own aim** = its `{ intent, spot }`, the same two things the app logs for an engine pitch (contract 2.1,
  lines 73-74: "The app writes the call's intent and spot for an engine pitch").
- **Area of an aim** = `areas_of(aim)` (engine 710-719; contract 3.2 step 5, lines 173-175): up = spot `up`, `up_in`,
  `up_away` or intent `chase_up`; down = spot `down`, `down_in`, `down_away` or intent `chase_down`; in = spot `in`,
  `up_in`, `down_in`.
- **A swing** = a pitch whose result is `whiff`, `foul` or `inplay`. (`ball`, `hbp`, `called` are not swings. The
  repo's own definition: `v14/calib.py:414` and `:519`, swing = outcomes 3, 4, 5 in the order of contract section 0.)
- **Pitch type**, for the missed-pitch group = the HS kind (`HS_KIND`, engine 23; contract 3.1), as the group is
  defined today (contract 4.2 step 4, group 2; `piece_inputs`, engine 425-426; `call_v14`, engine 1129). Drew:
  "Missed pitch **stays its own group**".

### Fix 1. A call starts a setup only if its own aim fits

**Now.** `setup_starts` (engine 876-889) looks at the call's kind and intent only. A fastball with intent `strike`
starts setup 1 ("fastball up") and setup 2 ("fastball in") whatever its spot, including no spot (lines 882-883), and
setup 7 ("fastball high in the zone") at two strikes (line 886). The spot is worked out later, after the pick
(`call_v14`, engine 1149-1167).

**After.** Keep every condition `setup_starts` has today. Add one: the call's own aim must pass that setup's **own
area test**, the one `setup_applies` already uses on the pitch before (engine 800-802), with the area read from that
setup's base term in the bundle (`start_term`, engine 891; field `setup.area`):
- setup 1 (`area: "up"`): `areas_of(aim).up` is true;
- setup 2 (`area: "in"`): `areas_of(aim)['in']` is true;
- setup 7 (`area: "zone_up"`): the aim's spot is `up`, `up_in` or `up_away` (`ZONE_UP`, engine 630);
- setups 3, 4, 9 (`area: null` in the bundle): no aim test; they start exactly as today.
Read the area from the bundle term; do not write a second table of setup numbers and areas in the engine.

**The call's spot, for every close call (B1: "the spot it ends up with").** The pool is chosen before the pick, so
each close call needs the spot it would be given. Write one function (for example `call_spot`) and use it both for
every close call when working out `starts` and for the picked call's final spot, so the two can never disagree. It
applies contract 4.3 in its present order, minus the pro table (fix 4c):
1. `coach.spot` set: that spot (source `coach`).
2. a chase intent: the intent (source `pro data`, exactly as engine 1152 does today; this is not the pro spot table).
3. count 2-0, 3-0 or 3-1: no spot.
4. a door (engine 1155-1157): the door's spot (source `door`).
5. the finishing spot (engine 1158-1161): the call's lowest-`value_pulled` finishing term is setup 1 -> `down`,
   setup 2 -> `away` (source `setup`).
6. the starting spot (B1: "keep revision 16's starting spot"): `start_spot` (engine 903-927), **unchanged**, fed with
   the list of setups that `setup_starts` gives **without** the new aim test (source `setup`).
7. otherwise no spot (`spot: null`, `spot_source: null`).

Then `starts` = the setups that pass today's conditions **and** whose area fits the aim `{ intent, spot }` (a chase
intent's spot is the intent's own name, which is in no zone area, as in a logged aim).

`explain(...).setup.starts` (engine 1283) uses the same function, so the tests can read it.

**Keep three lines exactly as they are.** Job 10e's scripts find the pool rule by its text (`v14/job10e/lib.js`
lines 36-38) and the loop will run them on your engine later. Engine 1137-1139 must stay, each exactly once:
```
if (fin.length) { among = 'finishes'; pool = fin; }
else if (mis.length) { among = 'missed'; pool = mis; }
else if (sta.length) { among = 'starts'; pool = sta; }
```

**What this does** (so you can check your work; each line was checked on a scratch build of these fixes):
- right-handed pitcher and hitter, fastball + slider + changeup, untagged, 1-1, no coach spot: the fastball strike
  starts `[3]` only. It still starts setup 3 because setup 3 has no area.
- coach spot `up` -> `[1, 3]`; `in` -> `[2, 3]`; `up_in` -> `[1, 2, 3]`; `down_away` -> `[3]`.
- 1-2, coach spot `up` -> `[1, 3, 7]`; 1-2, no coach spot -> `[3]`.
- fastball `chase_up` at 1-1 -> `[1, 3]`.
- sinker to an opposite-side hitter at 1-1 (front door, spot `in`) -> `[2, 3]`; at 0-0 (no door) -> `[3]`.
- a fastball-only arsenal at 1-2 -> `[7]` (setup 7 is the only one it could start, so `start_spot` line 924 gives
  `up`, as today).
- tagged FB `rides` + CB `12-6`, same side, 0-0: a picked fastball strike has spot `up`, source `setup`, starts `[1]`.
- tagged FB `runs` + SL `sweeper`, same side, 0-0: a picked fastball strike has spot `in`, source `setup`, starts `[2]`.

### Fix 2. One label sentence, and only for what the call really does

**Now.** `why.setup.line` joins up to four sentences: finishes, starts, door, missed pitch (`call_v14`, engine
1168-1179).

**After.** `why.setup.line` is `null` or **exactly one** of the fixed sentences (`FINISH_WORDS`, `START_WORDS`,
`DOOR_WORDS`, `MISSED_WORDS`, engine 633-655, plus the one sentence of B3 below), with "(he's seen this one)" before
the full stop exactly as today (engine 1171-1174) when that sentence's setup is already used against him.

"Really does" = the engine's own test for that thing is true for the **picked** call:
- door: the door set the spot (`why.setup.door` is not null, as today);
- finishes: `why.setup.finishes` is not null (an applying base term that `finishes_by_b` passes; engine 789-792, 835);
- missed pitch: the missed-pitch group decided the draw (`draw.among === "missed"`, as today, engine 1176), with the
  brake of fix 3;
- starts: `why.setup.starts` is not null **after fix 1**.

**Which one (B2: "door sentence first").** The first that is true, in this order: door, finishes, missed pitch, starts.

**Setup 1's strike finish (B3: "the sentence with no height when the spot is not down").** `s1_base_strike` uses
today's sentence ("Finishes the setup: fastball up, now the off-speed pitch for a strike, low in the zone.") only when
the picked call's spot is down: `down`, `down_in` or `down_away` (the engine's own area "down", `AREA_DOWN`, engine
631). Otherwise it uses the sentence with no height, which is job 9's original (`v14/REPORT_job9.md` line 225):
"Finishes the setup: fastball up, now the off-speed pitch for a strike."

The fields `why.setup.finishes`, `starts`, `door`, `group`, `terms`, `used` keep their meaning: they still name
everything the call does. Only `line` becomes one sentence. No other sentence is reworded.

### Fix 3. The missed-pitch brake

**Now.** A close call is in the missed-pitch group when piece 4 applies: this hitter whiffed at a pitch of the call's
HS kind at any time earlier this game, from any pitcher (`piece_inputs`, engine 425-426 `missed`; `call_v14`, engine
1129 `c.missed`, 1136-1138).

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

In each case the engine stops reading the thing. The bundle keeps its fields (Drew: "'Cut' means the engine stops
reading it; the bundle keeps the fields.").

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
that is the borrowed chase data, not this table. (In today's bundle none of the table's 240 cells clears its bar, so no
call's spot is expected to change from this cut alone. Say in the report whether that held.)

### Fix 5. The typo

`reason_line`, engine 1095-1096: `'Of the close calls, this one ' + what + 's a setup.'` gives "finishs". After: "Of
the close calls, this one finishes a setup." and "... this one starts a setup." The other branch of the same line
("Mixing only among the close calls that finish a setup." / "... that start a setup.") is already right and must not
change. Nothing else in the reason line changes.

### Also, because the engine changed
- Engine line 1: "revision 17". `CODE_VERSION` (line 18): `'engine_v14 job10d (contract rev 17)'`.
- Comments in the engine that describe a cut thing or the old label order are brought in line (comments only).
- Rebuild the bench page: `node app/engine_v14_bench_build.js` (test 13 checks it inlines the current engine).

## Already decided by the loop (copy these into the report's "Decided by the loop" list)

None of these changes a call. Each takes the option closest to the existing code and contract.
1. **B3, what "down" means.** Open: whether "the spot is down" is the one spot `down` or the engine's area down.
   Chosen: the area (`down`, `down_in`, `down_away`; `AREA_DOWN`, engine 631), because the engine and contract 3.2
   step 5 already define "down" that way and a pitch aimed down and away is low in the zone. Only a coach spot can
   give `down_in` or `down_away`.
2. **The read-through uses job 10e's 42 states, not new ones.** Open: the 28 made at-bat logs come out of the engine
   itself (`v14/job10e/cases10e.js`), so a changed engine could make other logs. Chosen: build the logs with the old
   engine (the same logs as in `v14/READTHROUGH_job10e.md`) and call both engines on the same states, because a
   before/after comparison needs the same state. The script also prints whether the new engine would make the same
   logs.
3. **Read-through layout.** Job 10e's row layout, without the "Filter off" line and the "job 9c" line, with a "Job 10e
   (before)" line instead. The filter question is not this job's (C1).
4. **Test 11 is edited although it would still pass.** Its last part asserts the pro spot table's rule and reads the
   cut table (test file 665-671); with today's bundle that branch never runs. It is replaced by "no spot" (fix 4c).
5. **Test 35 is left as it is.** It still finds its case after fix 1 (the fastball chase-up call starts setup 1).
6. **The setup 4 start sentence is not reworded.** "Good setup pitch: second off-speed in a row sets up the fastball."
   can still show on a call that is the third off-speed pitch in a row, in a state where no door, finish or
   missed-pitch sentence comes first. By the engine's own test that call does start setup 4 (the pitch before and the
   call are both off-speed); only the word "second" is off. Fixing it needs new wording, which is Drew's. Test 41
   counts how often it shows (step "Tests to add"); the report gives the count to Drew.
7. **Expected sentences are a pass rule** (rule 7 below), so a different sentence on a listed row stops the job instead
   of being read past.

## Pass rules (written before anything is run)

1. The guard shows `0 failures`.
2. `node app/engine_v14_test.js` ends with `ALL TESTS PASSED`, with tests 19 and 20 passing and their code unchanged.
3. `sha256sum app/engine_v14_bundle.json` is the same before and after, and
   `git diff --stat $START -- app/engine_v14_bundle.json app/engine.js v14/bundle` prints nothing at the end.
4. New test 44 passes: a bundle stripped of every cut field gives the same result on every call (so the engine reads
   none of them).
5. Every existing test that changed is listed in the report with its reason, and no other existing test changed
   (`git diff $START -- app/engine_v14_test.js` shows only those and the new tests).
6. The read-through's changed-rows list is complete: it comes from a script that compares all 42 rows field by field,
   not from reading by eye. The same script first shows that the old engine reproduces job 10e's 42 rows.
7. The rows job 10e listed show these label sentences in `v14/READTHROUGH_job10d.md` (state = job 10e's row, seed
   20261205). These are expected values worked out from the code, not grades:

| Row | Call after the fixes | The one label sentence |
|---|---|---|
| 1, 11, 18, 29, 37 | Fastball, strike, no spot | Good setup pitch: sets up the changeup next. |
| 17, 30 | Fastball, strike, no spot | Good setup pitch: sets up the changeup next (he's seen this one). |
| 26 | Fastball, strike, spot down away (coach) | Good setup pitch: sets up the changeup next. |
| 27 | **Fastball, chase up** (job 10e: Fastball, strike) | Good setup pitch: fastball up sets up the off-speed pitch low. |
| 15 | Fastball, strike, no spot | Follows the first-pitch breaking ball he took for a strike. |
| 38 | Fastball, strike, no spot | Finishes the setup: two off-speed pitches, now the fastball. |
| 28 | Slider, chase down | Back to the pitch he missed earlier. |
| 41 | Sinker, strike, spot in (door) | Front door sinker: starts at his hip, comes back over the inside corner. |
| 42 | Slider, strike, spot away (door) | Back door: starts off the outside edge, comes back over the outside corner. |

   Why row 27's call is expected to change: its at-bat is fastball, then changeup, so setup 3 has been used against
   this hitter. After fix 1 the fastball strike starts only setup 3, which no longer narrows the draw; the fastball
   chase-up starts setup 1 and is the only call left in the starts group. That follows from fix 1 as ruled. It is a
   changed call: show it to Drew in the report; do not judge it.

If any of these fails: find the cause; if it is your mistake, fix it; otherwise PARK.

## Steps

### Step 0. Guard and "before" captures (changes nothing)

```
git rev-parse HEAD
mkdir -p v14/job10d
python tests_guard_2026.py
sha256sum app/engine_v14_bundle.json
node -e "console.log(require('./app/engine_v14_bundle.json').hash)"
node app/engine_v14_test.js > v14/job10d/test_before.txt
tail -n 3 v14/job10d/test_before.txt
git status --short
```

- Paste the guard output in the report. It must show `0 failures`.
- Paste both bundle hashes. Expected: file `92fb9263d540514b08385bce039ad493dd2868a4a03ab4b2bc6d5b0dca0f417d`,
  inner hash `bf8e56d92e1004a571f347a5802867fef240bae8a633b37489955d977f5aa715`. If yours differ, PARK.
- `test_before.txt` must end with `ALL TESTS PASSED` (about 2 to 3 minutes).
- `git status --short` must show only `v14/job10d/` as new.

### Step 1. Tests first

Edit `app/engine_v14_test.js`: add the new tests (section "Tests to add"), numbered from 39, after test 38 and before
the last two lines of the file; add one header line for job 10d (like lines 4-8). Run the file against the
**unchanged** engine and save the output as `v14/job10d/test_first.txt`. The new tests must fail there (each for the
reason it tests); paste those lines in the report. Do not change existing tests yet. Do not move or reword the two
marker lines job 10e's library looks for in the test file (`v14/job10e/lib.js` lines 64-65: the comment line that contains
"the test's own random numbers" and the line that starts `const cnt = (s) =>`).

### Step 2. The engine

Make the five fixes in `app/engine_v14.js` as written above, the version lines, and rebuild the bench page. Then check
the three kept lines:

```
node -e "const l=require('./v14/job10e/lib.js');console.log(l.lineCounts(require('fs').readFileSync('app/engine_v14.js','utf8')).join(','))"
```

It must print `1,1,1`.

### Step 3. Existing tests, only where a fix requires it

Expected (each one goes in the report with its reason; if you need a change that is not on this list, say so plainly,
and if it would weaken what a test checks, PARK). On a scratch build of the fixes, with the bench page not rebuilt,
exactly tests 13, 22, 25a, 30 and 37 failed; test 13 passes again once the bench page is rebuilt.
- **Test 11 (spot, line 639):** its last part checks the pro spot table (test file 665-671) and its comments at 653 and
  657-658 name it. After: for a strike call with no coach spot, not at 2-0/3-0/3-1 and no door, the spot is either a
  setup spot that fits the call's `starts` (starts includes 2 -> `in`; includes 1 or 7 -> `up`; source `setup`) or
  `null` with source `null`. Reasons: fixes 1 and 4c.
- **Test 22 (line 1222):** it asserts an untagged fastball strike starts setups 1 and 2 and carries a start label.
  After: with no door it starts neither 1 nor 2, has no setup spot and no start label (its arsenal has no changeup);
  with the front door it has spot `in` from the door, starts setup 2, and its label is the front-door sentence alone
  (B2). Rename it. Reasons: fixes 1 and 2.
- **Test 25a (starting weight, line 1295):** removed; new test 43 takes its place. Reason: fix 4a.
- **Test 30 (line 1454):** its control lines assert `includes(1)` for an untagged fastball strike with a changeup.
  Change those to `includes(3)` (setup 3 has no area, and the validity rules under test are shared by every setup).
  Reason: fix 1.
- **Test 37 (line 1670):** it asserts the opposite of fix 1 (starts 1 and 2, "Good setup pitch" label kept). Rewrite it
  to assert: starts has neither 1 nor 2, no setup spot, and the label does not say "fastball in" or "fastball up".
  Rename it. Reason: fix 1.
- **`drawPool` helper (line 163):** comment only (the `missed` flag now includes the brake).
- **Test 35 (line 1623): not edited.** It is expected to pass as it is. If it fails because it finds no case, add a
  changeup to its arsenal, keep every assertion, and report that.
- Tests 28, 34, 38 only report counts; their numbers will move. That is not a test change.
- Tests 19 and 20: not edited. If either fails, find the cause and PARK.

### Step 4. Run

```
node app/engine_v14_test.js > v14/job10d/test_run.txt
tail -n 60 v14/job10d/test_run.txt
sha256sum app/engine_v14_bundle.json
git diff --stat $START -- app/engine_v14_bundle.json app/engine.js v14/bundle
```

### Step 5. Read-through and the changed rows

Write **one new script**, `v14/job10d/readthrough.js`. It requires `../job10e/lib.js` and `../job10e/cases10e.js`; it
does not copy or run job 10e's or job 9c's read-through script, and it writes only `v14/READTHROUGH_job10d.md`,
`v14/job10d/readthrough.json` and `v14/job10d/changed.md`. It takes the starting commit as its one argument.

What it does:
1. **Two engines, one bundle.** Old: the engine text of `git show <START>:app/engine_v14.js`, written to a temp folder
   and required (the way `v14/job9c/engines.js` lines 8-14 do it). New: `app/engine_v14.js` from the working tree.
   Both load `app/engine_v14_bundle.json`.
2. **The 42 states.** `rows = build({ E: oldE, B: oldB })` from `cases10e.js`: the at-bat logs are made by the **old**
   engine, so the states are job 10e's. Seed 20261205 (`SEED` from `cases10e.js`).
3. **Reproduce job 10e first.** For each row, call the old engine on the state and compare with
   `v14/job10e/pre10d_prerefit/readthrough.json`: `at_bat`, `call`, `spot`, `spot_source`, `among`, `label`. All 42
   must match; the script prints `job 10e reproduced: 42 of 42` and stops with an error otherwise (then PARK: the
   base has moved).
4. **The new call** on the same state, same seed, same coach.
5. **Compare, field by field:** pitch, intent, spot, spot source, label (`why.setup.line`), reason line (`why.line`),
   group (`draw.among`), and the close-list line as printed (each close call with its ✔fin / ↺missed / ▶start marks and
   its draw chance to 0.1%, built for both engines the way `v14/job10e/readthrough.js` lines 34-40 build it).
6. **Would the new engine make the same logs?** Also run `build({ E: newE, B: newB })` and print how many of the 28
   made logs differ from the old engine's, and which rows. (On a scratch build: none.) The read-through uses the old
   logs either way; this is a line for the report.

What it writes:
- `v14/READTHROUGH_job10d.md`. Title and intro for revision 17 (aim must fit; one label sentence; the brake; the three
  cuts; the typo). **"Every row is proposed. Drew grades them."** Then the section **"Rows that changed against job
  10e"**: one table line per row where anything in point 5 differs, with what changed, the call before and after
  (pitch, intent, spot) and the label before and after, side by side; then two counts: rows whose **call** changed
  (pitch, intent or spot) and rows whose **label** changed. Then all 42 rows in job 10e's row layout (the situation
  words; the landing-today line; this at-bat's log and where it came from; the call with its spot; the label; the
  close list; the reason line; the notes; the walk option's two lines), each ending with a line
  "Job 10e (before): <call, spot>; label <label or none>; drawn among <group>". No "Filter off" line, no "job 9c"
  line, no "Location detail" line (the field is gone). Keep job 10e's sentence about how the logs were made.
- `v14/job10d/readthrough.json`: one entry per row with the fields job 10e's file has (without the `off_*` and
  `job9c_*` ones) plus `before_call`, `before_spot`, `before_spot_source`, `before_among`, `before_label`,
  `reason_line`, `before_reason_line`, `changed: [field names]`.
- `v14/job10d/changed.md`: the changed-rows table and the two counts, plus for each changed row the close-list line and
  the reason line before and after.

```
node v14/job10d/readthrough.js $START
git status --short v14/READTHROUGH_job10e.md v14/job10e v14/READTHROUGH_job9c.md v14/job9c v14/job9
```

The second command must print nothing.

Then check pass rule 7 against `v14/job10d/readthrough.json`, row by row, and paste the check.

Planner's scratch preview, **not a result** (your run is the record; where it differs from pass rule 7 follow the pass
rules; elsewhere just say so): the call changes on row 27 only. The label changes on rows 1, 11, 15, 17, 18, 26, 27,
28, 29, 30, 37, 38, 41, 42. The group changes on rows 17 and 30 (from "starts" to "all": the fastball's only start is
setup 3, already used against that hitter; row 30 now mixes fastball and curveball). The reason line changes on rows
27 and 30 (the pool changed), 31, 34, 35, 38 (the typo) and 36 (it gains "Up 1, 5th: the score and inning change the
best pitch here. Bottom of the order on deck: that changes the best pitch here."; look for the cause, expected to be
the starting-weight cut, and say what you found). The start marks in the close list change on most rows that have a
fastball in the list.

### Step 6. Tilt and predictability, shown, not judged

Copy `v14/job9c/engines.js`, `tilt.js` and `predictability.js` into `v14/job10d/`. Change only the engine list (job 7
`71cc142`, job 9c `e661f57d`, job 10d working tree), the column labels and the output paths (`v14/job10d/tilt.md`,
`v14/job10d/predictability.md`). First check that job 9c's engine is the old engine:
`git diff --stat e661f57d $START -- app/engine_v14.js app/engine_v14_bundle.json` must print nothing.

```
node v14/job10d/tilt.js
node v14/job10d/predictability.js
```

Put both tables in the report as they come out, next to job 9c's numbers. No rule judges them. Do not call them good
or bad.

### Step 7. The contract, revision 17 (`docs/SPEC_v14_output_contract.md`)

Change exactly these places; plain words; keep the document's style. Where wording is given in quotes, use it.
- **Status line (line 3):** revision 17 (Dec 7, 2026).
- **Section 0, "One run's worth (L)":** drop "the spot rule" from the list of what it is used for.
- **3.1:** drop the words about the spot table telling a sinker from a four-seamer.
- **3.2 step 5, last bullet:** "Location terms are not used by the engine (revision 17; they stay in the bundle)."
- **3.4:** remove the starting weight. "`value = sum over o of chance(o) × WE(after o)`. **Higher is better.**" One
  line: "Revision 17 (Drew, Dec 7): the starting weight is cut."
- **4.2 step 4, Starts:** add condition (e): "(e) **its own aim fits (revision 17, Drew, Dec 7):** the call's intent
  and the spot it will be given (4.3) pass that setup's area test of 3.2 step 5: setup 1 up (spot `up`, `up_in`,
  `up_away`, or intent `chase_up`); setup 2 in (spot `in`, `up_in`, `down_in`); setup 7 high in the zone (spot `up`,
  `up_in`, `up_away`); setups 3, 4 and 9 have no area." Keep the sentence "Shapes that fit are not required (their
  bonus terms add size and steer the spot)."
- **4.2 step 4, the pool, group (2):** "close calls that **go back to a pitch he missed, while his latest swing at
  that HS kind was a miss** (revision 17, Drew): among this hitter's pitches of the call's HS kind this game (any
  pitcher) that he swung at (whiff, foul or in play), the last one was a whiff. Piece 4 itself (3.2 step 3) is
  unchanged." The sentence "When group 2 decides, the label adds ..." becomes: "When group 2 decides, the label is
  "Back to the pitch he missed earlier." unless a door or a finishes sentence comes first (6.1a), and the reason line
  says the draw was made among the close calls that go back to the pitch he missed." In the group's last sentence drop
  "and the starting weight".
- **4.2 step 7:** `missed` = the call is in group 2 (brake included).
- **4.3:** the opening sentence becomes: "For intent `strike` only, never at 2-0, 3-0 or 3-1, and never when the coach
  picked the spot, **in this order.** Revision 17: the same steps give every close call the spot it would get (4.2
  step 4 (e) needs it); the picked call keeps the one worked out for it." Step 3 is kept (Drew, B1: "keep revision
  16's starting spot"); where it says "Starts setup ..." it now reads "Could start setup ... (4.2 step 4, conditions
  (a) to (d))", and its last bullet becomes: "**Neither or both fit:** no spot (no `value_pulled` comparison); the
  call then starts none of setups 1, 2 and 7 (4.2 step 4 (e))." Step 4 becomes: "Otherwise no spot (`null`, "just
  throw a strike"). Revision 17 (Drew, Dec 7): the pro spot table is cut." Remove the sentence about location profile
  terms and the three bullets about the spot table. In their place, one line: "The spot never changes the picked
  call's pitch or intent. Since revision 17 the spot a close call would get decides whether it starts setup 1, 2 or 7
  (4.2 step 4 (e)), so a coach spot or a door can change which close calls the draw is made among."
- **4.6:** no change (None stays the default).
- **Section 5:** the fields stay. Mark as "in the bundle, not read by the engine since revision 17": `spots`,
  `settings.spot_margin_runs`, `settings.spot_min_se`, `settings.setup_start_runs`, each term's `start_share`, and the
  `location` profile terms. The engine no longer refuses a bundle without `setup_start_runs`.
- **Section 6:** `spot_source`: `"pro data"` now only on chase calls. `why.borrowed`: `"chase"`, `"wild pitch"`.
  `why.setup`: remove `location`; `line` is one sentence or null.
- **6.1:** add the two fixed sentences "Of the close calls, this one finishes a setup." and "Of the close calls, this
  one starts a setup."
- **6.1a:** the sentence that starts "`line` = the finishes sentence, then ..." and the last sentence ("Revision 16:
  ... comes last.") are replaced by: "`line` is `null` or exactly **one** sentence (revision 17, Drew, Dec 7: "One
  label sentence"; "door sentence first"): the first that is present of the door sentence, the finishes sentence,
  "Back to the pitch he missed earlier." (only when the missed-pitch group decided the draw), the starts sentence.
  Setup 1's strike finish says "for a strike, low in the zone" only when the call's spot is down (`down`, `down_in`,
  `down_away`); otherwise it reads "Finishes the setup: fastball up, now the off-speed pitch for a strike." (Drew:
  "the sentence with no height when the spot is not down"). `finishes`, `starts` and `door` still name everything the
  call does."
- **Change log:** one entry at the top for revision 17 (Drew, Dec 7) listing the five fixes.

Do not edit `docs/SPEC_v14_frozen_standard_2026-12-02.md`. Its lines 109 and 121 still mention the pro spot table; note
that in the report for the loop manager.

### Step 8. Report, commit, push

Write `v14/REPORT_job10d.md` (below). Then:

```
git add app/engine_v14.js app/engine_v14_test.js app/engine_v14_bench.html docs/SPEC_v14_output_contract.md
git -c user.name=Claude -c user.email=noreply@anthropic.com commit -m "V1.4 job 10d: five engine fixes (contract rev 17) - a setup start needs the call's own aim to fit; one label sentence; missed-pitch brake; starting weight, location hint and pro spot table cut; 'finishes' typo; tests 39-45"
git add v14/job10d v14/READTHROUGH_job10d.md v14/REPORT_job10d.md
git -c user.name=Claude -c user.email=noreply@anthropic.com commit -m "V1.4 job 10d: read-through (42 rows with at-bat logs, proposed), changed rows, tilt, predictability, report"
git status --short
git diff --stat $START -- app/engine_v14_bundle.json app/engine.js v14/bundle
git push origin feat/v14-partner
```

Add this session's attribution lines to every commit message. `git status --short` before the push must show nothing
under `app/`, `docs/` or `v14/` except `v14/loop/` (which you leave alone). The `git diff --stat` must print nothing.
Never `git add -A`. No force-push. If the push is rejected because the loop manager pushed meanwhile: `git fetch`, and
if the incoming commits touch only `v14/loop/` or `docs/PROMPT_*`, run `git pull --rebase origin feat/v14-partner` once
and push again. Anything else: PARK.

## Tests to add (numbered from 39)

Use the file's own helpers (`sit`, `P9`, `logEntry`, `aimEntry`, `startsOf`, `finOf`, `fixtureBundle`, `drawPool`,
`randomSituation`). Fixed seeds. Each test returns a short count line like the others.

- **39, fix 1, fixed cases.** Every line of "What this does" under fix 1, with `startsOf` (it takes a coach as its
  fourth argument). And through `call_v14`: a picked untagged fastball strike with no coach spot and no door has a
  label that says neither "fastball in" nor "fastball up"; the two tagged cases (search counts and seeds for a picked
  fastball strike; at 0-0 one is found within seeds 1-60): FB `rides` + CB `12-6` -> spot `up`, source `setup`, starts
  1 and not 2; FB `runs` + SL `sweeper`, same side -> spot `in`, source `setup`, starts 2 and not 1.
- **40, fix 1, 20,000 random situations** (test 38's generator with its tags and aims, a new seed): for every picked
  call, with `st` = its `starts` in `draw.close`: `st` includes 1 only if the call's spot is `up`, `up_in`, `up_away`
  or its intent is `chase_up`; includes 2 only if the spot is `in`, `up_in`, `down_in`; includes 7 only if the spot is
  `up`, `up_in`, `up_away`. Check the same for every close call that is not picked, as far as its spot is known
  without the engine: a chase intent's spot is the intent; a coach spot is the coach's. Count how many calls start
  each setup.
- **41, fix 2, one sentence.** Over the same kind of 20,000 situations: `why.setup.line` is null or equals exactly one
  fixed sentence (allowing "(he's seen this one)" on a finishes or starts sentence); list the fixed sentences in the
  test (the eight finish sentences, the no-height one, the six start sentences, the two door sentences, the missed
  one). In the same loop: a door sentence only when `why.setup.door` is set; when `why.setup.door` is set the line is
  the door sentence; a "low in the zone" line only when the spot is `down`, `down_in` or `down_away`. Report (a count,
  never a failure): how many lines are the setup 4 start sentence, and in how many of those the two pitches before the
  call in this at-bat, by this pitcher, were already off-speed. Fixed cases:
  (i) read-through row 38's log (curveball called, changeup chase down ball, then a fastball strike that finishes
  setup 4 and starts setup 3): the line is the setup 4 finish sentence alone;
  (ii) row 28's log (slider called, slider chase-down whiff, 0-2; the slider chase-down is picked from the
  missed-pitch group and also starts setup 4): "Back to the pitch he missed earlier." alone;
  (iii) row 42's log (fastball aimed in, called; slider to a left-handed hitter at 0-1): the back-door sentence alone,
  with `why.setup.finishes` still `s2_base_strike`;
  (iv) a 3-1 call that finishes `s1_base_strike` with no spot (test 32's 3-1 case): the sentence without "low in the
  zone"; test 32's 2-1 case with spot `down`: the sentence with it;
  (v) the 2-1 case again with a coach spot: `down_away` -> the sentence with "low in the zone"; `up` -> without it.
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
- **45, fix 5, the typo.** A fixed case whose reason line ends "... Of the close calls, this one finishes a setup."
  (read-through row 35's situation: a fastball aimed in, called, then 0-1) and one that reads "... this one starts a
  setup." (find one by search over counts and seeds). No reason line over the pool and 2,000 generated situations
  contains "finishs" or "finishe a". The engine file does not contain "finishs".

## Run time

Guard: seconds. Each full test run: 2 to 3 minutes (three runs). Read-through, tilt: seconds. Predictability: under a
minute. Total compute: under 15 minutes. If any single step runs past one hour, stop and PARK.

## The report: `v14/REPORT_job10d.md`

Plain words. Short. Answer first. Nothing is called done, fixed or verified unless its command ran in this session and
its output is pasted. Shape (copy `v14/REPORT_job9c.md`):

1. **The answer:** the starting commit. For each of the five fixes, one or two lines: what changed, shown on a
   read-through row. Then: how many of the 42 rows changed call (pitch, intent or spot) and how many changed label.
   Then: tests, guard, bundle hashes before and after.
2. **For Drew to look at** (plain facts, no grades): every changed call (row 27 is expected), with its close list
   before and after; whether a fastball still narrows the draw by "starting" setup 3 (which has no aim), and on which
   rows; the rows where the group changed; that a coach spot or a door can now change which close calls the draw is
   made among (through fix 1), with a row or a test case that shows it; how often the missed-pitch group decides now
   against job 9c (test 38's counts, before and after); test 41's count for the setup 4 start sentence on a third
   off-speed pitch in a row; row 36's new reason-line sentences and their cause; whether the pro table cut changed
   any spot.
3. **The rulings the job ran with:** B1, B2, B3, the meaning of "cut", C1, each with its `RULINGS.md` line quoted.
4. **What changed (contract revision 17):** the list from step 7.
5. **Tests:** the guard output; `test_first.txt`'s failing lines for the new tests; the final run (the report lines of
   tests 16, 19 and 20 may be left out, the `ok` lines may not); the bundle hashes before and after and the empty
   `git diff --stat`; the `1,1,1` line of step 2.
6. **Existing tests changed:** each one, with its reason.
7. **The expected sentences (pass rule 7):** the table, with what each row shows, pasted from the check.
8. **Tilt and predictability:** the tables, job 7 / job 9c / job 10d. Shown, not judged.
9. **Decided by the loop:** the seven entries from "Already decided by the loop" and every choice you made yourself:
   what was open, what was chosen, why it is the closest to the existing code and contract, file and line.
10. **Anything not done exactly as written, and readings taken.** Include the note about the spec's lines 109 and 121,
    any line number that had moved, and whether the new engine would make the same at-bat logs (step 5, point 6).
11. **Last section, every changed read-through row.** One table, one line per row of `changed.md`: row number,
    situation, what changed, the job 10e call (pitch, intent, spot) next to the job 10d call, the job 10e label next
    to the job 10d label. Every row "proposed". The loop's summary is written from this table, so leave no changed row
    out.

## Output

Return to the loop manager: the starting commit and the commit hashes; the last line of the test run; the two bundle
hashes (before, after); the count of rows whose call changed and whose label changed; the table of section 11; the
"Decided by the loop" list; and anything parked. If you parked, return only the PARK message described above.
