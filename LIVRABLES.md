# Livrables E6 — suivi

Tous les livrables demandés par le guide « AppliFrais, le guide complet de l'étudiant », dans l'ordre du guide.
Coche au fur et à mesure. Les captures vont dans ton dossier E6 (pas dans Git).

Comptes de test (mot de passe `gsb123`) : `bunisset@gsb.fr`, `cottet@gsb.fr`, `tusseau@gsb.fr` (visiteurs), `lacombe@gsb.fr` (comptable).
Dans Postman, le login se fait en `POST http://localhost:3000/api/v1/auth/login` avec le corps JSON `{"email": "...", "password": "gsb123"}`.

---

## Livrable 12 bis — Ton historique raconte le projet ✅

**Demandé :** au moins 5 commits avec des messages d'intention clairs, sur au moins une branche de fonctionnalité.
**À rendre :** une capture de `git log --oneline --graph`.

| # | Commit | Branche | Ce qu'il contient |
|---|---|---|---|
| 1 | `afcbf20` Initialisation du projet | master | `.gitignore` (écrit **avant** tout le reste, pour ne jamais committer `.env`), `package.json` racine, `README.md` |
| 2 | `e6e8b64` API Express : modèles, authentification JWT, rôles, fiches, OCR | master | tout `backend/` : modèles Mongoose, contrôleurs, routes, middlewares, validation Zod, seed |
| 3 | `375078d` Front React : connexion, liste, détail, scan de reçu | master | tout `frontend/` : composants, `api.js`, styles |
| 4 | `a84ace7` Documentation | master | `EXPLICATIONS.md` |
| 5 | Ajout du suivi des livrables E6 | **docs/livrables** | ce fichier, `.vscode/` ajouté au `.gitignore` |
| 6 | Fusion de la branche docs/livrables | master | le *merge* : ramène le travail de la branche dans master |

**Pourquoi une branche ?** `master` doit toujours rester une version qui fonctionne. On travaille sur une branche à part,
puis on la fusionne (*merge*) quand c'est terminé. Le graphe montre ce détour : c'est la preuve d'une démarche de projet.

**Vérification :** aucun commit ne contient `.env` (ignoré par `.gitignore`, contrôlé avec `git check-ignore`).

---

## Les autres livrables

