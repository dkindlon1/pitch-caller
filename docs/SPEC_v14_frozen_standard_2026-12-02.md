# V1.4 standard: a blend of pitching logic and data

**Status: DRAFT, revision 14 (Dec 5, 2026, night). Not frozen. Nothing built.** Revision 8 adds Drew's Dec 5 evening calls (win chance; the other team's hitters). Before that: Revision 7 adds the job 1 result and the details
the contract needs. One fresh reviewer checked it with the contract and the job 2 and job 3 prompts on Dec 5; its findings
are applied. The fixed text has not been re-reviewed. Decisions marked *proposed* were made by the planner on Drew's
instruction (Dec 3, 23:38: "I gave you a direction and goals so do it"; Dec 5: "yes do all of that"); Drew can overrule any of them.

The output contract (`SPEC_v14_output_contract.md`, revision 12) is the detailed version of sections 2 to 5. The old
core4 prompt is out of date and is not used.

## 1. The goal (Drew, Dec 3)
- The best pitch for a successful outcome **now, for the at-bat and for the game, "just like a normal pitching coach thinks."**
- **"A mix of logic and research that's been baked into the engine, but then also math that predicts the best pitch."**
- **"Not about fully relying on one or the other but about blending the two."**
- **"It can be deterministic, but I want to avoid it being predictable."** If it's the best pitch, throw it.
- Success is winning the game (runs, weighed by the score and inning), never matching how often real pitchers throw a pitch. HS / travel only for V1.4. Keep it simple.

## 2. How the engine decides

**2.1 The reward: our chance of winning the game** (Drew, Dec 5: "What does a great pitching coach think about?").
The worth of a situation is our winning chance from there, given the score, the inning, home or away, the count, outs,
runners, who is batting and who is on deck. It is built from HS data (2022 and 2023): the chances of each number of
runs in the rest of the half-inning, and a win table for 7-inning games.

    value of a call = sum over outcomes of  chance of that outcome x (winning chance in the situation it leads to)

Outcomes: ball, called strike, swing and miss, foul, ball in play, hit-by-pitch. Each count's worth already contains the
rest of the at-bat, so "this pitch, the at-bat and the game" are one number. A ball in play is worth what balls in play
in that count, outs and runners were worth in HS data. Hard or soft contact is added only when the app's own logs have it.
Up big, a walk costs little and a homer costs little; tied late with a runner on third, one run is most of the game.
The margins for "close" and for spots are scaled by one run's worth at that moment, so variety behaves the same as before.

**2.2 The base.** One table of outcome chances for HS by count and pitch type, pulled toward this pitcher's own rates and
this hitter's own rates as their evidence grows (job 1's model B). A pitcher's starting point is his entered grades; his logged history takes over
as it grows. Thin evidence is pulled gradually; there is no cutoff.
- **The hitter (Drew, Dec 5):** his lineup spot sets where he starts (top 1–2, heart 3–5, bottom 6 and later, measured in
  HS data); the app's 1–5 hitter grades adjust it, with 3 meaning "not graded" (*proposed*, Drew signs: contact 4–5 or 1–2
  moves his whiff and contact chances to the best or worst group; eye moves his ball chances the same way, if Drew wants
  eye used; power moves what his ball in play is worth); his own logged record against us takes over as it grows.
- **The on-deck hitter:** his group changes what the situation is worth once this at-bat ends, so walking a dangerous
  hitter costs less with the 9-hole hitter up next. The coach's pitch-around button stays as the override.
- **The walk option (Drew, Dec 5):** when putting the hitter on is worth as much as the best pitch, the screen shows "walk
  him" as an option with the reason (for example, loads the bases for a force at every base). The engine never calls it;
  the coach decides, like pitch-around.
- **A decided game** (one run moves the winning chance by less than 1 point) ranks pitches by expected runs instead, so a
  blowout doesn't turn into random calls (*proposed*).
- *Proposed:* the **strike grade** sets where his ball rate with that pitch starts, and the **confidence grade** sets where
  his swing-and-miss rate starts. One grade point = half the real spread between HS pitchers with that pitch, measured in
  job 2; 5–6 is about average. Velocity is entered and shown but is not in the math (piece 9 failed).
- *Proposed:* HS data has only five pitch types, so the app's sinker and cutter count as fastballs and a splitter as a
  change-up in the math. Shape still matters for the suggested spot (section 4).

**2.3 The pieces of logic.** Each piece in section 3 is **one stated shift to one named outcome.** The data cannot add a
shift that is not on the list.

