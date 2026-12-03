# PitchIQ V1.4: the full proposal (Dec 2)

**For Drew's go / no-go.** Nothing here is built yet. It replaces the design section of
`PLAN_v14_partner_engine_2026-12-02.md`. The evidence behind it:
- `REPORT_v14_baseline_2026-12-02.md`: V1.3 on the scoreboard;
- `PROPOSAL_v14_foundation_2026-12-02.md`: every weight measured.

**Drew's decisions so far (Dec 2):**
- Hold V1.3; nothing ships until V1.4.
- Hard rules stay hard; soft rules become tradeable.
- The HS / travel 72% fastball rule at 2-0 / 3-1 goes to the data. It is no longer forced.
- A hitter read the data can't measure moves a call's odds at most 2×; one tap moves the mix ≤ 15 points and never makes a call 60%+ alone (Dec 2).
- Graded rows are a test only, never used to size anything. A new blind set is held out.

## Drew's go (Dec 2, 13:08) and his answers to the review

**GO: build now.** The legal check on data terms happens before launch, not before building. The 10 amendments in
`REVIEW_v14_plan_2026-12-02.md` are accepted.

1. **Split:** the V1.4 core ships first; each add-on ships on its own once proven.
2. **HS calls vs real HS usage:** trust the model. Anything more than ~15 points off real usage comes to Drew with the
   reason.
   - **Think of the arsenal as a ranked list:** his most confident, most consistent strike pitch *today*.
   - At 2-0 / 3-0 that is usually the fastball, but not by default. If the slider is landing well today and the fastball
     isn't, the slider can be the hitter's-count pitch.
   - Checked by a property test (below).
3. **One tap:** 30 points is too big. **Set (Claude, Drew can change it):**
   - one tap moves the call mix at most **15 points**;
   - it never makes a call **60%+** on its own, unless the call was already there;
   - a read the data can't measure moves a call's odds at most 2×.
4. **G7:** V1.4 must beat both V1.3 and what real pitchers threw.
5. **G4 labels:**
   - a fresh, independent reviewer with no stake in the plan labels all 198 calls (logical? statistically sound?);
   - unclear calls are decided from Drew's past graded calls, then from research;
   - only what's still unresolved goes to Drew.
6. **PitchIQ logs: not needed now.**
   - **The location goal:** aim at the middle or a broad area and miss off of it, instead of chasing exact spots.
   - Exact spots stay available when they're clearly worth it.
7. **New stored data** (hitter history, the "careful" toggle, the feel tap, delivery time) moves to later releases. The
   core needs no database changes.
8. **When:** as soon as possible.
9. **Hit hard to one side:** the data decides.

**Drew's ruling on the B1 stop (Dec 2, 16:11):**
- The model may use a curveball or slider at 3-0 on a given day, but only when today's evidence **clearly shows** it
  landing for strikes better than the fastball.
- **Engine form (no cliff):** the 3-0 off-speed lean scales with how sure we are that the pitch's strike rate today beats
  the fastball's.
  - none at 50% sure;
  - full at 80%+ sure;
  - smooth in between.
- On top of that: the adaptive hitter, and the 15-point band (below ~80% fastballs at 3-0 goes to Drew).
- Velocity-today stays out of the HS model for now.

**Drew's ruling on evidence steps (Dec 2, 18:11):** one more pitch of evidence (another strike or ball landed today)
moves the call at most **15 points**, the same rule as a tap. A pitch that's working earns its way in over several
strikes; on a clearly good day it can become the main 3-0 pitch. The "below ~80% fastballs at 3-0" check applies to the
engine's behaviour on average across days, not as a cap on a clear day. Checked by property P7.

**Drew's rulings on stage 1 (Dec 2, 19:10):**
1. **Hitter's counts are about throwing a strike** (2-0 / 3-0 / 3-1).
   - The call is the pitch most likely to **land for a strike today**: his normal strike rate with each pitch, updated
     by today's landing (the ranked list).
   - It is **not** the pitch the hitter happens to take: HS hitters taking breaking balls because they expect a
     fastball doesn't count as the pitcher landing it.
   - With no evidence today, the top of the list is his most consistent strike pitch, usually the fastball (the data:
     fastballs land for strikes more often than breaking balls in these counts, pitcher-controlled).
   - The target is the zone.
   - A different pitch takes over only as today's evidence earns it (≤ 15 points per pitch).
   - This replaces the 42%-fastball HS result at 3-1. No usage anchor is added.
