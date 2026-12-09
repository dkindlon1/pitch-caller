> Written by the loop manager (no subagent build was needed: the job stopped at step 0). Revised after reviews 1 to 26.

# V1.4 job 10g2 (round 3, job E2): the brake's fastball split - STOPPED at step 0, under one reading of ruling 3

Nothing was built: no engine, bundle, contract formula or test changed.

## 0. For Drew, in plain words

**The question:** the high school data calls every fastball just "Fastball", so it can't measure four-seam, cutter and
sinker separately. Today the app treats all three as one pitch when it asks "has he missed this same pitch?". Your
ruling 3 said to treat them as three; the loop stopped because it can't measure each one's size. Which of the choices
below do you want?

Two places in the app ask "has he missed this same pitch?":
- **the near-tie rule** (what your ruling calls the brake): when several calls are too close to tell apart, and his latest swing at a pitch was a miss,
  the app draws among the calls that go back to that pitch (after any close call that finishes a setup, which comes
  first);
- **the whiff bump:** a pitch he has swung through earlier in the game gets a bump in his chance of swinging
  through it again (one size, measured on HS data: about +2.4 points of whiff chance in job 1's joint fit, `v14/REPORT_job1.md:78`).

Example: he swings through a sinker. Today a four-seam counts as "the pitch he missed" in both places.

| Choice | After he swings through a sinker, the four-seam... | What it needs |
|---|---|---|
| (a) | no longer counts in the near-tie rule, but still gets the whiff bump | your word; nothing new measured |
| (a2) | counts in neither; the sinker keeps both, at their current size | your word; nothing new measured |
| (b) | as (a2), with each fastball's bump measured on pro (Statcast) data; likely ends up close to (a2) if pulled toward the HS size (which way to pull is your call too) | your OK to use pro data for this |
| (c) | as today: all three count as one pitch in both places | your word, since ruling 3 asked for the split |

How often it matters:
- In this round's test games, never: each hitter there faces one pitcher with one kind of fastball (run for (a);
  worked out for (a2)).
- In random test situations (not real games): at 3-0 and 3-1, (a) changes 104 and 78 of 2,000 calls, (a2) 114 and 92;
  at all counts, (a) 181 and (a2) 234 of 4,000.
- In real games it can happen only when a hitter has swung at one kind of fastball and the pitcher now throws another
  kind (for example a sinker pitcher, then a four-seam reliever). The loop has not measured how often that is.

**What the HS data says on carry-over (it points both ways on ruling 3's idea).** Job 1 also measured, on its own, "he
swung through a *different* pitch type earlier today": about +0.7 to +0.8 points of whiff chance (`v14/REPORT_job1.md:65`,
dummy 4, fitted alone; built at `v14/job1/run.py:95`), against +2.4 to +2.5 for the same type fitted alone (`v14/REPORT_job1.md:43`): the
different-type bump is about a third of the same-type bump (the same type is about three times stronger). Job 1's own
reading (`v14/REPORT_job1.md:68-71`): a hitter who is missing today misses a bit more on other pitches, but most of
the signal is tied to the specific pitch type (its "four to ten times stronger" there is written for pieces 2 and 4
together; for this piece it is about three times in whiff points). The first half runs partly
against ruling 3's idea, the second half partly supports it. It compares different HS kinds (for example a curveball
miss, then a fastball), not one fastball kind with another, so it can't settle the question. Today the app already
gives zero bump for a miss on a different HS kind; under (a2), and under (a) for the near-tie rule, a sinker miss would
give the four-seam zero the same way. That zero is not measured; it follows from ruling 3's words. The +2.4 was
measured with the three fastballs counted as one, so it would include any cases of a four-seam after a sinker miss.

Why the loop stopped instead of building: your ruling says "if the HS data or the bundle can't tell four-seam from
cutter, stop". The loop read it as "if either can't": the HS data can't, so it stopped. Read as "if neither can", the
bundle (the app's file of measured numbers) can, but only through numbers measured on pro data. Then what your
fallback ("pull it toward the pooled value") gives depends on what "the effect" means:
- the whiff bump, using HS data only: no HS data per fastball, so each is pulled all the way to the one shared size,
  which is (a2);
- the near-tie rule alone (it has no measured size): (a);
- the whiff bump, measured anew on pro (Statcast) data, which the bundle does not hold for this: (b).

Ruling 3 is headed "Late on the fastball", the project's name for a different piece (the off-speed whiff chance right
after a fastball swing-and-miss or foul, ruling 4). As built, that piece never asks "the same fastball?" (any
fastball triggers it), so the split as built doesn't touch it. If you meant it: with HS data only, the fallback pulls
each fastball to the one shared size, which leaves it as today; measuring it by fastball kind would need pro data.

