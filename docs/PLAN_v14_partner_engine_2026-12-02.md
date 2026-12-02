# V1.4 plan: the partner engine (2026-12-02)

**Drew's direction (Dec 2):**
- Rebuild the HS model from the ground up.
- Redo the college math and weights.
- Fix the blind spots.
- The engine shouldn't just respect the rules; it should work with the rules to make the best logical and statistical
  call.
- Hold V1.3 (nothing ships until V1.4). Hard rules stay hard; tuning rules become tradeable. Deadline: as soon as possible.

**Why:** the fresh V1.3 audit (docs at /home/claude/fresh, Dec 2). Seven of nine lenses said NO.
- At HS the floor makes the call in 58 of 60 count cells, over a model that thinks off-speed lands easier than the
  fastball.
- College over-mixes against its own model.
- Flat bonuses script at-bats.
- Rules overwrite the optimizer after the fact, so the why line can't explain calls.
- No evidence the calls beat an average staff.

## The design change

**Today:** the optimizer picks a mix against a hitter who barely guesses. Then floors, caps, blocks and bonuses overwrite
it.

**V1.4:** one solve.
- **Hard rules are constraints** the solve must satisfy. They come from ruling 16 plus the Nov 28 rulings:
  - shake-offs and coach bans;
  - the confidence cutoff;
  - not landing today;
  - no chase at 3-0 / 3-1;
  - the zone at 2-2;
  - mashed;
  - fatigue and injury limits;
  - the HS / travel 72% fastball at 2-0 / 3-1 (with the ramp);
  - the read and hot caps.
- **Soft rules become priced terms.** These are the HS fastball floor table, the college 50% off-speed floor, the coaching
  credits, the never-pick windows and the temperature. Each one is either:
  - fit from data;
  - kept as a penalty whose weight is validated on the gates below; or
  - dropped, if the data and the gates don't support it.
- **The hitter adapts.** His guess is a noisy best response to what the pitcher throws, so predictability has a price,
  and the mix comes out of the game instead of a hand-set temperature.
- **The why line** is built from the terms that actually decided the call: constraint, data term or priced rule.

## Ship gates (V1.4 ships only when all pass, per level)

- **G1. Rules.**
  - Hard rules 100% (hard_checks, the H13 rows).
  - Drew's graded read-through at least as good as V1.3 (96/98); every changed row goes to Drew.
- **G2. Edge (ruling 17).**
  - Paired sims against the reference staff, with an **adaptive hitter**, at every level.
  - Runs allowed not higher than the reference at 2 SE; walks within the ruled band.
  - Run on the desktop (64 GB).
- **G3. Calibration.** The outcome model is held out on 2025 per level, with count × kind calibration error reported.
  2026 stays untouched.
- **G4. Logic × statistics.**
  - 198 fixed calls (the Dec 2 sheet) are labelled independently by a coach (logical?) and a stats reviewer
    (statistically sound?).
  - Target: no call labelled neither; "logical only" and "statistical only" each under 10%, each one explained.
- **G5. Pace.** Worst-case call (8 pitches, every band active) ≤ 200 ms CPU in node. The solve runs in the worker; the UI
  never blocks.
- **G6. Engineering.**
  - Python = JS (golden plus stress states).
  - CI must-pass on everything except named known-red checks (per-check allowlist).
  - Export check in CI.
  - Version bump on every call change.

## Work, in two parallel tracks

**Track A: here (engine and app).**
1. **The scoreboard first:**
   - the G1–G6 harness in one command (`python3 v14/gates.py`), CI-wired;
   - V1.3 (f799d0a) recorded as the baseline;
   - the G4 call sheet and labelling protocol fixed.
2. **The constrained solve:**
   - hard rules as constraints inside the game solve (Python reference first, then JS);
   - the adaptive hitter;
   - no exponential blends (constraints replace the fade-mask enumeration);
   - the solve in the worker.
3. **Soft rules priced:** each tuning rule becomes a fitted or validated term; the plus-pitch bonus (Drew's Dec 2 ruling:
   two strikes only until it's fitted).
4. **Blind spots:**
   - fastballs inside without a crowding read;
   - the not-landing block counts misses (Drew, Dec 2);
   - not-landing off-speed kept out of the middle (data-sized hanger, or a validated priced term);
   - wild-pitch risk by height × catcher block (from desktop data);
   - the why line from the deciding terms.
5. **Game-day fixes** (from the audit, already tested):
   - the double-tap guard and busy feedback;
   - the mix list includes the call;
   - the importer locale and range checks;
   - clear errors instead of empty calls.

**Track B: the desktop (Claude Code, data).**
1. **HS outcome model, ground up:** a pitch-type × velocity × location fit with pitcher controls (random effects), so
   selection (good pitchers throw more off-speed) isn't read as cause. Then a leave-one-season-out fit through 2025.
2. **College refit check:** the same pitcher-controlled fit at D1 / D2 / D3. Report where V1.3's tables differ.
3. **Wild pitches and passed balls by target height × catcher block,** per level.
4. **Real pitch-usage tables by count and level** (the reference staff for G2, and a sanity check for the soft terms).
5. **G2 paired sims** on the Track A candidate, with the adaptive hitter.

## Order and checkpoints

- **Day 1–2:**
  - A1 (scoreboard plus baseline) and A5 (game-day fixes);
  - B1–B4 start on the desktop (prompt in docs/PROMPT_v14_desktop_data_2026-12-02.md).
- **Then:** A2 (constrained solve) on the Python reference, gated by G1 and G4 at each step. Drew sees each changed graded
  row.
- **When B1–B3 land:** A3 and A4 use the new fits; the JS twin follows; G5 and G6.
- **Last:** B5 (G2 sims), a fresh 9-lens audit on the candidate, and the final G4 labels. Then YES/NO.

**Not in scope:** 2026 data (spent), Step 6, production, until Drew's go.
