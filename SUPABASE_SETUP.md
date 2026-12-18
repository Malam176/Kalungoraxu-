# Kalungoraxu — activer le chat réel (Supabase, gratuit)

Le site ne contient plus aucun élément fictif : pas de faux compteur,
pas de partenaire simulé. Le chat réel passe par Supabase (gratuit).

## Étapes (5 minutes)

1. Va sur https://supabase.com et crée un compte (gratuit).
2. Crée un nouveau projet, par exemple `kalungoraxu`.
3. Dans le menu de gauche, ouvre **SQL Editor**, colle tout le SQL
   ci-dessous, puis clique sur **Run**.
4. Va dans **Settings → API** et copie :
   - **Project URL** (ex. `https://xxxx.supabase.co`)
   - **anon public key** (la clé publique, pas la `service_role`)
5. Envoie ces deux valeurs à Muse, ou colle-les dans `index.html`
   aux lignes `SUPABASE_URL` et `SUPABASE_ANON_KEY`.

C'est tout : le compteur « en direct » affichera le vrai nombre de
visiteurs connectés, et « Lancer la discussion » mettra en relation
de vraies personnes.

## SQL à exécuter

```sql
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

alter table public.queue enable row level security;
alter table public.messages enable row level security;

create policy "queue libre" on public.queue
  for all using (true) with check (true);
create policy "messages libre" on public.messages
  for all using (true) with check (true);

alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.queue;

-- Mise en relation atomique : trouve un cousin en attente ou entre en file.
create or replace function public.find_or_queue(
  p_id uuid, p_pseudo text, p_eth text, p_target text
) returns table (room_id uuid, partner_pseudo text, partner_eth text)
language plpgsql security definer as $$
declare
  v_partner public.queue%rowtype;
  v_room uuid := gen_random_uuid();
begin
  -- Nettoyage des attentes de plus de 10 minutes
  delete from public.queue
   where room_id is null and created_at < now() - interval '10 minutes';

  select * into v_partner from public.queue
   where room_id is null
     and id <> p_id
     and eth <> p_eth
     and (p_target = 'surprise' or eth = p_target)
     and (target = 'surprise' or target = p_eth)
   order by created_at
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
    return query select v_room, v_partner.pseudo, v_partner.eth;
  else
    insert into public.queue (id, pseudo, eth, target, room_id)
    values (p_id, p_pseudo, p_eth, p_target, null)
    on conflict (id) do update
      set pseudo = excluded.pseudo, eth = excluded.eth,
          target = excluded.target, room_id = null, created_at = now();
    return query select null::uuid, null::text, null::text;
  end if;
end;
$$;
```

## Notes

- Les politiques ci-dessus sont ouvertes (chat public anonyme).
  Pour durcir plus tard : comptes utilisateurs, modération,
  signalement, suppression automatique des messages anciens.
- Le plan gratuit de Supabase suffit largement pour démarrer.
