-- V1.4 database checks (supabase/test/v14_app_test.js, all 19) replayed in one block; it ends by raising an exception
-- that carries the results, so every row it wrote is rolled back. A check that comes out null, a row that isn't
-- there, or a value of the wrong type (a string where the test wants a number) prints FAIL and counts as failed; an
-- error partway through counts as a failure and keeps every line printed before it.
do $replay$
declare
  uh uuid := gen_random_uuid(); up uuid := gen_random_uuid(); uv uuid := gen_random_uuid();
  org uuid; t uuid; n bigint := (extract(epoch from now()) * 1000)::bigint; tick bigint;
  b text := '09a3ab6a95e30123a7e323de9a7e12a1dbfc722982eabe0c1f8d47629014a25d';
  r jsonb; d jsonb; c record; out text := ''; fails int := 0; checks int := 0; ok boolean; msg text;
  sg record; cg record; nh int; err text; seen int;
begin
  begin   -- an error partway through is reported as a failure, with every line before it
  insert into auth.users (id, email, email_confirmed_at) values (uh, 'v14replay-head@x.invalid', now()), (up, 'v14replay-player@x.invalid', now()), (uv, 'v14replay-viewer@x.invalid', now());
  -- the team, as the test fixture makes it: the head coach creates the org and team (level hs), billing switched on
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', json_build_object('sub', uh, 'role', 'authenticated')::text, true);
  org := public.pc_create_org('V14 replay', 'hs');
  t := public.pc_create_team(org, 'V14 replay', 'hs', 'America/New_York', 'head');
  execute 'reset role';
  update public.organizations set billing_status = 'active' where id = org;
  update public.programs set status = 'active' where id = t;
  insert into public.members (program_id, user_id, role) values (t, up, 'player'), (t, uv, 'viewer')
    on conflict (program_id, user_id) do update set role = excluded.role;
  insert into public.player_links (program_id, user_id, pitcher_id) values (t, up, 'p1');

  out := out || E'1. Events: the V1.4 fields are queryable\n';
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', json_build_object('sub', uh, 'role', 'authenticated')::text, true);
  r := public.pc_push(t, 'events', (select jsonb_agg(jsonb_build_object('id', x.id, 'createdAt', n, 'updatedAt', n, 'gameId', 'g1', 'pitcherId', 'p1',
         'type', 'pitch', 'kind', 'FB', 'count', '0-0', 'res', 'ball') || x.extra order by x.id) from (values
    ('e1', jsonb_build_object('source', 'engine', 'seed', 4294967295, 'aim', '{"intent":"strike","spot":"down"}'::jsonb, 'shaken_off', '[]'::jsonb, 'inning', 3, 'result14', 'ball', 'v14', jsonb_build_object('engine', '1.4.0', 'bundle_hash', b))),
    ('e2', jsonb_build_object('source', 'manual', 'seed', null, 'aim', '{"intent":"chase_up","spot":null}'::jsonb, 'v14', jsonb_build_object('engine', '1.4.0', 'bundle_hash', b))),
    ('e3', '{}'::jsonb),
    ('e4', '{"source":"coach","seed":-5,"v14":"x"}'::jsonb),
    ('e5', jsonb_build_object('source', 'engine', 'seed', 4294967296, 'v14', jsonb_build_object('bundle_hash', b))),
    ('e6', '{"source":"engine","seed":12.5}'::jsonb)) x(id, extra)));
  execute 'reset role';
  ok := r -> 'applied' = '6'::jsonb; checks := checks + 1; if ok is not true then fails := fails + 1; end if;
  out := out || case when ok then '  ok   ' else '  FAIL ' end || 'six events pushed: ' || coalesce(r::text, 'nothing') || E'\n';

  select v14_source, v14_seed, v14_bundle, doc into c from public.events where program_id = t and id = 'e1';
  ok := found and c.v14_source = 'engine' and c.v14_seed = 4294967295 and c.v14_bundle = b; checks := checks + 1; if ok is not true then fails := fails + 1; end if;
  out := out || case when ok then '  ok   ' else '  FAIL ' end || E'an engine pitch: source, seed (up to 2^32 - 1) and bundle hash\n';
  ok := c.doc -> 'aim' ->> 'spot' = 'down' and c.doc -> 'inning' = '3'::jsonb and c.doc ->> 'result14' = 'ball' and jsonb_typeof(c.doc -> 'shaken_off') = 'array';
  checks := checks + 1; if ok is not true then fails := fails + 1; end if;
  out := out || case when ok then '  ok   ' else '  FAIL ' end || E'aim, inning, result and shake-offs stay in the doc\n';
  select v14_source, v14_seed, v14_bundle into c from public.events where program_id = t and id = 'e2';
  ok := found and c.v14_source = 'manual' and c.v14_seed is null and c.v14_bundle = b; checks := checks + 1; if ok is not true then fails := fails + 1; end if;
  out := out || case when ok then '  ok   ' else '  FAIL ' end || E'a manual pitch: no seed\n';
  select v14_source, v14_seed, v14_bundle into c from public.events where program_id = t and id = 'e3';
  ok := found and c.v14_source is null and c.v14_seed is null and c.v14_bundle is null; checks := checks + 1; if ok is not true then fails := fails + 1; end if;
  out := out || case when ok then '  ok   ' else '  FAIL ' end || E'an older event: all null\n';
  select v14_source, v14_seed, v14_bundle into c from public.events where program_id = t and id = 'e4';
  ok := found and c.v14_source is null and c.v14_seed is null and c.v14_bundle is null; checks := checks + 1; if ok is not true then fails := fails + 1; end if;
  out := out || case when ok then '  ok   ' else '  FAIL ' end || E'odd values: null, never an error\n';
  select v14_seed, v14_bundle into c from public.events where program_id = t and id = 'e5';
  ok := found and c.v14_seed is null and c.v14_bundle = b; checks := checks + 1; if ok is not true then fails := fails + 1; end if;
  out := out || case when ok then '  ok   ' else '  FAIL ' end || E'a seed past 2^32 - 1: null\n';
  select v14_seed into c from public.events where program_id = t and id = 'e6';
  ok := found and c.v14_seed is null; checks := checks + 1; if ok is not true then fails := fails + 1; end if;
  out := out || case when ok then '  ok   ' else '  FAIL ' end || E'a fractional seed: null\n';

  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', json_build_object('sub', uh, 'role', 'authenticated')::text, true);
  r := public.pc_push(t, 'events', jsonb_build_array(jsonb_build_object('id', 'e3', 'createdAt', n, 'updatedAt', n + 5, 'gameId', 'g1', 'pitcherId', 'p1',
         'type', 'pitch', 'kind', 'FB', 'count', '0-0', 'res', 'ball', 'source', 'engine', 'seed', 7, 'v14', jsonb_build_object('engine', '1.4.0', 'bundle_hash', b))));
  execute 'reset role';
  select v14_source, v14_seed into c from public.events where program_id = t and id = 'e3';
  ok := found and c.v14_source = 'engine' and c.v14_seed = 7; checks := checks + 1; if ok is not true then fails := fails + 1; end if;
  out := out || case when ok then '  ok   ' else '  FAIL ' end || E'an update of the doc refills the columns\n';
  select has_mix into c from public.events where program_id = t and id = 'e1';
  ok := found and c.has_mix = false; checks := checks + 1; if ok is not true then fails := fails + 1; end if;
  out := out || case when ok then '  ok   ' else '  FAIL ' end || E'the Build 1 logging trigger still runs beside it\n';

  out := out || E'2. Grade history: strike grade and confidence\n';
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', json_build_object('sub', uh, 'role', 'authenticated')::text, true);
  r := public.pc_push(t, 'pitchers', jsonb_build_array(jsonb_build_object('id', 'p1', 'createdAt', n, 'updatedAt', n, 'name', 'Ace', 'hand', 'R', 'pitches',
         '[{"id":"pt1","name":"Fastball","kind":"FB","grade":3,"command":3,"strike_grade":"","confidence_grade":"","strike_confirmed":false},
           {"id":"pt2","name":"Curve","kind":"CB","grade":3,"command":3,"strike_grade":5,"confidence_grade":6,"strike_confirmed":true}]'::jsonb)));
  execute 'reset role';
  select count(*) into nh from public.grade_history where program_id = t;
  ok := nh = 0; checks := checks + 1; if ok is not true then fails := fails + 1; end if;
  out := out || case when ok then '  ok   ' else '  FAIL ' end || E'a new pitcher writes no history\n';

  tick := n + 100;
  select doc into d from public.pitchers where program_id = t and id = 'p1';
  tick := tick + 10;
  d := jsonb_set(jsonb_set(jsonb_set(jsonb_set(d, '{pitches,0,strike_grade}', '6'), '{pitches,0,strike_confirmed}', 'true'), '{pitches,1,confidence_grade}', '8'), '{updatedAt}', to_jsonb(tick));
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', json_build_object('sub', up, 'role', 'authenticated')::text, true);
  r := public.pc_push(t, 'pitchers', jsonb_build_array(d));
  execute 'reset role';
  select count(*) into nh from public.grade_history where program_id = t;
  ok := nh = 2; checks := checks + 1; if ok is not true then fails := fails + 1; end if;
  out := out || case when ok then '  ok   ' else '  FAIL ' end || 'a player sets two grades: two history rows ('
    || coalesce((select string_agg(field, ', ' order by id) from public.grade_history where program_id = t), 'none') || E')\n';
  select * into sg from public.grade_history where program_id = t and field = 'strike_grade';
  select * into cg from public.grade_history where program_id = t and field = 'confidence_grade';
  ok := sg.id is not null and sg.old_value is null and sg.new_value = 6 and sg.by_role = 'player' and sg.pitch_name = 'Fastball';
  checks := checks + 1; if ok is not true then fails := fails + 1; end if;
  out := out || case when ok then '  ok   ' else '  FAIL ' end || E'strike grade: blank -> 6, by the player\n';
  ok := cg.id is not null and cg.old_value = 6 and cg.new_value = 8; checks := checks + 1; if ok is not true then fails := fails + 1; end if;
  out := out || case when ok then '  ok   ' else '  FAIL ' end || E'confidence: 6 -> 8\n';

  select doc into d from public.pitchers where program_id = t and id = 'p1';
  tick := tick + 10;
  d := jsonb_set(jsonb_set(d, '{pitches,0,strike_confirmed}', 'false'), '{updatedAt}', to_jsonb(tick)) || '{"notes":"x"}'::jsonb;
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', json_build_object('sub', uh, 'role', 'authenticated')::text, true);
  r := public.pc_push(t, 'pitchers', jsonb_build_array(d));
  execute 'reset role';
  select count(*) into nh from public.grade_history where program_id = t;
  ok := nh = 2; checks := checks + 1; if ok is not true then fails := fails + 1; end if;
  out := out || case when ok then '  ok   ' else '  FAIL ' end || E'a change to the confirmation alone writes no grade history\n';

  err := null;
  begin
    execute 'set local role authenticated';
    perform set_config('request.jwt.claims', json_build_object('sub', uh, 'role', 'authenticated')::text, true);
    perform public.pc_revert_grade(cg.id);
    execute 'reset role';
  exception when others then err := sqlerrm; end;
  execute 'reset role';
  select doc into d from public.pitchers where program_id = t and id = 'p1';
  ok := err is null and d -> 'pitches' -> 1 -> 'confidence_grade' = '6'::jsonb; checks := checks + 1; if ok is not true then fails := fails + 1; end if;
  out := out || case when ok then '  ok   ' else '  FAIL ' end || 'a coach reverts the player''s confidence change: back to 6' || coalesce(' (' || err || ')', '') || E'\n';
  err := null;
  begin
    execute 'set local role authenticated';
    perform set_config('request.jwt.claims', json_build_object('sub', uh, 'role', 'authenticated')::text, true);
    perform public.pc_revert_grade(sg.id);
    execute 'reset role';
  exception when others then err := sqlerrm; end;
  execute 'reset role';
  select doc into d from public.pitchers where program_id = t and id = 'p1';
  ok := err is null and jsonb_typeof(d -> 'pitches' -> 0 -> 'strike_grade') = 'null'; checks := checks + 1; if ok is not true then fails := fails + 1; end if;
  out := out || case when ok then '  ok   ' else '  FAIL ' end || 'reverting a first strike grade puts it back to blank (null)' || coalesce(' (' || err || ')', '') || E'\n';

  err := null;
  begin
    insert into public.grade_history (program_id, pitcher_id, pitch_id, field) values (t, 'p1', 'pt1', 'velo');
  exception when others then err := sqlerrm; end;
  ok := err is not null; checks := checks + 1; if ok is not true then fails := fails + 1; end if;
  out := out || case when ok then '  ok   ' else '  FAIL ' end || E'the field list still refuses anything else\n';

  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', json_build_object('sub', uv, 'role', 'authenticated')::text, true);
  select count(*) into seen from public.grade_history where program_id = t;
  execute 'reset role';
  ok := seen >= 2; checks := checks + 1; if ok is not true then fails := fails + 1; end if;
  out := out || case when ok then '  ok   ' else '  FAIL ' end || 'the team''s coaches see the new rows (' || coalesce(seen, 0) || E')\n';

  exception when others then
    fails := fails + 1;
    out := out || '  FAIL stopped by an error: ' || coalesce(sqlerrm, '?') || E'\n';
  end;
  out := out || case when fails > 0 then fails || ' of ' || checks || ' FAILED' else 'ALL ' || checks || ' V1.4 DATABASE CHECKS PASSED' end;
  raise exception using message = E'ROLLED BACK ON PURPOSE\n' || out;
end $replay$;
