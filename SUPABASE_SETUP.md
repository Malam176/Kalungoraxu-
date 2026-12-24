# Kalungoraxu — configuration Supabase

Mise à jour du 21 décembre 2026. Ce document décrit la configuration **réelle**
en production (projet `amonxnflbvdjwoffcvpx`, région Paris) et la façon de la
recréer à l'identique sur un projet neuf.

> ⚠️ Ne réutilisez jamais l'ancienne version de ce fichier : elle créait des règles
> d'accès ouvertes (« queue libre », « messages libre ») qui laissaient n'importe
> qui lire et écrire tous les messages.

## Comment le chat est protégé

- **Identité** : chaque visiteur reçoit une session anonyme Supabase
  (`signInAnonymously`). Son identifiant (`auth.uid()`) sert d'identité dans le chat.
- **Anti-robots** : la création d'une session exige un jeton Cloudflare Turnstile.
  Sans jeton valide, Supabase refuse la connexion.
- **Salons privés** : seules les deux personnes d'un salon peuvent lire et écrire
  ses messages, et uniquement en leur propre nom (règles RLS du fichier B).
- **Mise en relation** : uniquement via la fonction `find_or_queue`, qui vérifie
  la session et exclut les personnes bloquées. Le client ne peut pas choisir
  son salon.
- **Signalement** : `report_partner` enregistre le signalement et bloque la
  personne côté serveur.
- **Nettoyage automatique** (chaque jour à 05h17, heure de Paris) :
  messages après 7 jours, file d'attente après 24 heures, signalements et
  blocages après 6 mois, sessions anonymes après 30 jours d'inactivité.
  Ces durées doivent rester identiques à la politique de confidentialité du site.

## Fichiers SQL (dossier `supabase/`)

| Fichier | Rôle |
|---|---|
| `0_base.sql` | Tables, compteurs et temps réel. Pour un projet **neuf** uniquement. |
| `A_additif.sql` | Fonctions `my_room`, `find_or_queue`, `report_partner`, table `blocks`. |
| `B_verrouillage.sql` | Règles d'accès privées (salons) et session obligatoire. |
| `C_nettoyage_optionnel.sql` | Nettoyage automatique quotidien (extension `pg_cron`). |
| `D_admin.sql` | Page privée `admin.html` : accès aux signalements réservé à l'adresse inscrite dans `public.admins`. |
| `E_alerte.sql` + `functions/alerte-signalement` | Alerte e-mail à chaque signalement (envoyée par Make, scénario « Kalungoraxu - alerte signalement », depuis le 24 décembre 2026 ; avant : Zapier), sans donnée personnelle dans l'e-mail. |
| `F_quizz.sql` | Quizz : messages « Signaler une information fausse » (table `quizz_erreurs`, fonction `signaler_question`). Appliqué en production le 23 décembre 2026. |
| `G_quizz_stats.sql` + `functions/bilan-du-soir` | Compteur anonyme du quizz (table `quiz_events`, ajout seul, 12 mois) et totaux du jour pour l'e-mail du soir envoyé par Zapier (« Kalungoraxu - bilan du soir »). |
| `H_motif_exclusion.sql` | Motif du signalement, 20 derniers messages de la discussion signalée (lus par l'administrateur seulement) et exclusion du chat (table `exclusions`, 6 mois). À lancer **avant** de publier le site. |
| `I_alerte_quizz.sql` | Alerte e-mail (par Make, même fonction `alerte-signalement`) quand une erreur du quizz est signalée. 10 e-mails par jour au plus ; les messages sont tous enregistrés. Appliqué en production le 24 décembre 2026. |

En production, A, B et C ont été appliqués le 21 décembre 2026 ; les tables de
base existaient déjà.

## Recréer le projet de zéro

1. Créez un projet sur https://supabase.com (gratuit).
2. **Authentication → Sign In / Providers** : activez **Allow anonymous sign-ins**.
3. **SQL Editor** : exécutez, dans cet ordre et un par un,
   `0_base.sql`, `A_additif.sql`, `B_verrouillage.sql`, `C_nettoyage_optionnel.sql`, `D_admin.sql`
   (puis inscrire l'adresse admin dans `public.admins`), `E_alerte.sql`, `F_quizz.sql`, `H_motif_exclusion.sql` et `I_alerte_quizz.sql`.
4. **Settings → API** : copiez l'URL du projet et la clé **publishable / anon**
   (jamais la clé `service_role`) dans `index.html` (`SUPABASE_URL`, `SUPABASE_ANON_KEY`).
5. **CAPTCHA** :
   - Cloudflare → **Turnstile** → widget pour le domaine du site, mode **Managed**.
   - Mettez la **Site Key** (publique) dans `index.html` (`TURNSTILE_SITE_KEY`).
   - Publiez le site **avant** l'étape suivante, sinon plus personne ne pourra se connecter.
   - Supabase → **Authentication → Attack Protection** : activez le CAPTCHA,
     fournisseur **Turnstile by Cloudflare**, collez la **Secret Key**.
6. Testez avec deux appareils : mise en relation, messages en direct dans les
   deux sens, bouton Signaler, et message quand l'autre personne part.

## Secrets

- La **Secret Key** Turnstile et la clé `service_role` Supabase ne doivent jamais
  apparaître dans le code, dans GitHub ni dans une conversation.
- La clé publishable Supabase et la Site Key Turnstile sont publiques par
  conception : c'est normal qu'elles soient dans `index.html`.

## Contrôle rapide en cas de doute

Dans le SQL Editor, aucune règle ouverte ne doit exister sur les tables du chat :

```sql
select tablename, policyname
  from pg_policies
 where schemaname = 'public'
   and tablename in ('queue', 'messages', 'reports')
   and (qual = 'true' or with_check = 'true');
-- Résultat attendu : aucune ligne.
```
