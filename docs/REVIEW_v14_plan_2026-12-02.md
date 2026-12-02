# V1.4 plan review: six lenses, then the engine it produces (Dec 2)

**Reviewed:**
- `PROPOSAL_v14_full_2026-12-02.md`;
- the logic review `REVIEW_v14_logic_calls_2026-12-02.md`.

**Checked against:**
- the codebase (engine.py, 4,179 lines; app/engine.js, 2,262; app/worker.js already exists; the learner already stores
  logged target vs landing);
- the data docs (`RESEARCH_hitter_data_sources`, `RESEARCH_hs_data_analysis`).

The same author wrote the plan and this review, so the review tries to hit it hardest where it is weakest.

**Verdict:**
- **The engine it describes is the right engine: YES.**
- **The plan as written: not ready.** It needs 10 amendments (end of this doc). The biggest is about data: the plan
  promises to measure things at HS and college that our HS and college data can't measure.

---

## Part 1: how it gets built

### Software engineer (codebase)

1. **Build V1.4 next to V1.3, not on top of it.** engine.py is 4,179 lines of rules that depend on each other. Ripping
   them out in place is the riskiest path.
   - Write a new core module behind a version switch.
   - Keep V1.3 runnable for the scoreboard, the paired sims and rollback.
   - Delete V1.3 code only after V1.4 ships.
2. **Prove the solver is fast before committing to it.** The plan says one solve will be faster than V1.3 (1,253 ms).
   That isn't proven: a hitter who learns across the at-bat is *more* math, not less.
   - First, a 2–3 day spike: a prototype solve in Python and node, timed on the worst case.
   - Fallbacks if it misses: summarize the hitter's belief by pitch class, precompute per count, warm-start, compute the
     next pitch while the ball is in the air.
3. **The JS twin doubles every change.**
   - Keep the JS core small: the solver plus the exported tables. All fitting stays in Python.
   - Extend parity beyond goldens: the property-sweep states run on both engines.
4. **A deletion plan.** About 500 lines of rule code per engine go, plus the old test suites built around those rules.
   Retire those suites on purpose, with a list. Don't leave them red.
5. **Define the new output contract on day one.** The app needs a fixed shape for the call so UI work can run in
   parallel: pitch, target area and its size, the mix, the deciding terms for the why line. The worker already exists.
