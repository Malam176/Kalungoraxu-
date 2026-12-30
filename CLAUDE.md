# Kalungoraxu — consignes de travail

Site statique (`index.html`) hébergé sur Vercel, chat en direct via Supabase.
Quizz : `quizz.html` (styles dans la page, n'utilise pas `styles.css`) et `quizz-questions.json`.
Anglais : `quizz-questions-en.json`, mêmes numéros `n`. Toute question modifiée ou ajoutée en français doit l'être aussi en anglais. Ne pas publier de traduction wolof, pulaar, bambara ou soninké sans relecteur.
Objectif : 60 questions par peuple (12 Facile, 24 Moyen, 24 Rare : 4 parties de 15 sans répétition). Lot par lot ; minimum 50. Une question sur laquelle il reste un doute est retirée, pas gardée « au conditionnel ». Le niveau (`niveau`) sert au tirage, il n'est pas affiché.
Sources : Wikipédia peut servir à trouver une information, mais la source affichée est toujours la source d'origine, jamais Wikipédia ni ses copies (Wikiwand, Vikidia). Encyclopédies, musées, UNESCO, revues d'histoire, universités, presse reconnue. Sans source fiable qui contient la réponse, la question est retirée.
Deux sources possibles pour une question délicate : `source` devient une liste de deux adresses. Elles doivent être indépendantes (pas l'une qui recopie l'autre) et contenir chacune la réponse. Une 2e source ne sauve pas une question douteuse.
Chaque nouveau site cité comme source doit avoir son nom lisible dans `SITES` (`quizz.html`).
Ne jamais renuméroter une question : les défis déjà envoyés utilisent son numéro (`n`).
Quizz en direct : canaux Supabase Realtime `quizz-salon-<code>` et `quizz-hasard` (messages éphémères, rien en base). Au hasard, ne jamais échanger de pseudo ni de texte libre.
Ne pas écrire « en pays soninké », « le pays dogon » (ni « Soninke country ») : ce sont des peuples, pas des pays. Dire « chez les Soninkés », « la région des Soninkés ».
Langue du propriétaire : français. Réponses courtes, il lit sur téléphone.

## Styles (obligatoire)

Les styles Tailwind sont compilés dans `styles.css`. Après **toute** modification
de classes dans `index.html` (ajout, changement ou suppression), régénérer :

```
node tools/build-css.mjs [chemin/vers/tailwindcss v4]
```

puis vérifier qu'aucune classe utilisée n'est sans style, et committer `styles.css`
avec `index.html`. Ne jamais modifier `styles.css` à la main.

## Base de données (production)

- Configuration et procédure : `SUPABASE_SETUP.md`. Schéma : `supabase/0_base.sql`, puis A, B, C.
- Ne rien écrire en production sans l'accord explicite du propriétaire. Lire d'abord,
  tester sur une copie, prévoir un retour arrière.
- Ne jamais recréer de règle d'accès ouverte (`using (true)`) sur `queue`, `messages` ou `reports`.
- Les durées de conservation (messages 7 j, file 24 h, signalements (avec leurs 20 derniers messages), blocages et exclusions 6 mois,
  sessions anonymes 30 j d'inactivité, compteur du quizz 12 mois) doivent rester identiques à la politique
  de confidentialité affichée sur le site.

## GitHub

Travailler sur une branche, ouvrir une PR, et ne fusionner qu'avec l'accord du propriétaire.

## Secrets

Jamais de Secret Key Turnstile ni de clé `service_role` Supabase dans le code ou en conversation.
La clé publishable Supabase et la Site Key Turnstile sont publiques par conception.

## Question du jour et Shorts

- `short` dans `quizz-questions.json` : le Short public qui donne vraiment la réponse (relire ses sous-titres). Jamais une vidéo qui pose seulement la question.
- À chaque nouvelle vidéo : ajouter sa question de fin dans `tools/questions-prevues.json` avec l'heure de sortie, ajouter les `short`, puis lancer `node tools/question-du-jour.mjs` et committer `question-du-jour.json`. Ne pas modifier ce fichier à la main.
- Le relancer aussi quand une question du quizz change, en français ou en anglais.

## Pages par peuple

- `soninkes.html` est écrite à la main (quatre mots par jour, relus par Malamini). Les autres (`peuls.html`, `bambaras.html`…) sont fabriquées : modifier `tools/pages-peuples/donnees.mjs`, puis lancer `node tools/pages-peuples.mjs`. Ne pas les modifier à la main.
- Version anglaise : `en/<nom anglais>.html`, fabriquée par la même commande avec les textes de `tools/pages-peuples/donnees-en.mjs` (Soninkés compris : mots et sources lus dans `soninkes.html`). Toute modification en français doit l'être aussi en anglais.
- Cartes (style validé par Malamini le 30 décembre 2026) : `tools/pages-peuples/cartes/donnees.py` et `donnees_en.py`, puis `python3 tools/pages-peuples/cartes/generer.py` (`SANS_IMAGES=1` si seuls les textes changent), puis `node tools/pages-peuples.mjs`. Images dans `peuples/cartes/`, affichage dans `peuples/carte.css` et `peuples/carte.js`. Relief bleu nuit et jaune, région en rouge, forme entière du pays et frontières visibles, nom du peuple dans l'océan ou à côté du rouge, points écartés avec un trait. Phrase d'un lieu : seulement un fait déjà sourcé dans le quizz ou la page.
- Samsung Internet : son mode nuit abîme les tracés SVG, donc il reçoit la carte en images (`peuples/cartes/*-nuit*.webp`). Après toute carte nouvelle ou modifiée : `python3 tools/pages-peuples/cartes/nuit.py <peuple>`.
- Thème (haut, tour de la page et cadres) : `peuples/fond-<peuple>.webp`, décrit avec l'auteur et la licence dans `tools/pages-peuples/couvertures.mjs`. Vrai tissu ou vraie matière du peuple, sinon un motif fabriqué à partir d'une chose sûre (photo, dessin ancien, alphabet), et le crédit le dit. S'il y a un doute sur le peuple, prendre autre chose.
- Quizz (version « Discret », choisie par Malamini le 30 décembre 2026) : le même fond habille le tour de la page et le bandeau avec le nom du peuple. Le fond des questions reste uni. « Découverte de l'Afrique » et les peuples sans page gardent `quizz-fond.webp`.
- Information du jour : `jours` peut contenir seulement des numéros de questions du quizz ; le texte vient alors du quizz, en français et en anglais.
- Mots d'une autre langue que le soninké : quatre mots fixes, avec une source, tant que personne ne peut les relire.
- Images des vidéos (`peuples/<vidéo>.jpg`, 432 x 768) : la vraie vignette verticale, `https://i.ytimg.com/vi/<vidéo>/sardefault.jpg`, jamais `oardefault.jpg` (image du milieu de la vidéo). Si elle n'existe pas, vérifier à l'œil.
- Peuple sans quizz (Lubas, Toucouleurs, Bamilékés) : sa question et ses informations du jour sont dans `tools/pages-peuples/sans-quizz.mjs`, chacune avec sa source. Ne pas l'ajouter dans `PAGES` tant qu'il n'a pas de quizz.
- Nouveau peuple : l'ajouter aussi dans `PAGES` (`quizz.html`) et dans `sitemap.xml`.
- « Peuple du jour » sur l'accueil : ajouter chaque nouvelle page dans `LISTE` (`peupleDuJour`, `index.html`). Avec le nom anglais. Caché en wolof, pulaar, bambara et soninké.
- « Tous les peuples » (`peuples.html`, `en/peoples.html`) : fabriquée par `node tools/pages-peuples.mjs` à partir de `LISTE`, par ordre alphabétique. Nouveau peuple : lancer aussi `python3 tools/pages-peuples/cases.py <peuple>` pour l'image de sa case.
