# PILPOIL, landing V3.8

Dossier statique : `index.html`, `confidentialite.html`, `styles.css`, `script.js`, `assets/` (polices IBM Plex, favicon, image de partage). Rien à compiler : ouvrir `index.html`.

## Design (bloc `:root` en tête de `styles.css`)
- Couleurs : bleu du logo `#1C3D75`, orange du logo `#EC5F18` (boutons et barres seulement, texte encre dessus), encre `#0E1626`, fonds clairs. Bordure des champs `--field-line #6B778B` (4,5:1 sur blanc).
- Angles : `--r: 4px` partout. Polices : IBM Plex Sans (titres et texte), IBM Plex Mono (données uniquement).
- Titres : un seul H1 (`--h1`), tous les H2 en `--h2`, tous les H3 en `--h3`.
- Une seule bande bleue pleine (le hero), plus l'en-tête et le pied de page.

## Mise en ligne (fait)
Site : https://chargement-camion.pages.dev (Cloudflare Pages, à chaque push sur `main`).
Réglages Cloudflare : commande `npm run build` (copie le site dans `dist/`, sans dépendance, `scripts/construire.mjs`), dossier de sortie `dist`, `NODE_VERSION=22`.

1. **Formulaire** : `data-endpoint` pointe vers la table Supabase `contacts_pro`, `data-apikey` porte la clé publique (`sb_publishable_…`, faite pour le navigateur ; la table accepte les ajouts, personne ne peut la lire). `script.js` envoie `{ email, message, consentement }` (le message dit la source et la page). Inscriptions : Supabase → Table Editor → `contacts_pro`. Ne jamais mettre ici la clé secrète.
2. **Mesure** : `mesure.js` (chargé avant `script.js`) écoute `pilpoil:consent` et ne charge Microsoft Clarity (projet `zqmbzhk6cc`) qu'après « Accepter » ; visites étiquetées `source = landing`, événement `contact_envoye` à chaque inscription.
3. **Page `confidentialite.html`** : hébergeur renseigné (Cloudflare Pages, e-mails chez Supabase). L'adresse e-mail de l'équipe est à ajouter quand elle existera (texte provisoire en attendant).
4. **Image de partage** : `og:image` en adresse complète, `og:url` ajouté.
5. Les boutons `data-cta` (en-tête et hero) font défiler jusqu'au formulaire et y placent le curseur (`script.js`).

## Animations (toutes coupées avec `prefers-reduced-motion`)
Déclenchement : quand le haut de l'élément passe au-dessus de 40 % de la hauteur de l'écran (constante `TRIGGER = 0.4` dans `script.js`, une seule valeur à changer). Au-dessus de 900 px, les écrans des étapes 2 et 3 se jouent quand leur carte devient l'étape en cours. Exceptions : le comparatif part quand le haut du tableau est à 25 % de l'écran (40 % sur mobile) et la FAQ à 30 % (3e paramètre de `playOnView`) ; le camion part juste avant que les liens du pied de page entrent à l'écran (filet de sécurité : bas de page).
Principe : un petit script dans `<head>` ajoute la classe `.anim` sur `<html>` si le navigateur sait jouer les animations au défilement. Les états de départ (élément caché, trait à 0…) ne sont posés que sous `.anim` ; l'élément reçoit `.is-played` quand il arrive à l'écran (`playOnView` dans `script.js`). Sans JS, sans IntersectionObserver ou avec « réduire les animations » : tout est affiché tel quel. Si `script.js` ne charge pas, `.anim` est retirée au bout de 2,5 s.
- Hero : le soulignement orange du titre se trace après 0,5 s (0,6 s). La caisse se dessine, les articles se rangent du fond vers les portes, bouton « Rejouer » ; l'animation se relance seule toutes les 8 s quand le plan est à l'écran (`REJOUER_MS` dans `script.js`).
- Citations : le guillemet orange apparaît avec un léger rebond (0,8 s), décalé d'une citation à l'autre.
- Avant/avec (« la bascule ») : la 1re carte commence comme les autres (« Aujourd'hui : votre équipe »), puis passe à PILPOIL (pointillés orange, étiquette « Pris en charge par PILPOIL »), puis la tâche se barre.
- Étapes (au-dessus de 900 px) : les 3 cartes s'empilent, la liste de gauche suit (`--cover`).
- Étape 2 : « Calcul du plan… » (barre de chargement), puis les 12 lignes de l'ordre de chargement se placent une à une et « Tout rentre » s'affiche.
- Étape 3 : la commande C2 est sélectionnée, ses 3 articles restent en bleu, le reste passe en gris.
- Mode quai : la progression se remplit, l'étape 7 se pose puis pulse deux fois.
- Comparatif : la colonne « Aujourd'hui » est là, puis la colonne PILPOIL monte cellule par cellule et ses coches se posent une à une (`--row` posé par `script.js`).
- FAQ : en arrivant sur la section, la 1re question s'ouvre seule (plus lentement qu'au clic, 0,6 s), une fois, si aucune n'est déjà ouverte.
- FAQ : la réponse glisse et apparaît à l'ouverture (250 ms ; hauteur animée sur Chrome et Edge récents).
- Formulaire : des exemples d'e-mail s'écrivent puis s'effacent dans le champ (placeholder), en boucle, tant qu'on n'a pas cliqué dedans ; la boucle se met en pause quand le champ sort de l'écran. Au clic, l'exemple fixe « prenom@entreprise.fr » revient. Sans JS ou avec « réduire les animations », le placeholder est normal.
- Formulaire : à l'inscription, la coche du message de confirmation se dessine.
- Pied de page : le logo-camion (logo écrit en ligne, pas en `<use>`) arrive depuis la gauche, s'arrête net avec un petit rebond, les roues (les 2 carrés orange) sautillent. Au survol (souris uniquement), il recule d'un cran et repart. Au clic (ou Entrée au clavier, le logo est un `<button>`) : il recule, fonce jusqu'au bord droit de l'écran, revient par la gauche et refreine (Web Animations API dans `script.js`). Le pied de page a `overflow: hidden` pour que le camion ne crée pas de barre de défilement horizontale.

