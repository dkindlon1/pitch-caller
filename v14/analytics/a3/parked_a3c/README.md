# Parked A3c drafts (not run, not reviewed, not applied)

Written while A3b's verification ran. A3b then failed its pass rules (out/a3b_verify_summary.txt), so A3 stopped before
A3c started. Nothing here has been applied, tested or reviewed. Kept out of supabase/migrations and web/lib so that no
database reset or build picks them up.

- 20261217010000_projected.sql: the team switch (programs.projected_players, off by default), the projections cache
  table (HS/travel only; coaches always; the pitcher and his parent only when the switch is on) and purge triggers.
- projected_input.ts: logged events -> projection rows (PitchIQ-called pitches only).
- projected_job.ts: cache key (bundle hash + data version) and the skip / write / keep-last-good decision.
- projected_store.ts: the background job, outside report_jobs.ts (which is one of A0's 36 fenced files).
