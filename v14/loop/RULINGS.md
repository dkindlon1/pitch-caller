## Drew's rulings (copy exactly into RULINGS.md)
- Number one: logic, and how a great pitching coach thinks. Ideas lead; data adds to them and sets their size.
  If data clearly goes against an idea, show Drew.
- Hard rules, the only ones: no chase at 3-0 or 3-1; at 2-0, 3-0 and 3-1 the intent is strike, no spot.
- 3-0: the engine may mix a curve or changeup for a strike. No fastball default. (The app will require a
  strike grade per pitch and the reason line will say why; that belongs to the app hookup.)
- Setups stay a filter for now. The full-game check reports filter on and filter off; Drew rules from it.
- Missed pitch stays its own group, with a brake: it decides only while the hitter's latest swing at that
  pitch type was a miss.
- A call starts a setup only if its own aim fits. One label sentence.
- Cut: the starting weight, the location hint, the pro spot table.
- Tag pairs pooled toward their kind pair. May be built unattended; every changed read-through call is shown
  to Drew.
- Late on the fastball lasts exactly as job 1 measured it: the next pitch after a fastball swing-and-miss or
  foul, same at-bat.
- Hitter grades: MLB and college define what a grade means; the measured HS spread sets its size. Eye is used.
- Wider misses and setup 10: held until after ship.
- Refit: season-long method (job 10a's), one method at every count, all six outcomes, no patch for 3-2 alone.
  The same-game method is not used: at 3-2 it gives nearly the same gap with wider errors.
- Forecast check for a refit: before scoring, predict how much worse the corrected table should forecast from
  the size of the shift; it fails only if the real out-of-season gap is worse than that by more than 2
  standard errors. HS 2024 stays closed; 2025 and 2026 stay sealed.
- Drew grades read-through rows; anything else is "proposed".
- Each job is pushed to origin feat/v14-partner. No force-push.
- Heavy work uses the machine: independent work in parallel across cores (cores minus 2), with a memory guard
  and fixed seeds so results match a serial run.

## Drew's rulings (Dec 7, about 17:10)
- A1: base table only. A2: exact expected extra log loss, weighted by fit-season counts, standard error of the
  real gap only. A3: leave a zero cell's pitches out of both sides and list them.
  The refit report also shows each off-speed cell's pitch count and standard error, old and new, and lists any
  call at 3-0 or 3-1 that changes.
- B1: keep revision 16's starting spot; a call starts a setup only if the spot it ends up with fits.
  B2: door sentence first. B3: the sentence with no height when the spot is not down.
  "Cut" means the engine stops reading it; the bundle keeps the fields.
- D1 to D5: option a on all five.
- E1: job 1's fit of the piece alone on 2022 and 2023 together. The sign is as measured (fewer off-speed misses
  on the next pitch).
- F1: 2.1a as written. F2: words only, for the app hookup. No hitter-grades job now; mark job F closed.
- C1: the filter stays for now.

## Drew's rulings, Dec 8

1. C2, the filter question: starting a setup never overrides a better pitch. When pitches are too close to tell apart, the engine should start the setup, and the call gets the setup label. Finishing a setup is unchanged. Use the engine's existing "too close to tell apart" test; don't add a new cutoff to define "close". This also settles B4: a fastball chase-up should never be called over a better fastball strike just to start a setup.

2. Job D: accepted as is, including row 36's back-door cutter.

3. Late on the fastball: the brake must treat these as three separate pitches:
   - four-seam
   - cutter
   - two-seam and sinker, which count as one pitch
   Being late on one of these doesn't count as being late on another. Wherever the brake asks "was it the same fastball?", use this split. Re-measure the effect under the split. If one pitch has too little data, pull it toward the pooled value with the engine's existing method; don't add a cutoff or a floor. If the HS data or the bundle can't tell four-seam from cutter, stop and report; don't merge them.

4. Off-speed after a fastball whiff or foul: keep the measured effect (about -1 point on the off-speed whiff chance) in at its measured size.

5. G stays parked. Don't start it.

## Drew's rulings, Dec 9

1. Setups: keep what's built. A setup starts only when it's at least as good as every other close pitch; on an exact tie the setup wins. Comparing against the worst setup pitch is confirmed. Going on after the failed check is accepted this one time only (see loop rule A). "Too close to tell apart" gets no extra room. Row 27's new call is accepted.

