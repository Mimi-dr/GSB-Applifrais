// models/visiteur.model.js — UN seul modèle pour visiteurs ET comptables (chapitre 1.5).
// Ils partagent 90 % des champs et la même connexion : un champ "role" les distingue.
// Ajouter un 3ᵉ rôle = changer une seule ligne (l'enum).

const mongoose = require("mongoose");

const visiteurSchema = new mongoose.Schema(
  {
    nom: { type: String, required: true },
    prenom: { type: String, required: true },
    // unique : deux comptes ne peuvent pas partager un email.
    // lowercase + trim : "  Bunisset@GSB.fr " est rangé "bunisset@gsb.fr" → pas de faux doublons.
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // On stocke l'EMPREINTE bcrypt du mot de passe, jamais le mot de passe lui-même (chapitre 3.2).
    motDePasseHash: { type: String, required: true },
    // enum : le rôle ne peut valoir QUE l'une de ces deux valeurs. Toute autre est refusée.
    role: { type: String, enum: ["visiteur", "comptable"], default: "visiteur" },
    ville: { type: String },
  },
  {
    timestamps: true,
    toJSON: {
      // Quand un visiteur est transformé en JSON (réponse de l'API), on retire le hash :
      // même une empreinte ne doit jamais sortir du serveur.
      transform: (doc, ret) => {
        delete ret.motDePasseHash;
        return ret;
      },
    },
  }
);

// Collection créée automatiquement au pluriel : "visiteurs".
module.exports = mongoose.model("Visiteur", visiteurSchema);