**Recommendation (the loop manager's own, not a ruling): (a2).** It splits the three fastballs in both places that
ask "has he missed this same pitch?", where ruling 3 names only the near-tie rule; the loop manager reads "re-measure
the effect" as also covering the whiff bump. It keeps the one size the HS data can measure for the same kind, adds no
cutoff and uses no pro data. The zero it gives a different fastball kind is not measured; job 1's carry-over result
(above) runs partly against it, and (a2) follows ruling 3's words there, not the data. Other places that look at pitch type (for example the "missed before" list in the detail view, "working
today", the pitcher's history by kind, the late-on-the-fastball trigger) would stay as they are, one fastball; building (a2) would list that as a choice. If you
want each fastball's bump measured separately, (b) is the way, but it needs pro data.

**Background: ruling 3 and where it may come from.** Your ruling 3, in full (`v14/loop/RULINGS.md`; its three-line list written on one line here): "Late on the fastball: the brake must treat these as three separate
pitches: four-seam; cutter; two-seam and sinker, which count as one pitch. Being late on one of these doesn't count as
being late on another. Wherever the brake asks "was it the same fastball?", use this split. Re-measure the effect under
the split. If one pitch has too little data, pull it toward the pooled value with the engine's existing method; don't
add a cutoff or a floor. If the HS data or the bundle can't tell four-seam from cutter, stop and report; don't merge
them." It names the brake (the near-tie rule). "Being late on one of these doesn't count as being late on another"
and "re-measure the effect" are not limited to the brake in their words; how far they reach (the whiff bump, the
late-on-the-fastball piece) is your call. The ruling names no earlier item. Earlier items close to it: job B's reading 5,
put to you to overrule (`v14/loop/DECISIONS_NEEDED.md:314-315`, "# Round 2", Job B readings: the brake's "pitch type"
is the HS kind, "a foul on a sinker releases the brake for the four-seamer"), and the loop's flagged item 22 in the
round 2 summary (`v14/loop/SUMMARY.md:100-102`), which says the same; and job E's reading ""Fastball" is FB, SI and FC"
(`v14/loop/DECISIONS_NEEDED.md:292`, the earlier "Job E" section, "For your eyes"), job E being the
late-on-the-fastball piece. Job B's reading 8 (`v14/loop/DECISIONS_NEEDED.md:319-320`), which you did not overrule,
keeps the whiff bump outside the brake. ("Pull it toward the pooled value" means: when a pitch has too little data of
its own, use the size measured on all fastballs together.)

## 1. The answer

- **Stopped.** Ruling 3 says: "If the HS data or the bundle can't tell four-seam from cutter, stop and report; don't
  merge them." The HS data can't. In HS 2022 and 2023 every pitch is recorded as Fastball, Curveball, Slider,
  Change-Up, Other, Knuckle or blank. There is no four-seam, cutter, sinker or two-seam, and no field holds a
  fastball subtype (section 2). The bundle does tell them apart, but only in numbers measured on pro data (section 2, item 3).
- **The effect read here** is piece 4, "back to the missed pitch": the measured whiff bump after he has missed that
  same pitch type: the one effect in the engine keyed on this hitter's earlier misses of the same type
  (`v14/job1/run.py:44, 89-94`; job 1 also keys pieces 3 and 5 by type, and piece 2 is keyed by the pitcher's HS kind,
  `app/engine_v14.js:420-423`). Re-measuring it under
  the split, with each fastball pulled toward the pooled value, needs HS pitches labelled by fastball type, and there
  are none. Ruling 3 is headed "Late on the fastball", the project's name for piece 6, so Drew may have meant piece 6.
  Piece 6 never asks "the same fastball?": it fires when the last pitch of this at-bat was any fastball swung through
  or fouled
  and acts on the off-speed pitch (`app/engine_v14.js:437` trigger, `:484` effect), and ruling 4 keeps it as measured. Re-measuring it by
  fastball kind would also need HS fastball types, so it stops the same way. Under the "either" reading of the stop
  clause (below), the stop holds for every reading of the effect; the brake and piece 4 are where "the same fastball?"
  is asked.
- **Another reading** (named by review 2): "the effect" is the brake's effect on calls, which the engine can work out
  with the app's own kinds and no HS fastball types. Under that reading the split could be built now (options (a) and
  (a2) below).
