# V1.4 job 10c part 1: the good-day check and the six-outcome table (read-only)

## Answer

1. **Good-day effect: not confirmed at 3-0, confirmed at 3-1.**
   - **3-0:** throwers − control = +0.0056 (SE 0.0111), z = +0.51. Not above 0 by 2 SE, so **not confirmed**.
     Pitchers who threw off-speed at 3-0 were not landing that pitch better than usual earlier in the same game,
     compared with pitchers who reached 3-0 and kept it in their pocket.
   - **3-1:** throwers − control = +0.0227 (SE 0.0071), z = +3.18. **Confirmed** by the rule as written.
     Most of the gap is on the control side. Throwers landed their kind about as usual earlier in the game
     (+0.003 vs their own usual). Pitchers who reached 3-1 and never threw that kind there had been landing it 2.0
     points *worse* than their usual earlier that day (−0.020). Either way it is the same statistic, and the rule
     says confirmed.
   - Because 3-1 is confirmed, step 6 (how precise a same-game, same-pitch-type comparison would be) ran. Its
     standard errors are about **1.2× job 10a's for the curveball and about 2–2.7× for the slider and change-up**
     (table below). Nothing else was computed from it. Whether it is used is Drew's call.
2. **Yes. The curve's 3-2 called-strike and whiff edge holds up pitcher against himself.**
   - Called strike: +0.0630 pooled, +0.0629 within pitcher (within − pooled −0.0001, SE 0.0023).
   - Whiff: +0.0230 pooled, +0.0245 within (+0.0014, SE 0.0027).
   - At 3-2 the comparison takes points off the curve in two other places. It is a ball **+2.7 points** more often
     (z = 7.5), and it draws **2.9 points fewer fouls** (z = −9.5).
   - Under job 10a's method the 3-2 curve cell becomes ball 0.396 / called 0.142 / whiff 0.152 / foul 0.122. The
     current cell is 0.369 / 0.142 / 0.150 / 0.150.
   - The slider's 3-2 whiff edge shrinks within pitcher (+0.058 → +0.046, z = −2.4). Its called edge holds
     (+0.045 → +0.041, z = −1.0).
   - The pattern across all of off-speed at 3-2: ball +3.2 points and foul −3.1 points within pitcher. Called,
     whiff and in-play are unchanged.

Nothing was refit or rebuilt. No bundle or engine change. HS 2022–23 only.

## How

- Rows: exactly job 10a's rows (job 1's `load_seasons`, HS 2022 + 2023 cache files; season assertion and
  `guard_2026.check_rows` passed, 1,863,724 rows). `game` and `t6` are built as in job 10a. **Unknown pitchers
  (pid 0, 3,815 rows) are left out of every part**, leaving 1,859,909 rows. Pitch order within a game is job 1's
  order (season, game, plate appearance, pitch number).
- Landed = called, whiff, foul or inplay. A ball or an hbp is not landed. Off-speed = t6 2, 3, 4
  (Curveball, Slider, Change-Up). Fastball = t6 1.
- Standard errors are clustered by game (season × game id) with G/(G−1), from per-row (or per-case) influence
  functions, so every difference includes its covariance. This is the same machinery as job 10a
  (`v14.job10a.run.cluster_cov`).
- Code: `v14/job10c1/run.py` (all numbers) and `v14/job10c1/tables.py` (the tables below). Output:
  `$PITCHIQ_DATA/fits/v14/job10c1/results.json` (not in git). Run time is about 9 seconds.

## Part 1: the good-day check

A case is one (pitcher, game, off-speed kind). Its gap = landed rate earlier today minus his usual, where his usual is
his landed rate with that kind in all his other 2022–23 games, at any count. "Earlier today" for throwers is his
pitches of kind k before his first kind-k pitch at the count. For control it is his pitches of kind k before his
first pitch of any kind at the count. Means are weighted by pitches earlier today. Pass rule: throwers − control
above 0 by more than 2 SE.

| Count | Throwers: mean gap (SE) | Control: mean gap (SE) | Throwers − control (SE) | z | Over 2 SE? |
|---|---|---|---|---|---|
| 3-0 | -0.0111 (0.0106) | -0.0167 (0.0032) | **+0.0056 (0.0111)** | +0.51 | no |
| 3-1 | +0.0029 (0.0064) | -0.0198 (0.0030) | **+0.0227 (0.0071)** | +3.18 | **yes** |

| Count | Group | Cases | Pitchers | Games | Pitches earlier today | Pitches in his other games | Landed earlier today (wtd) | His usual (wtd) | Cases CB / SL / CH |
|---|---|---|---|---|---|---|---|---|---|
| 3-0 | throwers | 1,123 | 1,035 | 1,034 | 8,414 | 16,188 | 0.5138 | 0.5249 | 663 / 192 / 268 |
| 3-0 | control | 14,995 | 7,143 | 6,644 | 66,555 | 208,547 | 0.5055 | 0.5222 | 9,069 / 2,663 / 3,263 |
| 3-1 | throwers | 2,719 | 2,238 | 2,281 | 20,087 | 43,865 | 0.5425 | 0.5397 | 1,776 / 458 / 485 |
| 3-1 | control | 18,633 | 8,119 | 7,360 | 69,737 | 264,406 | 0.5059 | 0.5258 | 11,159 / 3,370 / 4,104 |

### Step 6: how precise a same-game, same-pitch-type comparison would be (3-1 confirmed, so this ran)

For each of Fastball, Slider, Curveball and Change-Up separately, there is a linear probability model of `ball` on
the 11 count indicators (0-0 = reference) with one intercept per (pitcher, game), using all of that kind's rows.
Same-game gap(c) = job 10a's within-pitcher off-speed gap at 0-0 (+0.0677) + β_kind(c) − β_Fastball(c). Its SE is
clustered by game, with all three pieces' covariances. The comparison column is job 10a's within-pitcher off-speed
`ball` gap at each count. Job 10a measured only 7 counts. The other 5 come from Part 2's off-speed row (same
method, same rows, and identical to job 10a at its 7 counts). At 0-0 the same-game gap is job 10a's gap by
construction. 3-2 is listed first.

| Count | Kind | Same-game gap (SE) | β_kind(c) | β_Fastball(c) | Job 10a within-pitcher gap, off-speed (SE) | SE ratio (same-game / 10a) |
|---|---|---|---|---|---|---|
| 3-2 | Slider | +0.0616 (0.0097) | -0.1250 | -0.1190 | +0.0593 (0.0049) | ×1.97 |
| 3-2 | Curveball | +0.0491 (0.0057) | -0.1376 | -0.1190 | +0.0593 (0.0049) | ×1.16 |
| 3-2 | Change-Up | +0.0257 (0.0121) | -0.1610 | -0.1190 | +0.0593 (0.0049) | ×2.45 |
| 0-0 | Slider | +0.0677 (0.0018) | — | — | +0.0677 (0.0018) | ×1.00 |
| 0-0 | Curveball | +0.0677 (0.0018) | — | — | +0.0677 (0.0018) | ×1.00 |
| 0-0 | Change-Up | +0.0677 (0.0018) | — | — | +0.0677 (0.0018) | ×1.00 |
| 0-1 | Slider | +0.0842 (0.0057) | +0.0022 | -0.0143 | +0.0802 (0.0025) | ×2.26 |
| 0-1 | Curveball | +0.0707 (0.0032) | -0.0112 | -0.0143 | +0.0802 (0.0025) | ×1.26 |
| 0-1 | Change-Up | +0.0832 (0.0069) | +0.0012 | -0.0143 | +0.0802 (0.0025) | ×2.71 |
| 0-2 | Slider | +0.0463 (0.0075) | -0.0008 | +0.0206 | +0.0317 (0.0037) | ×2.04 |
| 0-2 | Curveball | +0.0182 (0.0043) | -0.0289 | +0.0206 | +0.0317 (0.0037) | ×1.18 |
| 0-2 | Change-Up | +0.0550 (0.0091) | +0.0080 | +0.0206 | +0.0317 (0.0037) | ×2.47 |
| 1-0 | Slider | +0.0858 (0.0076) | -0.0305 | -0.0486 | +0.0730 (0.0034) | ×2.25 |
| 1-0 | Curveball | +0.0822 (0.0044) | -0.0340 | -0.0486 | +0.0730 (0.0034) | ×1.30 |
| 1-0 | Change-Up | +0.0715 (0.0086) | -0.0448 | -0.0486 | +0.0730 (0.0034) | ×2.54 |
| 1-1 | Slider | +0.0695 (0.0063) | -0.0470 | -0.0488 | +0.0747 (0.0028) | ×2.22 |
| 1-1 | Curveball | +0.0700 (0.0036) | -0.0465 | -0.0488 | +0.0747 (0.0028) | ×1.26 |
| 1-1 | Change-Up | +0.0760 (0.0075) | -0.0405 | -0.0488 | +0.0747 (0.0028) | ×2.63 |
| 1-2 | Slider | +0.0415 (0.0063) | -0.0587 | -0.0326 | +0.0468 (0.0029) | ×2.15 |
| 1-2 | Curveball | +0.0323 (0.0036) | -0.0680 | -0.0326 | +0.0468 (0.0029) | ×1.22 |
| 1-2 | Change-Up | +0.0580 (0.0079) | -0.0423 | -0.0326 | +0.0468 (0.0029) | ×2.68 |
| 2-0 | Slider | +0.0777 (0.0126) | -0.0631 | -0.0732 | +0.0556 (0.0059) | ×2.13 |
| 2-0 | Curveball | +0.0860 (0.0072) | -0.0548 | -0.0732 | +0.0556 (0.0059) | ×1.21 |
| 2-0 | Change-Up | +0.0427 (0.0126) | -0.0981 | -0.0732 | +0.0556 (0.0059) | ×2.12 |
| 2-1 | Slider | +0.0803 (0.0094) | -0.0661 | -0.0788 | +0.0657 (0.0044) | ×2.14 |
| 2-1 | Curveball | +0.0767 (0.0053) | -0.0697 | -0.0788 | +0.0657 (0.0044) | ×1.20 |
| 2-1 | Change-Up | +0.0552 (0.0105) | -0.0912 | -0.0788 | +0.0657 (0.0044) | ×2.38 |
| 2-2 | Slider | +0.0476 (0.0068) | -0.0987 | -0.0786 | +0.0643 (0.0033) | ×2.07 |
| 2-2 | Curveball | +0.0474 (0.0039) | -0.0989 | -0.0786 | +0.0643 (0.0033) | ×1.20 |
| 2-2 | Change-Up | +0.0613 (0.0083) | -0.0850 | -0.0786 | +0.0643 (0.0033) | ×2.53 |
| 3-0 | Slider | -0.0090 (0.0248) | -0.1417 | -0.0650 | -0.0238 (0.0130) | ×1.91 |
| 3-0 | Curveball | -0.0001 (0.0158) | -0.1328 | -0.0650 | -0.0238 (0.0130) | ×1.21 |
| 3-0 | Change-Up | -0.0180 (0.0216) | -0.1506 | -0.0650 | -0.0238 (0.0130) | ×1.66 |
| 3-1 | Slider | +0.0836 (0.0153) | -0.0780 | -0.0939 | -0.0077 (0.0079) | ×1.93 |
| 3-1 | Curveball | +0.0083 (0.0095) | -0.1532 | -0.0939 | -0.0077 (0.0079) | ×1.20 |
| 3-1 | Change-Up | +0.0182 (0.0160) | -0.1433 | -0.0939 | -0.0077 (0.0079) | ×2.02 |

