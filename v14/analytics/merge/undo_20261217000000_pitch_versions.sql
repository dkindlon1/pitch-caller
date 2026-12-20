-- UNDO for supabase/migrations/20261217000000_pitch_versions.sql (analytics A2, amended in A3a). Merge-readiness pass,
-- Dec 19, 2026. NOT a migration (outside supabase/migrations). Tested only on a throwaway local copy (database m1_copy). Re-tested in the pre-launch fixes (F1, Dec 20) on database f1_copy, as postgres.
-- Deletes every pitch-version mark and every "not a change" for good: export public.pitch_versions first if wanted.
begin;
drop trigger if exists pc_pitch_versions_gone on public.purged;
drop trigger if exists pc_pitch_versions_held on public.minors;
drop trigger if exists pc_pitch_versions_consent_gone on public.guardian_consents;
drop function if exists private.pc_drop_pitch_versions();
drop function if exists public.pc_pitch_version_mark(uuid, text, text, date, text, text);
drop function if exists public.pc_pitch_version_dismiss(uuid, text, text, date);
drop function if exists public.pc_pitch_version_unmark(bigint);
drop table if exists public.pitch_versions;
drop function if exists private.pc_pitch_version_ok(uuid, text);   -- eleventh set, ruling 0 (after the table: its read rule uses it)
delete from supabase_migrations.schema_migrations where version = '20261217000000';
commit;
