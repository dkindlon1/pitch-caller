-- TEST/CHECK ONLY (pre-launch fixes F1, Dec 20, 2026). Lists every privilege that the roles anon, authenticated and
-- PUBLIC hold on each object the three analytics migrations create: the four tables, every sequence they own, the
-- programs.projected_players column and any column-level grant on the four tables' columns, and the 14 functions (13 until the eleventh set added private.pc_pitch_version_ok). A missing ACL counts as the default ACL (acldefault), so a
-- function's implicit PUBLIC execute shows. Read-only; run on the LOCAL database:
--   docker exec -i supabase_db_pitch-caller psql -U postgres -At -F ' | ' < v14/analytics/merge/f1_grants.sql
with tabs(oid) as (
  select c.oid from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relname in ('pitch_versions', 'projections', 'perceived_shapes', 'perceived_slots')
), seqs(oid) as (
  -- every sequence owned by (identity or serial) one of the four tables
  select d.objid from pg_depend d join pg_class s on s.oid = d.objid and s.relkind = 'S'
  where d.refobjid in (select oid from tabs) and d.deptype in ('a', 'i')
), funcs(oid) as (
  select p.oid from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where (n.nspname, p.proname) in (
    ('public', 'pc_pitch_version_mark'), ('public', 'pc_pitch_version_dismiss'), ('public', 'pc_pitch_version_unmark'),
    ('private', 'pc_drop_pitch_versions'), ('private', 'pc_pitch_version_ok'),
    ('private', 'pc_projection_ok'), ('public', 'pc_set_projected_players'), ('private', 'pc_drop_projections'),
    ('private', 'pc_shape_cards'), ('public', 'pc_perceived_shape_set'), ('public', 'pc_perceived_shape_clear'),
    ('public', 'pc_perceived_slot_set'), ('public', 'pc_perceived_slot_clear'), ('private', 'pc_drop_perceived'))
), acl as (
  select case c.relkind when 'S' then 'sequence' else 'table' end as kind, c.oid::regclass::text as obj,
         (aclexplode(coalesce(c.relacl, acldefault((case c.relkind when 'S' then 's' else 'r' end)::"char", c.relowner)))).*
  from pg_class c where c.oid in (select oid from tabs union all select oid from seqs)
  union all
  select 'function', p.oid::regprocedure::text, (aclexplode(coalesce(p.proacl, acldefault('f'::"char", p.proowner)))).*
  from pg_proc p where p.oid in (select oid from funcs)
  union all
  select 'column', a.attrelid::regclass::text || '.' || a.attname, (aclexplode(a.attacl)).*
  from pg_attribute a where a.attacl is not null and a.attnum > 0 and not a.attisdropped
    and (a.attrelid in (select oid from tabs) or (a.attrelid = 'public.programs'::regclass and a.attname = 'projected_players'))
)
select kind, obj, case when grantee = 0 then 'PUBLIC' else grantee::regrole::text end as role, privilege_type,
       case when is_grantable then 'with grant option' else '' end as grantable
from acl
where grantee = 0 or grantee::regrole::text in ('anon', 'authenticated')
union all
-- a count line per kind, so an empty result can't pass for a broken query
select 'count', kind, (select count(*) from acl a2 where a2.kind = a1.kind)::text || ' privilege rows for any role', '', ''
from (select distinct kind from acl) a1
union all
-- columns usually carry no ACL of their own (they follow the table's), so say how many columns were looked at
select 'count', 'column', (select count(*) from acl where kind = 'column')::text || ' column-level privilege rows over '
  || (select count(*) from pg_attribute a where a.attnum > 0 and not a.attisdropped and (a.attrelid in (select oid from tabs)
      or (a.attrelid = 'public.programs'::regclass and a.attname = 'projected_players')))::text || ' columns', '', ''
order by 1, 2, 3, 4;
