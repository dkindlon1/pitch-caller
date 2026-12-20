# Ledger entry for Drew: main's read rules on uploads, upload_pitches, proposals and grade_history (Dec 20, 2026)

Written for Drew's eleventh set, ruling 0; the export check added for the twelfth set, ruling 8. **Nothing here was changed**: those four tables' rules are main's (and
production's); only pitch_versions (analytics, local only) got the fix. Found while testing pitch versions (pre-launch
fixes F3); reproduced on local TEST DATA only. File and line references are to feat/analytics-a4 (C:/dev/pc-v14);
where main (origin/main, 3b795b94) differs, its own place is given too.

## The gap
The four tables share one read rule (`pc_read`), from main:
- uploads, upload_pitches, proposals: `supabase/migrations/20261110000000_uploads.sql`, lines 87-99 (one loop makes all three);
- grade_history: `supabase/migrations/20261109000000_players_admin.sql`, lines 34-36.

The rule: a signed-in user reads a row if they coach the row's team (`private.pc_coach_teams()`) or are linked to that
pitcher (`private.pc_my_links()`). It **doesn't check** whether the pitcher is held as a minor without consent,
deleted at a parent's request, or soft-deleted. Those cases rely on clean-up triggers deleting the rows when the hold,
deletion or withdrawal happens. So a row that is there **after** that moment is readable by the pitcher's coach (and,
while the links exist, his own account).

perceived_shapes, perceived_slots and projections check it in the rule itself (`private.pc_projection_ok`), and since
the eleventh set so does pitch_versions (`private.pc_pitch_version_ok`, the same body).

## The clean-up that exists
- `private.pc_drop_grade_history()` (body replaced in 20261110000000_uploads.sql:126-137): for a parent's deletion, or
  when the pitcher is an unconsented minor, it deletes his grade_history, uploads and proposals. upload_pitches goes with
  its upload (`on delete cascade`, uploads.sql: upload_pitches.upload_id). It runs from three triggers:
  - `pc_grade_history_gone`: after insert on public.purged (a parent's deletion; players_admin.sql:82)
  - `pc_grade_history_held`: after insert on public.minors (held; players_admin.sql:83)
  - `pc_child_data_consent_gone`: after delete on public.guardian_consents (consent withdrawn; uploads.sql:138)
- `pc_consent_gone` (pitchiq_teams.sql:411-417): after a consent is deleted, re-holds the minor (`pc_hold_minor`: strips
  his record to a placeholder and moves his game pitches under a held id).
- `public.pc_delete_minor` (pitchiq_teams.sql:845-877): writes the purged row (which fires the trigger above), deletes
  his record, his check-ins, sessions, readings and learned rows, his player links, his invites, and the minors and
  consent rows; memberships only where he was the account's only link; his game events, packs and games are kept under a
  stand-in id that leads back to no one.
- **No clean-up runs on a soft delete**: his rows stay. A soft delete is the record sent with `deletedAt`, from a coach's
  iPad or from the website's "remove pitcher" action (removePitcher; its push is web/app/app/t/[team]/actions.ts:96,
  :85 on main). A later sync of a soft-deleted record that changes grades could still log grade_history (point 3 below
  covers what that leaves readable).

