// Kalungoraxu — totaux du jour pour l'e-mail du soir (Zapier, « Kalungoraxu - bilan du soir »).
// Lecture seule. Ne renvoie que des sommes (visites, recherches, quizz) : ni pseudo,
// ni message, ni identifiant, ni origine d'une personne. Voir public.bilan_site (G_quizz_stats.sql).
import { createClient } from "jsr:@supabase/supabase-js@2";

Deno.serve(async (req) => {
  if (req.method !== "GET") return new Response("lecture seule", { status: 405 });
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data, error } = await sb.rpc("bilan_site");
  if (error) return new Response("erreur base", { status: 500 });
  return Response.json(data, { headers: { "Cache-Control": "public, max-age=60" } });
});
