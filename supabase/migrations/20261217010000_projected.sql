-- Projected v1 (analytics A3c). LOCAL DOCKER ONLY until Drew decides; never pushed to the dev project or production.
--   1. The team switch: programs.projected_players, off by default. Off: only the team's coaches see Projected. On: the
--      pitcher (or the parent signed in as him) also sees his own. Changed by a coach who manages the roster, or the owner
--      (pc_set_team's rule).
--   2. The cache: one row per pitcher, written only by the background job (service key). `cache_key` is the engine bundle's
--      hash plus his data version (web/lib/projected_job.ts); `data` is the last good result and `built_at` its date. A run
--      that fails keeps the last good result and records `failed_at` and a short reason, so the dashboard shows the last good
--      result with its date, or "not enough yet" when there never was one.
-- Projected is HS/travel only (Drew's ruling 8): a team at any other level reads nothing, whatever is stored.
alter table public.programs add column projected_players boolean not null default false;

create table public.projections (
  program_id uuid not null references public.programs (id) on delete cascade,
  pitcher_id text not null,
  cache_key text not null check (length(cache_key) <= 200),
  data jsonb check (data is null or octet_length(data::text) < 500000),
  built_at timestamptz,
  failed_at timestamptz,
  fail_reason text check (fail_reason is null or length(fail_reason) <= 200),
  primary key (program_id, pitcher_id)
);
alter table public.projections enable row level security;
revoke all on public.projections from anon, authenticated;
revoke maintain on public.projections from public, anon, authenticated;
grant select on public.projections to authenticated;
grant select, insert, update, delete on public.projections to service_role;

-- whose projection may exist at all (reviews 1 and 2): a pitcher still on the roster, never deleted at a parent's request,
-- and not a minor without a parent's consent. A job run that was going when consent was withdrawn or a parent deleted him
-- could write his row back after the trigger below removed it; this keeps such a row unreadable until the next run deletes
-- it. Security definer: a player can't read the pitchers or purged tables himself.
create function private.pc_projection_ok(p uuid, pit text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.pitchers x where x.program_id = p and x.id = pit and x.deleted_at is null)
     and not exists (select 1 from public.purged x where x.program_id = p and x.pitcher_id = pit)
     and not private.pc_minor_unconsented(p, pit)
$$;
revoke all on function private.pc_projection_ok(uuid, text) from public, anon;
grant execute on function private.pc_projection_ok(uuid, text) to authenticated, service_role;

-- who may read a pitcher's projection: HS/travel teams only; the team's coaches always; the pitcher's own account (a
-- young player's parent signs in as him) only while the team's switch is on
create policy pc_read on public.projections for select to authenticated
  using (exists (select 1 from public.programs t where t.id = program_id and t.level in ('hs', 'travel'))
         and private.pc_projection_ok(program_id, pitcher_id)
         and (program_id in (select private.pc_coach_teams())
              or ((program_id, pitcher_id) in (select l.program_id, l.pitcher_id from private.pc_my_links() l)
                  and exists (select 1 from public.programs t where t.id = program_id and t.projected_players))));

create function public.pc_set_projected_players(p uuid, players_see boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.pc_can_manage(p, 'manage_roster') then raise exception 'you can''t change this team''s settings' using errcode = '42501'; end if;
  if players_see is null then raise exception 'on or off' using errcode = '22023'; end if;
  update public.programs set projected_players = players_see where id = p;
end $$;
revoke all on function public.pc_set_projected_players(uuid, boolean) from public, anon;
grant execute on function public.pc_set_projected_players(uuid, boolean) to authenticated;

-- a child's projection goes with the rest of his data: when a parent deletes him, while he's held, and when consent is
-- withdrawn (the same three moments as his uploads and pitch versions)
create function private.pc_drop_projections() returns trigger
language plpgsql security definer set search_path = '' as $$
declare p uuid; pit text;
begin
  if tg_op = 'DELETE' then p := old.program_id; pit := old.pitcher_id; else p := new.program_id; pit := new.pitcher_id; end if;
  if tg_table_name = 'purged' or private.pc_minor_unconsented(p, pit) then
    delete from public.projections v where v.program_id = p and v.pitcher_id = pit;
  end if;
  return null;
end $$;
create trigger pc_projections_gone after insert on public.purged for each row execute function private.pc_drop_projections();
create trigger pc_projections_held after insert on public.minors for each row execute function private.pc_drop_projections();
create trigger pc_projections_consent_gone after delete on public.guardian_consents for each row execute function private.pc_drop_projections();
revoke all on function private.pc_drop_projections() from public, anon, authenticated;