## When a row can be there afterwards (the window)
1. **A write that races the hold, deletion or withdrawal.** The writers check, then insert:
   - uploads and upload_pitches come from `public.pc_upload_add` (uploads.sql:145), which checks
     `private.pc_upload_ok` (team active, record present and not soft-deleted, not an unconsented minor), then inserts;
   - proposals come from `public.pc_proposals_set` (uploads.sql:229, replaced by v11_kinds.sql:71; inserts at :100),
     which checks `private.pc_upload_ok` too, then inserts (up to 40 proposals a call);
   - grade_history comes from the trigger `private.pc_log_grades` (trigger pc_grade_history after update of the
     record, players_admin.sql:70; the function at players_admin.sql:44-69 on main, replaced by V1.4's
     20261211000000_v14_app.sql:37-62, which isn't on main) when a person changes a pitch's grades on the pitcher record.
     That happens two ways: a sync through pc_push, and a coach putting a change back, `public.pc_revert_grade`
     (players_admin.sql:86-112 on main, replaced by V1.4's 20261212000000_v14_strike_confirm.sql:62; called by the
     website's revertGrade, web/app/app/t/[team]/actions.ts:117, :106 on main). pc_revert_grade checks the team is active,
     the coach may edit grades or the roster, and the record is there and not soft-deleted (players_admin.sql:92-98); it
     has **no hold or consent check**.

   That is every place a row in these four tables is created (`insert into public.uploads | upload_pitches | proposals
   | grade_history` across supabase/migrations, Dec 20). The other writes there only change rows that exist (a review,
   a decision, superseding, the v11 kind fix). Accepting a proposal changes the record too, but only velo, shape or slot,
   which pc_log_grades doesn't log.

   Under PostgreSQL's default isolation (read committed), the clean-up trigger's delete can't see rows another
   transaction hasn't committed yet. If an upload, a proposals call, a record sync or a put-back passed its check before the hold,
   deletion or withdrawal committed, and commits after the trigger ran, its rows survive. The window is the length of
   one such call (an upload of up to 5,000 pitches, a set of up to 40 proposals, a record sync or one put-back) running at the same
   moment. It's rare, but it isn't zero. For grade_history only that race counts, not a
   later sync or put-back: once a hold has committed, pc_push refuses anything but the placeholder record for him
   (20261119003000_owner_opponents.sql:162), the placeholder has no pitches for a put-back to find, and pc_log_grades
   does nothing when the old record has no pitches; after a deletion there is no record at all.
2. **Anything written outside those functions**, with the service key or a direct database connection. The website
   doesn't write these tables directly (no insert, update or upsert on them in web/app or web/lib; checked Dec 20).
3. **A soft-deleted pitcher**: his rows stay and stay readable by his coach through the API indefinitely. The site's
   pitcher pages don't open a soft-deleted pitcher (`uploadAccess`, web/app/app/_uploads/access.ts:24, and the player's
   list, web/lib/player.ts:31, filter `deletedAt`), **but one count shows them today**: the coach's Roster badge and the
   home page's review count add up every pending proposal on the team (`waitingOn`, web/lib/upload_data.ts:53-64, used
   by web/app/app/t/[team]/layout.tsx:24 and page.tsx:28-29, the same on main), with no deleted-pitcher filter; only the
   home page's "waiting" list keeps to live pitchers (page.tsx:51 and :67). So a removed pitcher's pending proposals, or a row
   that lands after a hold or a deletion, stay in that count, and the coach finds no pitcher to review them on. Read in
   the code, not seen on a screen.

## How to reproduce on test data
Local Supabase only, TEST DATA:
```
node web/tests/dash_seed.js
node v14/analytics/merge/repro_main_read_gap.mjs
```
It makes one TEST DATA pitcher (a copy of Sim Pitcher 53's record, sent through pc_push) and writes one row into each
of the four tables and pitch_versions directly (the way a racing write or server code would leave it). It then reads
them as the seeded head coach, for: A healthy; B held (right after the hold, then with rows landing afterwards); C a
parent's deletion (purged row plus his record removed); D soft-deleted. Everything it made is removed at the end.

Run on Dec 20 (C:/dev/pitch-caller-logs/prelaunch/LEDGER/repro.txt):

| Case | uploads | upload_pitches | proposals | grade_history | pitch_versions (control) |
|---|---|---|---|---|---|
| A healthy: rows / coach reads | 1 / 1 | 1 / 1 | 1 / 1 | 1 / 1 | 1 / 1 |
| B1 held, right after (triggers ran) | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| B2 held, a row lands afterwards | 1 / **1** | 1 / **1** | 1 / **1** | 1 / **1** | 1 / 0 |
| C deleted, a row lands afterwards | 1 / **1** | 1 / **1** | 1 / **1** | 1 / **1** | 1 / 0 |
| D soft-deleted | 1 / **1** | 1 / **1** | 1 / **1** | 1 / **1** | 1 / 0 |

## A coach's team export (twelfth set, ruling 8; checked on TEST DATA, nothing changed)
A lapse's coach file is built from `public.pc_export_rows(team, null)` (supabase/migrations/20261111000000_lapse.sql:89-122,
the same on main; called with the service key from web/lib/exports.ts:86, for coaches at :103). It runs as its owner,
outside every read rule, so the gap above and its possible fix don't reach it. What it leaves out:
- **a held minor**: rows whose `pitcher_id` (the document's top-level `pitcherId`), or record id, is his id or his
  stand-in id (its `hidden` list, lapse.sql:93-94, comes from the minors rows; used for the document tables at :100-101
  and for uploads, upload_pitches and grade_history at :115-120). **Not** filtered: ids inside a document. A game names
  its pitchers in `staffIds` and a pack in `staff[].pitcherId`; those rows have no `pitcher_id`, so they pass. The hold
  (private.pc_hold_minor, pitchiq_teams.sql:383-397) leaves games' `staffIds` as they are and cuts his pack entries down to
  `{pitcherId: <his id>}` (pc_scrub_pack called with his own id, :396), so **a held minor's real id still goes into the
  coach's file inside games and packs** (read in the code, not run: the check below wrote no game, and wrote its pack
  with a top-level `pitcherId`, not the real shape);