## Contenu à valider avant diffusion
- Citations : reformulations fidèles des entretiens du 9/12 (FigJam, page Interview), seul « un Tetris » est mot pour mot. Aucune attribution affichée sous les citations. **Accord des deux personnes à obtenir.**
- Comparatif : la colonne « Logiciel de tournées » est retirée tant que la question Nomadia n'est pas tranchée. Chaque cellule « Aujourd'hui » s'appuie sur un fait d'entretien.
- FAQ : « Combien ça coûte ? » (prix non fixé) et « Que faites-vous de mon e-mail ? » engagent l'équipe : à valider.
- Données d'exemple : noms inventés (Menuiserie Kelvaro, SCI Valmoria, Maçonnerie Tobrenia ; Chantier Les Ormeaux est un nom de chantier).
- Aucun chiffre de gain de temps, aucune date de démo.

## Historique
- V3.1 à V3.7 : en-tête collant bleu, citations, comparatif façon Hostinger, hero plein écran, « Me prévenir » (démo pas encore ouverte), cartes d'étapes empilées, écran du mode quai, cookies, titres harmonisés.
- **V3.8** (audit du 10/12) :
  - Hero : faute corrigée (« Sachez »), le texte dit ce qu'est PILPOIL et pour qui ; grille 5/7 ; plan avec les 3 emplacements à deux articles signalés (04 + 05, 06 + 07, 08 + 09).
  - Captures du prototype (illisibles et avec les bugs d'étiquettes) remplacées par 3 écrans redessinés en HTML/SVG dans la DA ; images inutilisées retirées.
  - Citations réécrites (sans attribution affichée), guillemets fermants, titre de section aligné sur les citations.
  - Avant/avec : nouveau texte (savoir-faire qui reste quand les anciens partent), tâches restantes en clair pour mettre en avant ce que PILPOIL prend en charge, empilé sous 900 px.
  - Section « Ce que vous y gagnez » supprimée (doublon de l'avant/avec et du comparatif).
  - Comparatif à 2 colonnes (Aujourd'hui / Avec PILPOIL), en cartes sous 760 px.
  - FAQ : 6 questions (contraintes, prix, e-mail ajoutées). CTA final : « Testez PILPOIL parmi les premiers. »
  - RGPD : phrase d'information sous le formulaire, page confidentialité, liens dans le bandeau et le pied de page. Bandeau cookies compact sur mobile.
  - Bordure du champ e-mail à 4,5:1. Titre de page, description, image de partage.
  - Animations : plus de « saut » au déclenchement (états de départ posés avant l'affichage), 3 ajouts (calcul de l'étape 2, mise en évidence de l'étape 3, coche de confirmation).
  - Contrôlé à 1440, 1280, 1024, 768, 390 et 320 px : aucun débordement, aucune erreur console.
