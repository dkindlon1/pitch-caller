-- Analytics A4b: perceived shape and arm slot, in words only (Drew's seventh set, Dec 18).
-- APPLIED TO THE LOCAL DOCKER DATABASE ONLY. Drew decides before it goes to the dev project or production.
--
-- What a pitcher (or his coach) says a pitch does, without a TrackMan file: one card per pitch ("sweeper", "riding"),
-- an optional "how much" (a little, normal, a lot), and his arm slot (four picks). Words only: no movement numbers.
--
-- Portal only (ruling 6; docs/NOTE_analytics_A4a_shape_2026-12-19.md). Nothing here is written into the pitcher record
-- (public.pitchers.doc), which is what reaches the game app and the engine: a card's tag is stored so a later hookup
-- needs no remapping, but no code reads it outside the dashboard, and the engine never sees it. The record's own arm slot
-- (six choices, read by the V1.3 engine) is left alone too.
--
-- Storage (ruling 4): the side a card breaks to is stored as 'arm', 'glove' or 'none', never left or right, so a
-- lefty's sweeper and a righty's are the same row value. Only the words on screen are drawn for his hand.
--
-- Who (ruling 7): the same as the dashboard's pitch-version marks. Writes through the functions only, by the pitcher's
-- own account (or the parent signed in as him) or a coach who reviews uploads, on an active team, never for a held minor
-- (private.pc_upload_ok), and never for a child a parent deleted (private.pc_projection_ok, which pc_upload_ok alone doesn't
-- check). Reads by the team's coaches and his own account, and only for a pitcher still on the roster,
-- not deleted at a parent's request and not a minor without consent (private.pc_projection_ok, A3c's rule). Rows leave
-- with a child's data at the same three moments as his uploads, versions and projections. Nothing here is read by the
-- public recap, its PDF, the exports or the emails.

-- the cards (web/lib/shape_cards.ts CARDS; lib/shape_cards.test.ts checks the two lists are the same). A card whose tag is
-- null is "words only, not used by the engine" (no tag of that kind matches it).
create function private.pc_shape_cards() returns table (card text, kind text, tag text, side text)
language sql immutable set search_path = '' as $$
  select * from (values
    ('FB rides', 'FB', 'rides', 'arm'), ('FB runs', 'FB', 'runs', 'arm'), ('FB cuts', 'FB', 'cuts', 'glove'),
    ('FB straight', 'FB', 'straight', 'none'), ('FB words:sinking', 'FB', null, 'arm'),
    ('SI run', 'SI', 'run', 'arm'), ('SI drop', 'SI', 'drop', 'arm'), ('SI two-seam', 'SI', 'two-seam', 'arm'),
    ('FC hard', 'FC', 'hard', 'glove'), ('FC big', 'FC', 'big', 'glove'), ('FC ride', 'FC', 'ride', 'glove'),
    ('SL gyro', 'SL', 'gyro', 'none'), ('SL tight', 'SL', 'tight', 'glove'), ('SL sweeper', 'SL', 'sweeper', 'glove'),
    ('SL slurve', 'SL', 'slurve', 'glove'),
    ('CB 12-6', 'CB', '12-6', 'none'), ('CB sweeping', 'CB', 'sweeping', 'glove'), ('CB power', 'CB', 'power', 'glove'),
    ('CB slow', 'CB', 'slow', 'glove'), ('CB words:slurve', 'CB', null, 'glove'),
    ('CH fade', 'CH', 'fade', 'arm'), ('CH drop', 'CH', 'drop', 'arm'), ('CH split', 'CH', 'split', 'arm'), ('CH firm', 'CH', 'firm', 'arm')
  ) as c(card, kind, tag, side)
$$;
revoke all on function private.pc_shape_cards() from public, anon, authenticated;

