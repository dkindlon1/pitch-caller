# Analytics expansion, job A1: the pitcher dashboard, "Now" half (Dec 17, 2026)

Branch `feat/analytics-a1` (from `feat/analytics-a0`). Commits `d34406e5` through `e68331dd`, plus the commit that adds this report. Nothing touched main, tags,
Vercel or production; every database step ran on the local Docker Supabase. No migration. The engine
(`app/engine_v14.js`, sha256 db308edf…) and the bundle (09a3ab6a…) are unchanged, checked at the start and end of
every step.

## What was built

- **A1a, the numbers** (`web/lib/dash_now.ts`, tests in `dash_now.test.ts`). Pure functions for everything on the
  screen, all taking the window (this outing, last 5, season) and the source (all, PitchIQ-called, TrackMan). They reuse
  the reports' own rules (`report_outcomes.ts`, `stats.ts`): no percentage under 10. The hand-counted tests pass
  (22 of 22). An independent script written only from `v14/analytics/a1/DEFINITIONS.md` recomputed every value on 16
  simulated pitchers, 384 dashboards: **133,906 of 133,906 values match** (`v14/analytics/a1/out/a1_recompute.txt`).
- **A1b, the private read** (`web/lib/dash_fetch.ts`). Existing tables only, through the signed-in person's own login,
  so the database's own rules decide. Checked on the local database with seeded test accounts (24 of 24 checks):
  - the player sees only himself;
  - a second linked account (the way a parent signs in) sees only its own pitcher;
  - another team's coach sees nothing;
  - a signed-out request gets nothing;
  - the player and his coach get the same numbers.

  Protecting the public recap:
  - The public recap is **byte-identical** before and after (sha256 a0b4ef1d…).
  - The database's output for the link is unchanged by dashboard reads.
  - A test follows every import of A0's 36 recap, share, PDF, export and email places, plus every file Next.js renders
    without an import, and fails if any of them reaches dashboard code. Planted imports were caught each time.
- **A1c, the screen** (`web/app/app/_dash/`). A "Dashboard" tab on the coach's pitcher page and a "Dashboard" item in
  the player's menu. Nothing is replaced.
  - **Widgets:** a big season box (measured numbers only), the count grid, ahead and under pressure, put-away, and the
    arsenal (movement map plus cards that are not buttons).
  - **Style:**
    - Solid means measured. The only dashed things are the level-average marks and "not enough yet".
    - The window and source are links that change the numbers only.
    - Phones get one column, tap targets are 44 px, and the look is Floodlight.
  - **Lighthouse,** against the portal's budgets (median of 3, phone, local production build), all within budget:

    | Page | Performance | Accessibility | Layout shift |
    |---|---|---|---|
    | Full pitcher | 87 | 100 | 0.000 |
    | This outing | 89 | 100 | 0.000 |
    | New pitcher | 88 | 100 | 0.000 |
- **Test data:** an org named "TEST DATA (simulated) Baseball" holds four simulated pitchers, made by
  `web/tests/dash_seed.js`. The seed refuses any database that isn't local, and its output file is git-ignored.
- **Screenshots** (sent to you, not committed): laptop, iPad portrait and landscape, iPhone (Safari engine); a full
  pitcher, a new pitcher, "this outing".

## Checks, fresh on the final commit

Results:
- web build: OK
- `npx tsc --noEmit`: exit 0
- `npm test`: 152 of 152
- the new tests: 26 of 26
- access test: 24 of 24
- public recap: unchanged
- `python tests_guard_2026.py`: 0 failures
- `node app/engine_v14_test.js`: ALL TESTS PASSED

Not run: lint, because the repo has no lint setup.

Reviews, two clean in a row for each step:
- **A1a:** one review recomputed the numbers a second way.
- **A1b:** one review checked every access path against the database and the running pages.
- **A1c:** one review looked at all eight screens and re-did the arithmetic.

Earlier rounds found real problems, all fixed. The main ones:
- one pitch listed twice across sources;
- a bar that wasn't proportional;
- count cells beside the wrong pitch count;
- gaps in the import test.

Minors are in `v14/loop/OPEN_MINORS.md` (A1 items 2 to 16).

## Decided by the loop (please check)

All of these are in `v14/loop/SUMMARY.md` under "A1: decided by the loop". The ones you'll notice:

- **Command isn't on the screen.** The approved design has no place for it. It is computed and tested.
- **Put-away sits under "Ahead and under pressure".** "If he improved…" and "Slider versions" are gone, so the rows
  needed to tile.
- **iPad uses a two-wide grid.** The phone order is: season box, count grid, pressure, put-away, arsenal.
- **The movement map shows every uploaded pitch, bullpens included,** and says so. It doesn't follow the window or source.
- **The only level marks are K% and BB%,** from public level data. There is no per-pitch level average without HS data.
- **Quality strike follows the reports' rule.** A weak-contact hit counts as quality.
- **TrackMan balls in play with no result are kept out of quality strike %** and shown on their own.
- **Count-grid colour bands are 5 points from his own rate.** "Staying ahead" is read as "ahead after two pitches".
- **In "all", a TrackMan pitch with one of his PitchIQ pitch names counts as the same pitch.** A day charted in both
  counts once.

## Open questions, by what they block

1. **Where command goes, and how the player sees his own called spots** (blocks command on any screen, A2). His own
   read leaves out the V1.4 called spot. It needs either a server-side supplement for his own pitches (written and
   tested, not used) or a migration that adds `aim` to his view but keeps it out of the public recap. I did not apply
   any migration.
2. **Per-pitch and quality-strike level averages** (blocks level lines on the cards and quality strike %). The only
   source would be HS data, which A1 doesn't use.
3. **Quality strike wording.** The design says "not a hit or hard contact"; the reports count a weak-contact hit as
   quality. Which rule?
4. **Entry points and the phone layout:** the coach tab, the player menu item, and the phone order. Also, the player's
   phone dock now has 8 items in a strip that scrolls with no visible cue. It already overflowed at 7.
5. **Doubleheaders:** two games on one date are ordered by game id, so "this outing" could show the earlier game.

A2 was not started.
