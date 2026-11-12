// config/validation.js — la 2ᵉ barrière : une validation DANS MongoDB lui-même (chapitre 1.8).
//
// Mongoose valide côté application. Mais un script ou un collègue qui écrit directement dans la base
// (mongosh, Compass…) contournerait Mongoose. Ce validateur $jsonSchema est appliqué par MongoDB :
// même un insertOne en console sera refusé (erreur 121) si la fiche est mal formée.
// C'est la "défense en profondeur" appliquée aux données.

const mongoose = require("mongoose");

async function appliquerValidation() {
  // L'objet "db" natif du driver MongoDB (sous Mongoose), pour envoyer des commandes brutes.
  const db = mongoose.connection.db;

  // collMod ne marche que sur une collection qui existe : on la crée si besoin.
  const existe = await db.listCollections({ name: "fiches" }).hasNext();
  if (!existe) await db.createCollection("fiches");

  try {
    await db.command({
      collMod: "fiches",                       // "modifie la collection fiches"
      validator: {
        $jsonSchema: {                         // la forme imposée à chaque document
          bsonType: "object",
          required: ["visiteur", "mois", "etat"],              // champs obligatoires
          properties: {
            visiteur: { bsonType: "objectId" },                // un vrai lien vers un visiteur
            mois: { bsonType: "string", pattern: "^[0-9]{4}-[0-9]{2}$" },  // "2026-05"
            etat: { enum: ["CR", "CL", "VA", "MP", "RB"] },    // seuls les 5 états connus
          },
        },
      },
      validationLevel: "strict",               // s'applique à toutes les insertions ET modifications
    });
    console.log("Validation $jsonSchema appliquée sur fiches");
  } catch (err) {
    // Sur Atlas, collMod demande un rôle d'administration de la base (ex. "Atlas admin" ou dbAdmin).
    // On ne bloque pas le démarrage pour ça : on prévient, et Mongoose reste la 1re barrière.
    console.warn("Validation $jsonSchema NON appliquée (droits insuffisants ?) :", err.message);
  }
}

module.exports = { appliquerValidation };