- **Two readings of the stop clause** (named by review 6). "If the HS data or the bundle can't tell four-seam from
  cutter" can mean "if either can't" or "if neither can". Under "either", the HS data can't, so the job stops. Under
  "neither", the bundle can (in pro-data numbers, section 2, item 3), so the stop would not fire, and the ruling's
  fallback would apply: with too little data, pull toward the pooled value. Under the piece 4 reading with HS data
  only, that gives (a2); under the brake-only reading, (a); with a new measurement on pro data (the bundle holds none for this), (b). The loop read "either" and stopped, so nothing was built either way; the choice is Drew's.
- No call changed. The brake still reads the HS kind (four-seam, cutter and sinker count as one fastball), as revision
  17 wrote it. The contract notes ruling 3 in the brake paragraph as "**not built**" (loop commit `677976a7`; change-log
  line "ruled and not built").

## 2. Evidence, run in this loop (`v14/job10g2/check_kinds.py`, output `v14/job10g2/check_kinds.txt`)

`python tests_guard_2026.py` first, then the check, which reads HS 2022 and 2023 only and asserts the season before
counting anything. Output, as run (the whole of `check_kinds.txt`; its first line is the guard's last line, the rest is
the check):

```
0 failures
cache hs_2022.parquet: season asserted 2022; columns: g, game_id, pa, pn, seq, inning, top, ci, o, bi, sd, lt, y, run_ok, rr, cls, kind, velo, pid, bid, fld, bats, throws, br, bt, bip_dir, lev, season, vrel, vday
  kind counts: -1 unknown 23080; 0 Fastball 678973; 1 Curveball 145644; 2 Slider 41376; 3 Change-Up 34180; 4 other 428
  source hs_pitch columns: game_id, seq, pa_idx, pitch_no, inning, half, bat_side, batter, batter_id, pitcher, pitcher_id, slot, bats, throws, outs_before, bases_before, bat_score_before, fld_score_before, balls, strikes, letter, outcome, result, pitch_type, pitch_class, velo, balls_after, strikes_after, count_ok, runs_on_row, runs_rest_inning
  source pitch_type over the 4483 games of 2022: Fastball 690026; Curveball 147410; Slider 41829; Change-Up 34648; (blank) 23629; Other 255; Knuckle 183
cache hs_2023.parquet: season asserted 2023; columns: g, game_id, pa, pn, seq, inning, top, ci, o, bi, sd, lt, y, run_ok, rr, cls, kind, velo, pid, bid, fld, bats, throws, br, bt, bip_dir, lev, season, vrel, vday
  kind counts: -1 unknown 20838; 0 Fastball 687013; 1 Curveball 140930; 2 Slider 50716; 3 Change-Up 40186; 4 other 360
  source hs_pitch columns: game_id, seq, pa_idx, pitch_no, inning, half, bat_side, batter, batter_id, pitcher, pitcher_id, slot, bats, throws, outs_before, bases_before, bat_score_before, fld_score_before, balls, strikes, letter, outcome, result, pitch_type, pitch_class, velo, balls_after, strikes_after, count_ok, runs_on_row, runs_rest_inning
  source pitch_type over the 4472 games of 2023: Fastball 698126; Curveball 142659; Slider 51268; Change-Up 40718; (blank) 21360; Other 237; Knuckle 137
```

1. **Cache files the pieces are fitted on** (`$PITCHIQ_DATA/fits/v14/cache/hs_2022.parquet`, `hs_2023.parquet`, built
   by `hitter_data/v14_cache.py` `build_hs`; job 1 reads `kind`, `v14/job1/run.py:59-63`). Codes 0-4 are Fastball,
   Curveball, Slider, Change-Up, other (`hitter_data/fit_count_hs.py:61, 82-86`); -1 is unknown. `cls` is coarser than
   `kind`; `velo`, `vrel` and `vday` are speeds only (splitting fastballs by speed would need a new cutoff, which the
   rules forbid). No column holds a fastball type.
