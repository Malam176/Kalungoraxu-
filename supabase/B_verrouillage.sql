-- =====================================================================
-- Kalungoraxu — B_verrouillage.sql
-- À exécuter UNIQUEMENT après : A_additif.sql en production, client avec
-- auth anonyme fusionné et chat vérifié. Après ce fichier, l'ancien
-- client (sans session) ne peut plus utiliser le chat.
-- =====================================================================

-- 1. Retirer les policies ouvertes.
--    ⚠️ Vérifier les noms réels avant exécution (voir SCHEMA_ACTUEL.md) :
--    select policyname from pg_policies
--     where schemaname = 'public' and tablename in ('queue','messages','reports');
do $$
declare r record;
begin
  for r in select policyname, tablename from pg_policies
            where schemaname = 'public' and tablename in ('queue', 'messages', 'reports')
  loop
    execute format('drop policy %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

alter table public.queue enable row level security;
alter table public.messages enable row level security;
alter table public.reports enable row level security;

-- 2. queue : chacun ne voit et ne modifie que sa ligne, plus la ligne du
--    partenaire de son salon (pseudo/ethnie affichés, polling de match).
create policy "queue insert soi" on public.queue
  for insert to authenticated
  with check (id = auth.uid());
create policy "queue update soi" on public.queue
  for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
create policy "queue delete soi" on public.queue
  for delete to authenticated
  using (id = auth.uid());
-- Le client ne choisit jamais son salon : seul le heartbeat (created_at) est
-- autorisé en écriture directe ; la création de salon passe par find_or_queue().
revoke insert, update on public.queue from anon, authenticated;
grant update (created_at) on public.queue to authenticated;

create policy "queue select soi ou salon" on public.queue
  for select to authenticated
  using (id = auth.uid() or (room_id is not null and room_id = public.my_room()));

-- 3. messages : lecture et écriture limitées à son salon, en son nom.
--    Aucun update/delete côté client (nettoyage par pg_cron, fichier A).
create policy "messages select salon" on public.messages
  for select to authenticated
  using (room_id = public.my_room());
create policy "messages insert salon" on public.messages
  for insert to authenticated
  with check (
    sender_id = auth.uid()
    and room_id = public.my_room()
    and char_length(text) <= 1000
  );

-- 4. reports : dépôt en son nom seulement, aucune lecture côté client.
--    (Le client passe par report_partner() ; cette policy couvre un
--    éventuel insert direct sans ouvrir la lecture.)
create policy "reports insert soi" on public.reports
  for insert to authenticated
  with check (reporter_id = auth.uid());

-- 5. find_or_queue : session obligatoire, p_id = auth.uid() sans exception.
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

-- 6. Realtime : postgres_changes sur messages filtré par room_id.
--    Supabase applique les policies RLS aux événements Realtime pour les
--    utilisateurs authentifiés : chaque client ne reçoit que les INSERT
--    de son salon (policy "messages select salon"). Le client doit avoir
--    sa session anonyme établie avant de s'abonner (c'est le cas : auth
--    au chargement, abonnement à l'entrée dans le salon).
--    S'assurer que messages est bien dans la publication (idempotent) :
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
     where pubname = 'supabase_realtime'
       and schemaname = 'public' and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;
end $$;
-- À TESTER sur le projet de test avec deux appareils avant production :
-- envoi/réception en direct, et un troisième compte ne recevant rien.
