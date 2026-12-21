-- =====================================================================
-- Kalungoraxu — D_admin.sql : page privée des signalements (admin.html)
-- À lancer APRÈS A, B et C. N'ouvre rien aux visiteurs : seul un compte
-- e-mail confirmé, inscrit dans public.admins, peut lire et supprimer
-- les signalements et les blocages.
-- =====================================================================

create table if not exists public.admins (
  email text primary key
);
alter table public.admins enable row level security;
-- Aucune règle client : la liste des admins n'est lisible par personne côté site.

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
      from auth.users u
      join public.admins a on lower(a.email) = lower(u.email)
     where u.id = auth.uid()
       and u.email_confirmed_at is not null
       and coalesce(u.is_anonymous, false) = false
  );
$$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

drop policy if exists "reports admin lecture" on public.reports;
drop policy if exists "reports admin suppression" on public.reports;
drop policy if exists "blocks admin lecture" on public.blocks;
drop policy if exists "blocks admin suppression" on public.blocks;

create policy "reports admin lecture" on public.reports
  for select to authenticated using (public.is_admin());
create policy "reports admin suppression" on public.reports
  for delete to authenticated using (public.is_admin());
create policy "blocks admin lecture" on public.blocks
  for select to authenticated using (public.is_admin());
create policy "blocks admin suppression" on public.blocks
  for delete to authenticated using (public.is_admin());

-- Adresse de l'administrateur (doit être celle du compte Supabase du propriétaire,
-- seule adresse à laquelle Supabase envoie les liens de connexion sans SMTP personnalisé).
-- insert into public.admins (email) values ('ADRESSE@exemple.com') on conflict do nothing;
