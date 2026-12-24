-- =====================================================================
-- Kalungoraxu — I_alerte_quizz.sql : alerte e-mail quand une erreur du quizz
-- est signalée (comme E_alerte.sql pour le chat). N'efface rien.
-- Prérequis : F_quizz.sql, E_alerte.sql, et la fonction Edge
-- « alerte-signalement » à jour. Une alerte qui échoue ne bloque JAMAIS
-- l'enregistrement du message.
-- Retour arrière : drop trigger alerte_quizz on public.quizz_erreurs;
-- =====================================================================
alter table public.quizz_erreurs add column if not exists notified_at timestamptz;

create or replace function public.alerte_quizz()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  begin
    perform net.http_post(
      url     := 'https://amonxnflbvdjwoffcvpx.supabase.co/functions/v1/alerte-signalement',
      body    := jsonb_build_object('quizz_id', new.id),
      headers := '{"Content-Type": "application/json"}'::jsonb
    );
  exception when others then
    null; -- l'alerte est facultative : le message est enregistré quoi qu'il arrive
  end;
  return new;
end;
$$;
revoke all on function public.alerte_quizz() from public, anon, authenticated;

create or replace trigger alerte_quizz
  after insert on public.quizz_erreurs
  for each row execute function public.alerte_quizz();
