-- =====================================================================
-- Kalungoraxu — H_motif_exclusion.sql
-- 1) motif choisi au moment de signaler, avec les 20 derniers messages de la
-- discussion signalée (lisibles par l'administrateur seulement) ; 2) exclusion d'une personne du
-- chat depuis admin.html. À lancer APRÈS A, B, C, D et E, et AVANT de publier
-- le site : l'ancienne version du site continue de marcher avec ce fichier.
-- Retour arrière : bloc en commentaire à la fin.
-- =====================================================================
begin;

-- 1. Motif du signalement (vide pour les anciens signalements).
alter table public.reports add column if not exists motif text;
alter table public.reports drop constraint if exists reports_motif_valide;
alter table public.reports add constraint reports_motif_valide
  check (motif is null or motif in ('insultes','haine','harcelement','sexuel','arnaque','mineur','autre'));

-- Extrait : [{"signalee": true|false, "texte": "...", "date": "..."}], du plus ancien
-- au plus récent. Effacé avec le signalement (6 mois au plus).
alter table public.reports add column if not exists extrait jsonb;

-- Le site signale uniquement par report_partner(), qui vérifie le salon.
-- L'écriture directe permettrait de fabriquer de faux signalements.
drop policy if exists "reports insert soi" on public.reports;

drop function if exists public.report_partner(uuid);
create or replace function public.report_partner(p_room uuid, p_motif text default null)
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
  v_extrait jsonb;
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

  select jsonb_agg(jsonb_build_object('signalee', m.sender_id = v_pid, 'texte', m.text, 'date', m.created_at) order by m.id)
    into v_extrait
    from (select id, sender_id, text, created_at from public.messages
           where room_id = p_room order by id desc limit 20) m;

  insert into public.reports (room_id, reporter_id, reported_id, reported_pseudo, reported_eth, motif, extrait)
  values (p_room, v_me, v_pid, v_ppseudo, v_peth, p_motif, v_extrait);

  insert into public.blocks (blocker, blocked)
  values (v_me, v_pid)
  on conflict do nothing;
end;
$$;
revoke all on function public.report_partner(uuid, text) from public, anon;
grant execute on function public.report_partner(uuid, text) to authenticated;

-- 2. Personnes exclues du chat (identifiant anonyme seulement).
create table if not exists public.exclusions (
  person uuid primary key,
  created_at timestamptz not null default now()
);
alter table public.exclusions enable row level security;
revoke all on public.exclusions from anon, authenticated;
grant select, delete on public.exclusions to authenticated;
drop policy if exists "exclusions admin lecture" on public.exclusions;
drop policy if exists "exclusions admin suppression" on public.exclusions;
create policy "exclusions admin lecture" on public.exclusions
  for select to authenticated using (public.is_admin());
create policy "exclusions admin suppression" on public.exclusions
  for delete to authenticated using (public.is_admin());

-- Exclure : réservé à l'administrateur. Coupe aussi la discussion en cours
-- (sans ligne dans queue, la personne ne peut plus lire ni écrire de message).
create or replace function public.exclure(p_person uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'réservé à l''administrateur';
  end if;
  insert into public.exclusions (person) values (p_person) on conflict do nothing;
  delete from public.queue where id = p_person;
end;
$$;
revoke all on function public.exclure(uuid) from public, anon;
grant execute on function public.exclure(uuid) to authenticated;

-- 3. Mise en relation : identique au fichier B, plus le refus des personnes exclues.
create or replace function public.find_or_queue(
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
  if auth.uid() is null or p_id <> auth.uid() then
    raise exception 'session requise : p_id doit correspondre à la session';
  end if;
  if exists (select 1 from public.exclusions where person = p_id) then
    raise exception 'acces_suspendu';
  end if;

  delete from public.queue
   where room_id is null and created_at < now() - interval '45 seconds';

  select q.* into v_partner
    from public.queue q
   where q.room_id is null
     and q.id <> p_id
     and (q.eth <> p_eth or p_target = q.eth or q.target = p_eth)
     and (p_target = 'surprise' or q.eth = p_target)
     and (q.target = 'surprise' or q.target = p_eth)
     and not exists (
       select 1 from public.blocks b
        where (b.blocker = p_id and b.blocked = q.id)
           or (b.blocker = q.id and b.blocked = p_id)
     )
     and not exists (select 1 from public.exclusions x where x.person = q.id)
   order by q.created_at
   limit 1
   for update skip locked;

  if found then
    update public.queue set room_id = v_room, created_at = now() where id = v_partner.id;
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
revoke all on function public.find_or_queue(uuid, text, text, text) from public, anon;
grant execute on function public.find_or_queue(uuid, text, text, text) to authenticated;

commit;

-- 4. Exclusions levées automatiquement après 6 mois (pg_cron, fichier C).
select cron.unschedule(jobid) from cron.job where jobname = 'kalungoraxu-nettoyage-exclusions';
select cron.schedule('kalungoraxu-nettoyage-exclusions', '27 4 * * *',
  $$ delete from public.exclusions where created_at < now() - interval '6 months'; $$);

-- Retour arrière :
--   select cron.unschedule('kalungoraxu-nettoyage-exclusions');
--   relancer la partie 5 de B_verrouillage.sql (find_or_queue) ;
--   drop function public.exclure(uuid); drop table public.exclusions;
--   Les colonnes motif et extrait et report_partner(uuid, text) peuvent rester : l'ancien site marche avec.
