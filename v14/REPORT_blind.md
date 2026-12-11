# V1.4 blind set (plan step 6, first part of G): report

**STOPPED for Drew (review 2, blocker 1). Don't start grading yet.** The page, the draws, the scoring and the blindness
held up in both reviews (review 1 CLEAN; review 2 recomputed 22 items itself with 0 mismatches). But V1.3's calls on
list 1 depend heavily on one input I had to guess, and that guess is a choice that changes calls, so it's yours.

**The question:** HS data has no pitch location. The V1.3 app always logs a spot with every pitch, so each earlier real
pitch has to be given one. I used `middle`. Review 2 changed only that input on 200 list-1 items:
- `middle` (as built): 200 of 200 V1.3 calls reproduce; V1.3's "is it landing" reads pitchers as missing the zone (strikes
  minus expected per pitch -0.069 on average), because middle has the highest expected strike rate of any spot.
- `down-middle`: only 129 of 200 V1.3 calls stay the same; 36 become equal to V1.4's call (they'd leave the pool).
- `up-away`: 108 of 200 stay the same; 48 become equal to V1.4's.
V1.4 gets "no aim", which its contract treats as neutral, so the two engines aren't on the same footing.

Options (each changes V1.3's calls, so the list-1 pool would be rebuilt; list 2 doesn't change):
- (a) keep `middle`, and the report states the bias;
- (b) logged pitches still count, but they stay out of V1.3's landing record, umpire read and spot usage, the way the app
  already keeps chase targets out of the landing record (the closest thing to "no aim" the old engine has);
- (c) give each logged pitch a spot whose expected strike rate matches what HS pitchers really do;
- (d) log each pitch at the spot V1.3 itself called when it called that same pitch, as the app does when the coach follows
  the call (and `middle` otherwise).
**My recommendation: (b).** It's the closest to the "no aim" V1.4 gets and uses a rule the app already has. It's still a
choice that moves V1.3's calls.

Blocker 2 is fixed (wording only): the unit that's never reused is a **game half** (one team in the field), not a game.
12 games have one half in each list, and each list has 5 games with both halves in it. No call or blindness effect.

What follows is the report as built (the parts about game halves are corrected).

**The blind set is built and every check passes.** The page is `v14/blind/index.html` (one self-contained file, pools
build `7eb44ba3a896e788`), and it is also published as a private claude.ai page: https://claude.ai/artifact/KZBUQ2vUPvUk6Uctu7sFR5.
Each list's pool has 400 situations from real HS games (2022–2023 only), all with two different calls, spread evenly over
the count, bases, inning and score groups. The engine is the frozen one, byte for byte. The app hookup is not started.

## How Drew opens it
- **Phone or iPad (easiest):** open the claude.ai link above while signed in to Claude (Safari or the Claude app). It's
  private to the account until shared from its page. On that page the **Download** button is blocked by claude.ai, so use
  **Copy answers** at the end and paste the text into a note or an email to yourself.
- **Without claude.ai:** on the desktop run `python -m http.server 8000` in `C:\dev\pc-v14\v14\blind`, then open
  `http://<desktop's address>:8000/` on the iPad over the same Wi-Fi. Download works there.
