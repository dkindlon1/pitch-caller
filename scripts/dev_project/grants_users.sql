-- The grants signed-in (authenticated) and signed-out (anon, PUBLIC) users have in public and private, as a count and
-- one md5: the same on the dev project and on a local build (Dec 12, 2026: 133, 9f041d6cb09bc6f6e092d88909585d2f). Only
-- the server key's (service_role) grants differ, from Supabase's defaults.
with ext as (select objid from pg_depend where deptype = 'e'),
items as (
 select 'tgrant '||table_schema||'.'||table_name||' '||grantee||' '||privilege_type item from information_schema.role_table_grants
   where table_schema in ('public','private') and grantee in ('anon','authenticated','PUBLIC')
 union all select 'fgrant '||n.nspname||'.'||p.proname||'('||pg_get_function_identity_arguments(p.oid)||') '||coalesce(a.grantee::regrole::text,'PUBLIC')
   from pg_proc p join pg_namespace n on n.oid=p.pronamespace cross join lateral aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
   where n.nspname in ('public','private') and p.oid not in (select objid from ext) and a.privilege_type='EXECUTE'
     and (a.grantee = 0 or a.grantee::regrole::text in ('anon','authenticated')))
select count(*), md5(string_agg(item, E'\n' order by item collate "C")) from items
