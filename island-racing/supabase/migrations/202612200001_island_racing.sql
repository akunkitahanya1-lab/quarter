create table if not exists public.ir_tracks (
  id text primary key, name text not null, island text not null,
  laps integer not null default 3 check (laps between 1 and 12),
  difficulty text not null default 'normal' check (difficulty in ('easy','normal','hard')),
  created_at timestamptz not null default now()
);
create table if not exists public.ir_cars (
  id text primary key, name text not null, class text not null default 'sport',
  top_speed numeric(5,2) not null default 180, acceleration numeric(5,2) not null default 8,
  handling numeric(5,2) not null default 7, color text not null default '#e85b45',
  created_at timestamptz not null default now()
);
create table if not exists public.ir_race_results (
  id uuid primary key default gen_random_uuid(), player_name text not null check (char_length(btrim(player_name)) between 2 and 32),
  track_id text not null references public.ir_tracks(id), car_id text not null references public.ir_cars(id),
  finish_ms integer not null check (finish_ms > 0), laps integer not null check (laps between 1 and 12), created_at timestamptz not null default now()
);
alter table public.ir_tracks enable row level security;
alter table public.ir_cars enable row level security;
alter table public.ir_race_results enable row level security;
create policy "ir tracks public read" on public.ir_tracks for select to anon, authenticated using (true);
create policy "ir cars public read" on public.ir_cars for select to anon, authenticated using (true);
create policy "ir results public read" on public.ir_race_results for select to anon, authenticated using (true);
create policy "ir results public insert" on public.ir_race_results for insert to anon, authenticated with check (char_length(btrim(player_name)) between 2 and 32 and finish_ms > 0);
grant select on public.ir_tracks, public.ir_cars, public.ir_race_results to anon, authenticated;
grant insert on public.ir_race_results to anon, authenticated;
insert into public.ir_tracks(id,name,island,laps,difficulty) values
('coastline-loop','Coastline Loop','Tropical Coast',3,'easy'),('volcano-run','Volcano Run','Volcanic Island',3,'normal'),('palm-bay','Palm Bay Circuit','Palm Bay',4,'hard') on conflict (id) do nothing;
insert into public.ir_cars(id,name,class,top_speed,acceleration,handling,color) values
('sunray-gt','Sunray GT','Sport',188,8.2,7.8,'#e85b45'),('reef-rs','Reef RS','Sport',178,8.8,9.1,'#3e9bd2'),('monsoon-x','Monsoon X','Rally',194,7.4,7.2,'#e5b64a') on conflict (id) do nothing;