6. **The why line for a mix needs real design.** In a game solved against an adapting hitter, the pitches in the mix are
   close to equal in value; that is why it's a mix. So "fastball beat slider by 0.03 runs" is usually near zero and
   meaningless. The why line has to explain:
   - why it's a mix ("keeps him from sitting slider");
   - what shaped the mix (a rule, what's working today, a read).

### Data management engineer

1. **The data can't measure everything the plan says, at every level.** This is the most important finding.

   | Data | Has | Doesn't have |
   |---|---|---|
   | MLB / MiLB Statcast | pitch type, location, movement, speed, bat tracking, stance | catcher target (where he aimed) |
   | HS (Perfect Game, 4.6M pitches) | pitch type, velocity (94%), pitch order, count, results, handedness | location |
   | College (box-score play-by-play) | pitch-by-pitch ball / strike / foul / in-play by count | **pitch type, location, velocity** |
   | PitchIQ's own logs | target **and** landing, results, reads | volume, until customers opt in; production data needs Drew's go |

   **What follows from that:**
   - **Measurable at HS:** sequencing by pitch type (doubling up, speed-change direction, pitching backward), velocity
     today vs normal (the HS data already shows it: whiff 19.8% at 3+ mph below his norm vs 25.8% above), and count
     behavior.
   - **MLB / MiLB only:** tunneling, eye level, crossover, miss spread, crowding and swing path. These can only be
     *borrowed* into HS and college.
   - **College has no pitch types at all,** so pitch-type effects at college are borrowed too.

   Borrowing is fine if it's honest. The plan must carry an **effect × level table**, with each cell marked measured,
   borrowed (from where, with what shrinkage) or a bounded rule. Without it, V1.4 repeats V1.3's "RHO_L = 0.6" problem
   in a nicer form.
2. **Where he aimed isn't in public data.** "Fit the miss spread per level" needs aim vs landing. Public data has only the
   landing.
   - Best source: PitchIQ's own logs (target + landing), but customer opt-in is "future" and reading production data
     needs Drew's go.
   - Interim: infer aim from the landing spread (a mixture model on MiLB / MLB), and label it inferred.
3. **Lineage.**
   - Every fit writes a manifest: source files and their hashes, seasons, row counts, seeds, script commit.
   - The manifest goes in git; the data stays out.
   - The 2026 exclusion becomes a test that fails if any 2026 row is read, not just a policy.
4. **New stored data means database changes.**
   - Hitter chase-zone history, the "careful with this hitter" toggle, the pitcher's feel tap and delivery time need new
     fields.
   - That means Supabase schema, RLS, sync and offline handling on the iPad.
   - All of it is production work, so it needs Drew's go. The opponent-database plan already covers part of it.
5. **Learner migration.** Each pitcher relearns once. Keep the raw logs so relearning is a replay, not a loss.

### Project manager

1. **Scope grew all day.** This morning's plan was a refit plus a constrained solve. It is now:
   - four parts;
   - nine sequencing tests;
   - seven new logic calls;
   - a location rework;
   - G7;
   - shadow mode;
   - app and database changes.

   With a deadline of "now", that's how the V1.3 loop happens again. **Split it:**
   - **V1.4 core (ships):**
     - HS / college refit;
     - the constrained solve with the adaptive hitter;
     - every floor, cap and switch deleted;
     - broad targets;
     - reads as bounded evidence;
     - the runner-on-3rd fix;
     - 2-2 and mashed made soft;
     - foul-back removed;
     - why line v1.
   - **V1.4.x (each ships on its own, once validated):**
     - each sequencing idea;
     - hitter chase zones;
     - the velocity form signal;
     - the coach toggles;
     - the G7 refinements.
2. **Critical path:**
   - desktop data → world model;
   - solver spike → constrained solve → JS → sims.
   - In parallel: the output contract and UI, the blind set, the effect × level table.
3. **Gates need numbers before work starts:**
   - the G7 pass bar;
   - the P2 single-tap limit;
   - who labels G4 (Drew as coach? an independent stats reviewer?);
   - the blind set's pass rule.
4. **Drew's time is the bottleneck.** Every review is a short packet: the scoreboard, the changed graded rows and the
   reason for each. Batched, not daily.
5. **Season timing.** Shadow mode needs real games. Work back from the first games Drew wants it in, and put a date on
   the candidate.
6. **Stop rules written in advance:**
   - if the solver spike misses pace → the fallbacks above;
   - if a level's data can't support an effect → it's borrowed or waits;
   - if V1.4 can't beat V1.3 on the scoreboard → it doesn't ship.
7. **Data terms.** Drew chose to use the scraped and Statcast data. Claude suggested a legal read before selling V1.4
   built on it. That stays on the list before launch.

---

## Part 2: what the plan says

### Software engineer (design)

- **Good:**
  - Four parts with one job each, which can be tested separately.
  - Rules as limits inside the solve.
  - Every number labelled.
- **Watch:** "small priced terms with Drew's sign-off" can grow back into a patch layer.
  - Keep a hard list of them, each with a ruling.
  - Every one goes through the P2 / P3 property sweeps.
  - Cap how many there can be.

### Pitching coach

- **Good:** it thinks the way a coach thinks.
  - Level, then the pitcher, then today.
  - Reads hand off to what's working.
  - Sequencing is valued.
  - Broad targets.
  - Strike one.
- **Concerns:**
  1. **Calls will change, most at HS.** Real HS pitchers throw 87% fastballs at 2-0 and 92% at 3-0. If the refit calls
     much more off-speed there, a coach won't trust it unless the why line and the real-usage check back it up. Show
     Drew a level-by-level "what changed vs V1.3" sheet before shadow mode.
  2. **A mix looks random to a coach** ("why a curve here?"). Say it honestly ("mixing, he's sitting fastball"), and
     offer the second-best option at a glance.
  3. **Dugout taps.** It must call well with zero extra taps. Every new input is optional.
  4. **Cold start.** A new pitcher with no history starts at his level's averages, plus his bullpen charting.
  5. **Hitter history depends on coaches entering hitters.** That's the opponent database; until then, level averages.

### Statistician and probability

1. **Pitcher control fixes only part of the bias.** It removes "curveball pitchers are the good ones". It doesn't remove
   "he throws the curve at 3-0 on days it's landing".
   - The HS data has pitch order, so add "how this pitch has landed so far today" as a covariate.
   - That also *measures* the "what's working today" effect at HS instead of assuming it.
2. **Many ideas tested at once means some will look real by luck.** That's 9 sequencing ideas + 7 logic calls + reads ×
   5 levels.
   - Write the test list down first.
   - Fit on 2024 and earlier, confirm on 2025.
   - Control the false-discovery rate.
   - Ship only what confirms.
3. **The hitter's guessing sharpness may be hard to pin down.** Usage tables describe pitchers, not hitters.
   - Identify it from how hitters' swing decisions respond to a pitcher's tendencies. That is feasible in MLB data;
     HS has pitch order and types, so it's partly feasible there.
   - Report a sensitivity range, not one number.
4. **G2 sims are circular** (our model plays our model). Necessary, not sufficient.
5. **G7 (real-data replay) is the strongest test, but it's limited:**
   - **MLB:** full.
   - **HS:** pitch type × count only (no location).
   - **College:** not possible beyond balls and strikes (no pitch types).

   It needs a model of what pitchers actually chose. Calls pitchers rarely make (more backward pitching, say) give noisy
   estimates. Report the effective sample size, and use a doubly robust estimator.
6. **Error bars must be right, not just predictions.** Part B's uncertainty is checked: does "80% sure" come true 80% of
   the time?
7. **Expectations.** Research says sequencing effects are real but modest. Most of V1.4's gain will come from:
   - removing distortions (HS floors, oversized bonuses);
   - the HS refit;
   - honest location and miss.

   Small additions come from sequencing. The edge over a good human staff has to be proven (G2, G7, shadow), not
   assumed.

---

## Part 3: blended. What V1.4 is after it's built, and is it what we want?

**In a game:**
- The coach taps the same things as now.
- The iPad (and watch) shows:
  - the pitch;
  - a target **area** sized to the pitcher's command;
  - a one-line why;
  - the second option at a glance.
- Calls adapt to what's landing and what the hitter has seen.
- At HS, calls come from HS data: no floor bending them.
- Hard rules are never broken, and when one decides a call, the why line says so.
- No tap swings an at-bat; no small change flips a call.
- It answers in under 0.2 s, on a background thread.
- Every number in it has a label: data, rule, or derived.

**Is it the engine we want?** Yes, if three things hold.
1. **Honest borrowing.** HS and college effects measured where their data allows and labelled "borrowed" where it
   doesn't. Otherwise it's V1.3's fudge in better clothes.
2. **Explainable mixes.** Coaches only follow calls they understand.
3. **Scope held to the core,** with the add-ons proven one by one. Otherwise it's the V1.3 loop again.

**What it will not be:** a magic edge from sequencing tricks. It will be:
- the most honest engine;
- strongest at HS;
- robust;
- explainable;
- proven on data it never trained on.

That is the realistic "legendary": it's right more often, it can show why, and it can prove it.

---

## The 10 amendments (proposed for Drew's go)

1. Build V1.4 alongside V1.3 behind a version switch; delete V1.3 code only after ship.
2. A 2–3 day solver speed spike before full build, with written fallbacks.
3. An effect × level identifiability table (measured / borrowed-from / bounded rule), shown to Drew, before any fitting
   claims.
4. Add "landed so far today" as a covariate in the HS fit; it also measures "what's working".
5. Pre-register every new test; fit on ≤ 2024, confirm on 2025, control false discoveries; ship only confirmed.
6. Split V1.4 core vs V1.4.x (cut line above).
7. Gate numbers fixed up front (G7 bar, P2 limit, G4 labellers, blind-set pass rule).
8. A why-line design for mixes, plus the second-best option on screen.
9. Data manifests in git; the 2026 exclusion enforced by a test; the miss model labelled "inferred" until PitchIQ logs can
   be used (with Drew's go).
10. A "what changed vs V1.3" sheet per level for Drew before shadow mode; zero-tap calling must be good on its own.
