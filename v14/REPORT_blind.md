# V1.4 blind set (plan step 6, first part of G): report, rebuild on Drew's answers of Dec 10

**Rebuilt on Drew's answers. Every check passes.** Both lists were rebuilt with grades and with option (b) for V1.3:
400 situations each, spread as before, and every one has two different calls. The page is `v14/blind/index.html`
(pools build `db733cf36a40c7e7`). It's published at the same private link, now updated:
https://claude.ai/artifact/KZBUQ2vUPvUk6Uctu7sFR5. The engine is the frozen one, byte for byte. The app hookup is not
started. Reviews: see the end.

## Drew's answers on the blind set, Dec 10, 2026 (word for word)

1. V1.3's logged pitches: option (b). Still log every earlier pitch, but keep them out of V1.3's three spot-based reads ("is it landing", the umpire read and spot usage), the same way the app treats chase pitches.

2. Grades: give pitchers grades, the way a coach would enter them, because the real app requires a strike grade for every pitch.
   - Each pitch in a pitcher's arsenal gets a strike grade built from his own earlier HS 2022–2023 pitches of that kind, from games before the situation's game only, never the same game or later.
   - Convert the strike rate to the app's strike-grade scale with the contract's existing mapping. If the contract has none, place his strike rate among all HS pitchers' rates for that pitch kind (percentile) and map that onto the scale. Flag this under "Decided by the loop".
   - Use only situations where the pitcher has thrown each pitch in his arsenal in an earlier game. Otherwise skip the situation; don't invent a grade.
   - Both engines get exactly the same grades. Hitters stay as now (lineup spot only).

## How Drew opens it
- **Phone or iPad:** open the link above while signed in to Claude (Safari or the Claude app). The page is new, so start
  fresh: progress saved on the old version doesn't carry over. Claude blocks the Download button there, so at the end tap
  **Copy answers** and paste the text into a note or an email to yourself.
- **Without claude.ai:** on the desktop run `python -m http.server 8000` in `C:\dev\pc-v14\v14\blind`, then open
  `http://<desktop's address>:8000/` on the iPad over the same Wi-Fi. Download works there.
- Type the phrase, do list 1, then list 2. Capitals and extra spaces in the phrase don't matter. The same phrase brings you
  back where you stopped. Each pitch now shows its strike grade. Score the file with `node v14/blind/score.js <answers.json>`.

## Frozen engine (checked before building, by every script that loads an engine, and at the end)
```
app/engine_v14.js sha256 cfc2c6c53b3a128c884c5b9d24fe225e494017b422b5ab2ecf296f531e5673ee
bundle own hash        74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266 (file sha256 7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3)
app/engine.js (V1.3)   6ed771bb43f6381dffb24fa06ae9deee6968e19c2d632dbdae17514a9bdf0165
git diff v14-engine-frozen -- app docs/SPEC_v14_output_contract.md   -> empty
```

## How the grades were built
- For each pitch kind in the pitcher's arsenal: his pitches of that kind in HS 2022–2023 games dated **before** the
  situation's game (`extract.py`). That means never the same game, a later game, or another game the same day. For each
  kind: pitches n, balls O, and expected balls E, the engine's own base ball chance for each pitch's count and kind
  (bundle `base`).
- **The contract's existing mapping** (3.3) is `r_ball = exp(−g_ball × (grade − 5.5))`. Solved for the grade, that gives
  grade = 5.5 − ln(ratio) / g_ball for the kind. So the percentile fallback wasn't needed.
- His ratio is the contract's own pull (3.2 step 2): ratio = 1 + n/(n + 200) × (O/E − 1), with 200 the bundle's `k` for
  balls. A short record stays near average; a long one moves toward his own rate.
- Rounded to a whole number (as a coach enters it), held to 1–10. V1.4 gets it as `strike_grade`. V1.3 gets the same
  grade on its 1–5 command scale (straight line, 5.5 → 3). Confidence grade stays blank and V1.3's stuff grade stays 3.
- A pitcher who hasn't thrown every pitch in his arsenal in an earlier game is skipped: 25,842 pitches were passed over
  for that while picking candidates.