2. **Not landing is a hard rule and isn't slowed by the evidence step:** fully blocked once the engine is 80%+ sure the
   pitch isn't landing, with a smooth ramp before that. The 15-point step applies only to soft effects.
3. **No landing-order dip, at any count:** a pitch landing more for strikes never gets less likely, two strikes included.
   The data's small negative two-strike slope is clipped at zero.
4. **Exact spots need a clear margin:** an exact spot is called only when it beats the broad area by more than the
   model's own uncertainty for that pitcher's command. Recheck how misses are counted.

**Still open (watched by G2 / G7):** with two strikes, the engine throws 12–28 points fewer fastballs than real pitchers. This is not an error by itself (Drew's success standard, Dec 2, 23:15); Part A says off-speed saves runs there.

**Drew's rulings on stage 2 (Dec 2, 20:12):**
1. **"A strike counts only when the pitcher lands it" applies at every count,** not just 2-0 / 3-0 / 3-1. Whiffs still
   count normally.
2. **The two unmeasured settings** (humility, i.e. how decisive the engine is, and hitter sharpness) **are set from real
   at-bats:** the real-data replay (G7) and the calibration check (G3) on held-out games, never from graded rows.
3. **Regrade after those settings are set,** so Drew grades once.
4. **Drew's question:** real usage says what pitchers *do*, not what *works*. Measure the outcome of each pitch type by
   count (balls, strikes, whiffs, outs, hits, extra-base hits, runs per pitch), raw and same-pitcher, so the engine
   follows outcomes, not habits.

**Drew's rulings on job 5 (Dec 2, ~21:35):**
1. **Uncertainty-aware decisions (core fix).**
   - Recalibrate the outcome model against real games, so its "how sure" matches reality.
   - Pick the call that's best even in the cautious case: expected runs plus one standard error of its value (k = 1, a
     stated rule, not tuned).
   - The engine is bold where data is thick and careful where it's thin. Today's evidence still moves it within the
     15-point step.
2. **HS humility goes back to the original value (0.010).** The 2024 pick failed its one 2025 check.
3. **Near-ties in location:** when two spots for the same pitch are within the model's uncertainty, the broad area
   wins. P7 judges pitch shares.
4. **Rows that conflict with Drew's rulings go to his regrade** (F6, F7, H3, H4, I2 vs the 15-point tap cap; A3, A4, C6
   vs 2-2 made soft). The rulings win.

**Honesty note:** 2025 has now been looked at once, and that result motivated this fix. From here on:
- nothing is fit or tuned on 2025;
- the final 2025 replay is reported as "seen once before", not fully blind;
- the method and k are fixed in writing before 2025 is opened again.

**Drew's rulings on job 6 (Dec 2, ~23:05):**
1. **Same-pitcher pitch-type effects in the outcome model.**
   - Judge each pitch type against that pitcher's own fastball (within-pitcher), not across all pitchers. A pitcher
     throws his best pitch most, so a pooled comparison flatters off-speed.
   - This matches Part A and the ranked list.
2. **The real miss size for every target** (the inferred spread, about 9–12 in at MLB and wider below), so an exact corner
   wins only when it's truly worth the risk. Job 6's exact spots went 34 → 59 of 98, against the location ruling.
3. **Quality over speed.**
   - Keep the cautious decision (k = 1) at full cost.
   - **G5 becomes ≤ 700 ms** worst first call in node (Drew: "0.67 wasn't that bad"). It was 200 ms.
4. **MLB's strict G3 fail stays on record.** No rule change after seeing results; MLB is a comparison level.

**2025 from here:** it was opened in job 5 and job 6, so it's no longer a blind test.
- Development decisions use 2024.
- 2025 is re-run only once more, at the end of the V1.4 work, labelled "seen twice".
- **The blind evidence will come from G2 sims and shadow mode in real games.**

