# Analytics A4f: who set it, the record's own shape tag, and two fit notes (Dec 19, 2026)

For Drew. Branch `feat/analytics-a4`, from A4's tip a50be45b. **Nothing pushed, merged or tagged. Nothing on main,
Vercel, pitchiq-prod or the dev project.** All data is TEST DATA on the local Docker Supabase. **No migration**: none
was needed. Engine `db308edf…` and bundle `09a3ab6a…` (file `cbe488ab…`) were unchanged at every step's start and end,
with 0 diff lines to either against `feat/analytics-a3`. No iPad app change.

## 1. What each step built

| Step | Built | Reviews | Commits |
|---|---|---|---|
| A4f-1 | The label follows who set the pick (ruling 2), on chips, the line under the movement map, the In his words rows, the pitch sheet and the arm slot lines. Every "(set by …)" is gone. A pitch whose only uploads are developing gets a small dotted "developing" tag (ruling 1, Q3). | 1 and 2 clean in a row | 415e221c, 2b11d953 |
| A4f-2 | The record's own shape tag (ruling 3): a read in a new dashboard-only file, `web/lib/record_shape.ts`; an "In his record: …" line on the In his words rows and the pitch sheet; both shown when they differ; fit notes follow the record when it has a tag, the perceived card when it has none. A tag with no bundle tag shows in words only. The import fence and its plants cover the new file. | 1 clean, 2 not clean (fixed), 3 and 4 clean in a row; review 3 rechecked frozen files, fenced files and record writes | 6f0a6e14, 711f6b00, 4c89472a |
| A4f-3 | Fit notes 1 and 4 say "a same-handed hitter" (ruling 4). Their right- and left-handed texts became identical, so each is one text now. The wording test also checks that no note names a hand. | 1 and 2 clean in a row; review 1 read every changed note as a coach | d7a08bbe |

The labels, by who set the pick and whose screen:

| | On his screen (and a parent on his account) | On a coach's screen |
|---|---|---|
| His own pick | You said: running | He said: running |
| A coach's pick | Your coach said: split | Coach set: split |

**A parent on a separate account:** the portal has no such account that can open the dashboard. A pitcher record has
exactly one linked account, and a parent of a child signs in on it. A parent's own account (a guardian with consent and
no player link) reads nothing at all (access test, case 6). So "He said" for a parent can't occur, and only "a parent on
his account" is tested.

Review 2 of A4f-2 found one blocker, now fixed. A record tag with no matching bundle tag (the seeded cutter "sinking")
read "This is the tag the engine uses", which is false: the engine has no profile for it. It now reads "In his record:
sinking (words only, not used by the engine). The engine has no tag by this name for this kind of pitch, so it doesn't
use it; while it is in the record, fit notes don't use this pitch's shape."

## 2. Test output (fresh at the A4f-3 close, d7a08bbe)

```
hashes: exit 0 | engine and bundle unchanged
web_tests: exit 0 | ℹ pass 224  ℹ fail 0
tsc: exit 0 | tsc clean                       (there is no lint setup in web/)
build (npm run build): exit 0
guard (python tests_guard_2026.py): exit 0 | 0 failures
engine_test (node app/engine_v14_test.js): exit 0 | ALL TESTS PASSED
interact (web/tests/perceived_interact.mjs): 90 passed, 0 failed
screens (web/tests/a4_screens.mjs): 69 passed, 0 failed
access (web/tests/perceived_access_e2e.mjs, straight after the screens test): 88 passed, 0 failed
hashes_end: exit 0 | engine and bundle unchanged
engine/bundle diff vs feat/analytics-a3: 0 lines
```
The same set ran fresh at each step's close (A4f-1 at 2b11d953, A4f-2 at 4c89472a), with the same counts.

New tests:
- Interaction section 6 checks each wording case at laptop and phone size: his pick and a coach's, on his screen and on a coach's, as chips and as muted lines, on the sheets and the arm slot line, plus a parent on his account. It also checks the developing tag.
- `web/lib/record_shape.test.ts` covers the six cases: record only, perceived only, both agree, both differ (notes follow the record), none, and a record tag with no card. It also checks the fit notes on top of them, and that the new file makes no database call.
- The screens test checks the six cases on screen for "A4 Record (TEST DATA)".
- `web/tests/a4f_screens.mjs` (the screenshots for you) passed 18/18.

One thing to know: in A4f-1, one access run straight after the screens test showed 86 passed, 2 failed. I kept only
its last lines, so I don't know which two checks failed. It didn't happen again in seven later runs (88/88 each, the
same order included). That test talks only to the database, and A4f-1 changed only page code. The count matches a known
one-time failure of its two Sim Pitcher 40 guards (minor 56). Logged as minor 60; from then on every run's full output
was kept.