**2.4 The blend.** For each piece that passed job 1's pass rule:
- the **research size** counts as **5,000 pitches of evidence** (an assumption);
- the **measured size** from HS data counts as the pitches it was measured on, **if it held up** (same direction and at
  least half the size on a season it was not fitted on);
- a piece where research gives only a direction and the data cannot measure it is **not in the engine** until one of them gives a size.
- *In practice (job 1):* the two pieces that passed were measured on about 900,000 pitches each, so their measured sizes
  decide; the research size barely moves them, and the bundle does not carry it.
- Pieces that failed job 1's pass rule are out of the math (section 7). **Open for Drew:** piece 6 missed the 1-point
  size bar by 0.02 points in one season and held up otherwise; job 1's report left whether that bar applies to it to Drew.
  Until he says otherwise it stays out, as the rule set beforehand says.

**2.5 Picking the call.**
1. Coach choices narrow the options first: pitch-around with first base open, a picked spot, "off today," shake-off (not
   the very next call). A manual entry is logged and built on. Then the engine works out the call. Nothing changes it afterwards.
2. **Pitch and intent are chosen together.** Intent is **strike**, or a **chase up, down or away** (Drew's three HS
   chase targets), because a chase slider and a strike slider have different chances. A chase pitch is meant to miss the zone
   (Drew); it is judged on the misses it gets against the balls it risks. A strike call uses the HS chances as they are; a
   chase call changes them by pro numbers for pitches **aimed** at the chase spot with a pitcher's normal misses, against
   pitches aimed in the zone with the same misses (Drew, Dec 5), labelled borrowed. A high fastball meant for a strike is a
   strike call with spot "up," not a chase.
