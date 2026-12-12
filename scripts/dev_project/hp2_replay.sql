-- HP2 (20261212000000_v14_strike_confirm.sql) checked on a project where the full SQL suite can't run (the dev
-- project): the core of supabase/test/v14_confirm_test.js in one block. It ends by raising an exception that carries the
-- results, so every row it wrote is rolled back. A check that comes out null counts as failed; an error partway through
-- counts as a failure and keeps every line printed before it.
do $hp2$
declare
  uh uuid := gen_random_uuid(); up uuid := gen_random_uuid();
  org uuid; t uuid; n bigint := (extract(epoch from now()) * 1000)::bigint;
  r jsonb; d jsonb; out text := ''; fails int := 0; checks int := 0; ok boolean; hid bigint;
begin
  begin
  insert into auth.users (id, email, email_confirmed_at) values (uh, 'hp2replay-head@x.invalid', now()), (up, 'hp2replay-player@x.invalid', now());
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', json_build_object('sub', uh, 'role', 'authenticated')::text, true);
  org := public.pc_create_org('HP2 replay', 'hs');
  t := public.pc_create_team(org, 'HP2 replay', 'hs', 'America/New_York', 'head');
  execute 'reset role';
  update public.organizations set billing_status = 'active' where id = org;
  update public.programs set status = 'active' where id = t;
  insert into public.members (program_id, user_id, role) values (t, up, 'player');
  insert into public.player_links (program_id, user_id, pitcher_id) values (t, up, 'p1');

  -- the head coach makes the pitcher: a strike grade of 6, confirmed
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', json_build_object('sub', uh, 'role', 'authenticated')::text, true);
  r := public.pc_push(t, 'pitchers', jsonb_build_array(jsonb_build_object('id', 'p1', 'createdAt', n, 'updatedAt', n + 1, 'name', 'Ace', 'hand', 'R',
         'pitches', '[{"id":"pt1","name":"Fastball","kind":"FB","grade":3,"command":3,"strike_grade":6,"confidence_grade":6,"strike_confirmed":true}]'::jsonb)));
  execute 'reset role';
  select doc into d from public.pitchers where program_id = t and id = 'p1';
  ok := d -> 'pitches' -> 0 -> 'strike_confirmed' = 'true'::jsonb; checks := checks + 1; if ok is not true then fails := fails + 1; end if;
  out := out || case when ok then '  ok   ' else '  FAIL ' end || E'a head coach confirms a strike grade of 6\n';

  -- the player saves without touching it
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', json_build_object('sub', up, 'role', 'authenticated')::text, true);
  r := public.pc_push(t, 'pitchers', jsonb_build_array(jsonb_set(jsonb_set(d, '{updatedAt}', to_jsonb(n + 2)), '{name}', '"Ace J"')));
  execute 'reset role';
  select doc into d from public.pitchers where program_id = t and id = 'p1';
  ok := d ->> 'name' = 'Ace J' and d -> 'pitches' -> 0 -> 'strike_confirmed' = 'true'::jsonb; checks := checks + 1; if ok is not true then fails := fails + 1; end if;
  out := out || case when ok then '  ok   ' else '  FAIL ' end || E'a player''s save that leaves the strike grade alone keeps the confirmation\n';

  -- the player changes it to 8 and sends it as confirmed
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', json_build_object('sub', up, 'role', 'authenticated')::text, true);
  r := public.pc_push(t, 'pitchers', jsonb_build_array(jsonb_set(jsonb_set(d, '{updatedAt}', to_jsonb(n + 3)), '{pitches,0,strike_grade}', '8')));
  execute 'reset role';
  select doc into d from public.pitchers where program_id = t and id = 'p1';
  ok := d -> 'pitches' -> 0 -> 'strike_grade' = '8'::jsonb and d -> 'pitches' -> 0 -> 'strike_confirmed' = 'false'::jsonb; checks := checks + 1; if ok is not true then fails := fails + 1; end if;
  out := out || case when ok then '  ok   ' else '  FAIL ' end || E'he changes it to 8, sent as confirmed: saved as 8, unconfirmed\n';
  ok := r -> 'server' -> 0 -> 'doc' -> 'pitches' -> 0 -> 'strike_confirmed' = 'false'::jsonb; checks := checks + 1; if ok is not true then fails := fails + 1; end if;
  out := out || case when ok then '  ok   ' else '  FAIL ' end || E'the copy pc_push sends back says unconfirmed\n';

  -- he ticks confirmed on his own number
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', json_build_object('sub', up, 'role', 'authenticated')::text, true);
  r := public.pc_push(t, 'pitchers', jsonb_build_array(jsonb_set(jsonb_set(d, '{updatedAt}', to_jsonb(n + 4)), '{pitches,0,strike_confirmed}', 'true')));
  execute 'reset role';
  select doc into d from public.pitchers where program_id = t and id = 'p1';
  ok := d -> 'pitches' -> 0 -> 'strike_confirmed' = 'false'::jsonb; checks := checks + 1; if ok is not true then fails := fails + 1; end if;
  out := out || case when ok then '  ok   ' else '  FAIL ' end || E'he ticks confirmed himself: stays unconfirmed\n';

  -- the coach puts his change back
  select id into hid from public.grade_history where program_id = t and pitch_id = 'pt1' and field = 'strike_grade' and new_value = 8 order by id desc limit 1;
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', json_build_object('sub', uh, 'role', 'authenticated')::text, true);
  perform public.pc_revert_grade(hid);
  execute 'reset role';
  select doc into d from public.pitchers where program_id = t and id = 'p1';
  ok := hid is not null and d -> 'pitches' -> 0 -> 'strike_grade' = '6'::jsonb and d -> 'pitches' -> 0 -> 'strike_confirmed' = 'true'::jsonb;
  checks := checks + 1; if ok is not true then fails := fails + 1; end if;
  out := out || case when ok then '  ok   ' else '  FAIL ' end || E'the coach puts it back: 6, confirmed\n';

  -- the coach changes it and confirms (stamped after the put-back's own stamp)
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', json_build_object('sub', uh, 'role', 'authenticated')::text, true);
  r := public.pc_push(t, 'pitchers', jsonb_build_array(jsonb_set(jsonb_set(jsonb_set(d, '{updatedAt}', to_jsonb((d ->> 'updatedAt')::bigint + 1)), '{pitches,0,strike_grade}', '7'), '{pitches,0,strike_confirmed}', 'true')));
  execute 'reset role';
  select doc into d from public.pitchers where program_id = t and id = 'p1';
  ok := d -> 'pitches' -> 0 -> 'strike_grade' = '7'::jsonb and d -> 'pitches' -> 0 -> 'strike_confirmed' = 'true'::jsonb; checks := checks + 1; if ok is not true then fails := fails + 1; end if;
  out := out || case when ok then '  ok   ' else '  FAIL ' end || E'a coach changes it to 7 and confirms: confirmed\n';

  -- the player keeps the pitch's id but makes it another pitch type, sent as confirmed (review 1)
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', json_build_object('sub', up, 'role', 'authenticated')::text, true);
  r := public.pc_push(t, 'pitchers', jsonb_build_array(jsonb_set(jsonb_set(jsonb_set(d, '{updatedAt}', to_jsonb((d ->> 'updatedAt')::bigint + 1)), '{pitches,0,kind}', '"CB"'), '{pitches,0,name}', '"Curve"')));
  execute 'reset role';
  select doc into d from public.pitchers where program_id = t and id = 'p1';
  ok := d -> 'pitches' -> 0 ->> 'kind' = 'CB' and d -> 'pitches' -> 0 -> 'strike_confirmed' = 'false'::jsonb; checks := checks + 1; if ok is not true then fails := fails + 1; end if;
  out := out || case when ok then '  ok   ' else '  FAIL ' end || E'he keeps the id but makes it a curveball: unconfirmed\n';

  -- the coach confirms again; the player adds a copy of the confirmed pitch (same id), sent as confirmed (review 2)
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', json_build_object('sub', uh, 'role', 'authenticated')::text, true);
  r := public.pc_push(t, 'pitchers', jsonb_build_array(jsonb_set(jsonb_set(d, '{updatedAt}', to_jsonb((d ->> 'updatedAt')::bigint + 1)), '{pitches,0,strike_confirmed}', 'true')));
  execute 'reset role';
  select doc into d from public.pitchers where program_id = t and id = 'p1';
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', json_build_object('sub', up, 'role', 'authenticated')::text, true);
  r := public.pc_push(t, 'pitchers', jsonb_build_array(jsonb_set(jsonb_set(d, '{updatedAt}', to_jsonb((d ->> 'updatedAt')::bigint + 1)), '{pitches}',
         (d -> 'pitches') || jsonb_build_array((d -> 'pitches' -> 0) || '{"name":"Sinker"}'::jsonb))));
  execute 'reset role';
  select doc into d from public.pitchers where program_id = t and id = 'p1';
  ok := (d -> 'pitches' -> 0 -> 'strike_confirmed') = 'false'::jsonb and (d -> 'pitches' -> 1 -> 'strike_confirmed') = 'false'::jsonb and jsonb_array_length(d -> 'pitches') = 2;
  checks := checks + 1; if ok is not true then fails := fails + 1; end if;
  out := out || case when ok then '  ok   ' else '  FAIL ' end || E'he adds a copy of the confirmed pitch (same id): neither stays confirmed\n';
  exception when others then
    fails := fails + 1;
    out := out || '  FAIL stopped by an error: ' || coalesce(sqlerrm, '?') || E'\n';
  end;
  raise exception '%', out || case when fails = 0 then 'ALL ' || checks || ' HP2 CHECKS PASSED' else fails || ' FAILED (of ' || checks || ' checks run)' end;
end $hp2$;
