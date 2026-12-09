> Written by the loop manager (no subagent build was needed: the job stopped at step 0). Revised after reviews 1 and 2.

# V1.4 job 10g2 (round 3, job E2): the brake's fastball split - STOPPED at step 0, as ruling 3 says

Nothing was built: no engine, bundle, contract formula or test changed.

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
  Piece 6 never asks "the same fastball?": it fires after any fastball whiff or foul
  and acts on the off-speed pitch (`app/engine_v14.js:437`), and ruling 4 keeps it as measured. Re-measuring it by
  fastball kind would also need HS fastball types, so it stops the same way. Under every reading that re-measures
  something, the stop holds; the brake and piece 4 are where "the same fastball?" is asked.
- **Another reading** (named by review 2): "the effect" is the brake's effect on calls, which the engine can work out
  with the app's own kinds and no HS fastball types. Under that reading the split could be built now (options (a) and
  (a2) below).
- **Two readings of the stop clause** (named by review 6). "If the HS data or the bundle can't tell four-seam from
  cutter" can mean "if either can't" or "if neither can". Under "either", the HS data can't, so the job stops. Under
  "neither", the bundle can (in pro-data numbers, section 2, item 3), so the stop would not fire, and the ruling's
  fallback would apply: with too little data, pull toward the pooled value; with no HS pitches per fastball type that
  gives (a2). The loop read "either" and stopped, so nothing was built either way; the choice is Drew's.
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
   only pitch-naming column is `pitch_type`, and it holds no subtype in either season. The parser has a mapping ready for
   "sinker" and "cutter" (`hitter_data/hs_parse.py:37`) and stores `pitch_type` raw (`:591`), so the source never used
   those labels. `pitch_class` is derived from `pitch_type`. The frozen spec has the same, as a proposed line: "HS data has only five pitch types, so the app's sinker and cutter count as fastballs"
   (`docs/SPEC_v14_frozen_standard_2026-12-02.md:50`).
3. **The bundle** (`app/engine_v14_bundle.json`, own hash `74ae6669...`). Every number measured on HS data uses the HS
   kinds: `kinds` (Fastball, Curveball, Slider, Change-Up, other), `base`, `chase`, `strike_rate`, and the pieces
   (`p2_ball`, `p4_whiff` = 0.268, `p6_whiff` = -0.125). The bundle does tell FB, SI and FC apart in numbers measured on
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
- **(c) Leave it as it is** (one fastball) until HS data with fastball types exists. This keeps the kinds merged, which
  ruling 3 said not to do; it would be Drew's own choice.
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
- (a2) changes the calls (a) changes, and also moves piece 4's whiff chance: after a whiff on one fastball kind, the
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
