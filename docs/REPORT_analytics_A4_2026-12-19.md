# Analytics A4: perceived shape and arsenal fit, words only (Dec 19, 2026)

For Drew. Branch `feat/analytics-a4` (from `feat/analytics-a3` d7c70d9b), tip at the end of this report's commit.
**Nothing pushed, merged or tagged; nothing on main, Vercel, pitchiq-prod or the dev project.** All data is TEST DATA
on the local Docker Supabase. Engine `db308edf…` and bundle `09a3ab6a…` (file `cbe488ab…`) are unchanged at every
step's start and end, with no diff to either against `feat/analytics-a3`. No iPad app change.

## 1. Migration (local Docker only; you decide)

`supabase/migrations/20261219000000_perceived_shape.sql`:
- `public.perceived_shapes`: one row per pitch: card, kind, the bundle tag it maps to (blank for a words-only card),
  break side `arm` / `glove` / `none` (never left or right), optional how much, set by (player or coach), when. RLS on.
- `public.perceived_slots`: one row per pitcher: one of the four arm-slot picks. RLS on.
- `private.pc_shape_cards()`: the 24 cards (22 bundle tags plus the two words-only cards).
- Writes only through `pc_perceived_shape_set/clear` and `pc_perceived_slot_set/clear` (definer functions, empty
  search_path), with the dashboard's own write rule (`pc_upload_ok` and `pc_projection_ok`; refusals are 42501).
- Reads follow the dashboard: the team's coaches or the pitcher's own account, an active team, a pitcher on the roster.
- Triggers remove his rows when he is purged, held as a minor, or a parent's consent is deleted (`pc_drop_perceived`).

## 2. What each step built