**Grade spread** (each pitcher's pitch counted once):

| Pitch | List 1 | List 2 |
|---|---|---|
| Fastball | 3: 3, 4: 16, 5: 158, 6: 190, 7: 29, 8: 4 | 4: 20, 5: 163, 6: 180, 7: 36, 8: 1 |
| Slider | 5: 95, 6: 97, 7: 1 | 5: 100, 6: 91 |
| Curveball | 5: 192, 6: 183, 7: 3 | 5: 174, 6: 202, 7: 3 |
| Changeup | 5: 111, 6: 108 | 5: 111, 6: 117 |

**For Drew's eyes:** almost every grade is 5 or 6. Pitchers' earlier records are short (median 11 pitches per kind), and
the contract's pull keeps short records near average. Without the pull (his raw rate straight through the same mapping),
43% of grades would be 1 or 10 (over all 31,379 pitcher-kind records; `grade_spread.js`, output `grade_spread.txt`), which is mostly noise from small samples. If you
want grades that spread more, that's a new rule for you to set.

## How many V1.3 calls changed under (b)
Same situations, same grades, same seed, with (b) against the old "middle" setup: **1,772 of 3,955** list-1 candidate
calls changed. **1,303** changed as shown on the page (pitch, or Strike / Chase). In the final list-1 pool, 155 of the 400
would show a different V1.3 call under "middle".

## The pools
HS 2022 and 2023 only (bundle loader, season assertion, 2026 guard). 9,668 clean game halves (one team in the field for
one game). Each game half goes to one list only and appears at most once in it. Both halves of a game can be in one list,
or one in each.

| | List 1 (V1.4 vs V1.3) | List 2 (V1.4 vs the real pitch) |
|---|---|---|
| Candidates called | 3,955 | 3,965 |
| Calls differ | 2,326 | 1,900 |
| Pool | **400** | **400** |
| First pitch / hitter's count / two strikes / 3-2 / other (0-1, 1-1) | 81 / 81 / 81 / 80 / 77 | 86 / 80 / 81 / 72 / 81 |
| Bases empty / runners on / loaded | 135 / 135 / 130 | 140 / 135 / 125 |
| Innings early (1-3) / middle (4) / late (5+) | 135 / 133 / 132 | 132 / 134 / 134 |
| Score close (0-2) / in between (3-4) / blowout (5+) | 134 / 133 / 133 | 136 / 132 / 132 |

List 1: 367 differ on the pitch, 33 only on Strike / Chase. List 2: all 400 differ on the pitch. With the grade rule
some cells had fewer than 30 eligible candidates (hence 3,955 and 3,965), so list 2 has a few less 3-2 and loaded
situations. Full numbers: `v14/blind/spread.json`. Parallel run (22 workers, 48 GB guard) equals serial byte for byte on
the 60-candidate check (`a1f65f0f...`, IDENTICAL).

## Decided by the loop (the ones that touch calls are flagged)
1. **Flagged. The grade rule:** the contract's own mapping (3.3, solved for the grade) applied to the contract's own pull
   of his record (3.2 step 2, k = 200 for balls). It's computed on balls, because the contract's grade acts on the ball
   chance (a strike here is anything but a ball or hit batter). Rounded to whole numbers.
2. **Flagged. "Earlier games"** means games dated strictly before, so an earlier game on the same day doesn't count.
3. **Flagged. V1.3's command** is the same grade on V1.3's 1–5 scale, by a straight line (1 → 1, 5.5 → 3, 10 → 5).
4. **Flagged. Earlier pitchers in the same game** (before a pitching change) also get their grades in V1.3's game state,
   or 3 where they have no earlier game. Only the situation's pitcher must have a grade for every pitch. V1.4 reads only
   the current pitcher's grades.
5. **Flagged. Option (b)** as built: logged pitches don't update V1.3's landing record, its umpire read or its spot usage
   (`usage_by_call`). They still count everywhere else (pitch count, usage by count, this at-bat's log, the hitter's look,
   matchup memory), still at the spot `middle`.
6. Unchanged from the first build: arsenal = kinds that are 3%+ of his season plus kinds he throws in this game; V1.4 gets
   no aim for earlier pitches; V1.3's feel 0.75 / 0.65; spots not shown (V1.4 names a spot on 34 of 3,421 zone calls,
   V1.3 on 1,881 of 3,839); the phrase ignores capitals and spaces.
