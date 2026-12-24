// Kalungoraxu — alerte e-mail à chaque nouveau signalement (chat ou quizz).
// Appelée par les déclencheurs alerte_signalement (E_alerte.sql) et alerte_quizz (I_alerte_quizz.sql).
// Transmet l'origine (chat ou quizz) et la date à Make (« Kalungoraxu - alerte signalement »), qui envoie l'e-mail.
// ⚠️ L'adresse Make n'est écrite que dans la version déployée, jamais dans ce dépôt public.
// Avant de redéployer : la remettre, ou créer le secret ALERTE_WEBHOOK_URL dans Supabase.
// Rien de personnel n'est transmis (ni pseudo, ni ethnie, ni message).
// Un même signalement n'est notifié qu'une fois (colonne notified_at) : appeler
// cette fonction à la main ne permet pas d'envoyer d'e-mails supplémentaires.
import { createClient } from "jsr:@supabase/supabase-js@2";

const WEBHOOK = Deno.env.get("ALERTE_WEBHOOK_URL") ?? "";
const MAX_QUIZZ_PAR_JOUR = 10; // le quizz est ouvert sans connexion : on limite les e-mails, pas les messages

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("ok");

  let corps: { report_id?: unknown; quizz_id?: unknown };
  try { corps = await req.json(); } catch { return new Response("requête invalide", { status: 400 }); }
  const quizz = corps?.quizz_id !== undefined;
  const id = quizz ? corps.quizz_id : corps?.report_id;
  if (!Number.isInteger(id)) return new Response("requête invalide", { status: 400 });
  if (!WEBHOOK) return new Response("configuration manquante", { status: 500 });
  const table = quizz ? "quizz_erreurs" : "reports";

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  if (quizz) {
    const { count, error } = await sb.from(table).select("id", { count: "exact", head: true })
      .gt("notified_at", new Date(Date.now() - 24 * 3600 * 1000).toISOString());
    if (error) return new Response("erreur base", { status: 500 });
    if ((count ?? 0) >= MAX_QUIZZ_PAR_JOUR) return new Response("limite du jour atteinte");
  }

  // Réserve le signalement : seul le premier appel le marque comme notifié.
  const { data: claimed, error } = await sb.from(table)
    .update({ notified_at: new Date().toISOString() })
    .eq("id", id).is("notified_at", null)
    .select("id, created_at");
  if (error) return new Response("erreur base", { status: 500 });
  if (!claimed || claimed.length === 0) return new Response("déjà notifié");

  const release = () => sb.from(table).update({ notified_at: null }).eq("id", id);
  const date = new Date(claimed[0].created_at).toLocaleString("fr-FR", { timeZone: "Europe/Paris", dateStyle: "full", timeStyle: "short" });
  const quoi = quizz ? "erreur signalée dans le quizz" : "signalement dans le chat";
  try {
    const res = await fetch(WEBHOOK, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quoi, date }),
    });
    if (!res.ok) { await release(); return new Response("envoi échoué", { status: 502 }); }
  } catch { await release(); return new Response("envoi échoué", { status: 502 }); }
  return new Response("envoyé");
});
