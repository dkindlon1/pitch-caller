-- Dec 24, 2026 (iPad fixes, round 1; asked for by Drew): a pitching coach may add pitchers to his team's roster. Until now
-- only "manage roster" could, so a pitcher added on a pitching coach's iPad stayed on that iPad.
-- One rule changes, in the function every write goes through (pc_push): a new pitcher record may come from "manage roster"
-- or from someone whose role is pitching coach. Taking a pitcher off the roster or putting one back (deletedAt, also on a new
-- record) stays with "manage roster", as do invites, players' accounts and team settings, which have their own checks.
-- Everyone else is as before: head coaches keep everything; callers, viewers and players gain nothing. No table or row changes.

create or replace function private.pc_can_write(tbl text, p uuid, row_id text, row_pitcher text, is_insert boolean, touches_deleted boolean)
returns boolean
language sql stable security definer set search_path = '' as $$
  -- coalesce: a missing pitcherId (NULL) means no, never maybe
  select coalesce(case
    when not private.pc_team_active(p) then false
    when tbl in ('teams', 'hitters') and private.pc_owner_opp(p) then true   -- Nov 19: the owner writes opponents (pc_push keeps him off isOurs)
    when private.pc_role(p) = 'player' then case
      when tbl in ('checkins', 'sessions', 'readings') then row_pitcher = any (private.pc_my_pitchers(p))
      when tbl = 'pitchers' then not is_insert and not touches_deleted and row_id = any (private.pc_my_pitchers(p))
      else false end
    when tbl = 'pitchers' then case when touches_deleted then private.pc_can(p, 'manage_roster')
                                    when is_insert then private.pc_can(p, 'manage_roster') or private.pc_role(p) = 'pitching'   -- Dec 24
                                    else private.pc_can(p, 'edit_grades') or private.pc_can(p, 'manage_roster') end
    when tbl = 'catchers' then private.pc_can(p, 'manage_roster')
    when tbl in ('teams', 'hitters') then private.pc_can(p, 'manage_opponents') or private.pc_can(p, 'manage_roster')
    else private.pc_can(p, 'call_games')   -- games, events, packs, learned, checkins, sessions, readings
  end, false)
$$;
