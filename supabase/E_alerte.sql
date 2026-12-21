-- =====================================================================
-- Kalungoraxu — E_alerte.sql : alerte e-mail à chaque signalement.
-- Prérequis : la fonction Edge « alerte-signalement » déployée, avec les secrets
-- RESEND_API_KEY et ALERTE_EMAIL. Une alerte qui échoue ne bloque JAMAIS
-- l'enregistrement du signalement.
-- =====================================================================
create extension if not exists pg_net;

alter table public.reports add column if not exists notified_at timestamptz;

create or replace function public.alerte_signalement()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  begin
    perform net.http_post(
      url     := 'https://amonxnflbvdjwoffcvpx.supabase.co/functions/v1/alerte-signalement',
      body    := jsonb_build_object('report_id', new.id),
      headers := '{"Content-Type": "application/json"}'::jsonb
    );
  exception when others then
    null; -- l'alerte est facultative : le signalement est enregistré quoi qu'il arrive
  end;
  return new;
end;
$$;
revoke all on function public.alerte_signalement() from public, anon, authenticated;

drop trigger if exists alerte_signalement on public.reports;
create trigger alerte_signalement
  after insert on public.reports
  for each row execute function public.alerte_signalement();