**Drew's ruling on the standard (Dec 2, 23:15). This overrides every earlier "match real usage" check.**
- The engine is **not** built to mirror how often pitchers throw a pitch. "92% fastballs at 3-0" is usage, not success.
- **The standard is success:** the statistically and logically best option for a good outcome on the pitch, in the
  at-bat and in the game.
  - **Per pitch:** runs, same-pitcher.
  - **Across the at-bat and the game:** the solve, with the win objective late.
  - **Proven by:** the real-data replay, the sims, Drew's blind grading and shadow mode.
- **Real usage is context only:**
  - it is never a target or a flag counted as an error;
  - where V1.4 differs a lot from typical pitchers, the report explains why;
  - the earlier "> 15 points off real usage goes to Drew" check is retired.
- **Success counts the hitter adjusting:** a pitch that works because it's unexpected loses value as it's used more. The
  adaptive hitter accounts for that.

**New property test (P6), the ranked list:** at 2-0 / 3-0 / 3-1, when a non-fastball is landing clearly better today
than the fastball, its share goes up. The hitter's-count pitch follows today's best strike pitch.

---

## 1. What V1.4 is trying to be

The call a great pitching coach would make, backed by the best probability model available, and provable. "Best"
means:
- fewest runs allowed early in the game;
- most wins late (win probability once the game is close and late, as now).

Three promises:
1. **Every call comes from one piece of math,** not a model plus a stack of overrides.
2. **Every number in it is either measured from real data or one of Drew's written rules.** Nothing is sized to pass a
   test.
3. **Every claim is proved on a frozen scoreboard and on data the engine never trained on.**

## 2. The four parts

V1.3 has one model plus about a dozen override layers. V1.4 has four parts that each do one job.

```
  (A) WORLD MODEL            what happens when this pitcher throws this pitch here, to this hitter, in this count
        fitted on real data, all levels at once (hierarchical)
  (B) TODAY'S BELIEFS         what we've learned in this game: is each pitch landing, is he late, is the ump wide,
        Bayesian estimates with error bars, updated every pitch
  (C) THE CALL               the best mix against a hitter who adapts, inside Drew's hard rules
        one constrained game solve over the whole at-bat
  (D) THE WHY                which terms made this call beat the next best, in plain words
```

### (A) The world model: real data, every level at once

**What it predicts, per pitch:** swing, take, whiff, foul, ball in play (and its quality), hit by pitch, and wild pitch /
passed ball. It does this for every pitch kind × target × count × level, adjusted for:
- the pitcher's grade, command, velocity and shape;
- the hitter;
- how familiar the hitter is with the pitch.

**How it changes:**
- **One hierarchical model across MLB, D1, D2, D3, HS and travel.** Each level gets its own numbers where its own data
  is strong, and leans on the levels above where it's thin. The model decides how much to borrow from the data itself.
  This replaces the hand-set level fudges:
  - RHO_L = 0.6;
  - the per-level confidence and read weights;
  - the outcome shifts.
- **The pitcher is controlled for** (each pitcher gets his own adjustment in the fit). This fixes the HS inversion found
  in the audit: in V1.3's HS table, off-speed looked easier to land than the fastball, because the fit couldn't tell
  "curveballs land" from "the pitchers who throw curveballs at 3-0 are the ones who can land them".
- **The 26 never-fit model parameters get fit, or deleted.** The parameters found to do nothing are deleted now. Nine do
  nothing anywhere; any others that never move a call in any test state go the same way.
- **Wild pitches and passed balls by target height and catcher.** The audit found V1.3 ignores height. A curveball in the
  dirt with a weak catcher and a runner on 3rd should cost what it really costs.
- **2026 never enters any fit or calibration.** This fixes the audit's leak, where 2026 totals touched calibration.

**Data and where it runs:** HS and college pitch-level data through 2025, Statcast for MLB. Fit on the desktop (64 GB).
Held out: the whole 2025 season, per level.

### (B) Today's beliefs: Bayesian live updating

