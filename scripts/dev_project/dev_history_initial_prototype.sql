-- Record only, never run. The statements of dev's history row 20261104142520 initial_pitch_caller_schema (an early
-- prototype no repo file matches), removed from dev's history by the DBFIX repair on Dec 12 2026. md5 of the text
-- below the marker line, as stored: e52d25f854c107990f95ee43894d4b74 (3705 characters).
-- ----- stored text -----

create table public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  level text not null check (level in ('high_school','travel_ball','college')),
  created_at timestamptz not null default now()
);

create table public.pitchers (
  id uuid primary key default gen_random_uuid(),
  team_id uuid references public.teams(id) on delete cascade,
  name text not null,
  throws text check (throws in ('R','L')),
  -- coach-entered grades per pitch type, e.g. {"fastball":3,"curve":4}; grade 3 = level average
  pitch_grades jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.hitters (
  id uuid primary key default gen_random_uuid(),
  team_id uuid references public.teams(id) on delete set null,
  name text,
  bats text check (bats in ('R','L','S')),
  -- coach-entered hitter traits/grades
  traits jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.games (
  id uuid primary key default gen_random_uuid(),
  team_id uuid references public.teams(id) on delete cascade,
  opponent text,
  played_on date not null default current_date,
  level text check (level in ('high_school','travel_ball','college')),
  is_simulated boolean not null default false,
  engine_version text,
  created_at timestamptz not null default now()
);

create table public.at_bats (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games(id) on delete cascade,
  pitcher_id uuid references public.pitchers(id) on delete set null,
  hitter_id uuid references public.hitters(id) on delete set null,
  inning int,
  outs int check (outs between 0 and 2),
  runners jsonb not null default '{}'::jsonb,
  score_diff int,
  result text,
  created_at timestamptz not null default now()
);

create table public.pitch_calls (
  id uuid primary key default gen_random_uuid(),
  at_bat_id uuid not null references public.at_bats(id) on delete cascade,
  seq int not null,
  balls int not null check (balls between 0 and 3),
  strikes int not null check (strikes between 0 and 2),
  pitch_type text not null,
  location_quadrant text,
  engine_version text,
  call_probabilities jsonb,
  stakes_randomness numeric,
  -- what actually happened
  pitch_thrown text,
  location_thrown text,
  outcome text,
  -- hitter reaction logging, including takes
  swing_timing text check (swing_timing in ('ahead','on_time','behind','none')),
  foul_location text,
  created_at timestamptz not null default now(),
  unique (at_bat_id, seq)
);

create table public.learned_values (
  id uuid primary key default gen_random_uuid(),
  pitcher_id uuid not null references public.pitchers(id) on delete cascade,
  key text not null,
  value numeric not null,
  sample_size int not null default 0,
  learner_version text,
  flagged_disagreement boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (pitcher_id, key, learner_version)
);

create index on public.pitchers (team_id);
create index on public.games (team_id);
create index on public.at_bats (game_id);
create index on public.at_bats (pitcher_id);
create index on public.at_bats (hitter_id);
create index on public.pitch_calls (at_bat_id);
create index on public.learned_values (pitcher_id);

alter table public.teams enable row level security;
alter table public.pitchers enable row level security;
alter table public.hitters enable row level security;
alter table public.games enable row level security;
alter table public.at_bats enable row level security;
alter table public.pitch_calls enable row level security;
alter table public.learned_values enable row level security;
