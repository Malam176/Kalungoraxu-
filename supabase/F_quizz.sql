-- =====================================================================
-- Kalungoraxu — F_quizz.sql : « Signaler une information fausse » (quizz.html)
-- À lancer APRÈS D_admin.sql. N'ouvre aucune lecture aux visiteurs :
--   - un visiteur peut seulement ENVOYER un message, par la fonction signaler_question ;
--   - seul l'administrateur (public.is_admin) peut lire et supprimer.
-- Le message est anonyme : aucun identifiant de visiteur n'est enregistré.
-- Conservation : 6 mois, comme les autres signalements.
-- Retour arrière : voir la fin du fichier.
-- =====================================================================
create table if not exists public.quizz_erreurs (
  id bigint generated always as identity primary key,
  question text not null check (question ~ '^[a-z]{2,20}-[0-9]{1,3}$'),
  intitule text not null check (char_length(intitule) <= 300),
  message text not null check (char_length(message) between 3 and 600),
  created_at timestamptz not null default now()
);
alter table public.quizz_erreurs enable row level security;
revoke all on public.quizz_erreurs from anon, authenticated;
grant select, delete on public.quizz_erreurs to authenticated;

drop policy if exists "quizz_erreurs admin lecture" on public.quizz_erreurs;
drop policy if exists "quizz_erreurs admin suppression" on public.quizz_erreurs;
create policy "quizz_erreurs admin lecture" on public.quizz_erreurs
  for select to authenticated using (public.is_admin());
create policy "quizz_erreurs admin suppression" on public.quizz_erreurs
  for delete to authenticated using (public.is_admin());

create index if not exists quizz_erreurs_date on public.quizz_erreurs (created_at);

create or replace function public.signaler_question(p_question text, p_intitule text, p_message text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_message text := btrim(coalesce(p_message, ''));
begin
  -- Un seul envoi compté à la fois, puis limites contre les envois en masse.
  perform pg_advisory_xact_lock(hashtext('signaler_question'));
  if (select count(*) from public.quizz_erreurs where created_at > now() - interval '1 hour') >= 40
     or (select count(*) from public.quizz_erreurs where created_at > now() - interval '1 day') >= 200 then
    raise exception 'trop de signalements, réessaie plus tard';
  end if;
  -- Le même message déjà reçu pour la même question n'est pas enregistré deux fois.
  if exists (select 1 from public.quizz_erreurs where question = p_question and message = v_message) then
    return;
  end if;
  insert into public.quizz_erreurs (question, intitule, message)
  values (p_question, left(btrim(coalesce(p_intitule, '')), 300), v_message);
end;
$$;
revoke all on function public.signaler_question(text, text, text) from public;
grant execute on function public.signaler_question(text, text, text) to anon, authenticated;

-- Nettoyage quotidien, dans une tâche à part (celle de C n'est pas modifiée).
select cron.unschedule(jobid) from cron.job where jobname = 'kalungoraxu-nettoyage-quizz';
select cron.schedule(
  'kalungoraxu-nettoyage-quizz', '27 4 * * *',
  $$ delete from public.quizz_erreurs where created_at < now() - interval '6 months'; $$
);

-- ---------------------------------------------------------------------
-- Retour arrière (supprime aussi les messages reçus) :
--   select cron.unschedule(jobid) from cron.job where jobname = 'kalungoraxu-nettoyage-quizz';
--   drop function if exists public.signaler_question(text, text, text);
--   drop table if exists public.quizz_erreurs;
-- ---------------------------------------------------------------------
