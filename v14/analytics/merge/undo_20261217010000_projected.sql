-- UNDO for supabase/migrations/20261217010000_projected.sql (analytics A3c). Merge-readiness pass, Dec 19, 2026.
-- NOT a migration (outside supabase/migrations). Tested only on a throwaway local copy (database m1_copy). Re-tested in the pre-launch fixes (F1, Dec 20) on database f1_copy, as postgres.
-- Needs the perceived_shape undo first: that migration's policies call private.pc_projection_ok.
-- Loses the projection cache (rebuilt by the job if the migration comes back) and every team's "players see
-- Projected" switch (programs.projected_players); write the switch down first if any team turned it on.
begin;
drop trigger if exists pc_projections_gone on public.purged;
drop trigger if exists pc_projections_held on public.minors;
drop trigger if exists pc_projections_consent_gone on public.guardian_consents;
drop function if exists private.pc_drop_projections();
drop function if exists public.pc_set_projected_players(uuid, boolean);
drop table if exists public.projections;
drop function if exists private.pc_projection_ok(uuid, text);
alter table public.programs drop column if exists projected_players;
delete from supabase_migrations.schema_migrations where version = '20261217010000';
commit;
