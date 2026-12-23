-- Go-live fix 4 (Dec 23, 2026): a removed, held or parent-deleted pitcher's rows stay out of the team export and out of
-- reach of the team, whenever the row landed. No data is changed or deleted here.

-- ------------------------------------------------------------------ the team export
-- One record with the ids in "hidden" taken out wherever they appear: a list entry that is the id, or an object about
-- him (id or pitcherId), is dropped; a field holding the id becomes null; a key that is the id goes.
create function private.pc_strip_ids(v jsonb, hidden text[]) returns jsonb
language plpgsql immutable set search_path = '' as $$
begin
  if jsonb_typeof(v) = 'array' then
    return (select coalesce(jsonb_agg(private.pc_strip_ids(e, hidden) order by i), '[]'::jsonb) from jsonb_array_elements(v) with ordinality a(e, i)
            where not coalesce(jsonb_typeof(e) = 'string' and (e #>> '{}') = any (hidden), false)
              and not coalesce(jsonb_typeof(e) = 'object' and (e ->> 'pitcherId' = any (hidden) or e ->> 'id' = any (hidden)), false));
  elsif jsonb_typeof(v) = 'object' then
    return (select coalesce(jsonb_object_agg(k, private.pc_strip_ids(e, hidden)), '{}'::jsonb) from jsonb_each(v) o(k, e) where k <> all (hidden));
  elsif jsonb_typeof(v) = 'string' and (v #>> '{}') = any (hidden) then
    return 'null'::jsonb;
  end if;
  return v;
end $$;
revoke all on function private.pc_strip_ids(jsonb, text[]) from public, anon, authenticated;

-- As in 20261111000000_lapse.sql, except: "hidden" also covers pitchers a coach removed and children a parent deleted
-- (before: only under-13s), and every record that still names a hidden pitcher (a game's staffIds, a pack's staff) goes
-- out with him taken out of it. A player's own file keeps his own rows and loses his hidden teammates' ids the same way.
create or replace function public.pc_export_rows(p uuid, pitcher text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  r jsonb := '{}'::jsonb; t text; got jsonb; whole text;
  hidden text[] := coalesce((select array_agg(x) from (select m.pitcher_id as x from public.minors m where m.program_id = p
                             union select m.held_id from public.minors m where m.program_id = p
                             union select z.pitcher_id from public.purged z where z.program_id = p
                             union select d.id from public.pitchers d where d.program_id = p and d.deleted_at is not null) s
                             where x is not null and x is distinct from pitcher), '{}');
begin
  if not exists (select 1 from public.programs where id = p) then raise exception 'no such team' using errcode = 'P0002'; end if;
  foreach t in array array['pitchers', 'catchers', 'hitters', 'teams', 'games', 'events', 'checkins', 'sessions', 'packs', 'readings', 'learned'] loop
    if pitcher is null then
      execute format($q$select coalesce(jsonb_agg(doc order by id), '[]'::jsonb) from public.%1$I
                        where program_id = $1 and deleted_at is null and coalesce(pitcher_id, '') <> all ($2)
                          and (%1$L <> 'pitchers' or id <> all ($2))
                          and (%1$L <> 'learned' or substring(id from position(':' in id) + 1) <> all ($2))$q$, t) into got using p, hidden;
    elsif t = 'pitchers' then
      select coalesce(jsonb_agg(doc), '[]'::jsonb) into got from public.pitchers where program_id = p and id = pitcher and deleted_at is null;
    elsif t = 'games' then
      select coalesce(jsonb_agg(g.doc order by g.id), '[]'::jsonb) into got from public.games g
      where g.program_id = p and g.deleted_at is null
        and g.id in (select e.game_id from public.events e where e.program_id = p and e.pitcher_id = pitcher and e.deleted_at is null);
    else
      execute format($q$select coalesce(jsonb_agg(doc order by id), '[]'::jsonb) from public.%1$I
                        where program_id = $1 and deleted_at is null and pitcher_id = $2$q$, t) into got using p, pitcher;
    end if;
    -- only the records that name a hidden pitcher are rewritten
    whole := got::text;
    if exists (select 1 from unnest(hidden) h where position(h in whole) > 0) then
      select coalesce(jsonb_agg(case when exists (select 1 from unnest(hidden) h where position(h in x) > 0) then private.pc_strip_ids(e, hidden) else e end order by i), '[]'::jsonb)
      into got from (select e, i, e::text as x from jsonb_array_elements(got) with ordinality a(e, i) offset 0) b;   -- offset 0: each record turned into text once
    end if;
    r := r || jsonb_build_object(t, got);
  end loop;
  r := r || jsonb_build_object(
    'uploads', (select coalesce(jsonb_agg(to_jsonb(u) - 'program_id' - 'uploaded_by' order by u.session_date, u.created_at), '[]'::jsonb)
                from public.uploads u where u.program_id = p and (u.pitcher_id = pitcher or (pitcher is null and u.pitcher_id <> all (hidden)))),
    'upload_pitches', (select coalesce(jsonb_agg(to_jsonb(x) - 'program_id' order by x.upload_id, x.idx), '[]'::jsonb)
                from public.upload_pitches x where x.program_id = p and (x.pitcher_id = pitcher or (pitcher is null and x.pitcher_id <> all (hidden)))),
    'grade_history', (select coalesce(jsonb_agg(to_jsonb(g) - 'program_id' - 'changed_by' - 'reverted_by' order by g.changed_at, g.id), '[]'::jsonb)
                from public.grade_history g where g.program_id = p and (g.pitcher_id = pitcher or (pitcher is null and g.pitcher_id <> all (hidden)))));
  return r;
end $$;

-- ------------------------------------------------------------------ the read gap
-- (v14/analytics/merge/LEDGER_ENTRY_main_read_gap_2026-12-20.md) uploads, upload_pitches, proposals and grade_history
-- were readable by the team whatever had happened to the pitcher since. Now a row is readable only while he is on the
-- roster, not deleted at a parent's request, and not a minor without consent: the check the analytics tables already
-- make (private.pc_projection_ok). It is looked up once per query for the caller's own teams, not once per row.
create function private.pc_readable_pitchers() returns table (program_id uuid, pitcher_id text)
language sql stable security definer set search_path = '' as $$
  select x.program_id, x.id from public.pitchers x
  where x.deleted_at is null
    and (x.program_id in (select private.pc_coach_teams()) or (x.program_id, x.id) in (select l.program_id, l.pitcher_id from private.pc_my_links() l))
    and private.pc_projection_ok(x.program_id, x.id)
$$;
revoke all on function private.pc_readable_pitchers() from public, anon;
grant execute on function private.pc_readable_pitchers() to authenticated, service_role;

do $$
declare t text;
begin
  foreach t in array array['uploads', 'upload_pitches', 'proposals', 'grade_history'] loop
    execute format($p$alter policy pc_read on public.%I
      using ((program_id in (select private.pc_coach_teams())
              or (program_id, pitcher_id) in (select l.program_id, l.pitcher_id from private.pc_my_links() l))
             and (program_id, pitcher_id) in (select r.program_id, r.pitcher_id from private.pc_readable_pitchers() r))$p$, t);
  end loop;
end $$;
