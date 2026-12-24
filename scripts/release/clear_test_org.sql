-- Removes the one test organization in a database, with everything under it, and keeps every account and admin access.
-- Run by clear_test_org.sh, or with psql. Without the confirm word it only counts:
--   psql "$DB_URL" -v org='The Organization Name' < scripts/release/clear_test_org.sql
--   psql "$DB_URL" -v org='The Organization Name' -v confirm=CLEAR < scripts/release/clear_test_org.sql
-- It refuses, and changes nothing, if any other organization exists, if the name isn't exactly this one's, if its owner isn't
-- a PitchIQ admin, or if it still has export files in storage. All or nothing: one transaction, checked before it's kept.
-- Kept on purpose: accounts, what they agreed to, admin access and the admin log, and the waitlist.
-- Not in the database: Stripe. Cancel the organization's subscription there. Tested by clear_test_org_test.sh.
\set ON_ERROR_STOP on
\set QUIET on
\if :{?org} \else \set org '' \endif
\if :{?confirm} \else \set confirm '' \endif
begin;
set local lock_timeout = '10s';
select set_config('clear.org', :'org', true), set_config('clear.confirm', :'confirm', true) \g (format=unaligned tuples_only=on) /dev/null

-- every table that points at an organization or a team, found in the database itself so a newer table can't be missed
create function pg_temp.counts() returns table (what text, n bigint) language plpgsql as $$
declare r record; k bigint;
begin
  for r in select c.oid::regclass::text t, c.relname, s.nspname from pg_class c join pg_namespace s on s.oid = c.relnamespace
           where s.nspname in ('public', 'private') and c.relkind = 'r' and c.relname <> 'admin_audit'
             and (c.relname in ('organizations', 'programs') or exists (select 1 from pg_attribute a where a.attrelid = c.oid and a.attname in ('org_id', 'program_id') and not a.attisdropped))
           order by s.nspname desc, c.relname loop
    execute format('select count(*) from %I.%I', r.nspname, r.relname) into k;
    what := r.nspname || '.' || r.relname; n := k; return next;
  end loop;
end $$;
create temp table before_ on commit drop as select * from pg_temp.counts();
create temp table kept_ on commit drop as select (select count(*) from auth.users) users, (select count(*) from public.platform_admins) admins;

do $$
declare n int; o record; files bigint := 0;
begin
  lock table public.organizations in share row exclusive mode;   -- nobody signs up between the check and the end
  select count(*) into n from public.organizations;
  if n = 0 then return; end if;
  if n > 1 then raise exception 'REFUSED: there are % organizations, so at least one isn''t the test one. Nothing was changed.', n; end if;
  select g.id, g.name, g.owner_id into o from public.organizations g;
  if current_setting('clear.org') = '' then raise exception 'REFUSED: say which organization: -v org=''its exact name''. Nothing was changed.'; end if;
  if o.name <> current_setting('clear.org') then raise exception 'REFUSED: the only organization here has another name. Nothing was changed.'; end if;
  if not exists (select 1 from public.platform_admins a where a.user_id = o.owner_id) then raise exception 'REFUSED: its owner isn''t a PitchIQ admin, so it isn''t your test organization. Nothing was changed.'; end if;
  if current_setting('clear.confirm') = '' then return; end if;
  if current_setting('clear.confirm') <> 'CLEAR' then raise exception 'REFUSED: the confirm word is CLEAR. Nothing was changed.'; end if;
  if to_regclass('storage.objects') is not null then
    execute 'select count(*) from storage.objects where bucket_id = ''exports''' into files;
    if files > 0 then raise exception 'REFUSED: % export file(s) are still in storage. In Supabase: Storage, exports, delete everything in it. Then run this again. Nothing was changed.', files; end if;
  end if;
  -- the only organization is the test one, so every row in these three logs is from testing (some name a team already gone)
  delete from private.stripe_events; delete from public.deletion_log;
  if to_regclass('private.alerts') is not null then execute 'delete from private.alerts where problem like ''%:%'''; end if;
  delete from public.exports where org_id = o.id;
  delete from public.programs where org_id = o.id;
  delete from public.organizations where id = o.id;
  select count(*) into n from pg_temp.counts() c where c.n > 0;
  if n > 0 then raise exception 'REFUSED: % table(s) would still have rows: %. Nothing was changed.', n, (select string_agg(c.what || ' ' || c.n, ', ') from pg_temp.counts() c where c.n > 0); end if;
  if (select (k.users, k.admins) is distinct from ((select count(*) from auth.users), (select count(*) from public.platform_admins)) from kept_ k) then raise exception 'REFUSED: an account or an admin would be lost. Nothing was changed.'; end if;
end $$;

\pset footer off
\echo
select b.what as "table", b.n as before, a.n as after from before_ b join pg_temp.counts() a using (what) where b.n > 0 or a.n > 0
union all select 'accounts (kept)', k.users, (select count(*) from auth.users) from kept_ k
union all select 'admins (kept)', k.admins, (select count(*) from public.platform_admins) from kept_ k;
select (select coalesce(max(n), 0) from before_ where what = 'public.organizations') = 0 as was_empty,
       (select count(*) from public.organizations) = 0 as is_empty,
       (select count(*) from auth.users u where not exists (select 1 from public.platform_admins p where p.user_id = u.id)) as others \gset
commit;
\if :was_empty
  \echo 'EMPTY: there is no organization in this database. Nothing was changed.'
\elif :is_empty
  \echo 'CLEARED: the organization and everything under it is gone.'
\else
  \echo 'COUNTED ONLY: nothing was changed. To remove it, run this again with the word CLEAR'
\endif
\echo 'Accounts that are not admins:' :others '(kept: remove test ones yourself in Supabase, Authentication, Users)'
