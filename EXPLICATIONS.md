# AppliFrais — ce qui a été construit, dans quel ordre, et pourquoi

Ce document suit l'ordre de construction. **Le détail ligne par ligne est dans les commentaires de chaque fichier** :
ouvre-les dans l'ordre ci-dessous, chaque ligne importante y est expliquée.

---

## Étape 1 — L'atelier (chapitre M)

| Fichier | Ce qu'il fait |
|---|---|
| `.gitignore` | Écrit **avant** tout `git add` : exclut `node_modules/`, `.env`, `dist/`. Un secret poussé sur Git est compromis. |
| `package.json` (racine) | `npm run dev` lance l'API et le front ensemble grâce à `concurrently` (chapitre L.1). |
| `backend/package.json` | Les scripts `dev` (nodemon, relance auto), `start` (prod), `seed` (jeu de test). |
| `backend/.env.example` | Les **noms** des variables, sans valeurs : on le versionne. |
| `backend/.env` | Les vraies valeurs. Un `JWT_SECRET` aléatoire y a été généré. **`MONGODB_URI` est à remplir** avec ta chaîne Atlas. |

## Étape 2 — Les données (chapitre 1)

Ordre de lecture : `models/typeFrais.model.js` → `models/visiteur.model.js` → `models/fiche.model.js` → `config/bareme.js` → `config/validation.js`.

- **Embarqué** : lignes forfait, lignes hors forfait, historique (toujours lus avec la fiche, taille bornée).
- **Référencé** : visiteur (partagé et mutable), barème (collection `typesFrais`).
- **Intégrité** : `enum` sur le rôle et l'état, `match` sur le mois, index **unique** `{visiteur, mois}`,
  et validateur `$jsonSchema` posé dans MongoDB (2ᵉ barrière).
- **Performance** : index `{etat}`. Vérifié pendant le test : `explain()` donne `IXSCAN etat_1`.
- **Total** : champ *virtuel*, recalculé à chaque lecture, jamais stocké.

> Écart avec le guide : le virtual `total` a besoin des prix de façon **synchrone** (il ne peut pas interroger la base
> à chaque lecture). `config/bareme.js` charge donc la collection `typesFrais` **une fois au démarrage** dans un objet
> en mémoire. La base reste la source de vérité. Si tu modifies un tarif en base, redémarre l'API.

## Étape 3 — Le squelette de l'API (chapitre 2)

Ordre : `utils/AppError.js` → `utils/asyncHandler.js` → `utils/assertId.js` → `middlewares/errorHandler.js` → `app.js` → `server.js`.

