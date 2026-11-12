// middlewares/errorHandler.js — UN seul endroit qui traduit toutes les erreurs en JSON (chapitre 2.7).
// Express le reconnaît comme gestionnaire d'erreurs parce qu'il a 4 paramètres (err en premier).
// Il doit être branché EN DERNIER dans app.js, sinon il n'attrape rien.

const { ZodError } = require("zod");
const multer = require("multer");
const mongoose = require("mongoose");

// eslint-disable-next-line no-unused-vars -- "next" est inutilisé mais OBLIGATOIRE (4 paramètres)
module.exports = (err, req, res, next) => {
  // Données refusées par Zod → 400, avec le détail champ par champ.
  if (err instanceof ZodError)
    return res.status(400).json({
      error: "Données invalides",
      champs: err.issues.map((e) => ({ champ: e.path.join("."), message: e.message })),
    });

  // Violation de l'index unique { visiteur, mois } (code MongoDB 11000) → 409 conflit.
  if (err.code === 11000)
    return res.status(409).json({ error: "Doublon : une fiche existe déjà pour ce mois" });

  // Document refusé par le validateur $jsonSchema de la base (code 121) → 400.
  if (err.code === 121)
    return res.status(400).json({ error: "Document refusé par la validation de la base" });

  // Validation Mongoose (ex. montant négatif) ou id mal formé → 400.
  if (err instanceof mongoose.Error.ValidationError || err instanceof mongoose.Error.CastError)
    return res.status(400).json({ error: err.message });

  // Erreur de multer (ex. fichier > 5 Mo) → 400.
  if (err instanceof multer.MulterError)
    return res.status(400).json({ error: `Fichier refusé : ${err.message}` });

  // Erreur "prévue" (AppError) → son code. Sinon c'est un bug → 500.
  const status = err.statusCode || 500;
  // On journalise les vraies pannes côté serveur, mais on ne renvoie pas les détails internes
  // au client (moins d'informations pour un attaquant).
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? "Erreur serveur" : err.message });
};
