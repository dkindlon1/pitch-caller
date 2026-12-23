-- Go-live fix 3 (Dec 23, 2026): what the engine learned, as the game app saves it. The app keeps one learned record per
-- pitcher, id "v2:<pitcher>", with the fitted values under "profile" (app/roster.js runLearn, app/learner.js). This
-- function still read the older "p:<pitcher>" record, so a player's page was always empty. Only the values the page
-- shows leave the server: how many pitches and games, what was entered, the engine's read and the expected strikes. The
-- evidence, the scoreboard, the games' ids and the coach's served values stay out. Replaces the function in
-- 20261109000000_players_admin.sql; same name, same arguments, same answer: {at, learner, pitches}.
create or replace function public.pc_my_learned(p uuid, pitcher text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('at', coalesce(l.doc -> 'profile' -> 'at', l.doc -> 'at'), 'learner', l.doc -> 'served' -> 'learner',
    'pitches', coalesce((
      select jsonb_object_agg(j.k, (select coalesce(jsonb_object_agg(f.k, f.v), '{}'::jsonb) from jsonb_each(j.v) f(k, v)
                                    where f.k in ('n', 'games', 'entered', 'talent', 'strike_rate')))
      from jsonb_each(case when jsonb_typeof(l.doc -> 'profile' -> 'pitches') = 'object' then l.doc -> 'profile' -> 'pitches' else '{}'::jsonb end) j(k, v)
      where jsonb_typeof(j.v) = 'object'), '{}'::jsonb))
  from public.learned l
  where l.program_id = p and l.id = 'v2:' || pitcher and l.deleted_at is null
    and l.doc ->> 'pitcherId' = pitcher
    and (p, pitcher) in (select x.program_id, x.pitcher_id from private.pc_my_links() x)
$$;