create table public.perceived_shapes (
  program_id uuid not null references public.programs (id) on delete cascade,
  pitcher_id text not null check (length(pitcher_id) between 1 and 80),
  pitch_id text not null check (length(pitch_id) between 1 and 80),           -- the arsenal pitch (pitchers.doc pitches[].id)
  card text not null check (length(card) between 1 and 40),
  kind text not null check (kind in ('FB', 'SI', 'FC', 'SL', 'CB', 'CH')),
  tag text check (tag is null or private.pc_shape_ok(kind, tag)),            -- null: words only, not used by the engine
  side text not null check (side in ('arm', 'glove', 'none')),               -- never left or right
  how_much text check (how_much in ('a little', 'normal', 'a lot')),          -- optional; shown in words, goes nowhere else
  set_as text not null check (set_as in ('player', 'coach')),
  set_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (program_id, pitcher_id, pitch_id)
);
create index perceived_shapes_set_by on public.perceived_shapes (set_by);

create table public.perceived_slots (
  program_id uuid not null references public.programs (id) on delete cascade,
  pitcher_id text not null check (length(pitcher_id) between 1 and 80),
  slot text not null check (slot in ('over the top', 'three-quarters', 'low three-quarters', 'sidearm')),
  set_as text not null check (set_as in ('player', 'coach')),
  set_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (program_id, pitcher_id)
);
create index perceived_slots_set_by on public.perceived_slots (set_by);

alter table public.perceived_shapes enable row level security;
alter table public.perceived_slots enable row level security;
revoke all on public.perceived_shapes, public.perceived_slots from anon, authenticated;
revoke maintain on public.perceived_shapes, public.perceived_slots from public, anon, authenticated;
grant select on public.perceived_shapes, public.perceived_slots to authenticated;
create policy pc_read on public.perceived_shapes for select to authenticated
  using (private.pc_projection_ok(program_id, pitcher_id)
         and (program_id in (select private.pc_coach_teams())
              or (program_id, pitcher_id) in (select l.program_id, l.pitcher_id from private.pc_my_links() l)));
create policy pc_read on public.perceived_slots for select to authenticated
  using (private.pc_projection_ok(program_id, pitcher_id)
         and (program_id in (select private.pc_coach_teams())
              or (program_id, pitcher_id) in (select l.program_id, l.pitcher_id from private.pc_my_links() l)));

