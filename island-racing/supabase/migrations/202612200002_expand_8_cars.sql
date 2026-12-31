-- Safe, idempotent migration expanding public.ir_cars to 8 cars (3 Manual + 5 Automatic).
-- Preserves all existing rows and foreign-key references in ir_race_results.

alter table public.ir_cars
  add column if not exists transmission text not null default 'automatic'
    check (transmission in ('manual', 'automatic'));

alter table public.ir_cars
  add column if not exists body_style text not null default 'coupe';

alter table public.ir_cars
  add column if not exists engine_profile text not null default 'sport';

alter table public.ir_cars
  add column if not exists description text not null default '';

insert into public.ir_cars (id, name, class, transmission, top_speed, acceleration, handling, color, body_style, engine_profile, description) values
  -- MANUAL TRANSMISSION (3)
  ('sunray-gt', 'Sunray GT', 'Sport',       'manual',    188, 8.2, 7.8, '#ff6b4a', 'coupe',      'sport',      'Sporty, seimbang, cocok untuk pemula.'),
  ('monsoon-x', 'Monsoon X', 'Rally',       'manual',    194, 7.4, 7.2, '#f2c12e', 'rally',      'rally',      'Kuat, stabil, cocok untuk tikungan dan lintasan menantang.'),
  ('viper-r',   'Viper R',   'Super Sport', 'manual',    215, 8.8, 8.0, '#1eb96e', 'supersport', 'supersport', 'Cepat, responsif, membutuhkan keterampilan perpindahan gigi.'),
  -- AUTOMATIC TRANSMISSION (5)
  ('reef-rs',   'Reef RS',   'Sport',       'automatic', 178, 8.8, 9.1, '#2e9bd8', 'compact',    'sport',      'Mudah dikendalikan dan stabil.'),
  ('palm-gt',   'Palm GT',   'Street',      'automatic', 165, 7.8, 8.5, '#76d63c', 'hatchback',  'street',     'Ringan dan nyaman dikendarai.'),
  ('storm-v8',  'Storm V8',  'Muscle',      'automatic', 205, 9.0, 7.0, '#ff8826', 'muscle',     'muscle',     'Akselerasi kuat, menantang saat menikung.'),
  ('blaze-x',   'Blaze X',   'Supercar',    'automatic', 225, 9.2, 8.7, '#2c78ff', 'supercar',   'supercar',   'Cepat, aerodinamis, dan sangat responsif.'),
  ('titan-suv', 'Titan SUV', 'SUV',         'automatic', 175, 7.5, 7.8, '#adb8c4', 'suv',        'suv',        'Stabil dengan bodi besar dan ground clearance tinggi.')
on conflict (id) do update set
  name = excluded.name,
  class = excluded.class,
  transmission = excluded.transmission,
  top_speed = excluded.top_speed,
  acceleration = excluded.acceleration,
  handling = excluded.handling,
  color = excluded.color,
  body_style = excluded.body_style,
  engine_profile = excluded.engine_profile,
  description = excluded.description;
