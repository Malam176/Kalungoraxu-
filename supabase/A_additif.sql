-- =====================================================================
-- Kalungoraxu — A_additif.sql
-- Étape additive : ne casse PAS l'ancien client (policies libres intactes).
-- À exécuter APRÈS relecture, d'abord sur un projet de test.
-- Prérequis dashboard : Authentication > Anonymous sign-ins activé.
-- =====================================================================

-- 1. Salon courant de l'utilisateur connecté.
--    security definer : lit queue sans déclencher les policies de queue
--    (évite la récursion de policy dans le fichier B).
create or replace function public.my_room()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select room_id from public.queue where id = auth.uid();
$$;
revoke all on function public.my_room() from public;
grant execute on function public.my_room() to authenticated;

-- 2. Blocages persistants (remplace le localStorage kal_blocked).
create table if not exists public.blocks (
  blocker uuid not null,
  blocked uuid not null,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked),
  check (blocker <> blocked)
);
alter table public.blocks enable row level security;
-- Aucune policy client : accès uniquement via les fonctions security definer.

-- 3. reports : s'assurer des colonnes utilisées par report_partner().
--    (Schéma de production exact inconnu, voir SCHEMA_ACTUEL.md.)
create table if not exists public.reports (
  id bigint generated always as identity primary key,
  room_id uuid,
  reporter_id uuid,
  reported_id uuid,
  reported_pseudo text,
  reported_eth text,
  created_at timestamptz not null default now()
);
alter table public.reports add column if not exists reported_id uuid;
alter table public.reports enable row level security;

-- 4. find_or_queue réécrite :
--    - retourne aussi partner_id ;
--    - exclut les partenaires bloqués dans les deux sens ;
--    - si auth.uid() est présent, p_id doit lui être égal
--      (l'ancien client sans session continue de fonctionner) ;
--    - même ethnie autorisée (comportement actuel de production).
--    Le type de retour change : drop nécessaire avant create.
drop function if exists public.find_or_queue(uuid, text, text, text);
create function public.find_or_queue(
  p_id uuid, p_pseudo text, p_eth text, p_target text
) returns table (room_id uuid, partner_id uuid, partner_pseudo text, partner_eth text)
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  v_partner public.queue%rowtype;
  v_room uuid := gen_random_uuid();
begin
  if auth.uid() is not null and p_id <> auth.uid() then
    raise exception 'p_id doit correspondre à la session';
  end if;

  -- Nettoyage des attentes fantômes (heartbeat client toutes les 2 s).
  delete from public.queue
   where room_id is null and created_at < now() - interval '45 seconds';

  select q.* into v_partner
    from public.queue q
   where q.room_id is null
     and q.id <> p_id
     and (p_target = 'surprise' or q.eth = p_target)
     and (q.target = 'surprise' or q.target = p_eth)
     and not exists (
       select 1 from public.blocks b
        where (b.blocker = p_id and b.blocked = q.id)
           or (b.blocker = q.id and b.blocked = p_id)
     )
   order by q.created_at
   limit 1
   for update skip locked;

  if found then
    update public.queue set room_id = v_room where id = v_partner.id;
    insert into public.queue (id, pseudo, eth, target, room_id)
    values (p_id, p_pseudo, p_eth, p_target, v_room)
    on conflict (id) do update
      set pseudo = excluded.pseudo, eth = excluded.eth,
          target = excluded.target, room_id = excluded.room_id,
          created_at = now();
    return query select v_room, v_partner.id, v_partner.pseudo, v_partner.eth;
  else
    insert into public.queue (id, pseudo, eth, target, room_id)
    values (p_id, p_pseudo, p_eth, p_target, null)
    on conflict (id) do update
      set pseudo = excluded.pseudo, eth = excluded.eth,
          target = excluded.target, room_id = null, created_at = now();
    return query select null::uuid, null::uuid, null::text, null::text;
  end if;
end;
$$;
revoke all on function public.find_or_queue(uuid, text, text, text) from public;
grant execute on function public.find_or_queue(uuid, text, text, text) to anon, authenticated;

-- 5. Signalement + blocage en une opération, côté serveur.
--    Le partenaire est retrouvé côté serveur (jamais fourni par le client) :
--    d'abord dans queue ; s'il a déjà quitté le salon, via ses messages.
create or replace function public.report_partner(p_room uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  v_me uuid := auth.uid();
  v_pid uuid;
  v_ppseudo text;
  v_peth text;
begin
  if v_me is null then
    raise exception 'session requise';
  end if;
  -- L'appelant doit bien appartenir au salon signalé.
  if not exists (select 1 from public.queue where id = v_me and room_id = p_room) then
    raise exception 'salon invalide';
  end if;

  select id, pseudo, eth into v_pid, v_ppseudo, v_peth
    from public.queue
   where room_id = p_room and id <> v_me
   limit 1;
  if v_pid is null then
    select sender_id, pseudo, eth into v_pid, v_ppseudo, v_peth
      from public.messages
     where room_id = p_room and sender_id <> v_me
     order by created_at desc
     limit 1;
  end if;
  if v_pid is null then
    raise exception 'partenaire introuvable dans ce salon';
  end if;

  insert into public.reports (room_id, reporter_id, reported_id, reported_pseudo, reported_eth)
  values (p_room, v_me, v_pid, v_ppseudo, v_peth);

  insert into public.blocks (blocker, blocked)
  values (v_me, v_pid)
  on conflict do nothing;
end;
$$;
revoke all on function public.report_partner(uuid) from public;
grant execute on function public.report_partner(uuid) to authenticated;

-- 5 bis. Compteurs existants (visits, stats, increment_attempts) : ils étaient
--    ouverts au rôle anon. Un visiteur connecté (session anonyme) a le rôle
--    authenticated : sans cette étape, ses visites et tentatives ne seraient
--    plus comptées, sans aucune erreur visible.
do $$
declare r record;
begin
  for r in select policyname, tablename from pg_policies
            where schemaname = 'public' and tablename in ('visits', 'stats')
              and roles = '{anon}'
  loop
    execute format('alter policy %I on public.%I to anon, authenticated', r.policyname, r.tablename);
  end loop;
  if to_regprocedure('public.increment_attempts()') is not null then
    execute 'grant execute on function public.increment_attempts() to anon, authenticated';
  end if;
end $$;

-- 6. Nettoyage périodique : messages > 7 jours, queue > 24 h.
create extension if not exists pg_cron;
select cron.unschedule(jobid) from cron.job where jobname = 'kalungoraxu-nettoyage';
select cron.schedule(
  'kalungoraxu-nettoyage',
  '17 4 * * *',
  $$
    delete from public.messages where created_at < now() - interval '7 days';
    delete from public.queue    where created_at < now() - interval '24 hours';
  $$
);