- **a deleted record** in the document tables, but only the row's own `deleted_at` (:100): a soft-deleted pitcher's
  record is left out, his events, check-ins, sessions, packs, readings and learned rows are not;
- **proposals**: never exported (no such key).
uploads, upload_pitches and grade_history are filtered by the `hidden` list only, with no deletion check at all.

Checked Dec 20 with `v14/analytics/merge/check_export_soft_held.mjs` (one TEST DATA pitcher, a copy of Sim Pitcher
53's record; one row written straight into each table, as a late or racing write would leave it; everything removed
at the end, checked). Run: C:/dev/pitch-caller-logs/prelaunch/R8/export_check.txt. His rows in the coach's team export:

| Case | pitchers | uploads | upload_pitches | grade_history | events, checkins, sessions, packs, readings, learned | proposals |
|---|---|---|---|---|---|---|
| A healthy (control) | 1 | 1 | 1 | 1 | 1 each | not exported |
| B held, rows land after the hold | 0 | 0 | 0 | 0 | 0 each | not exported |
| C a parent's deletion, rows land afterwards | 0 (record gone) | **1** | **1** | **1** | **1 each** | not exported |
| D soft-deleted (rows from before) | 0 | **1** | **1** | **1** | **1 each** | not exported |

So **yes for a soft-deleted pitcher**: his uploads, upload_pitches, grade history and every document row that names him
go into the coach's file, though his record doesn't (the likeliest real case: no clean-up runs on a soft delete).
**Yes for a parent-deleted pitcher, but only for rows that land after the deletion** (the window above;
pc_delete_minor's own clean-up removes what's there at the time: his grade history, uploads and proposals by the
trigger, his check-ins, sessions, readings and learned rows directly, and his events, packs and games' staffIds move to
a stand-in id that leads back to no one). Case C was simulated (a purged row plus his record removed, as in the
reproduction above), not by calling pc_delete_minor; pc_export_rows doesn't read purged, so that doesn't change the
result. **For a held minor: no for rows that name him at the top level (case B), but yes for his id inside games'
staffIds and packs' staff entries** (from the code, above). Not run: the player's own export (pitcher given). Read in the code only: pc_lapse_plan
(lapse.sql:64-83) gives a player file to every account linked to a pitcher record, with no hold, deletion or
soft-delete filter, and a soft delete leaves the links in place (pc_delete_minor removes them), so a soft-deleted
pitcher's own account would still get his file (his record left out, the rest in, as above). The rows' contents
weren't checked beyond their ids. A fix would be in pc_export_rows itself (a new migration), not in the read rules.

## A possible fix (not built; Drew decides)
Add the same check to each of the four `pc_read` rules: `private.pc_projection_ok(program_id, pitcher_id) and (…the
rule as now…)`. These rules are on main and in production, so it would be **a new migration**, not an edit. It would
need its own tests (a healthy pitcher still readable, the three cases hidden), and a check of every screen that reads
these tables for a soft-deleted pitcher (none should, see point 3). The narrower version (`not exists purged and not
pc_minor_unconsented`) would leave soft-deleted pitchers' rows readable.
