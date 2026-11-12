// server.js — le démarrage de l'API (chapitre 2.8).

const path = require("path");
// 1. Charger backend/.env dans process.env, AVANT d'importer le reste
//    (config/s3.js, par exemple, lit process.env dès son chargement).
//    __dirname = le dossier de ce fichier (src) → on remonte d'un cran pour trouver .env.
require("dotenv").config({ path: path.join(__dirname, "..", ".env"), quiet: true });

const app = require("./app");
const connectDB = require("./config/db");
const bareme = require("./config/bareme");
const { appliquerValidation } = require("./config/validation");

// 2. Vérifier que les secrets indispensables sont présents : mieux vaut un message clair
//    au démarrage qu'une erreur mystérieuse au premier login.
for (const nom of ["MONGODB_URI", "JWT_SECRET", "CLIENT_URL"]) {
  if (!process.env[nom]) {
    console.error(`Variable ${nom} manquante dans backend/.env`);
    process.exit(1);  // on arrête le programme avec un code d'erreur
  }
}

// En prod, l'hébergeur impose son port via PORT ; en local, 3000.
const PORT = process.env.PORT || 3000;

// 3. Pas de base, pas d'API : on se connecte D'ABORD, puis on prépare, puis on écoute.
connectDB()
  .then(() => appliquerValidation())   // la 2ᵉ barrière $jsonSchema dans MongoDB
  .then(() => bareme.charger())        // le barème en mémoire pour le calcul des totaux
  .then(() => app.listen(PORT, () => console.log(`API prête sur http://localhost:${PORT}`)))
  .catch((err) => {
    console.error("Démarrage impossible :", err.message);
    process.exit(1);
  });
