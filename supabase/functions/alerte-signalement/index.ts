// Kalungoraxu — alerte e-mail à chaque nouveau signalement.
// Appelée par le déclencheur public.alerte_signalement (fichier E_alerte.sql).
// Transmet la date à Zapier (« Kalungoraxu - alerte signalement »), qui envoie l'e-mail.
// ⚠️ L'adresse Zapier n'est écrite que dans la version déployée, jamais dans ce dépôt public.
// Avant de redéployer : la remettre, ou créer le secret ALERTE_WEBHOOK_URL dans Supabase.
// Rien de personnel n'est transmis (ni pseudo, ni ethnie, ni message).
// Un même signalement n'est notifié qu'une fois (colonne notified_at) : appeler
// cette fonction à la main ne permet pas d'envoyer d'e-mails supplémentaires.
import { createClient } from "jsr:@supabase/supabase-js@2";

const WEBHOOK = Deno.env.get("ALERTE_WEBHOOK_URL") ?? "";

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("ok");

  let id: unknown;
  try { id = (await req.json()).report_id; } catch { return new Response("requête invalide", { status: 400 }); }
  if (!Number.isInteger(id)) return new Response("requête invalide", { status: 400 });
  if (!WEBHOOK) return new Response("configuration manquante", { status: 500 });

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  // Réserve le signalement : seul le premier appel le marque comme notifié.
  const { data: claimed, error } = await sb.from("reports")
    .update({ notified_at: new Date().toISOString() })
    .eq("id", id).is("notified_at", null)
    .select("id, created_at");
  if (error) return new Response("erreur base", { status: 500 });
  if (!claimed || claimed.length === 0) return new Response("déjà notifié");

  const release = () => sb.from("reports").update({ notified_at: null }).eq("id", id);
  const date = new Date(claimed[0].created_at).toLocaleString("fr-FR", { timeZone: "Europe/Paris", dateStyle: "full", timeStyle: "short" });
  try {
    const res = await fetch(WEBHOOK, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date }),
    });
    if (!res.ok) { await release(); return new Response("envoi échoué", { status: 502 }); }
  } catch { await release(); return new Response("envoi échoué", { status: 502 }); }
  return new Response("envoyé");
});
