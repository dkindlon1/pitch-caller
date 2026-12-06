# V1.4 job 7: the one check on 2024

## The bar (written and committed before any 2024 row was read)

- **Question:** on HS 2024, which V1.4 never saw, does V1.4's forecast of each pitch's outcome beat a plain table?
- **Plain table (A):** job 1's model A, fitted on 2022 + 2023 (the bundle's `base`).
- **V1.4:** the engine's own chances before intent for the pitch actually thrown: the bundle's base, pulled toward each
  pitcher's and hitter's 2022–2023 record (their history summaries, built from 2022–2023 rows only, as the app's logs
  would be), the hitter's batting group from `hs_pa.slot`, and pieces 2 and 4 from earlier pitches in the same 2024 game.
  No grades. Computed in Python with job 1's `pred_B` and `shifted` plus the group ratios, and 1,000 random rows checked
  against the JavaScript engine's `explain()` to 1e-12.
- **Score:** average log loss over every 2024 pitch both can score (same rows), with a 90% range from 1,000 re-draws of
  whole games. Also shown separately for pitches by pitchers seen in 2022–2023 and pitchers who weren't.
- **Pass:** V1.4's log loss is lower than the plain table's and the 90% range of the difference is entirely below zero.
- **If it fails:** stop and report the numbers. Nothing is changed to make it pass. One run only.

Details fixed now, before the run:
- **Rows both can score:** 2024 pitches whose HS kind is Fastball, Curveball, Slider or Change-Up. The engine has no app
  kind for "missing" or "other" (contract 3.1), so it cannot forecast those; they are left out of both, and their count is
  reported.
- **Data:** 2024 rows from the cache file `hs_2024` (read-only); the hitter's lineup spot from `hs_pa.slot` for 2024
  games, read-only. A pitch whose at-bat has no slot gets group `any` (ratio 1), as the engine does. 2022–2023 rows come
  through job 1's loader. Nothing from 2025 or 2026 is opened.
- **History summaries:** job 1's `person_stats` on all 2022–2023 rows with job 1's `fit_A` on the same rows (asserted equal
  to the bundle's `base`), exactly as `v14/bundle/fixtures_job3.py` builds them for test 8. Pitchers by HS kind, hitters
  over all pitches. Id 0 (unknown) has no history and no pieces, as in job 1.
- **Pieces 2 and 4:** job 1's `features` on the 2024 rows (earlier pitches in the same game only), piece 2's x with the
  bundle's `strike_rate`, both betas from the bundle.
- **Difference:** V1.4 minus plain table, per pitch; mean over pitches; game re-draws with a fixed seed (7007), the same
  1,000 draws for every group.
- **"Pitcher seen in 2022–2023":** the pitcher's id is not 0 and he has at least one 2022–2023 pitch.

## Results

*(filled in after the run)*