| Step | Built | Reviews | Commits |
|---|---|---|---|
| A4a | the read-only look and one-page note (`docs/NOTE_analytics_A4a_shape_2026-12-19.md`) | 1 not clean (fixed), 2 and 3 clean | bcea666a, bbb0a7d7 |
| A4b | the migration; input on the In his words card (arm slot) and in each pitch's sheet (cards, how much); card check by a second script; access e2e; interaction test | 1-4 not clean (fixed), 5 and 6 clean (one rechecked access) | 2b208a76, 68ecedca, 9eb6eb51, 20e6f319 |
| A4c | display: a pitch he only described is a labelled chip under the movement map ("You said: sweeper" / "He said" on a coach's screen), never a dot; once uploads measure it, a muted line; the measured release height supersedes the slot pick; side in words for his hand | 1-4 not clean (fixed), 5 and 6 clean | 8b1cc56f, 33f33fba, 54b84d37, 50c20999 |
| A4d | fit notes: all text in `web/lib/fit_notes.ts`; the wording test; a dashed, hatched "Rule of thumb" card | 1, 2, 3, 5 not clean (fixed), 4 clean; 7 and 8 clean in a row (one read every note as a coach) | 3528a316, c2737a5a, 310f24d1, 412bdb4b, 5fafc027 |
| A4e | screens: seeded test pitchers, the screens test, his own screen in "your" words | 1 and 2 not clean (fixed), 3 and 4 clean (1 and 3 went through every screen) | 91308d0e, 02e48277, d2d12578 |

Skills for A4e: taste-skill (cloned; its app-screen rules used), impeccable (its launcher isn't available here, so its
references were read directly and its detector was **not run**), web-design-guidelines (rules fetched and applied).
**frontend-design is missing** from this machine. Solid = measured, dashed and hatched = borrowed; phones get one column
for the A4 cards and 44 px targets.

## 3. The A4a answer

**The portal can already reach the engine, without touching a frozen file or the iPad app.** Each pitch's `kind` and
`shape` live in the pitcher record (`public.pitchers.doc`), which the portal writes today (the arsenal editors, an
accepted upload proposal). The iPad pulls the record on sync, and the app's adapter passes `pitches[].shape` straight
into the engine (`app/engine_v14_adapter.js:128`). In the engine a tag feeds movement contrast, the profile terms and
the setups, so **writing a perceived tag into the record would change that pitcher's calls.** So A4 stores the perceived
shape and arm slot **in the portal only**, in tables nothing but the dashboard reads, and never writes the record. Each
card still records the tag it maps to, so a later hookup needs no remapping. Whether to hook it up is open question 1.

The bundle has 22 tags over six kinds (21 different words: `drop` is both a sinker and a changeup tag). Two of the
prompt's example cards have no tag for that kind and are shown as "words only, not used by the engine": **fastball
"sinking"** and **curve "slurve"**.

## 4. Test output

**Card check by a second script** (`node v14/analytics/a4/check_cards.mjs`: reads the bundle file and the engine's
direction table itself, not any portal list):
```
bundle: 198 profile rows, 22 kind+tag pairs, 21 different words
ok   FB rides -> bundle tag FB rides          ... (every card; 22 tag cards)
ok   FB words:sinking: words only, and the bundle has no FB tag "sinking"
ok   CB words:slurve: words only, and the bundle has no CB tag "slurve"
ok   bundle tag CB 12-6 has a card            ... (all 22)
ok   one card per bundle tag (22 of 22)
ok   SL sweeper: side glove = engine glove    ... (all 24 sides match the engine)
all 24 cards match the bundle and the engine
```

**Wording test failing and passing** (`node v14/analytics/a4/plant_note.mjs`; plants a bad note into `fit_notes.ts`,
runs `web/lib/fit_notes.test.ts`, restores the file and checks it byte for byte):
```
as expected  nothing planted                    exit 0; ℹ pass 6; ℹ fail 0
as expected  a banned word ("will")             exit 1; ℹ pass 5; ℹ fail 1   found: 'uses "will"'
as expected  a number                           exit 1   found: 'has a digit', 'has a percentage', 'has a number word (percent)'
as expected  grip advice                        exit 1   found: 'talks about a grip', 'gives arm-slot or grip advice'
as expected  arm-slot advice                    exit 1   found: 'gives arm-slot or grip advice'
as expected  no closing line                    exit 1   found: "doesn't end with the closing line"
as expected  "needs to"                         exit 1   found: 'uses "needs to"'
as expected  hedged arm-slot advice (review 1)  exit 1   found: 'gives arm-slot or grip advice'
as expected  velocity in words (review 3)       exit 1   found: 'has a number word (eighties)'
as expected  go over the top (review 3)         exit 1   found: 'gives arm-slot or grip advice'
as expected  advice as talk (review 5)          exit 1   found: 'gives arm-slot or grip advice'
as expected  a number in a title                exit 1   found: 'has a digit'
RESULT: the wording test fails on every planted note and passes with nothing planted; the note file restored byte for byte
```

**Other runs at the last build** (local production server on 3120, LOCAL Supabase, TEST DATA):
- screens 39/39 (`web/tests/a4_screens.mjs`; it lays its own test data and removes it in its `finally`)
- access e2e 88/88 (`web/tests/perceived_access_e2e.mjs`, run straight after the screens test)
- interaction 69/69 (`web/tests/perceived_interact.mjs`)
- projection-trigger suite 30/30. Its first run after a fresh seed fails one check ("Sim Pitcher 51 has a cache
  row to remove"), with or without A4; this is an ordering issue older than A4, logged as minor 56.

**Fresh checks at the A4e close (02e48277):**
- hashes `same` for engine, bundleOwn and bundleFile; 0 diff lines to engine/bundle vs feat/analytics-a3
- `python tests_guard_2026.py` 0 failures; `node app/engine_v14_test.js` ALL TESTS PASSED
- web unit tests 218/218 pass; tsc exit 0 (**no lint setup**); `npm run build` exit 0; hashes unchanged after

## 5. Recap diff and import-test proof

`node web/tests/dash_recap_diff.mjs` (writes A4 picks, reads three times):
```
recap built with web/lib from feat/analytics-a0: 142208 bytes, sha256 ab057b04faceb33acdbfc84e96b7fd4191937e517ef1fef06cdacc89896392b0
recap built with the working tree:        142208 bytes, sha256 ab057b04faceb33acdbfc84e96b7fd4191937e517ef1fef06cdacc89896392b0
database output of the link before the dashboard reads: sha256 32649e7c036681daa7f668b335ae7c27ba5b1b6c5625667a1cc7d9ef130788d5
database output of the link after the dashboard reads:  sha256 32649e7c036681daa7f668b335ae7c27ba5b1b6c5625667a1cc7d9ef130788d5
database output of the link after everything was cleared: sha256 32649e7c036681daa7f668b335ae7c27ba5b1b6c5625667a1cc7d9ef130788d5
RESULT: public recap unchanged
```
`node v14/analytics/a4/plant_fence.mjs` (one plant per new module, direct and through a third file):
```
as expected  nothing planted
as expected  direct: web/lib/public_recap.ts imports the shape cards (@/lib/shape_cards)
as expected  through a third file: web/lib/public_recap.ts -> zz_plant_third -> shape_cards
as expected  direct: web/lib/report_pdf.ts imports the perceived-shape read (@/lib/perceived)
as expected  through a third file: web/lib/report_pdf.ts -> zz_plant_third -> perceived
as expected  direct: web/lib/public_recap.ts imports the fit notes (@/lib/fit_notes)
as expected  through a third file: web/lib/public_recap.ts -> zz_plant_third -> fit_notes
as expected  through a third file: web/lib/report_pdf.ts -> zz_plant_third -> _dash/perceived_view
as expected  through a third file: web/lib/public_recap.ts -> zz_plant_third -> _dash/perceived_actions
as expected  through a third file: web/lib/report_pdf.ts -> zz_plant_third -> _dash/fit_view
RESULT: the test fails on every plant (9) and passes with nothing planted; every file restored byte for byte
```

## 6. Every fit note, word for word

Each shows only on HS and travel teams. Coaches always see them; the pitcher and his parent only with the team switch
on. A shape counts only from a picked card. A slot note also needs his arm-slot pick.

1. **Running fastball and sweeper** (a fastball "running" or sinker "run", plus a slider "sweeper")
   - Right-handed: "A running fastball and a sweeper break in opposite directions: the fastball tends to run in on a
     right-handed hitter and the sweeper tends to sweep away from him. Out of the same look, the pair could give a hitter
     very different paths to cover. General baseball rule of thumb, not from your data."
   - Left-handed: "A running fastball and a sweeper break in opposite directions: the fastball tends to run in on a
     left-handed hitter and the sweeper tends to sweep away from him. Out of the same look, the pair could give a hitter
     very different paths to cover. General baseball rule of thumb, not from your data."
2. **Riding fastball and straight-down curve** (a fastball "riding" plus a curve "12-6"; the same text for both hands):
   "A riding fastball and a curve that drops straight down often work as a pair: the fastball tends to stay up and the
   curve tends to fall, so a hitter could be looking at both the top and the bottom of the zone. A coach could talk about
   which pitch sets up the other. General baseball rule of thumb, not from your data."
3. **Over the top and a curve** (a curve, plus the arm slot "over the top"; both hands): "An over-the-top arm slot
   often suits a curve: the high release tends to help a curve break from top to bottom. General baseball rule of thumb,
   not from your data."
4. **Low three-quarters and a slider** (a slider, plus the arm slot "low three-quarters")
   - Right-handed: "A low three-quarters arm slot often suits a slider: the lower release tends to help a slider break
     across the zone, away from a right-handed hitter. General baseball rule of thumb, not from your data."
   - Left-handed: "A low three-quarters arm slot often suits a slider: the lower release tends to help a slider break
     across the zone, away from a left-handed hitter. General baseball rule of thumb, not from your data."

## 7. Decided by the loop (flagged)

The full list is in `v14/loop/SUMMARY.md` under "A4: decided by the loop". The ones most worth your eye:
- **Portal only:** the pitcher record is never written, so no call changes.
- **Who can edit:** editing uses the dashboard's upload rule (his own account, or a coach who reviews uploads). That is
  stricter than "a coach edits any pitcher on his roster": pitch callers and viewers read only.
- **Arm slot:** the four-pick slot is its own row. The record's six-choice slot (fed to the V1.3 engine) is untouched.
- **Card ids:** kind plus tag. The two words-only cards are `FB words:sinking` and `CB words:slurve`.
- **Wording:** "He said" on a coach's screen; "You said" on his own (a parent signed in on his account sees "You said").
- **Developing uploads:** a pitch whose only uploads are marked developing counts as measured.
- **Release height:** the mean of his non-excluded upload rows, to one decimal, with the count shown.
- **When a fit note can show:**
  - a shape counts from a card only;
  - a kind counts from a card, from game rows (by id or name, PitchIQ and TrackMan) or from uploads;
  - a superseded slot pick still counts, and the card says so.
- **Fit-note visibility** equals Projected's: an inactive team hides them from coaches too. The "Rule of thumb" tag
  reuses Projected's style.
- **Test setup:**
  - the fence pattern now names the new modules;
  - the access test restores Sim Pitcher 40 after its hold;
  - the college test team sits under the other test organization;
  - the screens test lays and removes its own test data, linking the player to Sim Pitcher 22 for one look only.
- **A2 history input:** dashboard line 70 is left as it was.

## 8. Open questions, ordered by what they block

1. **Engine hookup** (blocks any effect on calls): should a perceived tag ever be written to `pitches[].shape`? That
   changes calls and Projected; A4 stops short of it.
2. **Ruling 7's coach rule vs review_uploads** (blocks callers and viewers editing): should every coach on the roster
   edit, or only coaches who review uploads, as now?
3. **Wording for developing-only pitches and A2:** is "they still count as measured" right, and should the A2 history
   input use the same rule?
4. **Who said it:** a coach's pick reads "You said … (set by a coach)" on his screen; is "said" right for a coach's pick?
   And should a parent signed in on his account see "You said"?
5. **No slot notes for sidearm or three-quarters:** your named pairings cover only over the top and low three-quarters.
   Add any?
6. **Which fastballs count as running:** a fastball "sinking" (words only) and a sinker "two-seam" don't count as running
   for the sweeper note. Should they?
7. **The record's own shape tags:** a pitch's existing `shape` in the record (from the arsenal editor or an accepted
   proposal) isn't used by A4's display or notes. Should it count as what he said?
8. **Wording-test strictness:** the test refuses a one-sentence slot note that uses "changeup", "drop", "move" or
   "different" next to "arm slot", and Drew's own "12-6" can't appear (no digits). Fine for now, or loosen?

Wording slips and small items are in `v14/loop/OPEN_MINORS.md` 44-58.

## 9. Screenshots and Lighthouse

Screenshots were sent to you separately; none are committed. Each size has 14 screens: shape input; his own shape-only
pitch; arm slot superseded; shape only (lefty) arsenal and sheet; measured only; both; fit notes as coach, as player
with the switch off, and with it on; a lefty's fit notes and arsenal; and the college team. Sizes are laptop 1366,
iPad 820 and iPhone 390.

Lighthouse, mobile, median of 3 (`node web/tests/dash_lighthouse.js --runs 3`, with the A4 test data laid for the run
and removed after). A4 adds no new page; the last two rows are A4 views.

| Page | Performance (median) | Accessibility | Layout shift |
|---|---|---|---|
| dashboard-full | 86 | 100 | 0.000 |
| dashboard-outing | 89 | 100 | 0.000 |
| dashboard-new | 88 | 100 | 0.000 |
| history-widget | 86 | 100 | 0.000 |
| history-sheet | 87 | 100 | 0.000 |
| history-manual | 88 | 100 | 0.000 |
| history-empty | 88 | 100 | 0.000 |
| projected-how | 87 | 100 | 0.000 |
| projected-early | 89 | 100 | 0.000 |
| projected-few | 88 | 100 | 0.000 |
| projected-settings | 89 | 100 | 0.000 |
| a4-shape-sheet (A4) | 87 | 100 | 0.000 |
| a4-shape-only (A4) | 88 | 100 | 0.000 |

All within the budget (performance 85+, accessibility 100, layout shift under 0.05).

**Not run, with the reason:**
- impeccable's detector: its launcher isn't installed here.
- frontend-design: not installed on this machine.
- The cron GET with a real secret: the trigger suite ran without `CRON_SECRET`, so it took its "not configured (503)"
  branch.

Stopped here, as asked: A5 not started, nothing merged or pushed.
