# Demo world: how to log in

Local only. Everything runs on this PC: the local Docker Supabase and the built site. Nothing is pushed, no dev or
production project is touched, and mail is off.

## Address

**http://localhost:3240/login**

## Password

Every seed account uses the same password. It is in this file (git-ignored, never committed):

`C:\dev\pc-v14\v14\seed\.local\seed_pass`

## Emails

| Team (level) | Coach | Player |
|---|---|---|
| Lakeview Varsity (HS) | `drewkindlon@gmail.com` (head), `seed-lv-pitch@example.test` (pitching) | `seed-player-lv@example.test` (Caleb Romero) |
| Pinecrest Varsity (HS) | `seed-pc-head@example.test` (head) | `seed-player-pc@example.test` (Kurt Mendez) |
| Rivers 14U (travel) | `seed-rv-coach@example.test` (pitching coach here) | `seed-parent-r14-07@example.test` (parent, signs in as Theo Lang, under 13) |
| Rivers 16U (travel) | `seed-rv-coach@example.test` (head) | `seed-player-r16@example.test` (Gavin Park) |
| Northfield Baseball (college D3) | `seed-nf-head@example.test` (head), `seed-nf-pitch@example.test` (pitching), `seed-nf-caller@example.test` (caller), `seed-nf-viewer@example.test` (viewer) | `seed-player-nf@example.test` (Adam Kerr) |
| Summit Baseball (college D1) | `seed-su-head@example.test` (head), `seed-su-pitch@example.test` (pitching) | `seed-player-su@example.test` (Aaron Tate) |

- The Lakeview head coach was `seed-lv-head@example.test`. Its email is now `drewkindlon@gmail.com`, on the same account
  (same user id, team, games and permissions). `build.js` and `add_logins.js` still use the old email, so a rebuild
  brings back `seed-lv-head@example.test` (with the password in `seed_pass`).
- Each head coach owns their organization. `seed-rv-coach` is on both Rivers teams.
- Projected is on for Lakeview, Rivers 14U and Rivers 16U, so those players see their own Projected card.
- The five `seed-player-*` logins were added after build B by `v14/seed/add_logins.js`. They use the coach's invite
  and the player's accept, the same way build.js adds people. Each is linked to the pitcher with the most pitches on
  that team.
- There is no platform admin login.
- Coach pages: Home, Game Day (game history and reports), Roster, then a pitcher's Dashboard, Stats and Recap.
  Player pages: Dashboard, Arsenal, Stats, Recap, Learned, and an outing from Home.

## Start everything again after a restart

From `C:\dev\pc-v14` in Git Bash:

1. Start Docker Desktop. Wait until it says it is running.
2. `npx -y supabase@2.122.1 start`. This brings the local database back with its data, because the data lives in
   Docker volumes.
3. `node v14/seed/serve.js`. Leave that window open. The site is up when it prints `site up: http://localhost:3240`.
   Ctrl+C stops it. To run the daily background jobs once too (reports, which also start projections, plus the
   retention sweep, which only reports), use `node v14/seed/serve.js --jobs`.

## If the database was reset

**Careful:** the database is shared with `C:\dev\pitch-caller`, since both use the Supabase project `pitch-caller`. Any
`supabase db reset`, portal e2e, `scripts/test-app.sh` or `v14/seed/build.js` run from either folder wipes the demo
world.

Saved copies (git-ignored) are in `C:\dev\pc-v14\v14\seed\.local\buildB_full\`:

- `buildB_drew_data.sql`: the rows of build B, the five player logins, Drew's email and the current password. Use this one.
- `buildB_with_logins_data.sql`: the same, from before the email and password change.
- `buildB_data.sql`: the rows of build B only.
- `buildB_pg_dumpall.sql`: a whole-cluster dump of build B, as a last resort.

To restore (not tried yet):

```
npx -y supabase@2.122.1 db reset --local
docker exec -i supabase_db_pitch-caller psql -U supabase_admin -d postgres -v ON_ERROR_STOP=1 < v14/seed/.local/buildB_full/buildB_drew_data.sql
```

Then start the site as in step 3.

If the restore fails, rebuild instead. Run `node v14/seed/build.js --label rebuild` (about 25 minutes), then
`node v14/seed/add_logins.js`. A rebuild is not identical to build B, because game play does not repeat exactly
between builds (see the S2 final report).