3. **Hard rules (Drew): no chase at 3-0 or 3-1; at 2-0, 3-0 and 3-1 the intent is strike, no spot.** Pitch-around with
   first base open overrides both (Drew: coach's choice wins), and then only chase calls are made. A coach-picked spot in
   the zone is allowed at those counts; a coach-picked chase spot there needs pitch-around.
4. At those three counts pitches are compared by their values, which already hold this pitcher's ball rate with each
   pitch and today's results. No rule favours the fastball. A breaking ball is called there when its value says so (Drew).
5. **The best call is found. Any call within 0.010 runs of it (in winning chance: 0.010 × one run's worth right now) is "close."** If nothing is close, the best call is made. If
   some are, one is drawn, weighted by how close it is (the best gets the most; a call right at 0.010 gets none). The draw
   uses a logged seed and **the odds are logged**. The 0.010 is the engine's margin from version 0.8, kept as a stated assumption.

**2.6 Your own logs.** Every call, its odds and its result are logged. Because close calls are drawn at known odds, logged
games are a fair comparison between those calls. As logs grow, the blend leans on them (Drew).

## 3. The pieces of logic
Sources: the Nov 12 research doc, the Dec 2 logic review, the Dec 2 data tests and job 1 (spec 7a).

| # | Piece | In V1.4's math? | Why |
|---|---|---|---|
| 1 | Breaking balls land for strikes less often early and behind | Yes, inside the base table | The count-by-pitch-type table holds it |
| 2 | What's working today | **Yes, measured size** | Passed job 1 (about 2.6 points fewer balls) |
| 3 | Same pitch twice; second fastball in a row | No | Job 1: +0.4 points, under the bar |
| 4 | Go back to the pitch he missed | **Yes, measured size** | Passed job 1 (about 2.5 points more misses) |
| 5 | The more he has seen a pitch today, the better he hits it | **No** *(changed Dec 5, proposed)* | Job 1: under 0.2 points in HS data. The research size is about hard contact, which the six outcomes do not separate, so it has nowhere to act |
| 6 | Late on the fastball: stay hard (coach tap) | Note only | Job 1: 0.02 short of the bar; the tap shows a note |
| 7 | Out front on off-speed: stay soft (coach tap) | Note only | Was to borrow piece 6's size; piece 6 is out |
| 8 | Crowds the plate: fastball in (coach tap) | Note only | Research gives a direction only |
| 9 | Change-up works off the speed gap | No | Job 1: the sign flipped between seasons. The research gives a useful band, not a size on misses |
| 10 | Two strikes: chase pitches work; 2-2 lean to the zone; 0-2 don't hit him | **Yes, borrowed** | The chase-intent shifts by count group from Single-A data carry it |
| 11 | Ball in the dirt with runners on is risky | **Yes, borrowed** | A wild-pitch cost on chase-down calls with runners on (MLB rates) |

**Already inside the reward table:** strike one matters most; behind in the count a ball costs most; runner on third
under two outs favours a strikeout or popup; a double play favours a ground ball.

**Spot ideas from the research** (break away from the hitter, not toward his barrel; fastball shape decides where it
plays; away from the side he hit hard; setups by shape pair) are **not coded one by one** in V1.4. The pro spot table,
kept by the app's own pitch kind (four-seam, sinker, cutter, slider, curve, change-up) and by same or opposite side,
carries what it can of them. Shape tags are not used, because the existing tagger judges off-speed pitches against the
main fastball, which Drew removed. "Away from the side he hit hard" needs the location tap and waits for logged games.

**Not in V1.4:** "predictability costs strikeouts" as a number (2.5 handles it); swing path; fatigue and pitch count;
holding runners; velocity; everything Drew removed earlier (floors, caps, tap cap, humility dial, 72% rule, mashed,
fouled-straight-back, velocity-today, the caution margin, the solved hitter game, the 98-row test).

## 4. The spot
After pitch and intent are chosen:
- a chase call's spot is its direction;
- a strike call gets `up`, `down`, `in` or `away` (relative to the hitter) only when the pro spot table says it is better
  than "anywhere in the zone" by more than 0.010 runs **and** more than 2 standard errors (a real statistical advantage);
  otherwise no spot ("just throw a strike");
- never at 2-0, 3-0 or 3-1; never changes the pitch or intent; labelled "from pro data." Exact corners are coach picks only.
One optional tap for where the pitch went starts building HS location data.

## 5. What the coach enters
Per pitch, required: the result. Optional: hard or soft contact; "late"; where it went. At-bats start and end from the
app's lineup flow. Per pitcher: each pitch's type, shape tag from a short list, velocity, strike grade, confidence grade.

## 6. Build
One engine, written once in JavaScript (`app/engine_v14.js`). Desktop tests run that same code. The data file it reads
(the bundle) is built in Python on the desktop. No second copy of the engine.

## 7. How it is checked, and what is claimed
- **Job 1** (done, 7a): which pieces forecast better on HS data.
- **Job 2:** data checks first (one id = one person and at-bats in game order are gates; lineup-spot coverage is
  reported), then the bundle. It first commits
  this spec, the contract and the plan to the repository, because the repository's copies are old.
- **Job 3:** tests first, then the engine; a read-through page Drew grades.
- **One check on 2024** (plan step 5): prediction of pitch outcomes with tables fitted on 2022–2023. One run, written down first.
- Tests are written before the engine. Each job prompt is checked by a fresh reviewer before Drew runs it.
- 2026 stays sealed. 2024 and 2025 HS have been looked at before; 2024 is used once more, in plan step 5.
- Old-game replays cannot prove the engine is better and are not used as proof.
- **Coach-logic checks (Drew, Dec 5: "the number one thing is logic and how a pitching coach thinks"):** a fixed set of
  situations where any good pitching coach knows the answer (for example, never a chase pitch at 3-2 with the bases loaded
  in a close game). They are checks, not rules: when one fails, the cause is found and fixed in the data or math, or
  reported to Drew. A rule is never added to force the answer.
- What can show it: logged games with logged odds (2.6), over many games.
- The product says "not yet shown to beat a coach's calling" until the logs show it.
- Drew's blind set (alone, 26 of 40) is reported as a check that he agrees with the calls.
- Nothing touches production without Drew's go.

## 7a. Job 1 result (run Dec 4, 2026, about 23:00, on Drew's desktop; HS 2022 and 2023 only; "not fresh data")
Source: `v14/REPORT_job1.md` (commit 1f955f3), read by the planner on Dec 5.
- **Passed (forecast better in both season splits and beat their dummy checks):** piece 2, working today (ball rate about
  2.6 points lower); piece 4, back to the pitch he missed (miss rate about 2.5 points higher). Refit together, each moved
  less than 0.1 point, so they do not overlap.
- **Failed the pass rule set beforehand:** piece 3 (+0.4 points); piece 5 (under 0.2 points); piece 6 (about 1.0 point,
  0.02 short in one split); piece 9 (the sign flipped between splits).
- **Not testable on this data:** pieces 7, 8, 10, 11.
- **Size of everything:** knowing the pitcher and hitter improved the forecast by about 0.09%; pieces 2 and 4 together
  added about as much again. Most of what happens on a pitch is not predictable from the data.
- **Only about a third of pitches come from pitchers seen in the other season.** Among known pitchers and hitters the gain
  was about three times larger, so the app's own logs matter.
- **V1.3's HS table forecast worse than the plain count-by-pitch-type table.** Not like for like. Also: main and production
  never received V1.3; the app still carries v1.1-era engine data.
- **Not checked by the job:** whether a player id means the same person in both seasons; whether the at-bat index runs
  in game order. Job 2 checks both before anything is built.
- **What V1.4's math is built from:** the runs table; the base table pulled toward the pitcher and hitter; pieces 2 and 4
  at their measured sizes; the borrowed chase-intent shifts (piece 10) and wild-pitch cost (piece 11); the hard rules.
  Pieces 3, 5, 6, 9 are out of the math. Pieces 6, 7 and 8 stay as coach taps that show a note, until logged games can size them.
  *(Revision 6 kept piece 5 at a borrowed research size; changed Dec 5, see section 3.)*

## 8. Stated assumptions (numbers nobody measured; Drew can change them)
Research size worth 5,000 pitches; "held up" = same direction and at least half the size; close = within 0.010 runs; a
spot needs more than 0.010 runs and 2 standard errors; grade 5.5 = average, one point = half the real spread; today blended
with 4 average pitches; a shake-off counts as one non-strike for 10 pitches; chase = within 1 ft above or beside the zone, or anywhere below it, in pro
data; a strike call uses HS chances unchanged; batting groups 1–2 / 3–5 / 6+; the grade-to-group pairing (contract 2.1a); a decided game below 1 point of winning chance per run;
7-inning games with plain extras; thin cells pulled with 50 plate appearances (run tables) or 300 pseudo-pitches (pro tables); job 2's data-check bars.

## 9. Known limits
- HS has no location data. Chase intent and every spot are borrowed from pro data, and they use where the pitch landed
  as a stand-in for where it was aimed.
- Almost all the research is MLB. HS pitchers and hitters differ, and nobody has measured by how much.
- HS data does not split fastball types, so a sinker and a four-seamer get the same chances.
- Where one call is best by more than 0.010 runs it is made every time in that situation and can be charted.
- Pitchers choose pitches for reasons the data does not record, so every measured size carries that bias.
- The win table assumes two average HS teams; it does not know your team or theirs beyond the batting groups. HS
  extra-inning rules (runner on second) and run rules are not in it.
- The on-deck hitter is known only by his group and matters once this at-bat ends; while the at-bat goes on, the worth
  of each count uses this hitter's lineup group. The hitter after the on-deck hitter is treated as average.
- Many HS showcase games end early on a time limit; the win table assumes a full 7 innings.
- Nothing here can prove an edge before games are logged.

## Change log
- Dec 3, revisions 1–6: see project history.
- **Dec 5 night (revision 14, Drew):** walk-option reasons completed (contract 4.4a); the one 2024 check is job 7.
- **Dec 5 night (revision 13, Drew after job 5):** check 7 accepted (low pitches put in play cost 0.003–0.006 runs, under the
  close margin); intentional-walk spots count as correct, shown to the coach as a walk option with its reasons.
- **Dec 5 night (revision 12):** chase calls judged as aimed with normal misses; coach-logic check 7 is "chase pitches don't
  get hit harder"; the last-inning intentional-walk spots count as correct (Drew).
- **Dec 5 night (revision 11, after job 3's read-through):** coach-logic checks added to section 7; decided game = a run worth
  less than 1 point of winning chance; counts valued with this hitter at the plate.
- **Dec 5 night (revision 10):** the contract is revision 8 (power groups by extra-base hits); job 3 starts with a short
  bundle rebuild that also corrects the grade-slope noise formula.
- **Dec 5 night (revision 9):** run-table smoothing written as 50 plate appearances, matching job 2 (job 2 found the mismatch).
- **Dec 5 evening (revision 8, Drew: "add all 4"):** the reward is the chance of winning the game; the hitter's lineup spot,
  opponent grades and past record, and the on-deck hitter's group, are in. Not yet reviewed.
- Dec 4, about 23:10: section 7a added with the job 1 result.
- **Dec 5 (revision 7, after one fresh review):** grades are the pull's starting point (no 20-pitch rule); strike calls use
  HS chances unchanged and chase calls use pro chase-versus-zone ratios; pitch-around = chase calls only; value stated as
  runs for the rest of the inning, and piece 6 and that choice put to Drew. Earlier the same day: piece 5 taken out of the math (proposed; HS measured it near zero and its research size is about
  contact quality the six outcomes don't separate); piece 9's removal explained; intent now has three chase directions;
  runs table built from HS data; grade mapping and confidence grade's role written (proposed); pitch-type mapping
  written; spot rule made concrete; jobs 2 and 3 named. No new results.