**How much wider:** away from 0-0, the same-game SE is ×1.16–1.30 job 10a's for the curveball, ×1.91–2.26 for the
slider and ×1.66–2.71 for the change-up. At the two counts that started this, 3-0 is ×1.21 / ×1.91 / ×1.66
(CB / SL / CH) and 3-1 is ×1.20 / ×1.93 / ×2.02. Part of that width is per kind against pooled off-speed: one
kind has fewer pitches than three pooled (see "could not do exactly" 2).

## Part 2: the six-outcome table (3-2 first)

### 3-2 base cell: current vs job 10a's method

Current = `bundle.base["3-2"]` from `bundle_v14_job9.json` (hash `bf8e56d9…`; its base is identical to
`bundle_v14.json`). Job 10a's method keeps the fastball cell and makes each off-speed cell = the fastball cell + its
within-pitcher difference, outcome by outcome. Each row still sums to 1, because the six within-pitcher differences
sum to 0.

| Kind | Cell | ball | hbp | called | whiff | foul | inplay |
|---|---|---|---|---|---|---|---|
| Fastball | current | 0.3329 | 0.0088 | 0.0790 | 0.1272 | 0.2110 | 0.2411 |
| Fastball | job 10a method | 0.3329 | 0.0088 | 0.0790 | 0.1272 | 0.2110 | 0.2411 |
| Curveball | current | 0.3690 | 0.0157 | 0.1418 | 0.1504 | 0.1503 | 0.1727 |
| Curveball | job 10a method | 0.3958 | 0.0161 | 0.1419 | 0.1517 | 0.1216 | 0.1729 |
| Slider | current | 0.3564 | 0.0108 | 0.1240 | 0.1846 | 0.1523 | 0.1719 |
| Slider | job 10a method | 0.3977 | 0.0129 | 0.1204 | 0.1734 | 0.1184 | 0.1772 |
| Change-Up | current | 0.3309 | 0.0098 | 0.0758 | 0.1972 | 0.2002 | 0.1860 |
| Change-Up | job 10a method | 0.3685 | 0.0105 | 0.0812 | 0.2010 | 0.1618 | 0.1769 |

**Does the curve's 3-2 edge hold pitcher against himself? Yes.** Called strike +0.063 → +0.063, whiff +0.023 →
+0.025. At no count is the curve's within-pitcher called-strike or whiff difference below its pooled difference by
2 SE. The lowest z are −1.7 (called, 0-0) and −0.8 (whiff, 3-1).

### Every count, each kind, all six outcomes

Pooled = kind rate − fastball rate over every known-pitcher row of that kind or fastball at the count. Within = a
linear probability model of the outcome on a kind indicator with one intercept per pitcher, using pitchers who threw
both that kind and a fastball at the count (one intercept across both seasons). z is for within − pooled.