Every in-game signal updates a belief with an error bar. Thin evidence moves the call a little; strong evidence moves
it a lot. No thresholds and no on/off switches.

| Signal | V1.3 | V1.4 |
|---|---|---|
| Is a pitch landing today | Strike count vs a threshold; the block fades in over a band; "hot" flips on at a threshold (the 7th-of-9 cliff) | A running estimate of his true strike rate with this pitch today vs his normal, with its uncertainty. It feeds the world model directly, so a pitch landing well is used more because its outcomes really are better, with no bonus. "Not landing" stays a hard rule (section 3), decided on this estimate. |
| Hitter timing (late / early taps) | A flat bonus (up to 24× the odds), then a cap | Evidence about his timing. Its effect on whiff and contact by pitch and spot is **measured from data** where timing is recorded. Each tap counts for a little and consistent taps add up. Where the data can't measure it, the effect is bounded at **2× a call's odds** (Drew). |
| Crowding, went-back, hit hard on one side | Flat bonuses (up to 90× the odds) | The same: measured where possible, otherwise bounded at 2×. "Hit hard on one side" feeds the existing fitted matchup memory instead of a separate credit. |
| Fouled straight back | A flat penalty | Evidence that he's on that pitch at that spot, so its whiff / contact odds shift (bounded at 2×). |
| Umpire's zone | A prior of 200 takes (hand-set) | The same structure, with the prior strength fit from data. |
| Command and fatigue | Confidence rules, the pitch-count cap | Command estimated from today's misses (with the count-misses fix the audit approved). Fatigue as a fitted decline by pitch count and level. The pitch cap stays hard. |
| What the hitter has seen today | Belief with prior weight 32 | The same idea, with the prior weight fit from real hitter behavior instead of set by hand. |

### (C) The call: one constrained game solve

**Today:** V1.3 already solves a guessing game with the hitter, but it is boxed in.
- The hitter's sharpness is the same hand-set number (0.010) that also sets how spread out the pitcher's calls are.
- The answer then goes through floors, caps, blocks, fades and a tie-break, which overwrite it.

**V1.4:**
- **The hitter is his own player.**
  - He guesses what's coming from the situation and from what he's seen today, and he sits on a pitch type and height.
  - How sharp his guessing is comes from real data: how much hitters actually punish predictable pitchers. Real usage by
    count (desktop B4) and outcome data pin it down.
  - It is one fitted number per level, not a hand-set setting.
- **The pitcher's mix comes out of the game.** Against a hitter who punishes predictability, the best plan is a mix.
  That mix replaces:
  - the temperature;
  - the "never-pick" windows;
  - the count-specific spread patches (3-0, 0-0 / 1-0);
  - the big-spot tightening.

  One small "humility" term remains, so the engine hedges a little against its own model being wrong. Its size is set
  by the model's measured error on held-out data, never by graded rows.
- **Drew's hard rules are limits inside the solve.** The engine finds the best mix that obeys them. Nothing is applied
  afterwards. When a limit decides a call, the why line says so.
- **The whole at-bat is solved, not one pitch.** The count-by-count plan already exists (the PA table). V1.4 keeps it,
  with the adaptive hitter inside it, so setting up a pitch for later is valued by the game itself. That replaces flat
  setup credits wherever the data can value the setup. Setups it can't value (section 3) become small priced terms,
  bounded at 2×, with Drew's sign-off.
- **Speed:** one solve per at-bat situation, cached, warm-started from the last pitch, and run in the iPad's background
  thread. Target: ≤ 200 ms in the worst case (V1.3: 1,253 ms).

### Location: broad targets by default (Drew, Dec 2)

Pitchers aim at an area and miss within it. In V1.3, 41% of called mix in the graded rows goes to a corner (37% down-away).

V1.4 changes this:
- The miss spread is fit per level.
- The default call is a broad target: the zone, a half, or middle.
- An exact corner is called only when it clearly beats the broad target for this pitcher's command and today's landing.
- The coach can always pick a spot.
- The target is shown as an area sized to his command.

### (D) The why line: from the real math

