-- =====================================================================
-- Kalungoraxu — G_quizz_stats.sql : compteur anonyme du quizz + bilan du soir
-- À lancer APRÈS F_quizz.sql. Si la table n'existe pas encore, le quizz
-- marche quand même (le compteur échoue en silence).
--
-- Ce qui est enregistré, et rien d'autre :
--   evenement : 'ouvert' (page ouverte), 'commencee', 'terminee'
--   ethnie    : le THÈME du quizz joué (ex. 'soninkes'), jamais l'origine du joueur
--   score     : sur 10, seulement pour 'terminee'
--   mode      : 'seul' ou 'direct'
-- Aucun pseudo, aucune adresse IP, aucun identifiant : pas de colonne pour ça.
-- Sécurité : la clé publique peut seulement AJOUTER une ligne.
-- Conservation : 12 mois (comme dans la politique de confidentialité du site).
-- Retour arrière : voir la fin du fichier.
-- =====================================================================
create table if not exists public.quiz_events (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  evenement  text not null check (evenement in ('ouvert', 'commencee', 'terminee')),
  ethnie     text check (ethnie ~ '^[a-z]{2,20}$'),
  score      smallint check (score between 0 and 10),
  mode       text check (mode in ('seul', 'direct')),
  constraint quiz_events_coherence check (
    case evenement
      when 'ouvert'    then ethnie is null and score is null and mode is null
      when 'commencee' then ethnie is not null and score is null and mode is not null
      else                  ethnie is not null and score is not null and mode is not null
    end)
);
alter table public.quiz_events enable row level security;

-- Ajout seulement, et seulement ces colonnes : la date est toujours celle du serveur.
revoke all on table public.quiz_events from anon, authenticated;
grant insert (evenement, ethnie, score, mode) on table public.quiz_events to anon, authenticated;
drop policy if exists "quizz_compteur_ajout_seul" on public.quiz_events;
create policy "quizz_compteur_ajout_seul" on public.quiz_events
  for insert to anon, authenticated with check (true);

create index if not exists quiz_events_date on public.quiz_events (created_at);

-- Totaux du jour (heure de Paris) pour l'e-mail du soir : uniquement des sommes.
-- Réservée au serveur (fonction Edge « bilan-du-soir »).
create or replace function public.bilan_site()
returns json
language sql
stable
security definer
set search_path = public
as $$
  with j as (select date_trunc('day', now() at time zone 'Europe/Paris') as d),
  b as (select d at time zone 'Europe/Paris' as jour, (d - interval '1 day') at time zone 'Europe/Paris' as hier from j),
  q as (select e.* from public.quiz_events e, b where e.created_at >= b.jour)
  select json_build_object(
    'visites_jour', (select count(*) from public.visits v, b where v.created_at >= b.jour),
    'visites_hier', (select count(*) from public.visits v, b where v.created_at >= b.hier and v.created_at < b.jour),
    'recherches_total', (select value from public.stats where key = 'attempts'),
    'quizz_ouverts', (select count(*) from q where evenement = 'ouvert'),
    'quizz_commences', (select count(*) from q where evenement = 'commencee'),
    'quizz_termines', (select count(*) from q where evenement = 'terminee'),
    'quizz_termines_direct', (select count(*) from q where evenement = 'terminee' and mode = 'direct'),
    'quizz_score_moyen', (select round(avg(score), 1) from q where evenement = 'terminee'),
    'quizz_theme', (select ethnie from q where evenement = 'commencee' group by ethnie order by count(*) desc, ethnie limit 1)
  );
$$;
revoke all on function public.bilan_site() from public, anon, authenticated;
grant execute on function public.bilan_site() to service_role;

-- Nettoyage quotidien.
select cron.unschedule(jobid) from cron.job where jobname = 'kalungoraxu-nettoyage-compteur';
select cron.schedule(
  'kalungoraxu-nettoyage-compteur', '37 4 * * *',
  $$ delete from public.quiz_events where created_at < now() - interval '12 months'; $$
);

-- ---------------------------------------------------------------------
-- Retour arrière (supprime aussi les chiffres) :
--   select cron.unschedule(jobid) from cron.job where jobname = 'kalungoraxu-nettoyage-compteur';
--   drop function if exists public.bilan_site();
--   drop table if exists public.quiz_events;
-- ---------------------------------------------------------------------
