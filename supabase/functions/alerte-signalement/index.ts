// Kalungoraxu — alerte e-mail à chaque nouveau signalement.
// Appelée par le déclencheur public.alerte_signalement (fichier E_alerte.sql).
// Secrets à définir dans Supabase (Edge Functions → Secrets) :
//   RESEND_API_KEY : clé API Resend   |   ALERTE_EMAIL : adresse qui reçoit l'alerte
// L'e-mail ne contient AUCUNE donnée personnelle (ni pseudo, ni ethnie) : seulement
// la date et le lien vers l'espace privé.
// Un même signalement n'est notifié qu'une fois (colonne notified_at) : appeler
// cette fonction à la main ne permet pas d'envoyer d'e-mails supplémentaires.
import { createClient } from "jsr:@supabase/supabase-js@2";

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("ok");

  let id: unknown;
  try { id = (await req.json()).report_id; } catch { return new Response("requête invalide", { status: 400 }); }
  if (!Number.isInteger(id)) return new Response("requête invalide", { status: 400 });

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  // Réserve le signalement : seul le premier appel le marque comme notifié.
  const { data: claimed, error } = await sb.from("reports")
    .update({ notified_at: new Date().toISOString() })
    .eq("id", id).is("notified_at", null)
    .select("id, created_at");
  if (error) return new Response("erreur base", { status: 500 });
  if (!claimed || claimed.length === 0) return new Response("déjà notifié");

  const release = () => sb.from("reports").update({ notified_at: null }).eq("id", id);
  const key = Deno.env.get("RESEND_API_KEY");
  const to = Deno.env.get("ALERTE_EMAIL");
  if (!key || !to) { await release(); return new Response("configuration manquante", { status: 500 }); }

  const date = new Date(claimed[0].created_at).toLocaleString("fr-FR", { timeZone: "Europe/Paris", dateStyle: "full", timeStyle: "short" });
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: "Kalungoraxu <onboarding@resend.dev>",
      to: [to],
      subject: "Nouveau signalement sur Kalungoraxu",
      text: `Un signalement a été déposé le ${date}.\n\nPour le consulter et décider de la suite :\nhttps://kalungoraxu.vercel.app/admin.html\n`,
    }),
  });
  if (!res.ok) { await release(); return new Response("envoi échoué", { status: 502 }); }
  return new Response("envoyé");
});