The why line is built from the actual difference between the chosen call and the next best. Examples:
- "Fastball up-away: he's late on the fastball (worth +0.03 runs here), and the slider isn't landing today (rule)."
- "Mixing in the changeup: he's sitting fastball after three in a row."

No guessed explanations, and it never says a read mattered when the math didn't use it. This fixes the audit's
"inaccurate why line" problem.

### Nothing built so far is thrown away: where each baseball idea lives (Drew, Dec 2)

The four parts are the same ingredients V1.3 already has, organized so each can be tested on its own and nothing can
overwrite the math afterwards. A pitching coach already thinks in these four steps: the scouting report, what he's seen
today, the call, and why.

| Ingredient (already in V1.3) | Where it lives in V1.4 | What changes |
|---|---|---|
| **Tunneling:** the ball's flight is simulated; two pitches score high when they look alike at the hitter's decision point (175 ms before the plate) and split after it, and lose credit when the release point differs | A: it changes the next pitch's whiff and chase odds | Its effect sizes were fit on MLB data. The tunnel score's own weights (0.6 / 0.4 and the inch scales) are hand-set: V1.4 fits them, and fits the effect per level. |
| **Perceived speed and timing:** speed gaps between pitches, his timing | A, with B for today's timing taps | Refit per level; taps become evidence (2B) |
| **Eye level:** changing heights pitch to pitch | A | Refit per level |
| **Repetition:** the same pitch, or the same pitch to the same spot, gets easier to hit | A | The repeat effects are hand-set now; V1.4 fits them |
| **Familiarity:** times through the order, what he's seen today | A (familiarity), B (today's sightings) | Prior weight fit from real hitter behavior |
| **Pitch physics:** shape (ride, run, sweep, depth), velocity, slot and release, movement by level | A | Refit with pitcher control |
| **What's working today:** landing, command, a pitch that's on | B, feeding A | Smooth estimates with error bars instead of thresholds and bonuses |
| **Sequencing and setups:** fastball up then curve down; in then away; steal strike one; climb the ladder | C: the at-bat is solved as a whole, so a pitch that makes the next one better (by tunneling, eye level, timing) is valued for that | Today these sit half in the fitted terms above and half as flat setup credits. V1.4 lets the fitted terms carry them, measures each setup on real data, and keeps any it can't measure as a small priced term (≤ 2×) with Drew's sign-off. |
| **The guessing game:** what he's sitting on | C | The hitter's guessing sharpness is fit per level instead of hand-set |
| **Matchup memory:** what he did against this pitch earlier today | A / B | Kept (already fitted) |

**New sequencing ideas to test (research pass, Dec 2).** Each is measured on real data, controlling for the pitcher:
Statcast for MLB, and college / HS wherever pitch order and location are recorded. Each is kept only if the effect is
real at that level.

1. **Doubling up** (the same pitch twice in a row). The research says hitters expect a change after a changeup, and
   pitchers double up after missing with a first-pitch fastball. V1.3's hand-set repetition penalty may be unfairly
   against it. Test the value of the same pitch back-to-back, by kind and count.
2. **Which way the speed change goes.** One study found a second fastball in a row gets more whiffs than a fastball
   right after a changeup. Test the direction (fast→slow vs slow→fast) instead of assuming any speed gap helps.
