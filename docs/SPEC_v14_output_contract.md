# V1.4 engine: what goes in, what comes out, what the data file holds

**Status: DRAFT, revision 28 (Dec 11, 2026). Not frozen.** (The repository's copy went from revision 12 to 14: revision 13
was not written here; see the change log.) It goes with
`SPEC_v14_frozen_standard_2026-12-02.md` **revision 14** and the job 1 result (spec 7a). This contract is the detailed
version of spec sections 2 to 5: for anything about inputs, math or outputs, **this contract wins**; for goals and rulings,
the spec and Drew's most recent ruling win. Revision 6 adds what Drew asked for on Dec 5: the value is the chance of
winning the game, and the engine knows the hitter's lineup spot, his opponent-database grades, his past results, and who
is on deck. A second fresh review of revision 6 found blockers; this text has its fixes and the reviewer's simpler
value tables. The fixed text has not been re-reviewed.

*Proposed* = the planner's choice, not signed by Drew. Every proposed number is also in spec section 8.

## 0. Words used here
- **Call** = one pitch plus one intent. **Intent** = `strike`, or a chase in one direction: `chase_up`, `chase_down`, `chase_away`.
- **Value of a call** = our chance of winning the game after this pitch, given the chances of each outcome, the score,
  the inning, the count, outs and runners, who is batting and who is on deck. A second fresh review of revision 6 found blockers; this text has its fixes and the reviewer's simpler
value tables. The fixed text has not been re-reviewed. **Higher is better.**
- **One run's worth (L)** = how much our winning chance drops if the other team scores one more run from here. It turns
  "runs" into "winning chance" for the close rule and the borrowed pro numbers.
- **Close** = a legal call whose value is within 0.010 × L of the best legal call (the same as 0.010 runs at this moment).
- **Batting group** = where a hitter plays like he bats: `top` (spots 1–2), `heart` (3–5), `bottom` (6 and later),
  or `any` (unknown).
- **Decided game** = one run changes our winning chance by less than 1 point (0.01): the game is out of reach either
  way. Then the engine ranks by expected runs instead (3.4), like a coach who just pitches for outs.
