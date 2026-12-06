# V1.4 engine: what goes in, what comes out, what the data file holds

**Status: DRAFT, revision 12 (Dec 5, 2026, night). Not frozen. Nothing built from it.** It goes with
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
  "runs" into "winning chance" for the close rule, the spot rule and the borrowed pro numbers.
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
                source: "engine" | "manual", shaken_off: [name] } ]          // every pitch our side threw THIS game, in order
  shaken_off_now: [name]
}
```
- **Ids are never null.** For a player with no database id, the app makes a per-game id (for example `"slot-3"`).
- **Switch hitter (`"S"`)** bats from the side opposite the pitcher's hand.
- `game_log` holds every one of our pitchers, because piece 4 counts what this hitter missed against any of them today.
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
  the coach can enter the pitch manually.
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
splitter) → `Change-Up`. So a sinker and a four-seamer get the same chances in the math; the spot table (4.3) keeps the
app's own kind and tells them apart there.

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
3. **Pieces 2 and 4 together** (job 1's `shifted`, exactly): add `beta_2 × x_2` to the log-odds of `ball` and
   `beta_4 × x_4` to the log-odds of `whiff` (each chance clipped to [1e-12, 1 − 1e-9] first), then **one** rescale.
   - **Piece 2, what's working today:** `x_2 = logit((s + 4 m_t) / (n + 4)) − logit(m_t)`. s of n = this pitcher's strikes
     / pitches of kind *t* earlier in this game (strike = called, whiff, foul or inplay). m_t = bundle's HS strike rate
     for *t*. n = 0 gives x_2 = 0.
   - **Shake-off (spec 8, Drew signed):** each shake-off of a pitch of kind *t* adds one pitch to n (and none to s). It
     stays in n for the next 10 pitches this pitcher throws after the shake-off, then drops out. It counts even if no
     pitch of kind *t* has been thrown yet.
   - **Piece 4, back to the pitch he missed:** x_4 = 1 if this hitter whiffed at a pitch of kind *t* earlier in this game,
     from any of our pitchers; else 0.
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
- **piece 11, wild pitch on `chase_down` with a runner on (borrowed):** p_wp is the chance per `chase_down` pitch that it
  gets away (MLB rates by height, mixed over where an aimed chase-down pitch lands). Take p = min(p_wp, chance of a ball). Replace the `ball` term with
  `(chance(ball) − p) × WE(normal ball) + p × WE(ball with every runner up one base)`; a runner on third scores. At ball
  four the advanced state is the walk after the advance.

`value = sum over o of chance(o) × WE(after o)`. **Higher is better.**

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
7. if `coach.spot` is set: keep only the intent that spot implies.

There are no other rules. Nothing favours the fastball. Pitches are compared at every count by their values, which hold
this pitcher's ball rate with each pitch and what's working today. A breaking ball is called at 3-0 when its value says so.

### 4.2 Best, close, draw
1. Work out every legal call's value. **Best** = the highest.
2. **Close** = every legal call with `best − value < 0.010 × L`. The best is always in it.
3. Weight `w = 1 − (best − value) / (0.010 × L)`. The best gets 1.
   (In a decided game, the same with expected runs and 0.010 runs, lower is better.)
4. One close call: it is made. Several: drawn with chance `w / sum of w`.
5. **Draw:** mulberry32 started from `seed`; u = its first output ÷ 2^32. Walk the close calls in fixed order (arsenal order,
   then `strike, chase_up, chase_down, chase_away`) and take the first whose running total of weights exceeds `u × sum of w`.
6. The seed, u and the close list with weights are logged. Anyone can recompute the pick.

### 4.3 The spot for a strike call
After the call is picked, for intent `strike` only, never at 2-0, 3-0 or 3-1, and never when the coach picked the spot:
- the bundle's spot table gives, for (app kind FB/SI/FC/SL/CB/CH, count group, same or opposite side), the pro gain of
  **aiming** at the middle of the upper, lower, inner or outer third of the called zone over aiming anywhere in the zone,
  with normal misses, in runs, with its standard error (runs, not winning chance, because the margin is in runs too);
- the best of the four is suggested only if its gain is **more than 0.010 runs and more than 2 standard errors**
  (Drew: "only with a real statistical advantage"); otherwise the spot is `null` ("just throw a strike");
- a spot never changes the pitch or intent, and is labelled "from pro data."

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
note, for example "Late on the fastball: staying hard is reasonable."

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
  base:        { "<b>-<s>": { "<kind>": [6] } },           // HS model A, fit on 2022 + 2023
  k:           [6],                                       // pull strength per outcome
  strike_rate: { "<kind>": m_t },
  pieces:      { p2_ball: beta, p4_whiff: beta },
  grades:      { g_ball: { "<kind>": g }, g_miss: { "<kind>": g }, center: 5.5 },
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
  chase_model: { aims: { chase_down: [x, z], chase_up: [x, z], chase_away: [x, z] }, miss: { "<kind>": [sx, sz] },
                 zone: "called zone, job 4", source: "Single-A low command (inferred)" },   // information only; the engine does not read it
  settings:    { close_runs: 0.010, spot_margin_runs: 0.010, spot_min_se: 2, shake_off_pitches: 10, today_pseudo: 4,
                 decided_run_worth: 0.01, slot_groups: { top: [1, 2], heart: [3, 4, 5], bottom: "6+" } }
}
```
`<bases>` is three characters, first/second/third, `1` or `0` (for example `101`). Every number the engine uses is in
the bundle or written in this contract. Nothing is hand-set inside the engine code. No player id appears in the bundle.

