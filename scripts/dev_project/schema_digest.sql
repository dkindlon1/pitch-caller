-- The same items, as a count and an md5 per kind: what was compared on the dev project (Dec 12, 2026).
with ext as (select objid from pg_depend where deptype = 'e'),
items as (select k || ' ' || v as item from (
 select 'col' k, table_schema||'.'||table_name||'.'||column_name||':'||data_type||':'||is_nullable||':'||coalesce(column_default,'')||':'||coalesce(generation_expression,'') v
   from information_schema.columns where table_schema in ('public','private')
 union all select 'fn', n.nspname||'.'||p.proname||'('||pg_get_function_identity_arguments(p.oid)||') '||md5(pg_get_functiondef(p.oid))
   from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('public','private') and p.oid not in (select objid from ext)
 union all select 'pol', schemaname||'.'||tablename||'.'||policyname||' '||md5(coalesce(qual,'')||'|'||coalesce(with_check,'')||'|'||cmd||'|'||array_to_string(roles,','))
   from pg_policies where schemaname in ('public','private')
 union all select 'con', n.nspname||'.'||c.relname||'.'||k.conname||' '||md5(pg_get_constraintdef(k.oid))
   from pg_constraint k join pg_class c on c.oid=k.conrelid join pg_namespace n on n.oid=c.relnamespace where n.nspname in ('public','private')
 union all select 'idx', schemaname||'.'||indexname||' '||md5(indexdef) from pg_indexes where schemaname in ('public','private')
 union all select 'trg', n.nspname||'.'||c.relname||'.'||t.tgname||' '||md5(pg_get_triggerdef(t.oid))
   from pg_trigger t join pg_class c on c.oid=t.tgrelid join pg_namespace n on n.oid=c.relnamespace where not t.tgisinternal and n.nspname in ('public','private')
 union all select 'rls', n.nspname||'.'||c.relname||' '||c.relrowsecurity from pg_class c join pg_namespace n on n.oid=c.relnamespace where c.relkind='r' and n.nspname in ('public','private')
 union all select 'tgrant', table_schema||'.'||table_name||' '||grantee||' '||privilege_type from information_schema.role_table_grants
   where table_schema in ('public','private') and grantee in ('anon','authenticated','service_role','public','PUBLIC')
 union all select 'fgrant', n.nspname||'.'||p.proname||'('||pg_get_function_identity_arguments(p.oid)||') '||coalesce(a.grantee::regrole::text,'PUBLIC')
   from pg_proc p join pg_namespace n on n.oid=p.pronamespace cross join lateral aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
   where n.nspname in ('public','private') and p.oid not in (select objid from ext) and a.privilege_type='EXECUTE'
     and (a.grantee = 0 or a.grantee::regrole::text in ('anon','authenticated','service_role'))
) s)
select split_part(item,' ',1) k, count(*) n, md5(string_agg(item, E'\n' order by item collate "C")) h from items group by 1 order by 1
