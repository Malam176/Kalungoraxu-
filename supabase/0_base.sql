-- =====================================================================
-- Kalungoraxu — 0_base.sql
-- Tables de base, pour un projet Supabase NEUF uniquement.
-- Ordre complet : 0_base.sql → A_additif.sql → B_verrouillage.sql → C_nettoyage_optionnel.sql
-- (voir SUPABASE_SETUP.md). Ne contient AUCUNE règle d'accès ouverte :
-- les accès à queue / messages / reports sont définis par B.
-- =====================================================================

create table if not exists public.queue (
  id uuid primary key,
  pseudo text not null,
  eth text not null,
  target text not null default 'surprise',
  room_id uuid,
  created_at timestamptz not null default now()
);

create table if not exists public.messages (
  id bigint generated always as identity primary key,
  room_id uuid not null,
  sender_id uuid not null,
  pseudo text not null,
  eth text not null,
  text text not null check (char_length(text) <= 1000),
  created_at timestamptz not null default now()
);

create table if not exists public.reports (
  id bigint generated always as identity primary key,
  room_id uuid,
  reporter_id uuid,
  reported_id uuid,
  reported_pseudo text,
  reported_eth text,
  created_at timestamptz not null default now()
);

-- Compteurs anonymes (visites et tentatives de discussion)
create table if not exists public.visits (
  id bigint generated always as identity primary key,
  created_at timestamptz default now()
);
create table if not exists public.stats (
  key text primary key,
  value bigint not null default 0
);
insert into public.stats (key, value) values ('attempts', 0) on conflict (key) do nothing;

alter table public.queue    enable row level security;
alter table public.messages enable row level security;
alter table public.reports  enable row level security;
alter table public.visits   enable row level security;
alter table public.stats    enable row level security;

create policy "insert visits" on public.visits
  for insert to anon, authenticated with check (true);
create policy "read visits" on public.visits
  for select to anon, authenticated using (true);
create policy "stats lecture publique" on public.stats
  for select to anon, authenticated using (true);

create or replace function public.increment_attempts()
returns void
language sql
security definer
set search_path = public
as $$
  update public.stats set value = value + 1 where key = 'attempts';
$$;
grant execute on function public.increment_attempts() to anon, authenticated;

-- Temps réel : messages du salon et file d'attente
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime'
                  and schemaname = 'public' and tablename = 'messages') then
    alter publication supabase_realtime add table public.messages;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime'
                  and schemaname = 'public' and tablename = 'queue') then
    alter publication supabase_realtime add table public.queue;
  end if;
end $$;
