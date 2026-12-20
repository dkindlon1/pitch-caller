-- UNDO for supabase/migrations/20261219000000_perceived_shape.sql (analytics A4). Merge-readiness pass, Dec 19, 2026.
-- NOT a migration: it lives outside supabase/migrations so nothing runs it by itself. Tested only on a throwaway local
-- copy (database m1_copy). Re-tested in the pre-launch fixes (F1, Dec 20) on database f1_copy, as postgres. Run it only after the code that reads these tables is gone (or ready for them to be gone).
-- It deletes every perceived shape and arm slot pick for good: export the two tables first if they hold anything wanted.
-- Undo the three analytics migrations newest first: this one, then projected, then pitch_versions.
begin;
drop trigger if exists pc_perceived_gone on public.purged;
drop trigger if exists pc_perceived_held on public.minors;
drop trigger if exists pc_perceived_consent_gone on public.guardian_consents;
drop function if exists private.pc_drop_perceived();
drop function if exists public.pc_perceived_shape_set(uuid, text, text, text, text);
drop function if exists public.pc_perceived_shape_clear(uuid, text, text);
drop function if exists public.pc_perceived_slot_set(uuid, text, text);
drop function if exists public.pc_perceived_slot_clear(uuid, text);
drop table if exists public.perceived_slots;
drop table if exists public.perceived_shapes;
drop function if exists private.pc_shape_cards();
delete from supabase_migrations.schema_migrations where version = '20261219000000';
commit;
