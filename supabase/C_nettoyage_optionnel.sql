-- =====================================================================
-- C : nettoyage automatique des anciennes données (à lancer À PART, après A et B).
-- Durées (à garder identiques au texte de confidentialité du site) :
--   messages : 7 jours | file d'attente : 24 h | signalements et blocages : 6 mois
--   identifiants de session anonymes : supprimés après 30 jours d'inactivité
-- Nécessite l'extension pg_cron. Si elle échoue, A et B restent valables.
-- =====================================================================
create extension if not exists pg_cron;
select cron.unschedule(jobid) from cron.job where jobname = 'kalungoraxu-nettoyage';
select cron.schedule(
  'kalungoraxu-nettoyage',
  '17 4 * * *',
  $$
    delete from public.messages where created_at < now() - interval '7 days';
    delete from public.queue    where created_at < now() - interval '24 hours';
    delete from public.reports  where created_at < now() - interval '6 months';
    delete from public.blocks   where created_at < now() - interval '6 months';
    delete from auth.users u
     where u.is_anonymous
       and u.created_at < now() - interval '30 days'
       and not exists (
         select 1 from auth.sessions s
          where s.user_id = u.id
            and coalesce(s.refreshed_at, s.updated_at, s.created_at) > now() - interval '30 days'
       );
  $$
);
