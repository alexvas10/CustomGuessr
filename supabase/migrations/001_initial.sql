create table zones (
  id         text primary key,
  geometry   jsonb not null,
  area_m2    float8 not null,
  radius_m   float8 not null,
  created_at timestamptz default now()
);

create table game_sessions (
  id           uuid primary key default gen_random_uuid(),
  zone_id      text references zones(id),
  locations    jsonb not null,
  guesses      jsonb,
  total_score  int,
  player_name  text,
  completed_at timestamptz,
  created_at   timestamptz default now()
);

create index on game_sessions(zone_id, total_score desc) where completed_at is not null;

alter table zones enable row level security;
alter table game_sessions enable row level security;

-- allow anonymous reads on zones
create policy "zones_select" on zones for select using (true);

-- allow anonymous insert/select on game_sessions
create policy "sessions_insert" on game_sessions for insert with check (true);
create policy "sessions_select" on game_sessions for select using (true);
create policy "sessions_update" on game_sessions for update using (true);
