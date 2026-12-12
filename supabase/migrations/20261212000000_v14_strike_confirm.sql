-- V1.4 app hookup round 2b, job HP2 (Drew's answer 3, Dec 12 2026): "a player's change to his own strike grade can
-- never be saved as confirmed; only a coach (or owner) on that team can confirm it." Applied to the local Supabase and the
-- dev project (pitch-caller); production only on Drew's go at release.
--
-- 1. A rule at the database, whatever path the write takes (pc_push from the iPad or the portal, or anything else run as
--    a signed-in person): when someone who isn't a coach who may edit grades (edit_grades or manage_roster) or the
--    organization's owner writes a pitcher record, a pitch saved with strike_confirmed true keeps it only if the record
--    already had that pitch confirmed with the same strike grade and the same pitch type (kind and type). Anything else
--    is saved with strike_confirmed false: a strike grade he changed, cleared or set, a confirmation he ticked himself, a
--    pitch he added, a confirmed pitch he gave another type (review 1: it's another pitch, as the portal treats it), any
--    pitch whose id (or, with no id, name) he sends more than once (review 2: a copy of a confirmed pitch is a pitch he
--    added). The pitch is matched by its id, or by its name when it has none (as the iPad keys such pitches); a kind or
--    type left out counts as blank. Writes run with no signed-in person (server jobs, such as a purge) are left alone.
-- 2. A coach's put-back of a strike grade (pc_revert_grade) is the coach's confirmation of the number it puts back; a
--    put-back to blank leaves it unconfirmed.

create or replace function private.pc_strike_confirm_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare who uuid := auth.uid(); arr jsonb := '[]'::jsonb; x jsonb; keep boolean; changed boolean := false; prev jsonb;
begin
  if who is null or jsonb_typeof(new.doc -> 'pitches') <> 'array' then return new; end if;
  if private.pc_can(new.program_id, 'edit_grades') or private.pc_can(new.program_id, 'manage_roster')
     or exists (select 1 from public.programs t join public.organizations o on o.id = t.org_id
                where t.id = new.program_id and o.owner_id = who) then
    return new;
  end if;
  -- what was there: OLD on an update; on an insert, the stored record if there is one (pc_push writes with insert ... on
  -- conflict do update, and the insert trigger runs first, on the row it proposes: what it saves there is what the
  -- update then writes)
  if tg_op = 'UPDATE' then prev := old.doc;
  else select t.doc into prev from public.pitchers t where t.program_id = new.program_id and t.id = new.id; end if;
  for x in select * from jsonb_array_elements(new.doc -> 'pitches') loop
    if jsonb_typeof(x) = 'object' and x -> 'strike_confirmed' = 'true'::jsonb then
      keep := jsonb_typeof(prev -> 'pitches') = 'array'
        and private.pc_num(x -> 'strike_grade') is not null
        and (select count(*) from jsonb_array_elements(new.doc -> 'pitches') y
             where jsonb_typeof(y) = 'object'
               and case when jsonb_typeof(x -> 'id') = 'string' then y -> 'id' = x -> 'id'
                        else jsonb_typeof(y -> 'id') is distinct from 'string' and y -> 'name' is not distinct from x -> 'name' end) = 1
        and exists (select 1 from jsonb_array_elements(prev -> 'pitches') o
                    where jsonb_typeof(o) = 'object'
                      and case when jsonb_typeof(x -> 'id') = 'string' then o -> 'id' = x -> 'id'
                               else jsonb_typeof(o -> 'id') is distinct from 'string' and o -> 'name' is not distinct from x -> 'name' end
                      and o -> 'strike_confirmed' = 'true'::jsonb
                      and coalesce(o -> 'kind', 'null'::jsonb) = coalesce(x -> 'kind', 'null'::jsonb)
                      and coalesce(o -> 'type', 'null'::jsonb) = coalesce(x -> 'type', 'null'::jsonb)
                      and private.pc_num(o -> 'strike_grade') = private.pc_num(x -> 'strike_grade'));
      if not keep then x := x || '{"strike_confirmed": false}'::jsonb; changed := true; end if;
    end if;
    arr := arr || jsonb_build_array(x);
  end loop;
  if changed then new.doc := jsonb_set(new.doc, '{pitches}', arr); end if;
  return new;
end $$;
revoke all on function private.pc_strike_confirm_guard() from public, anon, authenticated;

drop trigger if exists pc_strike_confirm_guard on public.pitchers;
create trigger pc_strike_confirm_guard before insert or update of doc on public.pitchers
  for each row execute function private.pc_strike_confirm_guard();

-- pc_revert_grade as before (20261109000000_players_admin.sql), with the one marked change
create or replace function public.pc_revert_grade(hist bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare h public.grade_history%rowtype; cur jsonb; arr jsonb := '[]'::jsonb; x jsonb; hit boolean := false;
begin
  select * into h from public.grade_history where id = hist for update;
  if h.id is null or not private.pc_team_active(h.program_id)
     or not (private.pc_can(h.program_id, 'edit_grades') or private.pc_can(h.program_id, 'manage_roster')) then
    raise exception 'you can''t change grades on this team' using errcode = '42501';
  end if;
  if h.reverted_at is not null then raise exception 'that change was already put back' using errcode = '22023'; end if;
  select doc into cur from public.pitchers where program_id = h.program_id and id = h.pitcher_id and deleted_at is null for update;
  if cur is null then raise exception 'that pitcher isn''t on the roster any more' using errcode = '22023'; end if;
  for x in select * from jsonb_array_elements(coalesce(cur -> 'pitches', '[]'::jsonb)) loop
    if x ->> 'id' = h.pitch_id then
      if private.pc_num(x -> h.field) is distinct from h.new_value then
        raise exception 'it''s been changed again since' using errcode = '22023';
      end if;
      x := x || jsonb_build_object(h.field, case when h.old_value is null then 'null'::jsonb else to_jsonb(h.old_value) end);
      -- HP2: a coach putting back a strike grade confirms the number he puts back (a put-back to blank: unconfirmed)
      if h.field = 'strike_grade' then x := x || jsonb_build_object('strike_confirmed', h.old_value is not null); end if;
      hit := true;
    end if;
    arr := arr || jsonb_build_array(x);
  end loop;
  if not hit then raise exception 'that pitch isn''t in his arsenal any more' using errcode = '22023'; end if;
  update public.pitchers set doc = private.pc_bump(cur || jsonb_build_object('pitches', arr)) where program_id = h.program_id and id = h.pitcher_id;
  update public.grade_history set reverted_at = now(), reverted_by = auth.uid() where id = hist;
end $$;
revoke all on function public.pc_revert_grade(bigint) from public, anon;
grant execute on function public.pc_revert_grade(bigint) to authenticated;
