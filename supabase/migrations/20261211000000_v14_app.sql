-- V1.4 app hookup, job H2 (docs/PLAN_v14_app_hookup_2026-12-11.md). Applied to the LOCAL Supabase (Docker) only; never
-- to pitchiq-prod.
--
-- 1. The game log. Every V1.4 pitch event's doc carries source ("engine" | "manual"), aim ({intent, spot}), shaken_off,
--    inning, seed, result14 (the engine's result code) and v14 ({engine, bundle_hash}). Docs sync through pc_push / pc_pull
--    unchanged; these three columns only make them queryable. Lock-free, as 20261118000000_build1_logging.sql: plain
--    nullable columns (a catalog change, no rewrite), filled by a trigger for every event written from now on; older
--    events keep null ("written before V1.4").
-- 2. Grade history. The two new per-pitch grades (strike_grade, confidence_grade; 1-10) are logged like stuff and
--    command: every person's change lands in grade_history, so coaches see and can revert a player's edits.
alter table public.events add column if not exists v14_source text;
alter table public.events add column if not exists v14_seed bigint;
alter table public.events add column if not exists v14_bundle text;

create or replace function private.pc_events_v14_cols() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.v14_source := case when new.doc ->> 'source' in ('engine', 'manual') then new.doc ->> 'source' end;
  new.v14_seed := case when jsonb_typeof(new.doc -> 'seed') = 'number' and (new.doc ->> 'seed') ~ '^[0-9]{1,10}$'
                       and (new.doc ->> 'seed')::bigint <= 4294967295 then (new.doc ->> 'seed')::bigint end;
  new.v14_bundle := case when jsonb_typeof(new.doc -> 'v14') = 'object' then left(new.doc -> 'v14' ->> 'bundle_hash', 64) end;
  return new;
end $$;
revoke all on function private.pc_events_v14_cols() from public, anon;

drop trigger if exists pc_events_v14_cols on public.events;
create trigger pc_events_v14_cols before insert or update of doc on public.events
  for each row execute function private.pc_events_v14_cols();

-- grade history: the field list grows; the trigger function is the same apart from the field list
alter table public.grade_history drop constraint if exists grade_history_field_check;
-- not valid, then validate (the file runs in one transaction, so the table is locked until it commits: grade_history is small)
alter table public.grade_history add constraint grade_history_field_check
  check (field in ('grade', 'command', 'strike_grade', 'confidence_grade')) not valid;
alter table public.grade_history validate constraint grade_history_field_check;

create or replace function private.pc_log_grades() returns trigger
language plpgsql security definer set search_path = '' as $$
declare np jsonb; op jsonb; f text; who uuid := auth.uid(); r text;
begin
  -- only people's changes: a deletion, a minor's record stripped or a purge isn't a grade edit
  if who is null or jsonb_typeof(new.doc -> 'pitches') <> 'array' or jsonb_typeof(old.doc -> 'pitches') <> 'array'
     or new.doc -> 'pitches' = old.doc -> 'pitches' then
    return null;
  end if;
  r := case when exists (select 1 from public.members m where m.program_id = new.program_id and m.user_id = who)
            then (select m.role from public.members m where m.program_id = new.program_id and m.user_id = who)
            when exists (select 1 from public.programs t join public.organizations o on o.id = t.org_id where t.id = new.program_id and o.owner_id = who)
            then 'owner' end;
  for np in select * from jsonb_array_elements(new.doc -> 'pitches') loop
    if jsonb_typeof(np -> 'id') <> 'string' then continue; end if;
    select x into op from jsonb_array_elements(old.doc -> 'pitches') x where x ->> 'id' = np ->> 'id' limit 1;
    if op is null then continue; end if;      -- a new pitch: its starting grades aren't an edit
    foreach f in array array['grade', 'command', 'strike_grade', 'confidence_grade'] loop
      if private.pc_num(op -> f) is distinct from private.pc_num(np -> f) then
        insert into public.grade_history (program_id, pitcher_id, pitch_id, pitch_name, field, old_value, new_value, changed_by, by_role)
        values (new.program_id, new.id, np ->> 'id', left(coalesce(np ->> 'name', op ->> 'name'), 80), f, private.pc_num(op -> f), private.pc_num(np -> f), who, r);
      end if;
    end loop;
  end loop;
  return null;
end $$;
