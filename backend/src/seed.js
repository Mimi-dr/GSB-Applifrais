// seed.js — remplir la base avec le jeu de test officiel GSB (npm run seed).
// ATTENTION : vide d'abord les collections. À ne lancer que sur une base de développement.

const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env"), quiet: true });

const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const { appliquerValidation } = require("./config/validation");
const TypeFrais = require("./models/typeFrais.model");
const Visiteur = require("./models/visiteur.model");
const Fiche = require("./models/fiche.model");

// Raccourci pour fabriquer les 4 lignes forfait : forfait({ KM: 100 }) → KM 100, les autres à 0.
function forfait(q) {
  return ["KM", "EF", "NUI", "REP"].map((codeType) => ({ codeType, quantite: q[codeType] || 0 }));
}

async function seed() {
  await connectDB();
  await appliquerValidation();

  // 1. On repart de zéro (deleteMany garde la collection, ses index et son validateur).
  await Promise.all([TypeFrais.deleteMany({}), Visiteur.deleteMany({}), Fiche.deleteMany({})]);
  // syncIndexes : crée en base les index déclarés dans les schémas (dont l'index unique visiteur+mois).
  await Promise.all([TypeFrais.syncIndexes(), Visiteur.syncIndexes(), Fiche.syncIndexes()]);

  // 2. Le barème.
  await TypeFrais.insertMany([
    { code: "KM", libelle: "Frais kilométrique", montant: 0.62, unite: "km" },
    { code: "EF", libelle: "Forfait étape", montant: 110, unite: "jour" },
    { code: "NUI", libelle: "Nuitée hôtel", montant: 80, unite: "nuit" },
    { code: "REP", libelle: "Repas restaurant", montant: 25, unite: "repas" },
  ]);

  // 3. Les comptes. Même mot de passe de démo "gsb123", HACHÉ avec bcrypt (coût 12).
  const hash = await bcrypt.hash("gsb123", 12);
  const [bunisset, cottet, tusseau, lacombe] = await Visiteur.insertMany([
    { nom: "Bunisset", prenom: "Denis", email: "bunisset@gsb.fr", motDePasseHash: hash, ville: "Lyon" },
    { nom: "Cottet", prenom: "Sylvain", email: "cottet@gsb.fr", motDePasseHash: hash, ville: "Grenoble" },
    { nom: "Tusseau", prenom: "Louis", email: "tusseau@gsb.fr", motDePasseHash: hash, ville: "Nantes" },
    { nom: "Lacombe", prenom: "Sylvie", email: "lacombe@gsb.fr", motDePasseHash: hash, role: "comptable" },
  ]);

  // 4. Des fiches dans différents états, pour tester tout le cycle de vie.
  await Fiche.create([
    // Bunisset, juin : en cours de saisie. 100 km × 0,62 + péage 12,30 = 74,30 € (maquette écran 2).
    {
      visiteur: bunisset._id, mois: "2026-06", etat: "CR",
      lignesForfait: forfait({ KM: 100 }),
      lignesHorsForfait: [{ date: new Date("2026-06-03"), libelle: "Péage A7", montant: 12.3 }],
      historiqueEtats: [{ etat: "CR", par: bunisset._id }],
    },
    // Bunisset, mai : validée. 300 km (186) + 4 repas (100) + train 47,50 = 333,50 €.
    {
      visiteur: bunisset._id, mois: "2026-05", etat: "VA",
      lignesForfait: forfait({ KM: 300, REP: 4 }),
      lignesHorsForfait: [{ date: new Date("2026-05-12"), libelle: "Train Paris", montant: 47.5 }],
      historiqueEtats: [
        { etat: "CR", par: bunisset._id, date: new Date("2026-05-01") },
        { etat: "CL", par: bunisset._id, date: new Date("2026-05-31") },
        { etat: "VA", par: lacombe._id, date: new Date("2026-06-05") },
      ],
    },
    // Cottet, mai : encore créée. 2 nuitées = 160 €.
    {
      visiteur: cottet._id, mois: "2026-05", etat: "CR",
      lignesForfait: forfait({ NUI: 2 }),
      historiqueEtats: [{ etat: "CR", par: cottet._id }],
    },
    // Tusseau, mai : clôturée → le comptable a une fiche à valider. 110 + 100 = 210 €.
    {
      visiteur: tusseau._id, mois: "2026-05", etat: "CL",
      lignesForfait: forfait({ EF: 1, REP: 4 }),
      historiqueEtats: [
        { etat: "CR", par: tusseau._id, date: new Date("2026-05-02") },
        { etat: "CL", par: tusseau._id, date: new Date("2026-05-30") },
      ],
    },
  ]);

  console.log("Jeu de test inséré : 4 types de frais, 4 comptes (mot de passe gsb123), 4 fiches");
}

// On ferme toujours la connexion à la fin (sinon le script ne s'arrête pas).
seed()
  .catch((err) => { console.error("Seed impossible :", err.message); process.exitCode = 1; })
  .finally(() => mongoose.disconnect());