- **Bundle** = the one data file the engine reads (section 5), built on the desktop in Python. The engine is JavaScript.
- **Borrowed** = the number comes from pro data or research, not HS data. The coach screen labels it.
- **Outcome order, everywhere** (the same as job 1's code `v14/job1/run.py: OUTC`): `ball, hbp, called, whiff, foul, inplay`.
  The bundle states it in `outcomes`, and the engine refuses a bundle with any other order.

## 1. The functions
```
call_v14(situation, bundle, seed, coach)  ->  result
summarize_history(pitches, bundle)        ->  history summary (2.3)
```
One JavaScript file, `app/engine_v14.js`, for browser and Node. It reads nothing except its inputs: no clock, no
`Math.random`, no files, no environment, no globals. The same inputs always give the same result. V1.3's `app/engine.js` is not touched.

## 2. What goes in

### 2.1 `situation`
```
situation: {
  count:  { balls: 0-3, strikes: 0-2 }
  outs:   0-2
  bases:  { first: bool, second: bool, third: bool }
  inning: whole number >= 1
  we_are_home: bool                // we pitch in the top half when home
  score_diff: whole number         // our runs minus theirs
  hitter:  { id: text, hand: "L" | "R" | "S",
             lineup_slot: 1-20 | null,                             // spot in the batting order (travel lineups can run long)
             opp_grades: { contact: 1-5 | null, power: 1-5 | null, eye: 1-5 | null },   // the app's hitter grades; 3 or null = not graded
             history: history summary | null,                      // his logged pitches against us in earlier games
             taps: { late_fastball: bool, out_front_offspeed: bool, crowds_plate: bool } }   // notes only (4.5)
  on_deck: { lineup_slot: 1-20 | null, opp_grades: { contact: 1-5 | null, power: 1-5 | null, eye: 1-5 | null } } | null
  pitcher: { id: text, hand: "L" | "R",
             arsenal: [ { name: text, kind: "FB" | "SI" | "FC" | "SL" | "CB" | "CH",
                          shape: text | null, velo: number | null,          // logged and shown; not in the math
                          strike_grade: 1-10 | null, confidence_grade: 1-10 | null } ],
             history: history summary | null }
  game_log: [ { pitcher_id: text, hitter_id: text, pitch: name, kind,
                result: "ball" | "hbp" | "called" | "whiff" | "foul" | "inplay",
                source: "engine" | "manual", shaken_off: [name],
                aim: { intent: "strike" | "chase_up" | "chase_down" | "chase_away", spot: location | null } | null,
                inning: whole number >= 1 | null } ]                // rev 15: the inning the pitch was thrown in
                                                                    // every pitch our side threw THIS game, in order
  shaken_off_now: [name]
}
```
- **Ids are never null.** For a player with no database id, the app makes a per-game id (for example `"slot-3"`).
- **Switch hitter (`"S"`)** bats from the side opposite the pitcher's hand.
- `game_log` holds every one of our pitchers, because piece 4 counts what this hitter missed against any of them today.
- **`aim` (revision 14, Drew, Dec 7):** where the pitch was aimed, for the setups (3.2 step 5). The app writes the call's
  intent and spot for an engine pitch and the coach's spot for a manual one. Missing = `null` = no area.
- **`inning` (revision 15, Drew, Dec 7):** the inning the pitch was thrown in, for the "not working" test of 4.2 step 4.
  The app does not yet log innings per pitch; missing = `null` = the current inning.
- An unknown kind, an empty arsenal, or an impossible count, out, base, inning or score gives a clear error, never a guess.
  A game that is already over (for example the home team leading after the top of the 7th or later, or leading in the
  bottom of the 7th or later) is an error.
- V1.4 games are 7 innings, with plain extra innings (no runner placed on second). A different game length is not
  supported yet, and the result says so.

### 2.1a Batting groups (proposed pairing; Drew signs it)
- **Lineup spot** sets the group: 1–2 `top`, 3–5 `heart`, 6 or later `bottom`; no spot = `any`.
- The app's grades are 1–5 and default to 3, so **3 or blank means "not graded": use his lineup group.** 1–2 and 4–5 move him:
  - **Contact** → his called-strike, whiff, foul and in-play chances: 4–5 use `contact_high` (the group that whiffs least
    in HS data), 1–2 use `contact_low` (the group that whiffs most);
  - **Eye** → his ball and hit-by-pitch chances: 4–5 use `eye_high` (the group that takes the most balls), 1–2 use
    `eye_low` (the fewest). *Drew decides whether Eye is used at all;*
  - **Power** → what his ball in play is worth: 4–5 use `power_high` (the group whose balls in play go for extra bases most
    often), 1–2 use `power_low` (least often). Not "runs after the ball in play," which mostly measures who bats next.
- Job 2 measures which group is which. This borrows the measured size of lineup spots for a coach's grade, because HS
  data has no grades.
- **On deck:** his lineup spot sets his group, and his power grade moves it the same way. It is used for one thing only:
  what the situation is worth once the current at-bat ends (3.4).

### 2.2 `coach`
```
coach: { pitch_around: bool, off_today: [name], spot: location | null }
```
- **Coach choices narrow the legal calls before values are compared. Nothing changes a call after it.**
- `pitch_around`: acts only when first base is open. Then **only chase intents** are legal, at every count. With first base
  occupied it is ignored and the result says so.
- `off_today`: those pitches are not legal for this call, unless none would be left; then it is ignored and the result says so.
- `spot`: the coach picked where; the engine picks only the pitch. A strike-zone spot (`up`, `down`, `in`, `away`, or a
  corner) means intent `strike`. A chase spot means that chase intent. **At 2-0, 3-0 and 3-1 without pitch-around, a
  chase spot is refused with a clear error** ("chase spots at 2-0, 3-0 and 3-1 need pitch-around"); the app shows it and
  the coach can enter the pitch manually. **Revision 23 (Drew's answer, Dec 10, option (b)): when a walk forces in a run
  (bases loaded with three balls) a chase spot is ignored**: the call is the best strike pitch (4.2a), aimed at the zone
  with no spot, `why.coach.spot_used` is false and `why.notes` carries exactly "Chase spot ignored: a walk forces in a
  run." At 3-0 and 3-1 the error above still comes first and stays as it is, so the note shows at 3-2. A zone spot still
  shows as usual. (Pitch-around never acts here: first base is occupied.)

> Drew's answer, Dec 10: option (b). With the bases loaded and three balls, if the coach picks a chase spot, the engine
> ignores it with the note "Chase spot ignored: a walk forces in a run." and still calls the best strike pitch. Test 20
> stays unchanged. (If a coach really wants a chase pitch there, he uses a manual entry, as already built.)

- **Manual entry** (coach picks pitch and spot): the app does not call the engine. It writes the pitch to `game_log`
  with `source: "manual"`. The next call builds on it like any other pitch.

### 2.3 History summary
`summarize_history(pitches, bundle)` turns logged pitches from earlier games (each with `kind`, `count`, `result`) into
```
{ by_kind: { <HS kind>: { n, O: [6], E: [6] } }, all: { n, O: [6], E: [6] }, bundle_hash }
```
O = outcome counts; E = what the base table expected for those pitches in their counts. The app recomputes it when the
bundle hash changes. Pitchers use `by_kind`; hitters use `all`. A summary with a different `bundle_hash` is an error.

### 2.4 `seed`
A whole number from 0 to 4,294,967,295. **Required.** The app makes it (any random source) and logs it. A missing seed is an error.

## 3. How a call is worked out

### 3.1 Pitch kinds (proposed)
HS data records four named kinds plus "other". FB, SI, FC → `Fastball`; SL → `Slider`; CB → `Curveball`; CH (including a
splitter) → `Change-Up`. So a sinker and a four-seamer get the same chances in the math.

### 3.2 Outcome chances for a call
For pitch *p* (HS kind *t*), intent *i*, count *c*. "Rescale" = divide the six numbers by their sum.
1. **Base:** A(c, t) from the bundle (six chances).
2. **Pull toward this pitcher and hitter, with grades as the starting point** (job 1's model B, with one change):
   - pitcher: `rho_p,o = r_o + w_o (O/E − r_o)`, `w_o = n / (n + k_o)`, from his summary for kind *t*;
   - `r_o` = the grade starting point (3.3); with no grades, `r_o = 1`, which is job 1's formula exactly;
   - hitter: `rho_h,o = q_o + w_o (O/E − q_o)` from his `all` summary, where `q_o` is the bundle's ratio for his batting
     group (2.1a: ball and hbp from his eye group, the other four from his contact group). Group `any`: q = 1, which is
     job 1's formula exactly;
   - no history: n = 0, so rho_p = r and rho_h = q;
   - `raw_o = A_o × rho_p,o × rho_h,o`, then rescale.
3. **Pieces 2, 4 and 6 together** (job 1's `shifted`, exactly): add `beta_2 × x_2` to the log-odds of `ball` and
   `beta_4 × x_4 + beta_6 × x_6` to the log-odds of `whiff` (piece 6's shift adds to piece 4's when both apply; each
   chance clipped to [1e-12, 1 − 1e-9] first), then **one** rescale.
   - **Piece 2, what's working today:** `x_2 = logit((s + 4 m_t) / (n + 4)) − logit(m_t)`. s of n = this pitcher's strikes
     / pitches of kind *t* earlier in this game (strike = called, whiff, foul or inplay). m_t = bundle's HS strike rate
     for *t*. n = 0 gives x_2 = 0.
   - **Revision 26 (Drew, Dec 11, step B, ruling 1): piece 2's size is twice the measured one.** Drew's ruling, word for
     word: "1. Today's results: 2× the measured size, at every count, since today's results feed every pitch's value."
     The shift on the ball log-odds is `beta_2 × x_2` with `beta_2 = settings.today_scale × pieces.p2_ball` (5;
     `today_scale` = 2, a coaching number; `p2_ball` stays as job 1 measured it). The same size is used everywhere piece 2
     is used: here (every pitch's chances, so every count and every value) and in 4.2a's strike measure. The blend
     (pseudo-count 4), the clip and x_2 itself are unchanged; 4.2's "working today" test for setups (the sign of x_2
     from thrown pitches) has no size and is untouched.
   - **Shake-off (spec 8, Drew signed):** each shake-off of a pitch of kind *t* adds one pitch to n (and none to s). It
     stays in n for the next 10 pitches this pitcher throws after the shake-off, then drops out. It counts even if no
     pitch of kind *t* has been thrown yet.
   - **Piece 4, back to the pitch he missed:** x_4 = 1 if this hitter whiffed at a pitch of kind *t* earlier in this game,
     from any of our pitchers; else 0.
   - **Piece 6, late on the fastball (revision 18; Drew, Dec 7, E1):** x_6 = 1 if the last logged pitch of this at-bat
     (this at-bat as in step 5) was a fastball (FB, SI or FC) with result `whiff` or `foul`, from any of our pitchers, and
     this pitch's kind *t* is Curveball, Slider or Change-Up; else 0. It lasts that one pitch. Definition: job 1
     (`v14/job1/run.py:97-104`); size: job 1's fit of this piece alone on HS 2022 and 2023 together. Drew, Dec 8,
     ruling 4: "Off-speed after a fastball whiff or foul: keep the measured effect (about -1 point on the off-speed whiff
     chance) in at its measured size."
4. **Chase intent (pieces 10 and 11, borrowed):** `strike` changes nothing (the HS base table is HS pitchers mostly trying
   to throw strikes, misses included). For a chase intent, multiply each outcome by the bundle's ratio for (kind *t*,
   intent, count group), then rescale. **A chase pitch is meant to miss the zone (Drew)**: it is judged on the swings and
   misses it gets against the balls it risks. **Both sides are aimed with normal misses (Drew, Dec 5):**
   - ratio = (pro outcome rates for pitches **aimed** at the chase point, spread by a pitcher's normal misses) ÷ (pro outcome
     rates for pitches aimed anywhere in the zone, spread by the same misses), by kind and count group;
   - aim points (*proposed*): `chase_down` 0.5 ft below the zone's bottom edge, middle of the plate; `chase_up` 0.4 ft above
     the top edge, middle of the plate; `chase_away` 0.5 ft beyond the away edge, middle height. "Anywhere in the zone" =
     aim points spread evenly over the zone;
   - the zone is the **called** zone measured in job 4; the misses are the Single-A low-command spread from
     `fits/v14/miss_spread_inferred_v14.json` (inferred), standing in for HS command;
   - a high fastball meant for a strike is a **strike** call with spot `up`, never a chase (Drew).
   Every chase call is labelled borrowed.
5. **Setups and pitch profiles (revision 14, Drew, Dec 7: "the data is just an addition that should work in combination
   with the thesis ideas").** After step 4, multiply each outcome by the `ratio` of every applying setup term (bundle
   `setups`) and every applying platoon or chase profile term (bundle `profiles`), then rescale once.
   - **This at-bat** = the run of `game_log` entries at the end of the log with the current `hitter_id`. **The pitch
     before** = this at-bat's last entry if it is by the current `pitcher_id` (none otherwise); for setup 4 the one before
     it, also in this at-bat and by this pitcher.
   - **Replayed count** of each earlier pitch in this at-bat: from 0-0; ball +1 ball; called or whiff +1 strike; foul +1
     strike below 2. If the replay does not end at the situation's count, setups 7 and 9 do not apply and the result
     carries a note.
   - **Area** of an earlier pitch from its `aim`: up = spot `up`, `up_in`, `up_away` or intent `chase_up`; down = `down`,
     `down_in`, `down_away` or `chase_down`; in = `in`, `up_in`, `down_in`; away = `away`, `up_away`, `down_away`,
     `chase_away`. A `null` aim, or intent `strike` with spot `null`, has no area.
   - **Tag** of a pitch = its arsenal `shape` (`kind shape`, for example `FB rides`); `null` or `""` matches base terms only.
     The pitch before takes the shape of the arsenal pitch with its name and kind.
   - **A setup term applies** when the pitch before (and for setup 4 the one before it) and the call match job 8's Part A
     table, stored in the term: `setup.kinds`, `setup.area` (`up`, `in`, or `zone_up` = aimed at spot `up`, `up_in` or
     `up_away`), `setup.strikes` and `setup.count` (replayed), `setup.result`, `payoff.kinds`, `payoff.intent`,
     `payoff.count`, `side`, and for a bonus term one of its `pairs` (setup tag, payoff tag, side).
   - **A platoon profile term applies** when the call's kind, shape and side match; **a chase term** when kind, shape and
     intent match. Location terms are not used by the engine (revision 17; they stay in the bundle).

### 3.3 Grades as the starting point (proposed)
- **Strike grade:** `r_ball = exp(−g_ball,t × (grade − 5.5))`.
- **Confidence grade:** `r_whiff = exp(+g_miss,t × (grade − 5.5))`.
- Every other outcome has r = 1, and step 2's rescale handles the rest.
- g values come from the bundle: one grade point = half the real spread (standard deviation, log scale) between HS
  pitchers with that kind, measured in job 2. So 5–6 ≈ average and 1 or 10 ≈ two standard deviations out.
- As his logged pitches with that kind grow, his own record takes over (w → 1).
- A blank grade means r = 1.

### 3.4 Value of a call (spec 2.1)
**Worth of a situation.** The bundle holds the chances of 0, 1, 2 … 10-or-more runs in the rest of this half-inning, from
HS data, in three small tables, and a win table: the fielding team's winning chance when a half-inning ends with a given
lead. `WE = sum over r of P(r more runs) × win table(inning, half, our lead − r)`. Leads are held to −15…+15 and innings
above 13 use 13.
- `D[count | outs | bases | lineup group of this hitter]`: while this at-bat goes on, valued with **this** hitter at the
  plate (so continuing the at-bat and walking him are compared fairly);
- `Dpa[outs | bases | group of the hitter coming up]`: once this at-bat has ended. **The hitter coming up is the on-deck
  hitter**, so this is where he matters: walk this man and the 9-hole hitter bats next;
- `Dinplay[outs | bases | value group of this hitter]`: for a ball in play, including runs scored on it. His power grade
  picks the value group (2.1a).
A missing group is `any`.

**After each outcome:**
- `ball` → `D` at the next count; ball four = walk: forced runners move up, forced runs count, then `Dpa` with the new bases;
- `hbp` → the same as a walk;
- `called`, `whiff` → `D` at the next count; strike three → `Dpa` with one more out (three outs → the win table with the half over);
- `foul` → `D` at the next count, or the same count with two strikes;
- `inplay` → `Dinplay`; for a chase intent, minus `inplay_adj[kind][intent] × L` (borrowed: run value of pro balls in play
  from pitches aimed at that chase point minus from pitches aimed anywhere in the zone, both with normal misses, in runs);
  **and (revision 14) minus (sum of the applying terms' `inplay_runs`) × L** (in a decided game, plus those runs);
- **piece 11, wild pitch on `chase_down` with a runner on (borrowed):** p_wp is the chance per `chase_down` pitch that it
  gets away (MLB rates by height, mixed over where an aimed chase-down pitch lands). Take p = min(p_wp, chance of a ball). Replace the `ball` term with
  `(chance(ball) − p) × WE(normal ball) + p × WE(ball with every runner up one base)`; a runner on third scores. At ball
  four the advanced state is the walk after the advance.

`value = sum over o of chance(o) × WE(after o)`. **Higher is better.**
Revision 17 (Drew, Dec 7): the starting weight is cut.

**One run's worth, L** = `WE(now, our lead) − WE(now, our lead − 1)`, using `D` at the current situation.
**Decided game (proposed):** if L < 0.01, every call is ranked instead by expected runs allowed in the rest of the
half-inning (the same three tables, means instead of the win table; lower is better) with the 0.010-run close rule,
and the result says `decided: true`. This keeps sensible pitch choices in a blowout instead of drawing at random.

## 4. Picking the call

### 4.1 Legal calls
Start with every pitch × every intent. Then, in this order:
1. if `coach.spot` is a chase spot at 2-0, 3-0 or 3-1 without pitch-around (first base open): error (2.2);
2. remove `coach.off_today` pitches (unless none would be left);
3. remove `shaken_off_now` pitches (unless none would be left). A shaken pitch can come back on later calls;
4. if `pitch_around` is on with first base open: keep only chase intents (unless the coach also picked a spot; then rule 7
   decides the intent). **Skip rules 5 and 6;**
5. **Hard rule 1 (Drew):** no chase intent at 3-0 or 3-1;
6. **Hard rule 2 (Drew):** at 2-0, 3-0 and 3-1 the intent is `strike`, with no engine spot;
7. if `coach.spot` is set: keep only the intent that spot implies;
8. **Revision 23 (Drew, Dec 10, round 6, ruling 2): a walk forces in a run** (first, second and third occupied and 3
   balls: 3-0, 3-1 or 3-2; any outs, any score, decided game or not): remove every chase intent still legal, with
   `removed_by` `walk_forces_run` (at 3-0 and 3-1 rule 5 has already removed them and its reason stays). A chase
   `coach.spot` here is ignored at 3-2, before rule 7, with a note (2.2; at 3-0 and 3-1 it is the 2.2 error). The call
   is then the best strike pitch (4.2a), by the measure of revision 24 (4.2a step 2).
9. **Revision 24 (Drew, Dec 11, ruling 1): 3-0 and 3-1** (any bases, any outs, any score, decided game or not), when
   pitch-around is not in force (rule 4 skipped): the call is the best strike pitch (4.2a). Rules 5 and 6 have already
   left only intent `strike`; nothing is removed here. With pitch-around in force (first base open and
   `coach.pitch_around`) only chase intents are legal and nothing changes. A chase `coach.spot` at 3-0 / 3-1 without
   pitch-around is still the 2.2 error.

> 2. Row 13 (3-2, bases loaded, 2 outs, tie, 7th) is graded WRONG by Drew. It should be the fastball. Drew: "it should
> throw the best pitch they can for a strike."
>    The rule: when a walk would force in a run (bases loaded with three balls), the call is the pitcher's best strike
> pitch. That means the pitch most likely to land for a strike, using the engine's own strike chances, today's results
> included, aimed at the zone with no spot. If two pitches are tied on strike chance, the normal value decides between
> them. This is Drew's rule, like the 3-0 / 3-1 rule. It isn't a loop override.

Drew's ruling 1 of Dec 11 (revision 24), word for word:
> 1. 3-0 and 3-1: the call is the pitcher's best strike pitch.
>    "Best strike pitch" = the pitch most likely to land for a strike for THIS pitcher, judged by the coach's strike grade
> and today's results. The high school count table must not decide it. Compare pitches as if they shared the same base
> strike chance at this count (the pooled table across pitch kinds at this count), then apply each pitch's grade and
> today's results. Only an exact tie goes to the HS count table, then the normal value.
>    Use this same "best strike pitch" measure for the existing rule when a walk forces in a run (bases loaded, three
> balls, including 3-2).
>    Intent strike, no spot unless the coach picked a zone spot. A curveball or changeup is still called when it's his
> best strike pitch.
>    Example that must change: blind-set situation L1-046 (bases loaded, 3-0, curve 2 of 8 today, fastball 17 of 30,
> grades FB 5 / CB 6) should call the fastball. If it doesn't, report why.

There are no other rules. Nothing favours the fastball. At every other count pitches are compared by their values, which
hold this pitcher's ball rate with each pitch and what's working today. At 3-0 and 3-1 (rule 9) and when a walk forces in a
run (rule 8) the strike measure of 4.2a decides, from the same base for every pitch, the strike grade and today's results; a
breaking ball is called there when it is his best strike pitch.

### 4.2 Best, close, draw
1. Work out every legal call's value. **Best** = the highest.
2. **Close** = every legal call with `best − value < 0.010 × L`. The best is always in it.
3. Weight `w = 1 − (best − value) / (0.010 × L)`. The best gets 1.
   (In a decided game, the same with expected runs and 0.010 runs, lower is better.)
3a. **Revision 25 (Drew, Dec 11, ruling 3): fewer early chase calls.** At **0-0, 1-0, 1-1, 2-0 and 2-1**, a close call
   with a chase intent (`chase_up`, `chase_down`, `chase_away`) stays in the close list only when it is **the best**
   (step 1; on an exact value tie the first in the fixed order of step 6, as now); every other chase call is left out of
   the close list. Strike calls stay exactly as steps 2 and 3 give them, with the same weights; the best, when it is a
   chase call, keeps weight 1. This is done before step 4, so a chase call left out cannot come back through the setup
   groups, which then work on the shorter list as written; `draw.close` holds only the calls kept. **Revision 28 (Drew,
   Dec 11, step B, ruling 3): coach choices are exempt.** With pitch-around in force (`coach.pitch_around` with first base
   open; only chase intents legal) or a coach chase spot, this step does not apply: the close list is built by steps 2 and
   3 alone, as before revision 25, and chase calls mix by their weights. Pitch-around picked with first base occupied is
   ignored (4.1), so it is not exempt and the step applies; with pitch-around and a coach zone spot only strike calls are
   legal, so there is nothing to exempt. Drew's ruling 3 of Dec 11, step B, word for word:
   > 3. Coach choices are exempt from the early-chase rule. The rule at 0-0, 1-0, 1-1, 2-0 and 2-1 only limits the engine's
   > own chase calls. When the coach picks pitch-around or a chase spot, chase pitches mix as they did before CH0.

   No `why.rules` entry is added (the best call is never left out). At every other count nothing
   changes (0-1, 0-2, 1-2 and 2-2 by the ruling; 3-0, 3-1 and 3-2 are settled by 4.1 rules 8 and 9 and 4.2a). Drew's
   ruling 3 of Dec 11, word for word:
   > 3. Fewer early chase calls. At 0-0, 1-0, 1-1, 2-0 and 2-1, a chase call enters the draw only when it's the single best
   > call outright, not just "too close to call." Strike calls still mix as now. At 0-1, 0-2, 1-2 and 2-2, nothing changes.
4. **Setups decide close calls (revision 14; revision 15, Drew, Dec 7: "not in a place it makes no sense").**
   - **Contrast.** Two pitches contrast when they differ in **speed**: one is a fastball (FB, SI, FC) and the other
     off-speed (SL, CB, CH), unless the off-speed one is tagged CH `firm` or CB `power`; or in **movement direction**: each
     pitch has a vertical direction and a horizontal one, from its tag, else its kind's default (FB up, arm: `cuts` → glove,
     `straight` → none; SI down, arm: `two-seam` → up; FC up, glove: `big` → down; SL down, glove: `gyro` → none; CB down,
     glove: `12-6` → none; CH down, arm), and they differ when the vertical directions differ or both have a horizontal
     direction and those differ. Setup 7 always passes.
   - **Finishes.** A close call finishes a setup when a base term of setup 1, 2, 3, 4, 7 or 9 applies to it (3.2 step 5)
     **and** it contrasts with the pitch before (for setup 4, the pitch before), **and** at 2-0, 2-1, 3-0 and 3-1 its intent
     is `strike`.
   - **Starts.** A close call starts setup 1, 2, 3, 4, 7 or 9 only when **all** hold: (a) the count is not 2-0, 2-1, 3-0 or
     3-1, pitch-around is not in force (first base open and `coach.pitch_around`), and the game is not decided (3.4);
     (b) it could be that setup's setup pitch: setup 1: a fastball with intent `strike` or `chase_up`; setup 2: a fastball
     with intent `strike`; setup 3: a fastball; setup 4: the pitch before is off-speed and the call is off-speed; setup 7:
     two strikes now and a fastball with intent `strike`; setup 9: 0-0 and an SL or CB with intent `strike`; (c) the
     arsenal has a **valid payoff pitch**: a pitch of the payoff's kind (setups 1, 2: off-speed; 3: CH; 4, 7: fastball; 9:
     any) that is not in `coach.off_today` or `shaken_off_now`, is **working today**, and contrasts with the call; (d) the
     call's `strike_grade` is 5.5 or more, or blank; (e) **its own aim fits (revision 17, Drew, Dec 7):** the call's intent
     and the spot it will be given (4.3) pass that setup's area test of 3.2 step 5: setup 1 up (spot `up`, `up_in`,
     `up_away`, or intent `chase_up`); setup 2 in (spot `in`, `up_in`, `down_in`); setup 7 high in the zone (spot `up`,
     `up_in`, `up_away`); setups 3, 4 and 9 have no area. Shapes that fit are not required (their bonus terms add size and
     steer the spot). The next count is not checked.
   - **Working today (for setups only).** A pitch is **not working** only when both hold: pitches of its HS kind were
     shaken off (by the current pitcher, in `game_log` entries' `shaken_off` and in `shaken_off_now`) **3 or more times**
     in the current inning and the inning before (by each entry's `inning`; blank = the current inning), **and** `x_2`
     computed from his **thrown** pitches of that HS kind over the whole game (3.2's formula with s and n from thrown
     pitches only, no shake-offs added; 0 when none were thrown) is below 0. Piece 2 itself is unchanged.
   - **Used against him.** Every earlier pitch to the current hitter this game (any at-bat; counts replayed per at-bat;
     the current pitcher's tags from his arsenal, another pitcher's pitches by the kind defaults) that finished a setup by
     the rule above marks that setup number as used.
   - **The pool (revision 16, Drew, Dec 7).** The draw is made only among the first of these groups that is not empty:
     (1) close calls that finish a setup **not used** against him; (2) close calls that **go back to a pitch he missed, while his
     latest swing at that kind was a miss** (revision 17, Drew; revision 21, Drew, Dec 9, ruling 2): among this hitter's
     pitches of the call's kind as the app holds it (`kind`: FB, FC and SI are three separate pitches; SL, CB, CH as
     before) this game (any pitcher) that he swung at (whiff, foul or in play), the last one was a whiff. FB is the
     four-seam, FC the cutter, SI the two-seam and the sinker (two-seam is a shape tag of SI, so the two count as one
     pitch). Drew's ruling, word for word:
     > 2. Fastball split: option (a). In the "has he missed this same pitch?" check, these are three separate pitches:
     >    - four-seam
     >    - cutter
     >    - two-seam and sinker, which count as one pitch
     >    The swing-and-miss bump stays one fastball group, as today, because the HS data can't measure it. Stopping in round 3
     >    was right: "either can't" is what was meant.

     And Drew's ruling 1 of Dec 10, word for word:
     > 1. E3 restarts from its build (dc9dba17) with test 71's check reworded as fix (1): "two fastball kinds counting the
     > arsenal and the game log together, or two fastball pitches in the arsenal." Stopping under rule A was right. The two
     > calls that tripped the old check are correct under ruling 2.

     Piece 4 itself (3.2 step 3, the swing-and-miss bump) is unchanged and stays by HS kind (one fastball group);
     (3) **revision 19 (Drew, Dec 8, ruling 1):** when any close call starts a setup not used against him
     (a *starter*), take the worst-valued starter W ("better" as in step 1: higher value; in a decided game lower
     expected runs). The pool is the close calls minus every close call that starts no open setup and is not better
     than W. So every starter stays in; a close call that starts nothing stays in when it is better than at least one
     starter, so no starter is ever drawn while a better close call was left out; it leaves only when every starter is
     at least as good (a tie with W goes to the setup). When no close call that starts nothing is better than W (so
     none is better than any starter), the pool is exactly the starters, as in revision 15. (Job 10i's first build compared with the
     best-valued starter instead; it let a weaker starter, among them a fastball chase-up, be drawn while a better
     fastball strike was left out, against the ruling's last sentence, and was corrected before release.) Drew's ruling, word for word: "C2, the filter question: starting a setup never overrides a better
     pitch. When pitches are too close to tell apart, the engine should start the setup, and the call gets the setup
     label. Finishing a setup is unchanged. Use the engine's existing "too close to tell apart" test; don't add a new
     cutoff to define "close". This also settles B4: a fastball chase-up should never be called over a better fastball
     strike just to start a setup." "Too close to tell apart" is the close list of step 2; the close test, the weights
     and every number are unchanged, and no number is added. Drew confirmed this on Dec 9 (ruling 1), word for word:
     "Setups: keep what's built. A setup starts only when it's at least as good as every other close pitch; on an exact
     tie the setup wins. Comparing against the worst setup pitch is confirmed. Going on after the failed check is
     accepted this one time only (see loop rule A). "Too close to tell apart" gets no extra room. Row 27's new call is
     accepted." `draw.among` is still `starts` whenever group 3 applies;
     (4) otherwise all close calls. When group 2
     decides, the label is "Back to the pitch he missed earlier." unless a door or a finishes sentence comes first (6.1a),
     and the reason line says the draw was made among the close calls that go back to the pitch he missed. Setups 5 and 6 change chances (3.2 step 5) but never decide close calls or make labels. Contrast and validity
     change only the pool, spots and labels, never the measured terms of 3.2 step 5.
5. The pool (step 4) has one call: it is made. Several: drawn with chance `w / sum of w` over the pool, with the usual weights.
6. **Draw:** mulberry32 started from `seed`; u = its first output ÷ 2^32. Walk the pool in fixed order (arsenal order,
   then `strike, chase_up, chase_down, chase_away`) and take the first whose running total of weights exceeds `u × sum of w`.
7. The seed, u, the whole close list with weights, which calls finish or start which setup, the setups used against him
   (`draw.used`), which close calls are in group 2 (`missed` = the call is in group 2, brake included), and the pool (`draw.among`, also
   `why.setup.group`) are logged. Anyone can recompute the pick.

### 4.2a The best strike pitch: when a walk forces in a run (revision 23) and at 3-0 / 3-1 (revision 24)
Drew's ruling 2 of Dec 10, round 6 (quoted in 4.1 rule 8) and Drew's ruling 1 of Dec 11 (quoted in 4.1 after rule 9).
When 4.1 rule 8 or rule 9 applies, steps 2-6 of 4.2 are replaced by this:
1. The candidates are the legal calls (all intent `strike`: coach "off today" and shake-off removed pitches as usual).
2. **Revision 24: a pitch's strike measure** (was the strike chance of 3.2 steps 1-5), from the bundle and the situation
   only. For arsenal pitch `a` of HS kind `t` at count `cnt`:
   1. `v = base_pooled[cnt]` (5; the same six numbers for every pitch);
   2. grade: `v[ball] × r_ball` with `r_ball = exp(−g_ball_shared × (strike_grade − 5.5))` (revision 27: the shared step
      `grades.g_ball_shared`, the same for every kind; was 3.3's `g_ball,t`) (a blank grade: no change); rescale;
   3. today: piece 2 as 3.2 step 3 applies it, with one change (revision 27): the blend goes toward the shared rate
      `m = strike_rate_shared` (was `strike_rate[t]`): `x_2 = logit((s + 4 m) / (n + 4)) − logit(m)`, s of n = this
      pitcher's record today for kind t with shake-offs as in 3.2; size `settings.today_scale × pieces.p2_ball` (revision
      26), the same clip, on the ball chance; rescale;
   4. **strike measure = `1 − P[ball] − P[hbp]`.**
   **Revision 27 (Drew, Dec 11, step B, ruling 2).** Drew's ruling, word for word: "2. Strike grades mean the same for every
   pitch. In the "best strike pitch" measure (3-0, 3-1 and bases loaded with three balls), a grade's effect is measured from
   one shared average strike rate (all pitch kinds pooled), with one shared step per grade point, not each kind's own
   average and step. So equal grades and equal records today mean equal strike pitches, and only then does the tie rule
   apply. Build it in that measure only. Also report, without building, how many calls would change if grades meant the
   same everywhere in the engine." So two pitches with equal strike grades and equal records today have exactly equal
   measures, and step 3 below (the tie rule) decides. Only this measure uses the two shared numbers; everywhere else (3.2,
   3.3, 4.2's "working today" test) the engine keeps `g_ball[t]` and `strike_rate[t]`.
   Nothing else enters it: no pitcher history pull, no hitter terms, no confidence grade, no pieces 4 and 6, no setup terms,
   no chase ratios. Since step 1 is the same for every pitch, the order of the pitches comes from steps 2 and 3 only (the
   grade term plus piece 2 on the ball log-odds); the pooled table sets the number shown. **The call is the candidate with
   the highest strike measure.** `explain()` shows it as `strike_measure` (and `strike_measure_chances`), information only.
3. Only when two strike measures are exactly equal numbers: the higher HS count-table strike chance
   `1 − base[cnt][t][ball] − base[cnt][t][hbp]`; if still equal, the better value (higher; in a decided game fewer expected
   runs); if still equal, the first in the arsenal.
4. No spot: `spot` and `spot_source` are null (no door, no setup spot), unless the coach chose a zone spot, which shows as
   usual with source `coach`.
5. The draw holds that one call: `draw.close` = [it] with weight 1, `draw.among` (and `why.setup.group`) =
   `best_strike`, `why.mixed` false; `u` is still worked out and logged. `why.rules` gets
   `{ rule: "best_strike_walk_forces_run", removed: [...] }` listing the legal strike calls valued above the chosen one
   (only when there are any); at 3-0 / 3-1 outside a walk-forces-a-run state (revision 24) the entry is
   `{ rule: "best_strike_3_0_3_1", removed: [...] }`, the same list, after the 3-0 / 3-1 rule's own entries. The label (6.1a) is worked out from the chosen call's finishes, its missed mark and the
   setups it starts with no spot (or the coach's spot). The runner-up and the walk option are worked out as usual over
   the legal calls. The reason line is 6.1's best-strike line (walk forces a run) or 6.1's 3-0 / 3-1 line (revision 24).

### 4.3 The spot for a strike call
For intent `strike` only, never at 2-0, 3-0 or 3-1, and never when the coach picked the spot, **in this order.**
Revision 17: the same steps give every close call the spot it would get (4.2 step 4 (e) needs it); the picked call
keeps the one worked out for it.
1. **Door:** an SI to an opposite-side hitter at 0-1, 0-2, 1-1, 1-2 or 2-2 → spot `in` (front door); an SL or FC to an
   opposite-side hitter at those counts → spot `away` (back door). `spot_source: "door"`.
2. **Finishing spot:** the setup named in `why.setup.finishes` (6.1a) decides: setup 1 → `down` (a strike on the lower
   half); setup 2 → `away`. Other setups give no finishing spot. `spot_source: "setup"`.
3. **Starting spot, only when his shapes point one way (revision 16, Drew, Dec 7: "give no spot"; kept in revision 17,
   Drew: "keep revision 16's starting spot").** Could start setup 1 only, or 7 only → `up`; could start setup 2 only →
   `in`. "Could start setup ..." = 4.2 step 4, conditions (a) to (d).
   - **Two strikes, could start 7 and also 1 or 2:** *up fits* = the call is FB `rides` and a valid payoff is CB `12-6`, CH
     `drop` or CH `split`, or a valid setup 7 payoff is FB `rides`; *in fits* = the call is FB `runs`, SI `run` or FC `hard`
     and a valid payoff is SL `sweeper` (same-side hitter) or CH `fade` (opposite-side hitter); the setup 1 part of *up
     fits* counts only when the call could start setup 1, and *in fits* only when it could start setup 2. Exactly one
     fits → its spot.
   - **Could start 1 and 2 (no two-strike rule):** the same *up fits* (without setup 7) and *in fits*; exactly one → its spot.
   - **Neither or both fit:** no spot (no `value_pulled` comparison); the call then starts none of setups 1, 2 and 7
     (4.2 step 4 (e)).
   `spot_source: "setup"` when this step gives the spot.
4. Otherwise no spot (`null`, "just throw a strike"). Revision 17 (Drew, Dec 7): the pro spot table is cut.

The spot never changes the picked call's pitch or intent. Since revision 17 the spot a close call would get decides
whether it starts setup 1, 2 or 7 (4.2 step 4 (e)), so a coach spot or a door can change which close calls the draw is
made among.

### 4.4 The spot for a chase call
The intent names it (`chase_up`, `chase_down`, `chase_away`).

### 4.4a The walk option (Drew, Dec 5)
The engine never calls an intentional walk; walking a hitter stays the coach's choice, like pitch-around. But it works out
the value of putting him on (the walk outcome in 3.4: forced runners move up, then `Dpa` with the on-deck hitter up). If
that value is **at least the best call's value minus the close margin** (0.010 × L, or 0.010 runs in a decided game), the
result carries `walk_option`, shown to the coach as an option with its reason:
- `better_by`: the walk's value minus the best call's (winning-chance points; negative = slightly worse but close);
- `reasons`: every one that applies, in this order:
  - "Loads the bases: a force at every base" (the walk fills the bases);
  - "Sets up a double play" (fewer than two outs and first base was open);
  - "Brings up a weaker hitter" (the on-deck hitter's group is lower than this hitter's, in the order heart > top >
    bottom; **only when both groups are known**, so an unknown hitter never counts as weaker or stronger);
  - "Winning (or tying) run is already on third: the walk's runner doesn't matter" (last inning or later, we are in the
    field in the bottom half, and the runner on third is the winning or tying run);
  - "Two outs, first base open: puts a force at more bases" (two outs and first base was open);
  - "Already 3-0 (or 3-1): he walks a lot of the time from here anyway" (three balls);
- `line`: one plain sentence, for example "Option: walk him. Loads the bases for a force at every base. Win chance 61.2%
  if walked vs 61.1% pitching to him."
It never changes `call`.

### 4.5 Coach taps (notes only)
`late_fastball`, `out_front_offspeed` and `crowds_plate` move no number (spec 7a). When set, the result carries a short
note, for example "Late on the fastball: staying hard is reasonable." The measured piece 6 (3.2 step 3) reads the game
log. The `late_fastball` tap still moves no number.

### 4.6 Locations
| Kind | Ids | Who can choose it |
|---|---|---|
| None | `null`, shown as the pitch alone | Engine. **The default** |
| Area | `up`, `down`, `in`, `away` | Engine (4.3); coach |
| Chase | `chase_up`, `chase_down`, `chase_away` | Engine, as an intent (4.1); coach (not at 2-0/3-0/3-1 without pitch-around) |
| Exact corner | `up_in`, `up_away`, `down_in`, `down_away` | **Coach only** |
In and away are relative to the hitter, everywhere.

## 5. What the bundle holds (built by job 2; read-only to the engine)
```
{
  version: "v14-bundle-1", code_commit, hash,             // hash = SHA-256 of canonical JSON of everything except "hash"
  outcomes: ["ball", "hbp", "called", "whiff", "foul", "inplay"],
  fit_seasons: { hs: [2022, 2023], pro: { level: "A", seasons: [...] }, wp: { level: "MLB", seasons: [...] } },
  kinds: ["Fastball", "Curveball", "Slider", "Change-Up", "other"],
  count_groups: { "0-0": "first", "0-2": "two_strikes", "1-2": "two_strikes", "2-2": "two_strikes", "3-2": "two_strikes",
                  "0-1": "ahead", "1-1": "even", "1-0": "behind", "2-0": "behind", "2-1": "behind", "3-0": "behind", "3-1": "behind" },
  base:        { "<b>-<s>": { "<kind>": [6] } },           // HS 2022 + 2023: Fastball and other from model A (pooled); Curveball, Slider, Change-Up = the Fastball cell plus that kind's within-pitcher difference (job 10c part 2)
  k:           [6],                                       // pull strength per outcome
  strike_rate: { "<kind>": m_t },
  strike_rate_shared: m,                                  // revision 27: job 1's m_t taken over all its rows together (every kind, unknown included), HS 2022 + 2023; used only by 4.2a step 3; a bundle without it is refused
  base_pooled: { "<b>-<s>": [6] },                        // revision 24: each count's mix across every pitch kind (unknown included), HS 2022 + 2023: fit_A's prior q = (cnt + 1) / (cnt.sum + 6); used only by 4.2a; a bundle without it is refused
  pieces:      { p2_ball: beta, p4_whiff: beta, p6_whiff: beta },   // p6_whiff: job 1's fit of x6 → whiff alone on HS 2022 + 2023 (revision 18); a bundle without it is refused; p2_ball is the measured size, used x settings.today_scale (revision 26)
  grades:      { g_ball: { "<kind>": g }, g_miss: { "<kind>": g }, center: 5.5, g_ball_shared: g },   // g_ball_shared (revision 27): the B3 method once over every kind's pitcher-season-kind units together; used only by 4.2a step 2; a bundle without it is refused
  chase:       { "<kind>": { "<chase intent>": { "<count group>": [6 ratios] } } },   // borrowed, Single-A
  inplay_adj:  { "<kind>": { "<chase intent>": runs } },                              // borrowed, Single-A
  wp:          { "<kind>": p },                                                        // borrowed (MLB), per chase_down pitch with a runner on
  runs:        { D: { "<b>-<s>|<outs>|<bases>|<lineup group of this hitter>": [11 chances, 0..10+ runs] },   // HS 2022 + 2023, per-pitch states
                 Dpa: { "<outs>|<bases>|<group of hitter coming up>": [11] },
                 Dinplay: { "<outs>|<bases>|<value group of this hitter>": [11] } },
  win:         { innings: 7, extras_runner: false,
                 E: { "<inning>|<top|bottom>|<lead>": chance } },   // fielding team's winning chance when that half ends with that lead (-15..15; innings 1..13)
  groups:      { ratio: { "<group>": [6] },                        // hitter O/E by batting group against the base table (any = all 1)
                 contact_high, contact_low, eye_high, eye_low, power_high, power_low },   // each a group name
  spots:       { "<app kind>|<count group>|<same|opp>": { up: [gain, se], down: [gain, se], in: [gain, se], away: [gain, se] } },
               // borrowed, Single-A; gain in runs over "anywhere in the zone" (positive = better for us), se = its standard error
               // in the bundle, not read by the engine since revision 17
  chase_model: { aims: { chase_down: [x, z], chase_up: [x, z], chase_away: [x, z] }, miss: { "<kind>": [sx, sz] },
                 zone: "called zone, job 4", source: "Single-A low command (inferred)" },   // information only; the engine does not read it
  settings:    { close_runs: 0.010, spot_margin_runs: 0.010, spot_min_se: 2, shake_off_pitches: 10, today_pseudo: 4,
                 decided_run_worth: 0.01, slot_groups: { top: [1, 2], heart: [3, 4, 5], bottom: "6+" },
                 setup_start_runs: 0.0017, today_scale: 2 },        // rev 14: setup 9's stored value, runs per payoff pitch
               // today_scale (revision 26, Drew, Dec 11, step B, ruling 1): piece 2's size = today_scale x pieces.p2_ball;
               // a coaching number, not measured; a bundle without it is refused
               // spot_margin_runs, spot_min_se, setup_start_runs: in the bundle, not read by the engine since revision 17
  // revision 14 (job 9), from v14/job8/setups_measured.json and job 8's value-stage outputs; a missing field is refused
  setups:   [ { id, name, number, setup: { kinds, tags, area, strikes, count, result, pitches },
                payoff: { kinds, tags, intent, count }, pairs: [ { setup, payoff, side } ] | null,
                side: "same" | "opp" | "any", kind: "base" | "bonus", n, ratio: [6], inplay_runs,
                value_pulled, value_pulled_lo, value_pulled_hi, value_stored, value_stored_lo, value_stored_hi, hs_used,
                start_share } ],                                    // start_share for setups 1, 2, 3, 4, 7, 9 only;
                                                                    // in the bundle, not read by the engine since revision 17
  profiles: [ { id, kind, tag, applies: "platoon" | "location" | "chase", side | area | intent, n,
                ratio: [6], inplay_runs, value_pulled, value_pulled_lo, value_pulled_hi } ],
                // the "location" terms: in the bundle, not read by the engine since revision 17
  doors:    [ { id: "front" | "back", kinds, side: "opp", counts: ["0-1","0-2","1-1","1-2","2-2"], spot: "in" | "away",
                value_stored, value_stored_lo, value_stored_hi } ]
}
```
**Setup and profile numbers (revision 14).** For each term: Δp_o = job 8's aimed change in each of the six outcomes at
the term's typical rates p_o (job 1's `shifted` of the landed shift, times the aimed factor; for setups 3, 4, 5 the HS
shifts, HS rates and HS count mix job 8's value stage used, with the pro in-play part); pull w_o = n / (n + k_o);
`ratio_o = (p_o + w_o Δp_o) / p_o`; `inplay_runs` = w_inplay × the aimed in-play change (runs per ball in play, positive =
more runs for the batting team); `value_pulled` = job 8's value formula with w_o Δp_o and w_inplay × the in-play change
(runs allowed per 100 payoff pitches, negative = good for us), its range = the stored range × (pulled ÷ stored);
`start_share` = 1 − n / (n + mean of the six k). Terms with no pitches: ratio 1, in-play 0, value 0.

**Setup 6 tag pairs (job 10f; Drew, Dec 7: D1-D5 option a).** Before the numbers above are worked out, each setup 6
tag pair (a setup 6 `bonus` term) is pooled toward its kind pair. Its six own numbers (the five landed log-odds shifts
ball, called, whiff, foul, in play, each with job 8's standard error, and the in-play run change, whose error is job 8's
90% range ÷ (2 × 1.645 × aimed factor)) are each pulled toward zero, i.e. toward the kind pair as it is in the bundle.
One spread per number over all tag pairs with pitches: with pitch-count weights n, seen = Σ n x² / Σ n, noise =
Σ n s² / Σ n, `T = max(0, seen − noise)`; each number becomes `B x` with `B = T / (T + s²)` (0 when T = 0). A shift at
the fit's ±5 wall (`at_bound`) and a missing in-play estimate are left out of the spread and set to 0. The 103 tag
pairs whose kinds have no setup 6 kind pair (fastball to fastball, fastball to changeup; setups 5 and 3 cover those
kinds) are pooled the same way, inside the same spread. The pooled numbers then go through the count pull above;
`value_stored*` stays job 8's. Only these rows' `ratio`, `inplay_runs` and `value_pulled*` change. Drew, Dec 8, ruling 2:
"Job D: accepted as is, including row 36's back-door cutter."

**In the bundle, not read by the engine since revision 17 (Drew, Dec 7: "'Cut' means the engine stops reading it; the
bundle keeps the fields"):** `spots`, `settings.spot_margin_runs`, `settings.spot_min_se`, `settings.setup_start_runs`,
each term's `start_share`, and the `location` profile terms. The engine no longer refuses a bundle without
`setup_start_runs`.

**The base refit (job 10c part 2, Drew, Dec 7).** In `base`, each Curveball, Slider and Change-Up cell is the Fastball
cell at that count plus that kind's within-pitcher difference per outcome (job 10a's season-long method: each pitcher
against himself over HS 2022-23, pitcher intercepts, all six outcomes, one method at every count); Fastball and other
cells are model A as before. `k`, `strike_rate`, `pieces`, `grades` and `groups.ratio` are still as built against the
pooled model A table (Drew, Dec 7: "A1: base table only").
```
```
`<bases>` is three characters, first/second/third, `1` or `0` (for example `101`). Every number the engine uses is in
the bundle or written in this contract. Nothing is hand-set inside the engine code. No player id appears in the bundle.

## 6. What comes out
```
{
  version: "1.4.0", bundle_hash, code_version,
  call:   { pitch: name, kind, intent: "strike" | "chase_up" | "chase_down" | "chase_away",
            spot: location | null, spot_source: "door" | "setup" | "pro data" | "coach" | null },   // rev 17: "pro data" only on chase calls
  draw:   { seed, u, close: [ { pitch, intent, value, weight, finishes: [term id], starts: [setup number], missed: bool } ],
            among: "finishes" | "missed" | "starts" | "all" | "best_strike",  // rev 14/16: the draw was made among these close calls; rev 23: best_strike (4.2a); rev 24: also at 3-0 / 3-1
            used: [setup number] },                            // rev 15: setups already finished against this hitter
  runner_up: { pitch, intent, runs_behind } | null,       // the best legal call with a different pitch
  walk_option: { better_by, reasons: [text], line } | null,   // 4.4a; information only, never the call
  why: {
    line: text,
    mixed: bool,
    rules:  [ { rule: "no_chase_3_0_3_1" | "strike_only_2_0_3_0_3_1", removed: [call] } ],   // only when a rule removed the best call
            // rev 23: also { rule: "best_strike_walk_forces_run", removed: [call] }: the legal strike calls valued above the call (4.2a)
            // rev 24: at 3-0 / 3-1 outside that state, { rule: "best_strike_3_0_3_1", removed: [call] }, the same list (4.2a)
    coach:  { pitch_around_used, pitch_around_ignored, off_today_used: [name], off_today_ignored,
              shake_off_removed: [name], shake_off_ignored, spot_used },
    pieces: { working_today: { kind, strikes, pitches }, missed_before: [kind], late_fastball: bool },
    game:   { win_chance_now, run_worth: L, decided: bool, hitter_group: { lineup, value, contact, eye }, on_deck_group },
    borrowed: [ "chase", "wild pitch" ],                  // the borrowed parts that touched this call (rev 17: no "spot")
    notes:  [ text ],
    setup:  { finishes: term id | null, starts: term id | null, door: "front" | "back" | null,
              line: text | null,                                   // rev 17: one sentence or null (6.1a)
              terms: [term id], used: [setup number],
              group: "finishes" | "missed" | "starts" | "all" | "best_strike" }    // rev 14/15/16; rev 17: no `location`; rev 23: best_strike
  },
  values: [ { pitch, intent, value, legal: bool, removed_by: text | null } ],   // rev 23: removed_by may be "walk_forces_run"
  diag:   { ms }
}
```
### 6.1 The reason line (proposed wording; goes to Drew before the screens)
- one clear best: "Slider: best pitch here (landing today, 6 of 8 for strikes)";
- the game situation decided it: "Tie game, runner on third: go for the strikeout" or "Up 7: attack, no walks";
- the on-deck hitter mattered: "9-hole on deck: no need to give in to him";
- drawn: "Curveball or slider: too close to call, mixing so he can't sit on one";
- a rule decided it: "3-1: throw a strike";
- pitch-around: "Pitching around: chase pitches only.";
- a walk forces in a run (revision 23, 4.2a): "Bases loaded, 3-2: a walk forces in a run. Fastball: the pitch most likely to
  land for a strike (landing today, 11 of 19 for strikes)." (the count as it is; the landing count only when the pitch's
  kind has been thrown today, as in the one-clear-best line). At 3-0 and 3-1 "3-1: throw a strike." comes first when the
  3-0 / 3-1 rule removed the best call. No "too close to call", decided-game, game or on-deck sentence: value does not
  choose the pitch here;
- 3-0 and 3-1 outside that state (revision 24, 4.2a): "3-0: throw a strike. Fastball: the pitch most likely to land for a
  strike (landing today, 17 of 30 for strikes)." ("<count>: throw a strike." always, once; the landing count as above). No
  "too close to call", decided-game, game or on-deck sentence;
- the setup rule left one call of several close ones (two fixed sentences, revision 17): "Of the close calls, this one
  finishes a setup." and "Of the close calls, this one starts a setup."
- the setup rule left out some close calls and the draw was made among several (revision 17): "Mixing only among the
  close calls that finish a setup.", "Mixing only among the close calls that start a setup." (group 3, every call in the
  pool starts a setup not used against him) and "Mixing only among the close calls that go back to the pitch he
  missed."; revision 19: when group 3's pool holds a call that starts no open setup (one better than at least one
  starter), "Mixing among the close calls that start a setup and the ones better than at least one of them." (A group-3
  pool of one is always a single starter alone, so "Of the close calls, this one starts a setup." stays true.)

### 6.1a The setup label (revision 14; proposed wording, for Drew)
`finishes` = the applying base term of setup 1, 2, 3, 4, 7 or 9 with the lowest `value_pulled` (a tie takes the lower
setup number); `starts` = among the setups the call starts, the one whose base term (for setups 1 and 2 the base term
with payoff intent `strike`) has the lowest `value_pulled`, same tie rule. `line` is `null` or exactly **one** sentence (revision 17,
Drew, Dec 7: "One label sentence"; "door sentence first"): the first that is present of the door sentence, the finishes
sentence, "Back to the pitch he missed earlier." (only when the missed-pitch group decided the draw; revision 23: or,
under 4.2a, when the chosen call carries the missed mark), the starts
sentence. Setup 1's strike finish says "for a strike, low in the zone" only when the call's spot is down (`down`,
`down_in`, `down_away`); otherwise it reads "Finishes the setup: fastball up, now the off-speed pitch for a strike."
(Drew: "the sentence with no height when the spot is not down"). `finishes`, `starts` and `door` still name everything
the call does. The sentences are listed in `v14/REPORT_job9.md`; revision 15
says setup 1's payoff is low ("for a strike, low in the zone", "just below the zone", "sets up the off-speed pitch low"),
never "in the dirt". A sentence for a setup already used against this hitter ends "(he's seen this one)".
Revision 22 (Drew, Dec 10, ruling 4: "4. Setup 4 label: use "Good setup pitch: off-speed again sets up the fastball."
This matches the other setup labels and replaces the round 4 wording."): setup 4's start sentence is "Good setup pitch:
off-speed again sets up the fastball." (was "Off-speed again: sets up the fastball."); with the ending, "Good setup
pitch: off-speed again sets up the fastball (he's seen this one)." Wording only; no call changes.
History (replaced by revision 22): revision 20 (Drew, Dec 9, ruling 3: "3. Setup 4 label: change the wording to
"Off-speed again: sets up the fastball."") made setup 4's start sentence "Off-speed again: sets up the fastball." (was
"Good setup pitch: second off-speed in a row sets up the fastball."); with the ending, "Off-speed again: sets up the
fastball (he's seen this one)." Wording only; no call changes.

### 6.2 Screens (plan step 7, not jobs 2 or 3)
iPad: pitch, spot if any, reason line, runner-up; detail view with borrowed labels, the close calls and notes. Watch: the pitch, and the spot in words.

## 7. What gets deleted
Nothing in jobs 2 and 3. Job 3 lists old V1.4 code that nothing uses; a later job deletes it on Drew's go. V1.3 stays until V1.4 ships.

## Change log
- **Dec 11 (revision 28, Drew, Dec 11, step B: ruling 3):** coach choices are exempt from the early-chase rule (4.2 step
  3a): with pitch-around in force or a coach chase spot the close list at 0-0, 1-0, 1-1, 2-0 and 2-1 is built as before
  revision 25, so chase calls mix again. Drew's ruling quoted in 4.2 step 3a. Without a coach choice (and with pitch-around
  ignored because first base is occupied) the rule holds as in revision 25. Calls change only at those five counts under
  those two coach choices. The bundle is unchanged.
- **Dec 11 (revision 27, Drew, Dec 11, step B: ruling 2):** strike grades mean the same for every pitch in the best-strike
  measure (4.2a): the grade's step is `grades.g_ball_shared` and today's blend goes toward `strike_rate_shared` (two new
  bundle numbers, both from HS 2022 + 2023; a bundle without either is refused). Equal grades and equal records today give
  exactly equal measures; the tie rule then decides. Drew's ruling quoted in 4.2a. Nothing else changes: 3.2, 3.3 and the
  rest of the engine keep `g_ball[t]` and `strike_rate[t]`; calls change only at 3-0 / 3-1 (pitch-around not in force) and
  with the bases loaded and three balls.
- **Dec 11 (revision 26, Drew, Dec 11, step B: ruling 1):** today's results at 2× the measured size, at every count: piece
  2's size is `settings.today_scale × pieces.p2_ball` (new bundle key `settings.today_scale` = 2, a coaching number;
  `p2_ball` stays as fitted; a bundle without the key is refused), in every pitch's chances (3.2 step 3) and in 4.2a's
  strike measure. Drew's ruling quoted in 3.2 step 3. Nothing else changes (blend, pseudo-count 4, clip, the setups'
  "working today" test); calls change only where this pitcher has today's record for a pitch in his arsenal.
- **Dec 11 (revision 25, Drew, Dec 11: ruling 3):** at 0-0, 1-0, 1-1, 2-0 and 2-1 a chase call enters the draw only as
  the best call (new 4.2 step 3a, Drew's ruling quoted there). Strike calls, their weights, the values, the best call, the
  walk option, spots and the reason line's words are unchanged; the setup groups work on the shorter close list. Calls
  change only at those five counts. The bundle is unchanged.
- **Dec 11 (revision 24, Drew, Dec 11: ruling 1):** the best strike pitch at 3-0 and 3-1, by the coach's strike grade and
  today's results on the pooled count table; the same measure when a walk forces in a run. New 4.1 rule 9 (3-0 / 3-1 with
  pitch-around not in force, any bases, outs, score, decided or not); 4.2a's strike chance replaced by the strike measure
  (pooled count table, strike grade, piece 2) and its tie order (HS count table, then value, then arsenal order); Drew's
  ruling quoted in 4.1; new bundle field `base_pooled` (5; the bundle changes by that one field); rule name
  `best_strike_3_0_3_1` and `draw.among` `best_strike` at 3-0 / 3-1 (6); the 3-0 / 3-1 reason line (6.1); `explain()`
  shows `strike_measure`. Calls change only at 3-0 / 3-1 (pitch-around not in force) and with the bases loaded and three
  balls.
- **Dec 10 (revision 23, Drew, Dec 10, round 6: ruling 2):** best strike pitch when a walk forces in a run; calls change only
  with the bases loaded and three balls. New 4.1 rule 8 and 4.2a; a chase coach spot is ignored in that state with the
  note "Chase spot ignored: a walk forces in a run." (Drew's answer, Dec 10, option (b); 2.2; at 3-0 / 3-1 the existing
  error stays); new
  `draw.among` / `why.setup.group` value `best_strike`, rule name `best_strike_walk_forces_run`, `removed_by` value
  `walk_forces_run` (6); the best-strike reason line (6.1); the missed-pitch label under 4.2a (6.1a). No number changes.
- **Dec 10 (revision 22, Drew, Dec 10: ruling 4):** wording only; no call changes. Setup 4's start sentence (6.1a) is
  "Good setup pitch: off-speed again sets up the fastball." (replaces revision 20's "Off-speed again: sets up the
  fastball.").
- **Dec 10 (revision 21, Drew, Dec 9: ruling 2; Dec 10: rulings 1-3):** the missed-pitch brake (4.2 step 4, group 2)
  reads the call's kind as the app holds it: four-seam (FB), cutter (FC) and two-seam with sinker (SI) are three
  separate pitches there; SL, CB and CH as before. Piece 4 (the swing-and-miss bump) stays by HS kind, one fastball
  group. Ruling 2 of Dec 9 and ruling 1 of Dec 10 quoted in 4.2 step 4. No input or output field changes; no number
  changes.
- **Dec 10 (revision 20, Drew, Dec 9: ruling 3):** wording only; no call changes. Setup 4's start sentence (6.1a) is
  "Off-speed again: sets up the fastball."
- **Dec 9 (no revision change, Drew, Dec 9: ruling 1):** wording only. Ruling 1 (group 3 as built in revision 19,
  compared with the worst-valued starter) quoted in 4.2 step 4. No input, formula the engine runs, or output changes.
- **Dec 8 (revision 19, Drew, Dec 8: ruling 1):** starting a setup never overrides a better pitch (4.2 step 4, the pool,
  group 3): a close call that starts no open setup stays in the draw when it is better than at least one close call
  that starts an open setup (compared with the worst-valued starter); it leaves only when every starter is at least as
  good (a tie goes to the starter). Groups 1 and 2, the close
  test, the weights, the draw, spots, `draw.among` and the label rules (6.1a) are unchanged; no number is added. One new
  reason-line sentence (6.1) for a group-3 pool that holds such a better call. No input or output field changes.
- **Dec 8 (no revision change, Drew, Dec 8: rulings 2, 3, 4):** wording only. Ruling 2 (tag pooling accepted) and ruling 4
  (piece 6 kept at its measured size) noted where they apply; ruling 3 (the brake's fastball split) noted in 4.2 step 4 as
  ruled and not built. No input, formula the engine runs, or output changes.
- **Dec 8 (no revision change, Drew, Dec 7: D1-D5):** setup 6 tag pairs pooled toward their kind pair by the measured spread (job
  10f); only those rows' `ratio`, `inplay_runs` and `value_pulled*` change. No input, formula the engine runs, or output
  changes.
- **Dec 8 (revision 18, Drew, Dec 7: E1):** late on the fastball (piece 6) is in the math at the size job 1 measured: the
  next pitch after a fastball swing-and-miss or foul, same at-bat, off-speed pitches only, on the whiff chance; one
  number, job 1's fit of the piece alone on HS 2022 and 2023 together. New bundle field `pieces.p6_whiff`, new output
  field `why.pieces.late_fastball`. No other input, formula or output changes.
- **Dec 7 (no revision change, Drew):** base refit, job 10c part 2: in `base`, the Curveball, Slider and Change-Up
  cells are the Fastball cell plus the within-pitcher difference (job 10a's season-long method, all six outcomes, every
  count); Fastball and other cells and every other bundle field unchanged ("A1: base table only"). No input, formula or
  output changes.
- **Dec 7 (revision 17, Drew):** five engine fixes, no bundle change. (1) A call starts a setup only if its own aim
  fits: every close call gets the spot it would be given (4.3), and it starts setup 1, 2 or 7 only if that spot, with
  its intent, passes the setup's area test (4.2 step 4 (e)). (2) The label is one sentence: door, else finishes, else
  the missed pitch, else starts; setup 1's strike finish says "low in the zone" only when the spot is down (6.1a).
  (3) The missed-pitch brake: a close call is in group 2 only while the hitter's latest swing at that HS kind was a
  miss; piece 4 is unchanged. (4) Cut, the engine stops reading them and the bundle keeps the fields: the starting
  weight (3.4), the location hint (`why.setup.location`), the pro spot table (4.3). (5) The reason line says "this one
  finishes a setup" (it said "finishs").
- **Dec 7 (revision 16, Drew):** going back to a pitch the hitter missed beats starting a setup among close calls; a setup
  start gives a spot only when the pitcher's shapes point one way.
- **Dec 7 (revision 15, Drew):** setups start only at sensible counts and when valid for the pitcher (payoff available and
  working, setup pitch locatable, speed or movement contrast); finishing needs contrast; a setup already used against a
  hitter stops deciding close calls; up-then-down finishes low; a pitch is 'not working' for setups when shaken off 3
  times in a rolling 2 innings and going badly over the game; each game_log entry gains `inning`. Also, per Drew's answers
  to job 9b's questions: "used" is per setup number; the starting weight counts every applying term of each setup the
  call finishes; `shaken_off_now` counts toward the 3 shake-offs.
- **Dec 7 (revision 14, Drew):** setups and profiles from job 8 in the engine; ideas lead, data sets their size; setups
  decide close calls and label calls; small positive starting weight for each setup idea; door and setup spots. Also, per
  Drew's answers to job 9's questions: `game_log` entries carry `aim`; the count mixes and HS inputs come from job 8's
  value-stage files; `draw.close` stays the whole close list and `draw.among` names the pool; a call that starts setups
  1, 2 and 7 gets the 1-vs-2 comparison. (Revision 13 was not written into this copy of the contract.)
- **Dec 5 night (revision 12, Drew):** two more walk-option reasons (two outs with first base open; three balls); "weaker
  hitter" uses the order heart > top > bottom and only when both groups are known.
- **Dec 5 night (revision 11, Drew after job 5):** the walk option (4.4a): shown with its reasons when putting the hitter on
  is as good as the best pitch; never the call. Coach check 7 accepted within the close margin; the last-inning
  intentional-walk spots, including the winning run on second with the tying run on third, count as correct.
- **Dec 5 night (revision 10, Drew's answers after job 4):** chase and spot numbers come from pitches **aimed** at a point
  with a pitcher's normal misses, not from where pitches landed; a chase pitch is meant to miss the zone; a high fastball
  for a strike stays a strike call with spot `up`.
- **Dec 5 night (revision 9, after job 3's read-through):** `D` is keyed by this hitter's lineup group, so a walk is no
  longer compared against an average hitter; a decided game is one where a run is worth less than 1 point of winning chance.
- **Dec 5 night (revision 8):** power groups judged by extra-base hits per ball in play (job 2's runs-based choice picked
  1–2 hitters because the heart of the order bats after them).
- **Dec 5 night (revision 7):** the `spots` field, dropped by mistake in revision 6, is back in section 5 (job 2 found the gap).
- **Dec 5 night (revision 6, after a second fresh review):** grades are the app's 1–5 contact / power / eye (3 = not
  graded); value tables simplified to D by count, outs and bases, Dpa by the group coming up, Dinplay by the hitter's
  value group; chase ratios against all pitches; wild-pitch chance per chase-down pitch; decided games rank by expected
  runs; game-over states are errors. Earlier the same evening:
- **Dec 5 evening (revision 6, Drew: "add all 4"):** value is the chance of winning the game (score, inning, home or away);
  close and spot margins scaled by one run's worth so variety behaves as before; the hitter's lineup spot, opponent
  power and contact grades and his past results feed his chances; the on-deck hitter's group feeds the worth of every
  situation; run chances by batting group replace the average runs table. Not yet reviewed.
- Dec 2–3 (revisions 1–4): see project history.
- **Dec 5 (revision 5):** rewritten for spec revision 7 and the job 1 result, then fixed after one fresh review: outcome
  order made job 1's and stated in the bundle; `strike` intent changes nothing, chase intents use pro chase-versus-zone
  ratios ("assumes he hits the spot") plus an in-play adjustment; grades became the pull's starting point; chase spots at
  2-0/3-0/3-1 refused without pitch-around; pitch-around = chase intents only; wild-pitch cost uses the count after a
  ball; spot needs more than 0.010 runs and 2 standard errors and is keyed by the app's kind (no shape tags); seed always
  passed by the app; ids never null. No results exist.
