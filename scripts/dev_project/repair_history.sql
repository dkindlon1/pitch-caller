-- DBFIX (Drew's go, Dec 12 2026): set the dev project's (pitch-caller, fpoiqnswdmyprbyhgukq; never pitchiq-prod)
-- migration history to the repo's version numbers, so `supabase db push` works on dev. History only: no schema change.
-- Each row keeps its name and statements; only its version changes, matched by name. The early prototype row
-- (initial_pitch_caller_schema, no repo file) is removed: the same as `supabase migration repair --status reverted`.
-- One transaction: if anything doesn't come out exactly as expected, it raises and nothing changes.
do $$
declare n int;
begin
  if (select count(*) from supabase_migrations.schema_migrations) <> 22 then raise exception 'expected 22 rows'; end if;
  delete from supabase_migrations.schema_migrations where version = '20261104142520' and name = 'initial_pitch_caller_schema';
  get diagnostics n = row_count; if n <> 1 then raise exception 'prototype row not found'; end if;
  update supabase_migrations.schema_migrations m set version = r.v
  from (values ('pitch_caller','20261103000000'), ('waitlist','20261105180000'), ('pitchiq_teams','20261106000000'),
    ('portal','20261107000000'), ('billing','20261108000000'), ('players_admin','20261109000000'),
    ('uploads','20261110000000'), ('lapse','20261111000000'), ('terms','20261112000000'),
    ('v08_inputs','20261112120000'), ('retention','20261113000000'), ('game_plans','20261114000000'),
    ('v11_kinds','20261115000000'), ('build1_logging','20261118000000'), ('reports','20261118010000'),
    ('report_backfill','20261118020000'), ('opponent_db','20261119000000'), ('owner_opponents','20261119003000'),
    ('outcome_tracking','20261119010000'), ('watch_security','20261119020000'), ('v14_app','20261211000000')) r(nm, v)
  where m.name = r.nm;
  get diagnostics n = row_count; if n <> 21 then raise exception 'renamed % rows, expected 21', n; end if;
  if exists (select 1 from supabase_migrations.schema_migrations where version like '202612120%' or version like '20261104%')
    then raise exception 'old versions left'; end if;
end $$;
