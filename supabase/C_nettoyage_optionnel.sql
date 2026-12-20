-- C (optionnel, à lancer à part) : nettoyage automatique des anciennes données.
-- Nécessite l'extension pg_cron (Database > Extensions). Si elle échoue, A et B restent valables.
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
