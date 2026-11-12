// models/typeFrais.model.js — le barème, dans SA collection (chapitre 1.4).
// Le barème est une DONNÉE de référence, pas une constante dans le code :
// si GSB change le prix du km, on modifie une ligne en base, sans redéployer.

const mongoose = require("mongoose");

// Un "Schema" décrit la forme d'un document : ses champs, leurs types, leurs contraintes.
const typeFraisSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true },  // "KM","EF","NUI","REP" — la clé métier, unique
    libelle: { type: String, required: true },              // "Frais kilométrique"
    montant: { type: Number, required: true, min: 0 },      // € par unité, jamais négatif
    unite: { type: String },                                // "km", "jour", "nuit", "repas"
    actif: { type: Boolean, default: true },                // false = ancien tarif conservé pour l'historique
    dateDebut: { type: Date, default: Date.now },           // depuis quand ce tarif s'applique
  },
  { timestamps: true }  // ajoute automatiquement createdAt et updatedAt
);

// mongoose.model(NomDuModèle, schéma, nomDeLaCollection).
// Le 3ᵉ argument force "typesFrais" (sinon Mongoose aurait écrit "typefrais").
module.exports = mongoose.model("TypeFrais", typeFraisSchema, "typesFrais");
