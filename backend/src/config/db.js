// config/db.js — ouvrir la connexion à MongoDB Atlas (chapitre 2.5).

// Mongoose = la bibliothèque qui fait le lien entre Node et MongoDB (schémas, modèles, requêtes).
const mongoose = require("mongoose");

// "async" : la connexion prend du temps (réseau), on renvoie une promesse qu'on pourra attendre.
async function connectDB() {
  // On lit l'URL Atlas dans le .env (jamais écrite en dur : c'est un secret).
  // "await" = on attend que la connexion soit réellement ouverte avant de continuer.
  await mongoose.connect(process.env.MONGODB_URI);
  console.log("MongoDB connecté");
}

// On exporte la fonction pour que server.js et seed.js puissent l'appeler.
module.exports = connectDB;