2. Fastball split: option (a). In the "has he missed this same pitch?" check, these are three separate pitches:
   - four-seam
   - cutter
   - two-seam and sinker, which count as one pitch
   The swing-and-miss bump stays one fastball group, as today, because the HS data can't measure it. Stopping in round 3 was right: "either can't" is what was meant.

3. Setup 4 label: change the wording to "Off-speed again: sets up the fastball."

4. G stays parked. Don't start it.

### Loop rules, added by Drew (Dec 9)
A. If one of a job's own checks fails, stop that job and report to Drew. Don't switch approaches and go on.
B. Wording slips in the loop's own reports (line numbers, section references, out-of-date review ranges, phrasing) are minor. They go in OPEN_MINORS.md and never block a job. Only something that touches a call, a count, a rule, a test result or the data blocks.

(Round 4 runs on these: job E3 (ruling 2), then job L4 (ruling 3), one change per job, each done only after two clean reviews in a row. G stays parked.)

## Drew's rulings, Dec 10

1. E3 restarts from its build (dc9dba17) with test 71's check reworded as fix (1): "two fastball kinds counting the arsenal and the game log together, or two fastball pitches in the arsenal." Stopping under rule A was right. The two calls that tripped the old check are correct under ruling 2.

2. Add a reliever with a four-seam to the pitching-change games, so reading 6 can actually be seen.

3. E3's measuring plan is approved as the loop wrote it: play the games with the old engine and ask both engines for their call on the same states, as job B did.

4. Setup 4 label: use "Good setup pitch: off-speed again sets up the fastball." This matches the other setup labels and replaces the round 4 wording.

5. G stays parked.

(Round 5 runs on these: job E3 (rulings 1-3), then job L5 (ruling 4), then job BENCH (rebuild app/engine_v14_bench.html to run the current engine; technical only), one change per job, each done only after two clean reviews in a row. Loop rules A and B hold. G stays parked.)

## Drew's rulings, Dec 10, round 6

1. Reading 6 is kept as built. Drew: "if the starter throws a four-seam fastball and the reliever throws a four-seam fastball and a hitter has an issue with a four-seam fastball, then that is an identified weakness that can carry over to the reliever." Same kind of pitch (as split in E3) is enough.

2. Row 13 (3-2, bases loaded, 2 outs, tie, 7th) is graded WRONG by Drew. It should be the fastball. Drew: "it should throw the best pitch they can for a strike."
   The rule: when a walk would force in a run (bases loaded with three balls), the call is the pitcher's best strike pitch. That means the pitch most likely to land for a strike, using the engine's own strike chances, today's results included, aimed at the zone with no spot. If two pitches are tied on strike chance, the normal value decides between them. This is Drew's rule, like the 3-0 / 3-1 rule. It isn't a loop override.

(Round 6 runs on these: job R13 (ruling 2), done only after two clean reviews in a row. Freeze on Drew's advance go only if R13 finishes with two clean reviews, row 13 calls the fastball, the guard and tests pass, and no other read-through row changes except bases-loaded three-ball rows; the tag v14-engine-frozen is the only tag allowed. Loop rules A and B hold. G and the blind set are not started.)

## Drew's answer, Dec 10 (round 6, R13 restart)

Drew's answer, Dec 10: option (b). With the bases loaded and three balls, if the coach picks a chase spot, the engine ignores it with the note "Chase spot ignored: a walk forces in a run." and still calls the best strike pitch. Test 20 stays unchanged. (If a coach really wants a chase pitch there, he uses a manual entry, as already built.)

Restart job R13 from its build (c3308a8f) with option (b). Everything else in the round 6 prompt stands:
- the tests listed there
- measuring in full
- two clean reviews
- the guard and engine tests run fresh, with output pasted
- every changed read-through row listed
- the freeze conditions and tag, with Drew's go given in advance
- rules A and B
- the report to Drew

Add to the report: how many bases-loaded three-ball calls changed, and how often in full games a "too close to call" mix is split 90/10 or worse. Count only; don't change the mix or the reason line.

Then stop. Don't start G or the blind set.

