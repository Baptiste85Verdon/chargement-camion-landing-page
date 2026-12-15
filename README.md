# PILPOIL, landing V4 (base V3.11)

Dossier statique : `index.html`, `confidentialite.html`, `styles.css`, `script.js`, `assets/` (polices IBM Plex, favicon, image de partage). Rien à compiler : ouvrir `index.html`.

## Design (bloc `:root` en tête de `styles.css`)
- Couleurs : bleu du logo `#1C3D75`, orange du logo `#F59E11` (boutons et barres seulement, texte encre dessus), encre `#0E1626`, fonds clairs. Bordure des champs `--field-line #6B778B` (4,5:1 sur blanc).
- Angles : `--r: 4px` partout. Polices : IBM Plex Sans (titres et texte), IBM Plex Mono (données uniquement).
- Titres : un seul H1 (`--h1`), tous les H2 en `--h2`, tous les H3 en `--h3`.
- Une seule bande bleue pleine (le hero), plus l'en-tête et le pied de page.

## Mise en ligne (fait)
Site : https://chargement-camion.pages.dev (Cloudflare Pages, à chaque push sur `main`). Réglages : commande `npm run build` (copie le site dans `dist/`, sans dépendance), sortie `dist`, `NODE_VERSION=22`.

1. **Formulaire** : `data-endpoint` = table Supabase `contacts_pro`, `data-apikey` = clé publique (`sb_publishable_…`). `script.js` envoie `{ email, message, consentement }`. Demandes : Supabase → Table Editor → `contacts_pro`. Jamais la clé secrète ici.
2. **Mesure** : `mesure.js` (avant `script.js`) charge Clarity (projet `zqmbzhk6cc`) seulement après « Accepter ». Liste des étiquettes et événements en tête du fichier. **À chaque nouvelle version : mettre à jour `VERSION`** (pour comparer les versions dans Clarity) et, si la FAQ, les sections ou les boutons changent, les listes `sections`, `sujets` et `endroits`.
3. **`confidentialite.html`** : hébergeur renseigné ; adresse e-mail de l'équipe à ajouter quand elle existera (texte provisoire).
4. **Image de partage** : adresse complète, `og:url` ajouté.
5. Le plan du hero se relance seul toutes les 8 s quand il est à l'écran (`REJOUER_MS` dans `script.js`).

## Animations (toutes coupées avec `prefers-reduced-motion`)
Déclenchement : dès que l'élément entre à l'écran, quand 10 % de l'élément (`THRESHOLD`, au plus 15 % de la hauteur de l'écran pour les blocs hauts) dépasse une ligne à 92 % de la hauteur de l'écran (`ENTREE = '0px 0px -8% 0px'` dans `script.js`). Au-dessus de 900 px, les écrans des étapes 2 et 3 se jouent quand leur carte devient l'étape en cours (ligne à 40 %, `TRIGGER`, inchangée). Le camion du pied de page part juste avant que les liens du pied de page entrent à l'écran.
Principe : un petit script dans `<head>` ajoute la classe `.anim` sur `<html>` si le navigateur sait jouer les animations au défilement. Les états de départ (élément caché, trait à 0…) ne sont posés que sous `.anim` ; l'élément reçoit `.is-played` quand il arrive à l'écran (`playOnView` dans `script.js`). Sans JS, sans IntersectionObserver ou avec « réduire les animations » : tout est affiché tel quel. Si `script.js` ne charge pas, `.anim` est retirée au bout de 2,5 s.
- Hero : le soulignement orange du titre se trace après 0,5 s (0,6 s). La caisse se dessine, les articles se rangent du fond vers les portes, premier colis à 0,28 s, un colis toutes les 0,12 s, badge « Tout rentre » à 2,1 s (≈ 2,5 s en tout), bouton « Rejouer ».
- Citations : le guillemet orange apparaît avec un léger rebond (0,8 s), décalé d'une citation à l'autre.
- Avant/avec (« la bascule ») : la 1re carte commence comme les autres (« Aujourd'hui : votre équipe »), puis passe à PILPOIL (pointillés orange, étiquette « Pris en charge par PILPOIL ») ; la tâche n’est pas barrée.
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
- Données d'exemple reprises du prototype (Menuiserie Dubois, Chantier Les Ormeaux, SCI Martin, Maçonnerie Pereira) : vérifier qu'elles ne désignent pas de vraies sociétés.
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
- **V4** (11/12, retours des profs : « manque de punch », conviction qui doit monter au fil du scroll ; benchmarks Apple iPhone, Caats, Duolingo) :
  - Boutons au ton B2B : « Recevoir l'invitation à la démo » (hero et après le comparatif), « Accès à la démo » (en-tête), « Recevoir l'invitation » (formulaire).
  - Le problème : chiffre géant « 2 à 3 h » (entretien E2, sourcé « selon une coopérative interrogée ») + 2 citations.
  - Avant/avec : titre « Quand vos anciens partent, le savoir-faire reste. »
  - Étapes : liste de gauche supprimée (répétition), titres courts (« Vous choisissez. », « PILPOIL calcule. », « Vous chargez. »), une ligne de texte, visuels simplifiés (blocs carrés). Mode quai fusionné dans l'étape 3.
  - Bouton répété après le comparatif. FAQ : objections B2B en premier (prix, tournées, saisie). CTA final : « Soyez parmi les premières entreprises à tester PILPOIL. », « Sans engagement ».
- **V4.1** (11/12) : boutons « Demander un accès anticipé » (hero, après les chiffres, après les étapes, après le comparatif), « Accès anticipé » (en-tête), « Demander l'accès » (formulaire). Nouvelle section « Un enjeu qui dépasse le quai » (2 000 départs à la retraite par jour, 34 % des GES, 10 000 accidents d'arrimage, sources en petit, aussi dans le pied de page). Grands numéros d'étape orange. Étape 1 : « Commande 1 » à « Commande 4 », camion redessiné. Étape 2 : plan plein (12 articles numérotés), badge « Tout rentre » posé sur le plan. Étape 3 : même plan que l'étape 2.
- **V4.2** (11/12) : hero simplifié (camion vu de dessus, 12 colis numérotés, flèche « Ordre de chargement », badge « Tout rentre : 12 sur 12 » à la fin ; plus de codes article, de cotes ni de centre de gravité). Titres plus courts (« Chaque matin, le même Tetris. », « Bien plus qu'une histoire de camion. », « Simple. Comme 1, 2, 3. », « Avant, de tête. Avec PILPOIL, au plan. »). Chiffres clés qui comptent jusqu'à leur valeur ; sources en liens externes (sous les chiffres et dans le pied de page) ; chiffre d'arrimage sourcé INRS ND 2362 (2012, estimation).
- **V4.3** (11/12) : plan aux formes variées (palettes, plaques, bottes de planches, poutres longues, fenêtres, carton), identique dans le hero, l'étape 2 et l'étape 3 ; badge « Tout rentre » du hero sous le plan. Étape 1 animée : les 4 commandes arrivent une à une, puis leurs articles tombent dans le camion (le camion s'affaisse à chaque chargement) et les commandes chargées passent en gris. Titres : « Trois étapes, du bureau au quai. », « Ce que PILPOIL change sur le quai. ».
