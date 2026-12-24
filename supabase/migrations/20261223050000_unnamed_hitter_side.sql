-- Stats, "By hitter side": pitches to hitters without a record (nobody typed a name) counted for neither side, because
-- pc_pitch_rows (20261110000000_uploads.sql) only read the hitter's record. A hitter with a record keeps that rule. For
-- one without, the side comes from the pitch itself, read as hitterSide in web/lib/report_outcomes.ts does: the logged
-- side (bs), else the same-side flag with the hand he threw with (ph, or the pitcher's record). Nothing else changes: not
-- the other columns, who may call it (create or replace keeps the grants), nor what is stored.
create or replace function public.pc_pitch_rows(p uuid, pitcher text) returns jsonb
language sql stable security definer set search_path = '' as $$
  with ok as (select (private.pc_can(p, 'view_team') or (p, pitcher) in (select l.program_id, l.pitcher_id from private.pc_my_links() l)) as yes),
  me as (select coalesce(x.doc ->> 'hand', 'R') as hand from public.pitchers x where x.program_id = p and x.id = pitcher),
  ev as (
    select g.doc ->> 'date' as day, e.doc ->> 'count' as cnt, coalesce(nullif(e.doc ->> 'pitchName', ''), '?') as pitch,
           coalesce(nullif(e.doc ->> 'kind', ''), '?') as kind, e.doc ->> 'res' as res, e.doc ->> 'contact' as contact,
           e.doc ->> 'paEnd' as pa_end, e.doc ->> 'out' as out_type,
           (select case
                     when h.id is null then case when logged.side = (select hand from me) then 'same' when logged.side is not null then 'opp' end
                     when h.doc ->> 'bats' = 'S' then 'opp' when h.doc ->> 'bats' in ('R', 'L') then
                     case when h.doc ->> 'bats' = (select hand from me) then 'same' else 'opp' end end
            from (select case when e.doc ->> 'bs' in ('R', 'L') then e.doc ->> 'bs'
                              when e.doc -> 'sit' -> 'same_side' = 'true' then threw.hand
                              when e.doc -> 'sit' -> 'same_side' = 'false' then case threw.hand when 'R' then 'L' else 'R' end end as side
                  from (select case when e.doc ->> 'ph' in ('R', 'L') then e.doc ->> 'ph' else (select hand from me) end as hand) threw) logged
            left join public.hitters h on h.program_id = e.program_id and h.id = e.doc ->> 'hitterId') as side,
           coalesce((e.doc ->> 'n')::int, 0) as n, e.game_id
    from public.events e join public.games g on g.program_id = e.program_id and g.id = e.game_id
    where e.program_id = p and e.pitcher_id = pitcher and (e.type is null or e.type = 'pitch')
      and coalesce((e.doc ->> 'legacy')::boolean, false) = false and e.deleted_at is null and g.deleted_at is null
      and g.doc ->> 'dupOf' is null and g.doc ->> 'date' ~ '^\d{4}-\d{2}-\d{2}$'
      and g.doc ->> 'date' >= to_char(now() - interval '365 days', 'YYYY-MM-DD'))
  select case when (select yes from ok) then coalesce((
    select jsonb_agg(jsonb_build_object('date', day, 'count', cnt, 'pitch', pitch, 'kind', kind, 'res', res, 'contact', contact,
      'pa_end', pa_end, 'out', out_type, 'side', side) order by day, game_id, n)
    from (select * from ev order by day desc limit 20000) s), '[]'::jsonb) end
$$;