**Wording test, failing and passing** (`node v14/analytics/a4/plant_note.mjs`):
```
as expected  nothing planted                    exit 0; ℹ pass 6; ℹ fail 0
as expected  a banned word ("will")             exit 1   found: 'uses "will"'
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
as expected  a named hand in note 1 (A4f)       exit 1; ℹ pass 4; ℹ fail 2
as expected  a named hand in note 4 (A4f)       exit 1; ℹ pass 3; ℹ fail 3
RESULT: the wording test fails on every planted note and passes with nothing planted; the note file restored byte for byte
```

**Import fence, failing and passing** (`node v14/analytics/a4/plant_fence.mjs`, run at the tip):
```
as expected  nothing planted                                                       exit 0; ℹ pass 7; ℹ fail 0
as expected  direct: web/lib/public_recap.ts imports the shape cards               exit 1; ℹ fail 1
as expected  through a third file: public_recap.ts -> zz_plant_third -> shape_cards exit 1; ℹ fail 1
as expected  direct: web/lib/report_pdf.ts imports the perceived-shape read        exit 1; ℹ fail 1
as expected  through a third file: report_pdf.ts -> zz_plant_third -> perceived    exit 1; ℹ fail 1
as expected  direct: web/lib/public_recap.ts imports the fit notes                 exit 1; ℹ fail 1
as expected  through a third file: public_recap.ts -> zz_plant_third -> fit_notes  exit 1; ℹ fail 1
as expected  direct: web/lib/report_pdf.ts imports the record shape read (A4f)     exit 1; ℹ fail 1
as expected  through a third file: report_pdf.ts -> zz_plant_third -> record_shape exit 1; ℹ fail 1
as expected  through a third file: report_pdf.ts -> zz_plant_third -> _dash/perceived_view    exit 1; ℹ fail 1
as expected  through a third file: public_recap.ts -> zz_plant_third -> _dash/perceived_actions exit 1; ℹ fail 1
as expected  through a third file: report_pdf.ts -> zz_plant_third -> _dash/fit_view          exit 1; ℹ fail 1
RESULT: the test fails on every plant (11) and passes with nothing planted; every file restored byte for byte
```

## 3. Proof that nothing writes the pitcher record

This is a grep of every line A4f added to app code (web/app and web/lib, not tests, new files included), looking for
the pitcher record or any database call:
```
$ git diff a50be45b HEAD -- web/app web/lib ':!web/lib/*.test.ts' | grep '^+' | grep -v '^+++' \
    | grep -nEi "pitchers|\.from\(|\.rpc\(|\.insert\(|\.update\(|\.upsert\(|\.delete\(|pc_push|fetch\("
76:+// Analytics A4f (Drew's eighth set, ruling 3): the pitch's own shape tag in the pitcher record (public.pitchers.doc,
```
The only hit is a comment: A4f's app code makes no database call at all. The record is read from what the page already
loads, through `v11Pitch`. Three more checks back this up:
- `record_shape.test.ts` fails if `record_shape.ts` ever contains a database call, a write or the word "pitchers".
- The access test's section 11 confirms "across every save, clear and refusal in 10 and 11, each pitcher record is byte
  for byte as before" (88/88).
- `supabase/` is unchanged, so there is no migration.

The only A4f code that writes `public.pitchers` is the TEST DATA seed (`seed_a4.mjs`), which adds "A4 Record (TEST
DATA)" on the local database and removes it with `--undo`.

## 4. Public recap, before and after

`node web/tests/dash_recap_diff.mjs`, fresh at each step's close:
```
recap built with web/lib from feat/analytics-a0: 142208 bytes, sha256 ab057b04faceb33acdbfc84e96b7fd4191937e517ef1fef06cdacc89896392b0
recap built with the working tree:        142208 bytes, sha256 ab057b04faceb33acdbfc84e96b7fd4191937e517ef1fef06cdacc89896392b0
database output of the link before the dashboard reads: sha256 32649e7c036681daa7f668b335ae7c27ba5b1b6c5625667a1cc7d9ef130788d5
database output of the link after the dashboard reads:  sha256 32649e7c036681daa7f668b335ae7c27ba5b1b6c5625667a1cc7d9ef130788d5
database output of the link after everything was cleared: sha256 32649e7c036681daa7f668b335ae7c27ba5b1b6c5625667a1cc7d9ef130788d5
RESULT: public recap unchanged
```

## 5. Every changed fit note, word for word

Only notes 1 and 4 changed. Each is now one text for both hands.

1. **Running fastball and sweeper**: "A running fastball and a sweeper break in opposite directions: the fastball tends
   to run in on a same-handed hitter and the sweeper tends to sweep away from him. Out of the same look, the pair could
   give a hitter very different paths to cover. General baseball rule of thumb, not from your data."
