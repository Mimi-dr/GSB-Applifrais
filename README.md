# GSB AppliFrais

Gestion des frais des visiteurs médicaux. React · Express · MongoDB Atlas · stockage S3 (Backblaze B2).

## Lancer

1. `cp backend/.env.example backend/.env` puis remplir `MONGODB_URI`, `JWT_SECRET` (et les clés S3 pour l'OCR)
2. `npm run install:all` (installe la racine, le back et le front)
3. `npm run seed` (jeu de test — **vide la base**)
4. `npm run dev` → API sur http://localhost:3000, front sur http://localhost:5173

Comptes (mot de passe `gsb123`) :

| Email | Rôle |
|---|---|
| bunisset@gsb.fr | visiteur |
| cottet@gsb.fr | visiteur |
| tusseau@gsb.fr | visiteur |
| lacombe@gsb.fr | comptable |

## Architecture

```
React (5173) ──► API Express /api/v1 (3000) ──► MongoDB Atlas
                                            └──► bucket S3 privé Backblaze B2 (reçus)
```

```
backend/src/
  server.js      démarrage (dotenv → connexion → validation → barème → écoute)
  app.js         chaîne de middlewares + routes
  seed.js        jeu de test
  config/        db · bareme · s3 · validation ($jsonSchema)
  models/        visiteur · fiche · typeFrais
  controllers/   auth · fiches · ocr · stats
  routes/        index + auth + fiches + stats + bareme
  middlewares/   auth (requireAuth/requireRole) · upload (multer) · errorHandler
  validators/    schemas.js (Zod)
  services/      stockage.js (S3)
  utils/         AppError · asyncHandler · assertId
frontend/src/
  main.jsx            routeur + garde
  services/api.js     appels réseau centralisés
  components/         Login · Layout · Liste · Detail · Nouvelle · ScanRecu · Stats · NotFound
```

## Routes

| Verbe | Route | Rôle | Effet |
|---|---|---|---|
| POST | /auth/login | public (5 échecs / 15 min) | jeton JWT |
| GET | /auth/me | connecté | qui suis-je |
| GET | /fiches | connecté | visiteur : les siennes · comptable : toutes (`?etat=CL`) |
| GET | /fiches/:id | propriétaire ou comptable | détail |
| POST | /fiches | visiteur | crée la fiche du mois (CR) |
| PUT | /fiches/:id/forfait | visiteur propriétaire, CR | quantités forfait |
| POST | /fiches/:id/lignes | visiteur propriétaire, CR | ajoute un frais hors forfait |
| DELETE | /fiches/:id/lignes/:ligneId | visiteur propriétaire, CR | retire un frais |
| POST | /fiches/:id/analyse | visiteur propriétaire, CR | OCR d'un reçu (propose, n'enregistre rien) |
| POST | /fiches/analyse | visiteur | OCR d'un reçu avant la création de la fiche (propose, n'enregistre rien) |
| GET | /fiches/:id/justificatif?cle= | propriétaire ou comptable | lien S3 signé 5 min |
| PUT | /fiches/:id/cloturer | visiteur propriétaire | CR → CL |
| PUT | /fiches/:id/valider | comptable | CL → VA |
| PUT | /fiches/:id/payer | comptable | VA → MP |
| PUT | /fiches/:id/rembourser | comptable | MP → RB |
| GET | /stats/tableau-de-bord | connecté | visiteur : ses chiffres · comptable : tous + par visiteur |
| GET | /stats/par-type, /stats/par-mois | comptable | agrégations |
| GET | /bareme | connecté | tarifs actifs |