2. **Source database** (`hs_pitch`, read only for each season's games from `hitter_data/fit_count_hs.hs_games`): the
   only pitch-naming column in `hs_pitch` is `pitch_type`, and it holds no subtype in either season. (Reviews 4, 6, 12
   and 14 also searched `hs_pa.last_pitch_type`, `hs_pa.text` and `hs_unparsed.text` for 2022 and 2023 in their own
   scratch runs, not kept here: the only hits were players named "Cutter".) The parser has a mapping ready for
   "sinker" and "cutter" (`hitter_data/hs_parse.py:37`) and stores `pitch_type` raw (`:591`), so the source never used
   those labels in the 2022 and 2023 games. `pitch_class` is derived from `pitch_type`. The frozen spec has the same, as a proposed line: "HS data has only five pitch types, so the app's sinker and cutter count as fastballs"
   (`docs/SPEC_v14_frozen_standard_2026-12-02.md:50`).
3. **The bundle** (`app/engine_v14_bundle.json`, own hash `74ae6669...`). Every number measured on HS data uses the HS
   kinds: `kinds` (Fastball, Curveball, Slider, Change-Up, other), `base`, `chase`, `strike_rate`, and the pieces
   (`p2_ball`, `p4_whiff` = 0.268, `p6_whiff` = -0.125), and the setups measured on HS data (`s3_base`, `s4_base`,
   `s5_base`, `hs_used: true`) group FB, SI and FC as one. The bundle does tell FB, SI and FC apart in numbers measured on
   pro data: the setup 6 kind pairs and tag pairs (for example `s6_SI_SL`, `s6_FC_CB`, `s6_SI.two-seam_CB.slow`; job 8,
   pro Statcast, every setup 6 row `hs_used: false`), the platoon / location / chase `profiles` (job 9 / job 8 Part B),
   the `spots` table (Single-A Statcast, `v14/bundle/SOURCES.md:27`; cut since revision 17 but kept), and the `doors`
   (front `SI`, back `SL`, `FC`). None of these is a measure of the brake or piece 4.
4. **The engine** knows the three pitches: the app sends each pitch's kind as FB, SI or FC (`app/engine_v14.js:23`).
   The brake throws that away by reading the HS kind (`app/engine_v14.js:433` and `:1166` at HEAD; `:1164` at round 3's
   start `677976a7`), and so does piece 4's trigger (built at `:431`, used at `:483`).

## 3. What Drew could choose (the loop does not choose)

- **(a) Split the brake's question, measure nothing new.** The brake asks "was his latest swing at this same pitch a
  miss?" using the app's own kinds: four-seam (FB), cutter (FC), two-seam and sinker (SI). A whiff on a sinker would no
  longer put the four-seam into the missed-pitch group, and a foul on a sinker would no longer release it. Piece 4 keeps
  its pooled HS size and its trigger stays on the HS kind (job B's reading 8 is why piece 4 counts as outside the
  brake); so after a sinker whiff a four-seam call would leave the missed-pitch group but keep piece 4's higher whiff
  chance.
- **(a2) As (a), and piece 4's trigger split the same way,** at the pooled size. Under the piece 4 reading, this is
  what ruling 3's pull gives: with no HS pitches per fastball type, each fastball is pulled all the way to the pooled
  value. (a) and (a2) both need nothing new measured.
- **(b) Measure the split on pro data** (Statcast tells FF, FC and SI apart), pooled toward the all-fastball value (HS
  or pro: Drew to say). Spec 2.4 blends each piece's research size with its HS size
  (`docs/SPEC_v14_frozen_standard_2026-12-02.md:58`). With no HS pitches per fastball type, a pro measurement counted
  as the research size would pass through whole; pulled toward the HS pooled size at 2.4's weights it would come out
  close to pooled, near (a2). Using pro data for a piece needs Drew's word. It is not a hard limit.
- **(c) Leave it as it is** (one fastball) until HS data with fastball types exists. This is what the stop leaves in
  place today; it keeps the kinds merged, which ruling 3 asked to undo, so it would be Drew's own choice.
- What each changes in calls: (a) changes calls where this hitter has swung at a fastball this game (against any of
  our pitchers: the brake counts swings against every pitcher, all game, job B's reading 6) and a close call is a
  fastball of a different app kind from his latest fastball swing. One fastball kind is enough: if his only fastball
  swing was a sinker he missed, a four-seam close call is in the missed-pitch group today and not under (a). Job B (round 3,
  `v14/REPORT_job10d_finish.md`, reading 5) measured this flip in memory as information, without building it. In job
  10i's whole games it changes 0 calls, because none of the nine game pitchers has two fastball kinds and every hitter
  faces one pitcher. In the 3-0 / 3-1 stream (random arsenals, 2,000 situations at each count) it changes 104 calls at
  3-0 and 78 at 3-1, the same under the old and the new filter, and the hard rules hold on every call (at 3-0 and 3-1
  every call is a strike with no spot, so each of these is a change of pitch). This condition is needed for a change,
  not enough for one: a sinker foul as his only fastball swing, for example, meets it and changes nothing.
- (a) can also change the reason line ("back to the pitch he missed") and the group shown, sometimes with the same
  pitch; it can't change chances or the best pitch.
- (a2) does what (a) does, and also moves piece 4's whiff chance: after a whiff on one fastball kind, the
  other fastball kinds lose piece 4's bump. That changes those pitches' chances and values, so it can change the best
  pitch, the chances shown and the reason line, not only the draw among close calls. Measured in memory
  (`v14/job10g2/options.js`, output `options.txt`, HEAD's engine and bundle): on the same 3-0 / 3-1 stream (a2) changes
  114 calls at 3-0 and 92 at 3-1, hard rules hold on every call; piece 4's split alone changes 10 and 25. On an
  all-counts stream (4,000 random situations, seed 20261208): (a) 181, (a2) 234, piece 4's split alone 76. In job 10i's
  games (a2) can change no call, for the same reason as (a): a hitter there sees one pitcher with one fastball kind, so
  he never has a fastball swing of another kind (worked out, not run).
- These random streams are stress counts: their game logs can hold fastball kinds the current pitcher doesn't throw.
  They are not a guess at how often this happens in real games. (b) is not measured. (c) changes nothing.
- Loop's note (its own, changes nothing): ruling 3 asked for the split and the re-measure together, so (a) and (a2)
  each need Drew's word.

## 4. Corrections after review

Reviews 1 and 2 (fresh, at `c6ebc863`) both found the stop right and the first text partly untrue. Fixed here:
- The bundle does split FB / SI / FC in pro-data numbers, not only in the setup 6 tag pairs.
- (a)'s calls: the first text said (a) needs a pitcher with two fastball kinds; the second said the hitter must have
  swung at two fastball kinds. Both were wrong (reviews 3 and 4): one swing at one fastball kind is enough, when a
  close call is a different fastball kind.
- The first text cited `hs/reports/pitch_types.csv`, a report that pools every HS season in the database (2024 and
  later included). That citation is withdrawn and replaced by the season-filtered check above (hard limit 2). The same
  citation in `v14/loop/LOG.md` is corrected there.
- The guard and the check's output are now pasted and kept.
- After reviews 3 and 4 (fresh, at `f318cf56`): also corrected "the one measured effect keyed on same type" (pieces 3
  and 5 are keyed by type too); the pull under the piece 4 reading gives (a2), not (a), and the loop's note no longer
  leans to (a); ruling 3's heading and piece 6 named; the spec line marked as proposed.
- After reviews 5 and 6 (fresh, at `49275f4f`): (a2)'s calls measured and described (kept script `options.js`); both
  readings of the stop clause named; the 104 / 78 are pitch changes (the spot note was wrong); (a)'s condition marked as
  needed, not enough; the random streams marked as stress counts; (b)'s relation to spec 2.4 stated more exactly.
- After reviews 7 and 8 (fresh, at `93b6d7d1`; review 7 clean, review 8 two blockers): removed "under every reading the
  stop holds" (untrue under the "neither" reading) and "as ruling 3 says" from the title; added section 0 (one plain
  question, a table of choices, how often it matters, why the loop stopped, and a recommendation marked as the loop
  manager's own, as the park format asks); piece 6's trigger stated exactly; (a)'s reason-line effect stated; (c)
  stated as what stays in place. If (a2) is built, the "missed before" list in the detail view (`why.pieces.missed_before`, `app/engine_v14.js:1260`, `:1280`; first called "the reason-line list", corrected after review 11)
  would need a choice (split or not); `options.js` leaves it on HS kinds, which changes no call.
- After reviews 9 and 10 (fresh, at `9c55865e`; both two blockers, the same two): section 0 rewritten. The "neither"
  reading now shows what the fallback gives under each reading of "the effect" ((a2), (a) or (b)), not (a2) alone;
  the recommendation no longer says (a2) splits "everywhere" or is "what ruling 3 asks for", and names what it leaves
  on one fastball; the two places that ask "the same pitch?" are explained; (b)'s row says it may land near (a2); the
  all-counts numbers added; "worked out, not run" for (a2) in the games.
- After reviews 11 and 12 (fresh, at `19b9cba6`; both found that (b) was said to come "from the bundle's pro numbers",
  untrue: the bundle holds no per-fastball whiff number; review 11 also found the :1260 list misnamed as the reason
  line's; it is the "missed before" detail): fixed. Also: the near-tie rule named as the brake; its order after setup
  finishers; the question no longer reopens ruling 3; (c) needs Drew's word; the piece 6 reading named in section 0.
- After reviews 13 and 14 (fresh, at `733532ac`; review 13 clean; review 14 one blocker: the top note said "reviews 1
  to 8"): fixed. Also: section 0 names round 2's item 22 and job B's reading 8 (first written as "item 8" and as fact;
  corrected after reviews 15 and 16); row (b) shortened; other HS text fields named as searched by reviewers; HS-measured setups
  named in the bundle item.
- After reviews 15 and 16 (fresh, at `ea8bd3bc`; both found the paragraph on where ruling 3 came from wrong): "item 8"
  pointed at an unrelated summary item (the point is job B's reading 8 in DECISIONS_NEEDED); "it answered item 22" was
  a guess stated as fact; "which is (a); (a2) goes beyond the item" leaned outside the recommendation. All fixed. Also
  the table's "what it needs" now says (a) and (a2) need Drew's word too.
- After reviews 17 and 18 (fresh, at `f045a9e9`; review 17 clean; review 18 one blocker): the paragraph on where ruling 3
  came from said its wording "the same fastball" matches item 22 (it doesn't), named only item 22 (job E's reading
  ""Fastball" is FB, SI and FC" is a second candidate), and left out the ruling's sentence "being late on one of these
  doesn't count as being late on another". Replaced by the ruling in full and both candidates, neutrally. Also the whiff
  bump's size (+2.5 points, job 1) given; piece 6 "as built"; the question fits all four choices.
- After reviews 19 and 20 (fresh, at `1f0ba658`; review 19 clean; review 20 one blocker: job E's reading was placed
  under "Round 2" in DECISIONS_NEEDED, where it is not; it is at :292 in the earlier Job E section): fixed with line
  numbers. Also: job B's reading 5 (the most direct candidate) named; "pull toward the pooled value" explained; the
  whiff bump's size given as job 1's joint fit (+2.4 points).
- After reviews 21 and 22 (fresh, at `247170b5`; review 21 clean; review 22 one blocker): the report left out job 1's
  "missed a different type" result (+0.7 / +0.8 points, about a third of the same-type bump), the closest HS evidence
  on carry-over, which runs partly against ruling 3's idea (hard limits: show Drew, never settle quietly). Added to
  section 0 and to the recommendation. Also: the ruling quote and candidate sources moved below the recommendation as
  background; reading 8 at :319-320; item 22 at SUMMARY.md:100-102.
- After reviews 23 and 24 (fresh, at `78f6aff9`; both one blocker, the same: the dummy 4 row is at
  `v14/REPORT_job1.md:65`, not :64): fixed. The carry-over paragraph now gives job 1's own reading (most of the signal is
  tied to the same type, which partly supports ruling 3), says dummy 4 was fitted alone and compares it with piece 4
  fitted alone, and says the app already gives zero across HS kinds; "carries over" no longer stated as fact.
- After reviews 25 and 26 (fresh, at `8d266228`; both one blocker, the same: "four to ten times stronger" was given for
  the same-type piece alone, but job 1 wrote it for pieces 2 and 4 together; this piece's own numbers give about three
  times in whiff points): fixed; the ratio is now "about a third" / "about three times", and job 1's phrase is
  attributed to both pieces. The bare `:43` / `:68-71` now name `v14/REPORT_job1.md`.

