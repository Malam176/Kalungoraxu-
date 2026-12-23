-- =====================================================================
-- E_quizz_stats.sql — Compteur anonyme du quizz
-- À exécuter UNE FOIS par Malamini dans Supabase : SQL Editor > New query,
-- coller tout ce fichier, puis Run. À faire AVANT ou APRÈS la mise en
-- ligne du code : si la table n'existe pas encore, le quizz marche
-- quand même (le compteur échoue en silence).
--
-- Ce qui est enregistré, et rien d'autre :
--   evenement : 'ouvert' (page du quizz ouverte), 'commencee', 'terminee'
--   ethnie    : le peuple choisi (ex. 'soninke'), jamais un pseudo
--   score     : le score sur 10, seulement pour 'terminee'
--   mode      : 'seul' ou 'direct' (l'un contre l'autre), jamais pour 'ouvert'
-- Aucun pseudo, aucune adresse IP, aucun identifiant de joueur :
-- la table n'a tout simplement pas de colonne pour ça.
--
-- Sécurité (RLS) : la clé publique du site peut seulement AJOUTER une
-- ligne. Personne ne peut lire, modifier ou effacer les résultats
-- depuis le site. L'éditeur lit les totaux dans le tableau de bord
-- Supabase (Table Editor, ou les requêtes d'exemple tout en bas).
-- =====================================================================

create table if not exists public.quiz_events (
    id         bigint generated always as identity primary key,
    created_at timestamptz not null default now(),
    evenement  text not null check (evenement in ('ouvert', 'commencee', 'terminee')),
    ethnie     text,
    score      smallint check (score is null or (score >= 0 and score <= 10)),
    mode       text check (mode is null or mode in ('seul', 'direct'))
);

alter table public.quiz_events enable row level security;

-- On repart proprement : aucune lecture, modification ou suppression
-- n'est accordée à la clé publique, seulement l'ajout.
revoke all on table public.quiz_events from anon, authenticated;
grant insert on table public.quiz_events to anon, authenticated;

drop policy if exists "quizz_compteur_ajout_seul" on public.quiz_events;
create policy "quizz_compteur_ajout_seul"
    on public.quiz_events
    for insert
    to anon, authenticated
    with check (true);

-- =====================================================================
-- Pour lire les totaux (éditeur seulement, dans le SQL Editor) :
--
-- Ouvertures / parties commencées / parties terminées :
--   select evenement, count(*) from public.quiz_events group by evenement;
--
-- Parties terminées et score moyen par ethnie :
--   select ethnie, count(*) as parties, round(avg(score), 1) as score_moyen
--   from public.quiz_events where evenement = 'terminee'
--   group by ethnie order by parties desc;
--
-- Par jour :
--   select date(created_at) as jour, evenement, count(*)
--   from public.quiz_events group by jour, evenement order by jour desc;
-- =====================================================================
