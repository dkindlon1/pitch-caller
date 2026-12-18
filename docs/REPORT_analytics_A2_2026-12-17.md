# Analytics job A2: report (Dec 17, 2026)

Branch `feat/analytics-a2` (from `feat/analytics-a1`), pushed. Local Docker Supabase only. Nothing touched main, tags, Vercel, the dev project or pitchiq-prod. The engine and bundle are unchanged.

## 1. The migration (first, as asked): `supabase/migrations/20261217000000_pitch_versions.sql`

- The upload flags can't carry a mark (a mark is a date for a pitch, not a property of one upload row), so A2b adds one table, `pitch_versions`.
- **Columns:** pitch, pitcher, the date the version starts, a note (up to 200 characters), source (`manual` or `suggested`), and who marked it (coach or the pitcher).
- **Access:**
  - It is read through the same private rules as uploads.
  - It is written only through `pc_pitch_version_mark` / `pc_pitch_version_unmark`, with the upload permission (`pc_upload_ok`).
  - A date may be at most one day ahead, for time zones.
  - The pitch must be one of his.
  - A duplicate is refused.
- Marks leave with a child's data, through the same triggers as uploads.
- **Applied to local Docker only. Drew decides before it goes anywhere else.** Without the table, the app falls back to "no marks" (error code PGRST205/42P01).

## 2. What each step built

- **A2a, the A1 fixes:**
  - The quality strike words now come from report_outcomes.
  - Doubleheaders read "Game 1" and "Game 2", ordered by the first pitch logged, then the plan time, then the order entered.
  - Phones get Home, Dashboard, Stats and Recap, plus a More menu (Arsenal, Uploads, What PitchIQ learned, Profile).
  - The movement map follows the window over his upload days.
  - Two clean reviews.
- **A2b, pitch versions (data):**
  - `web/lib/dash_history.ts` holds the pure functions:
    - shape by upload day, mirrored for lefties;
    - versions cut by the marks;
    - before and after for whiff %, strike % and quality strike %, with 80% ranges and counts, compared per hitter side and only in a similar count mix (otherwise "not comparable");
    - results from game files and PitchIQ-called pitches only;
    - the automatic check, which only suggests.
  - Labels: the shape is "measured"; results are "early sign" or "not enough yet", never "clear"; the label says whether the ranges overlap.
  - Developing pitches stay out of the shape and the check.
  - Three reviews: the first was not clean, its blocker was fixed, then two were clean in a row. Both clean reviews recomputed the numbers a second way.
- **A2c, the private read:**
  - Upload shapes and marks are now in the private read, under the same permissions.
  - Two clean reviews.
- **A2d, the screens:**
  - Arsenal cards are links: at least 44 px, an arrow and a focus ring.
  - Each card opens the pitch's sheet: versions with mark and remove (remove asks first), shape over time, and before and after.
  - The sheet is a dialog. Focus stays inside it; Escape and Close bring focus back; Back works. It doesn't filter the dashboard.
  - On phones the sheet fills the screen, with Close at the top.
  - A "Pitch versions" widget shows the latest change per pitch: shape rows, then a whiff % range chart with the tag. A suggestion shows as "Suggested, not marked".
  - The empty state shows the counts and what an upload or a mark would add.
  - There is no "If he improved…" card, no typical-shape bands and no placeholders.
  - Reviews: review 1 clean and review 2 clean. Both went through all 29 screens. Their minor findings were fixed (OPEN_MINORS 30–31), and review 3 checked those fixes and was clean (two wording minors logged, OPEN_MINORS 32).

## 3. Check output (fresh, on the final build)

- **Web build:** compiled with no errors.
- **Tests:** `npm test` 178 of 178 pass (History 18, private read 4, A2a tests included).
- **tsc:** exit 0.
- **Lint:** the repo has none, so none was run.
- **Interaction check** (`web/tests/dash_a2_interact.js`, against the local production build): 28 passed, 0 failed.
- **Guard** (`python tests_guard_2026.py`): 0 failures.
- **Engine** (`node app/engine_v14_test.js`): ALL TESTS PASSED, exit 0.
- **Hashes:**
  - engine db308edfe375b4420271664559a3b2f85a865bca7d4cac1384b80d414ac48ca0, the same;
  - bundle 09a3ab6a95e30123a7e323de9a7e12a1dbfc722982eabe0c1f8d47629014a25d, the same;
  - no diff under `app/`.
- **Independent recompute** (Python, written only from DEFINITIONS.md): 324 simulated pitchers. 258,359 values compared, 258,359 match, 0 mismatch. `RESULT: ALL MATCH`.
- **Recap:** the public recap is byte-identical before and after (sha256 ab057b04… built, and the link output is the same).
- **Access check** (`web/tests/dash_access_e2e.mjs`): 51 passed, 0 failed.
- **Import fence:** a planted History import was caught both ways (a direct import, and a re-export through stats).

## 4. The automatic check: how often it fires

Measured on 1,000 simulated pitchers per case, with fixed seeds 20261217 to 20262216; the rerun is byte-identical.

| Planted side-break change | Caught | False alarms |
|---|---|---|
| none | – | 0.2% (0.1–0.7%) |
| 3 in | 1.8% | 0.6% |
| 6 in | 35.5% | 1.0% |
| 9 in | 70.0% | 0.4% |

False alarms are under 5% everywhere, so no tightening was needed. It catches only about a third of 6-inch changes. That is why the manual mark is the main path.

## 5. Decided by the loop

See SUMMARY.md, "A2: decided by the loop (flagged for Drew)": 15 items.

## 6. Open questions, in order of what they block

1. **The `pitch_versions` migration:** keep it as it is, change it, or drop it? It blocks History anywhere except local.
2. **No way to turn down a suggestion.** Should there be a "not a change" button? That needs a column.
3. **The approved design's footnote** ("results get a verdict once the ranges stop overlapping") conflicts with ruling 6. The build follows ruling 6. Should the design be updated?
4. **The check catches only about a third of 6-inch changes.** Is that acceptable as a "suggest only" aid?
5. **Pre-existing, not A2:**
   - the phone dock covers content in full-page captures;
   - the coach dock cuts off "Settings" on phones;
   - WebKit shows 600-weight headings as regular weight and the date input as raw ISO.

## 7. Screenshots and Lighthouse

- Screenshots are on seeded TEST DATA at laptop (1440×900), iPad (820×1180) and iPhone (390×664, WebKit). They were sent to Drew and not committed.
- **Lighthouse (mobile, median of 3)** against the portal budgets (performance 85+, accessibility 100, layout shift under 0.05). Every page passes:

| Page | Performance | Accessibility | Layout shift |
|---|---|---|---|
| dashboard | 88 | 100 | 0.000 |
| this outing | 90 | 100 | 0.000 |
| new pitcher | 88 | 100 | 0.000 |
| History widget | 86 | 100 | 0.000 |
| planted sheet | 86 | 100 | 0.000 |
| manual sheet | 89 | 100 | 0.000 |
| empty state | 87 | 100 | 0.000 |

## Not available

The frontend-design skill isn't installed here. taste-skill, impeccable and web-design-guidelines were loaded.