4. **Low three-quarters and a slider**: "A low three-quarters arm slot often suits a slider: the lower release tends to
   help a slider break across the zone, away from a same-handed hitter. General baseball rule of thumb, not from your
   data."

Notes 2 and 3 are byte for byte as in A4. What changed is *when* notes show: the shapes they read now come from the
record first (ruling 3), and the card's subtitle now reads "Built from his pitches, the shape tags in his record (or,
where it has none, the words picked for them) and his arm slot."

## 6. Decided by the loop (flagged)

The full list is in `v14/loop/SUMMARY.md` under "A4f: decided by the loop". The ones most worth your eye:
- **Parent:** see section 1. The portal has one account per pitcher, so a parent on it sees "You said".
- **No "(set by …)" anywhere**, the arm slot lines included, since who set it is now in the label.
- **"The chip says developing":** a developing-only pitch counts as measured, so it has no chip. "Developing" is a
  small dotted tag beside the pitch, on the line under the map and on its In his words row. The pitch sheet keeps its
  existing sentence.
- **"In his record"** shows the card's word ("riding" for the tag "rides"), as A4 does, and reads "In your record" on
  his own screen.
- **The sheet's sentences:** "The pick and the record agree." / "The pick and the record differ; fit notes follow the
  record, which is what the engine uses." (the fit-notes clause only where a fit card can show) / "This is the tag the
  engine uses." (record only).
- **A blank record tag counts as nothing in the record**, so notes use the pick. A record tag with no card counts as
  the record's tag: the pick is not used, and it matches no note.
- **A record tag alone doesn't give him the pitch.** A pitch counts for a note only when a card was picked for it or
  it was logged, as your earlier rule says. Otherwise a default tag on a pitch he has never thrown could raise a note.
- **The sheet's side-in-words line** ("away from a left-handed hitter") still names the hand: ruling 4 covers the fit
  notes only.

## 7. Open questions, in order of what they block

1. **Default tags will usually decide the fit notes** (blocks fit notes reflecting what he says). The iPad and the
   portal's arsenal editor give every new pitch a tag from its type: Four-seam "rides", Slider "tight", Changeup "fade",
   Sinker "run", and so on. So most records carry a tag nobody chose, and under ruling 3 that tag wins over a pick. In
   the test data, Sim Pitcher 14's coach-set "running" fastball no longer gives the running-fastball note, because his
   record says "rides". The record can't tell a default from a chosen tag. Keep it as ruled, or should a tag equal to
   its type's default count as "nothing in the record"?
2. **An unknown tag in a record the iPad has already migrated** (blocks nothing in A4f; older than A4f). The sheet says
   the engine "doesn't use it". That is true for a record the iPad hasn't migrated yet, because migration blanks the
   tag. For a record already marked migrated, the engine's input check stops the call ("unknown shape"). It is rare, as
   the iPad editor offers only known tags. Should the sentence say less, or is it worth a look on the app side?
3. **Wording** (blocks nothing):
   - The headings still say "In his words" / "How it moves, in his words" above a coach's pick.
   - The clear button says "Clear his pick" / "Clear your pick" beside "Coach set" / "Your coach said".
   - On the In his words rows, "In his record" follows on the same line after " · " rather than on a line of its own.
   - The sheet's side line names the hand while the fit notes say "same-handed".

Wording slips and small items are in `v14/loop/OPEN_MINORS.md`, 59-63.

## 8. Screenshots and Lighthouse

The screenshots went to you separately; none are committed. Each comes at laptop (1366) and iPhone (390) size:
- chips on his own screen and on a coach's;
- his pick's sheet and a coach's pick's sheet, on each screen;
- a developing-only pitch (the line under the map, and its row);
- the record and the pick both shown in the fastball's sheet;
- fit notes 1 and 4.

Lighthouse, mobile, median of 3. The command was `node web/tests/dash_lighthouse.js --runs 3 --pages
dashboard-full,a4-shape-sheet,a4-shape-only`, with the A4 TEST DATA laid for the run and removed after:

| Page | Performance (runs; median) | Accessibility | Layout shift |
|---|---|---|---|
| dashboard-full | 86, 88, 86; **86** | 100 | 0.000 |
| a4-shape-sheet | 87, 86, 86; **86** | 100 | 0.000 |
| a4-shape-only | 90, 88, 89; **89** | 100 | 0.000 |

All three are within the portal's budget: performance 85 or more, accessibility 100, layout shift under 0.05.

**Not run, with the reason:**
- The other ten Lighthouse pages: the step asked for these three.
- A player's own view of "In your record" on screen: no player account is linked to the seeded record pitcher. The
  wording follows the same his/your switch as every other A4 line.

Stopped here, as asked: A5 not started, nothing merged or pushed.
