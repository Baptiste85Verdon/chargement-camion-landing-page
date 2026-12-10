# Plan de chargement — landing page

Page de présentation du projet (Challenge Lean Startup My Digital School 2026) :
accroche, mini-jeu « Chargez ce camion en 30 secondes », fonctionnement, et
formulaire « Testez-le dans votre dépôt » pour les professionnels.

Stack : Vite + TypeScript, sans framework. Polices IBM Plex hébergées avec le site.

```
npm install
npm run dev      # http://localhost:5173
npm run build    # vérification des types puis construction dans dist/
npm test         # Vitest : logique du jeu et du formulaire
```

## Configuration (`.env.production`)

Toutes ces valeurs sont publiques par nature (envoyées au navigateur) :

| Variable | Rôle |
| --- | --- |
| `VITE_SUPABASE_URL` | URL du projet Supabase |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Clé publique `sb_publishable_…` |
| `VITE_CLARITY_ID` | Identifiant du projet Microsoft Clarity |
| `VITE_URL_DEMO` | Adresse du MVP en ligne (bouton « Voir la démo ») |

Ne jamais ajouter la clé secrète Supabase ni le mot de passe de la base.

## Contacts

Le formulaire écrit dans la table `contacts_pro` (RLS : le public peut ajouter
une ligne, jamais lire la liste). Consultation dans Supabase → Table Editor.

## Mesure d'audience (Microsoft Clarity)

- Rien n'est chargé avant l'accord du visiteur ; « Refuser » est aussi simple
  qu'« Accepter » ; « Gérer les cookies » en bas de page rouvre le choix.
- Dans le projet Clarity, l'option « Cookies » est désactivée : l'accord passe
  par l'API de consentement.
- Événements envoyés : `partie_commencee`, `partie_terminee`, `partie_parfaite`,
  `clic_demo`, `contact_envoye` ; étiquette `score_jeu`.
