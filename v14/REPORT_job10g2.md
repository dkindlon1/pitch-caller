> Written by the loop manager (no subagent build was needed: the job stopped at step 0).

# V1.4 job 10g2 (round 3, job E2): the brake's fastball split - STOPPED at step 0, as ruling 3 says

Written by the loop manager. Nothing was built: no engine, bundle, contract formula or test changed.

## 1. The answer

- **Stopped.** Ruling 3 says: "If the HS data or the bundle can't tell four-seam from cutter, stop and report; don't merge
  them." The HS data can't. Every HS pitch is recorded as one of Fastball, Curveball, Slider, Change-Up, other or
  unknown. There is no four-seam, cutter, sinker or two-seam in the HS data.
- So the effect can't be re-measured under the split on HS data, and nothing was merged or guessed.
- No call changed. The brake still reads the HS kind (four-seam, cutter and sinker count as one fastball), as revision
  17 wrote it. The contract now notes ruling 3 in the brake paragraph as "ruled, not built" (loop commit `677976a7`).

## 2. Evidence (run in this loop)

1. The HS files the pieces are fitted on, `$PITCHIQ_DATA/fits/v14/cache/hs_2022.parquet` and `hs_2023.parquet`, column
   `kind` (job 1 reads this column, `v14/job1/run.py:59-63`), season checked on each file before counting:
   - 2022: `{0: 678973, 1: 145644, 2: 41376, 3: 34180, -1: 23080, 4: 428}`
   - 2023: `{0: 687013, 1: 140930, 2: 50716, 3: 40186, -1: 20838, 4: 360}`
   - 0 = Fastball, 1 = Curveball, 2 = Slider, 3 = Change-Up, 4 = other, -1 = unknown. One fastball code.
2. The HS source report `$PITCHIQ_DATA/hs/reports/pitch_types.csv` lists the pitch types as Fastball (3,277,885),
   Curveball, Slider, Change-Up, blank (unknown), Other and Knuckle. No fastball subtypes.
3. The bundle (`app/engine_v14_bundle.json`, own hash `74ae6669...`): `kinds` = Fastball, Curveball, Slider,
   Change-Up, other. `base`, `chase`, `strike_rate` and the pieces (`p2_ball`, `p4_whiff` = 0.268, `p6_whiff` = -0.125)
   are by these HS kinds. Piece 4 ("back to the missed pitch") is job 1's fit with "same type" = the HS kind
   (`v14/job1/run.py:44, 94`).
4. The only bundle numbers that tell FB, FC and SI apart are the setup 6 tag pairs (for example
   `s6_SI.two-seam_CB.slow`). Those come from pro Statcast data (job 8, `v14/job8/run.py:1-2`), not HS data.
5. The engine itself does know the three pitches: the app sends each pitch's kind as FB, SI or FC
   (`app/engine_v14.js:23`, at START `677976a7`). The brake throws that away by reading the HS kind (`app/engine_v14.js:433, 1164` at `677976a7`).

## 3. What Drew could choose (the loop does not choose)

- **(a) Split only the brake's question, measure nothing new.** The brake asks "was his latest swing at this same
  pitch a miss?" using the app's own kinds: four-seam (FB), cutter (FC), two-seam and sinker (SI). A foul on a sinker
  would no longer release the brake for a four-seam call. Piece 4's size stays the pooled HS number. This needs no
  data, but it drops the "re-measure" part of ruling 3.
- **(b) Measure the split on pro data** (Statcast tells FF, FC and SI apart), pooled toward the all-fastball value.
  This breaks the rule that the pieces are measured on HS data, so only Drew can allow it.
- **(c) Leave it as it is** (one fastball) until HS data with fastball types exists.
- What each changes in calls: (a) changes only calls where the hitter's latest swing at another fastball differs
  from his latest swing at this one, so it needs a pitcher with two or more fastball kinds. Job B (round 3,
  `v14/REPORT_job10d_finish.md`, reading 5) measured this flip in memory as information, without building it. In job
  10i's whole games it changes 0 calls, because none of the nine game pitchers has two fastball kinds. In the 3-0 / 3-1
  stream (random arsenals, 2,000 situations at each count) it changes 104 calls at 3-0 and 78 at 3-1, the same under
  the old and the new filter, and the hard rules hold on every call. (b) is unknown until measured. (c) changes nothing.
- Loop's note (its own, changes nothing): (a) is the part of ruling 3 the data allows. It needs Drew's word, because
  ruling 3 asked for the split and the re-measure together.