| Livrable | À rendre | Où trouver la matière | Fait |
|---|---|---|---|
| **É** — Relie l'écran à l'API | Pour l'écran 3, chaque bouton/champ → verbe + route. Un 6ᵉ écran dessiné + ses routes | `frontend/src/components/Detail.jsx`, tableau des routes du `README.md`. 6ᵉ écran = historique des états (en bas de `Detail.jsx`) | ☐ |
| **0** — Le trajet d'une donnée | 4 à 6 lignes : « le visiteur consulte sa fiche de mai » à travers les 3 tiers | `Detail.jsx` → `services/api.js` → `GET /fiches/:id` → `requireAuth` → `fiches.controller.js` (`lire`) → MongoDB → retour JSON | ☐ |
| **1** — Justifie ton modèle | 4 phrases : embarqué ou référencé, et pourquoi (lignes, historique, visiteur, barème) | `EXPLICATIONS.md` étape 2, `models/fiche.model.js` | ☐ |
| **2** — Casser la règle exprès | Les 2 messages d'erreur exacts + 1 phrase sur la barrière | Dans Atlas (*Browse Collections* → `fiches` → *Insert Document*) : un doublon visiteur+mois (index unique, erreur E11000), puis `etat: "ZZ"` (validateur `$jsonSchema`, *Document failed validation*) | ☐ |
| **3** — Fiche « Choix de modélisation » | Une demi-page : besoin, embarqué/référencé, MLD équivalent, intégrité | `models/`, `config/validation.js`, `EXPLICATIONS.md` étape 2 | ☐ |
| **1 ter** — Dix requêtes | 10 requêtes mongosh + leurs résultats (`$gt`, `$in`, projection, tri, `countDocuments`, `$set`, `$push`) | mongosh avec ta chaîne `MONGODB_URI`, ou l'onglet *Mongosh* d'Atlas | ☐ |
| **4** — Le bon verbe, le bon code | Verbe + adresse + code pour : ajouter un frais, consulter l'historique, valider une fiche déjà validée | Tableau des routes du `README.md`, gardes d'état dans `fiches.controller.js` | ☐ |
| **2 bis** — L'API répond | 2 captures : le terminal (« MongoDB connecté », « API prête ») et `GET /api/health` → `{ "status": "ok" }` dans Postman | `npm run dev`, puis Postman sur `http://localhost:3000/api/health` | ☐ |
| **4 ter** — La connexion de bout en bout | Les 2 réponses Postman : le token, puis ton profil | `POST /api/v1/auth/login` (Bunisset), puis `GET /api/v1/auth/me` avec l'en-tête `Authorization: Bearer <token>` | ☐ |
| **5** — Explique à un non-informaticien | 3-4 phrases : mot de passe jamais en clair, JWT signé mais pas chiffré | `controllers/auth.controller.js` (bcrypt, `jwt.sign`) | ☐ |
| **5 bis** — Falsifie un jeton | Le code HTTP obtenu + l'explication | Jeton du login → jwt.io → `role` changé en `comptable` → `GET /api/v1/auth/me` | ☐ |
| **6** — Prouve l'étanchéité | 2 captures de 403 + 1 phrase par cas (rôle / propriété) | En visiteur : `PUT /fiches/:id/valider`, puis `GET` sur la fiche d'un autre visiteur. Défenses : `requireRole` (routes) et contrôle du propriétaire (`fiches.controller.js`) | ☐ |
| **4 bis** — Lis le code comme le jury | Pour 2 contrôleurs : les vérifications numérotées (id / existence / propriété / état) et le code HTTP de chacune. Pourquoi `valider` ne vérifie pas la propriété | `controllers/fiches.controller.js` (`cloturer`, `ajouterLigne`, `transitionComptable`). Indice : le comptable valide les fiches **des autres**, son droit vient du rôle | ☐ |
| **7** — Ton tableau de bord | 1 phrase par étape du pipeline `par-type` + une autre statistique proposée | `controllers/stats.controller.js` (le 2ᵉ pipeline `par-mois` est un exemple) | ☐ |
| **6 bis** — Le total réactif | Le code du composant `Addition` + une capture où la somme change | `frontend/src/components/Addition.jsx`, page http://localhost:5173/exercices/addition (une fois connecté) | ☐ |
| **6 ter** — Le total qui suit la saisie | Code + capture où le total correspond au calcul à la main | `Detail.jsx` (total estimé pendant la saisie, barème KM 0,62 / EF 110 / NUI 80 / REP 25) | ☐ |
| **6a** — Le cas d'erreur | Capture du message rouge (mauvais mot de passe) + trajet de l'erreur | API → 401 → `services/api.js` (`http()`) → `Login.jsx` (`setErreur`) | ☐ |
| **6b** — Même composant, deux rôles | 2 captures annotées (visiteur / comptable) + la ligne de code de chaque différence | `components/Liste.jsx` : le titre, la colonne « Visiteur », le bouton « Valider » (et aussi : formulaire de création seulement côté visiteur, filtre seulement côté comptable) | ☐ |
| **6c** — Le parcours complet | Vidéo ou captures : connexion → créer une fiche → ajouter un frais → clôturer → comptable → valider | L'appli lancée sur http://localhost:5173 | ☐ |
| **8** — Le trajet d'un clic | 5-6 étapes : le comptable clique « Valider », du clic React à la base et retour | `Liste.jsx` (`valider`) ou `Detail.jsx` → `services/api.js` → `PUT /fiches/:id/valider` → `requireAuth` → `requireRole("comptable")` → `transitionComptable` (existence, état CL → 409 sinon, historique) → `save()` → `charger()` redessine | ☐ |
| **9** — Données ou fichiers ? | Où tu stockes (MongoDB ou S3) : le montant d'un frais, la photo du reçu, l'email du visiteur, un export PDF de 4 Mo, et pourquoi. 1 phrase sur l'apport RGPD d'un lien signé | Chapitre 7.3 et 7.4 du guide, `services/stockage.js` | ☐ |
| **10** — Mini-rapport de sécurité | Tableau de 3 risques OWASP : risque, exploitation, défense + code | `EXPLICATIONS.md` étape 9, `middlewares/auth.js`, `validators/schemas.js`, `app.js` (helmet, CORS) | ☐ |
| **10 bis** — Rapport d'audit | Les 4 attaques rejouées dans Postman, capturées, et une page de rapport | Tableau de l'étape 9 de `EXPLICATIONS.md` (400, 403, 403, 429, 401) | ☐ |
| **L** — Ta fiche d'oral | Une page : 5 questions probables du jury et tes réponses en 3 points + la preuve à montrer | Tout ce qui précède | ☐ |
| **13** — Ton appli en ligne *(bonus)* | URL publique + capture d'une connexion depuis Internet + un risque introduit | Chapitre D du guide (Render pour l'API, Netlify/Vercel pour le front) | ☐ |