3. **The crossover penalty.** A fastball down-away followed by a changeup up-in raises the chance the slower pitch is hit
   hard. Test it as an anti-pattern (like V1.3's sinker-after-changeup rule).
4. **Pitching backward:**
   - first-pitch and hitter's-count breaking balls (high called-strike rates at 0-0);
   - the modern "your best strike pitch isn't always the fastball" view.

   Now that the HS 72% and fastball floors are gone, the adaptive hitter and the data decide when backward pays.
5. **Late on the fastball: keep throwing it, or go soft?** Coaching sources split. V1.3's rule says fastball up or in;
   the classic catcher's view says a curve or change catches him. The data decides, per level.
6. **Arsenal-level tunneling.** A slider plays off the fastball even when it isn't thrown right after one. Test the
   tunnel against his main fastball as well as against the previous pitch.
7. **Times through the order as hitter learning.** Recent research says the third-time-through penalty mostly comes
   from the best hitters learning. Test familiarity by hitter quality, and the value of a pitch or sequence not yet shown
   today.
8. **Count path.** Calls and swings differ in a 3-2 that started 0-2 vs one that started 3-0. Test whether hitters
   protect differently by path.
9. **Front door / back door** (V1.3's S5, built but switched off). Re-test on the new data.

Tested and not adding: "spin mirroring" by itself. Research found it isn't the deciding factor in a sequence.

**Every hard rule and judgment call checked against research:** `REVIEW_v14_logic_calls_2026-12-02.md` (✅ backed / ❌ not backed / 🔍 review), with seven new logic calls to test. All nine sequencing ideas above are in (Drew, Dec 2).

**Levels differ, and the data sets how much.** One model doesn't mean one-size-fits-all. Each level gets its own
numbers, so:
- **HS:**
  - balls and walks cost more, because the fitted count values are steeper;
  - landing the pitch matters most;
  - hitters punish predictability less, so the engine leans harder on its best strike pitch.
- **College and MLB:**
  - hitters adapt more, so sequencing, tunneling and mixing earn more.

These differences come out of each level's own data. They are not hand-set. If Drew sees a level difference the data
doesn't show, it comes back to him with the numbers.

## 3. Every rule: what happens to it

**Hard rules (limits inside the solve; never broken):**

| Rule | Note |
|---|---|
| A shake-off, or the coach's "not that pitch" | As now: a second shake-off is a hard switch |
| Confidence cutoff (his trust in a pitch today) | The cutoff stays; the band under it becomes a smooth part of the solve, not a re-solve per combination |
| Not landing today | Decided on the Bayesian landing estimate (section 2B). Fixes the audit's 4th-throw switch. |
| No chase at 3-0 / 3-1 | Unchanged |
| Pitch cap, fatigue and injury limits | Unchanged |

**Moved from hard to soft by Drew (Dec 2):** attack the zone at 2-2 (valued per level, by the pitcher's command and by today's landing) and mashed (evidence with a small weight). "Fouled straight back" is dropped, and the runner-on-3rd half of the ground-ball rule is removed. See `REVIEW_v14_logic_calls_2026-12-02.md`.

**Soft rules (each becomes data, a bounded priced term, or is deleted):**

| V1.3 soft rule | V1.4 |
|---|---|
| HS fastball floor table (decides ~30% of HS calls) | **Deleted.** The rebuilt HS model decides. Checked against real HS usage (B4); any big gap comes to Drew. |
| HS / travel 72% fastball at 2-0 / 3-1 | **Deleted** (Drew: the data decides). The same check against real usage. |
| College 50% off-speed floor, tie fades, ramps | **Deleted** |
| Read cap and hot cap | **Deleted as output squishes.** Reads can't be oversized any more (2× bound). P2 still checks that no single tap scripts an at-bat. |
| late_fb, early_os, crowd, squared_up, away, went_back | **Measured** where data records the signal; **bounded at 2×** where it doesn't |
| hot | **Deleted:** today's landing feeds the world model directly |
| plus_opp (plus changeup / slider vs opposite side) | **Measured** from the platoon and pitch-grade data. The audit found V1.3 made a grade-4 changeup 85–95% early in the count. |
| ride_up_2k (riding fastball up with two strikes) | **Measured:** the shape and height terms already do this, if real |
| Ground-ball rule (down with a double play on or a runner on 3rd) | **Measured:** the in-play model by location already values ground balls. Drew sees the before / after. |
| Setup / payoff credits (S1, S3, S6, S7, S9, N2) | **Valued by the at-bat solve** where the data shows the setup works; otherwise bounded at 2× with Drew's sign-off, or dropped |
| Swing-path tag | **Measured** if the tag data supports it; otherwise bounded at 2× |
| Tie-break | **Deleted** (it moves less than 1 pt) |

## 4. Every hand-set number: what happens to it

Measured on V1.3: 68 hand-set numbers, each halved, over the 98 graded rows. About 19,000 fitted numbers (the zone,
count, run and mean-preservation tables) are refit, not swept.

| Group | Biggest effect on V1.3 calls | V1.4 |
|---|---|---|
| Call windows, location window, temperature, taper | 11–17 pts avg; top call changes in up to 35 rows | Replaced by the game (section 2C) plus one humility term set from held-out error |
| Per-level read / confidence weights (hL, cL), RHO_L | Up to 14 pts avg | Replaced by the hierarchical model |
| 26 never-fit model parameters | 3–6 pts avg, up to 30 | Fit on the desktop, or deleted (9 do nothing anywhere) |
| 9 coaching credits, setup credits, GB credit, mashed penalty | Each holds up exactly its own graded row | Section 3 |
| Floors, caps, tie-break | Section 3 | Deleted |
| Switches: hot threshold, "late" threshold, mashed count, big spot | The cliffs found by P3 | Smooth estimates (section 2B); mashed stays a hard rule |
| Belief prior (32), umpire prior (200), confidence steps, comeback count | Inactive in graded rows | Fit from data where possible; otherwise documented as Drew rules |

**At V1.4 ship,** every remaining number appears in one public table, labelled with:
- **fit** (with its data source);
- **rule** (with Drew's ruling and date); or
- **derived**.

Nothing unlabelled.

## 5. Levels

- **High school and travel:**
  - Rebuilt from HS data with pitcher control.
  - 7-inning game, so "late" means the 5th on.
  - Wild-pitch risk by height and catcher matters most here.
  - Travel shares HS's model unless its own data differs.
- **D3, D2, D1:**
  - Refit with the same method ("college math and weights redone").
  - D2 gets its own numbers wherever its data allows, and any number it borrows is labelled.
- **MLB:** the anchor level the others borrow from.

## 6. The audit's blind spots: where each is fixed

| Fresh-audit finding (Dec 2) | Fixed by |
|---|---|
| HS model inverted; the floor made 58 of 60 decisions | 2A pitcher-controlled HS refit; floors deleted |
| 4th-throw block switch | 2B landing estimate; the block decided smoothly |
| plus_opp makes a grade-4 changeup 85–95% early | Section 3: measured, not a flat credit |
| No paired edge sims since Nov 26; no college edge shown | G2 with the adaptive hitter, at every level (desktop) |
| Pace grows exponentially with pitches in the band | 2C: one solve, no per-combination re-solves |
| Why line inaccurate | 2D |
| 2026 totals leak into calibration | 2A: 2026 excluded everywhere, enforced by a test |
| Wild pitches ignore height | 2A |
| CI can't catch regressions | Per-check allowlist; the scoreboard becomes must-pass in CI at the V1.4 candidate |
| Double tap logs an extra pitch; no busy feedback | App fixes (tested patches exist from the audit) |
| D2 rollback blank screen | App fix (tested patch exists) |
| D6 still open | Re-checked on V1.4; comes to Drew if it still fails |

## 7. The app side

- **iPad:**
  - The JS engine is rewritten to match the new Python engine exactly (Python = JS parity on every case, as now).
  - The solve runs in the background thread; the screen never freezes.
  - The audit's game-day fixes go in: double-tap guard, busy feedback, the mix list, why-line suppression when nothing
    decided.
- **Learning:**
  - New outcome tables change the outcome version, so each pitcher's learned profile relearns once (as at 1.3.4).
  - The per-pitcher learner stays; its output becomes a prior in part B.
- **Watch:** shows the same call and short why. No hardware change.
- **Website demo:** gets the V1.4 engine copy, checked identical, as now.
- **Rollback:** V1.3 stays on the iPads until Drew says go. The rollback path to V1.3 gets an end-to-end test (the D2
  blank-screen fix).

## 8. How we prove it (ship gates)

V1.4 ships only when every gate passes, per level. All run with `python3 v14/gates.py`. V1.3's results are frozen in
`v14/baseline.json` and never edited.

| Gate | Pass means | V1.3 today |
|---|---|---|
| G1 Rules | Hard checks 100%. Graded rows: every change shown to Drew; no hard-rule row broken. | FAIL ("hit hard once"); 96/98 |
| Blind set | ~40 new situations Drew grades without seeing the call; V1.4 passes at least as many as V1.3 | not built yet |
| P Properties | No cliffs. No single tap makes a call 80%+. A measurable read moves no more than the data supports; an unmeasurable one no more than 2×. Landing order holds. Hard rules hold in every swept state. | FAIL |
| G2 Edge | Paired sims vs a reference staff (real usage, B4) against the adaptive hitter: runs allowed not higher at 2 SE, at every level. V1.4 also beats V1.3 in the same sims. | pending (desktop) |
| G3 Calibration | Held-out 2025 per level: predicted vs real swing / whiff / ball / in-play within error, by count × kind | pending |
| **G7 Real-data replay (new)** | On real 2025 at-bats the engine never trained on, estimate the runs a pitcher would have allowed following the engine instead of what he threw. Off-policy evaluation: the model's estimate, corrected where the engine's mix overlaps what pitchers actually threw. | not built yet |
| G4 Logic × statistics | 198 fixed calls labelled by a coach (logical?) and a stats reviewer (sound?): none "neither", each one-sided bucket under 10% | pending |
| G5 Pace | ≤ 700 ms worst case in node (Drew, Dec 2: quality over speed; was 200) | FAIL (1,253 ms) |
| G6 Engineering | Python = JS; export check; version bump; CI must-pass | PASS |

**G7 is the cutting-edge test.** Simulations only prove the engine beats its own idea of baseball. The replay asks
whether, on real at-bats it never saw, real hitters would have done less damage against the engine's calls than against
what was actually thrown.

## 9. Order of work

At every step, Drew sees the scoreboard and every graded row that changed before the next step starts.

1. **Desktop data** (the prompt is ready, updated with today's decisions):
   - B1 HS ground-up refit with pitcher control;
   - B2 college refit;
   - B3 wild pitches by height × catcher;
   - B4 real usage by count;
   - the V1.3 sim baseline;
   - plus the hierarchical cross-level model, the hitter's guessing sharpness, and the timing / read effects where
     recorded.

   **Stop if** the HS data, with pitcher control, still says off-speed is easier to land at 3-0. In that case Drew
   decides with the numbers in front of him.
2. **Here, Python engine:**
   - the constrained game solve with the adaptive hitter;
   - hard rules as limits;
   - floors, caps, tie-break and switches deleted.

   Checked on G1, P and G4 after each piece.
3. **Here, Python engine:** live beliefs (landing, reads, umpire, command) and the why line from the math.
4. **The new world model plugged in** when the desktop fits land: G3, G7.
5. **JS twin and iPad:** parity, background thread, G5, the app fixes.
6. **Desktop:** G2 paired sims on the candidate.
7. **The blind set graded by Drew,** the G4 labels, then a fresh nine-lens audit with no prior context. Then YES / NO.

## 10. Risks, said plainly

- **HS data may not answer everything.** If a read (crowding, swing path) isn't recorded, its effect can't be measured.
  It gets the 2× bound and Drew's sign-off, not a fake measurement.
- **The cross-level model may not fit cleanly on the first try.** Fallback: separate per-level fits with explicit
  shrinkage, reported the same way.
- **The adaptive hitter is a model too.** If his sharpness is wrong, so is the mix. That is why it's fit from real
  behavior and checked three ways: real usage (B4), G2 and G7.
- **Calls will change, some a lot**, especially at HS where floors decided 30% of each call. Expect some graded rows to
  fail at first. Each one comes to Drew with the reason: either the row gets regraded, or it shows the engine is wrong
  and the engine gets fixed. No rule is resized to pass it.
- **Speed on the iPad** is the main engineering risk. If 200 ms isn't reached, the engine precomputes the next pitch's
  calls while the current one is in the air.
- **No field evidence until it's used in games.** Plan: shadow mode. V1.4 logs its call next to what was actually
  thrown in real games, without being shown, before it ever replaces V1.3.

## 11. What Drew needs to do

1. Say go (or change anything above).
2. Run the updated desktop prompt (sent with the go).
3. Grade the ~40-situation blind set when it's ready (about 30–40 minutes).
4. Review changed graded rows at each checkpoint.
