# Kalungoraxu — schéma Supabase reconstitué (étape 0)

> Reconstitué le 2026-12-20 depuis `SUPABASE_SETUP.md`, `index.html` et
> l'historique du projet. **Aucun accès direct à la base de production n'a été
> fait pour ce document** : les points marqués ⚠️ sont à confirmer dans le
> SQL Editor / Table Editor Supabase avant d'exécuter quoi que ce soit.

Projet : `amonxnflbvdjwoffcvpx` (région Paris eu-west-3), clé publique
« publishable » dans `index.html`.

## Tables

### `queue` (file d'attente / salons)
| colonne | type | notes |
|---|---|---|
| id | uuid PK | identifiant visiteur (aujourd'hui `crypto.randomUUID()` côté client, change à chaque chargement) |
| pseudo | text not null | |
| eth | text not null | id d'ethnie |
| target | text not null default 'surprise' | ethnie recherchée |
| room_id | uuid null | null = en attente |
| created_at | timestamptz default now() | heartbeat client toutes les 2 s pendant l'attente |

RLS activée, policy **« queue libre » `for all using(true) with check(true)`**
→ lecture/écriture/suppression publiques avec la clé publique. ⚠️ nom exact
de la policy à confirmer.

### `messages`
| colonne | type | notes |
|---|---|---|
| id | bigint identity PK | |
| room_id | uuid not null | |
| sender_id | uuid not null | |
| pseudo | text not null | |
| eth | text not null | |
| text | text not null, check char_length ≤ 1000 | |
| created_at | timestamptz default now() | |

RLS activée, policy **« messages libre » `for all using(true) with check(true)`**
→ tous les messages lisibles publiquement. ⚠️ nom exact à confirmer.

### `reports` (signalements)
⚠️ Créée hors `SUPABASE_SETUP.md`, schéma exact inconnu. Le client insère
`{room_id, reporter_id, reported_pseudo, reported_eth}` ; il existe donc au
minimum ces colonnes (types supposés uuid/uuid/text/text), probablement un
`id` et un `created_at`. Policies inconnues ⚠️.

### `visits` (compteur de visites, ajouté 2026-12-20)
`id` (identity), `created_at timestamptz`. RLS activée, policies anonymes
insert + select (une ligne par chargement de page).

### `stats` (compteur de tentatives, ajouté 2026-12-20)
`key text PK`, `value bigint` ; ligne `('attempts', 0)`. RLS activée, policy
select publique pour anon. Écriture uniquement via `increment_attempts()`.

## Fonctions

### `find_or_queue(p_id uuid, p_pseudo text, p_eth text, p_target text)`
`security definer`, retourne `table(room_id uuid, partner_pseudo text, partner_eth text)`.
Logique (version `SUPABASE_SETUP.md`) : supprime les attentes anciennes,
cherche un partenaire en attente compatible (cible réciproque), verrouille
`for update skip locked`, crée un `room_id`, met à jour les deux lignes ;
sinon insère/actualise l'appelant en attente et retourne `room_id = null`.

⚠️ Écarts connus entre le fichier et la production :
- le fichier exclut la même ethnie (`eth <> p_eth`) alors que la production
  l'autorise (décision de Malamini, test Soninké/Soninké validé) ;
- nettoyage des fantômes : 10 minutes dans le fichier, **45 secondes**
  rapportées en production (heartbeat client toutes les 2 s).

### `increment_attempts()`
`security definer`, incrémente `stats.value` où `key='attempts'`,
`execute` accordé à anon. Appelée en fire-and-forget au lancement d'une
discussion.

## Realtime
Publication `supabase_realtime` : `messages` et `queue` (d'après le setup).
Le client écoute `postgres_changes` INSERT sur `messages` filtré
`room_id=eq.<room>`, et un canal Presence `kalungoraxu-presence` (compteur de
connectés, clé = myId, payload ethnie — seul le nombre est affiché).
⚠️ `replica identity` des tables inconnu (défaut supposé).

## Problèmes visés par la branche `securite-chat`
1. Policies `using(true)` sur queue/messages : lecture de tous les messages,
   suppression des files, écriture au nom d'un autre avec la clé publique.
2. Blocage après signalement en `localStorage` (`kal_blocked`), jamais appliqué.
3. `myId` régénéré à chaque chargement → identité instable, blocage contourné
   par un simple rechargement.

## Ordre de déploiement prévu (à valider par Claude/Malamini)
1. Tester sur un second projet Supabase gratuit, deux appareils.
2. Relecture de la branche et des deux fichiers SQL.
3. Exécuter `A_additif.sql` sur la production (ne casse pas l'ancien client).
4. Fusionner le client (auth anonyme) et vérifier le chat.
5. Exécuter `B_verrouillage.sql`.

⚠️ Prérequis dashboard : activer **Authentication → Sign In / Providers →
Anonymous sign-ins** dans le projet Supabase, sinon `signInAnonymously()`
échoue (le client affiche alors un message clair et ne lance pas la recherche).