-- set a pitch's card: the card must be one of the cards and belong to the pitch's own kind (read in v1.1 terms through
-- the engine's migration table, as shape proposals are). The tag and side come from the card, never from the caller.
create function public.pc_perceived_shape_set(p uuid, pitcher text, pitch text, card_id text, how text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare c record; k text; who text;
begin
  if not (private.pc_upload_ok(p, pitcher) and private.pc_projection_ok(p, pitcher)) then raise exception 'you can''t change this pitcher''s shapes' using errcode = '42501'; end if;
  select x.kind, x.tag, x.side into c from private.pc_shape_cards() x where x.card = card_id;
  if not found then raise exception 'unknown card' using errcode = '22023'; end if;
  if how is not null and how not in ('a little', 'normal', 'a lot') then raise exception 'how much is a little, normal or a lot' using errcode = '22023'; end if;
  select (private.pc_migrate_pitch(q ->> 'kind', q ->> 'shape', q ->> 'type'))[1] into k
    from public.pitchers x, jsonb_array_elements(case when jsonb_typeof(x.doc -> 'pitches') = 'array' then x.doc -> 'pitches' else '[]'::jsonb end) q
   where x.program_id = p and x.id = pitcher and q ->> 'id' = pitch limit 1;
  if k is null then raise exception 'not one of his pitches' using errcode = 'P0002'; end if;
  if k <> c.kind then raise exception 'that card is for a different kind of pitch' using errcode = '22023'; end if;
  who := case when (p, pitcher) in (select l.program_id, l.pitcher_id from private.pc_my_links() l) then 'player' else 'coach' end;
  insert into public.perceived_shapes as s (program_id, pitcher_id, pitch_id, card, kind, tag, side, how_much, set_as, set_by, updated_at)
  values (p, pitcher, pitch, card_id, c.kind, c.tag, c.side, how, who, auth.uid(), now())
  on conflict (program_id, pitcher_id, pitch_id) do update
    set card = excluded.card, kind = excluded.kind, tag = excluded.tag, side = excluded.side, how_much = excluded.how_much,
        set_as = excluded.set_as, set_by = excluded.set_by, updated_at = excluded.updated_at;
end $$;

create function public.pc_perceived_shape_clear(p uuid, pitcher text, pitch text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not (private.pc_upload_ok(p, pitcher) and private.pc_projection_ok(p, pitcher)) then raise exception 'you can''t change this pitcher''s shapes' using errcode = '42501'; end if;
  delete from public.perceived_shapes s where s.program_id = p and s.pitcher_id = pitcher and s.pitch_id = pitch;
end $$;

create function public.pc_perceived_slot_set(p uuid, pitcher text, pick text) returns void
language plpgsql security definer set search_path = '' as $$
declare who text;
begin
  if not (private.pc_upload_ok(p, pitcher) and private.pc_projection_ok(p, pitcher)) then raise exception 'you can''t change this pitcher''s arm slot' using errcode = '42501'; end if;
  if pick is null or pick not in ('over the top', 'three-quarters', 'low three-quarters', 'sidearm') then raise exception 'unknown arm slot' using errcode = '22023'; end if;
  who := case when (p, pitcher) in (select l.program_id, l.pitcher_id from private.pc_my_links() l) then 'player' else 'coach' end;
  insert into public.perceived_slots as s (program_id, pitcher_id, slot, set_as, set_by, updated_at)
  values (p, pitcher, pick, who, auth.uid(), now())
  on conflict (program_id, pitcher_id) do update
    set slot = excluded.slot, set_as = excluded.set_as, set_by = excluded.set_by, updated_at = excluded.updated_at;
end $$;

create function public.pc_perceived_slot_clear(p uuid, pitcher text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not (private.pc_upload_ok(p, pitcher) and private.pc_projection_ok(p, pitcher)) then raise exception 'you can''t change this pitcher''s arm slot' using errcode = '42501'; end if;
  delete from public.perceived_slots s where s.program_id = p and s.pitcher_id = pitcher;
end $$;

revoke all on function public.pc_perceived_shape_set(uuid, text, text, text, text), public.pc_perceived_shape_clear(uuid, text, text),
  public.pc_perceived_slot_set(uuid, text, text), public.pc_perceived_slot_clear(uuid, text) from public, anon;
grant execute on function public.pc_perceived_shape_set(uuid, text, text, text, text), public.pc_perceived_shape_clear(uuid, text, text),
  public.pc_perceived_slot_set(uuid, text, text), public.pc_perceived_slot_clear(uuid, text) to authenticated;

-- a child's shapes and slot go with the rest of his data: when a parent deletes him, while he's held, and when consent is
-- withdrawn (the same three moments as his uploads, pitch versions and projections)
create function private.pc_drop_perceived() returns trigger
language plpgsql security definer set search_path = '' as $$
declare p uuid; pit text;
begin
  if tg_op = 'DELETE' then p := old.program_id; pit := old.pitcher_id; else p := new.program_id; pit := new.pitcher_id; end if;
  if tg_table_name = 'purged' or private.pc_minor_unconsented(p, pit) then
    delete from public.perceived_shapes v where v.program_id = p and v.pitcher_id = pit;
    delete from public.perceived_slots v where v.program_id = p and v.pitcher_id = pit;
  end if;
  return null;
end $$;
create trigger pc_perceived_gone after insert on public.purged for each row execute function private.pc_drop_perceived();
create trigger pc_perceived_held after insert on public.minors for each row execute function private.pc_drop_perceived();
create trigger pc_perceived_consent_gone after delete on public.guardian_consents for each row execute function private.pc_drop_perceived();
revoke all on function private.pc_drop_perceived() from public, anon, authenticated;