- Type the phrase, then list 1, then list 2. Capitals and extra spaces in the phrase don't matter. Progress is kept in that
  browser; the same phrase brings him back where he stopped. After both lists the page shows both scores, and the same
  phrase opens the results again (answers can't be changed after that).
- Scoring the file on the desktop: `node v14/blind/score.js <answers.json>`.

## Frozen engine (checked before anything was built, and again by every script that loads an engine)
```
app/engine_v14.js sha256 cfc2c6c53b3a128c884c5b9d24fe225e494017b422b5ab2ecf296f531e5673ee
bundle own hash        74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266 (file sha256 7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3)
app/engine.js (V1.3)   6ed771bb43f6381dffb24fa06ae9deee6968e19c2d632dbdae17514a9bdf0165
git diff v14-engine-frozen -- app docs/SPEC_v14_output_contract.md   -> empty
```
All three match SUMMARY.md. Nothing in `app/`, the bundle, the contract or the old engine was changed.

## The pools
Data: HS 2022 and 2023 through the bundle's loader (season filter, season assertion, 2026 guard on every load); nothing
from 2024, 2025 or 2026 was opened. 17,910 game sides (a team in the field for one game); 9,668 are clean (every pitch has
a known kind, result, pitcher, hitter hand, outs, bases, inning and score). Each clean side goes to one list only, so the
two lists share no game half, and a game half appears at most once in a list (both halves of one game can be in a list, or one in each: review 2 found 395 distinct games per list and 12 games in both lists).

| | List 1 (V1.4 vs V1.3) | List 2 (V1.4 vs the real pitch) |
|---|---|---|
| Candidates called | 4,050 | 4,050 |
| Calls differ | 2,373 | 1,991 |
| Pool | **400** | **400** |
| First pitch / hitter's count / two strikes / 3-2 / other (0-1, 1-1) | 81 / 81 / 81 / 81 / 76 | 81 / 81 / 81 / 80 / 77 |
| Bases empty / runners on / loaded | 135 / 135 / 130 | 135 / 135 / 130 |
| Innings early (1-3) / middle (4) / late (5+) | 135 / 133 / 132 | 135 / 133 / 132 |
| Score close (0-2) / in between (3-4) / blowout (5+) | 134 / 133 / 133 | 133 / 134 / 133 |

(Hitter's counts = 1-0, 2-0, 3-0, 2-1, 3-1; two strikes = 0-2, 1-2, 2-2.) List 1: 372 items differ on the pitch, 28 only
on Strike / Chase. List 2: all 400 differ on the pitch. Full table: `v14/blind/spread.json`.

How it was picked (`v14/blind/build.js`): every pitch is in one cell of count group × bases × inning × score (135 cells);
in each cell the first 30 eligible pitches by a fixed hash, from different game halves, were called; those whose two calls
differ as shown were kept; the pool takes one from each cell in turn until 400. Fixed seeds throughout; the parallel run
(22 workers, memory guard 48 GB) equals the serial run byte for byte on a 60-candidate check
(`serial sha256 5a23d057... = pool sha256 5a23d057..., IDENTICAL`).

## What each side is
- **V1.4:** `call_v14` on the situation with its own seeded draw (seed from the situation's key), no coach choices. The
  pitch it draws, not its top choice.
- **V1.3:** `callV08` of `app/engine.js`, fed the way the app feeds it: the app's game state (`record()`, `nextBatter()`,
  `startNextInning()`, `paTable()`, `makeCall()`) rebuilt pitch by pitch from the real pitches, at the lowest logging level,
  drawing with the same seed. Code: `v14/blind/lib.js` `emulate13`, each step citing its line in `app/index.src.html`.
- **Real pitch:** the kind thrown, with no result.
- Each situation shows: count, outs, bases, inning, score, home/away, the pitcher's hand, his arsenal with season speeds,
  his strikes per pitch today and pitch count, the hitter's lineup spot and side, his earlier at-bats today, this at-bat's
  pitches, and the whole game so far (pitch by pitch with results). Nothing at or after the situation's pitch.

## Decided by the loop (the ones that touch calls are flagged)
1. **Flagged. No grades.** HS data has no coach grades. V1.4 gets blank grades ("not graded", contract 3.3); V1.3 gets the
   app's blank value 3 for grade and command (`app/learner.js:55`). Neither gets a cross-game history: both see only this
   game.
2. **Flagged. Arsenal** = the kinds that are at least 3% of his pitches that season (the rule in `v14/replay.py`) plus any kind
   he throws in this game; speeds are his season averages. Without the second part, late-game situations were dropped
   more often (85 of 251 in a first try).
3. **Flagged. Earlier pitches have no aim in HS data:** V1.4 is told `aim: null` (no area), V1.3 the spot `middle`.
4. **Flagged. V1.3's feel** (bullpen confidence): 0.75 for the fastball, 0.65 for the others, the app's new-pitcher
   template (`app/index.src.html:1679`).
5. **Spots are not shown on list 1.** "Where both sides have them": V1.4 names a spot on 48 of 3,530 zone calls, V1.3 on
   1,877 of 3,944, so any spot would mark V1.3. Both sides show the pitch and Strike (in the zone) or Chase.
6. Situations where the engine would refuse the game as already over (7 innings; contract 2.1) are not used: 1 pitch was
   passed over for that.
7. The phrase ignores capitals and extra spaces (so iPad auto-capitals don't lock him out). It must be 4+ characters.

## Keeping it blind
- The phrase picks the 40 of each pool, their order and which side (A or B) each call is on, through 50,000 rounds of
  SHA-256 in the page. It's never stored. The browser keeps only his answers under a key made from that hash. The answers
  file has a separate hash of it, never the phrase.
- **What the page must hold:** each situation's two calls and which one is V1.4's (`k`). The page needs that to show the
  score, so someone reading the page's code can tell which call in a situation is V1.4's. Without the phrase, nobody can
  tell which 40 Drew sees or which side each call is on.
- No engine name, seed, spot or source word is in the page's data. The two calls are stored in sorted order. Engine names
  appear only on the results screen. No other file in git lists a pool item; the item-to-engine list
  (`pools_audit.json`) stays outside git, for `verify.js`.
- **Something Drew should know:** on list 1, when only one side says Chase, it's V1.4 in 56 of 63 items (V1.4 chases more
  than V1.3). That's a real difference in the calls, not something in how they're shown, but a grader could spot it.
- Nobody was given a phrase. The tests make up random phrases inside the test run and never print or save them.

## Checks (all run fresh on the final page; full output in `v14/blind/*.txt`)
```
python tests_guard_2026.py        -> 12 ok, 0 failures (exit 0)                       guard_fresh.txt
node app/engine_v14_test.js       -> 68 ok, ALL TESTS PASSED (exit 0)                  engine_test_fresh.txt
node v14/blind/page_test.js       -> ALL PAGE CHECKS PASSED (exit 0)                   page_test.txt
node v14/blind/blind_check.js     -> BLIND CHECK PASSED (exit 0)                       blind_check.txt
node v14/blind/verify.js          -> VERIFY: ALL ITEMS MATCH (exit 0)                  verify.txt
node v14/blind/browser_test.js    -> ALL BROWSER CHECKS PASSED (exit 0)                browser_test.txt
```
- **Three made-up phrases:** each gives 40 different situations per list from that list's pool. The three 40s differ (at
  most 5 of 40 in common) and so do the orders and sides. The same phrase, also typed with other capitals and spaces, gives
  the same 40, order and sides. Across 2,000 random phrases, V1.4 sits on side A in 20.0 of 40 on average (spread 3.15,
  what a fair coin gives), and all 800 situations get used.
- **Known answer:** answers made so V1.4 is picked in exactly 27 (list 1) and 25 (list 2). The page scores 27 and 25, and
  `score.js` prints `List 1 ... 27 of 40; bar 26 of 40: PASS` and `List 2 ... 25 of 40; bar 26 of 40: NOT MET`, exit 0. A copy
  with one call changed is refused (exit 2).
- **Blind check:** the page's data, its code and the 4,446 files in git (plus the new ones) were searched. Nothing outside
  the phrase reveals the sides.
- **Verify:** every one of the 800 items was recomputed from the data: V1.4's draw is call k; the V1.3 call (list 1) or the
  real pitch (list 2) is the other; the situation shown matches the data; no later pitch is shown; no game half is reused.
- **Browsers** (Playwright; WebKit on iPhone 13 and iPad, Chromium on Pixel 5): phrase, 10 answers, then a reload with the
  same phrase comes back at situation 11; storage holds no phrase; Back works; both lists to the end; the results match
  the page's own score; the downloaded file scores the same in `score.js`; the results lock; no sideways scrolling; no
  script errors.
- Engine byte for byte: the three hashes above, re-checked after the tests.
- A note on my own check script: the first run of `blind_check.js` failed two of its own checks because two patterns were
  too loose. One matched `var K = null`, the other matched a code comment ("The phrase:"). The page was not the problem. I
  tightened the patterns and it passed. Nothing in the page changed for it.

## Files
`v14/blind/`: `extract.py` (data, HS 2022–2023), `lib.js` (engines, situations, V1.3 state), `build.js` (pools and page),
`page.html` (page template), `index.html` (the page), `score.js`, `page_test.js`, `blind_check.js`, `verify.js`,
`browser_test.js`, `spread.json`, and the check outputs. Data outside git: `$PITCHIQ_DATA/fits/v14/blind/` (`sides.json`,
`calls.json`, `pools_audit.json`).

## Reviews
- Review 1 (527e8b8d): CLEAN. Minors listed in `v14/loop/OPEN_MINORS.md`.
- Review 2 (527e8b8d): NOT CLEAN. Blocker 1 (the `middle` spot) is parked above for Drew; blocker 2 (games vs game halves)
  is fixed in wording and in verify.js's labels (re-run: `VERIFY: ALL ITEMS MATCH`, exit 0).
- Two clean reviews in a row are still needed after Drew's answer.

Stopped here: the app hookup is not started.