## 6. What comes out
```
{
  version: "1.4.0", bundle_hash, code_version,
  call:   { pitch: name, kind, intent: "strike" | "chase_up" | "chase_down" | "chase_away",
            spot: location | null, spot_source: "pro data" | "coach" | null },
  draw:   { seed, u, close: [ { pitch, intent, value, weight } ] },
  runner_up: { pitch, intent, runs_behind } | null,       // the best legal call with a different pitch
  walk_option: { better_by, reasons: [text], line } | null,   // 4.4a; information only, never the call
  why: {
    line: text,
    mixed: bool,
    rules:  [ { rule: "no_chase_3_0_3_1" | "strike_only_2_0_3_0_3_1", removed: [call] } ],   // only when a rule removed the best call
    coach:  { pitch_around_used, pitch_around_ignored, off_today_used: [name], off_today_ignored,
              shake_off_removed: [name], shake_off_ignored, spot_used },
    pieces: { working_today: { kind, strikes, pitches }, missed_before: [kind] },
    game:   { win_chance_now, run_worth: L, decided: bool, hitter_group: { lineup, value, contact, eye }, on_deck_group },
    borrowed: [ "chase", "wild pitch", "spot" ],          // the borrowed parts that touched this call
    notes:  [ text ]
  },
  values: [ { pitch, intent, value, legal: bool, removed_by: text | null } ],
  diag:   { ms }
}
```
### 6.1 The reason line (proposed wording; goes to Drew before the screens)
- one clear best: "Slider: best pitch here (landing today, 6 of 8 for strikes)";
- the game situation decided it: "Tie game, runner on third: go for the strikeout" or "Up 7: attack, no walks";
- the on-deck hitter mattered: "9-hole on deck: no need to give in to him";
- drawn: "Curveball or slider: too close to call, mixing so he can't sit on one";
- a rule decided it: "3-1: throw a strike";
- pitch-around: "Pitching around: chase pitches only."

### 6.2 Screens (plan step 7, not jobs 2 or 3)
iPad: pitch, spot if any, reason line, runner-up; detail view with borrowed labels, the close calls and notes. Watch: the pitch, and the spot in words.

## 7. What gets deleted
Nothing in jobs 2 and 3. Job 3 lists old V1.4 code that nothing uses; a later job deletes it on Drew's go. V1.3 stays until V1.4 ships.

## Change log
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
