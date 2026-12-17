-- Analytics A2: pitch versions (docs/PLAN_analytics_expansion_2026-12-16.md section 4 "History"; Drew's ruling 6, Dec 17).
-- APPLIED TO THE LOCAL DOCKER DATABASE ONLY. Drew decides before it goes to the dev project or production.
--
-- Why a table: the upload flags (upload_pitches.excluded with its reason, upload_pitches.developing) belong to one
-- pitch row of one uploaded file. They carry no date of their own, no note and nobody who set them, and they can't exist
-- for a pitcher with no upload. A manual mark ("this pitch changed on this date") needs all four, so it can't live there.
--
-- One row = one mark: from `starts_on`, this pitch of his is a new version. The main path is a manual mark by the
-- player (or the parent signed in as him) or a coach who reviews uploads; the dashboard's automatic check only suggests
-- a date, and a suggestion becomes a row only when one of them confirms it (source = 'suggested'). Nothing here is read
-- by the public recap, its PDF, the exports or the emails.
create table public.pitch_versions (
  id bigint generated always as identity primary key,
  program_id uuid not null references public.programs (id) on delete cascade,
  pitcher_id text not null check (length(pitcher_id) between 1 and 80),
  pitch_id text not null check (length(pitch_id) between 1 and 80),          -- the arsenal pitch (pitchers.doc pitches[].id)
  starts_on date not null,
  note text check (length(note) between 1 and 200),
  source text not null default 'manual' check (source in ('manual', 'suggested')),
  marked_as text not null check (marked_as in ('player', 'coach')),          -- who marked it, as the screen says it
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (program_id, pitcher_id, pitch_id, starts_on)
);
create index pitch_versions_pitcher on public.pitch_versions (program_id, pitcher_id);
create index pitch_versions_created_by on public.pitch_versions (created_by);

-- reads: as uploads (the team's coaches; the player and the account linked to him). Writes only through the functions.
alter table public.pitch_versions enable row level security;
revoke all on public.pitch_versions from anon, authenticated;
grant select on public.pitch_versions to authenticated;
revoke maintain on public.pitch_versions from public, anon, authenticated;
create policy pc_read on public.pitch_versions for select to authenticated
  using (program_id in (select private.pc_coach_teams())
         or (program_id, pitcher_id) in (select l.program_id, l.pitcher_id from private.pc_my_links() l));

-- mark a version: the same people who may upload for him (private.pc_upload_ok: the pitcher himself or his parent, or a
-- coach with review_uploads, on an active team, not a held minor). The pitch must be one of his.
create function public.pc_pitch_version_mark(p uuid, pitcher text, pitch text, starts date, note text default null, src text default 'manual') returns bigint
language plpgsql security definer set search_path = '' as $$
declare new_id bigint; who text; n text := nullif(btrim(coalesce(note, '')), '');
begin
  if not private.pc_upload_ok(p, pitcher) then raise exception 'you can''t mark versions for this pitcher' using errcode = '42501'; end if;
  if src is null or src not in ('manual', 'suggested') then raise exception 'unknown source' using errcode = '22023'; end if;
  if starts is null or starts < date '2000-01-01' or starts > current_date + 1 then raise exception 'pick a date from 2000 up to today (one day ahead is allowed for time zones)' using errcode = '22023'; end if;
  if n is not null and length(n) > 200 then raise exception 'keep the note to 200 characters' using errcode = '22023'; end if;
  if not exists (select 1 from public.pitchers x, jsonb_array_elements(case when jsonb_typeof(x.doc -> 'pitches') = 'array' then x.doc -> 'pitches' else '[]'::jsonb end) q
                 where x.program_id = p and x.id = pitcher and q ->> 'id' = pitch) then
    raise exception 'not one of his pitches' using errcode = 'P0002';
  end if;
  who := case when (p, pitcher) in (select l.program_id, l.pitcher_id from private.pc_my_links() l) then 'player' else 'coach' end;
  insert into public.pitch_versions (program_id, pitcher_id, pitch_id, starts_on, note, source, marked_as, created_by)
  values (p, pitcher, pitch, starts, n, src, who, auth.uid())
  on conflict (program_id, pitcher_id, pitch_id, starts_on) do nothing
  returning id into new_id;
  if new_id is null then raise exception 'that pitch already has a version starting that day' using errcode = '23505'; end if;
  return new_id;
end $$;

-- take a mark back (a mistake): the same people.
create function public.pc_pitch_version_unmark(mark bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.pitch_versions%rowtype;
begin
  select * into r from public.pitch_versions v where v.id = mark;
  if not found or not private.pc_upload_ok(r.program_id, r.pitcher_id) then raise exception 'no such mark' using errcode = 'P0002'; end if;
  delete from public.pitch_versions v where v.id = mark;
end $$;

revoke all on function public.pc_pitch_version_mark(uuid, text, text, date, text, text), public.pc_pitch_version_unmark(bigint) from public, anon;
grant execute on function public.pc_pitch_version_mark(uuid, text, text, date, text, text), public.pc_pitch_version_unmark(bigint) to authenticated;

-- a child's marks go with the rest of his data: when a parent deletes him, while he's held, and when consent is withdrawn
-- (the same three moments as his uploads, 20261110000000_uploads.sql)
create function private.pc_drop_pitch_versions() returns trigger
language plpgsql security definer set search_path = '' as $$
declare p uuid; pit text;
begin
  if tg_op = 'DELETE' then p := old.program_id; pit := old.pitcher_id; else p := new.program_id; pit := new.pitcher_id; end if;
  if tg_table_name = 'purged' or private.pc_minor_unconsented(p, pit) then
    delete from public.pitch_versions v where v.program_id = p and v.pitcher_id = pit;
  end if;
  return null;
end $$;
create trigger pc_pitch_versions_gone after insert on public.purged for each row execute function private.pc_drop_pitch_versions();
create trigger pc_pitch_versions_held after insert on public.minors for each row execute function private.pc_drop_pitch_versions();
create trigger pc_pitch_versions_consent_gone after delete on public.guardian_consents for each row execute function private.pc_drop_pitch_versions();
revoke all on function private.pc_drop_pitch_versions() from public, anon, authenticated;