**3-2, Slider vs fastball.** Pooled: 77,146 pitches (3,328 Slider, 73,818 fastball), 18,373 pitchers, 8,886 games. Within: 2,089 pitchers, 14,792 pitches (3,085 Slider, 11,707 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.3329 | 0.3564 | +0.0235 (0.0085) | +0.0647 (0.0098) | +0.0412 (0.0061) | +6.80 |
| hbp | 0.0088 | 0.0108 | +0.0021 (0.0018) | +0.0042 (0.0022) | +0.0021 (0.0012) | +1.80 |
| called | 0.0789 | 0.1241 | +0.0452 (0.0058) | +0.0414 (0.0063) | -0.0037 (0.0038) | -0.98 |
| whiff | 0.1273 | 0.1848 | +0.0575 (0.0068) | +0.0462 (0.0078) | -0.0113 (0.0048) | -2.37 |
| foul | 0.2109 | 0.1520 | -0.0588 (0.0066) | -0.0926 (0.0083) | -0.0338 (0.0054) | -6.24 |
| inplay | 0.2413 | 0.1719 | -0.0694 (0.0068) | -0.0640 (0.0079) | +0.0054 (0.0055) | +0.99 |

**3-2, Curveball vs fastball.** Pooled: 83,239 pitches (9,421 Curveball, 73,818 fastball), 18,662 pitchers, 8,895 games. Within: 5,481 pitchers, 36,304 pitches (8,768 Curveball, 27,536 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.3329 | 0.3690 | +0.0361 (0.0053) | +0.0629 (0.0061) | +0.0268 (0.0036) | +7.49 |
| hbp | 0.0088 | 0.0157 | +0.0069 (0.0013) | +0.0074 (0.0015) | +0.0004 (0.0009) | +0.50 |
| called | 0.0789 | 0.1419 | +0.0630 (0.0037) | +0.0629 (0.0040) | -0.0001 (0.0023) | -0.04 |
| whiff | 0.1273 | 0.1503 | +0.0230 (0.0039) | +0.0245 (0.0043) | +0.0014 (0.0027) | +0.54 |
| foul | 0.2109 | 0.1503 | -0.0606 (0.0040) | -0.0894 (0.0049) | -0.0288 (0.0030) | -9.51 |
| inplay | 0.2413 | 0.1728 | -0.0685 (0.0043) | -0.0683 (0.0049) | +0.0002 (0.0032) | +0.06 |

**3-2, Change-Up vs fastball.** Pooled: 76,260 pitches (2,442 Change-Up, 73,818 fastball), 18,302 pitchers, 8,883 games. Within: 1,780 pitchers, 12,181 pitches (2,316 Change-Up, 9,865 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.3329 | 0.3309 | -0.0020 (0.0100) | +0.0356 (0.0112) | +0.0376 (0.0066) | +5.74 |
| hbp | 0.0088 | 0.0098 | +0.0011 (0.0020) | +0.0017 (0.0021) | +0.0007 (0.0013) | +0.53 |
| called | 0.0789 | 0.0758 | -0.0032 (0.0054) | +0.0022 (0.0062) | +0.0054 (0.0037) | +1.45 |
| whiff | 0.1273 | 0.1974 | +0.0701 (0.0083) | +0.0738 (0.0089) | +0.0037 (0.0050) | +0.74 |
| foul | 0.2109 | 0.2002 | -0.0106 (0.0084) | -0.0492 (0.0099) | -0.0385 (0.0058) | -6.62 |
| inplay | 0.2413 | 0.1859 | -0.0553 (0.0082) | -0.0642 (0.0091) | -0.0089 (0.0060) | -1.48 |

**3-2, off-speed vs fastball.** Pooled: 89,009 pitches (15,191 off-speed, 73,818 fastball), 18,876 pitchers, 8,898 games. Within: 7,532 pitchers, 51,480 pitches (14,169 off-speed, 37,311 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.3329 | 0.3601 | +0.0272 (0.0043) | +0.0593 (0.0049) | +0.0321 (0.0028) | +11.31 |
| hbp | 0.0088 | 0.0137 | +0.0049 (0.0010) | +0.0058 (0.0011) | +0.0009 (0.0006) | +1.31 |
| called | 0.0789 | 0.1274 | +0.0484 (0.0029) | +0.0486 (0.0031) | +0.0001 (0.0018) | +0.07 |
| whiff | 0.1273 | 0.1654 | +0.0381 (0.0033) | +0.0361 (0.0036) | -0.0020 (0.0022) | -0.91 |
| foul | 0.2109 | 0.1587 | -0.0522 (0.0034) | -0.0835 (0.0041) | -0.0314 (0.0024) | -13.04 |
| inplay | 0.2413 | 0.1747 | -0.0665 (0.0035) | -0.0663 (0.0040) | +0.0003 (0.0025) | +0.10 |

**0-0, Slider vs fastball.** Pooled: 393,605 pitches (21,954 Slider, 371,651 fastball), 21,795 pitchers, 8,922 games. Within: 6,980 pitchers, 182,240 pitches (21,928 Slider, 160,312 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.4314 | 0.4699 | +0.0385 (0.0037) | +0.0536 (0.0038) | +0.0151 (0.0018) | +8.44 |
| hbp | 0.0086 | 0.0094 | +0.0008 (0.0007) | +0.0017 (0.0007) | +0.0009 (0.0003) | +2.93 |
| called | 0.2144 | 0.2860 | +0.0716 (0.0033) | +0.0625 (0.0034) | -0.0091 (0.0015) | -5.91 |
| whiff | 0.0744 | 0.1006 | +0.0262 (0.0022) | +0.0238 (0.0023) | -0.0023 (0.0010) | -2.39 |
| foul | 0.1267 | 0.0650 | -0.0617 (0.0018) | -0.0656 (0.0020) | -0.0039 (0.0011) | -3.48 |
| inplay | 0.1445 | 0.0691 | -0.0754 (0.0019) | -0.0761 (0.0021) | -0.0007 (0.0013) | -0.55 |

**0-0, Curveball vs fastball.** Pooled: 443,272 pitches (71,621 Curveball, 371,651 fastball), 21,845 pitchers, 8,923 games. Within: 15,523 pitchers, 375,224 pitches (71,477 Curveball, 303,747 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.4314 | 0.4910 | +0.0596 (0.0021) | +0.0718 (0.0022) | +0.0122 (0.0010) | +12.59 |
| hbp | 0.0086 | 0.0128 | +0.0042 (0.0004) | +0.0050 (0.0005) | +0.0008 (0.0002) | +4.63 |
| called | 0.2144 | 0.3079 | +0.0936 (0.0019) | +0.0922 (0.0020) | -0.0014 (0.0008) | -1.75 |
| whiff | 0.0744 | 0.0668 | -0.0076 (0.0011) | -0.0060 (0.0011) | +0.0016 (0.0005) | +3.43 |
| foul | 0.1267 | 0.0560 | -0.0707 (0.0011) | -0.0740 (0.0012) | -0.0033 (0.0006) | -5.82 |
| inplay | 0.1445 | 0.0654 | -0.0791 (0.0012) | -0.0890 (0.0013) | -0.0099 (0.0007) | -15.01 |

**0-0, Change-Up vs fastball.** Pooled: 389,606 pitches (17,955 Change-Up, 371,651 fastball), 21,802 pitchers, 8,923 games. Within: 7,521 pitchers, 187,839 pitches (17,915 Change-Up, 169,924 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.4314 | 0.4820 | +0.0506 (0.0040) | +0.0666 (0.0041) | +0.0160 (0.0018) | +9.04 |
| hbp | 0.0086 | 0.0065 | -0.0021 (0.0006) | -0.0013 (0.0006) | +0.0009 (0.0003) | +2.95 |
| called | 0.2144 | 0.2045 | -0.0099 (0.0032) | -0.0150 (0.0033) | -0.0051 (0.0014) | -3.56 |
| whiff | 0.0744 | 0.1111 | +0.0367 (0.0025) | +0.0364 (0.0025) | -0.0002 (0.0010) | -0.24 |
| foul | 0.1267 | 0.0952 | -0.0315 (0.0023) | -0.0373 (0.0024) | -0.0058 (0.0011) | -5.15 |
| inplay | 0.1445 | 0.1008 | -0.0437 (0.0024) | -0.0494 (0.0026) | -0.0057 (0.0013) | -4.49 |

**0-0, off-speed vs fastball.** Pooled: 483,181 pitches (111,530 off-speed, 371,651 fastball), 21,858 pitchers, 8,923 games. Within: 17,888 pitchers, 447,964 pitches (111,320 off-speed, 336,644 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.4314 | 0.4854 | +0.0540 (0.0018) | +0.0677 (0.0018) | +0.0137 (0.0008) | +17.58 |
| hbp | 0.0086 | 0.0111 | +0.0025 (0.0004) | +0.0034 (0.0004) | +0.0008 (0.0001) | +6.13 |
| called | 0.2144 | 0.2870 | +0.0726 (0.0016) | +0.0691 (0.0016) | -0.0035 (0.0006) | -5.45 |
| whiff | 0.0744 | 0.0806 | +0.0062 (0.0010) | +0.0063 (0.0010) | +0.0001 (0.0004) | +0.30 |
| foul | 0.1267 | 0.0641 | -0.0626 (0.0009) | -0.0664 (0.0010) | -0.0037 (0.0005) | -8.17 |
| inplay | 0.1445 | 0.0718 | -0.0727 (0.0011) | -0.0800 (0.0011) | -0.0074 (0.0005) | -13.94 |

**0-1, Slider vs fastball.** Pooled: 145,125 pitches (14,397 Slider, 130,728 fastball), 20,533 pitchers, 8,911 games. Within: 5,794 pitchers, 65,197 pitches (14,145 Slider, 51,052 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.3992 | 0.4643 | +0.0651 (0.0045) | +0.0775 (0.0049) | +0.0124 (0.0028) | +4.34 |
| hbp | 0.0081 | 0.0092 | +0.0011 (0.0008) | +0.0012 (0.0009) | +0.0001 (0.0005) | +0.24 |
| called | 0.1440 | 0.1829 | +0.0389 (0.0034) | +0.0281 (0.0037) | -0.0108 (0.0020) | -5.28 |
| whiff | 0.1029 | 0.1427 | +0.0398 (0.0032) | +0.0359 (0.0035) | -0.0039 (0.0018) | -2.11 |
| foul | 0.1638 | 0.0954 | -0.0684 (0.0027) | -0.0698 (0.0032) | -0.0014 (0.0020) | -0.68 |
| inplay | 0.1820 | 0.1056 | -0.0764 (0.0029) | -0.0729 (0.0033) | +0.0035 (0.0022) | +1.64 |

**0-1, Curveball vs fastball.** Pooled: 176,370 pitches (45,642 Curveball, 130,728 fastball), 20,959 pitchers, 8,911 games. Within: 13,623 pitchers, 145,486 pitches (44,619 Curveball, 100,867 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.3992 | 0.4695 | +0.0703 (0.0028) | +0.0784 (0.0030) | +0.0081 (0.0015) | +5.29 |
| hbp | 0.0081 | 0.0137 | +0.0056 (0.0006) | +0.0061 (0.0007) | +0.0004 (0.0003) | +1.48 |
| called | 0.1440 | 0.2035 | +0.0595 (0.0021) | +0.0590 (0.0023) | -0.0005 (0.0011) | -0.42 |
| whiff | 0.1029 | 0.1071 | +0.0042 (0.0017) | +0.0068 (0.0019) | +0.0026 (0.0009) | +2.77 |
| foul | 0.1638 | 0.0935 | -0.0703 (0.0017) | -0.0717 (0.0019) | -0.0013 (0.0010) | -1.27 |
| inplay | 0.1820 | 0.1126 | -0.0694 (0.0019) | -0.0787 (0.0021) | -0.0094 (0.0012) | -8.10 |

**0-1, Change-Up vs fastball.** Pooled: 141,970 pitches (11,242 Change-Up, 130,728 fastball), 20,538 pitchers, 8,911 games. Within: 5,897 pitchers, 62,940 pitches (11,043 Change-Up, 51,897 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.3992 | 0.4740 | +0.0748 (0.0051) | +0.0852 (0.0055) | +0.0104 (0.0029) | +3.65 |
| hbp | 0.0081 | 0.0076 | -0.0004 (0.0009) | -0.0003 (0.0010) | +0.0001 (0.0005) | +0.24 |
| called | 0.1440 | 0.1211 | -0.0230 (0.0033) | -0.0266 (0.0035) | -0.0037 (0.0020) | -1.87 |
| whiff | 0.1029 | 0.1474 | +0.0445 (0.0035) | +0.0405 (0.0037) | -0.0040 (0.0019) | -2.15 |
| foul | 0.1638 | 0.1180 | -0.0459 (0.0033) | -0.0444 (0.0036) | +0.0015 (0.0020) | +0.73 |
| inplay | 0.1820 | 0.1319 | -0.0501 (0.0035) | -0.0544 (0.0039) | -0.0043 (0.0022) | -1.95 |

**0-1, off-speed vs fastball.** Pooled: 202,009 pitches (71,281 off-speed, 130,728 fastball), 21,106 pitchers, 8,911 games. Within: 15,996 pitchers, 183,971 pitches (69,807 off-speed, 114,164 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.3992 | 0.4692 | +0.0700 (0.0024) | +0.0802 (0.0025) | +0.0102 (0.0012) | +8.33 |
| hbp | 0.0081 | 0.0118 | +0.0038 (0.0005) | +0.0042 (0.0005) | +0.0005 (0.0002) | +2.11 |
| called | 0.1440 | 0.1864 | +0.0423 (0.0018) | +0.0393 (0.0019) | -0.0031 (0.0009) | -3.49 |
| whiff | 0.1029 | 0.1207 | +0.0178 (0.0015) | +0.0171 (0.0016) | -0.0006 (0.0008) | -0.84 |
| foul | 0.1638 | 0.0977 | -0.0661 (0.0015) | -0.0672 (0.0017) | -0.0011 (0.0008) | -1.33 |
| inplay | 0.1820 | 0.1142 | -0.0677 (0.0017) | -0.0736 (0.0018) | -0.0059 (0.0009) | -6.65 |

**0-2, Slider vs fastball.** Pooled: 68,174 pitches (7,808 Slider, 60,366 fastball), 16,945 pitchers, 8,871 games. Within: 3,870 pitchers, 27,185 pitches (7,232 Slider, 19,953 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.4151 | 0.4407 | +0.0257 (0.0062) | +0.0374 (0.0072) | +0.0118 (0.0046) | +2.59 |
| hbp | 0.0082 | 0.0109 | +0.0027 (0.0013) | +0.0023 (0.0014) | -0.0004 (0.0009) | -0.41 |
| called | 0.0756 | 0.0849 | +0.0093 (0.0034) | +0.0076 (0.0039) | -0.0018 (0.0024) | -0.74 |
| whiff | 0.1360 | 0.1901 | +0.0540 (0.0047) | +0.0518 (0.0052) | -0.0022 (0.0032) | -0.68 |
| foul | 0.1715 | 0.1267 | -0.0448 (0.0042) | -0.0534 (0.0052) | -0.0086 (0.0033) | -2.56 |
| inplay | 0.1936 | 0.1468 | -0.0468 (0.0044) | -0.0458 (0.0053) | +0.0011 (0.0035) | +0.30 |

**0-2, Curveball vs fastball.** Pooled: 84,415 pitches (24,049 Curveball, 60,366 fastball), 18,026 pitchers, 8,901 games. Within: 9,605 pitchers, 62,882 pitches (21,754 Curveball, 41,128 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.4151 | 0.4358 | +0.0207 (0.0038) | +0.0275 (0.0043) | +0.0068 (0.0025) | +2.65 |
| hbp | 0.0082 | 0.0153 | +0.0071 (0.0009) | +0.0053 (0.0009) | -0.0018 (0.0006) | -3.26 |
| called | 0.0756 | 0.0902 | +0.0146 (0.0022) | +0.0191 (0.0024) | +0.0045 (0.0014) | +3.27 |
| whiff | 0.1360 | 0.1554 | +0.0194 (0.0028) | +0.0238 (0.0030) | +0.0044 (0.0018) | +2.46 |
| foul | 0.1715 | 0.1369 | -0.0346 (0.0027) | -0.0451 (0.0033) | -0.0105 (0.0018) | -5.87 |
| inplay | 0.1936 | 0.1663 | -0.0273 (0.0030) | -0.0307 (0.0034) | -0.0034 (0.0020) | -1.67 |

**0-2, Change-Up vs fastball.** Pooled: 65,917 pitches (5,551 Change-Up, 60,366 fastball), 16,874 pitchers, 8,867 games. Within: 3,383 pitchers, 22,765 pitches (5,132 Change-Up, 17,633 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.4151 | 0.4596 | +0.0445 (0.0071) | +0.0447 (0.0081) | +0.0002 (0.0050) | +0.03 |
| hbp | 0.0082 | 0.0076 | -0.0007 (0.0012) | +0.0007 (0.0014) | +0.0013 (0.0008) | +1.58 |
| called | 0.0756 | 0.0440 | -0.0316 (0.0029) | -0.0308 (0.0035) | +0.0009 (0.0024) | +0.35 |
| whiff | 0.1360 | 0.1737 | +0.0376 (0.0053) | +0.0377 (0.0059) | +0.0000 (0.0035) | +0.01 |
| foul | 0.1715 | 0.1450 | -0.0265 (0.0050) | -0.0338 (0.0061) | -0.0073 (0.0036) | -2.03 |
| inplay | 0.1936 | 0.1702 | -0.0234 (0.0055) | -0.0185 (0.0063) | +0.0049 (0.0039) | +1.25 |

**0-2, off-speed vs fastball.** Pooled: 97,774 pitches (37,408 off-speed, 60,366 fastball), 18,490 pitchers, 8,903 games. Within: 11,866 pitchers, 83,324 pitches (34,118 off-speed, 49,206 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.4151 | 0.4403 | +0.0253 (0.0033) | +0.0317 (0.0037) | +0.0064 (0.0020) | +3.25 |
| hbp | 0.0082 | 0.0133 | +0.0050 (0.0007) | +0.0042 (0.0008) | -0.0009 (0.0004) | -2.07 |
| called | 0.0756 | 0.0822 | +0.0066 (0.0018) | +0.0088 (0.0020) | +0.0021 (0.0011) | +2.02 |
| whiff | 0.1360 | 0.1654 | +0.0293 (0.0024) | +0.0309 (0.0026) | +0.0016 (0.0014) | +1.11 |
| foul | 0.1715 | 0.1360 | -0.0355 (0.0024) | -0.0441 (0.0028) | -0.0086 (0.0014) | -6.31 |
| inplay | 0.1936 | 0.1628 | -0.0308 (0.0026) | -0.0315 (0.0029) | -0.0007 (0.0016) | -0.45 |

**1-0, Slider vs fastball.** Pooled: 191,328 pitches (6,262 Slider, 185,066 fastball), 21,361 pitchers, 8,914 games. Within: 3,613 pitchers, 49,330 pitches (6,208 Slider, 43,122 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.4039 | 0.4526 | +0.0487 (0.0064) | +0.0638 (0.0068) | +0.0152 (0.0035) | +4.31 |
| hbp | 0.0075 | 0.0069 | -0.0007 (0.0011) | -0.0006 (0.0012) | +0.0001 (0.0007) | +0.14 |
| called | 0.1925 | 0.2547 | +0.0622 (0.0057) | +0.0517 (0.0060) | -0.0105 (0.0029) | -3.67 |
| whiff | 0.0809 | 0.1123 | +0.0313 (0.0041) | +0.0325 (0.0042) | +0.0012 (0.0019) | +0.62 |
| foul | 0.1427 | 0.0795 | -0.0631 (0.0036) | -0.0668 (0.0042) | -0.0037 (0.0023) | -1.58 |
| inplay | 0.1724 | 0.0941 | -0.0784 (0.0040) | -0.0806 (0.0044) | -0.0022 (0.0027) | -0.83 |

**1-0, Curveball vs fastball.** Pooled: 202,970 pitches (17,904 Curveball, 185,066 fastball), 21,428 pitchers, 8,914 games. Within: 8,841 pitchers, 112,529 pitches (17,752 Curveball, 94,777 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.4039 | 0.4720 | +0.0681 (0.0040) | +0.0781 (0.0043) | +0.0100 (0.0020) | +5.11 |
| hbp | 0.0075 | 0.0121 | +0.0045 (0.0008) | +0.0049 (0.0009) | +0.0004 (0.0004) | +1.06 |
| called | 0.1925 | 0.2768 | +0.0842 (0.0036) | +0.0826 (0.0037) | -0.0016 (0.0016) | -0.98 |
| whiff | 0.0809 | 0.0807 | -0.0002 (0.0022) | +0.0026 (0.0023) | +0.0028 (0.0011) | +2.64 |
| foul | 0.1427 | 0.0685 | -0.0741 (0.0021) | -0.0754 (0.0023) | -0.0012 (0.0013) | -0.96 |
| inplay | 0.1724 | 0.0900 | -0.0825 (0.0024) | -0.0929 (0.0027) | -0.0104 (0.0015) | -7.02 |

**1-0, Change-Up vs fastball.** Pooled: 190,968 pitches (5,902 Change-Up, 185,066 fastball), 21,371 pitchers, 8,914 games. Within: 3,928 pitchers, 51,788 pitches (5,837 Change-Up, 45,951 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.4039 | 0.4541 | +0.0502 (0.0067) | +0.0601 (0.0072) | +0.0099 (0.0032) | +3.06 |
| hbp | 0.0075 | 0.0091 | +0.0016 (0.0012) | +0.0018 (0.0013) | +0.0002 (0.0006) | +0.33 |
| called | 0.1925 | 0.1760 | -0.0165 (0.0050) | -0.0184 (0.0053) | -0.0019 (0.0026) | -0.73 |
| whiff | 0.0809 | 0.1257 | +0.0448 (0.0044) | +0.0444 (0.0046) | -0.0003 (0.0019) | -0.18 |
| foul | 0.1427 | 0.1134 | -0.0293 (0.0041) | -0.0316 (0.0045) | -0.0023 (0.0023) | -1.01 |
| inplay | 0.1724 | 0.1217 | -0.0508 (0.0045) | -0.0563 (0.0047) | -0.0056 (0.0025) | -2.22 |

**1-0, off-speed vs fastball.** Pooled: 215,134 pitches (30,068 off-speed, 185,066 fastball), 21,482 pitchers, 8,914 games. Within: 11,919 pitchers, 153,557 pitches (29,797 off-speed, 123,760 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.4039 | 0.4644 | +0.0605 (0.0032) | +0.0730 (0.0034) | +0.0125 (0.0016) | +7.97 |
| hbp | 0.0075 | 0.0104 | +0.0029 (0.0006) | +0.0033 (0.0007) | +0.0004 (0.0003) | +1.35 |
| called | 0.1925 | 0.2524 | +0.0599 (0.0028) | +0.0567 (0.0029) | -0.0032 (0.0013) | -2.51 |
| whiff | 0.0809 | 0.0961 | +0.0152 (0.0019) | +0.0161 (0.0020) | +0.0009 (0.0009) | +1.05 |
| foul | 0.1427 | 0.0796 | -0.0630 (0.0018) | -0.0653 (0.0020) | -0.0022 (0.0010) | -2.16 |
| inplay | 0.1724 | 0.0970 | -0.0754 (0.0020) | -0.0837 (0.0022) | -0.0083 (0.0012) | -7.14 |

**1-1, Slider vs fastball.** Pooled: 135,748 pitches (10,193 Slider, 125,555 fastball), 20,683 pitchers, 8,911 games. Within: 4,865 pitchers, 50,558 pitches (10,000 Slider, 40,558 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.3860 | 0.4292 | +0.0432 (0.0052) | +0.0603 (0.0057) | +0.0170 (0.0032) | +5.27 |
| hbp | 0.0083 | 0.0103 | +0.0020 (0.0010) | +0.0027 (0.0011) | +0.0007 (0.0006) | +1.17 |
| called | 0.1373 | 0.1913 | +0.0540 (0.0041) | +0.0464 (0.0045) | -0.0076 (0.0023) | -3.30 |
| whiff | 0.1053 | 0.1430 | +0.0378 (0.0036) | +0.0343 (0.0040) | -0.0034 (0.0021) | -1.62 |
| foul | 0.1689 | 0.1062 | -0.0628 (0.0033) | -0.0685 (0.0038) | -0.0058 (0.0023) | -2.50 |
| inplay | 0.1942 | 0.1200 | -0.0742 (0.0036) | -0.0751 (0.0041) | -0.0009 (0.0026) | -0.36 |

**1-1, Curveball vs fastball.** Pooled: 156,973 pitches (31,418 Curveball, 125,555 fastball), 20,961 pitchers, 8,912 games. Within: 12,039 pitchers, 117,059 pitches (30,779 Curveball, 86,280 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.3860 | 0.4526 | +0.0666 (0.0032) | +0.0783 (0.0034) | +0.0117 (0.0017) | +6.70 |
| hbp | 0.0083 | 0.0120 | +0.0037 (0.0007) | +0.0037 (0.0007) | +0.0001 (0.0003) | +0.17 |
| called | 0.1373 | 0.2125 | +0.0752 (0.0025) | +0.0739 (0.0027) | -0.0013 (0.0013) | -1.01 |
| whiff | 0.1053 | 0.1066 | +0.0013 (0.0020) | +0.0033 (0.0021) | +0.0019 (0.0011) | +1.77 |
| foul | 0.1689 | 0.0985 | -0.0704 (0.0020) | -0.0716 (0.0023) | -0.0012 (0.0012) | -0.99 |
| inplay | 0.1942 | 0.1177 | -0.0764 (0.0022) | -0.0876 (0.0025) | -0.0111 (0.0014) | -8.23 |

**1-1, Change-Up vs fastball.** Pooled: 133,785 pitches (8,230 Change-Up, 125,555 fastball), 20,660 pitchers, 8,911 games. Within: 4,839 pitchers, 48,075 pitches (8,093 Change-Up, 39,982 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.3860 | 0.4453 | +0.0594 (0.0057) | +0.0786 (0.0061) | +0.0192 (0.0032) | +6.05 |
| hbp | 0.0083 | 0.0077 | -0.0007 (0.0010) | -0.0001 (0.0011) | +0.0006 (0.0006) | +1.11 |
| called | 0.1373 | 0.1230 | -0.0144 (0.0038) | -0.0215 (0.0042) | -0.0071 (0.0023) | -3.13 |
| whiff | 0.1053 | 0.1446 | +0.0393 (0.0040) | +0.0373 (0.0043) | -0.0020 (0.0021) | -0.98 |
| foul | 0.1689 | 0.1329 | -0.0360 (0.0039) | -0.0408 (0.0044) | -0.0048 (0.0024) | -2.03 |
| inplay | 0.1942 | 0.1465 | -0.0476 (0.0042) | -0.0535 (0.0046) | -0.0059 (0.0026) | -2.22 |

**1-1, off-speed vs fastball.** Pooled: 175,396 pitches (49,841 off-speed, 125,555 fastball), 21,101 pitchers, 8,912 games. Within: 14,680 pitchers, 150,476 pitches (48,872 off-speed, 101,604 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.3860 | 0.4466 | +0.0606 (0.0027) | +0.0747 (0.0028) | +0.0141 (0.0014) | +10.12 |
| hbp | 0.0083 | 0.0110 | +0.0026 (0.0005) | +0.0030 (0.0006) | +0.0004 (0.0003) | +1.39 |
| called | 0.1373 | 0.1934 | +0.0561 (0.0021) | +0.0536 (0.0022) | -0.0025 (0.0010) | -2.45 |
| whiff | 0.1053 | 0.1203 | +0.0151 (0.0017) | +0.0147 (0.0019) | -0.0004 (0.0009) | -0.42 |
| foul | 0.1689 | 0.1058 | -0.0631 (0.0018) | -0.0661 (0.0019) | -0.0029 (0.0010) | -3.00 |
| inplay | 0.1942 | 0.1230 | -0.0712 (0.0019) | -0.0799 (0.0021) | -0.0087 (0.0011) | -8.11 |

**1-2, Slider vs fastball.** Pooled: 90,743 pitches (11,638 Slider, 79,105 fastball), 18,641 pitchers, 8,901 games. Within: 5,115 pitchers, 41,262 pitches (11,112 Slider, 30,150 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.3819 | 0.4119 | +0.0300 (0.0050) | +0.0418 (0.0057) | +0.0118 (0.0035) | +3.37 |
| hbp | 0.0089 | 0.0104 | +0.0015 (0.0010) | +0.0020 (0.0012) | +0.0005 (0.0007) | +0.70 |
| called | 0.0739 | 0.0936 | +0.0197 (0.0029) | +0.0158 (0.0032) | -0.0039 (0.0020) | -2.01 |
| whiff | 0.1405 | 0.1922 | +0.0518 (0.0039) | +0.0478 (0.0043) | -0.0040 (0.0027) | -1.50 |
| foul | 0.1815 | 0.1353 | -0.0461 (0.0035) | -0.0553 (0.0042) | -0.0091 (0.0026) | -3.46 |
| inplay | 0.2134 | 0.1566 | -0.0569 (0.0038) | -0.0521 (0.0044) | +0.0047 (0.0029) | +1.64 |

**1-2, Curveball vs fastball.** Pooled: 116,116 pitches (37,011 Curveball, 79,105 fastball), 19,568 pitchers, 8,908 games. Within: 12,278 pitchers, 95,768 pitches (34,946 Curveball, 60,822 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.3819 | 0.4230 | +0.0411 (0.0032) | +0.0472 (0.0035) | +0.0061 (0.0019) | +3.23 |
| hbp | 0.0089 | 0.0142 | +0.0053 (0.0007) | +0.0058 (0.0007) | +0.0005 (0.0004) | +1.31 |
| called | 0.0739 | 0.0996 | +0.0257 (0.0018) | +0.0280 (0.0020) | +0.0022 (0.0010) | +2.14 |
| whiff | 0.1405 | 0.1591 | +0.0186 (0.0023) | +0.0246 (0.0025) | +0.0060 (0.0013) | +4.45 |
| foul | 0.1815 | 0.1381 | -0.0434 (0.0023) | -0.0501 (0.0027) | -0.0067 (0.0014) | -4.93 |
| inplay | 0.2134 | 0.1661 | -0.0473 (0.0025) | -0.0554 (0.0027) | -0.0081 (0.0015) | -5.28 |

**1-2, Change-Up vs fastball.** Pooled: 87,661 pitches (8,556 Change-Up, 79,105 fastball), 18,625 pitchers, 8,900 games. Within: 4,710 pitchers, 36,292 pitches (8,134 Change-Up, 28,158 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.3819 | 0.4260 | +0.0441 (0.0058) | +0.0563 (0.0064) | +0.0122 (0.0037) | +3.31 |
| hbp | 0.0089 | 0.0082 | -0.0007 (0.0010) | -0.0001 (0.0012) | +0.0007 (0.0007) | +0.94 |
| called | 0.0739 | 0.0533 | -0.0206 (0.0027) | -0.0192 (0.0030) | +0.0014 (0.0019) | +0.71 |
| whiff | 0.1405 | 0.1831 | +0.0427 (0.0045) | +0.0439 (0.0048) | +0.0012 (0.0028) | +0.42 |
| foul | 0.1815 | 0.1518 | -0.0296 (0.0042) | -0.0452 (0.0050) | -0.0155 (0.0029) | -5.31 |
| inplay | 0.2134 | 0.1775 | -0.0359 (0.0045) | -0.0357 (0.0050) | +0.0002 (0.0031) | +0.05 |

**1-2, off-speed vs fastball.** Pooled: 136,310 pitches (57,205 off-speed, 79,105 fastball), 19,920 pitchers, 8,909 games. Within: 14,557 pitchers, 123,673 pitches (54,192 off-speed, 69,481 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.3819 | 0.4212 | +0.0393 (0.0027) | +0.0468 (0.0029) | +0.0075 (0.0015) | +5.16 |
| hbp | 0.0089 | 0.0125 | +0.0036 (0.0006) | +0.0043 (0.0006) | +0.0007 (0.0003) | +2.33 |
| called | 0.0739 | 0.0914 | +0.0176 (0.0015) | +0.0180 (0.0016) | +0.0005 (0.0008) | +0.58 |
| whiff | 0.1405 | 0.1694 | +0.0289 (0.0021) | +0.0304 (0.0022) | +0.0015 (0.0011) | +1.36 |
| foul | 0.1815 | 0.1396 | -0.0419 (0.0020) | -0.0485 (0.0023) | -0.0066 (0.0010) | -6.45 |
| inplay | 0.2134 | 0.1659 | -0.0476 (0.0022) | -0.0511 (0.0023) | -0.0036 (0.0012) | -3.03 |

**2-0, Slider vs fastball.** Pooled: 80,732 pitches (2,058 Slider, 78,674 fastball), 19,460 pitchers, 8,903 games. Within: 1,500 pitchers, 9,769 pitches (1,929 Slider, 7,840 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.4040 | 0.4334 | +0.0295 (0.0113) | +0.0462 (0.0126) | +0.0168 (0.0081) | +2.07 |
| hbp | 0.0081 | 0.0107 | +0.0026 (0.0023) | +0.0030 (0.0027) | +0.0003 (0.0014) | +0.25 |
| called | 0.2259 | 0.2765 | +0.0506 (0.0101) | +0.0426 (0.0109) | -0.0079 (0.0072) | -1.11 |
| whiff | 0.0769 | 0.1113 | +0.0344 (0.0069) | +0.0342 (0.0075) | -0.0002 (0.0046) | -0.03 |
| foul | 0.1289 | 0.0821 | -0.0468 (0.0063) | -0.0561 (0.0076) | -0.0094 (0.0054) | -1.73 |
| inplay | 0.1563 | 0.0860 | -0.0703 (0.0064) | -0.0699 (0.0080) | +0.0004 (0.0056) | +0.07 |

**2-0, Curveball vs fastball.** Pooled: 84,495 pitches (5,821 Curveball, 78,674 fastball), 19,646 pitchers, 8,903 games. Within: 3,953 pitchers, 25,056 pitches (5,455 Curveball, 19,601 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.4040 | 0.4616 | +0.0576 (0.0067) | +0.0708 (0.0076) | +0.0132 (0.0047) | +2.83 |
| hbp | 0.0081 | 0.0141 | +0.0060 (0.0016) | +0.0066 (0.0017) | +0.0006 (0.0009) | +0.67 |
| called | 0.2259 | 0.3056 | +0.0797 (0.0062) | +0.0731 (0.0068) | -0.0067 (0.0041) | -1.61 |
| whiff | 0.0769 | 0.0704 | -0.0064 (0.0035) | -0.0031 (0.0040) | +0.0034 (0.0025) | +1.37 |
| foul | 0.1289 | 0.0689 | -0.0600 (0.0036) | -0.0615 (0.0045) | -0.0016 (0.0030) | -0.52 |
| inplay | 0.1563 | 0.0794 | -0.0769 (0.0038) | -0.0859 (0.0048) | -0.0090 (0.0033) | -2.73 |

**2-0, Change-Up vs fastball.** Pooled: 80,991 pitches (2,317 Change-Up, 78,674 fastball), 19,476 pitchers, 8,903 games. Within: 1,756 pitchers, 11,469 pitches (2,167 Change-Up, 9,302 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.4040 | 0.4234 | +0.0194 (0.0105) | +0.0295 (0.0119) | +0.0101 (0.0072) | +1.40 |
| hbp | 0.0081 | 0.0069 | -0.0012 (0.0017) | -0.0020 (0.0023) | -0.0008 (0.0013) | -0.62 |
| called | 0.2259 | 0.2262 | +0.0003 (0.0088) | -0.0013 (0.0101) | -0.0016 (0.0063) | -0.25 |
| whiff | 0.0769 | 0.1178 | +0.0410 (0.0067) | +0.0384 (0.0071) | -0.0026 (0.0041) | -0.62 |
| foul | 0.1289 | 0.1191 | -0.0098 (0.0068) | -0.0068 (0.0080) | +0.0030 (0.0048) | +0.63 |
| inplay | 0.1563 | 0.1066 | -0.0497 (0.0066) | -0.0578 (0.0078) | -0.0081 (0.0053) | -1.52 |

**2-0, off-speed vs fastball.** Pooled: 88,870 pitches (10,196 off-speed, 78,674 fastball), 19,817 pitchers, 8,906 games. Within: 6,124 pitchers, 39,504 pitches (9,551 off-speed, 29,953 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.4040 | 0.4472 | +0.0433 (0.0053) | +0.0556 (0.0059) | +0.0123 (0.0036) | +3.44 |
| hbp | 0.0081 | 0.0118 | +0.0037 (0.0011) | +0.0039 (0.0013) | +0.0002 (0.0007) | +0.38 |
| called | 0.2259 | 0.2817 | +0.0558 (0.0047) | +0.0505 (0.0052) | -0.0053 (0.0032) | -1.67 |
| whiff | 0.0769 | 0.0894 | +0.0126 (0.0029) | +0.0139 (0.0033) | +0.0013 (0.0019) | +0.67 |
| foul | 0.1289 | 0.0830 | -0.0459 (0.0030) | -0.0475 (0.0036) | -0.0016 (0.0023) | -0.70 |
| inplay | 0.1563 | 0.0869 | -0.0694 (0.0031) | -0.0764 (0.0038) | -0.0070 (0.0025) | -2.75 |

**2-1, Slider vs fastball.** Pooled: 94,063 pitches (3,853 Slider, 90,210 fastball), 19,909 pitchers, 8,907 games. Within: 2,593 pitchers, 19,842 pitches (3,715 Slider, 16,127 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.3770 | 0.4192 | +0.0422 (0.0083) | +0.0499 (0.0092) | +0.0077 (0.0054) | +1.44 |
| hbp | 0.0080 | 0.0091 | +0.0011 (0.0016) | +0.0020 (0.0016) | +0.0009 (0.0010) | +0.92 |
| called | 0.1404 | 0.1957 | +0.0553 (0.0065) | +0.0474 (0.0069) | -0.0079 (0.0041) | -1.93 |
| whiff | 0.1030 | 0.1274 | +0.0245 (0.0056) | +0.0167 (0.0061) | -0.0077 (0.0036) | -2.17 |
| foul | 0.1735 | 0.1233 | -0.0502 (0.0054) | -0.0413 (0.0063) | +0.0090 (0.0039) | +2.29 |
| inplay | 0.1981 | 0.1254 | -0.0728 (0.0056) | -0.0747 (0.0066) | -0.0020 (0.0042) | -0.46 |

**2-1, Curveball vs fastball.** Pooled: 102,025 pitches (11,815 Curveball, 90,210 fastball), 20,209 pitchers, 8,909 games. Within: 6,822 pitchers, 48,595 pitches (11,269 Curveball, 37,326 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.3770 | 0.4407 | +0.0637 (0.0050) | +0.0747 (0.0054) | +0.0110 (0.0032) | +3.43 |
| hbp | 0.0080 | 0.0129 | +0.0049 (0.0011) | +0.0045 (0.0012) | -0.0004 (0.0006) | -0.64 |
| called | 0.1404 | 0.2167 | +0.0763 (0.0040) | +0.0787 (0.0043) | +0.0024 (0.0023) | +1.05 |
| whiff | 0.1030 | 0.1055 | +0.0025 (0.0031) | +0.0013 (0.0034) | -0.0012 (0.0020) | -0.60 |
| foul | 0.1735 | 0.1012 | -0.0723 (0.0031) | -0.0753 (0.0037) | -0.0030 (0.0023) | -1.32 |
| inplay | 0.1981 | 0.1230 | -0.0752 (0.0034) | -0.0840 (0.0040) | -0.0088 (0.0025) | -3.49 |

**2-1, Change-Up vs fastball.** Pooled: 93,689 pitches (3,479 Change-Up, 90,210 fastball), 19,928 pitchers, 8,907 games. Within: 2,543 pitchers, 18,831 pitches (3,332 Change-Up, 15,499 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.3770 | 0.4064 | +0.0295 (0.0086) | +0.0492 (0.0094) | +0.0198 (0.0054) | +3.64 |
| hbp | 0.0080 | 0.0066 | -0.0014 (0.0014) | -0.0018 (0.0015) | -0.0004 (0.0010) | -0.41 |
| called | 0.1404 | 0.1365 | -0.0038 (0.0060) | -0.0076 (0.0068) | -0.0038 (0.0039) | -0.98 |
| whiff | 0.1030 | 0.1365 | +0.0336 (0.0060) | +0.0317 (0.0065) | -0.0019 (0.0035) | -0.53 |
| foul | 0.1735 | 0.1610 | -0.0126 (0.0065) | -0.0136 (0.0071) | -0.0011 (0.0043) | -0.26 |
| inplay | 0.1981 | 0.1529 | -0.0452 (0.0063) | -0.0578 (0.0074) | -0.0126 (0.0045) | -2.79 |

**2-1, off-speed vs fastball.** Pooled: 109,357 pitches (19,147 off-speed, 90,210 fastball), 20,360 pitchers, 8,909 games. Within: 9,365 pitchers, 68,794 pitches (18,316 off-speed, 50,478 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.3770 | 0.4301 | +0.0532 (0.0040) | +0.0657 (0.0044) | +0.0126 (0.0025) | +5.04 |
| hbp | 0.0080 | 0.0110 | +0.0030 (0.0008) | +0.0028 (0.0009) | -0.0002 (0.0005) | -0.41 |
| called | 0.1404 | 0.1979 | +0.0575 (0.0032) | +0.0566 (0.0034) | -0.0009 (0.0018) | -0.50 |
| whiff | 0.1030 | 0.1155 | +0.0126 (0.0026) | +0.0100 (0.0029) | -0.0025 (0.0016) | -1.62 |
| foul | 0.1735 | 0.1165 | -0.0570 (0.0027) | -0.0575 (0.0031) | -0.0005 (0.0018) | -0.26 |
| inplay | 0.1981 | 0.1289 | -0.0692 (0.0029) | -0.0776 (0.0033) | -0.0084 (0.0020) | -4.23 |

**2-2, Slider vs fastball.** Pooled: 87,780 pitches (8,639 Slider, 79,141 fastball), 18,836 pitchers, 8,901 games. Within: 4,370 pitchers, 33,593 pitches (8,231 Slider, 25,362 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.3538 | 0.3901 | +0.0363 (0.0057) | +0.0487 (0.0064) | +0.0124 (0.0039) | +3.16 |
| hbp | 0.0097 | 0.0138 | +0.0040 (0.0013) | +0.0048 (0.0015) | +0.0008 (0.0008) | +0.99 |
| called | 0.0738 | 0.1041 | +0.0303 (0.0034) | +0.0278 (0.0038) | -0.0025 (0.0022) | -1.15 |
| whiff | 0.1390 | 0.1906 | +0.0516 (0.0044) | +0.0448 (0.0049) | -0.0069 (0.0029) | -2.37 |
| foul | 0.1923 | 0.1397 | -0.0525 (0.0042) | -0.0639 (0.0050) | -0.0113 (0.0031) | -3.60 |
| inplay | 0.2315 | 0.1617 | -0.0698 (0.0043) | -0.0622 (0.0050) | +0.0075 (0.0033) | +2.29 |

**2-2, Curveball vs fastball.** Pooled: 106,159 pitches (27,018 Curveball, 79,141 fastball), 19,511 pitchers, 8,905 games. Within: 10,965 pitchers, 80,301 pitches (25,470 Curveball, 54,831 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.3538 | 0.4085 | +0.0548 (0.0035) | +0.0679 (0.0039) | +0.0131 (0.0021) | +6.29 |
| hbp | 0.0097 | 0.0165 | +0.0067 (0.0009) | +0.0068 (0.0009) | +0.0000 (0.0005) | +0.05 |
| called | 0.0738 | 0.1114 | +0.0376 (0.0022) | +0.0413 (0.0023) | +0.0037 (0.0012) | +3.06 |
| whiff | 0.1390 | 0.1537 | +0.0147 (0.0025) | +0.0159 (0.0027) | +0.0012 (0.0016) | +0.75 |
| foul | 0.1923 | 0.1390 | -0.0533 (0.0026) | -0.0655 (0.0030) | -0.0122 (0.0016) | -7.62 |
| inplay | 0.2315 | 0.1709 | -0.0606 (0.0028) | -0.0664 (0.0031) | -0.0058 (0.0018) | -3.20 |

**2-2, Change-Up vs fastball.** Pooled: 85,602 pitches (6,461 Change-Up, 79,141 fastball), 18,775 pitchers, 8,902 games. Within: 4,004 pitchers, 29,694 pitches (6,157 Change-Up, 23,537 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.3538 | 0.4052 | +0.0514 (0.0064) | +0.0687 (0.0072) | +0.0172 (0.0041) | +4.17 |
| hbp | 0.0097 | 0.0082 | -0.0015 (0.0012) | -0.0005 (0.0013) | +0.0010 (0.0008) | +1.30 |
| called | 0.0738 | 0.0539 | -0.0199 (0.0030) | -0.0188 (0.0034) | +0.0011 (0.0022) | +0.50 |
| whiff | 0.1390 | 0.1859 | +0.0469 (0.0051) | +0.0403 (0.0055) | -0.0065 (0.0031) | -2.11 |
| foul | 0.1923 | 0.1565 | -0.0358 (0.0047) | -0.0521 (0.0056) | -0.0163 (0.0033) | -4.91 |
| inplay | 0.2315 | 0.1904 | -0.0411 (0.0052) | -0.0376 (0.0059) | +0.0035 (0.0036) | +0.96 |

**2-2, off-speed vs fastball.** Pooled: 121,259 pitches (42,118 off-speed, 79,141 fastball), 19,824 pitchers, 8,907 games. Within: 13,438 pitchers, 104,623 pitches (39,858 off-speed, 64,765 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.3538 | 0.4042 | +0.0505 (0.0030) | +0.0643 (0.0033) | +0.0139 (0.0016) | +8.44 |
| hbp | 0.0097 | 0.0146 | +0.0049 (0.0007) | +0.0055 (0.0008) | +0.0006 (0.0004) | +1.51 |
| called | 0.0738 | 0.1010 | +0.0273 (0.0018) | +0.0292 (0.0019) | +0.0019 (0.0010) | +2.03 |
| whiff | 0.1390 | 0.1662 | +0.0272 (0.0022) | +0.0251 (0.0024) | -0.0021 (0.0012) | -1.73 |
| foul | 0.1923 | 0.1418 | -0.0504 (0.0022) | -0.0624 (0.0026) | -0.0120 (0.0012) | -9.72 |
| inplay | 0.2315 | 0.1720 | -0.0595 (0.0024) | -0.0617 (0.0026) | -0.0022 (0.0014) | -1.57 |

**3-0, Slider vs fastball.** Pooled: 34,338 pitches (540 Slider, 33,798 fastball), 15,254 pitchers, 8,582 games. Within: 383 pitchers, 1,474 pitches (416 Slider, 1,058 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.4382 | 0.4056 | -0.0326 (0.0216) | -0.0236 (0.0272) | +0.0090 (0.0217) | +0.42 |
| hbp | 0.0068 | 0.0037 | -0.0031 (0.0027) | +0.0015 (0.0030) | +0.0046 (0.0020) | +2.27 |
| called | 0.4414 | 0.4593 | +0.0179 (0.0213) | +0.0044 (0.0273) | -0.0135 (0.0220) | -0.61 |
| whiff | 0.0245 | 0.0370 | +0.0125 (0.0081) | +0.0185 (0.0096) | +0.0060 (0.0070) | +0.86 |
| foul | 0.0396 | 0.0481 | +0.0086 (0.0093) | +0.0131 (0.0116) | +0.0045 (0.0084) | +0.54 |
| inplay | 0.0496 | 0.0463 | -0.0033 (0.0090) | -0.0140 (0.0115) | -0.0107 (0.0102) | -1.05 |

**3-0, Curveball vs fastball.** Pooled: 34,988 pitches (1,190 Curveball, 33,798 fastball), 15,373 pitchers, 8,590 games. Within: 867 pitchers, 3,215 pitches (947 Curveball, 2,268 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.4382 | 0.4151 | -0.0230 (0.0145) | -0.0326 (0.0184) | -0.0095 (0.0139) | -0.68 |
| hbp | 0.0068 | 0.0059 | -0.0009 (0.0023) | -0.0027 (0.0036) | -0.0019 (0.0026) | -0.71 |
| called | 0.4414 | 0.4412 | -0.0002 (0.0148) | +0.0247 (0.0186) | +0.0249 (0.0141) | +1.76 |
| whiff | 0.0245 | 0.0445 | +0.0200 (0.0061) | +0.0183 (0.0062) | -0.0017 (0.0049) | -0.35 |
| foul | 0.0396 | 0.0454 | +0.0058 (0.0062) | +0.0030 (0.0080) | -0.0028 (0.0058) | -0.49 |
| inplay | 0.0496 | 0.0479 | -0.0017 (0.0063) | -0.0106 (0.0086) | -0.0089 (0.0065) | -1.38 |

**3-0, Change-Up vs fastball.** Pooled: 34,581 pitches (783 Change-Up, 33,798 fastball), 15,306 pitchers, 8,584 games. Within: 534 pitchers, 1,971 pitches (598 Change-Up, 1,373 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.4382 | 0.4138 | -0.0244 (0.0181) | -0.0071 (0.0234) | +0.0173 (0.0184) | +0.94 |
| hbp | 0.0068 | 0.0102 | +0.0034 (0.0036) | +0.0055 (0.0050) | +0.0021 (0.0032) | +0.64 |
| called | 0.4414 | 0.4649 | +0.0235 (0.0184) | +0.0167 (0.0240) | -0.0068 (0.0185) | -0.37 |
| whiff | 0.0245 | 0.0307 | +0.0061 (0.0062) | +0.0124 (0.0079) | +0.0063 (0.0054) | +1.15 |
| foul | 0.0396 | 0.0434 | +0.0039 (0.0073) | +0.0061 (0.0101) | +0.0023 (0.0073) | +0.31 |
| inplay | 0.0496 | 0.0370 | -0.0126 (0.0069) | -0.0336 (0.0102) | -0.0211 (0.0087) | -2.42 |

**3-0, off-speed vs fastball.** Pooled: 36,311 pitches (2,513 off-speed, 33,798 fastball), 15,624 pitchers, 8,629 games. Within: 1,678 pitchers, 6,344 pitches (1,961 off-speed, 4,383 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.4382 | 0.4127 | -0.0255 (0.0103) | -0.0238 (0.0130) | +0.0017 (0.0100) | +0.17 |
| hbp | 0.0068 | 0.0068 | -0.0000 (0.0017) | +0.0006 (0.0024) | +0.0006 (0.0017) | +0.37 |
| called | 0.4414 | 0.4524 | +0.0111 (0.0105) | +0.0181 (0.0133) | +0.0070 (0.0102) | +0.69 |
| whiff | 0.0245 | 0.0386 | +0.0141 (0.0039) | +0.0168 (0.0044) | +0.0027 (0.0033) | +0.83 |
| foul | 0.0396 | 0.0454 | +0.0058 (0.0043) | +0.0063 (0.0056) | +0.0004 (0.0040) | +0.11 |
| inplay | 0.0496 | 0.0442 | -0.0054 (0.0042) | -0.0180 (0.0059) | -0.0125 (0.0046) | -2.70 |

**3-1, Slider vs fastball.** Pooled: 56,192 pitches (1,222 Slider, 54,970 fastball), 18,037 pitchers, 8,856 games. Within: 896 pitchers, 4,503 pitches (1,082 Slider, 3,421 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.3864 | 0.3977 | +0.0113 (0.0140) | +0.0197 (0.0167) | +0.0084 (0.0116) | +0.72 |
| hbp | 0.0079 | 0.0074 | -0.0005 (0.0025) | -0.0015 (0.0033) | -0.0009 (0.0021) | -0.45 |
| called | 0.1681 | 0.2365 | +0.0684 (0.0122) | +0.0642 (0.0136) | -0.0042 (0.0093) | -0.45 |
| whiff | 0.0916 | 0.1088 | +0.0172 (0.0091) | +0.0231 (0.0109) | +0.0059 (0.0071) | +0.83 |
| foul | 0.1611 | 0.1244 | -0.0367 (0.0097) | -0.0541 (0.0119) | -0.0175 (0.0084) | -2.09 |
| inplay | 0.1849 | 0.1252 | -0.0597 (0.0095) | -0.0514 (0.0122) | +0.0083 (0.0091) | +0.91 |

**3-1, Curveball vs fastball.** Pooled: 58,150 pitches (3,180 Curveball, 54,970 fastball), 18,214 pitchers, 8,867 games. Within: 2,301 pitchers, 11,540 pitches (2,844 Curveball, 8,696 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.3864 | 0.3670 | -0.0195 (0.0089) | -0.0143 (0.0104) | +0.0052 (0.0071) | +0.73 |
| hbp | 0.0079 | 0.0135 | +0.0056 (0.0021) | +0.0068 (0.0025) | +0.0012 (0.0013) | +0.97 |
| called | 0.1681 | 0.2607 | +0.0926 (0.0080) | +0.1001 (0.0093) | +0.0075 (0.0057) | +1.33 |
| whiff | 0.0916 | 0.1031 | +0.0115 (0.0055) | +0.0081 (0.0063) | -0.0034 (0.0043) | -0.80 |
| foul | 0.1611 | 0.1292 | -0.0318 (0.0063) | -0.0325 (0.0077) | -0.0007 (0.0051) | -0.14 |
| inplay | 0.1849 | 0.1264 | -0.0585 (0.0061) | -0.0683 (0.0077) | -0.0098 (0.0056) | -1.74 |

**3-1, Change-Up vs fastball.** Pooled: 56,301 pitches (1,331 Change-Up, 54,970 fastball), 18,056 pitchers, 8,864 games. Within: 1,016 pitchers, 5,113 pitches (1,176 Change-Up, 3,937 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.3864 | 0.3734 | -0.0130 (0.0135) | -0.0140 (0.0158) | -0.0010 (0.0110) | -0.09 |
| hbp | 0.0079 | 0.0068 | -0.0011 (0.0023) | +0.0044 (0.0028) | +0.0056 (0.0015) | +3.72 |
| called | 0.1681 | 0.1713 | +0.0032 (0.0104) | -0.0088 (0.0125) | -0.0120 (0.0088) | -1.36 |
| whiff | 0.0916 | 0.1262 | +0.0346 (0.0093) | +0.0437 (0.0108) | +0.0091 (0.0065) | +1.40 |
| foul | 0.1611 | 0.1690 | +0.0080 (0.0103) | +0.0019 (0.0124) | -0.0061 (0.0083) | -0.74 |
| inplay | 0.1849 | 0.1533 | -0.0317 (0.0101) | -0.0272 (0.0119) | +0.0044 (0.0085) | +0.52 |

**3-1, off-speed vs fastball.** Pooled: 60,703 pitches (5,733 off-speed, 54,970 fastball), 18,422 pitchers, 8,872 games. Within: 3,729 pitchers, 18,910 pitches (5,102 off-speed, 13,808 fastball).

| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |
|---|---|---|---|---|---|---|
| ball | 0.3864 | 0.3750 | -0.0114 (0.0068) | -0.0077 (0.0079) | +0.0038 (0.0055) | +0.69 |
| hbp | 0.0079 | 0.0106 | +0.0027 (0.0014) | +0.0044 (0.0017) | +0.0016 (0.0009) | +1.79 |
| called | 0.1681 | 0.2348 | +0.0667 (0.0059) | +0.0658 (0.0068) | -0.0009 (0.0044) | -0.20 |
| whiff | 0.0916 | 0.1097 | +0.0181 (0.0043) | +0.0195 (0.0050) | +0.0014 (0.0033) | +0.44 |
| foul | 0.1611 | 0.1374 | -0.0236 (0.0049) | -0.0280 (0.0059) | -0.0044 (0.0040) | -1.11 |
| inplay | 0.1849 | 0.1324 | -0.0525 (0.0048) | -0.0541 (0.0059) | -0.0016 (0.0042) | -0.37 |


## What could not be done exactly as written, and other notes

1. **Part 2 pooled rows leave out unknown pitchers.** The prompt says both "all of job 10a's rows at that count" and
   "unknown pitchers are left out of every part". Job 10a's pooled difference included pid 0. Here it does not. The
   difference is 3,815 rows out of 1.86 M. The 3-2 off-speed `ball` pooled gap is +0.0272 either way, and the
   within-pitcher numbers match job 10a exactly (3-2 +0.0593, SE 0.0049).
2. **Step 6 mixes pooled and per-kind pieces.** The formula adds job 10a's pooled-off-speed 0-0 gap to per-kind
   count effects (β_k − β_Fastball). It was computed exactly that way, one row per off-speed kind. No pooled
   off-speed same-game number was made, because pooling the three kinds would need a choice (weights or a pooled
   model) the prompt does not give. The SE ratio compares one kind's same-game gap with job 10a's pooled-off-speed
   gap. Part of the extra width is one kind against three.
3. **Part 1 clusters by game, as written.** A pitcher's "usual" is shared by all his cases in other games, so cases
   from the same pitcher in different games are not independent. Game clustering does not cover that, and the
   3-1 z (+3.18) may be somewhat overstated. The rule was not changed. This is said only so Drew can weigh it.
4. Part 1 details that follow the wording directly. Control needs at least one pitch at the count of any kind
   (fastball, missing and other types included). "His usual" uses every count. Every case has at least one pitch
   earlier today by construction, and cases with no kind-k pitch in another game are dropped.
5. Pitch order is not used by job 10a. Part 1 needs it, and it is job 1's `features` order.