- `AppError` porte le code HTTP avec le message.
- `asyncHandler` envoie les erreurs des fonctions `async` vers le gestionnaire central (indispensable avec Express 4).
- `errorHandler` traduit tout en JSON : Zod → 400, doublon 11000 → 409, `$jsonSchema` 121 → 400, `AppError` → son code, le reste → 500.
- `app.js` : `helmet` → `cors` (liste blanche) → `express.json` → `/api/v1` → 404 → `errorHandler` (l'ordre compte).
- `server.js` : charge `.env`, vérifie les variables, se connecte, pose la validation, charge le barème, **puis** écoute.

> Écart avec le guide : dans le guide, `login` n'est pas enveloppé par `asyncHandler`. Avec Express 4, une erreur
> lancée dans une fonction `async` serait alors perdue (requête bloquée). Ici, **tous** les contrôleurs sont enveloppés.

## Étape 4 — L'identité (chapitre 3)

Ordre : `validators/schemas.js` (loginSchema) → `controllers/auth.controller.js` → `middlewares/auth.js` → `routes/auth.routes.js`.

Login : Zod (anti-injection) → `findOne({email})` → `bcrypt.compare` → `jwt.sign({sub, role})`, valable 8 h.
Même message d'erreur que l'email soit inconnu ou le mot de passe faux. Au-delà de 5 échecs en 15 min → 429.

## Étape 5 — Les droits (chapitre 4)

Ordre : `controllers/fiches.controller.js` → `routes/fiches.routes.js`.

Chaque écriture enchaîne : id valide (400) → existe (404) → **c'est ta fiche** (403, anti-IDOR) → **l'état le permet** (409),
puis agit, **historise** (qui, quand), sauvegarde et renvoie la fiche peuplée.
Les rôles sont déclarés dans les routes : tout ce qui est saisie = `visiteur`, valider / payer / rembourser = `comptable`.

> Ajouts par rapport au guide : `PUT /forfait` (l'écran 3 l'utilise mais le guide ne le code pas),
> `DELETE /lignes/:ligneId`, `PUT /payer` et `PUT /rembourser` (pour aller au bout du cycle CR → CL → VA → MP → RB).

## Étape 6 — Les requêtes (chapitre 5)

`controllers/stats.controller.js` + `routes/stats.routes.js` : le pipeline `par-type`
(`$match` → `$unwind` → `$lookup` → `$group` → `$sort`) et un 2ᵉ exemple, `par-mois`.

## Étape 7 — Le reçu (chapitre 7)

Ordre : `config/s3.js` → `services/stockage.js` → `middlewares/upload.js` → `controllers/ocr.controller.js`.

`/analyse` : multer reçoit l'image en mémoire → S3 (clé aléatoire) → tesseract lit le texte → **propose** montant + date.
Rien n'est enregistré : c'est `POST /lignes` qui enregistre, après vérification par le visiteur.
`/justificatif` vérifie que la fiche est à toi (ou que tu es comptable) **et** que la clé appartient à cette fiche,
puis renvoie un lien signé de 5 minutes. Sans clés S3 dans le `.env`, ces deux routes répondent 503 avec un message clair.

## Étape 8 — Le front (chapitre 6)

Ordre : `index.html` → `src/main.jsx` → `src/services/api.js` → `components/Login.jsx` → `Layout.jsx` → `Liste.jsx` → `Detail.jsx` → `ScanRecu.jsx`.

| Maquette | Composant |
|---|---|
| Écran 1 — Connexion | `Login.jsx` |
| Écran 2 — Mes fiches (visiteur) | `Liste.jsx` |
| Écran 3 — Détail & saisie | `Detail.jsx` |
| Écran 4 — Toutes les fiches (comptable) | `Liste.jsx` (même composant, autre rôle) |
| Écran 5 — Scanner un reçu | `ScanRecu.jsx` (dans `Detail.jsx`) |
| 6ᵉ écran (Livrable É) | l'historique des états, en bas de `Detail.jsx` |

> Correction d'un piège du guide dans `api.js` : `http()` appelait `logout()` sur **tout** 401, y compris un mot de
> passe faux au login. La page se rechargeait et le message rouge n'apparaissait jamais. Désormais on ne déconnecte que si
> un jeton avait été envoyé (= session expirée).
> Autre ajout : les erreurs portent `err.status`, ce qui permet de tester `err.status === 409` au lieu de chercher "409"
> dans le texte du message (6.9).

## Étape 9 — Sécurité (chapitre 8) : ce qui a été vérifié

Les 4 attaques du tableau 8.5 ont été rejouées sur l'API :

| Attaque | Résultat obtenu |
|---|---|
| Login avec `{"email":{"$gt":""}}` | 400 |
| Visiteur → `PUT /fiches/:id/valider` | 403 |
| Visiteur lit la fiche d'un autre | 403 |
| 6 logins faux d'affilée | 429 |
| Jeton modifié sur jwt.io (role → comptable) | 401 |

## Ce qu'il te reste à faire

1. Créer ton cluster Atlas (M0, Paris), mettre l'URI dans `backend/.env`, autoriser ton IP.
2. `npm run seed` puis `npm run dev`.
3. Pour l'OCR : créer le bucket S3 privé et remplir `S3_BUCKET`, `S3_KEY`, `S3_SECRET`.
4. Faire **tes** commits (Livrable 12 bis), dont au moins un sur une branche de fonctionnalité.
5. Produire les livrables (captures Postman, mongosh, etc.) : ce sont tes preuves pour l'E6. La liste complète est dans `LIVRABLES.md`.