7. Two page fixes from the earlier minors: coming back after list 1 now shows the List 2 intro, and the 2,000-phrase side
   balance check is now in `page_test.js`.

## Keeping it blind (as before)
The phrase picks the 40 of each pool, their order and the sides, through 50,000 rounds of SHA-256. It's never stored. The
page must hold each situation's two calls and which one is V1.4's (`k`), so it can show the score. Without the phrase,
nobody can tell which 40 Drew sees or which side each call is on. **For Drew's eyes:** on list 1, when only one side says
Chase, it's V1.4 in 66 of 69 items. V1.3 never calls a chase at 2-2, 3-0 or 3-1, so a Chase there is always V1.4. That's
a real difference in the calls, but a grader could notice it. **Also:** when the two pitches differ, V1.4's pitch has the higher
shown strike grade more often (list 1: 115 vs 71, 181 equal; list 2: 136 vs 79, 185 equal; review 2's count). That is the
grades doing their job, but it is another thing a grader could notice.

## Checks (all run fresh on the final page; full output in `v14/blind/*.txt`)
```
python tests_guard_2026.py          -> 12 ok, 0 failures (exit 0)                                   guard_fresh.txt
node app/engine_v14_test.js         -> 68 ok, ALL TESTS PASSED (exit 0)                              engine_test_fresh.txt
python -m v14.blind.grade_check     -> GRADE CHECK: NO GRADE USES THE SITUATION'S GAME OR LATER     grade_check.txt
node v14/blind/verify.js            -> VERIFY: ALL ITEMS MATCH (exit 0)                              verify.txt
node v14/blind/page_test.js         -> ALL PAGE CHECKS PASSED (exit 0)                               page_test.txt
node v14/blind/blind_check.js       -> BLIND CHECK PASSED (exit 0)                                   blind_check.txt
node v14/blind/browser_test.js      -> ALL BROWSER CHECKS PASSED (exit 0)                            browser_test.txt
```
- **No grade from the same game or later** (`grade_check.py`): for all 800 items, a separate plain filter on the raw HS
  rows rebuilt each pitcher's record from games before the situation's date. It equals the record the grade came from in
  every case. The nearest earlier game is at least 1 day before (median 4). 67,163 pitches by these pitchers were
  correctly left out because they were on the game's date or later.
- **Recompute all 800 calls** (`verify.js`): V1.4's draw is call k; V1.3 under (b) is the other call on list 1, and the
  real pitch on list 2. Every grade shown equals the grade both engines got. Situations match the data, no later pitch
  is shown, and no game half is reused.
- **Three made-up phrases:** different 40s (at most 6 of 40 in common) and different sides; the same phrase gives the
  same plan. 2,000 random keys: V1.4 on side A 19.98 of 40 on average, spread 3.14, all 800 used.
- **Known answer:** 27 and 25 → `score.js` prints 27 PASS and 25 NOT MET (exit 0); a tampered file gives exit 2.
- **Leak check:** the page data, its code and every file in git: nothing but the phrase sets the sides.
- **Browsers:** Safari's engine (WebKit) on iPhone 13 and iPad, and Chrome on a phone: phrase, resume after a reload,
  Back, both lists, results equal the page's score, the downloaded file scores the same, no phrase in storage or the
  file, no script errors.

## Reviews
- First build (527e8b8d): review 1 CLEAN, review 2 NOT CLEAN (the `middle` spot, now option (b); and games vs game halves,
  fixed).
- **Rebuild (1db1c7e2): review 1 CLEAN, review 2 CLEAN** (two in a row, no phrase given). Each recomputed grades and V1.4
  calls on its own (2,388 grades and 50 calls; 20 items), re-checked dates from the raw rows (all 2,031 pitchers in the
  pool's game halves, 0 mismatches), confirmed the three reads are empty under (b), and re-ran every check. Minors are in
  `v14/loop/OPEN_MINORS.md`.

Stopped here: the app hookup is not started.
